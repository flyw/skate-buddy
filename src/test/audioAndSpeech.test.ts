import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  playCelebrationFanfare,
  playChime,
  playHalfwaySparkle,
  playPassChime,
  resetAudioContextForTest,
} from '../utils/audio';
import { pickVoice, resetVoicesCacheForTest } from '../utils/speech';

describe('audio singleton & speech voices caching', () => {
  beforeEach(() => {
    resetAudioContextForTest();
    resetVoicesCacheForTest();
  });

  it('reuses a single AudioContext across multiple chime calls', () => {
    let constructCount = 0;
    class MockAudioCtx {
      state = 'running';
      currentTime = 0;
      destination = {};
      constructor() {
        constructCount++;
      }
      resume() {
        return Promise.resolve();
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
      }
    }

    (window as unknown as { AudioContext: typeof MockAudioCtx }).AudioContext = MockAudioCtx;

    playChime();
    playChime();
    playPassChime();
    playHalfwaySparkle();
    playCelebrationFanfare();
    expect(constructCount).toBe(1);
  });

  it('caches voices on voiceschanged event for pickVoice', () => {
    let voicesChangedCb: (() => void) | null = null;
    let voicesList: SpeechSynthesisVoice[] = [];

    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      value: {
        getVoices: () => voicesList,
        speak: vi.fn(),
        cancel: vi.fn(),
        addEventListener: (_ev: string, cb: () => void) => {
          voicesChangedCb = cb;
        },
      },
    });

    expect(pickVoice('zh')).toBeNull();
    voicesList = [{ lang: 'zh-CN', name: 'Tingting' } as SpeechSynthesisVoice];
    (voicesChangedCb as (() => void) | null)?.();
    expect(pickVoice('zh')?.name).toBe('Tingting');
  });
});
