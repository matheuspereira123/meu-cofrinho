import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, ensureTablesAndSeed } from './_db.js';

export interface NotificationClassification {
  ignored: boolean;
  ignoreReason?: string;
  amount: number | null;
  description: string;
  type: 'expense' | 'income';
  paymentMethod: 'Pix' | 'Crédito' | 'Débito' | 'Dinheiro';
  tagId: string;
  tagName: string;
  tagColor: string;
  tagIcon: string;
  origin: 'nubank' | 'picpay' | 'google_pay';
}

function parseAmountValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return isFinite(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const num = parseFloat(normalized);
  return !isNaN(num) && isFinite(num) && num > 0 ? num : null;
}

export function isPromotionalNotification(text: string): boolean {
  const lower = text.toLowerCase();

  // Blindagem absoluta anti-propaganda / indicação (descarta imediatamente)
  const hardPromoKeywords = [
    'indica',
    'indique',
    'convide',
    'concorra',
    'prêmio',
    'premio',
    'troco premiado',
    'ganhe',
    'chance',
    'cashback de até',
    'cashback de ate',
  ];

  if (hardPromoKeywords.some((kw) => lower.includes(kw))) {
    return true;
  }

  // Verbos fortes de transação real que nunca devem ser ignorados sozinhos
  const strongTransactionPhrases = [
    'compra aprovada',
    'compra no crédito',
    'compra no credito',
    'compra no débito',
    'compra no debito',
    'compra realizada',
    'você pagou',
    'voce pagou',
    'pix recebido',
    'pix enviado',
    'transferência recebida',
    'transferencia recebida',
    'transferência realizada',
    'transferencia realizada',
    'enviou para você',
    'enviou para voce',
    'pagamento realizado',
    'pagamento aprovado',
    'você recebeu',
    'voce recebeu',
    'você enviou',
    'voce enviou',
  ];

  const hasStrongTransaction = strongTransactionPhrases.some((p) => lower.includes(p));

  const promoKeywords = [
    'cashback',
    'pré-aprovado',
    'pre-aprovado',
    'empréstimo',
    'emprestimo',
    'oferta',
    'promoção',
    'promocao',
    'aproveite',
    'desconto',
    '% off',
    'cupom',
    'cupons',
    'convide',
    'indicou',
    'indique e ganhe',
    'ganhe até',
    'ganhe ate',
    'até r$',
    'ate r$',
    'limite disponível',
    'limite disponivel',
    'aumento de limite',
    'aumentar seu limite',
    'fatura fechada',
    'fatura aberta',
    'fatura disponível',
    'fatura disponivel',
    'vencimento da fatura',
    'vence hoje',
    'lembrete',
    'novidade',
    'parcele',
    'parcelamento',
    'resgate agora',
    'clique aqui',
    'confira agora',
    'seu dinheiro rendeu',
  ];

  const hasPromo = promoKeywords.some((kw) => lower.includes(kw));

  if (hasPromo && !hasStrongTransaction) {
    return true;
  }

  // Se menciona "ganhe" / "bônus" com "até" ou sem ação de recebimento real
  if (!hasStrongTransaction && (lower.includes('ganhe r$') || lower.includes('concorra'))) {
    return true;
  }

  return false;
}

export function extractAmountFromText(text: string): number | null {
  const clean = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  const amountMatch =
    clean.match(/R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)/i) ||
    clean.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{2}))\s*(?:reais)?/i);

  return amountMatch ? parseAmountValue(amountMatch[1]) : null;
}

