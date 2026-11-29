import { PaymentMethod, Tag } from '../types';

export interface ParsedVoiceResult {
  rawTranscript: string;
  type: 'expense' | 'income';
  amount: number | null;
  description: string;
  paymentMethod: PaymentMethod;
  matchedTagId?: string;
  confidence: number;
}

export function parseVoiceExpense(
  transcript: string,
  availableTags: Tag[]
): ParsedVoiceResult {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  // 1. Identificar Tipo (Saída ou Entrada)
  let type: 'expense' | 'income' = 'expense';
  const incomeKeywords = [
    'recebi',
    'ganhei',
    'entrou',
    'receita',
    'pix recebido',
    'salário',
    'salario',
    'renda',
    'comissão',
    'comissao',
    'estorno',
    'reembolso',
    'venda',
    'vendi',
    'depósito',
    'deposito',
  ];
  if (incomeKeywords.some((kw) => lower.includes(kw))) {
    type = 'income';
  }

  // 2. Extrair Valor Monetário
  // Ex: "R$ 12,50", "12 reais", "12 e 50", "150 conto", "2 reais e cinquenta centavos"
  let amount: number | null = null;

  // Regex para R$ 12,50 ou R$ 12.50 ou 12,50
  const currencyMatch = lower.match(/(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)/i);

  // Casos como "12 e 50", "12 reais e 50", "12 reais"
  const spelledMatch = lower.match(
    /(\d+)\s*(?:reais|real)?\s*(?:e\s*(\d{1,2}))?(?:\s*centavos)?/i
  );

  if (spelledMatch && (lower.includes('real') || lower.includes('reais') || lower.includes(' e '))) {
    const whole = parseInt(spelledMatch[1], 10);
    const centsStr = spelledMatch[2] || '0';
    const cents = parseInt(centsStr.padEnd(2, '0').slice(0, 2), 10);
    if (!isNaN(whole)) {
      amount = parseFloat(`${whole}.${cents}`);
    }
  } else if (currencyMatch) {
    const parsed = parseFloat(currencyMatch[1].replace(',', '.'));
    if (!isNaN(parsed) && parsed > 0) {
      amount = parsed;
    }
  }

  // 3. Meio de Pagamento
  let paymentMethod: PaymentMethod = 'Pix';
  if (lower.includes('crédito') || lower.includes('credito') || lower.includes('cartão de crédito') || lower.includes('cartao de credito')) {
    paymentMethod = 'Crédito';
  } else if (lower.includes('débito') || lower.includes('debito') || lower.includes('cartão de débito') || lower.includes('cartao de debito')) {
    paymentMethod = 'Débito';
  } else if (lower.includes('dinheiro') || lower.includes('em espécie') || lower.includes('especie') || lower.includes('nota') || lower.includes('troco')) {
    paymentMethod = 'Dinheiro';
  } else if (lower.includes('pix')) {
    paymentMethod = 'Pix';
  }

  // 4. Mapear Tags disponíveis com base em palavras-chave
  let matchedTagId: string | undefined;
  const tagKeywordsMap: Record<string, string[]> = {
    'Alimentação / Mercado': ['mercado', 'supermercado', 'compra', 'compras', 'açougue', 'arroz', 'feijão', 'pão', 'feira'],
    'Lanche / Marmita': ['lanche', 'marmita', 'almoço', 'almoco', 'jantar', 'hambúrguer', 'burger', 'pizza', 'salgado', 'pastel', 'restaurante', 'ifood'],
    'Água / Bebidas': ['água', 'agua', 'bebida', 'refrigerante', 'coca', 'café', 'cafe', 'energético', 'energetico', 'suco', 'cerveja'],
    'Carro / Manutenção': ['gasolina', 'combustível', 'combustivel', 'posto', 'etanol', 'óleo', 'oleo', 'pneu', 'carro', 'moto', 'mecânico', 'uber'],
    'Saúde / Farmácia': ['farmácia', 'farmacia', 'remédio', 'remedio', 'médico', 'medico', 'consulta', 'exame', 'dentista'],
    'Lazer / Saídas': ['cinema', 'passeio', 'festa', 'balada', 'bar', 'show', 'parque', 'viagem'],
    'Compras / Vestuário': ['roupa', 'camisa', 'calça', 'calca', 'tênis', 'tenis', 'sapato', 'loja', 'vestuário'],
    'Imprevistos': ['imprevisto', 'multa', 'conserto', 'urgente', 'reparo'],
    'Renda Extra': ['renda extra', 'freelance', 'bico', 'extra', 'comissão', 'comissao'],
  };

  for (const tag of availableTags) {
    const keywords = tagKeywordsMap[tag.name] || [tag.name.toLowerCase()];
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedTagId = tag.id;
      break;
    }
  }

  // 5. Extrair e Limpar Descrição Principal
  // Ex: "Acabei de fazer uma compra aqui de um energético no valor de 12 reais" -> "Energético"
  let cleanedDesc = clean;

  // Remover menções ao valor
  cleanedDesc = cleanedDesc.replace(/(?:no valor de|no valor|valor de|custou|por|de)?\s*(?:r\$\s*)?\d+(?:[.,]\d{1,2})?\s*(?:reais|real|conto|centavos)?/gi, '');

  // Remover menções ao meio de pagamento
  cleanedDesc = cleanedDesc.replace(/(?:no|com|pelo|via|em)?\s*(?:pix|débito|debito|crédito|credito|dinheiro|cartão|cartao)/gi, '');

  // Remover frases/verbos comuns de início
  cleanedDesc = cleanedDesc.replace(/^(acabei de fazer uma compra de|acabei de comprar|comprei|gastei|paguei|fiz uma compra de|compra de|saída de|saida de|recebi|ganhei|entrou|lance aí|lançar|anote|anota aí|registre|registro de|aqui de um|aqui de uma|um|uma|de um|de uma)\s*/gi, '');

  // Remover conectivos residuais nas pontas
  cleanedDesc = cleanedDesc.replace(/^(no|na|em|de|do|da|com|por|valor|reais)\s+/gi, '');
  cleanedDesc = cleanedDesc.replace(/\s+(no|na|em|de|do|da|com|por|valor|reais)$/gi, '');
  cleanedDesc = cleanedDesc.trim();

  // Capitalizar primeira letra
  if (cleanedDesc.length > 0) {
    cleanedDesc = cleanedDesc.charAt(0).toUpperCase() + cleanedDesc.slice(1);
  } else {
    cleanedDesc = type === 'expense' ? 'Gasto Avulso' : 'Receita Avulsa';
  }

  return {
    rawTranscript: clean,
    type,
    amount,
    description: cleanedDesc,
    paymentMethod,
    matchedTagId,
    confidence: amount !== null ? 0.9 : 0.6,
  };
}
