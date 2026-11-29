import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppState, Tag, Transaction } from '../types';
import { INITIAL_STATE } from '../initialData';

const STORAGE_KEY = 'meu_cofrinho_data_v1';

export function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_STATE,
      ...parsed,
      incomeSources: parsed.incomeSources || INITIAL_STATE.incomeSources,
      exactFixedExpenses: parsed.exactFixedExpenses || INITIAL_STATE.exactFixedExpenses,
      variableFixedExpenses: parsed.variableFixedExpenses || INITIAL_STATE.variableFixedExpenses,
      goals: parsed.goals || INITIAL_STATE.goals,
      tags: parsed.tags || INITIAL_STATE.tags,
      transactions: parsed.transactions || INITIAL_STATE.transactions,
      audits: parsed.audits || INITIAL_STATE.audits,
      supabaseConfig: parsed.supabaseConfig || INITIAL_STATE.supabaseConfig,
    };
  } catch (err) {
    console.error('Erro ao ler localStorage:', err);
    return INITIAL_STATE;
  }
}

export function saveLocalState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Erro ao salvar localStorage:', err);
  }
}

// Supabase client helper
let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(url?: string, anonKey?: string): SupabaseClient | null {
  if (url && anonKey) {
    try {
      supabaseInstance = createClient(url, anonKey);
      return supabaseInstance;
    } catch (e) {
      console.error('Falha ao inicializar Supabase:', e);
      return null;
    }
  }
  return supabaseInstance;
}

// Backup Export & Import utilities
export function exportStateToJson(state: AppState): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  const dateStr = new Date().toISOString().split('T')[0];
  downloadAnchor.setAttribute('download', `meu_cofrinho_backup_${dateStr}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportTransactionsToCsv(state: AppState): void {
  const headers = ['ID', 'Data', 'Tipo', 'Descricao', 'Valor_R$', 'Meio_Pagamento', 'Tags'];
  const tagMap = new Map<string, string>(state.tags.map((t: Tag) => [t.id, t.name]));

  const rows = state.transactions.map((t: Transaction) => [
    t.id,
    t.date,
    t.type === 'expense' ? 'Saída' : 'Entrada',
    `"${t.description.replace(/"/g, '""')}"`,
    t.amount.toFixed(2).replace('.', ','),
    t.paymentMethod,
    `"${t.tagIds.map((tid: string) => tagMap.get(tid) || tid).join('; ')}"`
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `meu_cofrinho_lancamentos_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function importStateFromJson(file: File): Promise<AppState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (!parsed.transactions || !parsed.incomeSources) {
          throw new Error('Arquivo JSON com formato inválido para o Meu Cofrinho');
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsText(file);
  });
}