export function extractCleanTitle(text: string, origin: 'nubank' | 'picpay' | 'google_pay', type: 'expense' | 'income'): string {
  const clean = text
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(?:nubank|picpay|carteira do google|google pay|google wallet)\s*[:\-–|]\s*/i, '')
    .trim();

  // Caso 1 (PicPay Entrada): "João Silva enviou R$ 150,00 para você via Pix"
  const senderBeforeEnviou = clean.match(/^([A-Za-z0-9À-ÿ\s&.'/-]{2,60}?)\s+enviou\s+(?:um\s+pix\s+(?:de\s+)?)?(?:r\$\s*[\d.,]+)?/i);
  if (senderBeforeEnviou && !/^(você|voce)$/i.test(senderBeforeEnviou[1].trim())) {
    const name = senderBeforeEnviou[1].trim();
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  // Caso 2 (PicPay Entrada): "Você recebeu um Pix de R$ 80,00 de Maria Oliveira" ou "Pix recebido de R$ 200,00 - Carlos Eduardo"
  if (type === 'income') {
    const receivedFromMatch = clean.match(
      /(?:r\$\s*[\d.,]+)\s*(?:de|da|do|por|-|–)\s+([A-Za-z0-9À-ÿ\s&.'/-]+?)(?:\s+(?:via|pelo|no|na|em|\(|••••|\*)|\s*(?:\.|$))/i
    );
    if (receivedFromMatch && receivedFromMatch[1].trim().length > 1) {
      const name = receivedFromMatch[1].trim();
      if (!/^(pix|picpay|nubank|transferência|transferencia)$/i.test(name)) {
        return name.charAt(0).toUpperCase() + name.slice(1);
      }
    }
  }

  // Caso 3 (Nubank / PicPay Saída / Google Pay): "... em Supermercado Dia" / "... para Padaria Real"
  const establishmentMatch = clean.match(
    /(?:em|para|no estabelecimento|no|na)\s+([A-Za-z0-9À-ÿ\s&.'*/-]+?)(?:\s+(?:às|as|com|via|usando|pelo|no cartão|no cartao|no crédito|no credito|cartão|cartao|••••|\*)|\s*(?:\.|$))/i
  );

  if (establishmentMatch && establishmentMatch[1].trim().length > 1) {
    const candidate = establishmentMatch[1].trim();
    if (!/^(você|voce|crédito|credito|débito|debito|valor de|valor)$/i.test(candidate)) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  // Caso 4 (Fallback com limpeza de prefixos, valores e ruídos)
  let fallback = clean
    .replace(/(?:você|voce)?\s*(?:realizou uma|fez uma|fez um)?\s*(?:compra aprovada|compra no crédito|compra no credito|compra no débito|compra no debito|compra|pagamento realizado|pagamento aprovado|pagamento|transferência realizada|transferencia realizada|transferência recebida|transferencia recebida|pix recebido|pix enviado|pagou|comprou|recebeu|enviou)/gi, '')
    .replace(/(?:no valor de|valor de|via pix|para você|para voce|um pix de|no cartão|no cartao|carteira do google|google wallet|google pay|nubank|picpay)/gi, '')
    .replace(/r\$\s*\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?/gi, '')
    .replace(/r\$\s*\d+(?:[.,]\d{1,2})?/gi, '')
    .replace(/(?:mastercard|visa|elo|amex)?\s*(?:••••|\*{2,4})\s*\d{4}/gi, '')
    .replace(/^[\s,.\-–:|]+|[\s,.\-–:|]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!fallback || fallback.length < 2) {
    if (origin === 'nubank') return 'Compra Nubank';
    if (origin === 'picpay') return type === 'income' ? 'Recebimento PicPay' : 'Pagamento PicPay';
    return 'Compra Google Pay';
  }

  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}

export function classifyNotification(text: string, originHint?: string): NotificationClassification {
  const combined = `${originHint || ''} ${text}`.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  const fullText = combined.toLowerCase();

  // 1. Verificar notificações promocionais / informativas sem transação real
  if (isPromotionalNotification(combined)) {
    return {
      ignored: true,
      ignoreReason: 'Notificação promocional ou informativa ignorada (sem transação real).',
      amount: null,
      description: '',
      type: 'expense',
      paymentMethod: 'Crédito',
      tagId: 'tag-google-pay',
      tagName: 'Google Pay / Auto',
      tagColor: '#3b82f6',
      tagIcon: 'Smartphone',
      origin: 'google_pay',
    };
  }

  const amount = extractAmountFromText(combined) ?? extractAmountFromText(text);

  // PASSO A — Identificar o Banco/Meio
  let paymentMethod: 'Pix' | 'Crédito' | 'Débito' | 'Dinheiro' = 'Crédito';
  let origin: 'nubank' | 'picpay' | 'google_pay' = 'google_pay';

  if (fullText.includes('picpay') || fullText.includes('pix')) {
    paymentMethod = 'Pix';
    origin = fullText.includes('picpay') ? 'picpay' : 'picpay';
  } else if (fullText.includes('nubank') || fullText.includes('nu pagamentos') || fullText.includes('crédito') || fullText.includes('credito')) {
    paymentMethod = 'Crédito';
    origin = 'nubank';
  }

  // PASSO B — Identificar Direção (Entrada + vs. Saída -) — TESTAR ENTRADA PRIMEIRO
  const incomePhrases = [
    'você recebeu',
    'voce recebeu',
    'enviou um pix para você',
    'enviou um pix para voce',
    'enviou para você',
    'enviou para voce',
    'pix recebido',
    'transferência recebida',
    'transferencia recebida',
    'depósito recebido',
    'deposito recebido',
    'salário',
    'salario',
  ];

  let type: 'expense' | 'income' = 'expense';
  if (incomePhrases.some((phrase) => fullText.includes(phrase))) {
    type = 'income';
  } else {
    type = 'expense';
  }

  // PASSO C — Tags
  let tagId = 'tag-google-pay';
  let tagName = 'Google Pay / Auto';
  let tagColor = '#3b82f6';
  let tagIcon = 'Smartphone';

  if (paymentMethod === 'Pix') {
    if (type === 'income') {
      tagId = 'tag-picpay-entrada';
      tagName = 'PicPay / Entrada';
      tagColor = '#10b981';
      tagIcon = 'ArrowDownLeft';
    } else {
      tagId = 'tag-picpay-pix';
      tagName = 'PicPay / Pix';
      tagColor = '#16a34a';
      tagIcon = 'Send';
    }
  } else if (origin === 'nubank' || fullText.includes('compra aprovada') || fullText.includes('compra no crédito') || fullText.includes('compra no credito')) {
    origin = 'nubank';
    paymentMethod = 'Crédito';
    tagId = 'tag-nubank-credito';
    tagName = 'Nubank / Crédito';
    tagColor = '#8b5cf6';
    tagIcon = 'CreditCard';
  }

  return {
    ignored: false,
    amount,
    description: extractCleanTitle(text || combined, origin, type),
    type,
    paymentMethod,
    tagId,
    tagName,
    tagColor,
    tagIcon,
    origin,
  };
}

// Mantém export por retrocompatibilidade caso seja importado externamente
export function parseGooglePayNotification(text: string): { amount: number | null; description: string } {
  const c = classifyNotification(text);
  return { amount: c.amount, description: c.description };
}

async function readRawBody(req: VercelRequest): Promise<string> {
  return new Promise((resolve) => {
    if ((req as any).complete && typeof req.read !== 'function') {
      return resolve('');
    }
    const chunks: Uint8Array[] = [];
    let resolved = false;
    const finish = () => {
      if (!resolved) {
        resolved = true;
        const totalLength = chunks.reduce((acc, c) => acc + c.byteLength, 0);
        const merged = new Uint8Array(totalLength);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.byteLength;
        }
        resolve(new TextDecoder('utf-8').decode(merged));
      }
    };
    const timer = setTimeout(finish, 1000);
    req.on('data', (chunk: Uint8Array | string) => {
      chunks.push(typeof chunk === 'string' ? new TextEncoder().encode(chunk) : new Uint8Array(chunk));
    });
    req.on('end', () => {
      clearTimeout(timer);
      finish();
    });
    req.on('error', () => {
      clearTimeout(timer);
      finish();
    });
  });
}

export function parseFlexiblePayload(rawText: string): Record<string, any> {
  const raw = rawText.trim();
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
    if (typeof parsed === 'string') return { textoNotificacao: parsed };
  } catch {
    // Continua para estratégias tolerantes
  }

  const sanitized = raw.replace(/[\u0000-\u001F]+/g, ' ');
  try {
    const parsed = JSON.parse(sanitized);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Continua
  }

  if (!sanitized.startsWith('{') && sanitized.includes('=')) {
    const params = new URLSearchParams(sanitized);
    const obj: Record<string, string> = {};
    params.forEach((value, key) => {
      obj[key] = value;
    });
    if (
      obj.textoNotificacao ||
      obj.notificationText ||
      obj.text ||
      obj.descricao ||
      obj.description ||
      obj.valor ||
      obj.amount
    ) {
      return obj;
    }
  }

  const result: Record<string, any> = {};

  const textFieldMatch = sanitized.match(
    /"(?:textoNotificacao|notificationText|text|mensagem)"\s*:\s*"([\s\S]*?)"(?=\s*(?:,\s*"[a-zA-Z0-9_]+"\s*:|\}\s*$|$))/i
  );
  if (textFieldMatch && textFieldMatch[1]) {
    result.textoNotificacao = textFieldMatch[1].trim();
  }

  const originFieldMatch = sanitized.match(/"(?:origem|app|titulo|title)"\s*:\s*"([^"]*)"/i);
  if (originFieldMatch && originFieldMatch[1]) {
    result.origem = originFieldMatch[1].trim();
  }

  const descFieldMatch = sanitized.match(/"(?:descricao|description)"\s*:\s*"([^"]*)"/i);
  if (descFieldMatch && descFieldMatch[1]) {
    result.descricao = descFieldMatch[1].trim();
  }

  const valFieldMatch = sanitized.match(/"(?:valor|amount)"\s*:\s*"?([0-9.,]+)"?/i);
  if (valFieldMatch && valFieldMatch[1]) {
    result.valor = valFieldMatch[1].trim();
  }

  const methodFieldMatch = sanitized.match(/"(?:meioPagamento|paymentMethod)"\s*:\s*"([^"]*)"/i);
  if (methodFieldMatch && methodFieldMatch[1]) {
    result.meioPagamento = methodFieldMatch[1].trim();
  }

  const tagFieldMatch = sanitized.match(/"tag"\s*:\s*"([^"]*)"/i);
  if (tagFieldMatch && tagFieldMatch[1]) {
    result.tag = tagFieldMatch[1].trim();
  }

  if (Object.keys(result).length > 0) {
    return result;
  }

  return { textoNotificacao: sanitized };
}

async function extractRequestPayload(req: VercelRequest): Promise<Record<string, any>> {
  let body: Record<string, any> = {};

  try {
    const rawBodyProp = req.body;
    if (typeof rawBodyProp === 'string') {
      body = parseFlexiblePayload(rawBodyProp);
    } else if (rawBodyProp && typeof rawBodyProp === 'object' && !Buffer.isBuffer(rawBodyProp)) {
      body = rawBodyProp;
    } else if (Buffer.isBuffer(rawBodyProp)) {
      body = parseFlexiblePayload(rawBodyProp.toString('utf8'));
    }
  } catch {
    const rawStr = await readRawBody(req);
    body = parseFlexiblePayload(rawStr);
  }

  if (!body || Object.keys(body).length === 0) {
    const rawStr = await readRawBody(req);
    if (rawStr) {
      body = parseFlexiblePayload(rawStr);
    }
  }

  return body || {};
}

function getQueryParam(req: VercelRequest, key: string): string {
  const val = req.query?.[key];
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0].trim();
  return '';
}

