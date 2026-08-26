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

        if (target.startsWith(current)) {
          return target.slice(0, current.length + 1);
        }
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
    <div
      style={{
        position: 'fixed',
        top: '38%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '90%',
        maxWidth: '800px',
      }}
      className="z-20 text-center flex flex-col items-center justify-center space-y-4 px-4 pointer-events-none select-none stabilized-gpu"
    >
      
      {/* Captured Audio Text (Original) - Perfectly Centered Fixed Container */}
      <div className="min-h-[80px] h-auto flex items-center justify-center text-center w-full">
        {displayedOriginal ? (
          <p className="font-poppins font-light text-xl sm:text-2xl md:text-3xl text-white tracking-wide leading-relaxed drop-shadow-md text-center w-full transition-opacity duration-300">
            {displayedOriginal}
          </p>
        ) : (
          <p className="font-poppins font-extralight text-xs sm:text-sm text-slate-500/80 tracking-widest uppercase text-center w-full transition-opacity duration-300">
            {isListening ? "Escuchando voz..." : "Toca el micrófono para comenzar"}
          </p>
        )}
      </div>

      {/* Simultaneous Translation Text - Perfectly Centered Fixed Container */}
      <div className="min-h-[60px] h-auto flex items-center justify-center text-center w-full">
        {displayedTranslation ? (
          <p className="font-poppins font-light text-lg sm:text-xl md:text-2xl text-amber-400/95 tracking-wide leading-relaxed drop-shadow-sm text-center w-full transition-opacity duration-300">
            {displayedTranslation}
          </p>
        ) : null}
      </div>

    </div>
  );
};
