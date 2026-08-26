export interface LanguageOption {
  code: string;
  name: string;
  flag: string;
  speechCode: string;
}

export interface SubtitleChunk {
  id: string;
  timestamp: string;
  originalText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  isFinal: boolean;
  confidence?: number;
}

export type MicState = 'idle' | 'listening' | 'paused' | 'error' | 'unsupported' | 'network-error';

export interface BrowserInfo {
  name: 'brave' | 'firefox' | 'chrome' | 'edge' | 'safari' | 'other';
  displayName: string;
  isSpeechSupported: boolean;
  hasNetworkRestrictions: boolean;
  recommendation: string;
}

export interface AppSettings {
  autoScroll: boolean;
  floatingOverlay: boolean;
  overlayOpacity: number; // 0.4 to 1.0
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  autoSpeakTranslation: boolean;
  continuousListening: boolean;
  demoMode: boolean;
  fallbackMode: boolean;
}

// Global Browser Speech API TypeScript declarations
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}
