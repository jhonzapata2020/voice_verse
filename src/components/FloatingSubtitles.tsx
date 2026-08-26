import React, { useEffect, useState, useRef } from 'react';

interface FloatingSubtitlesProps {
  originalText: string;
  translatedText: string;
  isListening: boolean;
}

export const FloatingSubtitles: React.FC<FloatingSubtitlesProps> = ({
  originalText,
  translatedText,
  isListening,
}) => {
  const [displayedOriginal, setDisplayedOriginal] = useState('');
  const [displayedTranslation, setDisplayedTranslation] = useState('');

  const targetOriginalRef = useRef(originalText);
  const targetTranslationRef = useRef(translatedText);

  useEffect(() => {
    targetOriginalRef.current = originalText;
  }, [originalText]);

  useEffect(() => {
    targetTranslationRef.current = translatedText;
  }, [translatedText]);

  // Single Persistent Smooth Catchup Loop (Zero Reset / Zero Flickering)
  useEffect(() => {
    const timer = setInterval(() => {
      // Smooth Catchup Original Text
      setDisplayedOriginal((current) => {
        const target = targetOriginalRef.current;
        if (!target) return '';
        if (current === target) return current;

        // If target starts with current, append 1 next character smoothly
        if (target.startsWith(current)) {
          return target.slice(0, current.length + 1);
        }
        // If target text changed completely, advance towards target length smoothly
        if (target.length > current.length) {
          return target.slice(0, current.length + 1);
        }
        return target;
      });

      // Smooth Catchup Translation Text
      setDisplayedTranslation((current) => {
        const target = targetTranslationRef.current;
        if (!target) return '';
        if (current === target) return current;

        if (target.startsWith(current)) {
          return target.slice(0, current.length + 1);
        }
        if (target.length > current.length) {
          return target.slice(0, current.length + 1);
        }
        return target;
      });
    }, 28);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed top-[38%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 w-11/12 max-w-3xl text-center flex flex-col items-center justify-center space-y-3 px-4 pointer-events-none select-none stabilized-gpu">
      
      {/* Captured Audio Text (Original) - Fixed Baseline Height */}
      <div className="h-[70px] flex items-center justify-center w-full overflow-hidden">
        {displayedOriginal ? (
          <p className="font-poppins font-light text-xl sm:text-2xl md:text-3xl text-white tracking-wide leading-relaxed drop-shadow-md transition-opacity duration-200">
            {displayedOriginal}
          </p>
        ) : (
          <p className="font-poppins font-extralight text-xs sm:text-sm text-slate-600/80 tracking-widest uppercase transition-opacity duration-300">
            {isListening ? "Escuchando voz..." : "Toca el micrófono para comenzar"}
          </p>
        )}
      </div>

      {/* Simultaneous Translation Text - Fixed Baseline Height */}
      <div className="h-[50px] flex items-center justify-center w-full overflow-hidden">
        {displayedTranslation ? (
          <p className="font-poppins font-light text-lg sm:text-xl md:text-2xl text-amber-400/95 tracking-wide leading-relaxed drop-shadow-sm transition-opacity duration-200">
            {displayedTranslation}
          </p>
        ) : null}
      </div>

    </div>
  );
};