function normalizePaymentMethod(raw: string): 'Pix' | 'Crédito' | 'Débito' | 'Dinheiro' {
  const l = raw.toLowerCase().trim();
  if (l === 'pix') return 'Pix';
  if (l === 'credito' || l === 'crédito' || l.includes('crédito') || l.includes('credito')) return 'Crédito';
  if (l === 'debito' || l === 'débito' || l.includes('débito') || l.includes('debito')) return 'Débito';
  if (l === 'dinheiro') return 'Dinheiro';
  return 'Crédito';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
    );

    const method = (req.method || '').toUpperCase();

    if (method === 'OPTIONS') {
      return res.status(200).end();
    }

    if (method !== 'POST') {
      res.setHeader('Allow', 'POST, OPTIONS');
      return res.status(405).json({ success: false, error: 'Method Not Allowed' });
    }

    // 1. Validação de Segurança (Token / PIN)
    const rawAuth = req.headers.authorization || (req.headers as Record<string, string | undefined>).Authorization || '';
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    const queryToken = getQueryParam(req, 'token');
    const expectedPin = (process.env.WEBHOOK_SECRET || process.env.VITE_APP_PIN || '1306').toString().trim();

    if (token !== expectedPin && queryToken !== expectedPin) {
      return res.status(401).json({
        success: false,
        error: 'Não autorizado. Forneça o token correto no cabeçalho Authorization: Bearer <PIN> ou ?token=<PIN>',
      });
    }

    // 2. Extração segura do payload
    const body = await extractRequestPayload(req);

    const rawDesc = body.descricao ?? body.description ?? getQueryParam(req, 'descricao') ?? getQueryParam(req, 'description');
    const rawValor = body.valor ?? body.amount ?? getQueryParam(req, 'valor') ?? getQueryParam(req, 'amount');
    const rawMethod = body.meioPagamento ?? body.paymentMethod ?? getQueryParam(req, 'meioPagamento') ?? getQueryParam(req, 'paymentMethod');
    const rawTag = body.tag ?? getQueryParam(req, 'tag');
    const rawOrigin = [
      body.app,
      body.origem,
      body.title,
      body.titulo,
      getQueryParam(req, 'app'),
      getQueryParam(req, 'origem'),
      getQueryParam(req, 'title'),
      getQueryParam(req, 'titulo'),
    ]
      .filter(Boolean)
      .join(' | ');
    const rawNotif =
      body.textoNotificacao ??
      body.notificationText ??
      body.text ??
      body.mensagem ??
      getQueryParam(req, 'textoNotificacao') ??
      getQueryParam(req, 'notificationText') ??
      getQueryParam(req, 'text');

    const rawText = rawNotif ? String(rawNotif).trim() : '';
    const originHint = rawOrigin ? String(rawOrigin).trim() : '';

    // Classifica o texto completo concatenado (app + title + text)
    const classified = classifyNotification(rawText, originHint);

    if (classified.ignored && rawValor === undefined) {
      return res.status(200).json({
        success: true,
        ignored: true,
        reason: 'promotional_notification',
        message: classified.ignoreReason || 'Notificação promocional ignorada.',
      });
    }

    let finalDesc = rawDesc ? String(rawDesc).replace(/[\r\n\t]+/g, ' ').trim() : classified.description;
    let finalAmount: number | null =
      rawValor !== undefined && rawValor !== '' ? parseAmountValue(rawValor) : classified.amount;
    const finalType: 'expense' | 'income' =
      body.tipo === 'income' || body.type === 'income'
        ? 'income'
        : body.tipo === 'expense' || body.type === 'expense'
        ? 'expense'
        : classified.type;
    const finalMethod = rawMethod ? normalizePaymentMethod(String(rawMethod)) : classified.paymentMethod;

    if (!finalDesc) {
      finalDesc = finalType === 'income' ? 'Recebimento via Webhook' : 'Compra por Aproximação';
    }

    // Se veio notificação informativa sem nenhum valor monetário (e sem campo valor explícito), ignora com 200
    if (finalAmount === null && rawText && (rawValor === undefined || rawValor === '')) {
      const hasAnyDigit = /\d/.test(rawText);
      if (!hasAnyDigit) {
        return res.status(200).json({
          success: true,
          ignored: true,
          message: 'Notificação informativa sem valor financeiro ignorada.',
        });
      }
    }

    if (finalAmount === null || isNaN(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valor inválido ou não detectado na notificação.',
        receivedBody: body,
      });
    }

    // 3. Conexão com Neon
    const sql = getDb();
    await ensureTablesAndSeed(sql);

    // Garantir a tag automática da origem detectada (Nubank / Crédito, PicPay / Entrada, PicPay / Pix ou Google Pay / Auto)
    await sql`
      INSERT INTO tags (id, name, color, icon, is_custom)
      VALUES (${classified.tagId}, ${classified.tagName}, ${classified.tagColor}, ${classified.tagIcon}, true)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        color = EXCLUDED.color;
    `;

    const txId = `tx-${classified.origin}-${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];
    const tagIds = [classified.tagId];
    const tagNames = [classified.tagName];

    if (rawTag && String(rawTag).trim()) {
      const existingTag = await sql`SELECT id, name FROM tags WHERE LOWER(name) = LOWER(${String(rawTag).trim()}) LIMIT 1;`;
      if (existingTag.length > 0 && !tagIds.includes(existingTag[0].id)) {
        tagIds.push(existingTag[0].id);
        tagNames.push(existingTag[0].name);
      }
    }

    // 4. Inserir no Neon
    await sql`
      INSERT INTO transactions (id, description, amount, type, date, payment_method, tag_ids)
      VALUES (${txId}, ${finalDesc}, ${finalAmount}, ${finalType}, ${today}, ${finalMethod}, ${tagIds});
    `;

    return res.status(200).json({
      success: true,
      ignored: false,
      message: `${finalType === 'income' ? 'Entrada' : 'Saída'} registrada com sucesso no Meu Cofrinho!`,
      transaction: {
        id: txId,
        description: finalDesc,
        amount: finalAmount,
        type: finalType,
        date: today,
        paymentMethod: finalMethod,
        tags: tagNames,
      },
    });
  } catch (err: any) {
    console.error('Webhook Error:', err);
    return res.status(500).json({
      success: false,
      error: String(err?.message || err),
    });
  }
}
