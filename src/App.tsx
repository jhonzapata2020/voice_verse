import React, { useState, useCallback, useEffect, useRef } from 'react';
import { LanguageOption, SubtitleChunk, AppSettings } from './types/speech';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useTranslation } from './hooks/useTranslation';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { Header } from './components/Header';
import { MicControl } from './components/MicControl';
import { SubtitlePanels } from './components/SubtitlePanels';
import { FloatingOverlay } from './components/FloatingOverlay';
import { HistoryLog } from './components/HistoryLog';
import { BrowserNotice } from './components/BrowserNotice';

// Available Languages Palette
const LANGUAGES: LanguageOption[] = [
  { code: 'es', name: 'Español', flag: '🇪🇸', speechCode: 'es-ES' },
  { code: 'en', name: 'English', flag: '🇺🇸', speechCode: 'en-US' },
  { code: 'fr', name: 'Français', flag: '🇫🇷', speechCode: 'fr-FR' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪', speechCode: 'de-DE' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', speechCode: 'it-IT' },
  { code: 'pt', name: 'Português', flag: '🇵🇹', speechCode: 'pt-PT' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', speechCode: 'ja-JP' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', speechCode: 'zh-CN' },
];

export function App() {
  const [sourceLang, setSourceLang] = useState<LanguageOption>(LANGUAGES[0]); // Spanish
  const [targetLang, setTargetLang] = useState<LanguageOption>(LANGUAGES[1]); // English

  const [currentOriginal, setCurrentOriginal] = useState<string>('');
  const [currentTranslation, setCurrentTranslation] = useState<string>('');
  const [history, setHistory] = useState<SubtitleChunk[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  const [settings, setSettings] = useState<AppSettings>({
    autoScroll: true,
    floatingOverlay: false,
    overlayOpacity: 0.85,
    fontSize: 'base',
    autoSpeakTranslation: false,
    continuousListening: true,
    demoMode: false,
    fallbackMode: false,
  });

  const { translateText, isTranslating } = useTranslation();
  const { speak, stop: stopSpeech } = useSpeechSynthesis();
  const debounceTimerRef = useRef<any>(null);

  // Update setting state helper
  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  // Process incoming speech text
  const handleSpeechResult = useCallback(
    async (text: string, isFinal: boolean) => {
      if (!text.trim()) return;

      if (isFinal) {
        // Final Chunk Process
        setCurrentOriginal('');
        setCurrentTranslation('');

        // Translate final string
        const translated = await translateText(text, sourceLang.code, targetLang.code);

        const newChunk: SubtitleChunk = {
          id: Date.now().toString() + Math.random().toString(36).substring(2, 6),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          originalText: text,
          translatedText: translated || text,
          sourceLang: sourceLang.code,
          targetLang: targetLang.code,
          isFinal: true,
        };

        setHistory((prev) => [...prev, newChunk]);

        // Auto TTS playback if enabled
        if (settings.autoSpeakTranslation && translated) {
          speak(translated, targetLang.speechCode);
        }
      } else {
        // Interim live typing chunk
        setCurrentOriginal(text);

        // Debounced live translation update for streaming effect
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(async () => {
          const translatedInterim = await translateText(text, sourceLang.code, targetLang.code);
          setCurrentTranslation(translatedInterim);
        }, 250);
      }
    },
    [sourceLang.code, targetLang.code, translateText, settings.autoSpeakTranslation, speak, targetLang.speechCode]
  );

  // Handle Manual Input or Quick Phrase Click
  const handleManualInput = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setCurrentOriginal(text);

      const translated = await translateText(text, sourceLang.code, targetLang.code);
      setCurrentTranslation(translated);

      const newChunk: SubtitleChunk = {
        id: Date.now().toString() + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        originalText: text,
        translatedText: translated || text,
        sourceLang: sourceLang.code,
        targetLang: targetLang.code,
        isFinal: true,
      };

      setHistory((prev) => [...prev, newChunk]);

      if (settings.autoSpeakTranslation && translated) {
        speak(translated, targetLang.speechCode);
      }
    },
    [sourceLang.code, targetLang.code, translateText, settings.autoSpeakTranslation, speak, targetLang.speechCode]
  );

  // Hook Speech Recognition
  const {
    micState,
    isSupported,
    errorMessage,
    browserInfo,
    toggleListening,
    stopListening
  } = useSpeechRecognition({
    language: sourceLang.speechCode,
    onResult: handleSpeechResult,
    demoMode: settings.demoMode,
  });

  // Swap Source and Target Languages
  const handleSwapLanguages = () => {
    stopListening();
    const temp = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(temp);
  };

  // Export options
  const exportTxt = () => {
    if (history.length === 0) return;
    const txtContent = history
      .map(
        (item) =>
          `[${item.timestamp}] (${item.sourceLang.toUpperCase()}): ${item.originalText}\n[${item.timestamp}] (${item.targetLang.toUpperCase()}): ${item.translatedText}\n`
      )
      .join('\n');

    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `VoiceVerse_Transcript_${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    if (history.length === 0) return;
    const jsonContent = JSON.stringify(history, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `VoiceVerse_Transcript_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-white relative overflow-x-hidden">
      
      {/* Background Decorative Ambient Glowing Meshes */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="fixed top-1/3 right-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Navigation Header */}
      <Header
        sourceLang={sourceLang}
        targetLang={targetLang}
        languages={LANGUAGES}
        onSelectSource={setSourceLang}
        onSelectTarget={setTargetLang}
        onSwapLanguages={handleSwapLanguages}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onExport={exportTxt}
        chunkCount={history.length}
      />

      {/* Main Body Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto pb-24 relative z-10">
        {/* Status notice banner */}
        <BrowserNotice
          isSupported={isSupported}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          browserInfo={browserInfo}
        />

        {/* Central Mic Button & Audio Spectrum */}
        <MicControl
          micState={micState}
          onToggleMic={toggleListening}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          errorMessage={errorMessage}
          browserInfo={browserInfo}
          onManualInput={handleManualInput}
        />

        {/* Real-time Subtitle Cards */}
        <SubtitlePanels
          currentOriginal={currentOriginal}
          currentTranslation={currentTranslation}
          isTranslating={isTranslating}
          history={history}
          sourceLang={sourceLang}
          targetLang={targetLang}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onSpeak={speak}
        />
      </main>

      {/* Picture-in-Picture Floating Subtitle Overlay Bar */}
      {settings.floatingOverlay && (
        <FloatingOverlay
          currentOriginal={currentOriginal || (history[history.length - 1]?.originalText || '')}
          currentTranslation={currentTranslation || (history[history.length - 1]?.translatedText || '')}
          sourceLang={sourceLang}
          targetLang={targetLang}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => handleUpdateSettings({ floatingOverlay: false })}
        />
      )}

      {/* Transcript History Drawer Modal */}
      <HistoryLog
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onClearHistory={() => setHistory([])}
        onExportTxt={exportTxt}
        onExportJson={exportJson}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500 relative z-10">
        <p>VoiceVerse Live &copy; {new Date().getFullYear()} — Desarrollado con React, TypeScript, Tailwind CSS y Web Speech API.</p>
      </footer>

    </div>
  );
}

export default App;
