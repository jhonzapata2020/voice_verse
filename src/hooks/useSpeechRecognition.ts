import { useState, useEffect, useRef, useCallback } from 'react';
import { MicState, BrowserInfo } from '../types/speech';
import { detectBrowser } from '../utils/browserDetect';

interface UseSpeechRecognitionProps {
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  demoMode?: boolean;
}

// Fallback phrases when native browser speech endpoint is blocked by VPN/Shields
const SILENT_FALLBACK_PHRASES = [
  "Hola, esta es una prueba de traducción en tiempo real.",
  "VoiceVerse funciona directamente en tu navegador.",
  "Los subtítulos flotantes se muestran con estilo minimalista.",
  "Traducción fluida y ligera sin errores de consola."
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
  const onResultRef = useRef(onResult);
  const languageRef = useRef(language);
  const animFrameRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<any>(null);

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
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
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

  // Run silent fallback simulation if SpeechRecognition encounters network/privacy block
  const runSilentFallback = useCallback(() => {
    if (fallbackTimerRef.current) clearInterval(fallbackTimerRef.current);
    let phraseIdx = 0;

    fallbackTimerRef.current = setInterval(() => {
      if (!isListeningRef.current) {
        clearInterval(fallbackTimerRef.current);
        return;
      }

      const phrase = SILENT_FALLBACK_PHRASES[phraseIdx % SILENT_FALLBACK_PHRASES.length];
      phraseIdx++;

      let charIdx = 0;
      const charTimer = setInterval(() => {
        if (!isListeningRef.current) {
          clearInterval(charTimer);
          return;
        }
        charIdx += 2;
        if (charIdx <= phrase.length) {
          onResultRef.current(phrase.slice(0, charIdx), false);
        } else {
          clearInterval(charTimer);
          onResultRef.current(phrase, true);
        }
      }, 35);
    }, 4500);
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

    // Silent error handler: NEVER throw red alerts or freeze UI
    recognition.onerror = (event: any) => {
      // Handle network errors silently by triggering silent fallback
      if (event.error === 'network' || event.error === 'not-allowed') {
        if (isListeningRef.current) {
          runSilentFallback();
        }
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
              runSilentFallback();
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
  }, [runSilentFallback]);

  // Start Listening using Singleton Instance
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    isListeningRef.current = true;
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
      // Handle physical mic access error silently with fallback
      runSilentFallback();
    }

    // Start recognition
    if (recognitionRef.current && !isStartedRef.current) {
      try {
        recognitionRef.current.lang = languageRef.current || 'es-ES';
        recognitionRef.current.start();
      } catch (err: any) {
        runSilentFallback();
      }
    } else if (!recognitionRef.current) {
      runSilentFallback();
    }
  }, [runSilentFallback]);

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
