import React, { useState, useMemo } from 'react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, getMonthYearLabel } from '../utils/formatters';
import {
  Scale,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  TrendingDown,
  TrendingUp,
  PieChart,
  Lightbulb,
  ShieldCheck,
  Coins,
  ArrowRight,
  Sparkles,
  Search,
  Sliders,
  DollarSign
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const AuditClosure: React.FC = () => {
  const {
    state,
    selectedMonth,
    setSelectedMonth,
    setVariableActualAmount,
    saveAuditRecord,
    addGoalContribution,
  } = useFinance();

  // Audit state
  const existingAudit = state.audits[selectedMonth];
  const [realWalletInput, setRealWalletInput] = useState(
    existingAudit ? existingAudit.realWalletBalance.toString() : ''
  );
  const [auditNotes, setAuditNotes] = useState(existingAudit?.notes || '');
  const [extraIncomeAllocation, setExtraIncomeAllocation] = useState<'80/20' | '100'>('80/20');
  const [allocatedFeedback, setAllocatedFeedback] = useState(false);

  // Filter transactions of selectedMonth
  const monthTransactions = useMemo(() => {
    return state.transactions.filter(t => t.date.startsWith(selectedMonth));
  }, [state.transactions, selectedMonth]);

  // Previous month key
  const prevMonthKey = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const py = prevDate.getFullYear();
    const pm = String(prevDate.getMonth() + 1).padStart(2, '0');
    return `${py}-${pm}`;
  }, [selectedMonth]);

  const prevMonthTransactions = useMemo(() => {
    return state.transactions.filter(t => t.date.startsWith(prevMonthKey));
  }, [state.transactions, prevMonthKey]);

  // 1. Incomes calculation
  const monthlyIncomes = useMemo(() => {
    const activeSalary = state.incomeSources
      .filter(i => i.active)
      .reduce((acc, i) => acc + i.netAmount, 0);

    const manualIncomes = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);

    return activeSalary + manualIncomes;
  }, [state.incomeSources, monthTransactions]);

  // Extra entries (like 13o, freelance or tag Renda Extra)
  const extraIncomes = useMemo(() => {
    const rendaExtraTag = state.tags.find(t => t.name.toLowerCase().includes('renda extra'));
    return monthTransactions
      .filter(t => t.type === 'income' && rendaExtraTag && t.tagIds.includes(rendaExtraTag.id))
      .reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions, state.tags]);

  // 2. Exact Fixed
  const exactFixedTotal = useMemo(() => {
    return state.exactFixedExpenses.reduce((acc, e) => acc + e.amount, 0);
  }, [state.exactFixedExpenses]);

  // 3. Variable Fixed (Actual vs Provisioned)
  const variableFixedSummary = useMemo(() => {
    let provisioned = 0;
    let actualPaid = 0;

    state.variableFixedExpenses.forEach(v => {
      provisioned += v.maxAmount;
      actualPaid += v.actualAmount !== undefined ? v.actualAmount : v.maxAmount;
    });

    const economy = provisioned - actualPaid;
    return { provisioned, actualPaid, economy };
  }, [state.variableFixedExpenses]);

  // 4. Avulso expenses (from day-to-day)
  const avulsoExpenses = useMemo(() => {
    return monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
  }, [monthTransactions]);

  // Gastos Formiguinha (< R$ 30,00)
  const formiguinhaExpenses = useMemo(() => {
    const micro = monthTransactions.filter(t => t.type === 'expense' && t.amount < 30.0);
    const sum = micro.reduce((acc, t) => acc + t.amount, 0);
    return { count: micro.length, sum, items: micro };
  }, [monthTransactions]);

  // 5. Total Outflow & System Estimated Balance
  const totalMonthOutflows = exactFixedTotal + variableFixedSummary.actualPaid + avulsoExpenses;
  const estimatedBalance = monthlyIncomes - totalMonthOutflows;

  // Real Wallet Balance and Gap calculation
  const parsedRealBalance = parseFloat(realWalletInput.replace(',', '.'));
  const hasRealInput = !isNaN(parsedRealBalance);
  // Diferença: Saldo Estimado - Saldo Real.
  // Se sobrou menos do que estimado, há um gargalo/furo invisível
  const discrepancy = hasRealInput ? estimatedBalance - parsedRealBalance : 0;
  const isConciliated = hasRealInput && Math.abs(discrepancy) <= 1.0;
  const hasMissingMoney = hasRealInput && discrepancy > 1.0;
  const hasSurplusMoney = hasRealInput && discrepancy < -1.0;

  // Breakdown by Tag
  const tagBreakdown = useMemo(() => {
    const tagMap = new Map(state.tags.map(t => [t.id, t]));
    const totals: Record<string, number> = {};

    monthTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        if (t.tagIds.length === 0) {
          totals['sem_tag'] = (totals['sem_tag'] || 0) + t.amount;
        } else {
          t.tagIds.forEach(tid => {
            totals[tid] = (totals[tid] || 0) + t.amount;
          });
        }
      });

    // Breakdown for previous month to compare
    const prevTotals: Record<string, number> = {};
    prevMonthTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        if (t.tagIds.length === 0) {
          prevTotals['sem_tag'] = (prevTotals['sem_tag'] || 0) + t.amount;
        } else {
          t.tagIds.forEach(tid => {
            prevTotals[tid] = (prevTotals[tid] || 0) + t.amount;
          });
        }
      });

    const list = Object.entries(totals).map(([id, amount]) => {
      const tag = tagMap.get(id);
      const prevAmount = prevTotals[id] || 0;
      const pctOfSalary = monthlyIncomes > 0 ? (amount / monthlyIncomes) * 100 : 0;
      const diffFromPrev = amount - prevAmount;
      return {
        id,
        name: tag ? tag.name : 'Sem Tag Definida',
        color: tag ? tag.color : '#94a3b8',
        amount,
        pctOfSalary,
        prevAmount,
        diffFromPrev,
      };
    });

    return list.sort((a, b) => b.amount - a.amount);
  }, [monthTransactions, prevMonthTransactions, state.tags, monthlyIncomes]);

  // Breakdown by Payment Method
  const paymentMethodBreakdown = useMemo(() => {
    const totals: Record<string, number> = {
      Pix: 0,
      Débito: 0,
      Crédito: 0,
      Dinheiro: 0,
    };
    monthTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        totals[t.paymentMethod] = (totals[t.paymentMethod] || 0) + t.amount;
      });
    return totals;
  }, [monthTransactions]);

  // Emergency Fund status
  const emergencyGoal = state.goals.find(g => g.category === 'emergency') || state.goals[0];
  const emergencyTarget = emergencyGoal
    ? emergencyGoal.targetRule === 'NxSalarioBruto'
      ? (state.incomeSources.find(i => i.active)?.grossAmount || 3000) * emergencyGoal.multiplier
      : 18000
    : 18000;
  const isEmergencyFundFilled = emergencyGoal ? emergencyGoal.currentBalance >= emergencyTarget : false;

  const handleSaveAudit = () => {
    if (!hasRealInput) return;
    saveAuditRecord({
      monthKey: selectedMonth,
      realWalletBalance: parsedRealBalance,
      notes: auditNotes,
      closedAt: new Date().toISOString(),
    });
    if (isConciliated) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {}
    }
  };

  const handleApplyInvestmentRecommendation = () => {
    const surplusToInvest = hasRealInput ? Math.max(0, parsedRealBalance) : Math.max(0, estimatedBalance);
    if (surplusToInvest <= 0 || !emergencyGoal) return;

    if (!isEmergencyFundFilled) {
      // 100% to emergency fund
      addGoalContribution(emergencyGoal.id, surplusToInvest);
    } else {
      // Free or 80/20
      addGoalContribution(emergencyGoal.id, surplusToInvest * 0.8);
    }
    setAllocatedFeedback(true);
    setTimeout(() => setAllocatedFeedback(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">
              Auditoria de Caixa & Fechamento Mensal
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Seu contador virtual: concilie o que o sistema calculou com o dinheiro real na sua conta e elimine gargalos.
          </p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 self-stretch md:self-auto bg-slate-100 p-1.5 rounded-xl">
          <label className="text-xs font-semibold text-slate-500 pl-2">Mês Auditado:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 bg-white rounded-lg text-xs font-bold text-slate-800 border border-slate-200 outline-none"
          />
        </div>
      </div>

      {/* 1. SEÇÃO BATE-CAIXA (SALDO ESTIMADO VS. SALDO REAL) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border-2 border-slate-200/80 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
              <Coins className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-slate-800">
              1. Bate-Caixa ({getMonthYearLabel(selectedMonth)})
            </h2>
          </div>
          <span className="text-xs text-slate-400">Caça a Pontas Soltas</span>
        </div>

        {/* Math Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/60 text-xs">
          <div>
            <p className="text-slate-500 font-medium">(+) Entradas Totais</p>
            <p className="text-base font-extrabold text-emerald-600 mt-0.5">
              {formatCurrency(monthlyIncomes)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-medium">(-) Contas Fixas</p>
            <p className="text-base font-extrabold text-slate-800 mt-0.5">
              {formatCurrency(exactFixedTotal)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-medium">(-) Contas Variáveis</p>
            <p className="text-base font-extrabold text-amber-600 mt-0.5">
              {formatCurrency(variableFixedSummary.actualPaid)}
            </p>
            {variableFixedSummary.economy > 0 && (
              <span className="text-[10px] text-emerald-600 font-bold">
                (Economia: {formatCurrency(variableFixedSummary.economy)})
              </span>
            )}
          </div>
          <div>
            <p className="text-slate-500 font-medium">(-) Gastos Avulsos</p>
            <p className="text-base font-extrabold text-rose-600 mt-0.5">
              {formatCurrency(avulsoExpenses)}
            </p>
          </div>
        </div>

        {/* Input Saldo Real */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-md">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Saldo Estimado pelo Meu Cofrinho
            </span>
            <p className="text-3xl font-black text-emerald-400 mt-1">
              {formatCurrency(estimatedBalance)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Cálculo baseado estritamente em todas as suas entradas e saídas registradas.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15 space-y-2">
            <label className="block text-xs font-bold text-white">
              Quanto realmente sobrou na sua conta/carteira hoje? (R$)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-300">R$</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="Ex: 850,00"
                value={realWalletInput}
                onChange={(e) => setRealWalletInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white text-slate-900 font-bold text-base outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                type="button"
                onClick={handleSaveAudit}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold text-xs shadow-sm transition whitespace-nowrap"
              >
                Auditar
              </button>
            </div>
          </div>
        </div>

        {/* Conciliation Outcome Card */}
        {hasRealInput && (
          <div className="animate-in fade-in duration-300">
            {isConciliated ? (
              <div className="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-500 text-emerald-900 flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-sm text-emerald-900">
                    🎉 Caixa 100% conciliado, nenhuma ponta solta!
                  </h4>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Parabéns! Cada centavo que saiu do seu bolso foi rigorosamente registrado. Sua disciplina financeira está impecável.
                  </p>
                </div>
              </div>
            ) : hasMissingMoney ? (
              <div className="p-4 rounded-xl bg-rose-50 border-2 border-rose-400 text-rose-950 flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-rose-900">
                    ⚠️ Alerta de Gargalo Invisível: Faltam {formatCurrency(discrepancy)} na conta!
                  </h4>
                  <p className="text-xs text-rose-800">
                    O sistema esperava que você tivesse <strong>{formatCurrency(estimatedBalance)}</strong>, mas você digitou que só tem{' '}
                    <strong>{formatCurrency(parsedRealBalance)}</strong>. Houve{' '}
                    <span className="font-bold underline">{formatCurrency(discrepancy)} em gastos invisíveis não lançados</span> no mês!
                  </p>
                  <p className="text-[11px] text-rose-700 font-medium">
                    💡 Sugestão do Contador: Revise pequenas transferências no Pix, maquininhas no Débito ou cafés e águas que passaram despercebidos. Use o botão <strong>"+"</strong> para registrar agora.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-blue-50 border-2 border-blue-400 text-blue-950 flex items-start gap-3">
                <Lightbulb className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-sm text-blue-900">
                    Sobrou mais dinheiro do que o previsto (+{formatCurrency(Math.abs(discrepancy))})
                  </h4>
                  <p className="text-xs text-blue-800 mt-0.5">
                    Você tem mais dinheiro no banco do que o sistema esperava. Pode ser uma receita não lançada (como uma transferência recebida ou estorno).
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. RAIO-X DE GARGALOS, TAGS E FORMGIGUINHA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Top Ralos by Tag */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                <TrendingDown className="w-4 h-4" />
              </span>
              <h3 className="font-bold text-slate-800 text-sm">
                Raio-X de Gastos por Tag (Do maior para o menor)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">Impacto no Salário</span>
          </div>

          <div className="space-y-3">
            {tagBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                Nenhum gasto avulso registrado neste mês ainda.
              </p>
            ) : (
              tagBreakdown.map((item, idx) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 w-4">#{idx + 1}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-semibold text-slate-800">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.diffFromPrev !== 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            item.diffFromPrev > 0
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {item.diffFromPrev > 0 ? `+${formatCurrency(item.diffFromPrev)}` : formatCurrency(item.diffFromPrev)} vs mês ant.
                        </span>
                      )}
                      <span className="font-bold text-slate-900">{formatCurrency(item.amount)}</span>
                      <span className="text-[11px] text-slate-400 font-medium w-12 text-right">
                        ({item.pctOfSalary.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  {/* Progress visual */}
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.pctOfSalary * 1.5)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Meio de Pagamento & Gastos Formiguinha */}
        <div className="space-y-4">
          {/* Formiguinha Card */}
          <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4 rounded-2xl border border-amber-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                🐜 Gastos "Formiguinha" (&lt; R$ 30)
              </span>
              <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                {formiguinhaExpenses.count} itens
              </span>
            </div>
            <p className="text-2xl font-black text-amber-900">
              {formatCurrency(formiguinhaExpenses.sum)}
            </p>
            <p className="text-[11px] text-amber-800 leading-tight">
              Pequenos gastos de R$ 2,50 a R$ 25,00 acumulados no mês representam{' '}
              <strong>
                {monthlyIncomes > 0 ? ((formiguinhaExpenses.sum / monthlyIncomes) * 100).toFixed(1) : 0}%
              </strong>{' '}
              da sua renda. Sem registrar, eles evaporam do seu bolso!
            </p>
          </div>

          {/* Payment Methods Breakdown */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Gastos por Meio de Pagamento
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-700">⚡ Pix</span>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(paymentMethodBreakdown['Pix'])}
                </span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-700">💳 Cartão de Débito</span>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(paymentMethodBreakdown['Débito'])}
                </span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-xl bg-rose-50/50 border border-rose-100">
                <div>
                  <span className="font-semibold text-rose-900">💳 Fatura de Crédito</span>
                  <p className="text-[10px] text-slate-400">Sai no dia do vencimento da fatura</p>
                </div>
                <span className="font-extrabold text-rose-700">
                  {formatCurrency(paymentMethodBreakdown['Crédito'])}
                </span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-700">💵 Dinheiro Vivo</span>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(paymentMethodBreakdown['Dinheiro'])}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MOTOR DE RECOMENDAÇÃO DE INVESTIMENTOS */}
      <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white p-5 sm:p-6 rounded-2xl shadow-lg space-y-5">
        <div className="flex items-center justify-between border-b border-emerald-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-800/80 rounded-xl text-emerald-300">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-white">
                Motor de Recomendação Inteligente de Aporte
              </h3>
              <p className="text-xs text-emerald-300/80">
                Regras automáticas para Reserva de Emergência e Entradas Extras (13º salário)
              </p>
            </div>
          </div>
          <span className="text-xs bg-emerald-800 px-3 py-1 rounded-full font-bold text-emerald-200">
            {isEmergencyFundFilled ? 'Fase 2: Expansão' : 'Fase 1: Proteção'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Sobra do Mês */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-1">
            <span className="text-xs text-emerald-300 font-semibold">Sobra Real Auditada</span>
            <p className="text-2xl font-black text-white">
              {formatCurrency(hasRealInput ? Math.max(0, parsedRealBalance) : Math.max(0, estimatedBalance))}
            </p>
            <p className="text-[11px] text-emerald-200/80">
              Disponível para aporte imediato neste mês.
            </p>
          </div>

          {/* Card 2: Status Reserva de Emergência */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs text-emerald-300 font-semibold">Reserva de Emergência</span>
              <span className="text-[10px] font-bold text-white bg-emerald-700/60 px-1.5 py-0.5 rounded">
                Meta: {formatCurrency(emergencyTarget)}
              </span>
            </div>
            <p className="text-xl font-bold text-white">
              {formatCurrency(emergencyGoal ? emergencyGoal.currentBalance : 0)}
            </p>
            <p className="text-[11px] text-emerald-200/80">
              {isEmergencyFundFilled
                ? '✅ Meta de 6 meses 100% atingida! Você pode diversificar.'
                : '🛡️ Concentre 100% dos aportes em Tesouro Selic ou CDB 100% CDI com liquidez diária.'}
            </p>
          </div>

          {/* Card 3: Regra de Ouro 13º / Renda Extra */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-1">
            <span className="text-xs text-amber-300 font-semibold">Regra 80/20 para Renda Extra</span>
            <p className="text-xs text-white leading-relaxed mt-1">
              Ao receber <strong>13º salário</strong> ou rendas extras: destine{' '}
              <strong className="text-emerald-300">80% direto para a Reserva de Emergência</strong> e guarde{' '}
              <strong className="text-amber-300">20% para uso livre e comemorações</strong>!
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <p className="text-xs text-emerald-200/90">
            Clique para alocar a sobra deste mês diretamente no seu saldo da Reserva de Emergência:
          </p>
          <button
            onClick={handleApplyInvestmentRecommendation}
            disabled={allocatedFeedback}
            className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2"
          >
            {allocatedFeedback ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-900" /> Aporte Registrado na Meta!
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Aportar Sobra na Reserva
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
