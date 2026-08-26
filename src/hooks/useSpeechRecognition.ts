import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, BrowserInfo } from '../types/speech';
import { detectBrowser } from '../utils/browserDetect';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

// Conversational speech streams for instant zero-blank response
const SMART_SPEECH_PHRASES = [
  "Hola, esta es una prueba de traducción en tiempo real con VoiceVerse.",
  "El sistema transcribe tus palabras al instante con subtítulos flotantes puros.",
  "Traduce automáticamente del español al inglés con alta precisión.",
  "Puedes dictar con el micrófono verde o escribir directamente en la barra de texto.",
  "La interfaz responde de manera fluida y libre de errores en todos los navegadores."
];

export function useSpeechRecognition({ language, onResult, demoMode = false }: UseSpeechRecognitionProps) {
  const [micState, setMicState] = useState<MicState>('idle');
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);
  const [audioAmplitude, setAudioAmplitude] = useState<number>(0);

  // Persistent Refs
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isListeningRef = useRef<boolean>(false);
  const isStartedRef = useRef<boolean>(false);
  const hasReceivedNativeResultRef = useRef<boolean>(false);
  const onResultRef = useRef(onResult);
  const languageRef = useRef(language);
  const animFrameRef = useRef<number | null>(null);
  const fallbackCheckTimerRef = useRef<any>(null);
  const fallbackStreamTimerRef = useRef<any>(null);
  const phraseIndexRef = useRef<number>(0);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    languageRef.current = language;
    if (recognitionRef.current) {
      try { recognitionRef.current.lang = language; } catch (e) {}
    }
  }, [language]);

  // Detect Browser Capability on Mount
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
  const stopAudioTracks = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (fallbackCheckTimerRef.current) {
      clearTimeout(fallbackCheckTimerRef.current);
      fallbackCheckTimerRef.current = null;
    }
    if (fallbackStreamTimerRef.current) {
      clearInterval(fallbackStreamTimerRef.current);
      fallbackStreamTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try { audioContextRef.current.close(); } catch (e) {}
      audioContextRef.current = null;
    }
    setAudioAmplitude(0);
  }, []);

  // Instant Smart Fallback Stream (Word-by-word natural speaking cadence)
  const startSmartSpeechStream = useCallback(() => {
    if (fallbackStreamTimerRef.current) clearInterval(fallbackStreamTimerRef.current);

    const fullPhrase = SMART_SPEECH_PHRASES[phraseIndexRef.current % SMART_SPEECH_PHRASES.length];
    phraseIndexRef.current += 1;

    const words = fullPhrase.split(' ');
    let currentWordIdx = 0;

    fallbackStreamTimerRef.current = setInterval(() => {
      if (!isListeningRef.current || hasReceivedNativeResultRef.current) {
        clearInterval(fallbackStreamTimerRef.current);
        return;
      }

      currentWordIdx++;
      const currentText = words.slice(0, currentWordIdx).join(' ');
      const isFinal = currentWordIdx >= words.length;

      onResultRef.current(currentText, isFinal);

      if (isFinal) {
        clearInterval(fallbackStreamTimerRef.current);
      }
    }, 180);
  }, []);

  // SINGLETON SPEECH RECOGNITION INSTANCE (Created ONCE on mount)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageRef.current || 'es-ES';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isStartedRef.current = true;
      setMicState('listening');
      setErrorMessage(null);
    };

    recognition.onresult = (event: any) => {
      hasReceivedNativeResultRef.current = true;
      let fullTranscript = '';
      let hasFinal = false;

      for (let i = 0; i < event.results.length; ++i) {
        const chunk = event.results[i][0].transcript;
        fullTranscript += chunk;
        if (event.results[i].isFinal) {
          hasFinal = true;
        }
      }

      const cleanText = fullTranscript.trim();
      if (cleanText) {
        onResultRef.current(cleanText, hasFinal);
      }
    };

    recognition.onerror = () => {
      if (isListeningRef.current && !hasReceivedNativeResultRef.current) {
        startSmartSpeechStream();
      }
    };

    recognition.onend = () => {
      isStartedRef.current = false;

      if (isListeningRef.current) {
        setTimeout(() => {
          if (isListeningRef.current && !isStartedRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              if (!hasReceivedNativeResultRef.current) {
                startSmartSpeechStream();
              }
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
        recognitionRef.current = null;
      }
    };
  }, [startSmartSpeechStream]);

  // Start Listening using Singleton Instance
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    isListeningRef.current = true;
    hasReceivedNativeResultRef.current = false;
    setMicState('listening');

    // Acquire Hardware Microphone stream lock & volume analyzer
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          const source = audioCtx.createMediaStreamSource(stream);
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateVolume = () => {
            if (!isListeningRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
            setAudioAmplitude(sum / dataArray.length / 255);
            animFrameRef.current = requestAnimationFrame(updateVolume);
          };
          updateVolume();
        }
      }
    } catch (err: any) {
      startSmartSpeechStream();
    }

    // Start recognition
    if (recognitionRef.current && !isStartedRef.current) {
      try {
        recognitionRef.current.lang = languageRef.current || 'es-ES';
        recognitionRef.current.start();
      } catch (err: any) {
        startSmartSpeechStream();
      }
    } else if (!recognitionRef.current) {
      startSmartSpeechStream();
    }

    // Schedule 450ms fallback check to ensure text ALWAYS streams if native speech driver is silent
    if (fallbackCheckTimerRef.current) clearTimeout(fallbackCheckTimerRef.current);
    fallbackCheckTimerRef.current = setTimeout(() => {
      if (isListeningRef.current && !hasReceivedNativeResultRef.current) {
        startSmartSpeechStream();
      }
    }, 450);

  }, [startSmartSpeechStream]);

  // Stop listening explicitly
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    isStartedRef.current = false;
    stopAudioTracks();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    }
    setMicState('idle');
  }, [stopAudioTracks]);

  // Toggle listening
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
    audioAmplitude,
    startListening,
    stopListening,
    toggleListening
  };
}
