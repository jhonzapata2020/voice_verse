import React from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { MicState } from '../types/speech';

interface MicroMicControlProps {
  micState: MicState;
  onToggleMic: () => void;
  errorMessage?: string | null;
}

export const MicroMicControl: React.FC<MicroMicControlProps> = ({
  micState,
  onToggleMic,
  errorMessage,
}) => {
  const isListening = micState === 'listening';
  const isError = micState === 'error' || micState === 'network-error';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleMic();
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
      {/* Sutil Error Indicator Toast */}
      {isError && (
        <span className="text-[11px] font-poppins font-light text-rose-400 bg-slate-950/80 px-3 py-1.5 rounded-full border border-rose-500/20 backdrop-blur-md animate-fade-in">
          {errorMessage || 'Error de micrófono'}
        </span>
      )}

      {/* Discrete Micro Microphone Icon Button */}
      <button
        type="button"
        onClick={handleClick}
        className={`relative flex items-center justify-center w-12 h-12 rounded-full transition-all duration-500 cursor-pointer backdrop-blur-md ${
          isListening
            ? 'bg-slate-900/90 text-cyan-400 border border-cyan-500/40 shadow-lg shadow-cyan-500/20 animate-pulse-subtle scale-105'
            : isError
            ? 'bg-slate-900/90 text-rose-400 border border-rose-500/40'
            : 'bg-slate-950/40 text-slate-600 hover:text-slate-300 border border-slate-800/50 hover:border-slate-700'
        }`}
        title={isListening ? 'Desactivar micrófono' : 'Activar micrófono'}
      >
        {isListening ? (
          <Mic className="w-5 h-5" />
        ) : isError ? (
          <AlertCircle className="w-5 h-5 text-rose-400" />
        ) : (
          <MicOff className="w-5 h-5" />
        )}
      </button>
    </div>
  );
};
