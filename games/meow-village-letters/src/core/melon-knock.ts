export type MelonTone = 'green' | 'ripe' | 'soft';
type MelonIndex = 0 | 1 | 2;
export interface MelonKnockState {
  phase: 'ready' | 'listening' | 'won';
  basket: number;
  time: number;
  lastIndex: MelonIndex | null;
  heard: [MelonTone | null, MelonTone | null, MelonTone | null];
  lastTone: MelonTone | null;
  lastSource: 'guide' | MelonIndex | null;
  knockAge: number;
  hint: 'wrong' | null;
  wonIndex: MelonIndex | null;
}

// 每三篮熟瓜走遍三个位置；一圈六篮也交换每对生瓜和软瓜。
const baskets = [
  ['ripe', 'green', 'soft'], ['soft', 'ripe', 'green'], ['green', 'soft', 'ripe'],
  ['ripe', 'soft', 'green'], ['green', 'ripe', 'soft'], ['soft', 'green', 'ripe'],
] as const;
// 画布只能取得已经敲过的回声。暗盘随场景释放，不进入存档或界面快照。
const layouts = new WeakMap<MelonKnockState, number>();

function freshBasket(basket: number): MelonKnockState {
  return {phase: 'ready', basket, time: 0, lastIndex: null, heard: [null, null, null],
    lastTone: null, lastSource: null, knockAge: 0, hint: null, wonIndex: null};
}

export function createMelonKnock(seed: number): MelonKnockState {
  const s = freshBasket(1);
  const index = Math.trunc(seed) % baskets.length;
  layouts.set(s, (index + baskets.length) % baskets.length);
  return s;
}

function sound(s: MelonKnockState, tone: MelonTone, source: 'guide' | MelonIndex): MelonTone {
  s.lastTone = tone;
  s.lastSource = source;
  s.knockAge = 0;
  return tone;
}

export function hearMelonGuide(s: MelonKnockState): MelonTone | null {
  if (s.phase === 'won') return null;
  s.phase = 'listening';
  return sound(s, 'ripe', 'guide');
}

export function knockMelon(s: MelonKnockState, index: number): MelonTone | null {
  if (s.phase !== 'listening' || (index !== 0 && index !== 1 && index !== 2)) return null;
  const tone = baskets[layouts.get(s)!][index];
  s.heard[index] = tone;
  s.lastIndex = index;
  s.hint = null;
  return sound(s, tone, index);
}

export function pickMelon(s: MelonKnockState): 'won' | 'wrong' | null {
  if (s.phase !== 'listening' || s.lastIndex === null) return null;
  if (s.heard[s.lastIndex] !== 'ripe') {
    s.hint = 'wrong';
    return 'wrong';
  }
  s.phase = 'won';
  s.wonIndex = s.lastIndex;
  return 'won';
}

export function advanceMelonKnock(s: MelonKnockState, dt: number) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  s.time += dt;
  if (s.lastTone !== null) s.knockAge += dt;
}

export function nextMelonBasket(s: MelonKnockState): boolean {
  if (s.phase !== 'won') return false;
  layouts.set(s, (layouts.get(s)! + 1) % baskets.length);
  Object.assign(s, freshBasket(s.basket + 1));
  return true;
}
