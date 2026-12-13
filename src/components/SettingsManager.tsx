import React, { useState, useEffect } from 'react';
import { useFinance } from '../context/FinanceContext';
import {
  IncomeSource,
  ExactFixedExpense,
  VariableFixedExpense,
  FinancialGoal,
  GoalRule,
} from '../types';
import { formatCurrency } from '../utils/formatters';
import {
  Settings,
  Plus,
  Trash2,
  Edit3,
  DollarSign,
  Calendar,
  Layers,
  Target,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Smartphone,
  Copy,
  Check,
  Send,
  Zap,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';

export type SettingsTab = 'income' | 'exact' | 'variable' | 'goals' | 'automation' | 'marcozero';

export const SettingsManager: React.FC<{ initialTab?: SettingsTab }> = ({ initialTab }) => {
  const {
    state,
    addIncomeSource,
    updateIncomeSource,
    deleteIncomeSource,
    addExactExpense,
    updateExactExpense,
    deleteExactExpense,
    addVariableExpense,
    updateVariableExpense,
    deleteVariableExpense,
    addGoal,
    updateGoal,
    deleteGoal,
    resetMarcoZero,
  } = useFinance();

  // Tab
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab || 'income');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Marco Zero states
  const [mzAccountBalance, setMzAccountBalance] = useState(
    state.marcoZero?.initialAccountBalance?.toString() || '0'
  );
  const [mzCreditInvoice, setMzCreditInvoice] = useState(
    state.marcoZero?.initialCreditInvoice?.toString() || '0'
  );
  const [mzInvestmentBalance, setMzInvestmentBalance] = useState(
    state.goals.find(g => g.category === 'investment')?.currentBalance?.toString() || '0'
  );
  const [mzCaixinhaName, setMzCaixinhaName] = useState(
    state.goals.find(g => g.category === 'investment')?.name || 'Caixinha Turbo Nubank'
  );
  const [isResettingMz, setIsResettingMz] = useState(false);
  const [mzStatusMsg, setMzStatusMsg] = useState<string | null>(null);

  // Income modal/form states
  const [incomeName, setIncomeName] = useState('');
  const [incomeGross, setIncomeGross] = useState('');
  const [incomeNet, setIncomeNet] = useState('');
  const [incomeType, setIncomeType] = useState<IncomeSource['type']>('CLT');
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [showIncomeForm, setShowIncomeForm] = useState(false);

  // Exact fixed modal/form states
  const [exactName, setExactName] = useState('');
  const [exactAmount, setExactAmount] = useState('');
  const [exactDueDay, setExactDueDay] = useState('10');
  const [exactInstallments, setExactInstallments] = useState('');
  const [editingExactId, setEditingExactId] = useState<string | null>(null);
  const [showExactForm, setShowExactForm] = useState(false);

  // Variable fixed states
  const [varName, setVarName] = useState('');
  const [varMin, setVarMin] = useState('');
  const [varMax, setVarMax] = useState('');
  const [varDueDay, setVarDueDay] = useState('15');
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [showVarForm, setShowVarForm] = useState(false);

  // Goals states
  const [goalName, setGoalName] = useState('');
  const [goalRule, setGoalRule] = useState<GoalRule>('NxSalarioBruto');
  const [goalMultiplier, setGoalMultiplier] = useState('6');
  const [goalManualAmount, setGoalManualAmount] = useState('');
  const [goalNotes, setGoalNotes] = useState('');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [showGoalForm, setShowGoalForm] = useState(false);

  // Automation / Webhook states
  const [webhookTestText, setWebhookTestText] = useState('Você pagou R$ 18,50 em Supermercado Dia');
  const [webhookStatus, setWebhookStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const webhookBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhook` : 'https://seu-app.vercel.app/api/webhook';

  // Calculations for base salary and fixed cost
  const totalGrossIncome = state.incomeSources.reduce((acc, i) => acc + (i.active ? i.grossAmount : 0), 0);
  const totalNetIncome = state.incomeSources.reduce((acc, i) => acc + (i.active ? i.netAmount : 0), 0);
  const totalExactFixed = state.exactFixedExpenses.reduce((acc, e) => acc + e.amount, 0);
  const totalVariableProvisioned = state.variableFixedExpenses.reduce((acc, e) => acc + e.maxAmount, 0);
  const totalFixedBase = totalExactFixed + totalVariableProvisioned;

  // Handlers for Income
  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const gross = parseFloat(incomeGross.replace(',', '.'));
    let net = parseFloat(incomeNet.replace(',', '.'));
    if (isNaN(net) || net <= 0) {
      net = gross <= 3000 ? gross * 0.915 : gross * 0.85;
    }
    if (isNaN(gross) || gross <= 0) return;

    if (editingIncomeId) {
      const existing = state.incomeSources.find(i => i.id === editingIncomeId);
      if (existing) {
        updateIncomeSource({
          ...existing,
          name: incomeName.trim(),
          grossAmount: gross,
          netAmount: net,
          type: incomeType,
        });
      }
      setEditingIncomeId(null);
    } else {
      addIncomeSource({
        name: incomeName.trim(),
        grossAmount: gross,
        netAmount: net,
        type: incomeType,
        frequency: 'monthly',
        active: true,
      });
    }
    setIncomeName('');
    setIncomeGross('');
    setIncomeNet('');
    setShowIncomeForm(false);
  };

  // Handlers for Exact
  const handleSaveExact = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(exactAmount.replace(',', '.'));
    const due = parseInt(exactDueDay, 10) || 1;
    const inst = exactInstallments ? parseInt(exactInstallments, 10) : undefined;
    if (isNaN(amt) || amt <= 0 || !exactName.trim()) return;

    if (editingExactId) {
      const existing = state.exactFixedExpenses.find(e => e.id === editingExactId);
      if (existing) {
        updateExactExpense({
          ...existing,
          name: exactName.trim(),
          amount: amt,
          dueDay: due,
          remainingInstallments: inst,
        });
      }
      setEditingExactId(null);
    } else {
      addExactExpense({
        name: exactName.trim(),
        amount: amt,
        dueDay: due,
        remainingInstallments: inst,
        isPaid: false,
      });
    }
    setExactName('');
    setExactAmount('');
    setExactInstallments('');
    setShowExactForm(false);
  };

  // Handlers for Variable
  const handleSaveVariable = (e: React.FormEvent) => {
    e.preventDefault();
    const min = parseFloat(varMin.replace(',', '.'));
    const max = parseFloat(varMax.replace(',', '.'));
    const due = parseInt(varDueDay, 10) || 15;
    if (isNaN(min) || isNaN(max) || min < 0 || max < min || !varName.trim()) return;

    if (editingVarId) {
      const existing = state.variableFixedExpenses.find(v => v.id === editingVarId);
      if (existing) {
        updateVariableExpense({
          ...existing,
          name: varName.trim(),
          minAmount: min,
          maxAmount: max,
          dueDay: due,
        });
      }
      setEditingVarId(null);
    } else {
      addVariableExpense({
        name: varName.trim(),
        minAmount: min,
        maxAmount: max,
        dueDay: due,
      });
    }
    setVarName('');
    setVarMin('');
    setVarMax('');
    setShowVarForm(false);
  };

  // Handlers for Goals
  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const mult = parseFloat(goalMultiplier) || 6;
    const manual = goalManualAmount ? parseFloat(goalManualAmount.replace(',', '.')) : undefined;
    if (!goalName.trim()) return;

    if (editingGoalId) {
      const existing = state.goals.find(g => g.id === editingGoalId);
      if (existing) {
        updateGoal({
          ...existing,
          name: goalName.trim(),
          targetRule: goalRule,
          multiplier: mult,
          manualTargetAmount: manual,
          notes: goalNotes.trim(),
        });
      }
      setEditingGoalId(null);
    } else {
      addGoal({
        name: goalName.trim(),
        targetRule: goalRule,
        multiplier: mult,
        manualTargetAmount: manual,
        currentBalance: 0,
        category: 'emergency',
        notes: goalNotes.trim(),
      });
    }
    setGoalName('');
    setGoalNotes('');
    setGoalManualAmount('');
    setShowGoalForm(false);
  };

  const getComputedGoalTarget = (goal: FinancialGoal): number => {
    if (goal.targetRule === 'ValorManual' && goal.manualTargetAmount) {
      return goal.manualTargetAmount;
    }
    if (goal.targetRule === 'NxSalarioBruto') {
      return totalGrossIncome * goal.multiplier;
    }
    if (goal.targetRule === 'NxSalarioLiquido') {
      return totalNetIncome * goal.multiplier;
    }
    if (goal.targetRule === 'NxCustoFixo') {
      return totalFixedBase * goal.multiplier;
    }
    return goal.manualTargetAmount || 18000;
  };

  // Testar Webhook
  const handleTestWebhook = async () => {
    setIsTestingWebhook(true);
    setWebhookStatus(null);

    try {
      const res = await fetch('/api/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer 1306',
        },
        body: JSON.stringify({
          textoNotificacao: webhookTestText,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.ignored) {
          setWebhookStatus({
            type: 'success',
            message: `Ignorado corretamente: ${data.message}`,
          });
        } else {
          setWebhookStatus({
            type: 'success',
            message: `Sucesso! [${data.transaction?.type === 'income' ? 'Entrada' : 'Saída'}] "${data.transaction?.description}" - ${formatCurrency(data.transaction?.amount)} (${data.transaction?.paymentMethod}) na tag ${data.transaction?.tags?.[0]}`,
          });
        }
      } else {
        setWebhookStatus({
          type: 'error',
          message: data.error || 'Falha ao processar notificação no webhook.',
        });
      }
    } catch (err: any) {
      setWebhookStatus({
        type: 'error',
        message: `Erro na requisição: ${err.message}`,
      });
    } finally {
      setIsTestingWebhook(false);
    }
  };

  const handleCopyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookBaseUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Configurações & Cadastros Recorrentes</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Nenhuma regra fica presa no código. Edite rendas, contas fixas, metas e configure automações.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-stretch sm:self-auto overflow-x-auto">
          <button
            onClick={() => setActiveTab('income')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              activeTab === 'income' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            💰 Renda ({state.incomeSources.length})
          </button>
          <button
            onClick={() => setActiveTab('marcozero')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition whitespace-nowrap cursor-pointer flex items-center gap-1 ${
              activeTab === 'marcozero' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-700 bg-rose-50'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Marco Zero
          </button>
          <button
            onClick={() => setActiveTab('exact')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              activeTab === 'exact' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            📋 Fixas Exatas ({state.exactFixedExpenses.length})
          </button>
          <button
            onClick={() => setActiveTab('variable')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              activeTab === 'variable' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            ⚡ Fixas Variáveis ({state.variableFixedExpenses.length})
          </button>
          <button
            onClick={() => setActiveTab('goals')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              activeTab === 'goals' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            🎯 Metas ({state.goals.length})
          </button>
          <button
            onClick={() => setActiveTab('automation')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition whitespace-nowrap cursor-pointer flex items-center gap-1 ${
              activeTab === 'automation' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700 bg-emerald-50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Webhooks Auto
          </button>
        </div>
      </div>

      {/* TAB 6: RESET MARCO ZERO */}
      {activeTab === 'marcozero' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-2xl border-2 border-rose-200 shadow-sm space-y-5">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Reset Marco Zero (Iniciar Controle Real do Zero)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Limpa todos os lançamentos de teste anteriores no app e no banco Neon, mantendo suas contas fixas e tags, e define os saldos reais de partida de hoje.
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!confirm('Tem certeza que deseja limpar todos os lançamentos anteriores e iniciar o Marco Zero com esses saldos?')) {
                  return;
                }
                setIsResettingMz(true);
                setMzStatusMsg(null);
                const parseNum = (s: string) => parseFloat(s.replace(',', '.')) || 0;
                const res = await resetMarcoZero({
                  initialAccountBalance: parseNum(mzAccountBalance),
                  initialCreditInvoice: parseNum(mzCreditInvoice),
                  initialInvestmentBalance: parseNum(mzInvestmentBalance),
                  caixinhaName: mzCaixinhaName,
                });
                setIsResettingMz(false);
                setMzStatusMsg(res.message);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Saldo Inicial Livre em Conta (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 1250,00"
                    value={mzAccountBalance}
                    onChange={(e) => setMzAccountBalance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Dinheiro disponível hoje na conta corrente / Pix.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fatura Atual do Cartão de Crédito (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 420,00"
                    value={mzCreditInvoice}
                    onChange={(e) => setMzCreditInvoice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Valor já acumulado na fatura aberta do cartão.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome da Caixinha / Investimento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Caixinha Turbo Nubank"
                    value={mzCaixinhaName}
                    onChange={(e) => setMzCaixinhaName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Saldo em Investimentos / Caixinha (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 500,00"
                    value={mzInvestmentBalance}
                    onChange={(e) => setMzInvestmentBalance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Ficará separado do seu saldo livre em conta.</p>
                </div>
              </div>

              {mzStatusMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{mzStatusMsg}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isResettingMz}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-extrabold rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  {isResettingMz ? 'Aplicando Marco Zero...' : 'Executar Reset Marco Zero'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: AUTOMATION GOOGLE PAY (WEBHOOK) */}
      {activeTab === 'automation' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 rounded-2xl shadow-md space-y-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  Automação de Pagamentos por Aproximação (Google Pay / Carteira)
                </h2>
                <p className="text-xs text-slate-300">
                  Cadastre gastos automaticamente no banco Neon no exato instante em que aproximar seu celular na maquininha!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-2">
                <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                  1. URL do seu Webhook
                </span>
                <div className="flex items-center gap-2 bg-slate-950/60 p-2.5 rounded-lg border border-white/10">
                  <input
                    type="text"
                    readOnly
                    value={webhookBaseUrl}
                    className="w-full bg-transparent text-slate-200 text-xs font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyWebhookUrl}
                    className="p-1.5 bg-white/10 hover:bg-white/20 rounded-md text-white transition cursor-pointer flex items-center gap-1"
                    title="Copiar URL"
                  >
                    {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-300">
                  Método HTTP: <strong className="text-white">POST</strong> | Cabeçalho de Segurança:{' '}
                  <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300 font-mono">Authorization: Bearer 1306</code>
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-2">
                <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                  2. Como integrar no Android (Tasker / MacroDroid)
                </span>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  Crie um gatilho para quando chegar uma notificação da <strong>Carteira do Google</strong> ou do app do seu banco e adicione uma ação de <strong>Requisição HTTP POST</strong> enviando o JSON:
                </p>
                <pre className="bg-slate-950/80 p-2 rounded-lg text-[10px] text-emerald-400 font-mono overflow-x-auto">
{`{
  "textoNotificacao": "%notification_text%"
}`}
                </pre>
              </div>
            </div>

            {/* Testador ao vivo do Webhook */}
            <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-3">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-emerald-400" />
                Testar o Webhook Agora (Simular Notificação)
              </span>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setWebhookTestText('Nubank: Compra aprovada no valor de R$ 24,90 em Padaria Pão Quente')}
                  className="px-2.5 py-1 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 rounded-lg text-[11px] text-purple-200 cursor-pointer"
                >
                  💜 Nubank Crédito
                </button>
                <button
                  type="button"
                  onClick={() => setWebhookTestText('PicPay: João Silva enviou R$ 150,00 para você via Pix')}
                  className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 rounded-lg text-[11px] text-emerald-200 cursor-pointer"
                >
                  💚 PicPay Entrada
                </button>
                <button
                  type="button"
                  onClick={() => setWebhookTestText('PicPay: Você pagou R$ 32,00 para Lanchonete Bom Sabor')}
                  className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 rounded-lg text-[11px] text-rose-200 cursor-pointer"
                >
                  💸 PicPay Saída
                </button>
                <button
                  type="button"
                  onClick={() => setWebhookTestText('Nubank: Aproveite empréstimo pré-aprovado de até R$ 5.000,00!')}
                  className="px-2.5 py-1 bg-slate-500/20 hover:bg-slate-500/30 border border-slate-400/30 rounded-lg text-[11px] text-slate-300 cursor-pointer"
                >
                  🚫 Promo Ignorada
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={webhookTestText}
                  onChange={(e) => setWebhookTestText(e.target.value)}
                  placeholder='Ex: "Você pagou R$ 18,50 em Supermercado Dia"'
                  className="flex-1 px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-xs text-white outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <button
                  type="button"
                  onClick={handleTestWebhook}
                  disabled={isTestingWebhook}
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isTestingWebhook ? 'Enviando...' : 'Testar Webhook'}
                </button>
              </div>

              {webhookStatus && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                    webhookStatus.type === 'success'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {webhookStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />}
                  <span>{webhookStatus.message}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: INCOME SOURCES */}
      {activeTab === 'income' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">Fontes de Renda Mensal</h2>
              <p className="text-xs text-slate-400">
                Total Bruto: <strong className="text-slate-700">{formatCurrency(totalGrossIncome)}</strong> | Líquido Estimado:{' '}
                <strong className="text-emerald-700">{formatCurrency(totalNetIncome)}</strong>
              </p>
            </div>
            <button
              onClick={() => {
                setEditingIncomeId(null);
                setIncomeName('');
                setIncomeGross('');
                setIncomeNet('');
                setShowIncomeForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Adicionar Renda
            </button>
          </div>

          {showIncomeForm && (
            <form onSubmit={handleSaveIncome} className="bg-white p-4 rounded-2xl border-2 border-emerald-500 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {editingIncomeId ? 'Editar Fonte de Renda' : 'Cadastrar Nova Renda'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome / Descrição</label>
                  <input
                    type="text"
                    placeholder="Ex: Salário CLT, Freelance, Aluguel..."
                    value={incomeName}
                    onChange={(e) => setIncomeName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Salário Bruto (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="3000,00"
                    value={incomeGross}
                    onChange={(e) => setIncomeGross(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Líquido Real (R$) <span className="text-slate-400 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="2747,00"
                    value={incomeNet}
                    onChange={(e) => setIncomeNet(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIncomeForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer">
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.incomeSources.map((inc) => (
              <div key={inc.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {inc.type}
                    </span>
                    <h3 className="font-bold text-slate-800 text-sm">{inc.name}</h3>
                  </div>
                  <div className="mt-2 text-xs space-y-0.5">
                    <p className="text-slate-500">
                      Bruto: <span className="font-semibold text-slate-800">{formatCurrency(inc.grossAmount)}</span>
                    </p>
                    <p className="text-emerald-700">
                      Líquido na Conta: <span className="font-bold">{formatCurrency(inc.netAmount)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingIncomeId(inc.id);
                      setIncomeName(inc.name);
                      setIncomeGross(inc.grossAmount.toString());
                      setIncomeNet(inc.netAmount.toString());
                      setIncomeType(inc.type);
                      setShowIncomeForm(true);
                    }}
                    className="p-2 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir ${inc.name}?`)) deleteIncomeSource(inc.id);
                    }}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: EXACT FIXED EXPENSES */}
      {activeTab === 'exact' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">Contas Fixas de Valor Exato</h2>
              <p className="text-xs text-slate-400">
                Total Mensal Comprometido: <strong className="text-rose-600">{formatCurrency(totalExactFixed)}</strong>
              </p>
            </div>
            <button
              onClick={() => {
                setEditingExactId(null);
                setExactName('');
                setExactAmount('');
                setExactDueDay('10');
                setExactInstallments('');
                setShowExactForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nova Conta Fixa
            </button>
          </div>

          {showExactForm && (
            <form onSubmit={handleSaveExact} className="bg-white p-4 rounded-2xl border-2 border-emerald-500 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {editingExactId ? 'Editar Conta Fixa' : 'Cadastrar Nova Conta Fixa'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Conta / Serviço</label>
                  <input
                    type="text"
                    placeholder="Ex: Netflix, Wi-Fi, Parcela..."
                    value={exactName}
                    onChange={(e) => setExactName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valor Exato (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="100,00"
                    value={exactAmount}
                    onChange={(e) => setExactAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dia do Vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={exactDueDay}
                    onChange={(e) => setExactDueDay(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Parcelas Restantes <span className="text-slate-400 font-normal">(deixe em branco se for assinatura contínua)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Ex: 8 (para notebook ou empréstimo)"
                    value={exactInstallments}
                    onChange={(e) => setExactInstallments(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExactForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer">
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {state.exactFixedExpenses.map((f) => (
              <div key={f.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">{f.name}</h3>
                  <p className="text-lg font-black text-slate-900 mt-1">{formatCurrency(f.amount)}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md">Vence dia {f.dueDay}</span>
                    {f.remainingInstallments !== undefined && (
                      <span className="bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded-md">
                        {f.remainingInstallments} parcelas rest.
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingExactId(f.id);
                      setExactName(f.name);
                      setExactAmount(f.amount.toString());
                      setExactDueDay(f.dueDay.toString());
                      setExactInstallments(f.remainingInstallments?.toString() || '');
                      setShowExactForm(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir conta fixa ${f.name}?`)) deleteExactExpense(f.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: VARIABLE FIXED EXPENSES */}
      {activeTab === 'variable' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">Contas Fixas de Valor Variável (Min & Max)</h2>
              <p className="text-xs text-slate-400">
                Regra de Ouro: O sistema provisiona o <strong className="text-amber-700">Teto Máximo</strong> no início do mês.
                Se a conta vier menor, a sobra é liberada para investimentos!
              </p>
            </div>
            <button
              onClick={() => {
                setEditingVarId(null);
                setVarName('');
                setVarMin('');
                setVarMax('');
                setVarDueDay('15');
                setShowVarForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Adicionar Variável
            </button>
          </div>

          {showVarForm && (
            <form onSubmit={handleSaveVariable} className="bg-white p-4 rounded-2xl border-2 border-emerald-500 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {editingVarId ? 'Editar Despesa Variável' : 'Nova Despesa Variável'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome</label>
                  <input
                    type="text"
                    placeholder="Ex: Energia Elétrica, Gasolina, Gás..."
                    value={varName}
                    onChange={(e) => setVarName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mínimo Histórico (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="200,00"
                    value={varMin}
                    onChange={(e) => setVarMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Máximo / Teto Provisionado (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="300,00"
                    value={varMax}
                    onChange={(e) => setVarMax(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVarForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer">
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.variableFixedExpenses.map((v) => (
              <div key={v.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">{v.name}</h3>
                  <div className="mt-2 text-xs space-y-1">
                    <p className="text-slate-500">
                      Faixa: <span className="font-semibold text-slate-700">{formatCurrency(v.minAmount)}</span> a{' '}
                      <span className="font-semibold text-slate-700">{formatCurrency(v.maxAmount)}</span>
                    </p>
                    <p className="text-amber-800 font-medium">
                      🛡️ Teto Provisionado: <strong>{formatCurrency(v.maxAmount)}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingVarId(v.id);
                      setVarName(v.name);
                      setVarMin(v.minAmount.toString());
                      setVarMax(v.maxAmount.toString());
                      setVarDueDay(v.dueDay.toString());
                      setShowVarForm(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir ${v.name}?`)) deleteVariableExpense(v.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: GOALS & OBJECTIVES */}
      {activeTab === 'goals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">Objetivos & Reserva de Emergência</h2>
              <p className="text-xs text-slate-400">
                Alterne regras entre Salário Bruto, Salário Líquido, Custo Fixo ou Valor Manual.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingGoalId(null);
                setGoalName('');
                setGoalRule('NxSalarioBruto');
                setGoalMultiplier('6');
                setGoalManualAmount('');
                setGoalNotes('');
                setShowGoalForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nova Meta
            </button>
          </div>

          {showGoalForm && (
            <form onSubmit={handleSaveGoal} className="bg-white p-4 rounded-2xl border-2 border-emerald-500 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {editingGoalId ? 'Editar Objetivo Financeiro' : 'Cadastrar Novo Objetivo'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Objetivo</label>
                  <input
                    type="text"
                    placeholder="Ex: Reserva de Emergência, Troca de Carro..."
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Regra de Cálculo</label>
                  <select
                    value={goalRule}
                    onChange={(e) => setGoalRule(e.target.value as GoalRule)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="NxSalarioBruto">Nx Salário Bruto (Recomendado)</option>
                    <option value="NxSalarioLiquido">Nx Salário Líquido</option>
                    <option value="NxCustoFixo">Nx Custo Fixo Mensal</option>
                    <option value="ValorManual">Valor Fixo Personalizado</option>
                  </select>
                </div>
                {goalRule !== 'ValorManual' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Multiplicador (Meses)</label>
                    <input
                      type="number"
                      min="1"
                      max="36"
                      value={goalMultiplier}
                      onChange={(e) => setGoalMultiplier(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Meta em Reais (R$)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="18000,00"
                      value={goalManualAmount}
                      onChange={(e) => setGoalManualAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notas / Dica de Investimento</label>
                <input
                  type="text"
                  placeholder="Ex: Alocar 100% em Tesouro Selic ou CDB 100% CDI com liquidez diária"
                  value={goalNotes}
                  onChange={(e) => setGoalNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer">
                  Salvar Meta
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.goals.map((g) => {
              const target = getComputedGoalTarget(g);
              const progressPct = Math.min(100, Math.round((g.currentBalance / target) * 100)) || 0;

              return (
                <div key={g.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <Target className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base">{g.name}</h3>
                        <p className="text-xs text-slate-400">
                          Regra: {g.targetRule === 'NxSalarioBruto' && `${g.multiplier}x Salário Bruto`}
                          {g.targetRule === 'NxSalarioLiquido' && `${g.multiplier}x Salário Líquido`}
                          {g.targetRule === 'NxCustoFixo' && `${g.multiplier}x Custo Fixo Mensal`}
                          {g.targetRule === 'ValorManual' && 'Valor Fixo Personalizado'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingGoalId(g.id);
                          setGoalName(g.name);
                          setGoalRule(g.targetRule);
                          setGoalMultiplier(g.multiplier.toString());
                          setGoalManualAmount(g.manualTargetAmount?.toString() || '');
                          setGoalNotes(g.notes || '');
                          setShowGoalForm(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Excluir meta ${g.name}?`)) deleteGoal(g.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-500">Saldo Atual: {formatCurrency(g.currentBalance)}</span>
                      <span className="text-emerald-700">Meta: {formatCurrency(target)}</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="text-right text-[11px] font-bold text-emerald-700">{progressPct}% concluído</div>
                  </div>

                  {g.notes && (
                    <div className="p-2.5 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-200/60 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <p>{g.notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
