import React from 'react';
import { 
  Languages, 
  ArrowLeftRight, 
  Layers, 
  History, 
  Download, 
  Sparkles, 
  Mic,
  Volume2
} from 'lucide-react';
import { LanguageOption, AppSettings } from '../types/speech';

interface HeaderProps {
  sourceLang: LanguageOption;
  targetLang: LanguageOption;
  languages: LanguageOption[];
  onSelectSource: (lang: LanguageOption) => void;
  onSelectTarget: (lang: LanguageOption) => void;
  onSwapLanguages: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenHistory: () => void;
  onExport: () => void;
  chunkCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  sourceLang,
  targetLang,
  languages,
  onSelectSource,
  onSelectTarget,
  onSwapLanguages,
  settings,
  onUpdateSettings,
  onOpenHistory,
  onExport,
  chunkCount,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-slate-800/80 px-4 lg:px-8 py-3 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand Logo & Live Badge */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-emerald-500 p-[1px] shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-slate-950/80 rounded-[11px] flex items-center justify-center backdrop-blur-md">
              <Mic className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white font-outfit">
                Voice<span className="neon-text-gradient">Verse</span>
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                EN VIVO
              </span>
            </div>
            <p className="text-xs text-slate-400">Traducción de voz simultánea & subtítulos flotantes</p>
          </div>
        </div>

        {/* Language Selector Bar */}
        <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 shadow-inner">
          <div className="flex items-center gap-2 px-2">
            <span className="text-lg">{sourceLang.flag}</span>
            <select
              value={sourceLang.code}
              onChange={(e) => {
                const selected = languages.find(l => l.code === e.target.value);
                if (selected) onSelectSource(selected);
              }}
              className="bg-transparent text-sm font-medium text-slate-200 focus:outline-none cursor-pointer pr-1"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900 text-slate-200">
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <button
            onClick={onSwapLanguages}
            title="Intercambiar idiomas"
            className="p-2 rounded-xl bg-slate-800/80 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition-all duration-200 hover:rotate-180 active:scale-95"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-2">
            <span className="text-lg">{targetLang.flag}</span>
            <select
              value={targetLang.code}
              onChange={(e) => {
                const selected = languages.find(l => l.code === e.target.value);
                if (selected) onSelectTarget(selected);
              }}
              className="bg-transparent text-sm font-medium text-slate-200 focus:outline-none cursor-pointer pr-1"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900 text-slate-200">
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2">
          {/* Floating Subtitle Toggle */}
          <button
            onClick={() => onUpdateSettings({ floatingOverlay: !settings.floatingOverlay })}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 ${
              settings.floatingOverlay
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
            title="Activar ventana flotante de subtítulos"
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">Subtítulos Flotantes</span>
          </button>

          {/* Demo Mode Toggle */}
          <button
            onClick={() => onUpdateSettings({ demoMode: !settings.demoMode })}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 ${
              settings.demoMode
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
            title="Simular voz automáticamente para probar sin micrófono"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Modo Demo</span>
          </button>

          {/* History Drawer */}
          <button
            onClick={onOpenHistory}
            className="relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900/60 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white transition-all duration-200"
            title="Ver historial de transcripciones"
          >
            <History className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline">Historial</span>
            {chunkCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-cyan-500 text-slate-950 font-bold">
                {chunkCount}
              </span>
            )}
          </button>

          {/* Export Transcript */}
          <button
            onClick={onExport}
            disabled={chunkCount === 0}
            className="p-2 rounded-xl bg-slate-900/60 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Exportar transcripción en TXT/JSON"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  );
};
