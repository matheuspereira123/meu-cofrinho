import React, { useState, useEffect } from 'react';
import { Lock, Unlock, ShieldAlert, KeyRound, Check, ArrowRight } from 'lucide-react';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const PIN_STORAGE_KEY = 'meu_cofrinho_pin_hash';
const PIN_SESSION_KEY = 'meu_cofrinho_unlocked_session';

export function isPinSetup(): boolean {
  return !!localStorage.getItem(PIN_STORAGE_KEY);
}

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
  const [hasExistingPin, setHasExistingPin] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'create' | 'confirm'>('enter');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const savedPin = localStorage.getItem(PIN_STORAGE_KEY);
    if (savedPin) {
      setHasExistingPin(true);
      setStep('enter');
    } else {
      setHasExistingPin(false);
      setStep('create');
    }
  }, []);

  const handleKeyPress = (num: string) => {
    setErrorMsg('');
    if (step === 'enter') {
      if (pin.length < 4) {
        const nextPin = pin + num;
        setPin(nextPin);
        if (nextPin.length === 4) {
          validateEnteredPin(nextPin);
        }
      }
    } else if (step === 'create') {
      if (pin.length < 4) {
        const nextPin = pin + num;
        setPin(nextPin);
        if (nextPin.length === 4) {
          setTimeout(() => {
            setStep('confirm');
          }, 200);
        }
      }
    } else if (step === 'confirm') {
      if (confirmPin.length < 4) {
        const nextConfirm = confirmPin + num;
        setConfirmPin(nextConfirm);
        if (nextConfirm.length === 4) {
          validateNewPin(pin, nextConfirm);
        }
      }
    }
  };

  const handleBackspace = () => {
    setErrorMsg('');
    if (step === 'enter' || step === 'create') {
      setPin(prev => prev.slice(0, -1));
    } else if (step === 'confirm') {
      setConfirmPin(prev => prev.slice(0, -1));
    }
  };

  const validateEnteredPin = (inputPin: string) => {
    const savedPin = localStorage.getItem(PIN_STORAGE_KEY);
    if (inputPin === savedPin) {
      setSuccessMsg('Acesso liberado!');
      setSessionUnlocked(true);
      setTimeout(() => {
        onUnlock();
      }, 300);
    } else {
      setErrorMsg('PIN incorreto. Tente novamente.');
      setTimeout(() => {
        setPin('');
      }, 500);
    }
  };

  const validateNewPin = (firstPin: string, secondPin: string) => {
    if (firstPin === secondPin) {
      localStorage.setItem(PIN_STORAGE_KEY, firstPin);
      setSuccessMsg('PIN criado com sucesso!');
      setSessionUnlocked(true);
      setTimeout(() => {
        onUnlock();
      }, 400);
    } else {
      setErrorMsg('Os PINs não coincidem. Recomece.');
      setTimeout(() => {
        setPin('');
        setConfirmPin('');
        setStep('create');
      }, 800);
    }
  };

  const currentDisplayPin = step === 'confirm' ? confirmPin : pin;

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
            {step === 'enter' && 'Digite seu PIN de 4 dígitos para desbloquear'}
            {step === 'create' && 'Crie um PIN numérico de 4 dígitos para proteger seu app'}
            {step === 'confirm' && 'Confirme seu PIN digitando novamente'}
          </p>
        </div>

        {/* PIN Dots Display */}
        <div className="flex items-center gap-4 py-2">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = currentDisplayPin.length > index;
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
              className="h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-emerald-500 active:scale-95 transition-all text-2xl font-bold text-white flex items-center justify-center border border-white/10 backdrop-blur-md shadow-xs"
            >
              {digit}
            </button>
          ))}

          {/* Reset / Clean */}
          <button
            type="button"
            onClick={() => {
              setPin('');
              setConfirmPin('');
              setErrorMsg('');
            }}
            className="h-16 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-400 flex items-center justify-center transition"
          >
            Limpar
          </button>

          {/* Digit 0 */}
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-emerald-500 active:scale-95 transition-all text-2xl font-bold text-white flex items-center justify-center border border-white/10 backdrop-blur-md shadow-xs"
          >
            0
          </button>

          {/* Backspace */}
          <button
            type="button"
            onClick={handleBackspace}
            className="h-16 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-95 transition text-slate-300 flex items-center justify-center"
          >
            ⌫
          </button>
        </div>

        {/* Footer info */}
        <p className="text-[11px] text-slate-400 text-center max-w-xs">
          🔒 Proteção de acesso local salva com segurança no seu navegador.
        </p>
      </div>
    </div>
  );
};
