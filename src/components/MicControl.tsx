import React from 'react';
import { Mic, MicOff, Radio, Volume2, AlertCircle, Sparkles } from 'lucide-react';
import { MicState, AppSettings } from '../types/speech';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';

interface MicControlProps {
  micState: MicState;
  onToggleMic: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  errorMessage?: string | null;
}

export const MicControl: React.FC<MicControlProps> = ({
  micState,
  onToggleMic,
  settings,
  onUpdateSettings,
  errorMessage,
}) => {
  const isListening = micState === 'listening';
  const { canvasRef, audioLevel } = useAudioVisualizer(isListening, settings.demoMode);

  return (
    <div className="flex flex-col items-center justify-center my-6 py-4">
      {/* Outer Glow Container */}
      <div className="relative flex items-center justify-center">
        
        {/* Pulsing Neon Rings when listening */}
        {isListening && (
          <>
            <div className="absolute w-36 h-36 rounded-full bg-cyan-500/20 animate-pulse-ring pointer-events-none" />
            <div className="absolute w-44 h-44 rounded-full bg-emerald-500/10 animate-pulse-ring pointer-events-none delay-500" />
          </>
        )}

        {/* Main Microphone Action Button */}
        <button
          onClick={onToggleMic}
          className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-full transition-all duration-300 transform active:scale-95 ${
            isListening
              ? 'bg-gradient-to-tr from-cyan-500 via-blue-600 to-emerald-400 neon-mic-glow scale-105'
              : micState === 'error'
              ? 'bg-gradient-to-tr from-rose-600 to-red-500 shadow-lg shadow-rose-600/30'
              : 'bg-slate-900 border-2 border-slate-700 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/20'
          }`}
          title={isListening ? 'Detener micrófono' : 'Iniciar captura de voz'}
        >
          {/* Inner ring overlay */}
          <div className="w-20 h-20 rounded-full bg-slate-950/40 flex items-center justify-center backdrop-blur-xs">
            {isListening ? (
              <Mic className="w-10 h-10 text-white animate-bounce" />
            ) : micState === 'error' ? (
              <AlertCircle className="w-10 h-10 text-white" />
            ) : (
              <MicOff className="w-10 h-10 text-slate-400 group-hover:text-cyan-400" />
            )}
          </div>
        </button>
      </div>

      {/* Audio Visualizer Canvas */}
      <div className="w-64 h-10 mt-4 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={240}
          height={36}
          className={`rounded-lg transition-opacity duration-300 ${
            isListening ? 'opacity-100' : 'opacity-20'
          }`}
        />
      </div>

      {/* Mic Status Badge & Description */}
      <div className="mt-2 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/80 border border-slate-800">
          {isListening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              <span className="text-cyan-300">
                {settings.demoMode ? 'Modo Demo (Voz Simulada)' : 'Escuchando en tiempo real...'}
              </span>
            </>
          ) : micState === 'error' ? (
            <span className="text-rose-400">Error de Micrófono</span>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-slate-500"></span>
              <span className="text-slate-400">Micrófono inactivo</span>
            </>
          )}
        </div>

        {/* Dynamic Hint */}
        <p className="text-xs text-slate-400 mt-2">
          {isListening ? (
            <span className="text-slate-300">Habla con claridad en tu micrófono para traducir al instante</span>
          ) : (
            <span>Haz clic en el micrófono para empezar a hablar</span>
          )}
        </p>

        {errorMessage && (
          <p className="text-xs text-rose-400 font-medium mt-1 max-w-sm mx-auto">
            {errorMessage}
          </p>
        )}
      </div>

      {/* Sub-controls Toolbar */}
      <div className="flex items-center gap-4 mt-4 text-xs">
        <label className="flex items-center gap-2 text-slate-400 cursor-pointer hover:text-slate-200">
          <input
            type="checkbox"
            checked={settings.autoSpeakTranslation}
            onChange={(e) => onUpdateSettings({ autoSpeakTranslation: e.target.checked })}
            className="rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-slate-950"
          />
          <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Lectura por voz de traducción (TTS)</span>
        </label>
      </div>
    </div>
  );
};
