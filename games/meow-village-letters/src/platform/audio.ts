import type { SoundCue } from '../core/slice.ts';

export interface SliceAudio {
  play(cue: SoundCue | null | undefined, toneStep?: number): void;
  setMuted(muted: boolean): void;
  setBgmMuted(muted: boolean): void;
  unlockBgm(): void;
  dispose(): void;
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
// 庭院慢速八音盒五声音阶轻伴奏旋律（C大调五声，约 68 BPM 温和摇曳）
const COURTYARD_BGM_NOTES = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 440.0, 523.25, 0,
  659.25, 783.99, 880.0, 783.99,
  659.25, 587.33, 523.25, 0,
];

export function createSliceAudio(getAudioCtx?: () => AudioContext | undefined): SliceAudio {
  let ctx: AudioContext | undefined;
  let muted = false;
  let bgmMuted = false;
  let noiseBuffer: AudioBuffer | undefined;
  let unavailable = false;
  let bgmTimer: ReturnType<typeof setInterval> | undefined;
  let bgmStep = 0;

  function ensureContext(): AudioContext | undefined {
    if (unavailable) return undefined;
    try {
      if (!ctx) {
        if (getAudioCtx) {
          ctx = getAudioCtx();
        } else {
          const g = globalThis as unknown as {
            AudioContext?: new () => AudioContext;
            webkitAudioContext?: new () => AudioContext;
          };
          const Ctor = g.AudioContext ?? g.webkitAudioContext;
          if (Ctor) ctx = new Ctor();
        }
      }
      if (!ctx) return undefined;
      if (ctx.state === 'suspended') {
        void ctx.resume?.().catch(() => {});
      }
      return ctx;
    } catch {
      unavailable = true;
      return undefined;
    }
  }

  function ensureNoise(c: AudioContext): AudioBuffer {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(c.sampleRate * 0.08);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    noiseBuffer = buf;
    return buf;
  }

  function tone(
    c: AudioContext,
    freq: number,
    duration: number,
    gainPeak: number,
    delay = 0,
    endFreq?: number,
    wave: OscillatorType = 'sine'
  ): void {
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function paperRustle(c: AudioContext): void {
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = ensureNoise(c);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  function tickBgm(): void {
    if (muted || bgmMuted || unavailable) return;
    const c = ctx;
    if (!c || c.state !== 'running') return;
    const freq = COURTYARD_BGM_NOTES[bgmStep % COURTYARD_BGM_NOTES.length];
    bgmStep += 1;
    if (freq <= 0) return;
    try {
      // 极轻柔温暖的木琴泛音（音量克制在 0.024，衬托氛围而不喧宾夺主）
      tone(c, freq, 0.82, 0.022, 0, undefined, 'triangle');
      tone(c, freq * 0.5, 0.95, 0.010, 0.02, undefined, 'sine');
    } catch {
      unavailable = true;
    }
  }

  function startBgmLoopIfAllowed(): void {
    if (muted || bgmMuted || unavailable) return;
    const c = ensureContext();
    if (!c) return;
    if (!bgmTimer) {
      bgmTimer = setInterval(tickBgm, 880);
    }
  }

  return {
    setMuted(next: boolean) {
      muted = next;
      if (muted && bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      }
    },
    setBgmMuted(next: boolean) {
      bgmMuted = next;
      if (bgmMuted && bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      } else if (!bgmMuted && !muted && ctx) {
        startBgmLoopIfAllowed();
      }
    },
    unlockBgm() {
      startBgmLoopIfAllowed();
    },
    dispose() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      }
    },
    play(cue, toneStep = 0) {
      if (muted || !cue) return;
      const c = ensureContext();
      if (!c) return;
      startBgmLoopIfAllowed();
      try {
        const idx = ((toneStep % PENTATONIC_HZ.length) + PENTATONIC_HZ.length) % PENTATONIC_HZ.length;
        const note = PENTATONIC_HZ[idx];
        if (cue === 'paperTap') {
          paperRustle(c);
          tone(c, 420, 0.055, 0.03, 0, 320);
        } else if (cue === 'ripple') {
          tone(c, note, 0.16, 0.075, 0, note * 1.03);
          tone(c, note * 1.5, 0.12, 0.022, 0.02);
        } else if (cue === 'woodKnock') {
          tone(c, 210, 0.085, 0.095, 0, 118);
          paperRustle(c);
        } else if (cue === 'lanternChime') {
          tone(c, 880, 0.28, 0.048, 0);
          tone(c, 1318.51, 0.34, 0.036, 0.035);
        } else if (cue === 'stampChord') {
          tone(c, 165, 0.06, 0.08, 0, 95);
          tone(c, 523.25, 0.18, 0.055, 0.01);
          tone(c, 659.25, 0.2, 0.05, 0.065);
          tone(c, 783.99, 0.28, 0.055, 0.12);
        }
      } catch {
        unavailable = true;
      }
    },
  };
}
