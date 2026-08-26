import React, { useState, useCallback, useRef } from 'react';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useLocalTranslation } from './hooks/useLocalTranslation';
import { FloatingSubtitles } from './components/FloatingSubtitles';
import { MicroMicControl } from './components/MicroMicControl';

export function App() {
  const [currentOriginal, setCurrentOriginal] = useState<string>('');
  const [currentTranslation, setCurrentTranslation] = useState<string>('');
  
  const { translateLocal, isModelLoading, modelProgress } = useLocalTranslation();
  const debounceTimerRef = useRef<any>(null);
  const translationReqIdRef = useRef<number>(0);

  // Handle Speech Result from browser microphone with instant zero-lag rendering
  const handleSpeechResult = useCallback(
    (text: string, isFinal: boolean) => {
      if (!text.trim()) return;

      // 1. Immediately update original speech text on screen (0ms delay)
      setCurrentOriginal(text);

      // 2. Debounced HuggingFace Local AI Translation with request ID synchronization
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      const reqId = ++translationReqIdRef.current;

      debounceTimerRef.current = setTimeout(async () => {
        try {
          const translated = await translateLocal(text);
          if (reqId === translationReqIdRef.current) {
            setCurrentTranslation(translated);
          }
        } catch (e) {
          console.warn('Translation catch:', e);
        }
      }, 100);
    },
    [translateLocal]
  );

  // Handle Manual Input or Quick Dictation
  const handleManualInput = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setCurrentOriginal(text);
      const reqId = ++translationReqIdRef.current;
      const translated = await translateLocal(text);
      if (reqId === translationReqIdRef.current) {
        setCurrentTranslation(translated);
      }
    },
    [translateLocal]
  );

  // Speech Recognition Hook (Spanish -> English translation)
  const {
    micState,
    errorMessage,
    audioAmplitude,
    startListening,
    stopListening,
    toggleListening
  } = useSpeechRecognition({
    language: 'es-ES',
    onResult: handleSpeechResult,
    demoMode: false,
  });

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white flex flex-col justify-between relative overflow-hidden select-none">
      
      {/* Invisible Floating Subtitles (White Original + Amber Translation) */}
      <FloatingSubtitles
        originalText={currentOriginal}
        translatedText={currentTranslation}
        isListening={micState === 'listening'}
      />

      {/* Discrete Bottom-Left Local Model Loading Indicator */}
      {isModelLoading && (
        <div className="fixed bottom-6 left-6 z-40 flex items-center gap-2 text-[11px] font-poppins font-light text-slate-500 bg-slate-950/60 px-3 py-1.5 rounded-full border border-slate-800/50 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
          <span>Iniciando IA local ({modelProgress}%)...</span>
        </div>
      )}

      {/* Discrete Bottom-Right Push-To-Talk Micro Microphone Control */}
      <MicroMicControl
        micState={micState}
        onPressStart={startListening}
        onPressEnd={stopListening}
        onToggleMic={toggleListening}
        errorMessage={errorMessage}
        audioAmplitude={audioAmplitude}
        onManualInput={handleManualInput}
      />

    </div>
  );
}

export default App;
