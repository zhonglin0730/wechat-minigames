import {blockers,overlaps,type ClipPair,type Level,type Ribbon} from '../core/game';
import { adjustEarlyCrossings } from './early-crossings';
import { adjustMidCrossings } from './mid-crossings';

export interface SingleBoardSpec {
  level: number;
  count: number;
  colors: number;
  template: number;
  seed: number;
  colorSeed?: number;
  /** 对完整配色做少量等量交换，保留每色三卷成包及原定的双卷位置。 */
  colorSwapSeed?: number;
  bury: number;
  kraft: number;
  clips: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface StripGeom {
  cx: number;
  cy: number;
  length: number;
  width: number;
  angle: number;
  layer: number;
}

function makeRibbon(level: number, idx: number, g: StripGeom, color: number, z: number, from: 'start' | 'end'): Ribbon {
  const rad = (g.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // paperPolygon rotates around (x, y) by angle, with length along +u and width along +v.
  // Center is at (x + cos*L/2 - sin*W/2, y + sin*L/2 + cos*W/2).
  const x = g.cx - (cos * g.length) / 2 + (sin * g.width) / 2;
  const y = g.cy - (sin * g.length) / 2 - (cos * g.width) / 2;
  return {
    id: `sb${level}-${idx + 1}`,
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
    length: g.length,
    width: g.width,
    axis: 'h',
    angle: g.angle,
    from,
    color,
    z,
  };
}

function clampStrip(g: StripGeom): StripGeom {
  const rad = (g.angle * Math.PI) / 180;
  const hw = (Math.abs(Math.cos(rad)) * g.length + Math.abs(Math.sin(rad)) * g.width) / 2;
  const hh = (Math.abs(Math.sin(rad)) * g.length + Math.abs(Math.cos(rad)) * g.width) / 2;
  const cx = Math.max(16 + hw, Math.min(344 - hw, g.cx));
  const cy = Math.max(24 + hh, Math.min(596 - hh, g.cy));
  return { ...g, cx, cy };
}

// 8 套手工剪纸多层叠压构图模板：每层清晰错位交角，避免完全重合遮死，确保肉眼一眼看清谁压谁。
function buildGeometry(count: number, template: number, seed: number): StripGeom[] {
  const rand = mulberry32(seed * 2654435761 ^ (template * 97 + count * 13));
  const width = count <= 18 ? 32 : count <= 33 ? 28 : count <= 48 ? 26 : 24;
  const layers = count <= 15 ? 2 : count <= 24 ? 3 : count <= 39 ? 4 : count <= 51 ? 5 : 6;
  const perLayer = Math.ceil(count / layers);
  const strips: StripGeom[] = [];

  for (let i = 0; i < count; i++) {
    const layer = Math.min(layers - 1, Math.floor(i / perLayer));
    const slot = i - layer * perLayer;
    const inThisLayer = Math.min(perLayer, count - layer * perLayer);
    const frac = inThisLayer <= 1 ? 0.5 : slot / (inThisLayer - 1);
    const jitterX = (rand() - 0.5) * 14;
    const jitterY = (rand() - 0.5) * 14;
    const shrink = 1 - layer * 0.055;

    let g: StripGeom;
    switch (template % 8) {
      case 0: {
        // 织布井格：奇偶层横竖交错，逐层微移露边
        const horiz = layer % 2 === 0;
        const offset = (layer - (layers - 1) / 2) * 9;
        if (horiz) {
          g = {
            cx: 180 + offset + jitterX * 0.6,
            cy: 95 + frac * 410 + (layer % 3 - 1) * 7,
            length: Math.round(230 * shrink),
            width,
            angle: (layer % 3 - 1) * 3,
            layer,
          };
        } else {
          g = {
            cx: 62 + frac * 236 + (layer % 3 - 1) * 6,
            cy: 300 + offset + jitterY * 0.6,
            length: Math.round(350 * shrink),
            width,
            angle: 90 + (layer % 3 - 1) * 3,
            layer,
          };
        }
        break;
      }
      case 1: {
        // 金字塔宝塔：外层舒展、上层逐步向中心收拢厚叠
        const spread = 1 - layer * 0.14;
        const horiz = (layer + slot) % 2 === 0;
        const angleBase = horiz ? 0 : 90;
        const angle = angleBase + ((layer % 3) - 1) * 18;
        const radius = (40 + (1 - spread) * 20) + frac * (170 * spread);
        const theta = (slot / Math.max(1, inThisLayer)) * Math.PI * 2 + layer * 0.72;
        g = {
          cx: 180 + Math.cos(theta) * Math.min(105, radius * 0.58) + jitterX * 0.5,
          cy: 300 + Math.sin(theta) * Math.min(180, radius * 0.92) + jitterY * 0.5,
          length: Math.round((215 - layer * 10) * (0.92 + rand() * 0.14)),
          width,
          angle,
          layer,
        };
        break;
      }
      case 2: {
        // 双塔横桥：上下两座叠塔 + 居中锁桥
        const isBridge = slot === inThisLayer - 1 && inThisLayer >= 4;
        if (isBridge) {
          g = {
            cx: 180 + jitterX * 0.7,
            cy: 300 + (layer - layers / 2) * 22,
            length: Math.round(255 * shrink),
            width,
            angle: layer % 2 === 0 ? 12 : -12,
            layer,
          };
        } else {
          const topTower = slot % 2 === 0;
          const subIdx = Math.floor(slot / 2);
          const angle = (layer * 35 + subIdx * 55) % 180 - 90;
          g = {
            cx: 180 + ((subIdx % 3) - 1) * 44 + (layer - 1.5) * 8,
            cy: (topTower ? 175 : 425) + ((subIdx % 2) - 0.5) * 46 + jitterY * 0.5,
            length: Math.round(185 * shrink),
            width,
            angle,
            layer,
          };
        }
        break;
      }
      case 3: {
        // 剪纸风车：按圆周角度放射旋叠
        const angle = Math.round(((slot / Math.max(1, inThisLayer)) * 180 + layer * 28) % 180 - 90);
        const ring = 26 + (layers - 1 - layer) * 18;
        const theta = ((angle + 90) * Math.PI) / 180;
        g = {
          cx: 180 + Math.cos(theta) * ring * 0.75 + jitterX * 0.5,
          cy: 300 + Math.sin(theta) * ring * 1.25 + jitterY * 0.5,
          length: Math.round(235 * shrink),
          width,
          angle,
          layer,
        };
        break;
      }
      case 4: {
        // 菱形剪纸窗花：±38° 对角交错编织
        const sign = layer % 2 === 0 ? 1 : -1;
        const angle = sign * (34 + (layer % 3) * 6);
        g = {
          cx: 115 + frac * 130 + (layer - layers / 2) * 10,
          cy: 115 + frac * 370 + sign * (layer - layers / 2) * 12,
          length: Math.round(220 * shrink),
          width,
          angle,
          layer,
        };
        break;
      }
      case 5: {
        // 回字同心框：外中内圈层叠，中间压关键带
        const side = slot % 4;
        const inset = 20 + layer * 14;
        const xSpan = Math.max(55, 118 - inset);
        const ySpan = Math.max(85, 188 - inset * 1.25);
        if (side === 0) g = { cx: 180 + jitterX * 0.5, cy: 300 - ySpan, length: Math.round(220 * shrink), width, angle: 0, layer };
        else if (side === 1) g = { cx: 180 + xSpan, cy: 300 + jitterY * 0.5, length: Math.round(310 * shrink), width, angle: 90, layer };
        else if (side === 2) g = { cx: 180 + jitterX * 0.5, cy: 300 + ySpan, length: Math.round(220 * shrink), width, angle: 0, layer };
        else g = { cx: 180 - xSpan, cy: 300 + jitterY * 0.5, length: Math.round(310 * shrink), width, angle: 90, layer };
        break;
      }
      case 6: {
        // 斜阶叠浪：瓦片式阶梯错落压叠
        const horiz = (slot + layer) % 3 !== 0;
        g = {
          cx: 95 + frac * 170 + (layer - layers / 2) * 12,
          cy: 95 + frac * 410 + (layer - layers / 2) * 10,
          length: Math.round((horiz ? 205 : 235) * shrink),
          width,
          angle: horiz ? -18 + layer * 6 : 72 - layer * 5,
          layer,
        };
        break;
      }
      default: {
        // 三簇群岛 + 纵贯锁带
        const isSpine = slot === inThisLayer - 1 && inThisLayer >= 5;
        if (isSpine) {
          g = {
            cx: 130 + (layer / Math.max(1, layers - 1)) * 100,
            cy: 300 + jitterY * 0.5,
            length: Math.round(410 * shrink),
            width,
            angle: 90 + (layer % 2 === 0 ? 4 : -4),
            layer,
          };
        } else {
          const cluster = slot % 3;
          const cyBase = [145, 300, 455][cluster];
          const angle = ((layer * 42 + slot * 31) % 150) - 75;
          g = {
            cx: 180 + ((slot % 2) - 0.5) * 84 + jitterX * 0.7,
            cy: cyBase + jitterY * 0.8,
            length: Math.round(185 * shrink),
            width,
            angle,
            layer,
          };
        }
        break;
      }
    }
    strips.push(clampStrip(g));
  }
  return strips;
}

export function buildSingleBoard(spec: SingleBoardSpec, deal81: 6 | 7 | 8 = 8): Level {
  const { level, count, colors, template, seed, bury, kraft, clips } = spec;
  const rand = mulberry32(spec.colorSeed ?? (seed * 1597334677 ^ (level * 3812015801)));
  const geoms = buildGeometry(count, template, seed);

  // 为每条纸带分配严格递增且不冲突的 z 值（下层 z 小，上层 z 大）
  const ribbons: Ribbon[] = geoms.map((g, i) =>
    makeRibbon(level, i, g, 0, i + 1, rand() < 0.5 ? 'start' : 'end'),
  );

  if (level === 81) {
    // 两个夹眼与被压的红卷头各留出一段纸面，附近的卷口朝另一端收起。
    // 调整保留原有的全部纸面交叠，留格分叉、两对夹子和涂色顺序仍沿用同一盘。
    ribbons[24].from = 'end';
    Object.assign(ribbons[40], {x: 129.5, y: 245.6, from: 'start'});
    ribbons[41].from = 'end';
    ribbons[42].from = 'end';
    Object.assign(ribbons[43], {length: 155, from: 'end'});
    Object.assign(ribbons[44], {x: 194.9, y: 434.8});
    Object.assign(ribbons[47], {x: 112, y: 219, from: 'end'});
    Object.assign(ribbons[48], {x: 131, y: 268, from: 'end'});
    Object.assign(ribbons[49], {x: 155.2, y: 321.6, angle: -51.2, length: 161.9});
    if (deal81 === 8) adjustMidCrossings(ribbons);
  }
  if (level === 7 || level === 12) adjustEarlyCrossings(level, ribbons);

  // 每次从已露出的最高三条中抽一条。ribbons 已按 z 从低到高排列。
  const layout: Level = { id: level, ribbons, liftAfterRoll: true };
  const removed = new Set<string>();
  const deps = ribbons.map(r => blockers(layout, r.id, removed).map(b => b.id));
  const ordered: Ribbon[] = [];
  while (ordered.length < ribbons.length) {
    const top: Ribbon[] = [];
    for (let i = ribbons.length - 1; i >= 0 && top.length < 3; i--) {
      const ribbon = ribbons[i];
      if (!removed.has(ribbon.id) && deps[i].every(id => removed.has(id))) top.push(ribbon);
    }
    const pick = top[Math.floor(rand() * top.length)];
    ordered.push(pick);
    removed.add(pick.id);
  }

  const groups = count / 3;
  const buckets = Array.from({ length: groups }, (_, g) => (g + (seed % colors)) % colors);
  for (let i = buckets.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [buckets[i], buckets[j]] = [buckets[j], buckets[i]];
  }
  const seq: number[] = [];
  for (const c of buckets) seq.push(c, c, c);

  // 按 bury (0..1) 施加精细渐进扰动：
  // bury=0 -> 0 次交换 (100% 稳过)；bury=0.3 -> 少量短距交换 (~75%)；bury=0.8 -> 密集跨距交换 (~15%)
  const swaps = bury <= 0.02 ? 0 : Math.round(bury * count * 0.45);
  const maxSpan = Math.max(2, Math.min(9, Math.round(2 + bury * 7)));
  for (let s = 0; s < swaps; s++) {
    const a = Math.floor(rand() * count);
    const delta = Math.floor(rand() * maxSpan) + 1;
    const b = rand() < 0.5 ? Math.min(count - 1, a + delta) : Math.max(0, a - delta);
    [seq[a], seq[b]] = [seq[b], seq[a]];
  }

  ordered.forEach((ribbon, i) => { ribbon.color = seq[i]; });

  // 放置牛皮纸盲盒（选被上层压住的中下层纸带，避免一开局直接明牌无意义）
  if (kraft > 0) {
    const candidates = ordered.slice(3);
    const step = Math.max(1, Math.floor(candidates.length / (kraft + 1)));
    let placed = 0;
    for (let k = 0; k < candidates.length && placed < kraft; k += step) {
      const target = candidates[Math.min(candidates.length - 1, k + step - 1)];
      if (!target.kraft) {
        target.kraft = true;
        placed++;
      }
    }
  }

  // 放置回形针双卷（优先连同色或相邻波次且互不阻挡的两条，既保留双卷趣味又避免无理死局）
  const clipList: ClipPair[] = [];
  if (clips > 0) {
    const used = new Set<string>();
    for (const sameColorOnly of [true, false]) {
      for (let i = 3; i < ordered.length && clipList.length < clips; i++) {
        const a = ordered[i];
        if (used.has(a.id)) continue;
        for (let j = i + 1; j < Math.min(ordered.length, i + 7); j++) {
          const b = ordered[j];
          if (used.has(b.id) || (sameColorOnly && a.color !== b.color)) continue;
          if (overlaps(a, b)) continue;
          clipList.push([a.id, b.id]);
          used.add(a.id);
          used.add(b.id);
          break;
        }
      }
    }
  }

  if (spec.colorSwapSeed) {
    const variant = spec.colorSwapSeed;
    for (let step = 0; step < 1 + variant % 9; step++) {
      const input = seed + variant * 51 + step * 997;
      const first = Math.imul(input ^ (input >>> 16), 0x85ebca6b);
      const second = Math.imul(first ^ (first >>> 13), 0xc2b2ae35);
      const swap = (second ^ (second >>> 16)) >>> 0;
      const left = ribbons[swap % count];
      const right = ribbons[(swap >>> 16) % count];
      [left.color, right.color] = [right.color, left.color];
    }
  }

  if (level === 81 && deal81 !== 6) {
    // 三卷新色分布在两层纸下。上方绿卷提前入架后，右侧仍留一卷绿纸救场。
    for (const number of [7, 13, 22]) ribbons[number - 1].color = deal81 === 7 ? 6 : 3;
    for (const [a, b] of [[45, 36], [37, 43], [8, 20]]) {
      const first = ribbons[a - 1], second = ribbons[b - 1];
      [first.color, second.color] = [second.color, first.color];
    }
  }

  if (level === 81 && deal81 === 8) {
    const a = ribbons[12], b = ribbons[18];
    [a.color, b.color] = [b.color, a.color];
    // 将三个原本可与靛蓝凑包的卷头拆成独立的莓红组。
    for (const number of [7, 19, 22]) ribbons[number - 1].color = 6;
  }

  return {
    id: level,
    ribbons,
    liftAfterRoll: true,
    ...(clipList.length === 1 ? { clip: clipList[0] } : clipList.length > 1 ? { clips: clipList } : {}),
  };
}
