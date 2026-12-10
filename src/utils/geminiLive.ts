import type { Locale } from '../types/skating';

export const AI_STUDIO_KEY_STORAGE = 'gemini_aistudio_api_key';

const GEMINI_LIVE_MODEL = 'models/gemini-4-live';
const WS_ENDPOINT =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

export type GeminiLiveStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

type StatusListener = (status: GeminiLiveStatus, errorMsg?: string) => void;
type SpeakingListener = (speaking: boolean) => void;

function getCoachSystemInstruction(locale: Locale): string {
  if (locale === 'en') {
    return `You are a warm, energetic, and professional parent-child inline skating coach guiding both the Child (learner) and Parent (helper).
Rules:
1. Speak in natural, conversational English like an encouraging outdoor coach. Never read punctuation marks aloud.
2. When asked to broadcast a guidance segment, deliver all points, steps, cues, and mistake fixes clearly and smoothly without omitting information.
3. When receiving live camera frames and pose angles, give concise (1–3 sentences) feedback on both the child's posture (knee bend, forward lean, arm balance, gear) and the parent's spotting, highlighting the top fix with encouragement.`;
  }
  return `你是一位专业、温柔又有活力的亲子单排轮滑私教，同时指导「宝贝（学习者）」和「家长（辅助者）」。
要求：
1. 用自然口语化的中文回复，语气像真人在公园现场带练一样亲切，不要念出标点符号。
2. 当收到“请用教练语气直接播报”的指令时，把给出的全部要点、步骤拆解、动作要领和避坑提醒完整、连贯、清晰地讲出来，不要随意删减信息。
3. 当收到视频画面和姿态角度数据时，简短有力（1～3 句）地同时观察宝贝动作（膝盖弯曲、前倾、双手平衡、护具）和家长辅助方式（有没有拽手腕、站位是否安全），指出最关键的一点并给予鼓励。`;
}

