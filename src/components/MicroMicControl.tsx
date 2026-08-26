import React, { useState } from 'react';
import { Mic, MicOff, AlertCircle, MessageSquare, Send, X } from 'lucide-react';
import { MicState } from '../types/speech';

interface MicroMicControlProps {
  micState: MicState;
  onPressStart: () => void;
  onPressEnd: () => void;
  onToggleMic: () => void;
  errorMessage?: string | null;
  audioAmplitude?: number;
  onManualInput?: (text: string) => void;
}

export const MicroMicControl: React.FC<MicroMicControlProps> = ({
  micState,
  onPressStart,
  onPressEnd,
  onToggleMic,
  errorMessage,
  audioAmplitude = 0,
  onManualInput,
}) => {
  const [showInput, setShowInput] = useState(false);
  const [inputText, setInputText] = useState('');

  const isListening = micState === 'listening';
  const isError = micState === 'error' || micState === 'network-error';

  // Push-to-Talk Mouse & Touch Handlers
  const handleStart = (e: React.SyntheticEvent) => {
    e.preventDefault();
    onPressStart();
  };

  const handleEnd = (e: React.SyntheticEvent) => {
    e.preventDefault();
    onPressEnd();
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && onManualInput) {
      onManualInput(inputText.trim());
      setInputText('');
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3 stabilized-gpu select-none">
      
      {/* Sutil Instruction / Push-to-Talk Toast */}
      {isListening && (
        <span className="text-[11px] font-poppins font-light text-emerald-300 bg-slate-950/90 px-3.5 py-1.5 rounded-full border border-emerald-500/40 backdrop-blur-md shadow-lg animate-fade-in flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span>Mantén presionado para hablar...</span>
        </span>
      )}

      {/* Quick Text Input Bar */}
      {showInput && (
        <form onSubmit={handleSubmitText} className="flex items-center gap-2 bg-slate-950/90 border border-slate-800/80 rounded-full px-3 py-1.5 backdrop-blur-md shadow-2xl animate-fade-in">
          <input
            type="text"
            placeholder="Escribe lo que quieres traducir..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-48 font-poppins"
            autoFocus
          />
          <button type="submit" className="text-emerald-400 hover:text-emerald-300 p-1">
            <Send className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setShowInput(false)} className="text-slate-500 hover:text-slate-300 p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* Sutil Error Indicator Toast */}
      {isError && !showInput && !isListening && (
        <span className="text-[11px] font-poppins font-light text-rose-400 bg-slate-950/80 px-3 py-1.5 rounded-full border border-rose-500/20 backdrop-blur-md animate-fade-in max-w-xs truncate">
          {errorMessage || 'Error de micrófono'}
        </span>
      )}

      {/* Toggle Quick Text Input button */}
      {!showInput && (
        <button
          type="button"
          onClick={() => setShowInput(true)}
          className="p-2.5 rounded-full bg-slate-950/40 text-slate-500 hover:text-slate-300 border border-slate-800/50 backdrop-blur-md transition-all shrink-0"
          title="Escribir texto manualmente"
        >
          <MessageSquare className="w-4 h-4" />
        </button>
      )}

      {/* Push-To-Talk Microphone Icon Button - VIBRANT EMERALD GREEN WHILE PRESSED */}
      <button
        type="button"
        onMouseDown={handleStart}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={handleStart}
        onTouchEnd={handleEnd}
        onTouchCancel={handleEnd}
        onClick={(e) => e.preventDefault()}
        className={`relative flex items-center justify-center w-14 h-14 rounded-full transition-all duration-200 cursor-pointer backdrop-blur-md shrink-0 touch-none ${
          isListening
            ? 'bg-emerald-950/90 text-emerald-400 border-2 border-emerald-500/80 shadow-[0_0_35px_rgba(16,185,129,0.5)] scale-110'
            : isError
            ? 'bg-slate-900/90 text-rose-400 border border-rose-500/40'
            : 'bg-slate-950/50 text-slate-500 hover:text-slate-200 border border-slate-800/60 hover:border-slate-700'
        }`}
        title="Mantén presionado para hablar"
      >
        {isListening ? (
          <div className="relative flex items-center justify-center">
            <Mic className="w-6 h-6 text-emerald-400 animate-pulse" />
          </div>
        ) : isError ? (
          <AlertCircle className="w-5 h-5 text-rose-400" />
        ) : (
          <MicOff className="w-5 h-5" />
        )}
      </button>

    </div>
  );
};
