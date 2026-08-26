import React, { useState } from 'react';
import { 
  X, 
  Minus, 
  Maximize2, 
  SlidersHorizontal, 
  Volume2, 
  Sparkles, 
  Move
} from 'lucide-react';
import { AppSettings, LanguageOption } from '../types/speech';

interface FloatingOverlayProps {
  currentOriginal: string;
  currentTranslation: string;
  sourceLang: LanguageOption;
  targetLang: LanguageOption;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onClose: () => void;
}

export const FloatingOverlay: React.FC<FloatingOverlayProps> = ({
  currentOriginal,
  currentTranslation,
  sourceLang,
  targetLang,
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const fontSizeClasses = {
    sm: 'text-sm',
    base: 'text-base md:text-lg',
    lg: 'text-lg md:text-xl',
    xl: 'text-xl md:text-2xl',
  };

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-11/12 max-w-4xl transition-all duration-300">
      <div 
        className="glass-floating-bar rounded-2xl p-4 border border-cyan-500/30 shadow-2xl relative"
        style={{ backgroundColor: `rgba(11, 15, 25, ${settings.overlayOpacity})` }}
      >
        {/* Floating Bar Header & Controls */}
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider font-outfit">
              SUBTÍTULOS FLOTANTES EN VIVO
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
              {sourceLang.code.toUpperCase()} ➔ {targetLang.code.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Quick Settings Toggle */}
            <button
              onClick={() => setShowControls(!showControls)}
              className={`p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all ${
                showControls ? 'bg-slate-800 text-cyan-400' : ''
              }`}
              title="Ajustes de transparencia y tamaño"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Minimize / Expand */}
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all"
              title={isMinimized ? 'Expandir' : 'Minimizar'}
            >
              {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
            </button>

            {/* Close Overlay */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-all"
              title="Cerrar subtítulos flotantes"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls Dropdown Drawer */}
        {showControls && (
          <div className="p-3 mb-3 bg-slate-900/90 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
            {/* Opacity Slider */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Opacidad:</span>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.05"
                value={settings.overlayOpacity}
                onChange={(e) => onUpdateSettings({ overlayOpacity: parseFloat(e.target.value) })}
                className="w-24 accent-cyan-400 cursor-pointer"
              />
              <span className="text-slate-300 font-mono">{Math.round(settings.overlayOpacity * 100)}%</span>
            </div>

            {/* Font Size Picker */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium mr-1">Tamaño:</span>
              {(['sm', 'base', 'lg', 'xl'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => onUpdateSettings({ fontSize: size })}
                  className={`px-2 py-1 rounded font-bold uppercase ${
                    settings.fontSize === size
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Floating Subtitles Display */}
        {!isMinimized && (
          <div className="space-y-2 py-1 px-2 text-center">
            {/* Original Subtitle Stream */}
            <p className={`text-slate-300 font-normal ${fontSizeClasses[settings.fontSize]} transition-all duration-200`}>
              {currentOriginal || <span className="text-slate-500 italic">Esperando entrada de voz...</span>}
            </p>

            {/* Translated Subtitle Stream */}
            <p className={`font-bold text-cyan-300 drop-shadow-md ${fontSizeClasses[settings.fontSize]} transition-all duration-200`}>
              {currentTranslation || <span className="text-cyan-500/40 italic">La traducción aparecerá aquí</span>}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
