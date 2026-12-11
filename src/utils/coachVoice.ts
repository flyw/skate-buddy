import type { CoachVerbosity, Locale } from '../types/skating';
import { geminiLive } from './geminiLive';
import { speak as speakLocal, stopSpeaking as stopLocal } from './speech';

export interface CoachSpeakOptions {
  interrupt?: boolean;
  locale?: Locale;
  onEnd?: () => void;
  verbosity?: CoachVerbosity;
}

type SpeakingListener = (speaking: boolean) => void;
type SubtitleListener = (subtitle: string) => void;

const listeners = new Set<SpeakingListener>();
const subtitleListeners = new Set<SubtitleListener>();
let localSpeaking = false;
let geminiSpeaking = false;
let localQueueToken = 0;
let activeSegments: string[] = [];
let activeSegmentIdx = 0;
let currentSubtitle = '';
let lastSpokenSegments: string[] = [];
let lastSpokenLocale: Locale = 'en';

function notify() {
  const active = localSpeaking || geminiSpeaking;
  listeners.forEach((cb) => cb(active));
}

function setSubtitle(text: string) {
  if (currentSubtitle === text) return;
  currentSubtitle = text;
  subtitleListeners.forEach((cb) => cb(text));
}

geminiLive.subscribeSpeaking((sp) => {
  geminiSpeaking = sp;
  if (!sp && !localSpeaking) {
    setSubtitle('');
  }
  notify();
});

geminiLive.subscribeTranscript((txt) => {
  if (txt) {
    setSubtitle(txt);
  }
});

export function subscribeCoachSpeaking(listener: SpeakingListener): () => void {
  listeners.add(listener);
  listener(localSpeaking || geminiSpeaking);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeCoachSubtitle(listener: SubtitleListener): () => void {
  subtitleListeners.add(listener);
  listener(currentSubtitle);
  return () => {
    subtitleListeners.delete(listener);
  };
}

export function stopCoachVoice(): void {
  localQueueToken++;
  activeSegments = [];
  activeSegmentIdx = 0;
  geminiLive.stopAudio();
  stopLocal();
  localSpeaking = false;
  geminiSpeaking = false;
  setSubtitle('');
  notify();
}

export function skipCurrentCoachSegment(): void {
  if (geminiLive.isConnected() && geminiSpeaking) {
    // Stop current turn and advance remaining local queue if any
    geminiLive.stopAudio();
    if (activeSegmentIdx < activeSegments.length) {
      const rest = activeSegments.slice(activeSegmentIdx);
      coachSpeakSegments(rest, { interrupt: true, locale: lastSpokenLocale });
    } else {
      setSubtitle('');
    }
    return;
  }

  if (localSpeaking && activeSegmentIdx < activeSegments.length) {
    const rest = activeSegments.slice(activeSegmentIdx);
    coachSpeakSegments(rest, { interrupt: true, locale: lastSpokenLocale });
    return;
  }

  stopCoachVoice();
}

export function replayLastCoachSegments(): void {
  if (lastSpokenSegments.length > 0) {
    coachSpeakSegments(lastSpokenSegments, { interrupt: true, locale: lastSpokenLocale });
  }
}

export function coachSpeakSegments(
  segments: string[],
  options: CoachSpeakOptions = {}
): void {
  if (options.verbosity === 'muted') {
    options.onEnd?.();
    return;
  }

  const clean = segments.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) {
    options.onEnd?.();
    return;
  }

  const filtered = options.verbosity === 'brief' ? clean.slice(0, 1) : clean;

  if (options.interrupt !== false) {
    stopCoachVoice();
  }

  const locale = options.locale || 'en';
  lastSpokenSegments = filtered;
  lastSpokenLocale = locale;
  activeSegments = filtered;
  activeSegmentIdx = 0;
  setSubtitle(filtered[0]);

  if (geminiLive.isConnected()) {
    const sent = geminiLive.speakSegments(
      filtered,
      () => {
        setSubtitle('');
        options.onEnd?.();
      },
      locale
    );
    if (sent) return;
  }

  const token = ++localQueueToken;
  localSpeaking = true;
  notify();

  const playNext = () => {
    if (token !== localQueueToken) return;
    if (activeSegmentIdx >= activeSegments.length) {
      localSpeaking = false;
      setSubtitle('');
      notify();
      options.onEnd?.();
      return;
    }
    const text = activeSegments[activeSegmentIdx++];
    setSubtitle(text);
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
