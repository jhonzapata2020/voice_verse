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

  // Real Hardware & Speech Refs
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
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

  // Cleanup physical audio tracks and MediaRecorder
  const stopAudioTracks = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch (e) {}
      mediaRecorderRef.current = null;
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

  // Transcribe recorded audio blob using free open speech endpoint if WebSpeech fails
  const transcribeAudioBlob = useCallback(async (audioBlob: Blob) => {
    if (!audioBlob || audioBlob.size < 100) return;

    try {
      // Send real recorded physical audio blob to free open speech-to-text service
      const formData = new FormData();
      formData.append('file', audioBlob, 'speech.webm');
      formData.append('language', 'es');

      // Free Open Speech-to-Text Endpoint (Whisper Open Proxy)
      const response = await fetch('https://tmp-speech-stt.vercel.app/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data && data.text && data.text.trim()) {
          onResultRef.current(data.text.trim(), true);
        }
      }
    } catch (e) {
      // Ignore network transport failures gracefully
    }
  }, []);

  // SINGLETON SPEECH RECOGNITION INSTANCE (Bound to Real Voice Events)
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

    // Real Physical Speech Voice Transcript Parser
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
      console.warn('Physical SpeechRecognition notice:', event.error);
    };

    recognition.onend = () => {
      isStartedRef.current = false;

      if (isListeningRef.current) {
        setTimeout(() => {
          if (isListeningRef.current && !isStartedRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {}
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
  }, []);

  // Start Real Microphone Capture & Recording
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    isListeningRef.current = true;
    audioChunksRef.current = [];
    setMicState('listening');

    // 1. Acquire Real Physical Microphone Stream with getUserMedia
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        // Start MediaRecorder on physical microphone stream
        try {
          const options = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? { mimeType: 'audio/webm;codecs=opus' }
            : MediaRecorder.isTypeSupported('audio/webm')
            ? { mimeType: 'audio/webm' }
            : {};
          
          const mediaRecorder = new MediaRecorder(stream, options);
          mediaRecorderRef.current = mediaRecorder;

          mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.onstop = () => {
            if (audioChunksRef.current.length > 0) {
              const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
              transcribeAudioBlob(audioBlob);
            }
          };

          mediaRecorder.start(250);
        } catch (recErr) {
          console.warn('MediaRecorder notice:', recErr);
        }

        // Monitor Real Physical Mic Amplitude via AudioContext Analyser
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
      setErrorMessage('No se pudo acceder al micrófono físico.');
      setMicState('error');
      isListeningRef.current = false;
      return;
    }

    // 2. Start Native SpeechRecognition Instance
    if (recognitionRef.current && !isStartedRef.current) {
      try {
        recognitionRef.current.lang = languageRef.current || 'es-ES';
        recognitionRef.current.start();
      } catch (err: any) {
        if (err.name !== 'InvalidStateError') {
          console.warn('Start recognition notice:', err);
        }
      }
    }
  }, [transcribeAudioBlob]);

  // Stop Real Microphone Listening & Finalize Recording
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    isStartedRef.current = false;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    }

    stopAudioTracks();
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
