import React, { useState } from 'react';
import { Lock, Check } from 'lucide-react';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const PIN_SESSION_KEY = 'meu_cofrinho_authenticated_device';

// Obtém o PIN configurado na variável de ambiente (VITE_APP_PIN) ou usa o padrão fixo '1306'
const REQUIRED_PIN = (import.meta.env.VITE_APP_PIN || '1306').toString().trim();

export function isSessionUnlocked(): boolean {
  return localStorage.getItem(PIN_SESSION_KEY) === 'true';
}

export function setSessionUnlocked(unlocked: boolean) {
  if (unlocked) {
    localStorage.setItem(PIN_SESSION_KEY, 'true');
  } else {
    localStorage.removeItem(PIN_SESSION_KEY);
  }
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleKeyPress = (num: string) => {
    setErrorMsg('');
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      if (nextPin.length === 4) {
        validateEnteredPin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    setErrorMsg('');
    setPin(prev => prev.slice(0, -1));
  };

  const validateEnteredPin = (inputPin: string) => {
    if (inputPin === REQUIRED_PIN) {
      setSuccessMsg('Acesso liberado!');
      setSessionUnlocked(true);
      setTimeout(() => {
        onUnlock();
      }, 300);
    } else {
      setErrorMsg('Senha incorreta. Tente novamente.');
      setTimeout(() => {
        setPin('');
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white select-none">
      <div className="w-full max-w-sm flex flex-col items-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Brand & Icon */}
        <div className="flex flex-col items-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Lock className="w-8 h-8 text-white stroke-[2.2]" />
          </div>
          <h1 className="text-xl font-black tracking-tight">Meu Cofrinho</h1>
          <p className="text-xs text-slate-300 text-center">
            Digite a senha de 4 dígitos para acessar o sistema
          </p>
        </div>

        {/* PIN Dots Display */}
        <div className="flex items-center gap-4 py-2">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  isFilled
                    ? 'bg-emerald-400 scale-125 shadow-md shadow-emerald-400/50'
                    : 'bg-white/20 border border-white/30'
                }`}
              />
            );
          })}
        </div>

        {/* Feedback Messages */}
        {errorMsg && (
          <p className="text-xs text-rose-400 font-semibold animate-shake">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
            <Check className="w-4 h-4" /> {successMsg}
          </p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-emerald-500 active:scale-95 transition-all text-2xl font-bold text-white flex items-center justify-center border border-white/10 backdrop-blur-md shadow-xs cursor-pointer"
            >
              {digit}
            </button>
          ))}

          {/* Reset / Clean */}
          <button
            type="button"
            onClick={() => {
              setPin('');
              setErrorMsg('');
            }}
            className="h-16 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-400 flex items-center justify-center transition cursor-pointer"
          >
            Limpar
          </button>

          {/* Digit 0 */}
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-emerald-500 active:scale-95 transition-all text-2xl font-bold text-white flex items-center justify-center border border-white/10 backdrop-blur-md shadow-xs cursor-pointer"
          >
            0
          </button>

          {/* Backspace */}
          <button
            type="button"
            onClick={handleBackspace}
            className="h-16 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-95 transition text-slate-300 flex items-center justify-center cursor-pointer"
          >
            ⌫
          </button>
        </div>

        {/* Footer info */}
        <p className="text-[11px] text-slate-400 text-center max-w-xs">
          🔒 Acesso protegido. Digite 1306 para desbloquear.
        </p>
      </div>
    </div>
  );
};
