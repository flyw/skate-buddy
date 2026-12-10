import type { Locale } from '../types/skating';
import { geminiLive } from './geminiLive';
import { speak as speakLocal, stopSpeaking as stopLocal } from './speech';

export interface CoachSpeakOptions {
  interrupt?: boolean;
  locale?: Locale;
  onEnd?: () => void;
}

type SpeakingListener = (speaking: boolean) => void;

const listeners = new Set<SpeakingListener>();
let localSpeaking = false;
let geminiSpeaking = false;
let localQueueToken = 0;

function notify() {
  const active = localSpeaking || geminiSpeaking;
  listeners.forEach((cb) => cb(active));
}

geminiLive.subscribeSpeaking((sp) => {
  geminiSpeaking = sp;
  notify();
});

export function subscribeCoachSpeaking(listener: SpeakingListener): () => void {
  listeners.add(listener);
  listener(localSpeaking || geminiSpeaking);
  return () => {
    listeners.delete(listener);
  };
}

export function stopCoachVoice(): void {
  localQueueToken++;
  geminiLive.stopAudio();
  stopLocal();
  localSpeaking = false;
  geminiSpeaking = false;
  notify();
}

export function coachSpeakSegments(
  segments: string[],
  options: CoachSpeakOptions = {}
): void {
  const clean = segments.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) {
    options.onEnd?.();
    return;
  }

  if (options.interrupt !== false) {
    stopCoachVoice();
  }

  const locale = options.locale || 'en';

  // Prefer Gemini Live pipelined streaming queue when connected
  if (geminiLive.isConnected()) {
    const sent = geminiLive.speakSegments(clean, options.onEnd, locale);
    if (sent) return;
  }

  // Offline fallback: speak segment-by-segment sequentially
  const token = ++localQueueToken;
  let idx = 0;
  localSpeaking = true;
  notify();

  const playNext = () => {
    if (token !== localQueueToken) return;
    if (idx >= clean.length) {
      localSpeaking = false;
      notify();
      options.onEnd?.();
      return;
    }
    const text = clean[idx++];
    speakLocal(text, {
      interrupt: false,
      locale,
      onEnd: () => {
        if (token === localQueueToken) {
          playNext();
        }
      },
    });
  };

  playNext();
}

export function coachSpeak(text: string, options: CoachSpeakOptions = {}): void {
  coachSpeakSegments([text], options);
}
