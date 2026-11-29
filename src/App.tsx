import React, { useState } from 'react';
import { useFinance } from './context/FinanceContext';
import { Dashboard } from './components/Dashboard';
import { TagsManager } from './components/TagsManager';
import { SettingsManager } from './components/SettingsManager';
import { AuditClosure } from './components/AuditClosure';
import { QuickTransactionModal } from './components/QuickTransactionModal';
import { BankImportModal } from './components/BankImportModal';
import { SupabaseSyncModal } from './components/SupabaseSyncModal';
import { PinLockScreen, isSessionUnlocked, setSessionUnlocked } from './components/PinLockScreen';
import { exportStateToJson, exportTransactionsToCsv, importStateFromJson } from './services/storage';
import {
  LayoutDashboard,
  Tag,
  Settings,
  Scale,
  Plus,
  UploadCloud,
  DownloadCloud,
  Cloud,
  FileSpreadsheet,
  RotateCcw,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  Lock,
  Database
} from 'lucide-react';

export const App: React.FC = () => {
  const { state, replaceState, isNeonConnected, syncWithNeon } = useFinance();
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'tags' | 'settings' | 'audit'>('dashboard');
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const [isBankImportOpen, setIsBankImportOpen] = useState(false);
  const [isSupabaseOpen, setIsSupabaseOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLocked, setIsLocked] = useState<boolean>(!isSessionUnlocked());
  const [isSyncingNeon, setIsSyncingNeon] = useState(false);

  // File import JSON
  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importStateFromJson(file);
      replaceState(imported);
      alert('Backup importado com sucesso!');
    } catch (err: any) {
      alert(`Falha ao restaurar backup: ${err.message}`);
    }
  };

  const handleManualNeonSync = async () => {
    setIsSyncingNeon(true);
    const res = await syncWithNeon();
    setIsSyncingNeon(false);
    alert(res.message);
  };

  const handleLockApp = () => {
    setSessionUnlocked(false);
    setIsLocked(true);
  };

  if (isLocked) {
    return <PinLockScreen onUnlock={() => setIsLocked(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col pb-24 md:pb-8">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <span className="text-xl">🐷</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-slate-800 tracking-tight">Meu Cofrinho</h1>
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Neon PG
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${isNeonConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                {isNeonConnected ? 'Neon PostgreSQL Conectado' : 'Modo Offline / LocalStorage'}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                currentTab === 'dashboard'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Painel
            </button>
            <button
              onClick={() => setCurrentTab('audit')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                currentTab === 'audit'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scale className="w-4 h-4" /> Fechamento & Bate-Caixa
            </button>
            <button
              onClick={() => setCurrentTab('tags')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                currentTab === 'tags'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tag className="w-4 h-4" /> Tags
            </button>
            <button
              onClick={() => setCurrentTab('settings')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                currentTab === 'settings'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-4 h-4" /> Configurações
            </button>
          </nav>

          {/* Action Tools (Desktop) */}
          <div className="hidden lg:flex items-center gap-2">
            <button
              onClick={handleManualNeonSync}
              disabled={isSyncingNeon}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl text-xs font-bold border border-emerald-200 transition"
              title="Sincronizar com Neon PostgreSQL"
            >
              <Database className={`w-3.5 h-3.5 ${isSyncingNeon ? 'animate-spin' : ''}`} />
              Neon Sync
            </button>

            <button
              onClick={() => setIsBankImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold border border-blue-200 transition"
              title="Importar extrato CSV ou OFX do banco"
            >
              <UploadCloud className="w-3.5 h-3.5" /> Extrato
            </button>

            {/* Backup Dropdown / Actions */}
            <button
              onClick={() => exportStateToJson(state)}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
              title="Exportar Backup JSON"
            >
              <DownloadCloud className="w-4 h-4" />
            </button>
            <button
              onClick={() => exportTransactionsToCsv(state)}
              className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition"
              title="Exportar Lançamentos em Planilha Excel/CSV"
            >
              <FileSpreadsheet className="w-4 h-4" />
            </button>

            <button
              onClick={handleLockApp}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
              title="Bloquear aplicativo com PIN"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setIsBankImportOpen(true)}
              className="p-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-200"
              title="Extrato"
            >
              <UploadCloud className="w-4 h-4" />
            </button>
            <button
              onClick={handleLockApp}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
              title="Bloquear"
            >
              <Lock className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white p-4 space-y-3 animate-in slide-in-from-top-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setCurrentTab('dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 ${
                  currentTab === 'dashboard' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" /> Painel
              </button>
              <button
                onClick={() => {
                  setCurrentTab('audit');
                  setIsMobileMenuOpen(false);
                }}
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 ${
                  currentTab === 'audit' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <Scale className="w-4 h-4" /> Fechamento
              </button>
              <button
                onClick={() => {
                  setCurrentTab('tags');
                  setIsMobileMenuOpen(false);
                }}
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 ${
                  currentTab === 'tags' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <Tag className="w-4 h-4" /> Tags
              </button>
              <button
                onClick={() => {
                  setCurrentTab('settings');
                  setIsMobileMenuOpen(false);
                }}
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 ${
                  currentTab === 'settings' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <Settings className="w-4 h-4" /> Configs
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => {
                  handleManualNeonSync();
                  setIsMobileMenuOpen(false);
                }}
                className="flex-1 py-2 px-3 bg-emerald-50 text-emerald-800 rounded-lg font-bold flex items-center justify-center gap-1.5"
              >
                <Database className="w-4 h-4" /> Sincronizar Neon
              </button>
              <button
                onClick={() => exportStateToJson(state)}
                className="py-2 px-3 bg-slate-100 text-slate-700 rounded-lg font-bold"
              >
                Backup JSON
              </button>
              <button
                onClick={() => exportTransactionsToCsv(state)}
                className="py-2 px-3 bg-slate-100 text-slate-700 rounded-lg font-bold"
              >
                Planilha CSV
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {currentTab === 'dashboard' && <Dashboard onOpenQuickLaunch={() => setIsQuickOpen(true)} />}
        {currentTab === 'audit' && <AuditClosure />}
        {currentTab === 'tags' && <TagsManager />}
        {currentTab === 'settings' && <SettingsManager />}
      </main>

      {/* Floating Action Button (UX Mobile-First) */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 sm:bottom-8">
        <button
          onClick={() => setIsQuickOpen(true)}
          className="flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold rounded-full shadow-xl shadow-emerald-500/35 transition-all transform active:scale-95 border-2 border-white"
        >
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
            <Plus className="w-4 h-4 stroke-[3]" />
          </div>
          <span className="text-sm tracking-wide">Lançar Rápido (5s)</span>
        </button>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 py-2 px-4 flex justify-around items-center md:hidden z-30">
        <button
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            currentTab === 'dashboard' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          Painel
        </button>
        <button
          onClick={() => setCurrentTab('audit')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            currentTab === 'audit' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <Scale className="w-5 h-5" />
          Bate-Caixa
        </button>
        {/* Spacer for FAB */}
        <div className="w-12" />
        <button
          onClick={() => setCurrentTab('tags')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            currentTab === 'tags' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <Tag className="w-5 h-5" />
          Tags
        </button>
        <button
          onClick={() => setCurrentTab('settings')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            currentTab === 'settings' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          Configs
        </button>
      </div>

      {/* Modals */}
      <QuickTransactionModal isOpen={isQuickOpen} onClose={() => setIsQuickOpen(false)} />
      <BankImportModal isOpen={isBankImportOpen} onClose={() => setIsBankImportOpen(false)} />
      <SupabaseSyncModal isOpen={isSupabaseOpen} onClose={() => setIsSupabaseOpen(false)} />
    </div>
  );
};
