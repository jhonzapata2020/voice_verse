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

  // Persistent Refs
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

  // Cleanup helper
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

  // Initialize Microphone Hardware & Speech Recognition
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    isListeningRef.current = true;
    setMicState('listening');

    // 1. Acquire real hardware microphone access token
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        // Monitor physical mic amplitude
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
      setErrorMessage('No se pudo acceder al micrófono físico. Revisa permisos.');
      setMicState('error');
      isListeningRef.current = false;
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      setMicState('unsupported');
      setErrorMessage('Navegador sin soporte nativo de Web Speech API. Usa el teclado o cambia a Chrome/Edge.');
      return;
    }

    // Initialize native browser speech recognition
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
          setErrorMessage('Error de red/VPN: El servidor de voz de Google está bloqueado por VPN o escudos de privacidad.');
          setMicState('network-error');
        } else if (event.error === 'not-allowed') {
          setErrorMessage('Permiso de micrófono denegado en tu navegador.');
          setMicState('error');
        }
      };

      recognition.onend = () => {
        isStartedRef.current = false;

        // Auto-reconnect if user still intends to listen
        if (isListeningRef.current && micState !== 'network-error' && micState !== 'error') {
          setTimeout(() => {
            if (isListeningRef.current && !isStartedRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {}
            }
          }, 150);
        } else if (!isListeningRef.current) {
          setMicState('idle');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start SpeechRecognition native instance:', err);
      setMicState('error');
    }
  }, [micState]);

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
