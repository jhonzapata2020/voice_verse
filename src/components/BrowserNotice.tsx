import React from 'react';
import { Info, Sparkles, ShieldAlert } from 'lucide-react';
import { AppSettings } from '../types/speech';

interface BrowserNoticeProps {
  isSupported: boolean;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
}

export const BrowserNotice: React.FC<BrowserNoticeProps> = ({
  isSupported,
  settings,
  onUpdateSettings,
}) => {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-2 mb-4">
      {!isSupported ? (
        <div className="glass-panel p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">SpeechRecognition no detectado nativamente</h4>
              <p className="text-xs text-slate-300">
                Tu navegador actual no admite SpeechRecognition nativo. Puedes activar el <strong>Modo Demo</strong> para probar todas las funciones visuales y la traducción sin necesidad de micrófono.
              </p>
            </div>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: true })}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 hover:shadow-lg transition-all shrink-0"
          >
            Activar Modo Demo
          </button>
        </div>
      ) : settings.demoMode ? (
        <div className="glass-panel p-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-medium">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span><strong>Modo Demostración Activo:</strong> Se generará voz simulada automáticamente para probar la app.</span>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: false })}
            className="px-3 py-1 rounded-lg bg-slate-900 text-slate-300 hover:text-white border border-slate-700 font-semibold"
          >
            Usar Micrófono Real
          </button>
        </div>
      ) : null}
    </div>
  );
};
