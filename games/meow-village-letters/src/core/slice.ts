// 《喵村来信》单屏玩具切片（Toy Slice）纯逻辑层
// 严格与 DOM / Canvas / 微信平台解耦

export type TownId = 'riverbend' | 'mistsong';
export type TimeMood = 'dawn' | 'day' | 'night';
export type CatId = 'xiaoju' | 'momo';
export type CatPoseIndex = 0 | 1 | 2 | 3;
export type SoundCue = 'paperTap' | 'ripple' | 'woodKnock' | 'lanternChime' | 'stampChord';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface SpotSpec {
  id: string;
  townId: TownId;
  label: string;
  trackLabel: string;
  dotColor: string;
  anchor: Point;
  pillOffset: Point;
  camTarget: { x: number; y: number; zoom: number };
  note: string;
  sound: SoundCue;
}

export interface LanternSpec {
  id: string;
  pos: Point;
  radius: number;
  kind: 'lantern' | 'casement' | 'hearth';
}

export interface TownSpec {
  id: TownId;
  name: string;
  subtitles: Record<TimeMood, string>;
  trackStops: [string, string, string];
  catAnchor: Point;
  steamAnchor: Point;
  waterRect: Rect;
  spots: SpotSpec[];
  lanterns: LanternSpec[];
}

export interface CatSpec {
  id: CatId;
  name: string;
  furHex: string;
  accentHex: string;
  petReactions: [string, string, string];
}

export interface LetterEntry {
  title: string;
  body: string;
  options: [
    { id: string; label: string; ack: string },
    { id: string; label: string; ack: string }
  ];
}

