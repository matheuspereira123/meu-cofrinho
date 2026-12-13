import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  AppState,
  Transaction,
  Tag,
  IncomeSource,
  ExactFixedExpense,
  VariableFixedExpense,
  FinancialGoal,
  MonthlyAuditRecord,
} from '../types';
import { loadLocalState, saveLocalState, getSupabaseClient } from '../services/storage';
import { fetchNeonData, syncNeonData, sendNeonAction } from '../services/neonApi';
import { getCurrentMonthKey } from '../utils/formatters';

export interface MarcoZeroInput {
  initialAccountBalance: number;
  initialCreditInvoice: number;
  initialInvestmentBalance: number;
  caixinhaName?: string;
}

interface FinanceContextType {
  state: AppState;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  isNeonConnected: boolean;
  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  // Tags
  addTag: (tag: Omit<Tag, 'id'>) => void;
  updateTag: (tag: Tag) => void;
  deleteTag: (id: string) => void;
  // Income
  addIncomeSource: (inc: Omit<IncomeSource, 'id'>) => void;
  updateIncomeSource: (inc: IncomeSource) => void;
  deleteIncomeSource: (id: string) => void;
  // Exact Fixed
  addExactExpense: (item: Omit<ExactFixedExpense, 'id'>) => void;
  updateExactExpense: (item: ExactFixedExpense) => void;
  deleteExactExpense: (id: string) => void;
  toggleExactPaid: (id: string) => void;
  // Variable Fixed
  addVariableExpense: (item: Omit<VariableFixedExpense, 'id'>) => void;
  updateVariableExpense: (item: VariableFixedExpense) => void;
  deleteVariableExpense: (id: string) => void;
  setVariableActualAmount: (id: string, actualAmount: number | undefined) => void;
  // Goals
  addGoal: (goal: Omit<FinancialGoal, 'id'>) => void;
  updateGoal: (goal: FinancialGoal) => void;
  deleteGoal: (id: string) => void;
  addGoalContribution: (goalId: string, amount: number) => void;
  // Audit
  saveAuditRecord: (record: MonthlyAuditRecord) => void;
  // Supabase sync
  updateSupabaseConfig: (cfg: Partial<AppState['supabaseConfig']>) => void;
  syncWithSupabase: () => Promise<{ success: boolean; message: string }>;
  // Neon sync
  syncWithNeon: () => Promise<{ success: boolean; message?: string }>;
  // Marco Zero
  resetMarcoZero: (input: MarcoZeroInput) => Promise<{ success: boolean; message: string }>;
  // Full State Import
  replaceState: (newState: AppState) => void;
  resetToInitial: () => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadLocalState);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [isNeonConnected, setIsNeonConnected] = useState<boolean>(false);

  // Ao iniciar, tenta carregar dados do Neon PostgreSQL (Vercel API)
  useEffect(() => {
    let isMounted = true;
    async function initFromNeon() {
      const res = await fetchNeonData();
      if (!isMounted) return;

      if (res.success && res.data) {
        const d = res.data;
        setIsNeonConnected(true);
        setState(prev => ({
          ...prev,
          ...d,
          incomeSources: d.incomeSources?.length ? d.incomeSources : prev.incomeSources,
          tags: d.tags?.length ? d.tags : prev.tags,
          exactFixedExpenses: d.exactFixedExpenses?.length ? d.exactFixedExpenses : prev.exactFixedExpenses,
          variableFixedExpenses: d.variableFixedExpenses?.length ? d.variableFixedExpenses : prev.variableFixedExpenses,
          goals: d.goals?.length ? d.goals : prev.goals,
          transactions: d.transactions ? d.transactions : prev.transactions,
        }));
      } else {
        // Tenta mais uma vez após 2 segundos se a rota ainda estiver aquecendo (cold start)
        setTimeout(async () => {
          if (!isMounted) return;
          const retry = await fetchNeonData();
          if (retry.success && retry.data) {
            setIsNeonConnected(true);
            setState(prev => ({ ...prev, ...retry.data }));
          }
        }, 2000);
      }
    }
    initFromNeon();

    return () => {
      isMounted = false;
    };
  }, []);

  // Persiste no localStorage
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  const syncWithNeon = async (): Promise<{ success: boolean; message?: string }> => {
    const res = await syncNeonData(state);
    if (res.success) {
      setIsNeonConnected(true);
      return { success: true, message: res.message || 'Sincronizado com Neon PostgreSQL!' };
    }
    return { success: false, message: res.error || 'Não foi possível sincronizar com o Neon' };
  };

  const addTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...tx,
      id: 'tx-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      createdAt: new Date().toISOString(),
    };
    setState(prev => {
      const updated = {
        ...prev,
        transactions: [newTx, ...prev.transactions],
      };
      syncNeonData(updated).catch(() => {});
      return updated;
    });
  };

  const updateTransaction = (updated: Transaction) => {
    setState(prev => {
      const next = {
        ...prev,
        transactions: prev.transactions.map(t => (t.id === updated.id ? updated : t)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteTransaction = (id: string) => {
    setState(prev => ({
      ...prev,
      transactions: prev.transactions.filter(t => t.id !== id),
    }));
    sendNeonAction({ action: 'delete_transaction', id }).catch(() => {});
  };

  const addTag = (tag: Omit<Tag, 'id'>) => {
    const newTag: Tag = {
      ...tag,
      id: 'tag-' + Date.now(),
      isCustom: true,
    };
    setState(prev => {
      const next = {
        ...prev,
        tags: [...prev.tags, newTag],
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateTag = (updated: Tag) => {
    setState(prev => {
      const next = {
        ...prev,
        tags: prev.tags.map(t => (t.id === updated.id ? updated : t)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteTag = (id: string) => {
    setState(prev => {
      const next = {
        ...prev,
        tags: prev.tags.filter(t => t.id !== id),
        transactions: prev.transactions.map(tx => ({
          ...tx,
          tagIds: tx.tagIds.filter(tid => tid !== id),
        })),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const addIncomeSource = (inc: Omit<IncomeSource, 'id'>) => {
    const newInc: IncomeSource = {
      ...inc,
      id: 'inc-' + Date.now(),
    };
    setState(prev => {
      const next = {
        ...prev,
        incomeSources: [...prev.incomeSources, newInc],
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateIncomeSource = (updated: IncomeSource) => {
    setState(prev => {
      const next = {
        ...prev,
        incomeSources: prev.incomeSources.map(i => (i.id === updated.id ? updated : i)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteIncomeSource = (id: string) => {
    setState(prev => {
      const next = {
        ...prev,
        incomeSources: prev.incomeSources.filter(i => i.id !== id),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const addExactExpense = (item: Omit<ExactFixedExpense, 'id'>) => {
    const newItem: ExactFixedExpense = {
      ...item,
      id: 'fix-' + Date.now(),
    };
    setState(prev => {
      const next = {
        ...prev,
        exactFixedExpenses: [...prev.exactFixedExpenses, newItem],
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateExactExpense = (updated: ExactFixedExpense) => {
    setState(prev => {
      const next = {
        ...prev,
        exactFixedExpenses: prev.exactFixedExpenses.map(f => (f.id === updated.id ? updated : f)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteExactExpense = (id: string) => {
    setState(prev => {
      const next = {
        ...prev,
        exactFixedExpenses: prev.exactFixedExpenses.filter(f => f.id !== id),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const toggleExactPaid = (id: string) => {
    setState(prev => {
      const next = {
        ...prev,
        exactFixedExpenses: prev.exactFixedExpenses.map(f =>
          f.id === id ? { ...f, isPaid: !f.isPaid } : f
        ),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const addVariableExpense = (item: Omit<VariableFixedExpense, 'id'>) => {
    const newItem: VariableFixedExpense = {
      ...item,
      id: 'var-' + Date.now(),
    };
    setState(prev => {
      const next = {
        ...prev,
        variableFixedExpenses: [...prev.variableFixedExpenses, newItem],
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateVariableExpense = (updated: VariableFixedExpense) => {
    setState(prev => {
      const next = {
        ...prev,
        variableFixedExpenses: prev.variableFixedExpenses.map(v => (v.id === updated.id ? updated : v)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteVariableExpense = (id: string) => {
    setState(prev => {
      const next = {
        ...prev,
        variableFixedExpenses: prev.variableFixedExpenses.filter(v => v.id !== id),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const setVariableActualAmount = (id: string, actualAmount: number | undefined) => {
    setState(prev => {
      const next = {
        ...prev,
        variableFixedExpenses: prev.variableFixedExpenses.map(v =>
          v.id === id ? { ...v, actualAmount } : v
        ),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const addGoal = (goal: Omit<FinancialGoal, 'id'>) => {
    const newGoal: FinancialGoal = {
      ...goal,
      id: 'goal-' + Date.now(),
    };
    setState(prev => {
      const next = {
        ...prev,
        goals: [...prev.goals, newGoal],
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateGoal = (updated: FinancialGoal) => {
    setState(prev => {
      const next = {
        ...prev,
        goals: prev.goals.map(g => (g.id === updated.id ? updated : g)),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const deleteGoal = (id: string) => {
    setState(prev => ({
      ...prev,
      goals: prev.goals.filter(g => g.id !== id),
    }));
    sendNeonAction({ action: 'delete_goal', id }).catch(() => {});
  };

  const addGoalContribution = (goalId: string, amount: number) => {
    setState(prev => {
      const next = {
        ...prev,
        goals: prev.goals.map(g =>
          g.id === goalId ? { ...g, currentBalance: Math.max(0, g.currentBalance + amount) } : g
        ),
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const saveAuditRecord = (record: MonthlyAuditRecord) => {
    setState(prev => {
      const next = {
        ...prev,
        audits: {
          ...prev.audits,
          [record.monthKey]: record,
        },
      };
      syncNeonData(next).catch(() => {});
      return next;
    });
  };

  const updateSupabaseConfig = (cfg: Partial<AppState['supabaseConfig']>) => {
    setState(prev => ({
      ...prev,
      supabaseConfig: {
        ...prev.supabaseConfig,
        ...cfg,
      },
    }));
  };

  const syncWithSupabase = async (): Promise<{ success: boolean; message: string }> => {
    const { url, anonKey } = state.supabaseConfig;
    if (!url || !anonKey) {
      return { success: false, message: 'URL ou Chave Anon do Supabase não configurados.' };
    }
    const client = getSupabaseClient(url, anonKey);
    if (!client) {
      return { success: false, message: 'Não foi possível conectar ao Supabase com as credenciais.' };
    }

    try {
      const { error } = await client.from('meu_cofrinho_data').upsert({
        user_id: state.supabaseConfig.userEmail || 'default_user',
        payload: state,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        return { success: false, message: `Erro no Supabase: ${error.message}` };
      }
      return { success: true, message: 'Dados sincronizados com o Supabase com sucesso!' };
    } catch (err: any) {
      return { success: false, message: `Exceção ao sincronizar: ${err?.message || err}` };
    }
  };

  const resetMarcoZero = async (input: MarcoZeroInput): Promise<{ success: boolean; message: string }> => {
    const today = new Date().toISOString().split('T')[0];
    const caixinhaLabel = (input.caixinhaName || 'Caixinha Turbo Nubank').trim();

    const newMarcoZero = {
      enabled: true,
      date: today,
      initialAccountBalance: Math.max(0, input.initialAccountBalance),
      initialCreditInvoice: Math.max(0, input.initialCreditInvoice),
    };

    // Atualiza ou cria a Caixinha de Investimento com o saldo informado
    const existingInvestment = state.goals.find(g => g.category === 'investment');
    const updatedGoals: FinancialGoal[] = existingInvestment
      ? state.goals.map(g =>
          g.id === existingInvestment.id
            ? { ...g, name: caixinhaLabel, currentBalance: Math.max(0, input.initialInvestmentBalance) }
            : g
        )
      : [
          ...state.goals,
          {
            id: 'goal-caixinha-1',
            name: caixinhaLabel,
            targetRule: 'ValorManual',
            multiplier: 1,
            manualTargetAmount: Math.max(1000, input.initialInvestmentBalance * 2 || 5000),
            currentBalance: Math.max(0, input.initialInvestmentBalance),
            category: 'investment',
            notes: 'Saldo investido separado da conta corrente',
          },
        ];

    const resetExact = state.exactFixedExpenses.map(e => ({ ...e, isPaid: false }));
    const resetVariable = state.variableFixedExpenses.map(v => ({ ...v, actualAmount: undefined }));

    setState(prev => ({
      ...prev,
      transactions: [],
      audits: {},
      marcoZero: newMarcoZero,
      goals: updatedGoals,
      exactFixedExpenses: resetExact,
      variableFixedExpenses: resetVariable,
    }));

    const res = await sendNeonAction({
      action: 'marco_zero_reset',
      marcoZero: newMarcoZero,
      goals: updatedGoals,
      exactFixedExpenses: resetExact,
      variableFixedExpenses: resetVariable,
    });

    if (res.success) {
      setIsNeonConnected(true);
      return { success: true, message: 'Marco Zero aplicado! Lançamentos de teste limpos no dispositivo e no Neon.' };
    }
    return {
      success: true,
      message: 'Marco Zero aplicado localmente! (Sincronize com o Neon quando estiver online).',
    };
  };

  const replaceState = (newState: AppState) => {
    setState(newState);
    syncNeonData(newState).catch(() => {});
  };

  const resetToInitial = () => {
    localStorage.removeItem('meu_cofrinho_data_v1');
    window.location.reload();
  };

  return (
    <FinanceContext.Provider
      value={{
        state,
        selectedMonth,
        setSelectedMonth,
        isNeonConnected,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addTag,
        updateTag,
        deleteTag,
        addIncomeSource,
        updateIncomeSource,
        deleteIncomeSource,
        addExactExpense,
        updateExactExpense,
        deleteExactExpense,
        toggleExactPaid,
        addVariableExpense,
        updateVariableExpense,
        deleteVariableExpense,
        setVariableActualAmount,
        addGoal,
        updateGoal,
        deleteGoal,
        addGoalContribution,
        saveAuditRecord,
        updateSupabaseConfig,
        syncWithSupabase,
        syncWithNeon,
        resetMarcoZero,
        replaceState,
        resetToInitial,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance deve ser usado dentro de FinanceProvider');
  return ctx;
}
