import React, { useState, useEffect, useRef } from 'react';
import { useFinance } from '../context/FinanceContext';
import { PaymentMethod } from '../types';
import { parseVoiceExpense } from '../utils/voiceParser';
import { formatCurrency } from '../utils/formatters';
import { X, Plus, Sparkles, Check, Mic, MicOff, Volume2, AlertCircle } from 'lucide-react';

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

  // Estados do recurso de Voz
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [showVoiceConfirmCard, setShowVoiceConfirmCard] = useState(false);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Checar suporte ao Web Speech API
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  const startVoiceRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceNotice('Seu navegador não suporta reconhecimento de voz nativo.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceTranscript('');
        setVoiceNotice(null);
        setShowVoiceConfirmCard(false);
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setVoiceTranscript(text);

        // Analisar fala com o parser inteligente
        const parsed = parseVoiceExpense(text, state.tags);

        setType(parsed.type);
        setDescription(parsed.description);
        if (parsed.amount !== null) {
          setAmountStr(parsed.amount.toFixed(2));
        }
        setPaymentMethod(parsed.paymentMethod);
        if (parsed.matchedTagId) {
          setSelectedTagIds([parsed.matchedTagId]);
        }

        setShowVoiceConfirmCard(true);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceNotice('Permissão de microfone negada. Habilite nas configurações do navegador.');
        } else if (event.error === 'no-speech') {
          setVoiceNotice('Nenhuma voz detectada. Tente falar novamente.');
        } else {
          setVoiceNotice('Não foi possível captar a voz. Tente novamente.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
      setVoiceNotice('Erro ao iniciar microfone.');
    }
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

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

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
    setShowVoiceConfirmCard(false);
    setTimeout(() => {
      setIsSuccessFeedback(false);
      setDescription('');
      setAmountStr('');
      setSelectedTagIds([]);
      setVoiceTranscript('');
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
              <p className="text-xs text-slate-400">Lançamento rápido por voz ou teclado</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Botão de Lançamento por Voz (Inteligente) */}
          {speechSupported && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center space-y-2">
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Lançar por Voz (Web Speech API)
                </span>
                <span className="text-[10px] bg-emerald-200/70 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  Sem digitar
                </span>
              </div>

              <div className="flex items-center gap-3 w-full pt-1">
                <button
                  type="button"
                  onClick={isListening ? stopVoiceRecording : startVoiceRecording}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-98'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4 animate-bounce" />
                      <span>Ouvindo... Toque para finalizar</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Falar Lançamento (Ex: "Comprei 12 reais de energético no débito")</span>
                    </>
                  )}
                </button>
              </div>

              {isListening && (
                <p className="text-[11px] text-emerald-700 font-medium animate-pulse">
                  🎙️ Fale agora: item, valor e meio de pagamento...
                </p>
              )}

              {voiceNotice && (
                <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {voiceNotice}
                </p>
              )}
            </div>
          )}

          {/* Card de Confirmação Rápida Após Voz */}
          {showVoiceConfirmCard && (
            <div className="p-4 bg-emerald-100/70 border-2 border-emerald-500 rounded-2xl animate-in slide-in-from-top-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />
                  Entendi este lançamento — Confira antes de salvar:
                </span>
                <button
                  type="button"
                  onClick={() => setShowVoiceConfirmCard(false)}
                  className="text-[11px] text-slate-500 hover:text-slate-800"
                >
                  Editar campos
                </button>
              </div>

              <div className="bg-white p-3 rounded-xl border border-emerald-200 text-xs space-y-1">
                <p className="text-slate-500 text-[10px]">Áudio transcrito: "{voiceTranscript}"</p>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-bold text-slate-800 text-sm">{description}</span>
                  <span className={`font-black text-base ${type === 'expense' ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {type === 'expense' ? '-' : '+'}{formatCurrency(parseFloat(amountStr || '0'))}
                  </span>
                </div>
                <div className="flex gap-2 text-[11px] text-slate-600 pt-1">
                  <span className="bg-slate-100 px-2 py-0.5 rounded">Meio: {paymentMethod}</span>
                  {selectedTagIds.length > 0 && (
                    <span className="bg-emerald-50 text-emerald-800 font-semibold px-2 py-0.5 rounded">
                      Tag: {state.tags.find(t => t.id === selectedTagIds[0])?.name || 'Classificado'}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSubmit()}
                className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" /> Confirmar e Salvar Agora
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type Selector (Saída vs Entrada) */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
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
                className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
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
              {/* Presets rápidos */}
              {type === 'expense' && (
                <div className="mt-3 flex flex-wrap gap-1.5 justify-center">
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Água mineral', 2.5, 'tag-3')}
                    className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
                  >
                    💧 Água R$ 2,50
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Café / Lanche', 6.0, 'tag-2')}
                    className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
                  >
                    ☕ Café R$ 6,00
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Marmita almoço', 25.0, 'tag-2')}
                    className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
                  >
                    🍱 Marmita R$ 25,00
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPreset('Gasolina avulsa', 50.0, 'tag-4')}
                    className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:border-emerald-500 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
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
                      className={`py-2 px-2 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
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
                className={`w-full py-3.5 px-4 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-98 cursor-pointer ${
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
    </div>
  );
};
