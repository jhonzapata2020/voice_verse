import React, { useEffect, useRef } from 'react';
import { 
  Volume2, 
  Copy, 
  Check, 
  Sparkles, 
  MessageSquareText, 
  Globe2, 
  Clock,
  ArrowDown
} from 'lucide-react';
import { SubtitleChunk, LanguageOption, AppSettings } from '../types/speech';

interface SubtitlePanelsProps {
  currentOriginal: string;
  currentTranslation: string;
  isTranslating: boolean;
  history: SubtitleChunk[];
  sourceLang: LanguageOption;
  targetLang: LanguageOption;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onSpeak: (text: string, langCode: string) => void;
}

export const SubtitlePanels: React.FC<SubtitlePanelsProps> = ({
  currentOriginal,
  currentTranslation,
  isTranslating,
  history,
  sourceLang,
  targetLang,
  settings,
  onUpdateSettings,
  onSpeak,
}) => {
  const [copiedPanel, setCopiedPanel] = React.useState<'original' | 'translation' | null>(null);
  const originalEndRef = useRef<HTMLDivElement | null>(null);
  const translationEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll when new transcript arrives
  useEffect(() => {
    if (settings.autoScroll) {
      originalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      translationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentOriginal, currentTranslation, history, settings.autoScroll]);

  const handleCopy = (text: string, panel: 'original' | 'translation') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedPanel(panel);
    setTimeout(() => setCopiedPanel(null), 2000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-2">
      {/* Panel Headers & Auto-scroll Bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Paneles de Transcripción en Tiempo Real
          </h2>
        </div>

        <button
          onClick={() => onUpdateSettings({ autoScroll: !settings.autoScroll })}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
            settings.autoScroll
              ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
              : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>Auto-desplazamiento</span>
        </button>
      </div>

      {/* Grid of Dual Subtitle Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PANEL 1: ORIGINAL CAPTURED SPEECH */}
        <div className="glass-panel-interactive rounded-2xl p-5 flex flex-col h-[400px] relative overflow-hidden group">
          
          {/* Card Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                {sourceLang.flag}
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Texto Capturado</span>
                <h3 className="text-sm font-bold text-white">{sourceLang.name}</h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(
                  [...history.map(h => h.originalText), currentOriginal].filter(Boolean).join('\n'), 
                  'original'
                )}
                className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
                title="Copiar texto original"
              >
                {copiedPanel === 'original' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                onClick={() => onSpeak(currentOriginal || (history[history.length - 1]?.originalText || ''), sourceLang.speechCode)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
                title="Escuchar audio original"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtitle Content Scroll Area */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 text-slate-200">
            {history.length === 0 && !currentOriginal && (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                <MessageSquareText className="w-10 h-10 mb-2 stroke-[1.5] text-slate-600 animate-pulse" />
                <p className="text-sm font-medium">El texto capturado aparecerá aquí cuando hables...</p>
              </div>
            )}

            {/* Finalized Chunks History */}
            {history.map((chunk) => (
              <div key={chunk.id} className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 transition-all">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {chunk.timestamp}
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">Final</span>
                </div>
                <p className="text-sm leading-relaxed font-normal text-slate-200">{chunk.originalText}</p>
              </div>
            ))}

            {/* Current Active Streaming Interim Chunk */}
            {currentOriginal && (
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 animate-glow-pulse">
                <div className="flex items-center gap-1.5 text-[11px] text-cyan-400 font-semibold mb-1">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                  Transcribiendo en vivo...
                </div>
                <p className="text-base leading-relaxed font-medium text-white">
                  {currentOriginal}
                </p>
              </div>
            )}

            <div ref={originalEndRef} />
          </div>
        </div>

        {/* PANEL 2: SIMULTANEOUS TRANSLATED TEXT */}
        <div className="glass-panel-interactive rounded-2xl p-5 flex flex-col h-[400px] relative overflow-hidden group">
          
          {/* Card Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                {targetLang.flag}
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Traducción Simultánea</span>
                <h3 className="text-sm font-bold text-white">{targetLang.name}</h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(
                  [...history.map(h => h.translatedText), currentTranslation].filter(Boolean).join('\n'), 
                  'translation'
                )}
                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-all"
                title="Copiar traducción"
              >
                {copiedPanel === 'translation' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                onClick={() => onSpeak(currentTranslation || (history[history.length - 1]?.translatedText || ''), targetLang.speechCode)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-all"
                title="Escuchar voz traducida (TTS)"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtitle Content Scroll Area */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 text-slate-200">
            {history.length === 0 && !currentTranslation && (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                <Globe2 className="w-10 h-10 mb-2 stroke-[1.5] text-slate-600 animate-pulse" />
                <p className="text-sm font-medium">La traducción simultánea aparecerá aquí...</p>
              </div>
            )}

            {/* Finalized Chunks History */}
            {history.map((chunk) => (
              <div key={`trans-${chunk.id}`} className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 transition-all">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {chunk.timestamp}
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                    Traducido
                  </span>
                </div>
                <p className="text-sm leading-relaxed font-normal text-slate-200">{chunk.translatedText}</p>
              </div>
            ))}

            {/* Current Active Streaming Interim Chunk */}
            {currentTranslation && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 animate-glow-pulse">
                <div className="flex items-center justify-between text-[11px] text-emerald-400 font-semibold mb-1">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                    Traducción en tiempo real...
                  </span>
                  {isTranslating && <span className="animate-pulse">Actualizando...</span>}
                </div>
                <p className="text-base leading-relaxed font-medium text-white">
                  {currentTranslation}
                </p>
              </div>
            )}

            <div ref={translationEndRef} />
          </div>
        </div>

      </div>
    </div>
  );
};
