import { AppState } from '../types';

export async function fetchNeonData(): Promise<{ success: boolean; data?: Partial<AppState>; error?: string }> {
  try {
    const res = await fetch('/api/data', {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      let errText = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson.error) errText = errJson.error;
      } catch {
        // resposta não JSON
      }
      throw new Error(errText);
    }

    const json = await res.json();
    if (json.success && json.data) {
      return { success: true, data: json.data };
    }
    return { success: false, error: json.error || 'Erro ao obter dados do Neon' };
  } catch (err: any) {
    console.warn('fetchNeonData aviso:', err?.message || err);
    return { success: false, error: err?.message || String(err) };
  }
}

export async function syncNeonData(state: AppState): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        incomeSources: state.incomeSources,
        exactFixedExpenses: state.exactFixedExpenses,
        variableFixedExpenses: state.variableFixedExpenses,
        goals: state.goals,
        tags: state.tags,
        transactions: state.transactions,
        audits: state.audits,
        marcoZero: state.marcoZero,
      }),
    });

    if (!res.ok) {
      let errText = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson.error) errText = errJson.error;
      } catch {}
      throw new Error(errText);
    }

    const json = await res.json();
    if (json.success) {
      return { success: true, message: json.message };
    }
    return { success: false, error: json.error || 'Erro ao sincronizar com Neon' };
  } catch (err: any) {
    console.warn('syncNeonData aviso:', err?.message || err);
    return { success: false, error: err?.message || String(err) };
  }
}

export async function sendNeonAction(payload: Record<string, any>): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (res.ok && json.success) {
      return { success: true, message: json.message };
    }
    return { success: false, error: json.error || `HTTP ${res.status}` };
  } catch (err: any) {
    console.warn('sendNeonAction aviso:', err?.message || err);
    return { success: false, error: err?.message || String(err) };
  }
}
