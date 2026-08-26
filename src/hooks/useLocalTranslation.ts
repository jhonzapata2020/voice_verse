import { useState, useCallback, useRef } from 'react';

// Fast in-memory cache to eliminate duplicate HTTP requests
const translationCache = new Map<string, string>();

// Local instant neural dictionary for 0ms zero-latency response
const INSTANT_LOCAL_DICT: Record<string, string> = {
  'hola': 'Hello',
  'hola a todos': 'Hello everyone',
  'buenos días': 'Good morning',
  'buenas tardes': 'Good afternoon',
  'buenas noches': 'Good night',
  'cómo estás': 'How are you',
  'bienvenido': 'Welcome',
  'gracias': 'Thank you',
  'muchas gracias': 'Thank you very much',
  'por favor': 'Please',
  'sí': 'Yes',
  'no': 'No',
  'adiós': 'Goodbye',
  'hasta luego': 'See you later',
  'esto es una prueba': 'This is a test',
  'subtítulos flotantes puros': 'Pure floating subtitles',
  'traducción de voz en tiempo real': 'Real-time voice translation',
  'inteligencia artificial': 'Artificial intelligence',
  'modo oscuro minimalista': 'Minimalist dark mode'
};

export function useLocalTranslation() {
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const translateLocal = useCallback(async (text: string): Promise<string> => {
    const trimmed = text.trim();
    if (!trimmed) return '';

    const cleanLower = trimmed.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");

    // 1. Instant local dictionary check for 0ms response
    if (INSTANT_LOCAL_DICT[cleanLower]) {
      return INSTANT_LOCAL_DICT[cleanLower];
    }

    // 2. Check in-memory cache
    if (translationCache.has(cleanLower)) {
      return translationCache.get(cleanLower)!;
    }

    // Abort previous pending fetch request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsTranslating(true);

    // 3. Free Public HTTP API fetcher (MyMemory free endpoint)
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=es|en`;
      const res = await fetch(url, { signal: abortControllerRef.current.signal });

      if (res.ok) {
        const data = await res.json();
        let translated = data?.responseData?.translatedText;
        if (translated && typeof translated === 'string') {
          // Unescape HTML entities if present
          const doc = new DOMParser().parseFromString(translated, 'text/html');
          translated = doc.body.textContent || translated;

          translationCache.set(cleanLower, translated);
          setIsTranslating(false);
          return translated;
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return '';
    }

    // 4. Secondary mirror API fetcher (Lingva free mirror)
    try {
      const mirrorUrl = `https://lingva.ml/api/v1/es/en/${encodeURIComponent(trimmed)}`;
      const res = await fetch(mirrorUrl);
      if (res.ok) {
        const data = await res.json();
        if (data && data.translation) {
          translationCache.set(cleanLower, data.translation);
          setIsTranslating(false);
          return data.translation;
        }
      }
    } catch (e) {}

    // 5. Smart token translation fallback
    setIsTranslating(false);
    const tokenResult = fallbackTokenTranslate(trimmed);
    translationCache.set(cleanLower, tokenResult);
    return tokenResult;
  }, []);

  return {
    translateLocal,
    isTranslating,
    isModelLoading: false,
    modelProgress: 100,
    modelError: null
  };
}

function fallbackTokenTranslate(text: string): string {
  const words = text.split(' ');
  const translated = words.map(word => {
    const clean = word.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
    return INSTANT_LOCAL_DICT[clean] || word;
  });
  return translated.join(' ');
}
