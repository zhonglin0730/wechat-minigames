import type { GameAudio } from '../render/types';

type Cue = Parameters<GameAudio['play']>[0];
const seconds: Record<Cue, number> = {
 roll:.145, blocked:.095, landing:.095, tie:.22, chain:.19, milestone:.32,
 peel:.145, flip:.19, chime:.39, tension:.16, rescue:.36, pet:.27, hint:.24, clear:.44,
};
const rate = 24000;
const tau = 2 * Math.PI;
// C5, D5, E5, G5, A5 and the octave. Cap long combos at the final step.
const pentatonic = [523.251, 587.330, 659.255, 783.991, 880, 1046.502];

/** Short, mono sounds with soft attacks and material-specific decay. */
export function paperCue(kind: Cue, variation: number): Float32Array {
 const samples = new Float32Array(Math.round(seconds[kind] * rate));
 let seed = 713 + variation * 67, slow = 0, fast = 0;
 let rollPhase = 0, landPhase = 0;
 const release = kind === 'roll' || kind === 'landing' ? .014 : .015;
 const note = pentatonic[variation] ?? pentatonic[0];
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
  let sound = 0;
  switch (kind) {
   case 'roll': {
    const hz = note * (.78 + .28 * (1 - Math.exp(-t / .016)));
    rollPhase += tau * hz / rate;
    const body = Math.sin(rollPhase) + .22 * Math.sin(2 * rollPhase) * Math.exp(-t / .024);
    const tail = t - .024, accent = tau * note * 1.5 * tail;
    const paperTap = tail < 0 ? 0 : Math.min(tail / .003, 1) * Math.exp(-tail / .022) *
     (Math.sin(accent) + .16 * Math.sin(2 * accent) * Math.exp(-tail / .028));
    sound = .135 * body * Math.min(t / .004, 1) * Math.exp(-t / .042) +
     (.045 * fibers + .016 * slow) * Math.min(t / .006, 1) * Math.exp(-t / .028) +
     .032 * paperTap;
    break;
   }
   case 'landing': {
    const base = 440 + variation * 24;
    const hz = base * (.86 + .22 * (1 - Math.exp(-t / .012)));
    landPhase += tau * hz / rate;
    sound = .095 * Math.sin(landPhase) * Math.min(t / .003, 1) * Math.exp(-t / .024) +
     .028 * slow * Math.exp(-t / .012);
    break;
   }
   case 'blocked':
    sound = .037 * tap(t, 116, .024) + .10 * slow * Math.exp(-t / .022);
    break;
   case 'tie': {
    const pull = t - .045;
    sound = .06 * slow * Math.exp(-t / .06) +
     (pull > 0 ? .24 * fibers * Math.exp(-pull / .029) : 0) + .057 * tap(t - .073, note, .043);
    break;
   }
   case 'chain':
    sound = .042 * tap(t, note * .5, .041) + .037 * tap(t - .054, note, .049);
    break;
   case 'milestone':
    sound = .036 * tap(t, note * .5, .062) + .040 * tap(t - .058, note * .75, .065) +
     .035 * tap(t - .118, note, .072);
    break;
   case 'peel': {
    // A quick fiber crackle means the cover has lifted. The soft, short tail
    // keeps its bright transient distinct from the blocked-paper thud.
    const lift = Math.max(0,t-.028);
    sound = fibers * .34 * Math.exp(-t / .021) +
     (lift>0?fibers*.2*Math.exp(-lift/.03):0) + .024 * tap(t, 325, .016);
    break;
   }
   case 'flip':
    sound = (.24 * fibers + .11 * slow) * Math.sin(Math.PI * t / seconds.flip) * Math.exp(-t / .083);
    break;
   case 'chime':
    sound = .065 * tap(t, 1318, .107) + .034 * tap(t - .05, 1760, .088) + .035 * fibers * Math.exp(-t / .026);
    break;
   case 'tension':
    sound = .035 * tap(t, 241, .022) + .024 * tap(t - .056, 270, .021);
    break;
   case 'rescue':
    sound = .061 * tap(t, pentatonic[0], .062) + .05 * tap(t - .038, pentatonic[2], .071) +
     .043 * tap(t - .077, pentatonic[3], .079);
    break;
   case 'pet': {
    const trill=.68+.32*Math.cos(tau*21*t);
    const purr=Math.sin(tau*(222*t+135*t*t))+.24*Math.sin(tau*(444*t+270*t*t));
    sound=.096*purr*trill*Math.min(t/.028,1)*Math.exp(-t/.105)+.024*tap(t-.086,392,.051);
    break;
   }
   case 'hint':
    sound=.070*tap(t,440,.046)+.062*tap(t-.064,659,.068);
    break;
   case 'clear':
    sound=.066*tap(t,392,.080)+.065*tap(t-.084,523,.084)+.061*tap(t-.174,659,.104);
    break;
  }
  samples[i] = sound * Math.min(t / .002, 1, (samples.length - i - 1) / (rate * release));
 }
 return samples;
}

export class PaperAudioPlayer implements GameAudio {
 enabled = true;
 private context?: AudioContext;
 private mixer?: GainNode;
 private level = 1;

 get volume(){return this.level;}
 set volume(value:number){
  if(value===this.level)return;
  this.level=value;
  if(this.mixer)this.mixer.gain.value=value;
  else this.buffers.clear();
 }
 private buffers = new Map<string, AudioBuffer>();
 private landingTake = 0;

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
  this.mixer = undefined;
  this.buffers.clear();
  try {context.close?.()?.catch?.(() => {});} catch {/* Partial native implementations can fail on close. */}
 }

 play(kind: Cue, combo = 1) {
  const context = this.context;
  if (!this.enabled || !context || this.level===0) return;
  const melodic = kind === 'roll' || kind === 'tie' || kind === 'chain' || kind === 'milestone';
  const variation = melodic ? Math.min(Math.max(Math.floor(combo || 1) - 1, 0), pentatonic.length - 1) :
   kind === 'landing' ? this.landingTake++ % 4 : 0;
  const key = `${kind}:${variation}`;
  try {
   if(!this.mixer&&context.createGain){
    this.mixer=context.createGain();
    this.mixer.gain.value=this.level;
    this.mixer.connect(context.destination);
   }
   let buffer = this.buffers.get(key);
   if (!buffer) {
    const samples = paperCue(kind, variation);
    buffer = context.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(this.mixer||this.level===1?samples:samples.map(sample=>sample*this.level));
    this.buffers.set(key, buffer);
   }
   const source = context.createBufferSource();
   source.buffer = buffer;
   source.connect(this.mixer??context.destination);
   source.start();
  } catch {
   this.release(context);
  }
 }
}
