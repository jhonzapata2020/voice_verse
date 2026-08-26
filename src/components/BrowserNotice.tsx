import React from 'react';
import { Sparkles, ShieldAlert, Info, Chrome, Compass } from 'lucide-react';
import { AppSettings, BrowserInfo } from '../types/speech';

interface BrowserNoticeProps {
  isSupported: boolean;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  browserInfo?: BrowserInfo | null;
}

export const BrowserNotice: React.FC<BrowserNoticeProps> = ({
  isSupported,
  settings,
  onUpdateSettings,
  browserInfo,
}) => {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mt-2 mb-2">
      {/* Brave / Shield Notice */}
      {browserInfo?.name === 'brave' && !settings.demoMode && (
        <div className="glass-panel p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs mb-3">
          <div className="flex items-center gap-2.5 text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Brave Browser Detectado:</strong> Para usar micrófono real sin errores de red, asegúrate de tener activado <em>"Google Speech Services"</em> en la configuración de privacidad de Brave, o activa el <strong>Modo Simulación</strong>.
            </span>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: true })}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-all shrink-0"
          >
            Activar Modo Simulación
          </button>
        </div>
      )}

      {/* Firefox Notice */}
      {browserInfo?.name === 'firefox' && !settings.demoMode && (
        <div className="glass-panel p-3.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs mb-3">
          <div className="flex items-center gap-2.5 text-cyan-200">
            <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              <strong>Mozilla Firefox Detectado:</strong> Firefox no soporta SpeechRecognition nativo. Se ha habilitado la entrada rápida por teclado y el Modo Simulación de voz.
            </span>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: true })}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-all shrink-0"
          >
            Probar Voz Simulada
          </button>
        </div>
      )}

      {/* Unsupported General Browser Notice */}
      {!isSupported && (
        <div className="glass-panel p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Reconocimiento por voz no disponible nativamente</h4>
              <p className="text-xs text-slate-300">
                Puedes usar el cuadro de texto para ingresar frases en tiempo real o activar el <strong>Modo Simulación</strong> para probar la interfaz completa.
              </p>
            </div>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: true })}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 hover:shadow-lg transition-all shrink-0"
          >
            Activar Modo Simulación
          </button>
        </div>
      )}

      {/* Active Demo Mode Banner */}
      {settings.demoMode && (
        <div className="glass-panel p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-medium">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span><strong>Modo Simulación Activo:</strong> Se genera voz simulada periódicamente para probar la app en cualquier navegador.</span>
          </div>

          <button
            onClick={() => onUpdateSettings({ demoMode: false })}
            className="px-3 py-1 rounded-lg bg-slate-900 text-slate-300 hover:text-white border border-slate-700 font-semibold"
          >
            Probar Micrófono
          </button>
        </div>
      )}
    </div>
  );
};
