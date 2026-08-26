import React, { useEffect, useState } from 'react';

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

  // Harmonic character-by-character entry (one by one at constant 35ms pace)
  useEffect(() => {
    if (!originalText) {
      setDisplayedOriginal('');
      return;
    }

    let charIdx = 0;
    const timer = setInterval(() => {
      charIdx += 1;
      if (charIdx <= originalText.length) {
        setDisplayedOriginal(originalText.slice(0, charIdx));
      } else {
        setDisplayedOriginal(originalText);
        clearInterval(timer);
      }
    }, 35);

    return () => clearInterval(timer);
  }, [originalText]);

  useEffect(() => {
    if (!translatedText) {
      setDisplayedTranslation('');
      return;
    }

    let charIdx = 0;
    const timer = setInterval(() => {
      charIdx += 1;
      if (charIdx <= translatedText.length) {
        setDisplayedTranslation(translatedText.slice(0, charIdx));
      } else {
        setDisplayedTranslation(translatedText);
        clearInterval(timer);
      }
    }, 35);

    return () => clearInterval(timer);
  }, [translatedText]);

  return (
    <div className="fixed top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 w-11/12 max-w-3xl text-center flex flex-col items-center justify-center space-y-3 px-4 pointer-events-none select-none">
      
      {/* Captured Audio Text (Original) - Pure White (Smaller Font Size) */}
      <div className="min-h-[50px] flex items-center justify-center">
        {displayedOriginal ? (
          <p className="font-poppins font-light text-xl sm:text-2xl md:text-3xl text-white tracking-wide leading-relaxed drop-shadow-md animate-fade-in">
            {displayedOriginal}
          </p>
        ) : (
          <p className="font-poppins font-extralight text-sm sm:text-base text-slate-600/80 tracking-widest uppercase">
            {isListening ? "Escuchando voz..." : "Toca el micrófono para comenzar"}
          </p>
        )}
      </div>

      {/* Simultaneous Translation Text - Amber Yellow (Smaller Font Size) */}
      <div className="min-h-[40px] flex items-center justify-center">
        {displayedTranslation && (
          <p className="font-poppins font-light text-lg sm:text-xl md:text-2xl text-amber-400/95 tracking-wide leading-relaxed drop-shadow-sm animate-fade-in">
            {displayedTranslation}
          </p>
        )}
      </div>

    </div>
  );
};
