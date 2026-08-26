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
  const [audioAmplitude, setAudioAmplitude] = useState<number>(0);

  // Persistent Refs to eliminate closure staleness
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isListeningRef = useRef<boolean>(false);
  const isStartedRef = useRef<boolean>(false);
  const onResultRef = useRef(onResult);
  const languageRef = useRef(language);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Detect Browser capability on mount
  useEffect(() => {
    async function checkBrowser() {
      const info = await detectBrowser();
      setBrowserInfo(info);
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsSupported(!!SpeechRec);
    }
    checkBrowser();
  }, []);

  // Cleanup audio tracks
  const stopAudioTracks = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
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

  // Initialize Microphone & Speech Recognition
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    isListeningRef.current = true;
    setMicState('listening');

    // 1. Acquire real hardware microphone stream token
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        // Monitor physical mic amplitude for visual feedback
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
      console.warn('Physical microphone access error:', err);
      setErrorMessage('No se pudo acceder al micrófono. Revisa los permisos en tu navegador.');
      setMicState('error');
      isListeningRef.current = false;
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      setMicState('unsupported');
      setErrorMessage('Navegador sin soporte nativo de Web Speech API. Usa el teclado desplegable.');
      return;
    }

    // Initialize native SpeechRecognition
    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = languageRef.current || 'es-ES';
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isStartedRef.current = true;
        setMicState('listening');
      };

      // Full-stream transcript parser: accumulates full spoken sentence from start to current chunk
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

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition error event:', event.error);

        if (event.error === 'network') {
          setErrorMessage('Restricción de red/VPN en API de voz. Usa la barra de texto o desactiva VPN.');
          setMicState('network-error');
        } else if (event.error === 'not-allowed') {
          setErrorMessage('Permiso de micrófono denegado en tu navegador.');
          setMicState('error');
        }
      };

      recognition.onend = () => {
        isStartedRef.current = false;

        // Auto-restart continuous listening if user intent is still active
        if (isListeningRef.current) {
          setTimeout(() => {
            if (isListeningRef.current && !isStartedRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {}
            }
          }, 100);
        } else {
          setMicState('idle');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start SpeechRecognition native instance:', err);
      setMicState('error');
    }
  }, []);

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
