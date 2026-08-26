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

  // Smooth progressive character entry effect
  useEffect(() => {
    let originalIdx = 0;
    if (!originalText) {
      setDisplayedOriginal('');
      return;
    }

    const interval = setInterval(() => {
      originalIdx += 2;
      if (originalIdx <= originalText.length) {
        setDisplayedOriginal(originalText.slice(0, originalIdx));
      } else {
        setDisplayedOriginal(originalText);
        clearInterval(interval);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [originalText]);

  useEffect(() => {
    let transIdx = 0;
    if (!translatedText) {
      setDisplayedTranslation('');
      return;
    }

    const interval = setInterval(() => {
      transIdx += 2;
      if (transIdx <= translatedText.length) {
        setDisplayedTranslation(translatedText.slice(0, transIdx));
      } else {
        setDisplayedTranslation(translatedText);
        clearInterval(interval);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [translatedText]);

  return (
    <div className="fixed top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 w-11/12 max-w-4xl text-center flex flex-col items-center justify-center space-y-4 px-4 pointer-events-none select-none">
      
      {/* Captured Audio Text (Original) - Pure White */}
      <div className="min-h-[60px] flex items-center justify-center">
        {displayedOriginal ? (
          <p className="font-poppins font-light text-2xl sm:text-3xl md:text-5xl text-white tracking-wide leading-tight drop-shadow-lg animate-fade-in">
            {displayedOriginal}
          </p>
        ) : (
          <p className="font-poppins font-extralight text-lg sm:text-xl text-slate-600/80 tracking-widest uppercase">
            {isListening ? "Escuchando voz..." : "Toca el micrófono para comenzar"}
          </p>
        )}
      </div>

      {/* Simultaneous Translation Text - Amber Yellow */}
      <div className="min-h-[50px] flex items-center justify-center">
        {displayedTranslation && (
          <p className="font-poppins font-light text-xl sm:text-2xl md:text-4xl text-amber-400/90 tracking-wide leading-relaxed drop-shadow-md animate-fade-in">
            {displayedTranslation}
          </p>
        )}
      </div>

    </div>
  );
};
