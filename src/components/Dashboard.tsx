import React, { useState, useMemo } from 'react';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod } from '../types';
import { formatCurrency, formatDateBR, getMonthYearLabel } from '../utils/formatters';
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  CreditCard,
  Calendar,
  Filter,
  Trash2,
  Tag as TagIcon,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  DollarSign,
  PiggyBank,
  Plus
} from 'lucide-react';

export const Dashboard: React.FC<{ onOpenQuickLaunch: () => void }> = ({ onOpenQuickLaunch }) => {
  const {
    state,
    selectedMonth,
    setSelectedMonth,
    deleteTransaction,
    toggleExactPaid,
    setVariableActualAmount,
    addGoal,
    addGoalContribution,
    addTransaction,
  } = useFinance();

  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Estados para Caixinhas / Investimentos
  const [activeCaixinhaId, setActiveCaixinhaId] = useState<string | null>(null);
  const [caixinhaActionType, setCaixinhaActionType] = useState<'aporte' | 'rendimento'>('aporte');
  const [caixinhaAmountStr, setCaixinhaAmountStr] = useState('');
  const [deductFromAccount, setDeductFromAccount] = useState(true);
  const [showNewCaixinhaForm, setShowNewCaixinhaForm] = useState(false);
  const [newCaixinhaName, setNewCaixinhaName] = useState('');
  const [newCaixinhaBalance, setNewCaixinhaBalance] = useState('');

  // Month transactions
  const monthTransactions = useMemo(() => {
    return state.transactions.filter(t => t.date.startsWith(selectedMonth));
  }, [state.transactions, selectedMonth]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter(t => {
      if (paymentFilter !== 'all' && t.paymentMethod !== paymentFilter) return false;
      if (tagFilter !== 'all' && !t.tagIds.includes(tagFilter)) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        if (!t.description.toLowerCase().includes(query)) return false;
      }
      return true;
    });
  }, [monthTransactions, paymentFilter, tagFilter, searchQuery]);

  // Calculations
  const activeSalaryNet = useMemo(() => {
    return state.incomeSources.filter(i => i.active).reduce((acc, i) => acc + i.netAmount, 0);
  }, [state.incomeSources]);

  const activeSalaryGross = useMemo(() => {
    return state.incomeSources.filter(i => i.active).reduce((acc, i) => acc + i.grossAmount, 0);
  }, [state.incomeSources]);

  const manualIncomes = useMemo(() => {
    return monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions]);

  const totalIncomes = activeSalaryNet + manualIncomes;

  const totalExactFixed = useMemo(() => {
    return state.exactFixedExpenses.reduce((acc, e) => acc + e.amount, 0);
  }, [state.exactFixedExpenses]);

  const totalVariableProvisioned = useMemo(() => {
    return state.variableFixedExpenses.reduce((acc, v) => acc + v.maxAmount, 0);
  }, [state.variableFixedExpenses]);

  const totalVariableActual = useMemo(() => {
    return state.variableFixedExpenses.reduce(
      (acc, v) => acc + (v.actualAmount !== undefined ? v.actualAmount : v.maxAmount),
      0
    );
  }, [state.variableFixedExpenses]);

  const variableSavings = totalVariableProvisioned - totalVariableActual;

  const totalAvulsoExpenses = useMemo(() => {
    return monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions]);

  const totalSpentSoFar = totalExactFixed + totalVariableActual + totalAvulsoExpenses;
  const currentEstimatedBalance = totalIncomes - totalSpentSoFar;

  // Meios de pagamento gastos
  const creditSpent = useMemo(() => {
    return monthTransactions.filter(t => t.type === 'expense' && t.paymentMethod === 'Crédito').reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions]);

  const directDebitedSpent = useMemo(() => {
    return monthTransactions.filter(t => t.type === 'expense' && t.paymentMethod !== 'Crédito').reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions]);

  // Marco Zero: separa Saldo Livre em Conta e Fatura Atual do Cartão
  const isMarcoZero = !!state.marcoZero?.enabled;
  const freeAccountBalance = isMarcoZero
    ? (state.marcoZero?.initialAccountBalance || 0) + manualIncomes - directDebitedSpent
    : currentEstimatedBalance;
  const totalCreditInvoice = (isMarcoZero ? state.marcoZero?.initialCreditInvoice || 0 : 0) + creditSpent;

  // Total Investido em Caixinhas / Metas
  const totalInvested = useMemo(() => {
    return state.goals.reduce((acc, g) => acc + g.currentBalance, 0);
  }, [state.goals]);

  const handleConfirmCaixinhaMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCaixinhaId) return;
    const val = parseFloat(caixinhaAmountStr.replace(',', '.'));
    if (isNaN(val) || val <= 0) return;

    const targetGoal = state.goals.find(g => g.id === activeCaixinhaId);
    addGoalContribution(activeCaixinhaId, val);

    if (caixinhaActionType === 'aporte' && deductFromAccount && targetGoal) {
      addTransaction({
        description: `Aporte: ${targetGoal.name}`,
        amount: val,
        type: 'expense',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'Pix',
        tagIds: [],
      });
    }

    setCaixinhaAmountStr('');
    setActiveCaixinhaId(null);
  };

  const handleCreateCaixinha = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaixinhaName.trim()) return;
    const initialBal = parseFloat(newCaixinhaBalance.replace(',', '.')) || 0;
    addGoal({
      name: newCaixinhaName.trim(),
      targetRule: 'ValorManual',
      multiplier: 1,
      manualTargetAmount: Math.max(1000, initialBal * 2 || 5000),
      currentBalance: Math.max(0, initialBal),
      category: 'investment',
      notes: 'Caixinha / Investimento',
    });
    setNewCaixinhaName('');
    setNewCaixinhaBalance('');
    setShowNewCaixinhaForm(false);
  };

  // Tags lookup map
  const tagMap = useMemo(() => new Map(state.tags.map(t => [t.id, t])), [state.tags]);

  return (
    <div className="space-y-6">
      {/* Top Bar with Month Selector and Quick stats */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Painel Geral do Mês
          </span>
          <h1 className="text-xl font-black text-slate-800">
            {getMonthYearLabel(selectedMonth)}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Salário CLT Líquido: <strong>{formatCurrency(activeSalaryNet)}</strong> (Bruto: {formatCurrency(activeSalaryGross)})
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-bold rounded-xl border-none outline-none cursor-pointer"
          />
          <button
            onClick={onOpenQuickLaunch}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition active:scale-95"
          >
            <Zap className="w-4 h-4 fill-white" /> + Lançar Rápido
          </button>
        </div>
      </div>

      {/* Main KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Saldo Livre em Conta */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 sm:p-5 rounded-2xl shadow-md space-y-1">
          <div className="flex items-center justify-between opacity-90">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              {isMarcoZero ? 'Saldo Livre em Conta' : 'Saldo Estimado'}
            </span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-black tracking-tight">
            {formatCurrency(freeAccountBalance)}
          </p>
          <p className="text-[10px] sm:text-xs text-emerald-100/90 pt-1">
            {isMarcoZero
              ? `Inicial: ${formatCurrency(state.marcoZero?.initialAccountBalance || 0)} (separado das caixinhas)`
              : currentEstimatedBalance >= 0
              ? '🟢 Sobra para investir'
              : '🔴 Caixa negativo no mês'}
          </p>
        </div>

        {/* Card 2: Entradas Totais */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Total Entradas</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-800">
            {formatCurrency(totalIncomes)}
          </p>
          <p className="text-[10px] text-slate-400">
            {manualIncomes > 0 ? `Inclui +${formatCurrency(manualIncomes)} extras` : 'Salário base ativo'}
          </p>
        </div>

        {/* Card 3: Saídas Totais (Fixas + Variáveis + Avulsos) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Saídas Totais</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-rose-600">
            {formatCurrency(totalSpentSoFar)}
          </p>
          <p className="text-[10px] text-slate-400">
            Fixas: {formatCurrency(totalExactFixed + totalVariableActual)} | Avulsos: {formatCurrency(totalAvulsoExpenses)}
          </p>
        </div>

        {/* Card 4: Fatura Cartão de Crédito Acumulada */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Fatura Crédito</span>
            <CreditCard className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-purple-700">
            {formatCurrency(totalCreditInvoice)}
          </p>
          <p className="text-[10px] text-slate-400">
            {isMarcoZero && (state.marcoZero?.initialCreditInvoice || 0) > 0
              ? `Inicial: ${formatCurrency(state.marcoZero?.initialCreditInvoice || 0)} + Mês: ${formatCurrency(creditSpent)}`
              : `Débito/Pix direto: ${formatCurrency(directDebitedSpent)}`}
          </p>
        </div>
      </div>

      {/* Investimentos & Caixinhas (Separado do Saldo Livre em Conta) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm sm:text-base">
                Investimentos & Caixinhas
              </h2>
              <p className="text-[11px] text-slate-400">
                Patrimônio investido separado do seu saldo livre em conta corrente
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Investido</span>
              <span className="text-lg font-black text-purple-700">{formatCurrency(totalInvested)}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCaixinhaForm(!showNewCaixinhaForm)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Caixinha
            </button>
          </div>
        </div>

        {showNewCaixinhaForm && (
          <form onSubmit={handleCreateCaixinha} className="p-3 bg-purple-50/60 border border-purple-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nome da Caixinha</label>
              <input
                type="text"
                placeholder="Ex: Caixinha Turbo Nubank"
                value={newCaixinhaName}
                onChange={(e) => setNewCaixinhaName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Saldo Atual (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={newCaixinhaBalance}
                onChange={(e) => setNewCaixinhaBalance(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                Criar
              </button>
              <button
                type="button"
                onClick={() => setShowNewCaixinhaForm(false)}
                className="py-1.5 px-3 bg-white text-slate-500 border border-slate-200 text-xs rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.goals.map((g) => (
            <div key={g.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                    {g.category === 'investment' ? 'Caixinha / Investimento' : 'Meta / Reserva'}
                  </span>
                  <h3 className="font-bold text-slate-800 text-sm mt-1">{g.name}</h3>
                </div>
                <span className="text-lg font-black text-slate-900">{formatCurrency(g.currentBalance)}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCaixinhaId(g.id);
                    setCaixinhaActionType('aporte');
                    setCaixinhaAmountStr('');
                  }}
                  className="flex-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  + Aporte
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCaixinhaId(g.id);
                    setCaixinhaActionType('rendimento');
                    setCaixinhaAmountStr('');
                  }}
                  className="flex-1 py-1.5 px-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  + Rendimento
                </button>
              </div>

              {activeCaixinhaId === g.id && (
                <form onSubmit={handleConfirmCaixinhaMovement} className="pt-2 border-t border-slate-200 space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">R$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      placeholder={caixinhaActionType === 'aporte' ? 'Valor do aporte (ex: 100,00)' : 'Valor do rendimento (ex: 5,40)'}
                      value={caixinhaAmountStr}
                      onChange={(e) => setCaixinhaAmountStr(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Salvar
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCaixinhaId(null)}
                      className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  {caixinhaActionType === 'aporte' && (
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deductFromAccount}
                        onChange={(e) => setDeductFromAccount(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      Descontar do Saldo Livre em Conta (lançar saída Pix)
                    </label>
                  )}
                </form>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Row 2: Fixed Expenses Checklist & Variable Provisioning */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Contas Fixas Exatas */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <h3 className="font-bold text-slate-800 text-sm">Contas Fixas Exatas ({formatCurrency(totalExactFixed)})</h3>
            </div>
            <span className="text-[11px] text-slate-400">Clique para marcar como paga</span>
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {state.exactFixedExpenses.map((fix) => (
              <div
                key={fix.id}
                onClick={() => toggleExactPaid(fix.id)}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition select-none ${
                  fix.isPaid
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition ${
                      fix.isPaid ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {fix.isPaid && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <p className={`font-semibold ${fix.isPaid ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {fix.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Vence dia {fix.dueDay} {fix.remainingInstallments ? `• ${fix.remainingInstallments} parcelas rest.` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900">{formatCurrency(fix.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Contas Fixas Variáveis & Economia Extra */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Contas Variáveis (Provisionamento vs. Real)</h3>
              <p className="text-[10px] text-slate-400">Teto máximo reservado no início do mês</p>
            </div>
            {variableSavings > 0 && (
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[11px] font-bold">
                🎉 +{formatCurrency(variableSavings)} economizados!
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {state.variableFixedExpenses.map((v) => {
              const isFilled = v.actualAmount !== undefined;
              const diff = isFilled ? v.maxAmount - v.actualAmount! : 0;

              return (
                <div key={v.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">{v.name}</span>
                    <span className="text-slate-500">
                      Teto: <strong>{formatCurrency(v.maxAmount)}</strong> (Mín: {formatCurrency(v.minAmount)})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-slate-500 whitespace-nowrap">
                      Valor Real da Fatura:
                    </label>
                    <div className="flex items-center gap-1 flex-1">
                      <span className="text-xs text-slate-400 font-bold">R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Ex: 230,00"
                        value={v.actualAmount !== undefined ? v.actualAmount.toString() : ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9.,]/g, '');
                          if (!val) {
                            setVariableActualAmount(v.id, undefined);
                          } else {
                            const parsed = parseFloat(val.replace(',', '.'));
                            setVariableActualAmount(v.id, isNaN(parsed) ? undefined : parsed);
                          }
                        }}
                        className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {isFilled && diff > 0 && (
                    <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 p-1.5 rounded-lg">
                      ✨ Você economizou {formatCurrency(diff)} em relação ao teto! Esse valor foi liberado como sobra.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Feed de Lançamentos do Dia a Dia com Filtros */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        {/* Header and filters */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-bold text-slate-800 text-base">
              Lançamentos do Mês ({filteredTransactions.length})
            </h2>
            <p className="text-xs text-slate-400">
              Controle minuto a minuto de tudo o que entra e sai da sua conta
            </p>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-44">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar lançamento..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Payment filter */}
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-slate-700"
            >
              <option value="all">Todos os Meios</option>
              <option value="Pix">⚡ Pix</option>
              <option value="Débito">💳 Débito</option>
              <option value="Crédito">💳 Crédito</option>
              <option value="Dinheiro">💵 Dinheiro</option>
            </select>

            {/* Tag filter */}
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-slate-700"
            >
              <option value="all">Todas as Tags</option>
              {state.tags.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Transactions Table/List */}
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
              <DollarSign className="w-6 h-6" />
            </div>
            <p className="text-xs text-slate-500">Nenhum lançamento encontrado com os filtros atuais.</p>
            <button
              onClick={onOpenQuickLaunch}
              className="inline-flex items-center gap-1 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
            >
              + Registrar Lançamento Agora
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/60 hover:bg-slate-100/80 border border-slate-200/60 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                      tx.type === 'expense'
                        ? 'bg-rose-100 text-rose-600'
                        : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {tx.type === 'expense' ? '💸' : '💰'}
                  </div>

                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                      {tx.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-slate-400">{formatDateBR(tx.date)}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 font-semibold">
                        {tx.paymentMethod}
                      </span>
                      {tx.tagIds.map(tid => {
                        const tag = tagMap.get(tid);
                        if (!tag) return null;
                        return (
                          <span
                            key={tid}
                            className="text-[10px] px-1.5 py-0.2 rounded font-medium text-white shadow-2xs"
                            style={{ backgroundColor: tag.color }}
                          >
                            {tag.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span
                    className={`font-black text-sm sm:text-base ${
                      tx.type === 'expense' ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {tx.type === 'expense' ? '-' : '+'}{formatCurrency(tx.amount)}
                  </span>
                  <button
                    onClick={() => deleteTransaction(tx.id)}
                    className="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg transition opacity-60 group-hover:opacity-100"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
