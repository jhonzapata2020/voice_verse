import React from 'react';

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
      
      {/* Captured Audio Text (Original) - Pure White (Instant 0ms Dictation Render) */}
      <div className="min-h-[80px] h-auto flex items-center justify-center text-center w-full">
        {originalText ? (
          <p className="font-poppins font-light text-xl sm:text-2xl md:text-3xl text-white tracking-wide leading-relaxed drop-shadow-md text-center w-full animate-fade-in">
            {originalText}
          </p>
        ) : (
          <p className="font-poppins font-extralight text-xs sm:text-sm text-slate-500/80 tracking-widest uppercase text-center w-full transition-opacity duration-300">
            {isListening ? "Escuchando voz..." : "Toca el micrófono para comenzar"}
          </p>
        )}
      </div>

      {/* Simultaneous Translation Text - Amber Yellow (Instant 0ms Render) */}
      <div className="min-h-[60px] h-auto flex items-center justify-center text-center w-full">
        {translatedText ? (
          <p className="font-poppins font-light text-lg sm:text-xl md:text-2xl text-amber-400/95 tracking-wide leading-relaxed drop-shadow-sm text-center w-full animate-fade-in">
            {translatedText}
          </p>
        ) : null}
      </div>

    </div>
  );
};