export function loadStoredApiKey(): string {
  try {
    return localStorage.getItem(AI_STUDIO_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveStoredApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(AI_STUDIO_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(AI_STUDIO_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private status: GeminiLiveStatus = 'disconnected';
  private lastError = '';
  private listeners = new Set<StatusListener>();
  private speakingListeners = new Set<SpeakingListener>();
  private isSpeakingState = false;
  private audioCtx: AudioContext | null = null;
  private nextPlayTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private connectPromise: Promise<boolean> | null = null;
  private pendingSpeakEnd: (() => void) | null = null;
  private segmentQueue: string[] = [];
  private awaitingTurnComplete = false;
  private mutedUntilNextTurn = false;
  private fallbackPumpTimer: number | null = null;
  private currentLocale: Locale = 'en';

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.ensureAudioCtx();
      };
      window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    }
  }

  private ensureAudioCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx({ sampleRate: 24000 });
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private setStatus(next: GeminiLiveStatus, errMsg = '') {
    this.status = next;
    this.lastError = errMsg;
    this.listeners.forEach((cb) => cb(next, errMsg));
  }

  private setSpeaking(next: boolean) {
    if (this.isSpeakingState === next) return;
    this.isSpeakingState = next;
    this.speakingListeners.forEach((cb) => cb(next));
  }

  subscribeSpeaking(listener: SpeakingListener): () => void {
    this.speakingListeners.add(listener);
    listener(this.isSpeakingState);
    return () => {
      this.speakingListeners.delete(listener);
    };
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.lastError);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getStatus(): GeminiLiveStatus {
    return this.status;
  }

  isConnected(): boolean {
    return this.status === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  private clearFallbackTimer() {
    if (this.fallbackPumpTimer !== null) {
      window.clearTimeout(this.fallbackPumpTimer);
      this.fallbackPumpTimer = null;
    }
  }

  private stopCurrentSourcesOnly(): void {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.activeSources = [];
    if (this.audioCtx) {
      this.nextPlayTime = this.audioCtx.currentTime;
    } else {
      this.nextPlayTime = 0;
    }
  }

  stopAudio(): void {
    this.clearFallbackTimer();
    this.segmentQueue = [];
    this.awaitingTurnComplete = false;
    this.mutedUntilNextTurn = true;
    this.stopCurrentSourcesOnly();
    if (this.pendingSpeakEnd) {
      const cb = this.pendingSpeakEnd;
      this.pendingSpeakEnd = null;
      cb();
    }
    this.setSpeaking(false);
  }

  private checkFinishSpeaking() {
    if (this.activeSources.length === 0 && this.segmentQueue.length > 0) {
      // Fallback: if audio finished playing and queue still has items but turnComplete was delayed/missed
      this.clearFallbackTimer();
      this.fallbackPumpTimer = window.setTimeout(() => {
        if (this.activeSources.length === 0 && this.segmentQueue.length > 0) {
          this.awaitingTurnComplete = false;
          this.pumpNextSegment();
        }
      }, 1500);
      return;
    }

    if (
      this.activeSources.length === 0 &&
      !this.awaitingTurnComplete &&
      this.segmentQueue.length === 0
    ) {
      this.clearFallbackTimer();
      this.setSpeaking(false);
      if (this.pendingSpeakEnd) {
        const cb = this.pendingSpeakEnd;
        this.pendingSpeakEnd = null;
        cb();
      }
    }
  }

  private enqueuePcm24k(base64Data: string): void {
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    try {
      const bin = window.atob(base64Data);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const view = new DataView(bytes.buffer);
      const samples = Math.floor(len / 2);
      if (samples === 0) return;

      const float32 = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        float32[i] = view.getInt16(i * 2, true) / 32768;
      }

      const buffer = ctx.createBuffer(1, samples, 24000);
      buffer.copyToChannel(float32, 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const startAt = Math.max(now + 0.02, this.nextPlayTime);
      source.start(startAt);
      this.nextPlayTime = startAt + buffer.duration;

      this.activeSources.push(source);
      this.setSpeaking(true);
      source.onended = () => {
        this.activeSources = this.activeSources.filter((s) => s !== source);
        this.checkFinishSpeaking();
      };
    } catch {
      // Ignore malformed audio chunk
    }
  }

  disconnect(): void {
    this.stopAudio();
    this.connectPromise = null;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  connect(apiKey: string, locale: Locale = 'en'): Promise<boolean> {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      this.setStatus('error', locale === 'en' ? 'Please enter AI Studio API Key' : '请先输入 AI Studio API Key');
      return Promise.resolve(false);
    }

    if (this.isConnected() && this.currentLocale === locale) {
      return Promise.resolve(true);
    }

    if (this.connectPromise && this.currentLocale === locale) {
      return this.connectPromise;
    }

    this.currentLocale = locale;
    this.disconnect();
    this.setStatus('connecting');
    this.ensureAudioCtx();

    this.connectPromise = new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean, errMsg = '') => {
        if (settled) return;
        settled = true;
        this.connectPromise = null;
        if (!ok) {
          this.setStatus('error', errMsg);
        }
        resolve(ok);
      };

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          this.ws?.close();
          finish(false, '连接超时，请检查网络或 API Key 是否有效');
        }
      }, 10000);

      try {
        const ws = new WebSocket(`${WS_ENDPOINT}?key=${encodeURIComponent(trimmed)}`);
        this.ws = ws;

        ws.onopen = () => {
          const setupPayload = {
            setup: {
              model: GEMINI_LIVE_MODEL,
              generationConfig: {
                responseModalities: ['AUDIO'],
                mediaResolution: 'MEDIA_RESOLUTION_MEDIUM',
                thinkingConfig: {
                  thinkingLevel: 'MINIMAL',
                },
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: 'Fola',
                    },
                  },
                },
              },
              contextWindowCompression: {
                triggerTokens: '104857',
                slidingWindow: {
                  targetTokens: '52428',
                },
              },
              systemInstruction: {
                parts: [{ text: getCoachSystemInstruction(locale) }],
              },
            },
          };
          ws.send(JSON.stringify(setupPayload));
        };

        ws.onmessage = async (event) => {
          try {
            const rawText =
              typeof event.data === 'string'
                ? event.data
                : await (event.data as Blob).text();
            const msg = JSON.parse(rawText);

            if (msg.setupComplete !== undefined) {
              window.clearTimeout(timeoutId);
              this.setStatus('connected');
              finish(true);
              return;
            }

            if (msg.serverContent?.interrupted) {
              // Only stop stale playing sources; keep new segmentQueue intact
              this.stopCurrentSourcesOnly();
              return;
            }

            if (!this.mutedUntilNextTurn) {
              const parts = msg.serverContent?.modelTurn?.parts;
              if (Array.isArray(parts)) {
                for (const part of parts) {
                  const inline = part?.inlineData;
                  if (inline?.mimeType?.startsWith('audio/pcm') && inline?.data) {
                    this.enqueuePcm24k(inline.data);
                  }
                }
              }
            }

            if (
              this.awaitingTurnComplete &&
              (msg.serverContent?.turnComplete || msg.serverContent?.generationComplete)
            ) {
              this.clearFallbackTimer();
              this.awaitingTurnComplete = false;
              this.mutedUntilNextTurn = false;
              // Immediately prefetch the next segment in background while current PCM plays
              if (this.segmentQueue.length > 0) {
                this.pumpNextSegment();
              } else {
                this.checkFinishSpeaking();
              }
            }
          } catch {
            // Ignore non-JSON frame
          }
        };

        ws.onerror = () => {
          window.clearTimeout(timeoutId);
          finish(false, '无法连接到 Gemini Live，请确认网络或 API Key 权限');
        };

        ws.onclose = (ev) => {
          window.clearTimeout(timeoutId);
          this.ws = null;
          if (!settled) {
            finish(
              false,
              ev.reason || `连接被关闭 (${ev.code})，请检查 AI Studio Key 是否有效`
            );
          } else if (this.status === 'connected') {
            this.setStatus('disconnected');
          }
        };
      } catch {
        window.clearTimeout(timeoutId);
        finish(false, '创建 WebSocket 连接失败');
      }
    });

    return this.connectPromise;
  }

  private pumpNextSegment(): boolean {
    if (!this.isConnected() || !this.ws || this.segmentQueue.length === 0) return false;
    const nextText = this.segmentQueue.shift();
    if (!nextText) return false;

    this.clearFallbackTimer();
    this.mutedUntilNextTurn = false;
    this.awaitingTurnComplete = true;
    this.setSpeaking(true);

    try {
      this.ws.send(
        JSON.stringify({
          clientContent: {
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text:
                      this.currentLocale === 'en'
                        ? `Speak this coaching guidance directly to the child and parent in a warm, natural tone (no extra filler):\n${nextText}`
                        : `请用温暖自然的轮滑私教口吻，直接向宝贝和家长播报这一段指导（不要额外寒暄或补充）：\n${nextText}`,
                  },
                ],
              },
            ],
            turnComplete: true,
          },
        })
      );
      return true;
    } catch {
      this.awaitingTurnComplete = false;
      this.checkFinishSpeaking();
      return false;
    }
  }

  speakSegments(segments: string[], onAllDone?: () => void, locale?: Locale): boolean {
    if (locale) this.currentLocale = locale;
    if (!this.isConnected() || !this.ws) return false;
    const clean = segments.map((s) => s.trim()).filter(Boolean);
    if (clean.length === 0) {
      onAllDone?.();
      return true;
    }
    this.stopAudio();
    this.pendingSpeakEnd = onAllDone || null;
    this.segmentQueue = clean;
    return this.pumpNextSegment();
  }

  speakPrompt(text: string, onEnd?: () => void): boolean {
    return this.speakSegments([text], onEnd);
  }

  sendVideoFrame(base64Jpeg: string): boolean {
    if (!this.isConnected() || !this.ws) return false;
    try {
      this.ws.send(
        JSON.stringify({
          realtimeInput: {
            mediaChunks: [
              {
                mimeType: 'image/jpeg',
                data: base64Jpeg,
              },
            ],
          },
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  askVisualFeedback(promptText: string): boolean {
    if (!this.isConnected() || !this.ws) return false;
    try {
      this.ws.send(
        JSON.stringify({
          clientContent: {
            turns: [
              {
                role: 'user',
                parts: [{ text: promptText }],
              },
            ],
            turnComplete: true,
          },
        })
      );
      return true;
    } catch {
      return false;
    }
  }
}

export const geminiLive = new GeminiLiveClient();
