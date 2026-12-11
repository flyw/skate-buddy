import type { Locale } from '../types/skating';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface SpeakOptions {
  interrupt?: boolean;
  rate?: number;
  pitch?: number;
  locale?: Locale;
  onEnd?: () => void;
}

// Keep a strong reference to prevent browser GC from dropping onend before firing
let activeUtterance: SpeechSynthesisUtterance | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerBound = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
  } catch {
    // Ignore getVoices error
  }
  return cachedVoices;
}

function bindVoicesChanged(): void {
  if (voicesListenerBound || !isSpeechSupported()) return;
  voicesListenerBound = true;
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
  } catch {
    // Ignore listener errors on older browsers
  }
}

export function resetVoicesCacheForTest(): void {
  cachedVoices = [];
  voicesListenerBound = false;
}

export function pickVoice(locale: Locale): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  bindVoicesChanged();
  const voices = cachedVoices.length > 0 ? cachedVoices : refreshVoices();
  if (locale === 'en') {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      null
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('zh')) ||
    null
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  activeUtterance = null;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors
  }
}

export function speak(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSupported() || !text.trim()) {
    options.onEnd?.();
    return;
  }

  bindVoicesChanged();
  const { interrupt = true, rate = 1.02, pitch = 1.04, locale = 'en', onEnd } = options;

  try {
    if (interrupt) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    activeUtterance = utterance;
    utterance.lang = locale === 'en' ? 'en-US' : 'zh-CN';
    utterance.rate = rate;
    utterance.pitch = pitch;

    const voice = pickVoice(locale);
    if (voice) {
      utterance.voice = voice;
    }

    let ended = false;
    const handleDone = () => {
      if (ended) return;
      ended = true;
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (onEnd) {
        window.setTimeout(onEnd, 50);
      }
    };

    utterance.onend = handleDone;
    utterance.onerror = handleDone;

    window.speechSynthesis.speak(utterance);
  } catch {
    activeUtterance = null;
    onEnd?.();
  }
}
