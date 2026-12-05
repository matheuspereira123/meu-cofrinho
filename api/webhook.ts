import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, ensureTablesAndSeed } from './_db.js';

function parseAmountValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return isFinite(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  // Trata formato brasileiro com milhar (ex.: "1.250,90") ou decimal simples ("18,50" / "18.50")
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const num = parseFloat(normalized);
  return !isNaN(num) && isFinite(num) && num > 0 ? num : null;
}

export function parseGooglePayNotification(text: string): { amount: number | null; description: string } {
  const clean = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();

  let amount: number | null = null;
  const amountMatch =
    clean.match(/R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)/i) ||
    clean.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{2}))\s*(?:reais)?/i);

  if (amountMatch) {
    amount = parseAmountValue(amountMatch[1]);
  }

  let description = clean;
  const establishmentMatch = clean.match(
    /(?:em|para|no estabelecimento|no|na)\s+([A-Za-z0-9À-ÿ\s&.'/-]+?)(?:\s+(?:às|as|com|via|usando|pelo|no cartão|no cartao|cartão|cartao|••••|\*)|\s*(?:\.|$))/i
  );

  if (establishmentMatch && establishmentMatch[1].trim().length > 1) {
    description = establishmentMatch[1].trim();
  } else {
    description = description
      .replace(/(?:você|voce)?\s*(?:pagou|comprou|fez um pagamento de|compra de|pagamento de)/gi, '')
      .replace(/r\$\s*\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?/gi, '')
      .replace(/r\$\s*\d+(?:[.,]\d{1,2})?/gi, '')
      .replace(/(?:aprovada|aprovado|confirmada|confirmado|via google pay|carteira do google|google wallet|google pay)/gi, '')
      .replace(/(?:mastercard|visa|elo|amex)?\s*(?:••••|\*{2,4})\s*\d{4}/gi, '')
      .replace(/^[,\s.-]+|[,\s.-]+$/g, '')
      .trim();

    if (!description || description.length < 2) {
      description = 'Compra Google Pay';
    }
  }

  description = description.charAt(0).toUpperCase() + description.slice(1);
  return { amount, description };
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

  // 1. Tenta JSON.parse direto
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
    if (typeof parsed === 'string') return { textoNotificacao: parsed };
  } catch {
    // Continua para estratégias tolerantes
  }

  // 2. Sanitiza quebras de linha e caracteres de controle não escapados (comum no MacroDroid {not_text})
  const sanitized = raw.replace(/[\u0000-\u001F]+/g, ' ');
  try {
    const parsed = JSON.parse(sanitized);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Continua para extração por regex / form-urlencoded
  }

  // 3. Tenta application/x-www-form-urlencoded (ex.: textoNotificacao=...&valor=...)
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

  // 4. Extração resiliente via Regex quando JSON tiver aspas internas sem escape
  const result: Record<string, any> = {};

  const textFieldMatch = sanitized.match(
    /"(?:textoNotificacao|notificationText|text|mensagem)"\s*:\s*"([\s\S]*?)"(?=\s*(?:,\s*"[a-zA-Z0-9_]+"\s*:|\}\s*$|$))/i
  );
  if (textFieldMatch && textFieldMatch[1]) {
    result.textoNotificacao = textFieldMatch[1].trim();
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

  // 5. Fallback final: trata o corpo inteiro como texto da notificação
  return { textoNotificacao: sanitized };
}

async function extractRequestPayload(req: VercelRequest): Promise<Record<string, any>> {
  let body: Record<string, any> = {};

  try {
    // Em @vercel/node, acessar req.body dispara JSON.parse quando Content-Type é application/json.
    // Se houver quebras de linha não escapadas em {not_text}, o getter de req.body lança "Invalid JSON".
    const rawBodyProp = req.body;
    if (typeof rawBodyProp === 'string') {
      body = parseFlexiblePayload(rawBodyProp);
    } else if (rawBodyProp && typeof rawBodyProp === 'object' && !Buffer.isBuffer(rawBodyProp)) {
      body = rawBodyProp;
    } else if (Buffer.isBuffer(rawBodyProp)) {
      body = parseFlexiblePayload(rawBodyProp.toString('utf8'));
    }
  } catch {
    // req.body falhou ao fazer parse automático -> lê o stream restaurado pelo runtime da Vercel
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // CORS Headers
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

    const isAuthorized = token === expectedPin || queryToken === expectedPin;
    if (!isAuthorized) {
      return res.status(401).json({
        success: false,
        error: 'Não autorizado. Forneça o token correto no cabeçalho Authorization: Bearer <PIN> ou ?token=<PIN>',
      });
    }

    // 2. Extração segura do payload (nunca gera 500 por erro de parse)
    const body = await extractRequestPayload(req);

    const rawDesc = body.descricao ?? body.description ?? getQueryParam(req, 'descricao') ?? getQueryParam(req, 'description');
    const rawValor = body.valor ?? body.amount ?? getQueryParam(req, 'valor') ?? getQueryParam(req, 'amount');
    const rawMethod = body.meioPagamento ?? body.paymentMethod ?? getQueryParam(req, 'meioPagamento') ?? getQueryParam(req, 'paymentMethod');
    const rawTag = body.tag ?? getQueryParam(req, 'tag');
    const rawNotif =
      body.textoNotificacao ??
      body.notificationText ??
      body.text ??
      body.mensagem ??
      getQueryParam(req, 'textoNotificacao') ??
      getQueryParam(req, 'notificationText') ??
      getQueryParam(req, 'text');

    let finalDesc = rawDesc ? String(rawDesc).replace(/[\r\n\t]+/g, ' ').trim() : '';
    let finalAmount: number | null = rawValor !== undefined && rawValor !== '' ? parseAmountValue(rawValor) : null;
    const finalMethod = rawMethod ? String(rawMethod).trim() : 'Crédito';
    const rawText = rawNotif ? String(rawNotif).trim() : '';

    if (rawText && (!finalDesc || finalAmount === null)) {
      const parsed = parseGooglePayNotification(rawText);
      if (!finalDesc) finalDesc = parsed.description;
      if (finalAmount === null) finalAmount = parsed.amount;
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

    // 3. Conexão com Neon
    const sql = getDb();
    await ensureTablesAndSeed(sql);

    // Garantir tag Google Pay / Auto
    const autoTagId = 'tag-google-pay';
    await sql`
      INSERT INTO tags (id, name, color, icon, is_custom)
      VALUES (${autoTagId}, 'Google Pay / Auto', '#3b82f6', 'Smartphone', true)
      ON CONFLICT (id) DO UPDATE SET
        name = 'Google Pay / Auto',
        color = '#3b82f6';
    `;

    const txId = 'tx-gpay-' + Date.now();
    const today = new Date().toISOString().split('T')[0];
    const tagIds = [autoTagId];

    if (rawTag && String(rawTag).trim()) {
      const existingTag = await sql`SELECT id FROM tags WHERE LOWER(name) = LOWER(${String(rawTag).trim()}) LIMIT 1;`;
      if (existingTag.length > 0 && !tagIds.includes(existingTag[0].id)) {
        tagIds.push(existingTag[0].id);
      }
    }

    // 4. Inserir no Neon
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
      error: String(err?.message || err),
    });
  }
}
