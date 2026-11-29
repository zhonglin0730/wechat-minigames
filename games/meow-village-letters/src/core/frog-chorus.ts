export type FrogBeatResult = 'early' | 'perfect' | 'late';
type FrogPhase = 'ready' | 'playing' | 'feedback' | 'done';

const beats = [0.80, 0.72, 0.86];
const leadIn = 0.35;
export const CHORUS_HIT_WINDOW = 0.18;
const perfectWindow = 0.07;
export const CHORUS_FEEDBACK_DURATION = 0.72;
const retryRest = 0.52;
const epsilon = 1e-9;

export interface FrogChorusState {
  phase: FrogPhase;
  phrase: number;
  time: number;
  beat: number;
  targetTime: number;
  feedbackTime: number;
  ripple: number;
  lastCall: 0 | 1 | 2;
  cueSerial: number;
  attempt: number;
  result: FrogBeatResult | null;
  lastTapTime: number | null;
  phraseResults: FrogBeatResult[];
}

export function createFrogChorus(): FrogChorusState {
  return {phase: 'ready', phrase: 0, time: 0, beat: beats[0], targetTime: leadIn + 2 * beats[0],
    feedbackTime: 0, ripple: 0, lastCall: 0, cueSerial: 0, attempt: 1, result: null, lastTapTime: null, phraseResults: []};
}

export function startFrogChorus(s: FrogChorusState) {
  if (s.phase === 'ready') s.phase = 'playing';
}

function callsAt(time: number, beat: number): 0 | 1 | 2 {
  if (time + epsilon < leadIn) return 0;
  return time + epsilon < leadIn + beat ? 1 : 2;
}

export function advanceFrogChorus(s: FrogChorusState, dt: number) {
  if (!Number.isFinite(dt) || dt <= 0 || s.phase === 'ready' || s.phase === 'done') return;
  if (s.phase === 'feedback') {
    const remaining = CHORUS_FEEDBACK_DURATION - s.feedbackTime;
    if (dt + epsilon < remaining) {
      s.feedbackTime += dt;
      return;
    }
    s.feedbackTime = CHORUS_FEEDBACK_DURATION;
    if (s.phrase === beats.length - 1) {
      s.phase = 'done';
      return;
    }
    dt = Math.max(0, dt - remaining);
    s.phase = 'playing';
    s.phrase++;
    s.beat = beats[s.phrase];
    s.targetTime = leadIn + 2 * s.beat;
    s.time = s.feedbackTime = s.ripple = 0;
    s.lastCall = 0;
    s.attempt = 1;
    s.result = null;
    s.lastTapTime = null;
  }

  const duration = s.targetTime + CHORUS_HIT_WINDOW + retryRest;
  const elapsed = s.time + dt;
  const repeats = Math.floor((elapsed + epsilon) / duration);
  s.time = Math.max(0, elapsed - repeats * duration);
  // 长帧也只登记实际跨过的叫声，同一声不会在多个渲染帧里重复触发。
  const calls = callsAt(s.time, s.beat);
  s.cueSerial += 2 * repeats + calls - s.lastCall;
  s.lastCall = calls;
  s.attempt += repeats;
  if (repeats) s.lastTapTime = null;
  s.ripple = Math.max(0, Math.min(1, (s.time - (s.targetTime - s.beat)) / s.beat));
}

export function tapFrogBeat(s: FrogChorusState): FrogBeatResult | null {
  if (s.phase !== 'playing') return null;
  s.lastTapTime = s.time;
  const delta = s.time - s.targetTime;
  if (Math.abs(delta) > CHORUS_HIT_WINDOW + epsilon) return null;
  const result = Math.abs(delta) <= perfectWindow + epsilon ? 'perfect' : delta < 0 ? 'early' : 'late';
  s.result = result;
  s.phraseResults.push(result);
  s.phase = 'feedback';
  s.feedbackTime = 0;
  return result;
}

export function showEarlyFrogHint(s: FrogChorusState): boolean {
  return s.phase === 'playing' && s.lastTapTime !== null
    && s.lastTapTime < s.targetTime - CHORUS_HIT_WINDOW - epsilon
    && s.time - s.lastTapTime < .85 && s.time <= s.targetTime + CHORUS_HIT_WINDOW;
}
