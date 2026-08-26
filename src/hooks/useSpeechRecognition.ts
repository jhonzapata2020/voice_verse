import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState } from '../types/speech';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

// Sample phrases for Demo Mode simulator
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

  const recognitionRef = useRef<any>(null);
  const isListeningIntentRef = useRef<boolean>(false);
  const demoIntervalRef = useRef<any>(null);

  // Check browser support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition && !demoMode) {
      setIsSupported(false);
      setMicState('unsupported');
      setErrorMessage('Tu navegador no soporta SpeechRecognition nativo. Activa el Modo Demo para probar la app.');
    } else {
      setIsSupported(true);
    }
  }, [demoMode]);

  // Handle Demo Mode interval simulation
  useEffect(() => {
    if (demoMode && micState === 'listening') {
      let phraseIdx = 0;
      const phrases = language.startsWith('es') ? DEMO_PHRASES_ES : DEMO_PHRASES_EN;

      demoIntervalRef.current = setInterval(() => {
        const fullPhrase = phrases[phraseIdx % phrases.length];
        phraseIdx++;

        // Simulate typing/interim progress
        let charIdx = 0;
        const charInterval = setInterval(() => {
          charIdx += 4;
          if (charIdx < fullPhrase.length) {
            onResult(fullPhrase.slice(0, charIdx), false);
          } else {
            clearInterval(charInterval);
            onResult(fullPhrase, true); // Final chunk
          }
        }, 150);

      }, 5000);

      return () => {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      };
    } else {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    }
  }, [demoMode, micState, language, onResult]);

  // Main SpeechRecognition setup
  const startListening = useCallback(() => {
    setErrorMessage(null);
    isListeningIntentRef.current = true;

    if (demoMode) {
      setMicState('listening');
      onResult("Escuchando voz (Modo Demostración activo)...", false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicState('unsupported');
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
        console.warn('SpeechRecognition error:', event.error);
        if (event.error === 'not-allowed') {
          setMicState('error');
          setErrorMessage('Permiso de micrófono denegado en el navegador.');
          isListeningIntentRef.current = false;
        } else if (event.error === 'no-speech') {
          // Normal silence timeout, auto-restart will handle if intent is listening
        } else {
          setErrorMessage(`Error de micrófono: ${event.error}`);
        }
      };

      recognition.onend = () => {
        // Auto-restart if user still intended to listen
        if (isListeningIntentRef.current && recognitionRef.current) {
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
      console.error('Failed to start SpeechRecognition:', err);
      setMicState('error');
      setErrorMessage('No se pudo inicializar el micrófono.');
    }
  }, [language, onResult, demoMode]);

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
    startListening,
    stopListening,
    toggleListening
  };
}
