import type { SoundCue } from '../core/slice.ts';
import type { MelonTone } from '../core/melon-knock.ts';
import type { WeatherKind } from '../core/weather.ts';

export interface SliceAudio {
  play(cue: SoundCue | null | undefined, toneStep?: number): void;
  playFrogVoice(voice: 1 | 2 | 3): void;
  playMelonKnock(tone: MelonTone): void;
  setListeningScene(open: boolean): void;
  setMuted(muted: boolean): void;
  setBgmMuted(muted: boolean): void;
  setWeatherAmbient(kind: WeatherKind): void;
  unlockBgm(): void;
  dispose(): void;
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
// 瓜腔的基音、瓜皮的泛音、衰减常数（秒）及钳尖擦皮的音量。
const MELON_RESONANCE = {
  green: {body: 420, shell: 963, decay: .025, skin: .18},
  ripe:  {body: 181, shell: 407, decay: .092, skin: .09},
  soft:  {body: 138, shell: 248, decay: .018, skin: .29},
} as const;

function makeMelonKnock(c: AudioContext, tone: MelonTone): AudioBuffer {
  const {body, shell, decay, skin} = MELON_RESONANCE[tone];
  // 保留低沉瓜腔，同时让小扬声器能再现瓜皮中频的余响。
  const rindGain = tone === 'ripe' ? .20 : .14;
  const rindDecay = decay * (tone === 'ripe' ? .86 : .60);
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * decay * 6), c.sampleRate);
  const data = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  let noise = 37;
  let surface = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / c.sampleRate;
    // 同一音色每次使用相同的瓜皮碰击声，示范和熟瓜可以直接靠耳朵比对。
    noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
    surface += .36 * ((noise / 2147483648 - 1) - surface);
    const impact = skin * surface * Math.exp(-t / .008);
    const bend = .0012 * (1 - Math.exp(-t / .012));
    const chamber = Math.sin(tau * body * (t + bend)) * Math.exp(-t / decay);
    const rind = Math.sin(tau * shell * t) * Math.exp(-t / rindDecay);
    data[i] = Math.min(1, t / .002) * (.27 * chamber + rindGain * rind + impact);
  }
  return buffer;
}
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
  let listeningScene = false;
  const melonSounds: Partial<Record<MelonTone, AudioBuffer>> = {};
  let lastMelonGain: GainNode | undefined;
  let noiseBuffer: AudioBuffer | undefined;
  let rainNoiseBuffer: AudioBuffer | undefined;
  let rainSource: AudioBufferSourceNode | undefined;
  let rainGain: GainNode | undefined;
  let weatherKind: WeatherKind = 'clear';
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
    wave: OscillatorType = 'sine',
    attack = .015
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
    gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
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
    if (muted || bgmMuted || listeningScene || unavailable) return;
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

  function ensureRainNoise(c: AudioContext): AudioBuffer {
    if (rainNoiseBuffer) return rainNoiseBuffer;
    const len = Math.floor(c.sampleRate * 2.0);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    // 轻柔一阶低通平滑的粉红风味雨声底噪，无爆点
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.96 * b0 + white * 0.04;
      b1 = 0.84 * b1 + white * 0.16;
      data[i] = (b0 + b1 * 0.45) * 0.55;
    }
    rainNoiseBuffer = buf;
    return buf;
  }

  function stopRainAmbient(): void {
    try {
      if (rainGain && ctx) {
        const now = ctx.currentTime;
        rainGain.gain.cancelScheduledValues(now);
        rainGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      if (rainSource) {
        const src = rainSource;
        rainSource = undefined;
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
          } catch {
            // 忽略已停止的节点
          }
        }, 160);
      }
      rainGain = undefined;
    } catch {
      rainSource = undefined;
      rainGain = undefined;
    }
  }

  function syncRainAmbient(allowCreateContext = false): void {
    const shouldPlay = weatherKind === 'rain' && !muted && !bgmMuted && !unavailable;
    if (!shouldPlay) {
      stopRainAmbient();
      return;
    }
    const c = allowCreateContext ? ensureContext() : ctx;
    if (!c || c.state !== 'running') return;
    if (rainSource) return;
    try {
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = ensureRainNoise(c);
      src.loop = true;

      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(280, now);

      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150, now);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.026, now + 0.6);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(c.destination);
      src.start(now);

      rainSource = src;
      rainGain = gain;
    } catch {
      // 部分受限 AudioContext 环境降级为静音，不影响主流程
    }
  }

  function startBgmLoopIfAllowed(): void {
    if (muted || bgmMuted || unavailable) return;
    const c = ensureContext();
    if (!c) return;
    if (!bgmTimer) {
      bgmTimer = setInterval(tickBgm, 880);
    }
    syncRainAmbient(false);
  }

  return {
    setListeningScene(open) {
      listeningScene = open;
    },
    playMelonKnock(tone) {
      if (muted) return;
      const c = ensureContext();
      if (!c) return;
      try {
        const source = c.createBufferSource();
        const gain = c.createGain();
        source.buffer = melonSounds[tone] ??= makeMelonKnock(c,tone);
        // 交替连敲时收短上一颗的尾音，保留这一声的起音。
        lastMelonGain?.gain.setTargetAtTime(.0001,c.currentTime,.006);
        lastMelonGain = gain;
        source.connect(gain);
        gain.connect(c.destination);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          if (lastMelonGain === gain) lastMelonGain = undefined;
        };
        source.start();
      } catch {
        unavailable = true;
      }
    },
    playFrogVoice(voice) {
      if (muted) return;
      const c = ensureContext();
      if (!c) return;
      const pitch = [196, 246.94, 293.66][voice - 1];
      try {
        // 每只蛙发一个短促的双音节，第三声收在同一和弦的高音。
        tone(c, pitch * 1.25, .085, .078, 0, pitch, 'triangle', .004);
        tone(c, pitch * 1.12, .132, .036, .030, pitch * .94, 'triangle', .009);
        tone(c, pitch * 2.5, .081, .018, .002, pitch * 1.9, 'sine', .004);
      } catch {
        unavailable = true;
      }
    },
    setMuted(next: boolean) {
      muted = next;
      if (muted && bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      }
      syncRainAmbient(false);
    },
    setBgmMuted(next: boolean) {
      bgmMuted = next;
      if (bgmMuted && bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      } else if (!bgmMuted && !muted && ctx) {
        startBgmLoopIfAllowed();
      }
      syncRainAmbient(false);
    },
    setWeatherAmbient(kind: WeatherKind) {
      weatherKind = kind;
      syncRainAmbient(false);
    },
    unlockBgm() {
      if (!muted && bgmMuted) ensureContext();
      startBgmLoopIfAllowed();
      syncRainAmbient(true);
    },
    dispose() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = undefined;
      }
      stopRainAmbient();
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
