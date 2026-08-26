import { useEffect, useRef, useState } from 'react';

export function useAudioVisualizer(isListening: boolean, demoMode: boolean = false) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  useEffect(() => {
    if (!isListening) {
      cleanupAudio();
      setAudioLevel(0);
      return;
    }

    if (demoMode) {
      // In demo mode, generate animated synthetic audio waveform
      let phase = 0;
      const animateDemo = () => {
        phase += 0.08;
        const level = Math.abs(Math.sin(phase) * 0.7 + Math.cos(phase * 2.3) * 0.3);
        setAudioLevel(level);

        drawCanvas(canvasRef.current, null, level, true, phase);
        animationFrameRef.current = requestAnimationFrame(animateDemo);
      };
      animateDemo();
      return () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };
    }

    // Real Web Audio API Microphone Stream Visualizer
    let isCancelled = false;

    async function initAudio() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (isCancelled) return;
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const draw = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);

          // Calculate average audio level (0 to 1)
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length / 255;
          setAudioLevel(avg);

          drawCanvas(canvasRef.current, dataArray, avg, false);
          animationFrameRef.current = requestAnimationFrame(draw);
        };

        draw();
      } catch (err) {
        console.warn('Could not initialize AudioContext visualizer:', err);
        // Fallback to synthetic audio level if permission denied
        setAudioLevel(0.4);
      }
    }

    initAudio();

    return () => {
      isCancelled = true;
      cleanupAudio();
    };
  }, [isListening, demoMode]);

  function cleanupAudio() {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }

  return { canvasRef, audioLevel };
}

function drawCanvas(
  canvas: HTMLCanvasElement | null,
  dataArray: Uint8Array | null,
  level: number,
  isDemo: boolean,
  phase: number = 0
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const barCount = 18;
  const barWidth = 4;
  const gap = 3;
  const startX = (width - (barCount * (barWidth + gap))) / 2;

  const gradient = ctx.createLinearGradient(0, height, 0, 0);
  gradient.addColorStop(0, '#00f2fe');
  gradient.addColorStop(0.5, '#4facfe');
  gradient.addColorStop(1, '#10b981');

  ctx.fillStyle = gradient;

  for (let i = 0; i < barCount; i++) {
    let barHeight = 4;

    if (isDemo) {
      const val = Math.sin(phase + i * 0.4) * 0.5 + 0.5;
      barHeight = Math.max(4, val * height * 0.85);
    } else if (dataArray && dataArray.length > 0) {
      const index = Math.floor((i / barCount) * dataArray.length);
      const val = dataArray[index] / 255;
      barHeight = Math.max(4, val * height);
    } else {
      barHeight = Math.max(4, level * height * (0.5 + Math.random() * 0.5));
    }

    const x = startX + i * (barWidth + gap);
    const y = (height - barHeight) / 2;

    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, 2);
    ctx.fill();
  }
}
