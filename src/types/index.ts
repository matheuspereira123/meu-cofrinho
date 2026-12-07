// Types for Meu Cofrinho

export type PaymentMethod = 'Pix' | 'Débito' | 'Crédito' | 'Dinheiro';

export interface Tag {
  id: string;
  name: string;
  color: string; // Tailwind color or hex
  icon?: string;
  isCustom?: boolean;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'expense' | 'income';
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  tagIds: string[];
  createdAt: string;
}

export interface IncomeSource {
  id: string;
  name: string;
  grossAmount: number;
  netAmount: number; // editable or calculated
  type: 'CLT' | 'PJ' | 'Extra' | '13o' | 'Outro';
  frequency: 'monthly' | 'yearly' | 'once';
  active: boolean;
}

export interface ExactFixedExpense {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  remainingInstallments?: number; // e.g. for Notebook parcelas
  isPaid?: boolean; // For month closure
  categoryTagId?: string;
}

export interface VariableFixedExpense {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number; // Teto provisionado
  actualAmount?: number; // Realmente pago no mês
  dueDay: number;
  categoryTagId?: string;
}

export type GoalRule = 'NxSalarioBruto' | 'NxSalarioLiquido' | 'NxCustoFixo' | 'ValorManual';

export interface FinancialGoal {
  id: string;
  name: string;
  targetRule: GoalRule;
  multiplier: number; // e.g. 6x
  manualTargetAmount?: number;
  currentBalance: number;
  category: 'emergency' | 'investment' | 'purchase' | 'other';
  notes?: string;
}

export interface MonthlyAuditRecord {
  monthKey: string; // YYYY-MM
  realWalletBalance: number;
  notes?: string;
  closedAt: string;
}

export interface MarcoZeroConfig {
  enabled: boolean;
  date: string; // YYYY-MM-DD
  initialAccountBalance: number; // Saldo inicial livre em conta corrente
  initialCreditInvoice: number; // Fatura atual do cartão de crédito no Marco Zero
}

export interface AppState {
  incomeSources: IncomeSource[];
  exactFixedExpenses: ExactFixedExpense[];
  variableFixedExpenses: VariableFixedExpense[];
  goals: FinancialGoal[];
  tags: Tag[];
  transactions: Transaction[];
  audits: Record<string, MonthlyAuditRecord>; // key: YYYY-MM
  marcoZero?: MarcoZeroConfig;
  supabaseConfig: {
    url: string;
    anonKey: string;
    autoSync: boolean;
    userEmail?: string;
  };
}
