import { useState, useCallback, useRef } from 'react';

// Cache for storing translation results to minimize API calls
const translationCache = new Map<string, string>();

// Fallback offline dictionary for basic common phrases (ensures instant zero-latency preview)
const FALLBACK_DICTIONARY: Record<string, Record<string, string>> = {
  'es-en': {
    'hola': 'Hello',
    'buenos días': 'Good morning',
    'buenas tardes': 'Good afternoon',
    'cómo estás': 'How are you',
    'bienvenido': 'Welcome',
    'gracias': 'Thank you',
    'por favor': 'Please',
    'sí': 'Yes',
    'no': 'No',
    'adiós': 'Goodbye',
    'hasta luego': 'See you later',
    'esto es una prueba de transcripción en tiempo real': 'This is a real-time transcription test',
    'me gusta programar en react y typescript': 'I like programming in React and TypeScript',
    'los subtítulos flotantes funcionan muy bien': 'Floating subtitles work very well'
  },
  'en-es': {
    'hello': 'Hola',
    'good morning': 'Buenos días',
    'good afternoon': 'Buenas tardes',
    'how are you': 'Cómo estás',
    'welcome': 'Bienvenido',
    'thank you': 'Gracias',
    'please': 'Por favor',
    'yes': 'Sí',
    'no': 'No',
    'goodbye': 'Adiós',
    'see you later': 'Hasta luego',
    'this is a test of real time transcription': 'Esto es una prueba de transcripción en tiempo real',
    'floating subtitles are awesome': 'Los subtítulos flotantes son geniales'
  }
};

export function useTranslation() {
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const translateText = useCallback(
    async (text: string, sourceLang: string, targetLang: string): Promise<string> => {
      const trimmedText = text.trim();
      if (!trimmedText) return '';

      // If source and target are the same language, no translation needed
      if (sourceLang === targetLang) return trimmedText;

      const cacheKey = `${sourceLang}:${targetLang}:${trimmedText.toLowerCase()}`;
      if (translationCache.has(cacheKey)) {
        return translationCache.get(cacheKey)!;
      }

      // Check fallback dictionary
      const langPairKey = `${sourceLang}-${targetLang}`;
      const dictMatch = FALLBACK_DICTIONARY[langPairKey]?.[trimmedText.toLowerCase()];
      if (dictMatch) {
        translationCache.set(cacheKey, dictMatch);
        return dictMatch;
      }

      // Cancel any ongoing fetch request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      setIsTranslating(true);
      setError(null);

      try {
        // Free MyMemory API
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          trimmedText
        )}&langpair=${sourceLang}|${targetLang}`;

        const response = await fetch(url, {
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        let translated = data?.responseData?.translatedText;

        if (translated && typeof translated === 'string') {
          // Clean up HTML entities if returned by API
          const doc = new DOMParser().parseFromString(translated, 'text/html');
          translated = doc.body.textContent || translated;

          translationCache.set(cacheKey, translated);
          setIsTranslating(false);
          return translated;
        }

        throw new Error('Formato de respuesta no válido');
      } catch (err: any) {
        if (err.name === 'AbortError') {
          // Request aborted, return original text or current cached state
          return '';
        }
        console.warn('MyMemory API call failed, using mock/offline translation fallback:', err);
        setError('Servicio en línea no disponible, usando modo fuera de línea.');
        setIsTranslating(false);

        // Word by word fallback simulation if API fails or rate limits
        const simulatedTranslation = simulateWordByWord(trimmedText, sourceLang, targetLang);
        translationCache.set(cacheKey, simulatedTranslation);
        return simulatedTranslation;
      }
    },
    []
  );

  return { translateText, isTranslating, error };
}

function simulateWordByWord(text: string, sourceLang: string, targetLang: string): string {
  const dictKey = `${sourceLang}-${targetLang}`;
  const dict = FALLBACK_DICTIONARY[dictKey] || {};
  
  const words = text.split(' ');
  const translatedWords = words.map(w => {
    const cleanWord = w.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
    if (dict[cleanWord]) return dict[cleanWord];
    return w; // Keep original if unknown word
  });

  const result = translatedWords.join(' ');
  return sourceLang === 'es' && targetLang === 'en' ? `[EN] ${result}` : `[${targetLang.toUpperCase()}] ${result}`;
}
