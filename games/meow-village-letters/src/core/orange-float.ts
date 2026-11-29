export const ORANGE_POOL = {
  start: {x: 0.13, y: 0.81},
  woods: [{x: 0.33, y: 0.61}, {x: 0.62, y: 0.47}],
  cat: {x: 0.85, y: 0.19},
  whirlpool: {x: 0.68, y: 0.78},
  returnSpot: {x: 0.63, y: 0.31},
} as const;

type Phase = 'ready' | 'drifting' | 'whirlpool' | 'returning' | 'caught';
type Destination = 'first' | 'second' | 'cat' | 'whirlpool';
export interface OrangeFloatState {
  phase: Phase;
  phaseTime: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  woods: [boolean, boolean];
  destination: Destination;
  upstream: 'start' | 'first' | 'whirlpool';
  remainder: number;
}

export function createOrangeFloat(): OrangeFloatState {
  return {phase: 'ready', phaseTime: 0, ...ORANGE_POOL.start, vx: 0, vy: 0,
    woods: [true, false], destination: 'first', upstream: 'start', remainder: 0};
}

export function resetOrangeFloat(s: OrangeFloatState) {
  Object.assign(s, createOrangeFloat(), {woods: s.woods});
}

export function turnOrangeWood(s: OrangeFloatState, index: 0 | 1) {
  if (s.phase === 'returning' || s.phase === 'caught') return;
  s.woods[index] = !s.woods[index];
}

function setPhase(s: OrangeFloatState, phase: Phase) {
  s.phase = phase;
  s.phaseTime = 0;
}

function addImpulse(s: OrangeFloatState, dx: number, dy: number) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
  const scale = Math.min(3, 0.65 / (Math.hypot(dx, dy) || 1));
  s.vx += dx * scale;
  s.vy += dy * scale;
  const cap = Math.max(1, Math.hypot(s.vx, s.vy) / 0.85);
  s.vx /= cap;
  s.vy /= cap;
}

export function launchOrangeFloat(s: OrangeFloatState, dx = 0, dy = 0) {
  if (s.phase !== 'ready') return;
  setPhase(s, 'drifting');
  if (dx === 0 && dy === 0) {
    const x = ORANGE_POOL.woods[0].x - s.x, y = ORANGE_POOL.woods[0].y - s.y;
    const launchSpeed = 0.46 / Math.hypot(x,y);
    s.vx = x * launchSpeed;
    s.vy = y * launchSpeed;
  } else addImpulse(s, dx, dy);
}

export function nudgeOrange(s: OrangeFloatState, dx: number, dy: number) {
  if (s.phase === 'ready') launchOrangeFloat(s, dx, dy);
  else if (s.phase === 'drifting') addImpulse(s, dx, dy);
  else if (s.phase === 'whirlpool' && Number.isFinite(dx) && Number.isFinite(dy) && Math.hypot(dx,dy) >= 0.025) {
    s.destination = 'second';
    s.upstream = 'whirlpool';
    setPhase(s,'drifting');
    addImpulse(s,dx,dy);
  }
}

const destinations = {
  first: ORANGE_POOL.woods[0], second: ORANGE_POOL.woods[1],
  cat: ORANGE_POOL.cat, whirlpool: ORANGE_POOL.whirlpool,
};
const dt = 1 / 120;
const drag = 1 - Math.exp(-4 * dt);
const whirlCos = Math.cos(3 * dt), whirlSin = Math.sin(3 * dt);

function drift(s: OrangeFloatState) {
  const target = destinations[s.destination];
  const dx = target.x - s.x, dy = target.y - s.y;
  const distance = Math.hypot(dx, dy);
  const atWood = s.destination === 'first' || s.destination === 'second';
  const origin = s.upstream === 'start' ? ORANGE_POOL.start : destinations[s.upstream];
  // 木片引导经过它的整股水流，擦过木片也继续向下游走。
  const passedWood = atWood && dx * (target.x - origin.x) + dy * (target.y - origin.y) <= 0;
  if (distance < 0.035 || passedWood) {
    if (s.destination === 'first') {
      s.destination = s.woods[0] ? 'second' : 'whirlpool';
      s.upstream = 'first';
    }
    else if (s.destination === 'second') s.destination = s.woods[1] ? 'cat' : 'whirlpool';
    else {
      s.vx = s.vy = 0;
      setPhase(s, s.destination === 'cat' ? 'returning' : 'whirlpool');
    }
    return;
  }
  // 顺流方向有轻微横摆。拨动的初速随水阻退去，水流始终把果子带回河道。
  const sway = 0.025 * Math.sin(s.phaseTime * 3);
  s.vx += ((0.19 * dx - sway * dy) / distance - s.vx) * drag;
  s.vy += ((0.19 * dy + sway * dx) / distance - s.vy) * drag;
  s.x = Math.max(0.04, Math.min(0.96, s.x + s.vx * dt));
  s.y = Math.max(0.04, Math.min(0.96, s.y + s.vy * dt));
}

function tick(s: OrangeFloatState) {
  if (s.phase === 'caught') return;
  s.phaseTime += dt;
  if (s.phase === 'drifting') drift(s);
  else if (s.phase === 'whirlpool') {
    // 从碰到涡缘的位置沿椭圆转入，使捞出前后的果子位置连续。
    const dx = s.x - ORANGE_POOL.whirlpool.x, dy = (s.y - ORANGE_POOL.whirlpool.y) / 0.70;
    const radius = Math.hypot(dx,dy) || 0.001;
    const shrink = 1 + (0.024 / radius - 1) * 0.02;
    const x = ORANGE_POOL.whirlpool.x + (dx * whirlCos - dy * whirlSin) * shrink;
    const y = ORANGE_POOL.whirlpool.y + (dy * whirlCos + dx * whirlSin) * shrink * 0.70;
    s.vx = (x - s.x) / dt;
    s.vy = (y - s.y) / dt;
    s.x = x;
    s.y = y;
  } else if (s.phase === 'returning') {
    if (s.phaseTime <= 0.22) {
      // 橘子先滑到爪尖，再被小橘拨回。
      s.x += (ORANGE_POOL.cat.x - s.x) * 0.20;
      s.y += (ORANGE_POOL.cat.y - s.y) * 0.20;
      return;
    }
    // 短暂停在爪下，再沿小弧线拨回；抵达落点后把决定权交还给玩家。
    const t = Math.min(1, Math.max(0, (s.phaseTime - 0.22) / 1.05));
    const ease = t * (2 - t);
    s.x = ORANGE_POOL.cat.x + (ORANGE_POOL.returnSpot.x - ORANGE_POOL.cat.x) * ease;
    s.y = ORANGE_POOL.cat.y + (ORANGE_POOL.returnSpot.y - ORANGE_POOL.cat.y) * ease - Math.sin(Math.PI * t) * 0.045;
    if (t === 1) setPhase(s, 'caught');
  }
}

export function stepOrangeFloat(s: OrangeFloatState, dtSeconds: number) {
  if (s.phase === 'ready' || s.phase === 'caught' || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  // 小程序回到前台时舍去后台间隔，不用一帧补演整场。
  s.remainder += Math.min(0.25, dtSeconds);
  const ticks = Math.floor((s.remainder + 1e-10) / dt);
  s.remainder = Math.max(0, s.remainder - ticks * dt);
  for (let i = 0; i < ticks; i++) tick(s);
}
