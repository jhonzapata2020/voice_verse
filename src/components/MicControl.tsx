import React, { useState } from 'react';
import { 
  Mic, 
  MicOff, 
  AlertCircle, 
  Sparkles, 
  Send, 
  ShieldAlert, 
  Volume2, 
  HelpCircle,
  Zap
} from 'lucide-react';
import { MicState, AppSettings, BrowserInfo } from '../types/speech';
import { useAudioVisualizer } from '../hooks/useAudioVisualizer';

interface MicControlProps {
  micState: MicState;
  onToggleMic: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  errorMessage?: string | null;
  browserInfo?: BrowserInfo | null;
  onManualInput: (text: string) => void;
}

const QUICK_PHRASES = [
  "Hola, esta es una prueba de traducción en tiempo real.",
  "Welcome to VoiceVerse live subtitles app.",
  "Los subtítulos flotantes se pueden activar fácilmente.",
  "React y TypeScript ofrecen excelente rendimiento."
];

export const MicControl: React.FC<MicControlProps> = ({
  micState,
  onToggleMic,
  settings,
  onUpdateSettings,
  errorMessage,
  browserInfo,
  onManualInput,
}) => {
  const [textInput, setTextInput] = useState('');
  const isListening = micState === 'listening';
  const isNetworkError = micState === 'network-error';

  const { canvasRef } = useAudioVisualizer(isListening, settings.demoMode);

  const handleSendManualText = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!textInput.trim()) return;
    onManualInput(textInput.trim());
    setTextInput('');
  };

  return (
    <div className="flex flex-col items-center justify-center my-6 py-4 px-4 max-w-4xl mx-auto">
      
      {/* Outer Glow & Mic Button */}
      <div className="relative flex items-center justify-center">
        
        {/* Pulsing Neon Rings when listening */}
        {isListening && (
          <>
            <div className="absolute w-36 h-36 rounded-full bg-cyan-500/20 animate-pulse-ring pointer-events-none" />
            <div className="absolute w-44 h-44 rounded-full bg-emerald-500/10 animate-pulse-ring pointer-events-none delay-500" />
          </>
        )}

        {/* Main Microphone Button */}
        <button
          onClick={onToggleMic}
          className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-full transition-all duration-300 transform active:scale-95 ${
            isListening
              ? 'bg-gradient-to-tr from-cyan-500 via-blue-600 to-emerald-400 neon-mic-glow scale-105'
              : isNetworkError
              ? 'bg-gradient-to-tr from-amber-500 to-orange-600 shadow-lg shadow-amber-500/30'
              : micState === 'error'
              ? 'bg-gradient-to-tr from-rose-600 to-red-500 shadow-lg shadow-rose-600/30'
              : 'bg-slate-900 border-2 border-slate-700 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/20'
          }`}
          title={isListening ? 'Detener micrófono' : 'Iniciar captura de voz'}
        >
          <div className="w-20 h-20 rounded-full bg-slate-950/40 flex items-center justify-center backdrop-blur-xs">
            {isListening ? (
              <Mic className="w-10 h-10 text-white animate-bounce" />
            ) : isNetworkError ? (
              <ShieldAlert className="w-10 h-10 text-amber-300" />
            ) : micState === 'error' ? (
              <AlertCircle className="w-10 h-10 text-white" />
            ) : (
              <MicOff className="w-10 h-10 text-slate-400 hover:text-cyan-400" />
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

      {/* Mic Status Badge & Descriptions */}
      <div className="mt-2 text-center max-w-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/80 border border-slate-800">
          {isListening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              <span className="text-cyan-300">
                {settings.demoMode ? 'Modo Simulación (Voz de prueba)' : 'Escuchando en tiempo real...'}
              </span>
            </>
          ) : isNetworkError ? (
            <span className="text-amber-400 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Red / Escudo de privacidad bloqueado
            </span>
          ) : micState === 'error' ? (
            <span className="text-rose-400">Error de Micrófono</span>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-slate-500"></span>
              <span className="text-slate-400">Micrófono inactivo</span>
            </>
          )}
        </div>

        {/* Network Error Recovery Card */}
        {isNetworkError && (
          <div className="mt-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs text-left flex flex-col gap-2 animate-float">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Restricción de Red / Navegador:</strong> {errorMessage}
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => onUpdateSettings({ demoMode: true })}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Activar Modo Simulación
              </button>
            </div>
          </div>
        )}

        {!isNetworkError && errorMessage && (
          <p className="text-xs text-rose-400 font-medium mt-2 max-w-sm mx-auto">
            {errorMessage}
          </p>
        )}
      </div>

      {/* MANUAL VOICE & TEXT INPUT BAR */}
      <div className="w-full mt-6 max-w-xl">
        <form onSubmit={handleSendManualText} className="relative flex items-center">
          <input
            type="text"
            placeholder="Escribe o pega una frase para traducir en tiempo real..."
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 pr-12 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 shadow-inner transition-all"
          />
          <button
            type="submit"
            disabled={!textInput.trim()}
            className="absolute right-2 p-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Enviar texto para traducir"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Phrase Pills for Instant Testing */}
        <div className="flex items-center gap-2 mt-3 flex-wrap justify-center text-xs">
          <span className="text-slate-500 flex items-center gap-1 text-[11px]">
            <Zap className="w-3 h-3 text-cyan-400" /> Frases rápidas:
          </span>
          {QUICK_PHRASES.map((phrase, idx) => (
            <button
              key={idx}
              onClick={() => onManualInput(phrase)}
              className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/30 transition-all text-[11px]"
            >
              "{phrase.slice(0, 24)}..."
            </button>
          ))}
        </div>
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
