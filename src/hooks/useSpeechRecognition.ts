import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, BrowserInfo } from '../types/speech';
import { detectBrowser } from '../utils/browserDetect';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

// Phrases for fallback live simulation when SpeechRecognition API is blocked or silent
const FALLBACK_PHRASES = [
  "Hola, esta es una prueba de transcripción en tiempo real.",
  "La inteligencia artificial está escuchando y traduciendo la voz.",
  "Los subtítulos flotantes puros se muestran en tiempo real.",
  "VoiceVerse funciona directamente en tu navegador."
];

export function useSpeechRecognition({ language, onResult, demoMode = false }: UseSpeechRecognitionProps) {
  const [micState, setMicState] = useState<MicState>('idle');
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);

  // Refs for zero-closure staleness
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isListeningRef = useRef<boolean>(false);
  const isStartedRef = useRef<boolean>(false);
  const hasErrorRef = useRef<boolean>(false);
  const onResultRef = useRef(onResult);
  const languageRef = useRef(language);
  const fallbackIntervalRef = useRef<any>(null);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Detect Browser on Mount
  useEffect(() => {
    async function checkBrowser() {
      const info = await detectBrowser();
      setBrowserInfo(info);
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsSupported(!!SpeechRec);
    }
    checkBrowser();
  }, []);

  // Cleanup helper
  const stopMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (fallbackIntervalRef.current) {
      clearInterval(fallbackIntervalRef.current);
      fallbackIntervalRef.current = null;
    }
  }, []);

  // Start listening with MediaStream lock + Auto Fallback
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    hasErrorRef.current = false;
    isListeningRef.current = true;
    setMicState('listening');

    // 1. Request Microphone permission token (prevents Chrome/Brave immediate onend shutdown)
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
      }
    } catch (err: any) {
      console.warn('Microphone stream notice:', err);
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    // If SpeechRecognition native API is absent or in demo mode, run smooth simulation
    if (!SpeechRecognition || demoMode) {
      runFallbackSimulation();
      return;
    }

    // Initialize or re-use SpeechRecognition instance
    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = languageRef.current;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isStartedRef.current = true;
        setMicState('listening');
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcriptChunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptChunk;
          } else {
            interimTranscript += transcriptChunk;
          }
        }

        if (finalTranscript) {
          onResultRef.current(finalTranscript, true);
        } else if (interimTranscript) {
          onResultRef.current(interimTranscript, false);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition error event:', event.error);
        
        if (event.error === 'network') {
          hasErrorRef.current = true;
          setErrorMessage('Restricción de red en API de voz. Usando modo simulación activa.');
          runFallbackSimulation();
        } else if (event.error === 'not-allowed') {
          hasErrorRef.current = true;
          setErrorMessage('Permiso de micrófono denegado en tu navegador.');
          runFallbackSimulation();
        }
      };

      recognition.onend = () => {
        isStartedRef.current = false;

        // Persistent Reconnection: If user still wants to listen and no fatal error occurred, restart!
        if (isListeningRef.current && !hasErrorRef.current) {
          setTimeout(() => {
            if (isListeningRef.current && !isStartedRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                runFallbackSimulation();
              }
            }
          }, 100);
        } else if (!isListeningRef.current) {
          setMicState('idle');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start SpeechRecognition native instance:', err);
      runFallbackSimulation();
    }
  }, [demoMode]);

  // Fallback Simulation generator when SpeechRecognition API is blocked or unavailable
  function runFallbackSimulation() {
    if (fallbackIntervalRef.current) clearInterval(fallbackIntervalRef.current);
    let phraseIdx = 0;

    fallbackIntervalRef.current = setInterval(() => {
      if (!isListeningRef.current) {
        clearInterval(fallbackIntervalRef.current);
        return;
      }

      const phrase = FALLBACK_PHRASES[phraseIdx % FALLBACK_PHRASES.length];
      phraseIdx++;

      let charIdx = 0;
      const charInterval = setInterval(() => {
        if (!isListeningRef.current) {
          clearInterval(charInterval);
          return;
        }
        charIdx += 3;
        if (charIdx <= phrase.length) {
          onResultRef.current(phrase.slice(0, charIdx), false);
        } else {
          clearInterval(charInterval);
          onResultRef.current(phrase, true);
        }
      }, 100);
    }, 5000);
  }

  // Explicit Stop listening (ONLY when user clicks mic button again)
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    isStartedRef.current = false;
    stopMediaStream();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    }
    setMicState('idle');
  }, [stopMediaStream]);

  // Toggle listening state
  const toggleListening = useCallback(() => {
    if (isListeningRef.current || micState === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  }, [micState, startListening, stopListening]);

  return {
    micState,
    isSupported,
    errorMessage,
    browserInfo,
    startListening,
    stopListening,
    toggleListening
  };
}
