import React, { useState } from 'react';
import { 
  X, 
  Search, 
  Trash2, 
  Download, 
  Copy, 
  Check, 
  Clock, 
  FileText, 
  FileJson,
  MessageSquare
} from 'lucide-react';
import { SubtitleChunk } from '../types/speech';

interface HistoryLogProps {
  isOpen: boolean;
  onClose: () => void;
  history: SubtitleChunk[];
  onClearHistory: () => void;
  onExportTxt: () => void;
  onExportJson: () => void;
}

export const HistoryLog: React.FC<HistoryLogProps> = ({
  isOpen,
  onClose,
  history,
  onClearHistory,
  onExportTxt,
  onExportJson,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredHistory = history.filter(
    (item) =>
      item.originalText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.translatedText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyChunk = (chunk: SubtitleChunk) => {
    const fullText = `[${chunk.timestamp}] (${chunk.sourceLang}): ${chunk.originalText}\n(${chunk.targetLang}): ${chunk.translatedText}`;
    navigator.clipboard.writeText(fullText);
    setCopiedId(chunk.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md transition-all duration-300">
      <div className="glass-panel rounded-3xl w-full max-w-3xl h-[85vh] flex flex-col border border-slate-700/80 shadow-2xl overflow-hidden animate-float">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white font-outfit">Historial de Transcripción</h2>
              <p className="text-xs text-slate-400">{history.length} fragmentos de voz guardados</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar en el historial..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-all"
            />
          </div>

          {/* Export & Clear Actions */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onExportTxt}
              disabled={history.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition-all"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span>TXT</span>
            </button>

            <button
              onClick={onExportJson}
              disabled={history.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition-all"
            >
              <FileJson className="w-3.5 h-3.5 text-emerald-400" />
              <span>JSON</span>
            </button>

            <button
              onClick={onClearHistory}
              disabled={history.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 disabled:opacity-40 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>

        {/* History Item List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-16">
              <MessageSquare className="w-12 h-12 mb-3 text-slate-700 stroke-[1.5]" />
              <p className="text-sm font-medium">No hay fragmentos que coincidan con la búsqueda.</p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-cyan-500/30 transition-all group"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="flex items-center gap-1.5 font-mono text-cyan-400">
                    <Clock className="w-3.5 h-3.5" />
                    {item.timestamp}
                  </span>

                  <button
                    onClick={() => handleCopyChunk(item)}
                    className="p-1 rounded text-slate-400 hover:text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Copiar fragmento completo"
                  >
                    {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                {/* Original Speech */}
                <div className="mb-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Original ({item.sourceLang.toUpperCase()}):
                  </span>
                  <p className="text-sm text-slate-200 mt-0.5">{item.originalText}</p>
                </div>

                {/* Translated Text */}
                <div className="pt-2 border-t border-slate-800/60">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                    Traducción ({item.targetLang.toUpperCase()}):
                  </span>
                  <p className="text-sm text-emerald-200 font-medium mt-0.5">{item.translatedText}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
