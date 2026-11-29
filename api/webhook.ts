import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, ensureTablesAndSeed } from './_db';

export function parseGooglePayNotification(text: string): { amount: number | null; description: string } {
  const clean = text.trim();

  // 1. Extrair Valor em R$
  // Padrões comuns de notificação Google Pay / Nubank / Bancos:
  // "Você pagou R$ 18,50 em Supermercado Dia"
  // "Compra de R$ 35,90 aprovada em Posto Ipiranga"
  // "Pagamento de R$ 12,00 para Padaria Real"
  // "R$ 45,00 em Droga Raia"
  let amount: number | null = null;
  const amountMatch = clean.match(/R\$\s*(\d+(?:[.,]\d{1,2})?)/i) || clean.match(/(\d+(?:[.,]\d{2}))\s*(?:reais)?/i);

  if (amountMatch) {
    const parsed = parseFloat(amountMatch[1].replace(',', '.'));
    if (!isNaN(parsed) && parsed > 0) {
      amount = parsed;
    }
  }

  // 2. Extrair Estabelecimento / Descrição
  let description = clean;

  // Se houver "em <Local>" ou "para <Local>" ou "no <Local>"
  const establishmentMatch = clean.match(/(?:em|para|no estabelecimento|no|na)\s+([A-Za-z0-9À-ÿ\s&.-]+?)(?:\s+(?:às|as|com|via|usando|pelo|no cartão|no cartao|\.|$))/i);

  if (establishmentMatch && establishmentMatch[1].trim().length > 1) {
    description = establishmentMatch[1].trim();
  } else {
    // Remover frases de prefixo comuns
    description = description
      .replace(/(?:você|voce)?\s*(?:pagou|comprou|fez um pagamento de|compra de|pagamento de)\s*(?:r\$\s*\d+(?:[.,]\d{1,2})?)?/gi, '')
      .replace(/(?:aprovada|aprovado|confirmada|confirmado|via google pay|carteira do google)/gi, '')
      .replace(/^[,\s.-]+|[,\s.-]+$/g, '')
      .trim();

    if (!description || description.length < 2) {
      description = 'Compra Google Pay';
    }
  }

  // Capitalizar primeira letra
  description = description.charAt(0).toUpperCase() + description.slice(1);

  return { amount, description };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 2. Validação de Segurança (PIN / Token)
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const queryToken = (req.query.token as string) || '';
  const expectedPin = (process.env.WEBHOOK_SECRET || process.env.VITE_APP_PIN || '1306').toString().trim();

  const isAuthorized = token === expectedPin || queryToken === expectedPin;
  if (!isAuthorized) {
    return res.status(401).json({
      success: false,
      error: 'Não autorizado. Forneça o token correto no cabeçalho Authorization: Bearer <PIN> ou na query string ?token=<PIN>',
    });
  }

  const sql = getDb();

  try {
    // Garante que o schema básico exista
    await ensureTablesAndSeed(sql);

    // 3. Garantir que a Tag 'Google Pay / Auto' exista
    const autoTagId = 'tag-google-pay';
    await sql`
      INSERT INTO tags (id, name, color, icon, is_custom)
      VALUES (${autoTagId}, 'Google Pay / Auto', '#3b82f6', 'Smartphone', true)
      ON CONFLICT (id) DO UPDATE SET
        name = 'Google Pay / Auto',
        color = '#3b82f6';
    `;

    const body = req.body || {};
    let {
      descricao,
      valor,
      meioPagamento,
      tag,
      textoNotificacao,
      // Suporte a chaves em inglês comuns de apps como Tasker / Macrodroid
      description,
      amount,
      paymentMethod,
      notificationText,
    } = body;

    let finalDesc = (descricao || description || '').toString().trim();
    let finalAmount: number | null = valor !== undefined ? parseFloat(valor) : amount !== undefined ? parseFloat(amount) : null;
    const finalMethod = (meioPagamento || paymentMethod || 'Crédito').toString();
    const rawText = (textoNotificacao || notificationText || (typeof body === 'string' ? body : '')).toString().trim();

    // Se veio texto bruto de notificação, extrair via regex inteligente
    if (rawText && (!finalDesc || finalAmount === null || isNaN(finalAmount))) {
      const parsed = parseGooglePayNotification(rawText);
      if (!finalDesc) finalDesc = parsed.description;
      if (finalAmount === null || isNaN(finalAmount)) finalAmount = parsed.amount;
    }

    if (!finalDesc) {
      finalDesc = 'Compra por Aproximação';
    }

    if (finalAmount === null || isNaN(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valor inválido ou não detectado na notificação.',
        receivedBody: body,
      });
    }

    const txId = 'tx-gpay-' + Date.now();
    const today = new Date().toISOString().split('T')[0];
    const tagIds = [autoTagId];

    // Se informou uma tag específica no body, tentar vincular também
    if (tag) {
      const existingTag = await sql`SELECT id FROM tags WHERE LOWER(name) = LOWER(${tag.trim()}) LIMIT 1;`;
      if (existingTag.length > 0) {
        tagIds.push(existingTag[0].id);
      }
    }

    // 4. Salvar transação no Neon PostgreSQL
    await sql`
      INSERT INTO transactions (id, description, amount, type, date, payment_method, tag_ids)
      VALUES (${txId}, ${finalDesc}, ${finalAmount}, 'expense', ${today}, ${finalMethod}, ${tagIds});
    `;

    return res.status(200).json({
      success: true,
      message: 'Compra registrada com sucesso no Meu Cofrinho!',
      transaction: {
        id: txId,
        description: finalDesc,
        amount: finalAmount,
        type: 'expense',
        date: today,
        paymentMethod: finalMethod,
        tags: ['Google Pay / Auto'],
      },
    });
  } catch (err: any) {
    console.error('Webhook Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Erro interno no webhook',
    });
  }
}
