import React, { useState } from 'react';
import { useFinance } from './context/FinanceContext';
import { Dashboard } from './components/Dashboard';
import { TagsManager } from './components/TagsManager';
import { SettingsManager, SettingsTab } from './components/SettingsManager';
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
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('income');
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
    <div className="min-h-screen bg-slate-100 flex flex-col pb-28 md:pb-8">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 flex-shrink-0">
              <span className="text-lg sm:text-xl">🐷</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Meu Cofrinho</h1>
                <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Neon PG
                </span>
              </div>
              <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium flex items-center gap-1 truncate max-w-[170px] sm:max-w-none">
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isNeonConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                {isNeonConnected ? 'Neon PostgreSQL Conectado' : 'Modo Offline / LocalStorage'}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                currentTab === 'dashboard'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Painel
            </button>
            <button
              onClick={() => setCurrentTab('audit')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                currentTab === 'audit'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scale className="w-4 h-4" /> Fechamento & Bate-Caixa
            </button>
            <button
              onClick={() => setCurrentTab('tags')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                currentTab === 'tags'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tag className="w-4 h-4" /> Tags
            </button>
            <button
              onClick={() => setCurrentTab('settings')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl text-xs font-bold border border-emerald-200 transition cursor-pointer"
              title="Sincronizar com Neon PostgreSQL"
            >
              <Database className={`w-3.5 h-3.5 ${isSyncingNeon ? 'animate-spin' : ''}`} />
              Neon Sync
            </button>

            <button
              onClick={() => {
                setSettingsInitialTab('marcozero');
                setCurrentTab('settings');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-bold border border-rose-200 transition cursor-pointer"
              title="Ir para Reset Marco Zero"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Marco Zero
            </button>

            <button
              onClick={() => setIsBankImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold border border-blue-200 transition cursor-pointer"
              title="Importar extrato CSV ou OFX do banco"
            >
              <UploadCloud className="w-3.5 h-3.5" /> Extrato
            </button>

            {/* Backup Dropdown / Actions */}
            <button
              onClick={() => exportStateToJson(state)}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              title="Exportar Backup JSON"
            >
              <DownloadCloud className="w-4 h-4" />
            </button>
            <button
              onClick={() => exportTransactionsToCsv(state)}
              className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              title="Exportar Lançamentos em Planilha Excel/CSV"
            >
              <FileSpreadsheet className="w-4 h-4" />
            </button>

            <button
              onClick={handleLockApp}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
              title="Bloquear aplicativo (Exigir 1306)"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              onClick={() => setIsBankImportOpen(true)}
              className="p-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 cursor-pointer"
              title="Extrato"
            >
              <UploadCloud className="w-4 h-4" />
            </button>
            <button
              onClick={handleLockApp}
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              title="Bloquear"
            >
              <Lock className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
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
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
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
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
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
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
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
                className={`p-3 rounded-xl text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
                  currentTab === 'settings' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <Settings className="w-4 h-4" /> Configs
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => {
                  setSettingsInitialTab('marcozero');
                  setCurrentTab('settings');
                  setIsMobileMenuOpen(false);
                }}
                className="py-2 px-3 bg-rose-50 text-rose-700 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Marco Zero
              </button>
              <button
                onClick={() => {
                  handleManualNeonSync();
                  setIsMobileMenuOpen(false);
                }}
                className="flex-1 py-2 px-3 bg-emerald-50 text-emerald-800 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Database className="w-4 h-4" /> Sincronizar Neon
              </button>
              <button
                onClick={() => exportStateToJson(state)}
                className="py-2 px-3 bg-slate-100 text-slate-700 rounded-lg font-bold cursor-pointer"
              >
                Backup JSON
              </button>
              <button
                onClick={() => exportTransactionsToCsv(state)}
                className="py-2 px-3 bg-slate-100 text-slate-700 rounded-lg font-bold cursor-pointer"
              >
                Planilha CSV
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3.5 sm:p-6 lg:p-8">
        {currentTab === 'dashboard' && <Dashboard onOpenQuickLaunch={() => setIsQuickOpen(true)} />}
        {currentTab === 'audit' && <AuditClosure />}
        {currentTab === 'tags' && <TagsManager />}
        {currentTab === 'settings' && <SettingsManager initialTab={settingsInitialTab} />}
      </main>

      {/* Floating Action Button (UX Mobile-First) - Posicionado para não encobrir os itens da barra */}
      <div className="fixed bottom-[74px] md:bottom-8 left-1/2 -translate-x-1/2 z-40">
        <button
          onClick={() => setIsQuickOpen(true)}
          className="flex items-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black rounded-full shadow-2xl shadow-emerald-600/40 transition-all transform active:scale-95 border-2 border-white cursor-pointer"
        >
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
          </div>
          <span className="text-xs sm:text-sm tracking-wide whitespace-nowrap">Lançar Rápido</span>
        </button>
      </div>

      {/* Mobile Bottom Navigation Bar - Alinhamento Perfeito com safe-area */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 py-1.5 px-3 flex justify-between items-center md:hidden z-30 shadow-lg safe-bottom">
        <button
          onClick={() => setCurrentTab('dashboard')}
          className={`flex-1 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'dashboard' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Painel</span>
        </button>

        <button
          onClick={() => setCurrentTab('audit')}
          className={`flex-1 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'audit' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Scale className="w-5 h-5" />
          <span>Fechamento</span>
        </button>

        {/* Espaço central reservado para respiração visual em harmonia com o botão "+" flutuante */}
        <div className="w-14 pointer-events-none" />

        <button
          onClick={() => setCurrentTab('tags')}
          className={`flex-1 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'tags' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Tag className="w-5 h-5" />
          <span>Tags</span>
        </button>

        <button
          onClick={() => setCurrentTab('settings')}
          className={`flex-1 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all cursor-pointer ${
            currentTab === 'settings' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span>Configs</span>
        </button>
      </nav>

      {/* Modals */}
      <QuickTransactionModal isOpen={isQuickOpen} onClose={() => setIsQuickOpen(false)} />
      <BankImportModal isOpen={isBankImportOpen} onClose={() => setIsBankImportOpen(false)} />
      <SupabaseSyncModal isOpen={isSupabaseOpen} onClose={() => setIsSupabaseOpen(false)} />
    </div>
  );
};
