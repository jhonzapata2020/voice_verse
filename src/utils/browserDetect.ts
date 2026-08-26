import { BrowserInfo } from '../types/speech';

export async function detectBrowser(): Promise<BrowserInfo> {
  const ua = navigator.userAgent;
  const isSpeechSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // Detect Brave
  let isBrave = false;
  if ((navigator as any).brave && typeof (navigator as any).brave.isBrave === 'function') {
    try {
      isBrave = await (navigator as any).brave.isBrave();
    } catch (e) {
      isBrave = false;
    }
  }

  if (isBrave) {
    return {
      name: 'brave',
      displayName: 'Brave Browser',
      isSpeechSupported,
      hasNetworkRestrictions: true,
      recommendation: 'Brave bloquea los servidores de reconocimiento de voz por defecto. Si da error, activa el Modo Demo o la entrada manual.',
    };
  }

  // Detect Firefox
  if (/firefox/i.test(ua)) {
    return {
      name: 'firefox',
      displayName: 'Mozilla Firefox',
      isSpeechSupported: false,
      hasNetworkRestrictions: false,
      recommendation: 'Firefox no soporta SpeechRecognition nativo. Se ha activado la entrada manual y el Modo Demo de forma fluida.',
    };
  }

  // Detect Edge
  if (/edg/i.test(ua)) {
    return {
      name: 'edge',
      displayName: 'Microsoft Edge',
      isSpeechSupported,
      hasNetworkRestrictions: false,
      recommendation: 'Soporte completo nativo en Microsoft Edge.',
    };
  }

  // Detect Safari
  if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
    return {
      name: 'safari',
      displayName: 'Apple Safari',
      isSpeechSupported,
      hasNetworkRestrictions: false,
      recommendation: 'Soporte parcial en Safari. Requiere permitir permisos de micrófono.',
    };
  }

  // Detect Chrome
  if (/chrome/i.test(ua)) {
    return {
      name: 'chrome',
      displayName: 'Google Chrome',
      isSpeechSupported,
      hasNetworkRestrictions: false,
      recommendation: 'Soporte nativo recomendado en Google Chrome.',
    };
  }

  return {
    name: 'other',
    displayName: 'Navegador Web',
    isSpeechSupported,
    hasNetworkRestrictions: false,
    recommendation: 'Disfruta de la traducción en tiempo real.',
  };
}
