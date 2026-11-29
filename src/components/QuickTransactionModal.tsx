import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod } from '../types';
import { X, Plus, Sparkles, Check } from 'lucide-react';

interface QuickTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickTransactionModal: React.FC<QuickTransactionModalProps> = ({ isOpen, onClose }) => {
  const { state, addTransaction } = useFinance();
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [isSuccessFeedback, setIsSuccessFeedback] = useState(false);

  if (!isOpen) return null;

  const paymentMethods: PaymentMethod[] = ['Pix', 'Débito', 'Crédito', 'Dinheiro'];

  const toggleTag = (id: string) => {
    setSelectedTagIds(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const handleQuickPreset = (presetDesc: string, presetAmount: number, tagId?: string) => {
    setDescription(presetDesc);
    setAmountStr(presetAmount.toFixed(2));
    if (tagId) setSelectedTagIds([tagId]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAmount = parseFloat(amountStr.replace(',', '.'));
    if (isNaN(cleanAmount) || cleanAmount <= 0) return;
    if (!description.trim()) return;

    addTransaction({
      description: description.trim(),
      amount: cleanAmount,
      type,
      date,
      paymentMethod,
      tagIds: selectedTagIds,
    });

    setIsSuccessFeedback(true);
    setTimeout(() => {
      setIsSuccessFeedback(false);
      setDescription('');
      setAmountStr('');
      setSelectedTagIds([]);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${type === 'expense' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {type === 'expense' ? 'Novo Gasto' : 'Nova Entrada'}
              </h2>
              <p className="text-xs text-slate-400">Lançamento rápido em menos de 5s</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* Type Selector (Saída vs Entrada) */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              💸 Saída (Gasto)
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              💰 Entrada (Receita)
            </button>
          </div>

          {/* Value Input (Enfatizado) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 transition">
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Valor do Lançamento
            </label>
            <div className="flex items-center justify-center gap-1">
              <span className="text-2xl font-bold text-slate-400">R$</span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0,00"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9.,]/g, ''))}
                className="w-48 text-3xl font-extrabold text-slate-900 bg-transparent text-center focus:outline-none placeholder:text-slate-300"
                required
              />
            </div>
            {/* Quick Micro-Expense presets */}
            {type === 'expense' && (
              <div className="mt-3 flex flex-wrap gap-1.5 justify-center">
                <button
                  type="button"
                  onClick={() => handleQuickPreset('Água mineral', 2.5, 'tag-3')}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs"
                >
                  💧 Água R$ 2,50
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPreset('Café / Lanche', 6.0, 'tag-2')}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs"
                >
                  ☕ Café R$ 6,00
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPreset('Marmita almoço', 25.0, 'tag-2')}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs"
                >
                  🍱 Marmita R$ 25,00
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPreset('Gasolina avulsa', 50.0, 'tag-4')}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs"
                >
                  ⛽ Gasolina R$ 50,00
                </button>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição
            </label>
            <input
              type="text"
              placeholder="Ex: Água no mercado, marmita, lanche, conserto..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              required
            />
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meio de Pagamento
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {paymentMethods.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border text-center transition-all ${
                      paymentMethod === pm
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {pm === 'Pix' && '⚡ Pix'}
                    {pm === 'Débito' && '💳 Débito'}
                    {pm === 'Crédito' && '💳 Crédito'}
                    {pm === 'Dinheiro' && '💵 Dinheiro'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tags Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Classificar com Tags (selecione 1 ou mais)
              </label>
              <span className="text-[11px] text-slate-400">
                {selectedTagIds.length} selecionada(s)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1 bg-slate-50 border border-slate-200 rounded-xl">
              {state.tags.map((tag) => {
                const isSelected = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      isSelected
                        ? 'text-white shadow-xs scale-102 ring-2 ring-emerald-500'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                    }`}
                    style={{
                      backgroundColor: isSelected ? tag.color : undefined,
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: isSelected ? '#fff' : tag.color }}
                    />
                    {tag.name}
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSuccessFeedback}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-98 ${
                isSuccessFeedback
                  ? 'bg-emerald-700 scale-95'
                  : type === 'expense'
                  ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/25'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
              }`}
            >
              {isSuccessFeedback ? (
                <>
                  <Check className="w-5 h-5 animate-bounce" /> Lançado com sucesso!
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5" /> Registrar {type === 'expense' ? 'Gasto' : 'Entrada'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