export interface RippleItem {
  id: number;
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface PuffItem {
  id: number;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  kind: 'steam' | 'heart' | 'footprint';
}

export interface SliceState {
  townId: TownId;
  mood: TimeMood;
  catId: CatId;
  catPoseIndex: CatPoseIndex;
  focusedSpotId: string | null;
  letterOpen: boolean;
  muted: boolean;
  reducedMotion: boolean;
  pentatonicStep: number;
  lanterns: Record<string, boolean>;
  replies: Record<string, string>;
  toastText: string | null;
  toastAge: number;
  catBounce: number;
  townFade: number;
  propBounce: Record<string, number>;
  ripples: RippleItem[];
  puffs: PuffItem[];
  nextEffectId: number;
  stampAnim: number;
}

export interface ValidViewport {
  width: number;
  height: number;
}

export interface HudLayout {
  viewport: ValidViewport;
  headerPos: Point;
  catBtn: Rect;
  muteBtn: Rect;
  motionBtn: Rect;
  trackBar: Rect;
  townBtn: Rect;
  moodBtn: Rect;
  letterBtn: Rect;
  drawerRect: Rect;
  drawerCloseBtn: Rect;
  replyOptionRects: [Rect, Rect];
}

export const MOOD_ORDER: TimeMood[] = ['day', 'night', 'dawn'];

export const MOOD_LABELS: Record<TimeMood, string> = {
  dawn: '◌ 清晨',
  day: '☀ 白昼',
  night: '◐ 暮夜',
};

export const CATS: Record<CatId, CatSpec> = {
  xiaoju: {
    id: 'xiaoju',
    name: '小橘',
    furHex: '#dc7338',
    accentHex: '#fff3df',
    petReactions: [
      '小橘眯起眼睛，朝你的指尖招了招前爪',
      '小橘翻过圆肚皮，露出粉扑扑的小肉垫',
      '小橘抻了个长长的懒腰，尾巴翘得圆圆的',
    ],
  },
  momo: {
    id: 'momo',
    name: '墨墨',
    furHex: '#2f3237',
    accentHex: '#e7ae45',
    petReactions: [
      '墨墨轻轻甩了甩细尾巴，回头看了你一眼',
      '墨墨弓起背好奇凑近，琥珀眼睛亮亮的',
      '墨墨端端正正坐好，尖耳朵轻轻动了一下',
    ],
  },
};

export const TOWNS: Record<TownId, TownSpec> = {
  riverbend: {
    id: 'riverbend',
    name: '河湾镇',
    subtitles: {
      dawn: '薄雾初散 · 12°C · 下一站 旧木渡口',
      day: '雨后微凉 · 16°C · 下一站 旧木渡口',
      night: '渡船夜泊 · 13°C · 下一站 灯下缆桩',
    },
    trackStops: ['白漆缆桩', '热汤鱼筐', '水獭渡船'],
    catAnchor: { x: 0.44, y: 0.625 },
    steamAnchor: { x: 0.725, y: 0.473 },
    waterRect: { x: 0.25, y: 0.14, w: 0.46, h: 0.30 },
    lanterns: [
      { id: 'river-pavilion-left', pos: { x: 0.605, y: 0.445 }, radius: 74, kind: 'lantern' },
      { id: 'river-pavilion-right', pos: { x: 0.818, y: 0.482 }, radius: 76, kind: 'lantern' },
      { id: 'river-cottage-win', pos: { x: 0.672, y: 0.448 }, radius: 68, kind: 'casement' },
    ],
    spots: [
      {
        id: 'bollard',
        townId: 'riverbend',
        label: '· 白漆缆桩',
        trackLabel: '白漆缆桩',
        dotColor: '#7b9990',
        anchor: { x: 0.16, y: 0.59 },
        pillOffset: { x: 0.04, y: -0.09 },
        camTarget: { x: 0.24, y: 0.56, zoom: 1.24 },
        note: '缆桩上有道白漆。上午还露着半指，吃完饭，水刚刚碰到它。',
        sound: 'woodKnock',
      },
      {
        id: 'basket',
        townId: 'riverbend',
        label: '· 热汤鱼筐',
        trackLabel: '热汤鱼筐',
        dotColor: '#d46238',
        anchor: { x: 0.73, y: 0.485 },
        pillOffset: { x: -0.15, y: -0.05 },
        camTarget: { x: 0.64, y: 0.48, zoom: 1.26 },
        note: '汤碗搁在翻过来的鱼筐上，葱花浮在汤面。水獭给晚到的客人留了一碗。',
        sound: 'paperTap',
      },
      {
        id: 'boat',
        townId: 'riverbend',
        label: '· 水獭渡船',
        trackLabel: '水獭渡船',
        dotColor: '#2d6654',
        anchor: { x: 0.74, y: 0.725 },
        pillOffset: { x: -0.14, y: -0.08 },
        camTarget: { x: 0.67, y: 0.67, zoom: 1.26 },
        note: '船主放下缆绳：上来坐坐？等把这几件行李摆妥，就有地方搁脚了。',
        sound: 'woodKnock',
      },
    ],
  },
  mistsong: {
    id: 'mistsong',
    name: '雾松镇',
    subtitles: {
      dawn: '松林晨雾 · 9°C · 下一站 半山灯铺',
      day: '松针晒暖 · 15°C · 下一站 刺猬陶窑',
      night: '山径试灯 · 10°C · 下一站 狐狸灯铺',
    },
    trackStops: ['观景石阶', '刺猬陶窑', '狐狸灯铺'],
    catAnchor: { x: 0.57, y: 0.745 },
    steamAnchor: { x: 0.23, y: 0.42 },
    waterRect: { x: 0.0, y: 0.0, w: 0.0, h: 0.0 },
    lanterns: [
      { id: 'mist-eave-chain', pos: { x: 0.59, y: 0.315 }, radius: 84, kind: 'lantern' },
      { id: 'mist-eave-right', pos: { x: 0.875, y: 0.35 }, radius: 74, kind: 'lantern' },
      { id: 'mist-kiln-hearth', pos: { x: 0.268, y: 0.525 }, radius: 82, kind: 'hearth' },
      { id: 'mist-shop-win', pos: { x: 0.765, y: 0.24 }, radius: 84, kind: 'casement' },
    ],
    spots: [
      {
        id: 'pineStep',
        townId: 'mistsong',
        label: '· 观景石阶',
        trackLabel: '观景石阶',
        dotColor: '#4c7a5c',
        anchor: { x: 0.33, y: 0.83 },
        pillOffset: { x: -0.07, y: -0.08 },
        camTarget: { x: 0.38, y: 0.74, zoom: 1.24 },
        note: '石阶叠了三层，站在这儿能看见山下整片毛茸茸的松林。',
        sound: 'paperTap',
      },
      {
        id: 'kiln',
        townId: 'mistsong',
        label: '· 刺猬陶窑',
        trackLabel: '刺猬陶窑',
        dotColor: '#c95c37',
        anchor: { x: 0.25, y: 0.51 },
        pillOffset: { x: 0.04, y: -0.13 },
        camTarget: { x: 0.34, y: 0.50, zoom: 1.26 },
        note: '窑口温着一炉新泥杯，松柴味顺着一团团软烟往山上飘。',
        sound: 'woodKnock',
      },
      {
        id: 'lanternShop',
        townId: 'mistsong',
        label: '· 狐狸灯铺',
        trackLabel: '狐狸灯铺',
        dotColor: '#df9936',
        anchor: { x: 0.80, y: 0.39 },
        pillOffset: { x: -0.06, y: -0.19 },
        camTarget: { x: 0.69, y: 0.38, zoom: 1.26 },
        note: '狐狸灯匠把新做的暖橘灯笼挂上檐角，风一吹，暖光在石阶上晃。',
        sound: 'lanternChime',
      },
    ],
  },
};

export const LETTERS: Record<string, LetterEntry> = {
  'riverbend:xiaoju': {
    title: '小橘的信 · 河湾渡口',
    body: '「饭团掰开，一半给船主，一半归我。他把汤碗往我这边推了推。我明明吃过这个味道，就是想不起来在哪儿。」',
    options: [
      { id: 'riceball', label: '下回也给他捏一个', ack: '小橘把油纸折好，准备下回再捏两个一样大的' },
      { id: 'soup', label: '问问汤是怎么煮的', ack: '水獭笑着指了指锅底那段葱白' },
    ],
  },
  'riverbend:momo': {
    title: '墨墨的信 · 河湾渡口',
    body: '「看船主收绳的时候，我把爪放在木板上比过了。那一串脚印比我的小。你放大看，最边上还有半个，走到栏杆底下去了。」',
    options: [
      { id: 'railing', label: '看看栏杆底下', ack: '墨墨记下了，下回趁退水凑近看看' },
      { id: 'boatman', label: '问问收绳的人', ack: '船主抬头想了想，说早上刚晒过几条蓝布' },
    ],
  },
  'mistsong:xiaoju': {
    title: '小橘的信 · 雾松石阶',
    body: '「陶窑门口暖烘烘的，刺猬师傅借我一个刚晾凉的小茶托暖爪。山腰亮灯的时候，风里全是烤松木的香味。」',
    options: [
      { id: 'teacup', label: '请刺猬留只暖手杯', ack: '刺猬往窑架上多放了一枚小橘印的坯子' },
      { id: 'lantern', label: '去灯铺看看新灯笼', ack: '狐狸灯匠替小橘点亮了檐下最低的那盏' },
    ],
  },
  'mistsong:momo': {
    title: '墨墨的信 · 雾松石阶',
    body: '「狐狸灯铺挂出了三盏不同纹样的纸灯，只有最角落那一盏的影子落在了石阶缝上。我沿着影子往上数了七级台阶。」',
    options: [
      { id: 'shadow', label: '记下灯影落的地方', ack: '墨墨在手账边角画了一个小小的阶梯记号' },
      { id: 'fox', label: '问问灯纸上的旧花纹', ack: '狐狸拿出一本折旧的纸样，说早年在河湾见过' },
    ],
  },
};

function defaultPoseForMood(catId: CatId, mood: TimeMood): CatPoseIndex {
  if (mood === 'night') return 3;
  return 2;
}

export function createInitialSliceState(): SliceState {
  const lanterns: Record<string, boolean> = {};
  for (const town of Object.values(TOWNS)) {
    for (const l of town.lanterns) {
      lanterns[l.id] = l.kind === 'hearth' || l.kind === 'lantern';
    }
  }
  return {
    townId: 'riverbend',
    mood: 'day',
    catId: 'xiaoju',
    catPoseIndex: 2,
    focusedSpotId: null,
    letterOpen: false,
    muted: false,
    reducedMotion: false,
    pentatonicStep: 0,
    lanterns,
    replies: {},
    toastText: null,
    toastAge: 0,
    catBounce: 0,
    townFade: 1,
    propBounce: {},
    ripples: [],
    puffs: [],
    nextEffectId: 1,
    stampAnim: 0,
  };
}

export function getReplyKey(state: Pick<SliceState, 'townId' | 'catId'>): string {
  return `${state.townId}:${state.catId}`;
}

export function getActiveTown(state: Pick<SliceState, 'townId'>): TownSpec {
  return TOWNS[state.townId];
}

export function getFocusedSpot(state: Pick<SliceState, 'townId' | 'focusedSpotId'>): SpotSpec | null {
  if (!state.focusedSpotId) return null;
  return TOWNS[state.townId].spots.find((s) => s.id === state.focusedSpotId) ?? null;
}

export function getCameraTarget(state: Pick<SliceState, 'townId' | 'focusedSpotId'>): {
  x: number;
  y: number;
  zoom: number;
} {
  const spot = getFocusedSpot(state);
  return spot ? spot.camTarget : { x: 0.5, y: 0.5, zoom: 1 };
}

function advanceTone(state: SliceState): number {
  const current = state.pentatonicStep;
  state.pentatonicStep = (current + 1) % 6;
  return current;
}

function pushToast(state: SliceState, text: string): void {
  state.toastText = text;
  state.toastAge = 0;
}

export function toggleTown(state: SliceState): { cue: SoundCue; toneStep: number } {
  state.townId = state.townId === 'riverbend' ? 'mistsong' : 'riverbend';
  state.focusedSpotId = null;
  state.letterOpen = false;
  state.ripples = [];
  state.puffs = [];
  state.townFade = state.reducedMotion ? 1 : 0;
  const town = TOWNS[state.townId];
  if (state.mood === 'night' || state.mood === 'dawn') {
    for (const l of town.lanterns) state.lanterns[l.id] = true;
  }
  pushToast(state, `已来到${town.name}`);
  return { cue: 'paperTap', toneStep: advanceTone(state) };
}

export function cycleMood(state: SliceState, targetMood?: TimeMood): { cue: SoundCue; toneStep: number } {
  const next =
    targetMood ?? MOOD_ORDER[(MOOD_ORDER.indexOf(state.mood) + 1) % MOOD_ORDER.length];
  state.mood = next;
  state.catPoseIndex = defaultPoseForMood(state.catId, next);

  const town = TOWNS[state.townId];
  if (next === 'night' || next === 'dawn') {
    for (const l of town.lanterns) state.lanterns[l.id] = true;
  } else {
    for (const l of town.lanterns) {
      state.lanterns[l.id] = l.kind === 'hearth' || l.kind === 'lantern';
    }
  }
  pushToast(
    state,
    next === 'night'
      ? '夜色落下来了，纸灯笼点亮'
      : next === 'dawn'
        ? '清晨微亮，岸边起了一层薄雾'
        : '雨后放晴，阳光照在纸边上'
  );
  return { cue: 'lanternChime', toneStep: advanceTone(state) };
}

export function toggleCat(state: SliceState): { cue: SoundCue; toneStep: number } {
  state.catId = state.catId === 'xiaoju' ? 'momo' : 'xiaoju';
  state.catPoseIndex = defaultPoseForMood(state.catId, state.mood);
  state.catBounce = 1;
  pushToast(state, `今天陪${CATS[state.catId].name}一起走走`);
  return { cue: 'paperTap', toneStep: advanceTone(state) };
}

export function toggleMute(state: SliceState): { cue: SoundCue | null } {
  state.muted = !state.muted;
  pushToast(state, state.muted ? '已静音，声音只留给文字提示' : '已开启材质轻音效');
  return { cue: state.muted ? null : 'paperTap' };
}

export function toggleReducedMotion(state: SliceState): { cue: SoundCue; toneStep: number } {
  state.reducedMotion = !state.reducedMotion;
  pushToast(state, state.reducedMotion ? '已开启减少动态（静帧过渡）' : '已恢复弹簧动态');
  return { cue: 'paperTap', toneStep: advanceTone(state) };
}

export function focusSpot(state: SliceState, spotId: string | null): { cue: SoundCue; toneStep: number } {
  if (!spotId || state.focusedSpotId === spotId) {
    state.focusedSpotId = null;
    return { cue: 'paperTap', toneStep: advanceTone(state) };
  }
  const spot = TOWNS[state.townId].spots.find((s) => s.id === spotId);
  if (!spot) {
    state.focusedSpotId = null;
    return { cue: 'paperTap', toneStep: advanceTone(state) };
  }
  state.focusedSpotId = spot.id;
  state.propBounce[spot.id] = 1;
  return { cue: spot.sound, toneStep: advanceTone(state) };
}

export function triggerWaterRipple(state: SliceState, normX: number, normY: number): { cue: SoundCue; toneStep: number } {
  const clampedX = Math.max(0.05, Math.min(0.95, normX));
  const clampedY = Math.max(0.1, Math.min(0.9, normY));
  state.ripples.push({
    id: state.nextEffectId++,
    x: clampedX,
    y: clampedY,
    age: 0,
    maxAge: 1.45,
  });
  if (state.ripples.length > 8) state.ripples.shift();
  return { cue: 'ripple', toneStep: advanceTone(state) };
}

export function triggerPetCat(state: SliceState, normX: number, normY: number): { cue: SoundCue; toneStep: number } {
  const activePoses: readonly [CatPoseIndex, CatPoseIndex, CatPoseIndex] =
    state.catId === 'xiaoju' ? [1, 2, 1] : [0, 1, 2];
  const curIdx = activePoses.indexOf(state.catPoseIndex);
  const nextPos = (curIdx + 1) % activePoses.length;
  state.catPoseIndex = activePoses[nextPos];
  state.catBounce = 1;
  state.puffs.push({
    id: state.nextEffectId++,
    x: normX,
    y: normY,
    age: 0,
    maxAge: 1.15,
    kind: 'heart',
  });
  if (state.puffs.length > 10) state.puffs.shift();
  pushToast(state, CATS[state.catId].petReactions[nextPos]);
  return { cue: 'ripple', toneStep: advanceTone(state) };
}

export function toggleLantern(state: SliceState, lanternId: string): { cue: SoundCue; toneStep: number } {
  const next = !state.lanterns[lanternId];
  state.lanterns[lanternId] = next;
  state.propBounce[lanternId] = 1;
  pushToast(state, next ? '轻轻点亮了这盏暖灯' : '轻轻吹熄了这盏灯');
  return { cue: 'lanternChime', toneStep: advanceTone(state) };
}

export function triggerPropToy(
  state: SliceState,
  propId: string,
  normX: number,
  normY: number,
  puffKind: 'steam' | 'footprint' = 'steam',
  sound: SoundCue = 'woodKnock',
  hint?: string
): { cue: SoundCue; toneStep: number } {
  state.propBounce[propId] = 1;
  state.puffs.push({
    id: state.nextEffectId++,
    x: normX,
    y: normY,
    age: 0,
    maxAge: 1.25,
    kind: puffKind,
  });
  if (state.puffs.length > 10) state.puffs.shift();
  if (hint) pushToast(state, hint);
  return { cue: sound, toneStep: advanceTone(state) };
}

export function toggleLetterDrawer(state: SliceState, force?: boolean): { cue: SoundCue; toneStep: number } {
  state.letterOpen = force ?? !state.letterOpen;
  return { cue: 'paperTap', toneStep: advanceTone(state) };
}

export function chooseLetterReply(
  state: SliceState,
  optionId: string
): { cue: SoundCue; toneStep: number; ack: string } | null {
  const key = getReplyKey(state);
  const entry = LETTERS[key];
  if (!entry) return null;
  const opt = entry.options.find((o) => o.id === optionId);
  if (!opt) return null;
  state.replies[key] = opt.id;
  state.stampAnim = 1;
  pushToast(state, opt.ack);
  return { cue: 'stampChord', toneStep: advanceTone(state), ack: opt.ack };
}

export function stepSliceEffects(state: SliceState, dtSeconds: number): boolean {
  const dt = Math.max(0, Math.min(0.1, dtSeconds));
  let active = false;

  if (state.townFade < 1) {
    state.townFade = state.reducedMotion ? 1 : Math.min(1, state.townFade + dt * 3.0);
    active = true;
  }
  if (state.catBounce > 0) {
    state.catBounce = Math.max(0, state.catBounce - dt * 3.2);
    active = true;
  }
  if (state.stampAnim > 0) {
    state.stampAnim = Math.max(0, state.stampAnim - dt * 2.2);
    active = true;
  }
  for (const key of Object.keys(state.propBounce)) {
    const val = state.propBounce[key];
    if (val > 0) {
      state.propBounce[key] = Math.max(0, val - dt * 3.0);
      active = true;
    }
  }
  if (state.ripples.length > 0) {
    for (const r of state.ripples) r.age += dt;
    state.ripples = state.ripples.filter((r) => r.age < r.maxAge);
    if (state.ripples.length > 0) active = true;
  }
  if (state.puffs.length > 0) {
    for (const p of state.puffs) p.age += dt;
    state.puffs = state.puffs.filter((p) => p.age < p.maxAge);
    if (state.puffs.length > 0) active = true;
  }
  if (state.toastText) {
    state.toastAge += dt;
    if (state.toastAge >= 3.0) {
      state.toastText = null;
      state.toastAge = 0;
    } else {
      active = true;
    }
  }
  return active;
}

export function sanitizeViewport(
  width: number,
  height: number,
  lastValid?: ValidViewport
): ValidViewport {
  if (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= 160 &&
    height >= 240
  ) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  return lastValid ?? { width: 390, height: 844 };
}

export function computeHudLayout(
  rawWidth: number,
  rawHeight: number,
  safeTop = 0,
  safeBottom = 0,
  lastValid?: ValidViewport
): HudLayout {
  const viewport = sanitizeViewport(rawWidth, rawHeight, lastValid);
  const w = viewport.width;
  const h = viewport.height;
  const top = (Number.isFinite(safeTop) ? Math.max(0, safeTop) : 0) + 12;
  const bottom = (Number.isFinite(safeBottom) ? Math.max(0, safeBottom) : 0) + 14;
  const padX = w < 350 ? 12 : 16;

  // 右上角三枚纸章（触控高度 >= 44px）
  const motionW = w < 350 ? 52 : 58;
  const roundSize = 44;
  const gapTop = 6;
  const motionBtn: Rect = { x: w - padX - motionW, y: top, w: motionW, h: 44 };
  const muteBtn: Rect = { x: motionBtn.x - gapTop - roundSize, y: top, w: roundSize, h: 44 };
  const catBtn: Rect = { x: muteBtn.x - gapTop - roundSize, y: top, w: roundSize, h: 44 };

  const headerPos: Point = { x: padX, y: top + 4 };

  // 底部两枚切换胶囊 + 右侧朱橘主行动键
  const narrow = w < 355;
  const gapBot = narrow ? 6 : 8;
  const townW = narrow ? 90 : 98;
  const moodW = narrow ? 84 : 92;
  const letterW = narrow ? 104 : 122;
  const rowY = h - bottom - 46;

  const townBtn: Rect = { x: padX, y: rowY, w: townW, h: 46 };
  const moodBtn: Rect = { x: townBtn.x + townW + gapBot, y: rowY, w: moodW, h: 46 };
  const letterBtn: Rect = { x: w - padX - letterW, y: rowY, w: letterW, h: 46 };

  // 底部水平地标轨
  const trackW = Math.min(w - padX * 2, 316);
  const trackBar: Rect = {
    x: Math.round((w - trackW) / 2),
    y: rowY - 30,
    w: trackW,
    h: 22,
  };

  // 短笺抽屉卡片
  const drawerW = Math.min(w - padX * 2, 376);
  const drawerH = Math.min(344, Math.max(268, Math.round(h * 0.5)));
  const drawerX = Math.round((w - drawerW) / 2);
  const drawerY = h - bottom - drawerH;
  const drawerRect: Rect = { x: drawerX, y: drawerY, w: drawerW, h: drawerH };
  const drawerCloseBtn: Rect = { x: drawerX + drawerW - 50, y: drawerY + 8, w: 44, h: 44 };

  const optW = drawerW - 32;
  const optH = 46;
  const opt2Y = drawerY + drawerH - 16 - optH;
  const opt1Y = opt2Y - 10 - optH;
  const replyOptionRects: [Rect, Rect] = [
    { x: drawerX + 16, y: opt1Y, w: optW, h: optH },
    { x: drawerX + 16, y: opt2Y, w: optW, h: optH },
  ];

  return {
    viewport,
    headerPos,
    catBtn,
    muteBtn,
    motionBtn,
    trackBar,
    townBtn,
    moodBtn,
    letterBtn,
    drawerRect,
    drawerCloseBtn,
    replyOptionRects,
  };
}

export function hitRect(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export interface FullTownScenicSpec {
  id: 'riverbend' | 'mistsong' | 'wheatfield' | 'bambooshade' | 'breezeport' | 'starhill';
  name: string;
  subtitles: Record<TimeMood, string>;
  catAnchor: Point;
  lanterns: LanternSpec[];
  spots: Array<{
    id: string;
    trackLabel: string;
    dotColor: string;
    anchor: Point;
    pillOffset: Point;
    note: string;
    sound: SoundCue;
  }>;
}

export const ALL_TOWN_SCENIC_SPECS: Record<FullTownScenicSpec['id'], FullTownScenicSpec> = {
  riverbend: {
    id: 'riverbend',
    name: TOWNS.riverbend.name,
    subtitles: TOWNS.riverbend.subtitles,
    catAnchor: TOWNS.riverbend.catAnchor,
    lanterns: TOWNS.riverbend.lanterns,
    spots: TOWNS.riverbend.spots,
  },
  mistsong: {
    id: 'mistsong',
    name: TOWNS.mistsong.name,
    subtitles: TOWNS.mistsong.subtitles,
    catAnchor: TOWNS.mistsong.catAnchor,
    lanterns: TOWNS.mistsong.lanterns,
    spots: TOWNS.mistsong.spots,
  },
  wheatfield: {
    id: 'wheatfield',
    name: '麦穗镇',
    subtitles: {
      dawn: '麦浪晨曦 · 14°C · 第一炉面包刚揉好',
      day: '暖阳晒麦 · 19°C · 面包窑飘出白饼香',
      night: '磨坊守夜 · 13°C · 风车檐下留一盏炉火',
    },
    catAnchor: { x: 0.45, y: 0.56 },
    lanterns: [
      { id: 'wf-oven', pos: { x: 0.70, y: 0.36 }, radius: 94, kind: 'hearth' },
      { id: 'wf-windmill', pos: { x: 0.25, y: 0.16 }, radius: 66, kind: 'casement' },
      { id: 'wf-mill', pos: { x: 0.71, y: 0.69 }, radius: 74, kind: 'casement' },
    ],
    spots: [
      {
        id: 'wf_windmill',
        trackLabel: '老木风车',
        dotColor: '#b57b42',
        anchor: { x: 0.24, y: 0.17 },
        pillOffset: { x: 0.04, y: 0.02 },
        note: '木叶风翼顺风转得不紧不慢，栏杆旁堆着晒透的金麦束。',
        sound: 'woodKnock',
      },
      {
        id: 'wf_oven',
        trackLabel: '兔子面包窑',
        dotColor: '#d45a32',
        anchor: { x: 0.66, y: 0.38 },
        pillOffset: { x: -0.08, y: 0.02 },
        note: '红砖炉口跳着暖橙火苗，长木桌上刚摆满热烘烘脆皮圆面包。',
        sound: 'paperTap',
      },
      {
        id: 'wf_watermill',
        trackLabel: '水轮磨坊',
        dotColor: '#4c7682',
        anchor: { x: 0.56, y: 0.70 },
        pillOffset: { x: -0.05, y: -0.04 },
        note: '清澈小溪带动橡木水轮哗啦转圈，石拱桥上刚好望见麦粉窗口。',
        sound: 'ripple',
      },
    ],
  },
  bambooshade: {
    id: 'bambooshade',
    name: '竹影镇',
    subtitles: {
      dawn: '竹梢露青 · 12°C · 溪涧晨雾轻飘',
      day: '林风沙沙 · 17°C · 纸架晾满手工竹纸',
      night: '茶寮夜煮 · 12°C · 小泥炉温着青竹茶',
    },
    catAnchor: { x: 0.40, y: 0.68 },
    lanterns: [
      { id: 'bs-tea', pos: { x: 0.21, y: 0.50 }, radius: 88, kind: 'hearth' },
      { id: 'bs-rack', pos: { x: 0.73, y: 0.34 }, radius: 76, kind: 'lantern' },
    ],
    spots: [
      {
        id: 'bs_tea',
        trackLabel: '竹林茶寮',
        dotColor: '#c8603a',
        anchor: { x: 0.22, y: 0.49 },
        pillOffset: { x: 0.05, y: 0.04 },
        note: '熊猫茶师守着泥炉煨一壶鲜茶，竹棚苇席垂下最适午歇的一方荫凉。',
        sound: 'paperTap',
      },
      {
        id: 'bs_bridge',
        trackLabel: '青竹拱桥',
        dotColor: '#467d57',
        anchor: { x: 0.63, y: 0.56 },
        pillOffset: { x: -0.06, y: -0.04 },
        note: '弯弯青竹扎起的拱桥横过碧绿山涧，桥下鹅卵石水纹亮晶晶的。',
        sound: 'woodKnock',
      },
      {
        id: 'bs_rack',
        trackLabel: '木制晒纸架',
        dotColor: '#a89474',
        anchor: { x: 0.74, y: 0.33 },
        pillOffset: { x: -0.06, y: 0.04 },
        note: '晒满手工棉竹纸的高架被林风吹得轻晃，凑近能闻见鲜竹清味。',
        sound: 'lanternChime',
      },
    ],
  },
  breezeport: {
    id: 'breezeport',
    name: '晚风港',
    subtitles: {
      dawn: '浅滩潮退 · 14°C · 灯塔余光照着栈板',
      day: '海风温和 · 18°C · 旧货摊亮出小铜铃',
      night: '海岬领航 · 14°C · 红白灯塔旋转金光',
    },
    catAnchor: { x: 0.47, y: 0.68 },
    lanterns: [
      { id: 'bp-lighthouse', pos: { x: 0.31, y: 0.14 }, radius: 100, kind: 'lantern' },
      { id: 'bp-pier', pos: { x: 0.56, y: 0.43 }, radius: 84, kind: 'lantern' },
      { id: 'bp-stall', pos: { x: 0.72, y: 0.62 }, radius: 78, kind: 'lantern' },
    ],
    spots: [
      {
        id: 'bp_lighthouse',
        trackLabel: '红白海角灯塔',
        dotColor: '#c84b31',
        anchor: { x: 0.32, y: 0.16 },
        pillOffset: { x: 0.06, y: 0.04 },
        note: '海豹守塔人每日擦亮的石砌圆灯塔，站在岩顶能望整条白浪浅滩。',
        sound: 'lanternChime',
      },
      {
        id: 'bp_pier',
        trackLabel: '木栈码头',
        dotColor: '#8d6442',
        anchor: { x: 0.37, y: 0.53 },
        pillOffset: { x: 0.04, y: -0.04 },
        note: '拴着粗麻绳的木桩旁泊着小划船，随温柔浪花啪嗒轻拍。',
        sound: 'ripple',
      },
      {
        id: 'bp_stall',
        trackLabel: '浣熊旧货木摊',
        dotColor: '#cfa042',
        anchor: { x: 0.74, y: 0.63 },
        pillOffset: { x: -0.06, y: -0.04 },
        note: '黄布篷下排着打磨发亮的铜钟、玻璃瓶和装旧物信件的松木匣。',
        sound: 'woodKnock',
      },
    ],
  },
  starhill: {
    id: 'starhill',
    name: '星坡镇',
    subtitles: {
      dawn: '晓雾山径 · 10°C · 观星铜顶刚合上天窗',
      day: '山风习习 · 16°C · 风车台阶晒着野菊花',
      night: '观星暮夜 · 11°C · 青铜望远镜指向星座',
    },
    catAnchor: { x: 0.46, y: 0.72 },
    lanterns: [
      { id: 'sh-obs', pos: { x: 0.73, y: 0.24 }, radius: 92, kind: 'casement' },
      { id: 'sh-mill', pos: { x: 0.70, y: 0.52 }, radius: 80, kind: 'casement' },
      { id: 'sh-post', pos: { x: 0.76, y: 0.72 }, radius: 84, kind: 'lantern' },
    ],
    spots: [
      {
        id: 'sh_obs',
        trackLabel: '坡顶观星台',
        dotColor: '#486c7a',
        anchor: { x: 0.72, y: 0.21 },
        pillOffset: { x: -0.08, y: 0.04 },
        note: '鹿观星师守在青铜穹顶与亮黄铜望远镜前，随时帮旅伴认清整夜星群。',
        sound: 'lanternChime',
      },
      {
        id: 'sh_windmill',
        trackLabel: '石砌小风车',
        dotColor: '#a88458',
        anchor: { x: 0.67, y: 0.48 },
        pillOffset: { x: -0.08, y: 0.02 },
        note: '四片亚麻木风翼绕着半山台阶缓缓转动，窗口夜灯一直亮到后半夜。',
        sound: 'woodKnock',
      },
      {
        id: 'sh_postbox',
        trackLabel: '山坡老木邮筒',
        dotColor: '#c84b31',
        anchor: { x: 0.71, y: 0.76 },
        pillOffset: { x: -0.08, y: -0.04 },
        note: '鼯鼠邮差每夜从这个绿红相间的老木邮筒启程，替八猫捎出远方跨夜来信。',
        sound: 'paperTap',
      },
    ],
  },
};
