import { AppState } from './types';

export const INITIAL_TAGS = [
  { id: 'tag-1', name: 'Alimentação / Mercado', color: '#10b981', icon: 'ShoppingCart' },
  { id: 'tag-2', name: 'Lanche / Marmita', color: '#f59e0b', icon: 'Utensils' },
  { id: 'tag-3', name: 'Água / Bebidas', color: '#06b6d4', icon: 'Coffee' },
  { id: 'tag-4', name: 'Carro / Manutenção', color: '#6366f1', icon: 'Car' },
  { id: 'tag-5', name: 'Saúde / Farmácia', color: '#ef4444', icon: 'HeartPulse' },
  { id: 'tag-6', name: 'Lazer / Saídas', color: '#ec4899', icon: 'PartyPopper' },
  { id: 'tag-7', name: 'Compras / Vestuário', color: '#8b5cf6', icon: 'ShoppingBag' },
  { id: 'tag-8', name: 'Imprevistos', color: '#f97316', icon: 'AlertTriangle' },
  { id: 'tag-9', name: 'Renda Extra', color: '#14b8a6', icon: 'BadgeDollarSign' },
];

export const INITIAL_STATE: AppState = {
  incomeSources: [
    {
      id: 'inc-1',
      name: 'Salário CLT Principal',
      grossAmount: 3000.0,
      netAmount: 2747.0, // Líquido estimado (~INSS 253,00)
      type: 'CLT',
      frequency: 'monthly',
      active: true,
    },
  ],
  exactFixedExpenses: [
    { id: 'fix-1', name: 'Wi-Fi', amount: 100.0, dueDay: 10, isPaid: false },
    { id: 'fix-2', name: 'Netflix', amount: 25.9, dueDay: 15, isPaid: false },
    { id: 'fix-3', name: 'Internet Celular', amount: 80.0, dueDay: 10, isPaid: false },
    { id: 'fix-4', name: 'Disney+', amount: 29.9, dueDay: 20, isPaid: false },
    {
      id: 'fix-5',
      name: 'Parcela Notebook',
      amount: 223.26,
      dueDay: 5,
      remainingInstallments: 8,
      isPaid: false,
    },
    { id: 'fix-6', name: 'Spotify', amount: 23.9, dueDay: 22, isPaid: false },
  ],
  variableFixedExpenses: [
    {
      id: 'var-1',
      name: 'Energia',
      minAmount: 200.0,
      maxAmount: 300.0,
      actualAmount: undefined,
      dueDay: 15,
    },
    {
      id: 'var-2',
      name: 'Gasolina',
      minAmount: 100.0,
      maxAmount: 250.0,
      actualAmount: undefined,
      dueDay: 25,
    },
  ],
  goals: [
    {
      id: 'goal-1',
      name: 'Reserva de Emergência',
      targetRule: 'NxSalarioBruto',
      multiplier: 6, // 6x Salário Bruto = R$ 18.000,00
      manualTargetAmount: 18000.0,
      currentBalance: 0.0,
      category: 'emergency',
      notes: '6 meses de salário bruto em liquidez diária (Tesouro Selic / CDB 100% CDI)',
    },
  ],
  tags: INITIAL_TAGS,
  transactions: [
    // Lançamentos de demonstração realistas para o usuário ver o poder do sistema
    {
      id: 'tx-1',
      description: 'Água mineral com gás',
      amount: 2.5,
      type: 'expense',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Pix',
      tagIds: ['tag-3'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'tx-2',
      description: 'Marmita almoço executivo',
      amount: 24.9,
      type: 'expense',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Débito',
      tagIds: ['tag-2'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'tx-3',
      description: 'Compras semanais mercado',
      amount: 184.3,
      type: 'expense',
      date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
      paymentMethod: 'Crédito',
      tagIds: ['tag-1'],
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  audits: {},
  supabaseConfig: {
    url: '',
    anonKey: '',
    autoSync: false,
    userEmail: '',
  },
};
