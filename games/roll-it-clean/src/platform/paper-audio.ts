import type { GameAudio } from '../render/types';

type Cue = Parameters<GameAudio['play']>[0];
const seconds: Record<Cue, number> = {roll:.23, blocked:.095, landing:.105, tie:.22, chain:.19, milestone:.32};
const rate = 24000;
const tau = 2 * Math.PI;

/** Short, mono sounds with soft attacks and material-specific decay. */
export function paperCue(kind: Cue, variation: number): Float32Array {
 const samples = new Float32Array(Math.round(seconds[kind] * rate));
 let seed = 713 + variation * 67, slow = 0, fast = 0;
 const pitch = 1 + variation * .025;
 const tap = (t: number, hz: number, decay: number) => {
  if (t < 0) return 0;
  return Math.min(t / .003, 1) * Math.exp(-t / decay) *
   (Math.sin(tau * hz * t) + .24 * Math.sin(tau * hz * 2.41 * t));
 };
 for (let i = 0; i < samples.length; i++) {
  const t = i / rate;
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const noise = seed / 2147483648 - 1;
  slow += .13 * (noise - slow);
  fast += .48 * (noise - fast);
  const fibers = fast - slow;
  const fold = .72 + .28 * Math.sin(tau * (26 + variation * 2) * t);
  let sound = 0;
  switch (kind) {
   case 'roll':
    sound = fibers * .24 * fold * Math.min(t / .012, 1) * Math.exp(-t / .073) +
     .025 * tap(t - .025, 240 * pitch, .023);
    break;
   case 'landing':
    sound = .082 * tap(t, 165 * pitch, .024) + .13 * slow * Math.exp(-t / .019);
    break;
   case 'blocked':
    sound = .037 * tap(t, 116, .024) + .10 * slow * Math.exp(-t / .022);
    break;
   case 'tie': {
    const pull = t - .045;
    sound = .06 * slow * Math.exp(-t / .06) +
     (pull > 0 ? .24 * fibers * Math.exp(-pull / .029) : 0) + .041 * tap(t - .073, 309, .043);
    break;
   }
   case 'chain':
    sound = .052 * tap(t, 392 * pitch, .041) + .041 * tap(t - .054, 523 * pitch, .049);
    break;
   case 'milestone':
    sound = .041 * tap(t, 392 * pitch, .062) + .046 * tap(t - .058, 494 * pitch, .065) +
     .04 * tap(t - .118, 587 * pitch, .072);
    break;
  }
  samples[i] = sound * Math.min(t / .002, 1, (samples.length - i - 1) / (rate * .015));
 }
 return samples;
}

export class PaperAudioPlayer implements GameAudio {
 enabled = true;
 private context?: AudioContext;
 private buffers = new Map<string, AudioBuffer>();
 private takes = {roll:0, landing:0};

 constructor(private readonly createContext: () => AudioContext | undefined) {}

 unlock() {
  if (!this.enabled) return;
  try {
   const context = this.context ?? this.createContext();
   if (!context) return;
   if (!context.createBuffer || !context.createBufferSource) {
    context.close?.();
    return;
   }
   this.context = context;
   context.resume?.()?.catch(() => this.release(context));
  } catch {
   if (this.context) this.release(this.context);
  }
 }

 private release(context: AudioContext) {
  if (this.context !== context) return;
  this.context = undefined;
  this.buffers.clear();
 }

 play(kind: Cue, combo = 1) {
  const context = this.context;
  if (!this.enabled || !context) return;
  const variation = kind === 'roll' || kind === 'landing' ? this.takes[kind]++ % 4 :
   kind === 'chain' || kind === 'milestone' ? Math.min(Math.max(combo - 1, 0), 5) : 0;
  const key = kind + variation;
  let buffer = this.buffers.get(key);
  if (!buffer) {
   const samples = paperCue(kind, variation);
   buffer = context.createBuffer(1, samples.length, rate);
   buffer.getChannelData(0).set(samples);
   this.buffers.set(key, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
 }
}
