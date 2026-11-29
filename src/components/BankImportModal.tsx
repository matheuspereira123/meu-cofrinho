import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { parseBankCsv, parseBankOfx, BankParsedTransaction } from '../services/bankImport';
import { PaymentMethod } from '../types';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { UploadCloud, FileText, Check, AlertCircle, X, Sparkles, Filter } from 'lucide-react';

interface BankImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BankImportModal: React.FC<BankImportModalProps> = ({ isOpen, onClose }) => {
  const { state, addTransaction } = useFinance();
  const [parsedItems, setParsedItems] = useState<BankParsedTransaction[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState<PaymentMethod>('Débito');
  const [defaultTagId, setDefaultTagId] = useState<string>('');
  const [fileName, setFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);
    setSuccessCount(null);

    try {
      const text = await file.text();
      let results: BankParsedTransaction[] = [];

      if (file.name.toLowerCase().endsWith('.ofx')) {
        results = parseBankOfx(text);
      } else {
        // assume csv
        results = parseBankCsv(text);
      }

      setParsedItems(results);
      // Select all by default
      setSelectedIndices(results.map((_, i) => i));
    } catch (err) {
      alert('Não foi possível ler este extrato bancário. Verifique o formato do arquivo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleSelectIndex = (index: number) => {
    setSelectedIndices(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const handleSelectAll = () => {
    if (selectedIndices.length === parsedItems.length) {
      setSelectedIndices([]);
    } else {
      setSelectedIndices(parsedItems.map((_, i) => i));
    }
  };

  const handleImportSelected = () => {
    if (selectedIndices.length === 0) return;

    let imported = 0;
    selectedIndices.forEach(idx => {
      const item = parsedItems[idx];
      if (!item) return;

      // Tag suggestion based on keywords
      const lowerDesc = item.description.toLowerCase();
      let assignedTags: string[] = [];
      if (defaultTagId) {
        assignedTags.push(defaultTagId);
      } else {
        if (lowerDesc.includes('mercado') || lowerDesc.includes('supermercado') || lowerDesc.includes('pao')) {
          const t = state.tags.find(tag => tag.name.toLowerCase().includes('mercado'));
          if (t) assignedTags.push(t.id);
        } else if (lowerDesc.includes('restaurante') || lowerDesc.includes('ifood') || lowerDesc.includes('marmita') || lowerDesc.includes('burger')) {
          const t = state.tags.find(tag => tag.name.toLowerCase().includes('lanche'));
          if (t) assignedTags.push(t.id);
        } else if (lowerDesc.includes('farmacia') || lowerDesc.includes('drogaria')) {
          const t = state.tags.find(tag => tag.name.toLowerCase().includes('farmácia') || tag.name.toLowerCase().includes('saúde'));
          if (t) assignedTags.push(t.id);
        } else if (lowerDesc.includes('posto') || lowerDesc.includes('combustivel') || lowerDesc.includes('gasolina') || lowerDesc.includes('uber')) {
          const t = state.tags.find(tag => tag.name.toLowerCase().includes('carro') || tag.name.toLowerCase().includes('manutenção'));
          if (t) assignedTags.push(t.id);
        }
      }

      addTransaction({
        description: item.description,
        amount: item.amount,
        type: item.type,
        date: item.date,
        paymentMethod: defaultPaymentMethod,
        tagIds: assignedTags,
      });
      imported++;
    });

    setSuccessCount(imported);
    setTimeout(() => {
      onClose();
      setParsedItems([]);
      setSelectedIndices([]);
      setSuccessCount(null);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Importador de Extrato Bancário (CSV / OFX)
              </h2>
              <p className="text-xs text-slate-400">
                Suba o extrato do Nubank, Itaú, Bradesco, Inter etc. sem precisar digitar 1 por 1!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* File Picker Zone */}
          {parsedItems.length === 0 ? (
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-emerald-500 transition cursor-pointer bg-slate-50/50">
              <input
                type="file"
                accept=".csv, .ofx, text/csv"
                onChange={handleFileUpload}
                className="hidden"
                id="bank-file-input"
              />
              <label htmlFor="bank-file-input" className="cursor-pointer block space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-700">
                    Clique aqui para selecionar seu arquivo <span className="text-emerald-700">.CSV</span> ou{' '}
                    <span className="text-emerald-700">.OFX</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Exportado diretamente do app ou site do seu banco
                  </p>
                </div>
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-700">{fileName}</span>
                  <span className="text-xs text-slate-400">({parsedItems.length} transações encontradas)</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setParsedItems([]);
                    setSelectedIndices([]);
                  }}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Trocar arquivo
                </button>
              </div>

              {/* Default Settings for Import */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Meio de Pagamento Padrão:
                  </label>
                  <select
                    value={defaultPaymentMethod}
                    onChange={(e) => setDefaultPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full p-2 bg-white rounded-lg border border-slate-200 outline-none"
                  >
                    <option value="Débito">💳 Cartão de Débito</option>
                    <option value="Pix">⚡ Pix</option>
                    <option value="Crédito">💳 Cartão de Crédito</option>
                    <option value="Dinheiro">💵 Dinheiro</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tag Padrão (Opcional):
                  </label>
                  <select
                    value={defaultTagId}
                    onChange={(e) => setDefaultTagId(e.target.value)}
                    className="w-full p-2 bg-white rounded-lg border border-slate-200 outline-none"
                  >
                    <option value="">Auto-identificar por palavras-chave</option>
                    {state.tags.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table of items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="font-bold text-emerald-700 hover:underline"
                  >
                    {selectedIndices.length === parsedItems.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                  </button>
                  <span>{selectedIndices.length} de {parsedItems.length} selecionados</span>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-2 bg-white">
                  {parsedItems.map((item, idx) => {
                    const isChecked = selectedIndices.includes(idx);
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleSelectIndex(idx)}
                        className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition ${
                          isChecked ? 'bg-emerald-50/70 border border-emerald-200' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectIndex(idx)}
                            className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <span className="text-slate-400 text-[11px] whitespace-nowrap">
                            {formatDateBR(item.date)}
                          </span>
                          <span className="font-semibold text-slate-800 truncate">{item.description}</span>
                        </div>
                        <span
                          className={`font-bold whitespace-nowrap ml-2 ${
                            item.type === 'expense' ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {item.type === 'expense' ? '-' : '+'}{formatCurrency(item.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {successCount !== null && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-center text-xs text-emerald-800 font-bold">
              ✅ {successCount} lançamentos importados com sucesso para o seu caixa!
            </div>
          )}
        </div>

        {/* Footer */}
        {parsedItems.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-200 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleImportSelected}
              disabled={selectedIndices.length === 0}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition"
            >
              Importar {selectedIndices.length} Lançamentos Selecionados
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
