import { Transaction, PaymentMethod } from '../types';

export interface BankParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'expense' | 'income';
  rawLine?: string;
}

export function parseBankCsv(csvText: string): BankParsedTransaction[] {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
  const results: BankParsedTransaction[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Check delimiter (comma or semicolon)
    const delimiter = line.includes(';') ? ';' : ',';
    const parts = line.split(delimiter).map(p => p.trim().replace(/^["']|["']$/g, ''));

    // Check if line looks like header
    if (i === 0 && (line.toLowerCase().includes('data') || line.toLowerCase().includes('date') || line.toLowerCase().includes('valor'))) {
      continue;
    }

    if (parts.length < 3) continue;

    // Detect date
    let dateStr = '';
    let desc = '';
    let val = 0;

    // Nubank style: Data, Valor, Identificador, Descricao OR Data, Valor, Descrição
    // Try to find a date pattern DD/MM/YYYY or YYYY-MM-DD
    for (const part of parts) {
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(part)) {
        const [d, m, y] = part.split('/');
        dateStr = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(part)) {
        dateStr = part;
      }
    }

    if (!dateStr) {
      dateStr = new Date().toISOString().split('T')[0];
    }

    // Try to find amount
    for (const part of parts) {
      const cleanVal = part.replace('R$', '').trim().replace(/\./g, '').replace(',', '.');
      const num = parseFloat(cleanVal);
      if (!isNaN(num) && (part.includes(',') || part.includes('.') || Math.abs(num) > 0)) {
        // likely amount
        val = num;
      }
    }

    // Longest text is usually the description
    const textParts = parts.filter(p => isNaN(Number(p.replace(/[\d\/\-\.\,]/g, ''))) && p.length > 2);
    desc = textParts.sort((a, b) => b.length - a.length)[0] || 'Lançamento Bancário';

    if (val !== 0) {
      results.push({
        date: dateStr,
        description: desc,
        amount: Math.abs(val),
        type: val < 0 ? 'expense' : 'income',
        rawLine: line,
      });
    }
  }

  return results;
}

export function parseBankOfx(ofxText: string): BankParsedTransaction[] {
  const results: BankParsedTransaction[] = [];
  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match;

  while ((match = stmtTrnRegex.exec(ofxText)) !== null) {
    const block = match[1];
    
    // Extract TRNAMT
    const amtMatch = /<TRNAMT>([\s\S]*?)(?:<|$|\r|\n)/i.exec(block);
    // Extract DTPOSTED
    const dtMatch = /<DTPOSTED>([\s\S]*?)(?:<|$|\r|\n)/i.exec(block);
    // Extract MEMO or NAME
    const memoMatch = /<MEMO>([\s\S]*?)(?:<|$|\r|\n)/i.exec(block);
    const nameMatch = /<NAME>([\s\S]*?)(?:<|$|\r|\n)/i.exec(block);

    if (amtMatch) {
      const rawAmt = amtMatch[1].trim().replace(',', '.');
      const amtNum = parseFloat(rawAmt);

      let dateStr = new Date().toISOString().split('T')[0];
      if (dtMatch) {
        const rawDt = dtMatch[1].trim().slice(0, 8); // YYYYMMDD
        if (rawDt.length === 8) {
          dateStr = `${rawDt.slice(0, 4)}-${rawDt.slice(4, 6)}-${rawDt.slice(6, 8)}`;
        }
      }

      const desc = (memoMatch ? memoMatch[1].trim() : nameMatch ? nameMatch[1].trim() : 'Transação OFX')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');

      results.push({
        date: dateStr,
        description: desc,
        amount: Math.abs(amtNum),
        type: amtNum < 0 ? 'expense' : 'income',
      });
    }
  }

  return results;
}
