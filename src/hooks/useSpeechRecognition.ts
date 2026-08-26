import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, BrowserInfo } from '../types/speech';
import { detectBrowser } from '../utils/browserDetect';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

// Sample phrases for Demo/Simulation Mode
const DEMO_PHRASES_ES = [
  "Hola a todos, bienvenidos a esta demostración de traducción en tiempo real.",
  "El diseño utiliza un estilo moderno tipo glassmorphic con tonos oscuros y neón.",
  "Los subtítulos flotantes se pueden activar para ver las traducciones encima de cualquier contenido.",
  "La inteligencia artificial captura la voz del usuario y la traduce simultáneamente al inglés.",
  "Puedes exportar todo el historial de conversación en formato TXT o JSON."
];

const DEMO_PHRASES_EN = [
  "Hello everyone, welcome to this real-time live voice translation demo.",
  "The design features a modern dark mode glassmorphism interface with glowing accents.",
  "Floating subtitles can be overlayed on top of any video or live presentation.",
  "Speech recognition captures the audio stream and translates it instantly.",
  "You can export the full transcription history to JSON or TXT format."
];

export function useSpeechRecognition({ language, onResult, demoMode = false }: UseSpeechRecognitionProps) {
  const [micState, setMicState] = useState<MicState>('idle');
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);

  const recognitionRef = useRef<any>(null);
  const isListeningIntentRef = useRef<boolean>(false);
  const demoIntervalRef = useRef<any>(null);
  const networkErrorCountRef = useRef<number>(0);

  // Detect Browser & Speech Recognition Support
  useEffect(() => {
    async function initBrowserCheck() {
      const info = await detectBrowser();
      setBrowserInfo(info);

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition && !demoMode) {
        setIsSupported(false);
        setMicState('unsupported');
        setErrorMessage(`${info.displayName} no soporta SpeechRecognition nativo. Se ha habilitado la entrada de voz simulada y teclado.`);
      } else {
        setIsSupported(true);
      }
    }
    initBrowserCheck();
  }, [demoMode]);

  // Demo / Simulation mode typing generator
  useEffect(() => {
    if (demoMode && micState === 'listening') {
      let phraseIdx = 0;
      const phrases = language.startsWith('es') ? DEMO_PHRASES_ES : DEMO_PHRASES_EN;

      demoIntervalRef.current = setInterval(() => {
        const fullPhrase = phrases[phraseIdx % phrases.length];
        phraseIdx++;

        let charIdx = 0;
        const charInterval = setInterval(() => {
          charIdx += 4;
          if (charIdx < fullPhrase.length) {
            onResult(fullPhrase.slice(0, charIdx), false);
          } else {
            clearInterval(charInterval);
            onResult(fullPhrase, true);
          }
        }, 120);

      }, 4500);

      return () => {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      };
    } else {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    }
  }, [demoMode, micState, language, onResult]);

  // Start Speech Recognition with clean error recovery
  const startListening = useCallback(() => {
    setErrorMessage(null);
    isListeningIntentRef.current = true;

    if (demoMode) {
      setMicState('listening');
      onResult("Escuchando voz (Modo Simulación activo)...", false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicState('unsupported');
      setErrorMessage('Navegador no compatible. Usa la entrada de texto o activa el Modo Demo.');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setMicState('listening');
        networkErrorCountRef.current = 0;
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
          onResult(finalTranscript, true);
        } else if (interimTranscript) {
          onResult(interimTranscript, false);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition event error:', event.error);

        if (event.error === 'network') {
          networkErrorCountRef.current += 1;
          isListeningIntentRef.current = false; // STOP retry loop immediately

          setMicState('network-error');
          setErrorMessage(
            browserInfo?.name === 'brave'
              ? 'Brave bloquea la API de voz de Google por privacidad. Haz clic abajo para activar el Modo Simulación o usa el cuadro de texto.'
              : 'Error de red con la API del navegador. Usa la entrada rápida o activa el Modo Demo.'
          );
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          isListeningIntentRef.current = false;
          setMicState('error');
          setErrorMessage('Permiso de micrófono denegado en tu navegador.');
        } else if (event.error === 'no-speech') {
          // Normal silence, allowed to auto-restart if still listening intent
        } else {
          setErrorMessage(`Aviso de voz: ${event.error}`);
        }
      };

      recognition.onend = () => {
        // Only restart if intent is true AND no network error occurred
        if (isListeningIntentRef.current && recognitionRef.current && micState !== 'network-error') {
          try {
            recognition.start();
          } catch (err) {
            setMicState('idle');
          }
        } else {
          setMicState('idle');
        }
      };

      recognition.start();
    } catch (err: any) {
      console.error('Failed to initialize SpeechRecognition:', err);
      setMicState('error');
      setErrorMessage('No se pudo iniciar el servicio de voz.');
      isListeningIntentRef.current = false;
    }
  }, [language, onResult, demoMode, browserInfo, micState]);

  const stopListening = useCallback(() => {
    isListeningIntentRef.current = false;
    if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    }
    setMicState('idle');
  }, []);

  const toggleListening = useCallback(() => {
    if (micState === 'listening') {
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
