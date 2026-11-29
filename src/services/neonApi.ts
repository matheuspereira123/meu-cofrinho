import { AppState } from '../types';

export async function fetchNeonData(): Promise<{ success: boolean; data?: Partial<AppState>; error?: string }> {
  try {
    const res = await fetch('/api/data');
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    const json = await res.json();
    if (json.success && json.data) {
      return { success: true, data: json.data };
    }
    return { success: false, error: json.error || 'Erro ao obter dados do Neon' };
  } catch (err: any) {
    // Pode falhar se estiver rodando puramente local sem backend de API
    return { success: false, error: err.message };
  }
}

export async function syncNeonData(state: AppState): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        incomeSources: state.incomeSources,
        exactFixedExpenses: state.exactFixedExpenses,
        variableFixedExpenses: state.variableFixedExpenses,
        goals: state.goals,
        tags: state.tags,
        transactions: state.transactions,
        audits: state.audits,
      }),
    });

    const json = await res.json();
    if (json.success) {
      return { success: true, message: json.message };
    }
    return { success: false, error: json.error || 'Erro ao sincronizar com Neon' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
