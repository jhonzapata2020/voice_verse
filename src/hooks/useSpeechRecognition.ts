import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, BrowserInfo } from '../types/speech';
import { detectBrowser } from '../utils/browserDetect';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

export function useSpeechRecognition({ language, onResult, demoMode = false }: UseSpeechRecognitionProps) {
  const [micState, setMicState] = useState<MicState>('idle');
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);

  // Persistent Refs to prevent re-render glitches
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef<boolean>(false);
  const isStartedRef = useRef<boolean>(false);
  const onResultRef = useRef(onResult);
  const languageRef = useRef(language);
  const demoIntervalRef = useRef<any>(null);

  // Keep refs synchronized with latest props without triggering effect restarts
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    languageRef.current = language;
    if (recognitionRef.current && isStartedRef.current) {
      try {
        recognitionRef.current.lang = language;
      } catch (e) {}
    }
  }, [language]);

  // Detect Browser & Speech Recognition Support once
  useEffect(() => {
    async function initBrowserCheck() {
      const info = await detectBrowser();
      setBrowserInfo(info);

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition && !demoMode) {
        setIsSupported(false);
        setMicState('unsupported');
        setErrorMessage(`${info.displayName} no soporta SpeechRecognition nativo. Se ha habilitado la entrada de voz simulada.`);
      } else {
        setIsSupported(true);
      }
    }
    initBrowserCheck();
  }, [demoMode]);

  // Initialize SpeechRecognition instance once
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageRef.current;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isStartedRef.current = true;
      setMicState('listening');
      setErrorMessage(null);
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
      console.warn('SpeechRecognition event error:', event.error);

      if (event.error === 'network') {
        isListeningRef.current = false;
        isStartedRef.current = false;
        setMicState('network-error');
        setErrorMessage('Error de red en la API de voz del navegador.');
      } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        isListeningRef.current = false;
        isStartedRef.current = false;
        setMicState('error');
        setErrorMessage('Permiso de micrófono denegado.');
      } else if (event.error === 'no-speech') {
        // Normal silence timeout, handled by onend auto-restart
      } else if (event.error === 'aborted') {
        // Normal user abort
      } else {
        setErrorMessage(`Aviso de voz: ${event.error}`);
      }
    };

    recognition.onend = () => {
      isStartedRef.current = false;

      // PERSISTENT RESTART: If user intent is still active, restart automatically!
      if (isListeningRef.current && micState !== 'network-error' && micState !== 'error') {
        setTimeout(() => {
          if (isListeningRef.current && !isStartedRef.current) {
            try {
              recognition.start();
            } catch (err) {
              console.warn('Auto-restart catch:', err);
            }
          }
        }, 150);
      } else {
        setMicState('idle');
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    };
  }, []);

  // Safe Start listening
  const startListening = useCallback(() => {
    setErrorMessage(null);
    isListeningRef.current = true;

    if (demoMode) {
      setMicState('listening');
      onResultRef.current("Escuchando voz en tiempo real...", false);
      return;
    }

    if (!recognitionRef.current) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setMicState('unsupported');
        return;
      }
    }

    if (!isStartedRef.current && recognitionRef.current) {
      try {
        recognitionRef.current.lang = languageRef.current;
        recognitionRef.current.start();
      } catch (err: any) {
        if (err.name !== 'InvalidStateError') {
          console.warn('Start listening exception:', err);
        }
      }
    }
  }, [demoMode]);

  // Explicit Stop listening (only when user clicks button again)
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    }
    isStartedRef.current = false;
    setMicState('idle');
  }, []);

  // Toggle listening explicitly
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
