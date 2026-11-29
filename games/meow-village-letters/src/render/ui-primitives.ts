import { ovalArc } from './paths.ts';
// 共享 Canvas 2D 手作缝线 UI 与羊毛毡精灵实时受光绘制原语（400px 高清精灵管线）
import { ALL_PHOTOS, CAT_PROFILES, ILLUSTRATIONS } from '../content/catalog.ts';
import { NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
import type { Rect } from '../core/slice.ts';
import { getOccupiedCells } from '../core/solver.ts';
import type {
  CatId,
  LanternDesignSpec,
  PlacedPiece,
  PuzzlePieceSpec,
  RealTimePeriod,
  StarGraphSpec,
  TimeMood,
  WeatherKind,
} from '../core/types.ts';
import type { SliceAssets } from '../platform/assets.ts';

export interface SurfaceMaker {
  (w: number, h: number): { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
}

export interface MoodVisualConfig {
  multiplyHex: string | null;
  multiplyAlpha: number;
  dawnMistAlpha: number;
  sunBeamAlpha: number;
  glowStrength: number;
  topInk: string;
  subInk: string;
  hudBaseHex: string;
  hudEdgeHex: string;
  hudAlpha: number;
  hudInk: string;
  stitchHex: string;
  catShadeHex: string;
  catShadeAlpha: number;
  catRimAlpha: number;
}

export const MOOD_VISUALS: Record<TimeMood, MoodVisualConfig> = {
  day: {
    multiplyHex: null,
    multiplyAlpha: 0,
    dawnMistAlpha: 0,
    sunBeamAlpha: 0.14,
    glowStrength: 0.26,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 248, 232, 0.94)',
    hudBaseHex: '#faf4e6',
    hudEdgeHex: '#c8b392',
    hudAlpha: 0.94,
    hudInk: '#204537',
    stitchHex: 'rgba(154, 130, 96, 0.45)',
    catShadeHex: '#fff0d2',
    catShadeAlpha: 0.08,
    catRimAlpha: 0.14,
  },
  dawn: {
    multiplyHex: '#cad5e4',
    multiplyAlpha: 0.34,
    dawnMistAlpha: 0.32,
    sunBeamAlpha: 0.08,
    glowStrength: 0.72,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 248, 236, 0.94)',
    hudBaseHex: '#f6efe3',
    hudEdgeHex: '#bfb09c',
    hudAlpha: 0.92,
    hudInk: '#214538',
    stitchHex: 'rgba(138, 124, 108, 0.42)',
    catShadeHex: '#b8c8df',
    catShadeAlpha: 0.22,
    catRimAlpha: 0.34,
  },
  night: {
    multiplyHex: '#3c547a',
    multiplyAlpha: 0.86,
    dawnMistAlpha: 0.05,
    sunBeamAlpha: 0,
    glowStrength: 1.0,
    topInk: '#fff7e6',
    subInk: 'rgba(222, 234, 245, 0.94)',
    hudBaseHex: '#283c52',
    hudEdgeHex: '#182536',
    hudAlpha: 0.92,
    hudInk: '#f8f0e1',
    stitchHex: 'rgba(232, 212, 174, 0.38)',
    catShadeHex: '#2c4469',
    catShadeAlpha: 0.56,
    catRimAlpha: 0.78,
  },
};

export const PERIOD_VISUALS: Record<RealTimePeriod, MoodVisualConfig> = {
  // 清晨：淡粉金晨雾、柔和晨光、微弱灯火
  early_morning: {
    multiplyHex: '#e7d7d4',
    multiplyAlpha: 0.22,
    dawnMistAlpha: 0.30,
    sunBeamAlpha: 0.16,
    glowStrength: 0.42,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 248, 236, 0.94)',
    hudBaseHex: '#faf2e6',
    hudEdgeHex: '#c8b39a',
    hudAlpha: 0.93,
    hudInk: '#214538',
    stitchHex: 'rgba(154, 130, 98, 0.44)',
    catShadeHex: '#f5dacb',
    catShadeAlpha: 0.16,
    catRimAlpha: 0.28,
  },
  // 中午：清透明朗白昼晴光
  noon: {
    multiplyHex: null,
    multiplyAlpha: 0,
    dawnMistAlpha: 0,
    sunBeamAlpha: 0.16,
    glowStrength: 0.18,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 248, 232, 0.94)',
    hudBaseHex: '#faf4e6',
    hudEdgeHex: '#c8b392',
    hudAlpha: 0.94,
    hudInk: '#204537',
    stitchHex: 'rgba(154, 130, 96, 0.45)',
    catShadeHex: '#fff0d2',
    catShadeAlpha: 0.06,
    catRimAlpha: 0.12,
  },
  // 下午：暖金午后斜阳、微暖光晕
  afternoon: {
    multiplyHex: '#f0d8b2',
    multiplyAlpha: 0.18,
    dawnMistAlpha: 0.04,
    sunBeamAlpha: 0.22,
    glowStrength: 0.28,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 246, 228, 0.94)',
    hudBaseHex: '#faf3e2',
    hudEdgeHex: '#c7ae88',
    hudAlpha: 0.94,
    hudInk: '#244535',
    stitchHex: 'rgba(158, 130, 88, 0.46)',
    catShadeHex: '#ffe2b6',
    catShadeAlpha: 0.14,
    catRimAlpha: 0.24,
  },
  // 黄昏：橘红暮霞、屋檐与村口暖灯渐亮
  dusk: {
    multiplyHex: '#d98f6c',
    multiplyAlpha: 0.36,
    dawnMistAlpha: 0.18,
    sunBeamAlpha: 0.14,
    glowStrength: 0.78,
    topInk: '#fff8ec',
    subInk: 'rgba(255, 238, 218, 0.94)',
    hudBaseHex: '#f6ebd9',
    hudEdgeHex: '#be9d7d',
    hudAlpha: 0.92,
    hudInk: '#264336',
    stitchHex: 'rgba(154, 118, 86, 0.44)',
    catShadeHex: '#e39a76',
    catShadeAlpha: 0.24,
    catRimAlpha: 0.46,
  },
  // 晚上：深蓝夜色、满院暖灯与微光萤火
  evening: {
    multiplyHex: '#3c547a',
    multiplyAlpha: 0.80,
    dawnMistAlpha: 0.05,
    sunBeamAlpha: 0,
    glowStrength: 1.0,
    topInk: '#fff7e6',
    subInk: 'rgba(222, 234, 245, 0.94)',
    hudBaseHex: '#283c52',
    hudEdgeHex: '#182536',
    hudAlpha: 0.92,
    hudInk: '#f8f0e1',
    stitchHex: 'rgba(232, 212, 174, 0.38)',
    catShadeHex: '#2c4469',
    catShadeAlpha: 0.50,
    catRimAlpha: 0.78,
  },
  // 凌晨：静谧墨蓝深宵、明显星点与柔和微暗暖灯
  midnight: {
    multiplyHex: '#243657',
    multiplyAlpha: 0.90,
    dawnMistAlpha: 0.08,
    sunBeamAlpha: 0,
    glowStrength: 0.74,
    topInk: '#f5f2e8',
    subInk: 'rgba(210, 224, 242, 0.92)',
    hudBaseHex: '#1f3045',
    hudEdgeHex: '#121d2c',
    hudAlpha: 0.92,
    hudInk: '#f2eadb',
    stitchHex: 'rgba(214, 198, 166, 0.34)',
    catShadeHex: '#1d3050',
    catShadeAlpha: 0.62,
    catRimAlpha: 0.66,
  },
};

export function getWeatherIcon(kind: WeatherKind): string {
  switch (kind) {
    case 'clear':
      return '☀';
    case 'cloudy':
      return '☁';
    case 'fog':
      return '🌫';
    case 'rain':
      return '🌧';
    case 'snow':
      return '❄';
  }
}

/**
 * 细腻大气天气叠加层（严禁使用 c.roundRect / c.ellipse，保证兼容 Mock Canvas 单测且不遮挡文字阅读）
 */
export function drawWeatherOverlay(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: WeatherKind,
  period: RealTimePeriod,
  clockSec: number,
  reducedMotion: boolean
): void {
  const isNight = period === 'evening' || period === 'midnight';
  c.save();

  // 凌晨与夜间的静谧星点（晴朗/多云下更清晰）
  if (isNight && (kind === 'clear' || kind === 'cloudy')) {
    const starCount = period === 'midnight' ? (kind === 'clear' ? 28 : 14) : kind === 'clear' ? 16 : 8;
    const baseOpacity = period === 'midnight' ? 0.88 : 0.66;
    for (let i = 0; i < starCount; i++) {
      const sx = (((i * 67 + 23) % 94) / 100) * w + 0.03 * w;
      const sy = (((i * 41 + 11) % 34) / 100) * h + 0.02 * h;
      const twinkle = reducedMotion
        ? 0.75
        : 0.4 + 0.6 * Math.abs(Math.sin(clockSec * (1.1 + (i % 4) * 0.25) + i * 1.7));
      const r = i % 5 === 0 ? 1.8 : i % 2 === 0 ? 1.3 : 0.95;
      c.fillStyle = `rgba(255, 249, 224, ${(baseOpacity * twinkle).toFixed(3)})`;
      c.beginPath();
      c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fill();
    }
  }

  if (kind === 'clear') {
    if (period === 'dusk') {
      // 黄昏橘红暮霞柔光带
      const glow = c.createLinearGradient(0, 0, 0, h * 0.46);
      glow.addColorStop(0, 'rgba(248, 158, 102, 0.18)');
      glow.addColorStop(0.55, 'rgba(244, 186, 126, 0.07)');
      glow.addColorStop(1, 'rgba(244, 186, 126, 0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h * 0.46);
    } else if (period === 'early_morning' || period === 'afternoon') {
      // 清晨粉金 / 午后暖金柔光晕
      const tint = period === 'early_morning' ? '255, 222, 198' : '255, 232, 178';
      const sun = c.createRadialGradient(w * 0.82, h * 0.10, 8, w * 0.82, h * 0.14, w * 0.72);
      sun.addColorStop(0, `rgba(${tint}, 0.16)`);
      sun.addColorStop(1, `rgba(${tint}, 0)`);
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h * 0.6);
    }
    c.restore();
    return;
  }

  if (kind === 'cloudy') {
    // 柔和云影薄纱 + 3 团缓行纸艺云带
    const veil = c.createLinearGradient(0, 0, 0, h * 0.36);
    veil.addColorStop(0, isNight ? 'rgba(32, 46, 70, 0.18)' : 'rgba(220, 226, 232, 0.18)');
    veil.addColorStop(1, 'rgba(220, 226, 232, 0)');
    c.fillStyle = veil;
    c.fillRect(0, 0, w, h * 0.36);

    for (let i = 0; i < 3; i++) {
      const drift = reducedMotion ? i * 0.32 + 0.15 : ((clockSec * (0.012 + i * 0.004) + i * 0.35) % 1.35) - 0.18;
      const cx = drift * w;
      const cy = h * (0.11 + i * 0.065);
      const rad = 28 + (i % 2) * 10;
      c.fillStyle = isNight ? 'rgba(130, 152, 182, 0.10)' : 'rgba(255, 252, 245, 0.22)';
      c.beginPath();
      c.arc(cx, cy, rad, 0, Math.PI * 2);
      c.arc(cx + rad * 0.85, cy + 3, rad * 0.78, 0, Math.PI * 2);
      c.arc(cx - rad * 0.82, cy + 5, rad * 0.72, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return;
  }

  if (kind === 'fog') {
    // 江南水乡薄雾层次：顶部轻纱 + 中景缓流雾带（透明度温和，不遮文字）
    const fogRgb = isNight ? '176, 194, 214' : '244, 246, 244';
    const topFog = c.createLinearGradient(0, 0, 0, h * 0.56);
    topFog.addColorStop(0, `rgba(${fogRgb}, ${isNight ? 0.16 : 0.24})`);
    topFog.addColorStop(0.6, `rgba(${fogRgb}, ${isNight ? 0.08 : 0.13})`);
    topFog.addColorStop(1, `rgba(${fogRgb}, 0)`);
    c.fillStyle = topFog;
    c.fillRect(0, 0, w, h * 0.56);

    for (let i = 0; i < 4; i++) {
      const shift = reducedMotion ? 0 : Math.sin(clockSec * (0.28 + i * 0.07) + i * 1.4) * 24;
      const fx = w * (0.2 + i * 0.22) + shift;
      const fy = h * (0.28 + i * 0.14);
      const fr = Math.max(96, w * 0.34);
      const g = c.createRadialGradient(fx, fy, 10, fx, fy, fr);
      g.addColorStop(0, `rgba(${fogRgb}, ${isNight ? 0.12 : 0.18})`);
      g.addColorStop(1, `rgba(${fogRgb}, 0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(fx, fy, fr, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return;
  }

  if (kind === 'rain') {
    // 细雨微冷柔纱 + 斜落雨丝 + 地面微涟漪
    c.fillStyle = isNight ? 'rgba(26, 44, 72, 0.10)' : 'rgba(148, 172, 192, 0.09)';
    c.fillRect(0, 0, w, h);

    const dropCount = reducedMotion ? 20 : 38;
    c.lineCap = 'round';
    for (let i = 0; i < dropCount; i++) {
      const layer = i % 2;
      const speed = layer === 0 ? 0.62 : 0.92;
      const progress = reducedMotion
        ? ((i * 37 + 13) % 100) / 100
        : (clockSec * speed + ((i * 53 + 17) % 100) / 100) % 1;
      const baseX = (((i * 79 + 19) % 108) / 100) * w - 0.04 * w;
      const x = baseX - progress * 28;
      const y = progress * (h + 24) - 18;
      const len = layer === 0 ? 11 : 16;
      const alpha = isNight ? (layer === 0 ? 0.24 : 0.34) : layer === 0 ? 0.22 : 0.32;
      c.strokeStyle = isNight
        ? `rgba(210, 228, 248, ${alpha.toFixed(2)})`
        : `rgba(240, 248, 255, ${alpha.toFixed(2)})`;
      c.lineWidth = layer === 0 ? 0.9 : 1.15;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - len * 0.22, y + len);
      c.stroke();
    }

    // 石板地微涟漪（使用 scale + arc 替代非标准 ellipse）
    const rippleCount = reducedMotion ? 4 : 7;
    for (let i = 0; i < rippleCount; i++) {
      const phase = reducedMotion ? 0.45 + (i % 3) * 0.15 : (clockSec * 0.85 + i * 0.37) % 1;
      const rx = (((i * 89 + 29) % 78) / 100) * w + 0.11 * w;
      const ry = h * (0.56 + ((i * 43 + 7) % 24) / 100);
      const rad = 3 + phase * 11;
      const alpha = (1 - phase) * (isNight ? 0.26 : 0.30);
      if (alpha > 0.03) {
        c.save();
        c.translate(rx, ry);
        c.scale(1, 0.36);
        c.strokeStyle = `rgba(232, 244, 255, ${alpha.toFixed(3)})`;
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(0, 0, rad, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
    c.restore();
    return;
  }

  // snow：轻柔冬日飘雪
  c.fillStyle = isNight ? 'rgba(34, 52, 80, 0.08)' : 'rgba(236, 244, 252, 0.08)';
  c.fillRect(0, 0, w, h);

  const flakeCount = reducedMotion ? 22 : 34;
  for (let i = 0; i < flakeCount; i++) {
    const layer = i % 3;
    const speed = 0.065 + layer * 0.032;
    const progress = reducedMotion
      ? ((i * 43 + 11) % 100) / 100
      : (clockSec * speed + ((i * 61 + 19) % 100) / 100) % 1;
    const sway = reducedMotion ? 0 : Math.sin(clockSec * (1.1 + layer * 0.35) + i * 1.3) * (8 + layer * 4);
    const sx = (((i * 73 + 17) % 98) / 100) * w + 0.01 * w + sway;
    const sy = progress * (h + 14) - 7;
    const r = layer === 0 ? 1.4 : layer === 1 ? 2.1 : 2.8;
    const alpha = layer === 0 ? 0.44 : layer === 1 ? 0.62 : 0.78;
    c.fillStyle = `rgba(255, 252, 246, ${alpha.toFixed(2)})`;
    c.beginPath();
    c.arc(sx, sy, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function roundPillPath(c: CanvasRenderingContext2D, r: Rect, radius: number): void {
  const rad = Math.min(radius, r.w / 2, r.h / 2);
  c.beginPath();
  c.moveTo(r.x + rad, r.y);
  c.lineTo(r.x + r.w - rad, r.y);
  c.quadraticCurveTo(r.x + r.w, r.y, r.x + r.w, r.y + rad);
  c.lineTo(r.x + r.w, r.y + r.h - rad);
  c.quadraticCurveTo(r.x + r.w, r.y + r.h, r.x + r.w - rad, r.y + r.h);
  c.lineTo(r.x + rad, r.y + r.h);
  c.quadraticCurveTo(r.x, r.y + r.h, r.x, r.y + r.h - rad);
  c.lineTo(r.x, r.y + rad);
  c.quadraticCurveTo(r.x, r.y, r.x + rad, r.y);
  c.closePath();
}

export function cutRectPath(c: CanvasRenderingContext2D, r: Rect, corner = 8): void {
  const k = Math.min(corner, r.w / 4, r.h / 4);
  c.beginPath();
  c.moveTo(r.x + k, r.y);
  c.lineTo(r.x + r.w - k, r.y);
  c.lineTo(r.x + r.w, r.y + k);
  c.lineTo(r.x + r.w, r.y + r.h - k);
  c.lineTo(r.x + r.w - k, r.y + r.h);
  c.lineTo(r.x + k, r.y + r.h);
  c.lineTo(r.x, r.y + r.h - k);
  c.lineTo(r.x, r.y + k);
  c.closePath();
}

// 从背景上的锚点寻找最近空位。地图纸签和码头路标的绘制与点按共用这个矩形。
export function placeScenicMarker(anchorX: number, anchorY: number, width: number, bounds: Rect, obstacles: Rect[], height=44): Rect {
  const gap = 3;
  const right = bounds.x + bounds.w - width;
  const bottom = bounds.y + bounds.h - height;
  const left = Math.min(right, Math.max(bounds.x, anchorX - width / 2));
  const upper = Math.min(bottom, Math.max(bounds.y, anchorY - height / 2));
  const xs = [left, bounds.x, right];
  const ys = [upper, bounds.y, bottom];
  for (const r of obstacles) {
    xs.push(r.x - width - gap, r.x + r.w + gap);
    ys.push(r.y - height - gap, r.y + r.h + gap);
  }
  let best = {x: left, y: upper, w: width, h: height};
  let shortest = Infinity;
  for (const x of xs) {
    if (x < bounds.x || x > right) continue;
    for (const y of ys) {
      if (y < bounds.y || y > bottom) continue;
      const distance = (x - left) ** 2 + (y - upper) ** 2;
      if (distance >= shortest || obstacles.some(r => x < r.x + r.w + gap && x + width + gap > r.x &&
        y < r.y + r.h + gap && y + height + gap > r.y)) continue;
      best = {x, y, w: width, h: height};
      shortest = distance;
    }
  }
  return best;
}

export function paintText(
  c: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'center',
  weight = 500,
  serif = false
): void {
  const family = serif
    ? '"STZhongsong","Songti SC","KaiTi","PingFang SC",serif'
    : '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  c.font = `${weight} ${size}px ${family}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(value, x, y);
}

export function wrapChineseLines(
  c: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number
): string[] {
  c.font = `400 ${fontSize}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
  const chars = Array.from(text);
  const noLineStart = new Set(['，', '。', '、', '」', '』', '！', '？', '；', '：', '…', '）']);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    if (ch === '\n') {
      if (line) lines.push(line);
      line = '';
      continue;
    }
    const next = line + ch;
    if (c.measureText(next).width > maxWidth && line.length > 0 && !noLineStart.has(ch)) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export class CraftUiBrush {
  private makeSurface: SurfaceMaker;
  private assets: SliceAssets = {};
  private materialTiles = new Map<number, CanvasPattern>();
  private catLitSurface: { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;
  private catBlendSurface: { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;
  private headLitSurface: { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;

  constructor(makeSurface: SurfaceMaker) {
    this.makeSurface = makeSurface;
  }

  public setAssets(assets: SliceAssets): void {
    this.assets = assets;
  }

  public getAssets(): SliceAssets {
    return this.assets;
  }

  public getMaterialPattern(c: CanvasRenderingContext2D, index: number): CanvasPattern | null {
    const mat = this.assets.materials;
    if (!mat) return null;
    const cached = this.materialTiles.get(index);
    if (cached) return cached;
    const cw = mat.width / 4;
    const ch = mat.height / 2;
    const size = 96;
    const surf = this.makeSurface(size, size);
    surf.ctx.drawImage(
      mat,
      (index % 4) * cw + 4,
      Math.floor(index / 4) * ch + 4,
      cw - 8,
      ch - 8,
      0,
      0,
      size,
      size
    );
    const pat = c.createPattern(surf.image, 'repeat');
    if (pat) this.materialTiles.set(index, pat);
    return pat;
  }

  public drawBadge(
    c: CanvasRenderingContext2D,
    r: Rect,
    opts: {
      materialIdx?: number;
      tint: string;
      tintAlpha?: number;
      edgeHex: string;
      stitchHex?: string;
      radius?: number;
      cutCorner?: boolean;
      pressed?: boolean;
      shadow?: boolean;
    }
  ): void {
    const scale = opts.pressed ? 0.95 : 1;
    const depth = opts.pressed ? 1.2 : 3.0;
    const rad = opts.radius ?? 20;

    c.save();
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.translate(-cx, -cy);

    const trace = (rect: Rect, radius = rad) => {
      if (opts.cutCorner) cutRectPath(c, rect, radius);
      else roundPillPath(c, rect, radius);
    };

    if (opts.shadow !== false) {
      trace({ x: r.x, y: r.y + depth + 2, w: r.w, h: r.h });
      c.fillStyle = 'rgba(22, 18, 14, 0.22)';
      c.fill();
    }

    trace({ x: r.x, y: r.y + depth, w: r.w, h: r.h });
    c.fillStyle = opts.edgeHex;
    c.fill();

    trace(r);
    c.save();
    c.clip();
    const pat = this.getMaterialPattern(c, opts.materialIdx ?? 6);
    if (pat) {
      c.fillStyle = pat;
      c.fillRect(r.x, r.y, r.w, r.h);
    } else {
      c.fillStyle = opts.tint;
      c.fillRect(r.x, r.y, r.w, r.h);
    }
    c.globalAlpha = opts.tintAlpha ?? 0.78;
    c.fillStyle = opts.tint;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.globalAlpha = 0.24;
    c.fillStyle = '#fffdf7';
    c.fillRect(r.x, r.y, r.w, 2);
    c.restore();

    if (opts.stitchHex) {
      c.save();
      c.setLineDash([3.5, 3]);
      c.strokeStyle = opts.stitchHex;
      c.lineWidth = 1.05;
      const pad = 3.5;
      trace(
        { x: r.x + pad, y: r.y + pad, w: r.w - pad * 2, h: r.h - pad * 2 },
        Math.max(4, rad - pad)
      );
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  /**
   * 首页专用双股麻绳悬挂原木手作牌匾（活字纸笺标题 + 火漆猫爪印章 + 纪念小邮票）
   */
  public drawTitlePlaque(c: CanvasRenderingContext2D, r: Rect, title: string): void {
    const compact = r.h < 96 || r.w < 300;
    // 顶部双股麻绳挂钩与木钉投影
    const ropeAnchors = [r.x + 34, r.x + r.w - 34];
    c.save();
    for (const ax of ropeAnchors) {
      c.strokeStyle = 'rgba(72, 50, 30, 0.72)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(ax, 0);
      c.lineTo(ax - 3, r.y + 4);
      c.moveTo(ax, 0);
      c.lineTo(ax + 3, r.y + 4);
      c.stroke();

      c.fillStyle = '#d4a65a';
      c.beginPath();
      c.arc(ax, r.y + 5, 4.2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#6d4b24';
      c.lineWidth = 1.2;
      c.stroke();
    }
    c.restore();

    // 底层微倾胡桃原木背板
    c.save();
    c.translate(r.x + r.w / 2, r.y + r.h / 2);
    c.rotate(-0.014);
    c.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    this.drawBadge(c, { x: r.x + 1, y: r.y + 4, w: r.w, h: r.h }, {
      materialIdx: 4,
      tint: '#8b6340',
      tintAlpha: 0.94,
      edgeHex: '#5b3e24',
      radius: 14,
      cutCorner: true,
    });
    c.restore();

    // 上层暖白棉纸内芯
    this.drawBadge(c, r, {
      materialIdx: 6,
      tint: '#fdf7ea',
      tintAlpha: 0.96,
      edgeHex: '#c4ac87',
      stitchHex: 'rgba(154, 130, 96, 0.52)',
      radius: 12,
      cutCorner: true,
    });

    // 左侧立体双圈朱红火漆猫爪印章
    const sealX = r.x + (compact ? 25 : 28);
    const sealY = r.y + Math.round(r.h * 0.48);
    this.drawPawStamp(c, sealX, sealY, compact ? 0.68 : 0.78);

    // 右侧喵村纪念小邮票（齿孔暖白邮票 + 饭团图案 + 波纹邮戳）
    const stSize = compact ? 32 : 36;
    const stRect: Rect = {
      x: r.x + r.w - stSize - (compact ? 12 : 14),
      y: r.y + Math.round((r.h - stSize) * 0.44),
      w: stSize,
      h: stSize,
    };
    c.save();
    c.translate(stRect.x + stSize / 2, stRect.y + stSize / 2);
    c.rotate(0.06);
    c.translate(-(stRect.x + stSize / 2), -(stRect.y + stSize / 2));
    this.drawBadge(c, stRect, {
      materialIdx: 6,
      tint: '#f3e5cb',
      tintAlpha: 0.95,
      edgeHex: '#b4946c',
      stitchHex: 'rgba(130, 102, 68, 0.55)',
      radius: 4,
      shadow: false,
    });
    this.drawCraftIcon(c, 0, stRect.x + stSize / 2, stRect.y + stSize / 2, stSize * 0.72);
    // 淡淡红色弧形邮戳纹
    c.strokeStyle = 'rgba(200, 75, 49, 0.42)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(stRect.x + 2, stRect.y + stSize - 2, stSize * 0.52, -1.25, -0.15);
    c.stroke();
    c.restore();

    // 居中错落微倾活字纸牌标题（例如「喵村来信」四枚手作活字方笺）
    const chars = Array.from(title);
    const cardW = compact ? 28 : 32;
    const cardH = compact ? 30 : 34;
    const charGap = compact ? 5 : 6;
    const totalCharsW = chars.length * cardW + Math.max(0, chars.length - 1) * charGap;
    const startCharX = Math.round(r.x + (r.w - totalCharsW) / 2);
    const baseCharY = r.y + (r.h-cardH)/2;
    const tilts = [-0.04, 0.032, -0.025, 0.038];

    chars.forEach((ch, idx) => {
      const cx = startCharX + idx * (cardW + charGap) + cardW / 2;
      const cy = baseCharY + cardH / 2 + (idx % 2 === 1 ? -1 : 1);
      c.save();
      c.translate(cx, cy);
      c.rotate(tilts[idx % tilts.length]);
      const tile: Rect = { x: -cardW / 2, y: -cardH / 2, w: cardW, h: cardH };
      c.fillStyle = 'rgba(176, 148, 112, 0.25)';
      roundPillPath(c, { x: tile.x + 1, y: tile.y + 2, w: tile.w, h: tile.h }, 6);
      c.fill();
      c.fillStyle = idx === 0 ? '#fbe9d7' : '#fffbf1';
      roundPillPath(c, tile, 6);
      c.fill();
      c.strokeStyle = idx === 0 ? '#d2866b' : '#cfb994';
      c.lineWidth = 1;
      c.stroke();
      paintText(c, ch, 0.8, 1.5, compact ? 18 : 20, 'rgba(200, 75, 49, 0.22)', 'center', 700);
      paintText(c, ch, 0, 0, compact ? 18 : 20, '#1d4537', 'center', 700, true);
      c.restore();
    });


  }

  /**
   * 首页暖金光束 / 蒲公英浮尘 / 星夜萤火虫自然活态氛围层（零额外图片包体）
   */
  public drawTitleAtmosphere(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    mood: TimeMood,
    clockSec: number,
    reducedMotion: boolean
  ): void {
    c.save();
    if (mood === 'night') {
      // 柔和星夜暗角与庭院角落温暖萤火虫
      const vignette = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.22, w * 0.5, h * 0.5, h * 0.72);
      vignette.addColorStop(0, 'rgba(14, 22, 40, 0)');
      vignette.addColorStop(1, 'rgba(12, 20, 38, 0.28)');
      c.fillStyle = vignette;
      c.fillRect(0, 0, w, h);

      for (let i = 0; i < 14; i++) {
        const px = ((i * 73 + 41) % 90) / 100 * w + 0.05 * w;
        const py = ((i * 59 + 19) % 58) / 100 * h + 0.18 * h;
        const driftX = reducedMotion ? 0 : Math.sin(clockSec * (0.7 + (i % 3) * 0.22) + i * 1.3) * 10;
        const driftY = reducedMotion ? 0 : Math.cos(clockSec * (0.55 + (i % 4) * 0.15) + i * 0.9) * 8;
        const pulse = reducedMotion ? 0.65 : 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(clockSec * 1.9 + i * 1.7), 2);
        const fx = px + driftX;
        const fy = py + driftY;
        const r = 10 + (i % 3) * 4;
        const g = c.createRadialGradient(fx, fy, 0.5, fx, fy, r);
        g.addColorStop(0, `rgba(255, 240, 175, ${(0.85 * pulse).toFixed(3)})`);
        g.addColorStop(0.35, `rgba(248, 204, 102, ${(0.35 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(248, 204, 102, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(fx, fy, r, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      // 晨光 / 白昼：左上庭院斜照柔和暖光束 + 慢飘微尘
      const beamAlpha = mood === 'dawn' ? 0.11 : 0.075;
      const beam = c.createLinearGradient(0, 0, w * 0.85, h * 0.68);
      beam.addColorStop(0, `rgba(255, 244, 208, ${beamAlpha})`);
      beam.addColorStop(0.55, `rgba(255, 232, 184, ${(beamAlpha * 0.45).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(255, 232, 184, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w * 0.52, 0);
      c.lineTo(w, h * 0.62);
      c.lineTo(w * 0.25, h * 0.72);
      c.closePath();
      c.fill();

      for (let i = 0; i < 12; i++) {
        const baseT = reducedMotion ? i * 0.08 : (clockSec * (0.025 + (i % 3) * 0.008) + i * 0.17) % 1;
        const fx = ((i * 83 + 27) % 92) / 100 * w + 0.04 * w + (reducedMotion ? 0 : Math.sin(clockSec * 0.8 + i) * 7);
        const fy = h * 0.18 + baseT * h * 0.52;
        const alpha = 0.42 * Math.sin(baseT * Math.PI);
        if (alpha > 0.03) {
          c.fillStyle = `rgba(255, 250, 228, ${alpha.toFixed(3)})`;
          c.beginPath();
          c.arc(fx, fy, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    c.restore();
  }

  /**
   * 首页主行动通行证按钮（内嵌猫头徽章 + 书腰进度小签 + 唯一陶红焦点击手感）
   */
  public drawHeroPassButton(
    c: CanvasRenderingContext2D,
    rect: Rect,
    catId: CatId,
    titleText: string,
    subRibbonText: string | null,
    pressed: boolean,
    titleSize = rect.w < 300 ? 14 : 15.5
  ): void {
    const pressOffset = pressed ? 1.8 : 0;
    const activeRect: Rect = {
      x: rect.x,
      y: rect.y + pressOffset,
      w: rect.w,
      h: rect.h,
    };

    if (subRibbonText) {
      const rw = Math.min(rect.w - 14, 294);
      const rh = 24;
      const rib: Rect = {
        x: Math.round(rect.x + (rect.w - rw) / 2),
        y: Math.round(rect.y - rh - 5),
        w: rw,
        h: rh,
      };
      this.drawBadge(c, rib, {
        materialIdx: 6,
        tint: '#fdf6e7',
        tintAlpha: 0.94,
        edgeHex: '#bfa885',
        stitchHex: 'rgba(154, 130, 96, 0.35)',
        radius: 12,
        shadow: false,
      });
      paintText(c, subRibbonText, Math.round(rib.x + rw / 2), Math.round(rib.y + rh / 2), 11, '#244739', 'center', 500);
    }

    // 底部厚边立体阴影
    if (!pressed) {
      c.save();
      c.fillStyle = 'rgba(116, 36, 18, 0.42)';
      roundPillPath(c, { x: rect.x, y: rect.y + 3.5, w: rect.w, h: rect.h }, Math.min(26, rect.h / 2));
      c.fill();
      c.restore();
    }

    this.drawBadge(c, activeRect, {
      materialIdx: 0,
      tint: '#c84b31',
      tintAlpha: 0.88,
      edgeHex: '#8d2f1b',
      stitchHex: 'rgba(255, 240, 218, 0.58)',
      radius: Math.min(26, activeRect.h / 2),
      pressed,
      shadow: false,
    });

    // 左侧奶油圆章内嵌猫咪头像
    const badgeR = Math.min(18, Math.round(activeRect.h * 0.34));
    const bx = activeRect.x + badgeR + 12;
    const by = activeRect.y + activeRect.h / 2;
    c.save();
    c.fillStyle = '#fff5e4';
    c.beginPath();
    c.arc(bx, by, badgeR, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(141, 47, 27, 0.45)';
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
    this.drawCatHead(c, catId, bx, by, badgeR * 1.72);

    // 中央主文字与右侧指示符
    paintText(
      c,
      titleText,
      activeRect.x + activeRect.w / 2 + 10,
      activeRect.y + activeRect.h / 2,
      titleSize,
      '#fffaf0',
      'center',
      700
    );
    paintText(
      c,
      '▸',
      activeRect.x + activeRect.w - 18,
      activeRect.y + activeRect.h / 2,
      14,
      'rgba(255, 242, 222, 0.85)',
      'center',
      700
    );
  }

  /**
   * 绘制统一针毡八猫头像徽章（支持 cat-heads-paper-cut.webp 4x2 网格全部 0..7 索引，支持未招募剪影态）
   */
  public drawCatHead(
    c: CanvasRenderingContext2D,
    catOrIndex: CatId | number,
    cx: number,
    cy: number,
    size: number,
    silhouette = false
  ): void {
    const atlas = this.assets.catHeads;
    const idx =
      typeof catOrIndex === 'number' ? catOrIndex : CAT_PROFILES[catOrIndex]?.headIndex ?? 0;
    if (atlas) {
      const cols = 4;
      const rows = atlas.height > atlas.width * 0.45 ? 2 : 1;
      const cw = atlas.width / cols;
      const ch = atlas.height / rows;
      const col = idx % cols;
      const row = Math.min(rows - 1, Math.floor(idx / cols));
      if (silhouette) {
        const buf = 128;
        if (!this.headLitSurface) this.headLitSurface = this.makeSurface(buf, buf);
        const hc = this.headLitSurface.ctx;
        hc.clearRect(0, 0, buf, buf);
        hc.globalCompositeOperation = 'source-over';
        hc.globalAlpha = 1;
        hc.drawImage(atlas, col * cw, row * ch, cw, ch, 0, 0, buf, buf);
        hc.save();
        hc.globalCompositeOperation = 'source-atop';
        hc.fillStyle = '#8b7762';
        hc.fillRect(0, 0, buf, buf);
        hc.restore();
        c.save();
        c.globalAlpha = 0.72;
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        c.drawImage(this.headLitSurface.image, cx - size / 2, cy - size / 2, size, size);
        c.restore();
        return;
      }
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, cx - size / 2, cy - size / 2, size, size);
      c.restore();
    } else {
      const hex = silhouette
        ? '#8b7762'
        : typeof catOrIndex === 'string' && CAT_PROFILES[catOrIndex]
          ? CAT_PROFILES[catOrIndex].furHex
          : '#dc7338';
      c.fillStyle = hex;
      c.beginPath();
      c.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      c.fill();
    }
  }

  /**
   * 绘制 4x3 npc-heads-felt.webp 十二动物小镇街坊羊毛毡头像（支持无图环境矢量兜底）
   */
  public drawNpcHead(c: CanvasRenderingContext2D, npcId: NpcId, cx: number, cy: number, size: number): void {
    const spec = NPC_RESIDENTS_CATALOG[npcId] ?? NPC_RESIDENTS_CATALOG.npc_otter;
    const atlas = this.assets.npcHeads;
    if (atlas) {
      const cw = atlas.width / 4;
      const ch = atlas.height / 3;
      const col = spec.headIndex % 4;
      const row = Math.min(2, Math.floor(spec.headIndex / 4));
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, cx - size / 2, cy - size / 2, size, size);
      c.restore();
    } else {
      c.save();
      c.fillStyle = spec.furHex;
      c.beginPath();
      c.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = spec.accentHex;
      c.lineWidth = 2;
      c.stroke();
      c.restore();
    }
  }

  /**
   * 封面远景山谷上空飘动纸艺飞鸟或星夜山谷微闪星辉
   */
  public drawCoverClouds(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    mood: TimeMood,
    clockSec: number,
    reducedMotion: boolean
  ): void {
    c.save();
    if (mood === 'night') {
      for (let i = 0; i < 18; i++) {
        const sx = (((i * 61 + 17) % 94) / 100) * w + 0.03 * w;
        const sy = (((i * 37 + 7) % 24) / 100) * h + 0.02 * h;
        const tw = reducedMotion ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(clockSec * 1.4 + i * 1.9));
        c.fillStyle = `rgba(255, 248, 218, ${(0.82 * tw).toFixed(3)})`;
        c.beginPath();
        c.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const progress = reducedMotion ? 0.25 + i * 0.2 : ((clockSec * 0.032 + i * 0.31) % 1.2) - 0.1;
        const bx = progress * w;
        const by = h * (0.16 + i * 0.032) + (reducedMotion ? 0 : Math.sin(clockSec * 1.5 + i) * 3);
        const wing = reducedMotion ? 2.5 : 1.5 + Math.sin(clockSec * 5.2 + i * 2) * 2.2;
        c.strokeStyle = 'rgba(72, 62, 48, 0.36)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(bx - 5, by - wing);
        c.quadraticCurveTo(bx - 2, by - wing - 2, bx, by);
        c.quadraticCurveTo(bx + 2, by - wing - 2, bx + 5, by - wing);
        c.stroke();
      }
    }
    c.restore();
  }

  /**
   * 绘制 4x3 craft-icons.webp 手作实物图标（饭团、随身小物与船舱行李）
   */
  public drawCraftIcon(
    c: CanvasRenderingContext2D,
    iconIndex: number,
    cx: number,
    cy: number,
    size: number
  ): void {
    const atlas = this.assets.craftIcons;
    if (atlas) {
      const cw = atlas.width / 4;
      const ch = atlas.height / 3;
      const col = iconIndex % 4;
      const row = Math.floor(iconIndex / 4);
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, cx - size / 2, cy - size / 2, size, size);
      c.restore();
    } else {
      c.fillStyle = '#c88c4e';
      c.beginPath();
      c.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
      c.fill();
    }
  }

  public drawPawStamp(c: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.18);
    c.scale(scale, scale);
    c.strokeStyle = 'rgba(200, 75, 49, 0.85)';
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(0, 0, 18, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(200, 75, 49, 0.85)';
    c.beginPath();
    ovalArc(c, 0, 3, 5.5, 4, 0, 0, Math.PI * 2);
    c.fill();
    for(const [x,y] of [[-6,-3],[0,-6],[6,-3]]){
      c.beginPath();c.arc(x,y,2.1,0,Math.PI*2);c.fill();
    }
    c.restore();
  }

  public drawCourtyardProp(
    c: CanvasRenderingContext2D,
    propIndex: number,
    cx: number,
    cy: number,
    size: number,
    flipX = false,
    framedPhotoId?: string | null,
    tintHex?: string,
    polished = false,
    decorId?: string
  ): void {
    const atlas = this.assets.courtyardProps;
    c.save();
    c.translate(cx, cy);
    if (polished) {
      const glow = c.createRadialGradient(0, -size * 0.06, size * 0.08, 0, -size * 0.06, size * 0.48);
      glow.addColorStop(0, 'rgba(255, 224, 132, 0.55)');
      glow.addColorStop(1, 'rgba(255, 224, 132, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, -size * 0.06, size * 0.48, 0, Math.PI * 2);
      c.fill();
    }
    // 接地柔影
    c.fillStyle = propIndex===1 ? 'transparent' : 'rgba(28, 20, 12, 0.26)';
    c.beginPath();
    ovalArc(c, 0, size * 0.37, size * 0.31, size * 0.095, 0, 0, Math.PI * 2);
    c.fill();

    if (flipX) c.scale(-1, 1);
    if (decorId==='decor_ribbon_flag') {
      c.scale(size/64,size/64);
      c.lineCap='round';c.strokeStyle='#78543b';c.lineWidth=3.5;
      c.beginPath();c.moveTo(-12,23);c.lineTo(-15,-24);c.stroke();
      c.beginPath();c.moveTo(-14,-21);c.bezierCurveTo(-3,-26,6,-16,20,-21);
      c.lineTo(13,-12);c.lineTo(20,-6);c.bezierCurveTo(6,0,-1,-12,-13,-7);c.closePath();
      c.fillStyle='#c98b58';c.fill();c.strokeStyle='#9e6946';c.lineWidth=1;c.stroke();
      c.strokeStyle='#efd4a2';c.setLineDash([2,2]);c.beginPath();
      c.moveTo(-11,-18);c.bezierCurveTo(1,-21,8,-14,16,-18);c.stroke();
    } else if (decorId==='decor_straw_mat') {
      c.scale(size/64,size/64);c.translate(0,10);c.scale(1,.55);
      c.fillStyle='#a88453';c.beginPath();c.arc(0,0,25,0,Math.PI*2);c.fill();
      for(let r=2;r<25;r+=3){
        c.lineWidth=2;c.strokeStyle='#d5b57a';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
        c.lineWidth=1;c.strokeStyle='#886a42';c.setLineDash([1,4]);c.stroke();c.setLineDash([]);
      }
    } else if (atlas) {
      const cw = atlas.width / 3;
      const ch = atlas.height / 2;
      const col = propIndex % 3;
      const row = Math.floor(propIndex / 3);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, -size / 2, -size * 0.54, size, size);
      if (tintHex) {
        c.fillStyle = tintHex;
        c.globalAlpha = 0.26;
        c.beginPath();
        c.arc(0, -size * 0.08, size * 0.28, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }
    } else {
      c.fillStyle = tintHex ?? '#c89b68';
      c.beginPath();
      c.arc(0, 0, size * 0.26, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 若是木夹照片底座且已有指定照片，用暖米相纸框贴合覆盖卡片区域
    if (propIndex === 0 && framedPhotoId) {
      const mw = size * 0.62;
      const mh = size * 0.45;
      const fx = cx - mw / 2;
      const fy = cy - size * 0.46;
      c.save();
      roundPillPath(c, { x: fx - 2.5, y: fy - 2.5, w: mw + 5, h: mh + 5 }, 3.5);
      c.fillStyle = '#f5ead6';
      c.fill();
      c.strokeStyle = '#b99f79';
      c.lineWidth = 1.0;
      c.stroke();
      c.restore();
      this.drawPhotoOrIllust(c, { x: fx, y: fy, w: mw, h: mh }, framedPhotoId, null);
    }
  }

  public drawPhotoOrIllust(
    c: CanvasRenderingContext2D,
    r: Rect,
    photoId: string | null,
    illustId: string | null,
    preserveAspect = false
  ): void {
    c.save();
    cutRectPath(c, r, 6);
    c.clip();
    c.fillStyle = '#e7dfd0';
    c.fillRect(r.x, r.y, r.w, r.h);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';

    if (illustId && ILLUSTRATIONS[illustId]) {
      const img = this.assets[ILLUSTRATIONS[illustId].assetKey];
      if (img) {
        const sc = Math.max(r.w / img.width, r.h / img.height);
        const dw = img.width * sc;
        const dh = img.height * sc;
        c.drawImage(img, r.x + (r.w - dw) / 2, r.y + (r.h - dh) / 2, dw, dh);
      }
    } else if (photoId && ALL_PHOTOS[photoId]) {
      const spec = ALL_PHOTOS[photoId];
      const srcImg = this.assets[spec.sourceAsset];
      if (srcImg) {
        const sx = spec.cropNorm.x * srcImg.width;
        const sy = spec.cropNorm.y * srcImg.height;
        const sw = spec.cropNorm.w * srcImg.width;
        const sh = spec.cropNorm.h * srcImg.height;
        const scale = Math.max(r.w / sw, r.h / sh);
        const cropW = preserveAspect ? r.w / scale : sw;
        const cropH = preserveAspect ? r.h / scale : sh;
        c.drawImage(srcImg, sx+(sw-cropW)/2, sy+(sh-cropH)/2, cropW, cropH, r.x, r.y, r.w, r.h);
      }
    }
    c.restore();

    c.save();
    cutRectPath(c, r, 6);
    c.strokeStyle = 'rgba(136, 114, 84, 0.55)';
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
  }

  /**
   * 绘制船舱经纬草编装货垫单格（取代简单纯色方块与文字）
   */
  public drawWovenMatCell(c: CanvasRenderingContext2D, r: Rect): void {
    c.save();
    roundPillPath(c, r, 7);
    c.clip();
    c.fillStyle = '#efe2c2';
    c.fillRect(r.x, r.y, r.w, r.h);

    // 经纬草编斜织纹
    c.strokeStyle = 'rgba(176, 152, 108, 0.28)';
    c.lineWidth = 1.5;
    for (let x = r.x + 6; x < r.x + r.w; x += 8) {
      c.beginPath();
      c.moveTo(x, r.y + 4);
      c.lineTo(x, r.y + r.h - 4);
      c.stroke();
    }
    c.strokeStyle = 'rgba(196, 174, 130, 0.24)';
    for (let y = r.y + 6; y < r.y + r.h; y += 8) {
      c.beginPath();
      c.moveTo(r.x + 4, y);
      c.lineTo(r.x + r.w - 4, y);
      c.stroke();
    }

    // 稻草收边线框
    roundPillPath(c, { x: r.x + 1.5, y: r.y + 1.5, w: r.w - 3, h: r.h - 3 }, 6);
    c.strokeStyle = '#bfa678';
    c.lineWidth = 1.8;
    c.stroke();
    c.setLineDash([3, 3]);
    roundPillPath(c, { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h - 8 }, 4);
    c.strokeStyle = 'rgba(148, 124, 82, 0.45)';
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  }

  /**
   * 绘制横跨 1 格或 2 格的船舱实物行李块（带连体木框、缝线与手作器物图标）
   */
  public drawCargoPieceOnBoard(
    c: CanvasRenderingContext2D,
    spec: PuzzlePieceSpec,
    placed: PlacedPiece,
    cellSize: number,
    boardX: number,
    boardY: number
  ): void {
    const cells = getOccupiedCells(spec, placed);
    if (cells.length === 0) return;
    const minR = Math.min(...cells.map((cl) => cl.r));
    const maxR = Math.max(...cells.map((cl) => cl.r));
    const minC = Math.min(...cells.map((cl) => cl.c));
    const maxC = Math.max(...cells.map((cl) => cl.c));

    const rect: Rect = {
      x: boardX + minC * cellSize + 3,
      y: boardY + minR * cellSize + 3,
      w: (maxC - minC + 1) * cellSize - 6,
      h: (maxR - minR + 1) * cellSize - 6,
    };

    this.drawBadge(c, rect, {
      materialIdx: 4,
      tint: spec.colorHex,
      tintAlpha: 0.78,
      edgeHex: spec.edgeHex,
      stitchHex: 'rgba(255, 248, 232, 0.55)',
      radius: 9,
      shadow: true,
    });

    const iconSize = Math.round(Math.min(rect.w, rect.h) * 0.84);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (spec.craftIconIndex !== undefined) {
      this.drawCraftIcon(c, spec.craftIconIndex, cx, cy, iconSize);
    } else {
      paintText(c, spec.name.slice(0, 2), cx, cy, 11.5, '#fffaf0', 'center', 700);
    }
  }

  /**
   * 绘制 400x400 高清实时受光羊毛毡猫咪 + 双层柔和接触地面阴影
   */
  /**
   * 雾松挂灯小游戏 · 轮廓与纹样鲜明的纸灯笼手绘原语
   */
  public drawLanternItem(
    c: CanvasRenderingContext2D,
    spec: LanternDesignSpec,
    cx: number,
    cy: number,
    size: number,
    lit = true
  ): void {
    c.save();
    c.translate(cx, cy);
    const r = size * 0.34;
    if (lit) {
      const halo = c.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.45);
      halo.addColorStop(0, 'rgba(255, 226, 152, 0.55)');
      halo.addColorStop(1, 'rgba(255, 226, 152, 0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      c.fill();
    }

    // 提绳与上下木帽
    c.strokeStyle = '#5c4129';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -r * 1.25);
    c.lineTo(0, -r * 0.9);
    c.stroke();

    // 灯体（6 种截然不同外形轮廓）
    c.fillStyle = spec.bodyHex;
    c.strokeStyle = '#4f3723';
    c.lineWidth = 1.6;
    c.beginPath();
    if (spec.shape === 'round') {
      ovalArc(c, 0, 0, r * 0.98, r * 0.84, 0, 0, Math.PI * 2);
    } else if (spec.shape === 'tall') {
      roundPillPath(c, { x: -r * 0.62, y: -r * 0.94, w: r * 1.24, h: r * 1.88 }, r * 0.45);
    } else if (spec.shape === 'gourd') {
      c.arc(0, -r * 0.36, r * 0.54, 0, Math.PI * 2);
      c.arc(0, r * 0.38, r * 0.72, 0, Math.PI * 2);
    } else if (spec.shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(ang) * r * 0.92;
        const py = Math.sin(ang) * r * 0.96;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    } else if (spec.shape === 'lotus') {
      c.moveTo(0, -r * 0.95);
      c.quadraticCurveTo(r * 1.05, -r * 0.15, r * 0.68, r * 0.85);
      c.lineTo(-r * 0.68, r * 0.85);
      c.quadraticCurveTo(-r * 1.05, -r * 0.15, 0, -r * 0.95);
    } else {
      c.moveTo(0, -r * 1.02);
      c.lineTo(r * 0.88, 0);
      c.lineTo(0, r * 1.02);
      c.lineTo(-r * 0.88, 0);
      c.closePath();
    }
    c.fill();
    c.stroke();

    // 清晰高对比几何纹样（不依赖颜色辨识）
    c.strokeStyle = spec.accentHex;
    c.fillStyle = spec.accentHex;
    c.lineWidth = 2.0;
    if (spec.pattern === 'stripe') {
      for (const ox of [-r * 0.36, 0, r * 0.36]) {
        c.beginPath();
        c.moveTo(ox, -r * 0.74);
        c.lineTo(ox, r * 0.74);
        c.stroke();
      }
    } else if (spec.pattern === 'plum') {
      for (const [px, py] of [[-r * 0.25, -r * 0.28], [r * 0.26, 0], [-r * 0.12, r * 0.36]]) {
        c.beginPath();
        c.arc(px, py, r * 0.17, 0, Math.PI * 2);
        c.fill();
      }
    } else if (spec.pattern === 'wave') {
      for (const oy of [-r * 0.35, r * 0.38]) {
        c.beginPath();
        c.moveTo(-r * 0.42, oy);
        c.quadraticCurveTo(0, oy - r * 0.18, r * 0.42, oy);
        c.stroke();
      }
    } else if (spec.pattern === 'star') {
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i;
        const rad = i % 2 === 0 ? r * 0.42 : r * 0.16;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
    } else if (spec.pattern === 'leaf') {
      c.beginPath();
      c.moveTo(0, -r * 0.48);
      c.lineTo(0, r * 0.56);
      c.moveTo(0, -r * 0.1);
      c.lineTo(-r * 0.34, r * 0.2);
      c.moveTo(0, -r * 0.1);
      c.lineTo(r * 0.34, r * 0.2);
      c.stroke();
    } else {
      c.strokeRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
    }

    // 底部红穗
    c.fillStyle = '#c84b31';
    c.fillRect(-r * 0.36, r * 0.85, r * 0.72, r * 0.18);
    c.fillRect(-1.5, r * 1.03, 3, r * 0.35);
    c.restore();
  }

  /**
   * 星坡观星图小游戏 · 黄铜星座盘绘制原语
   */
  public drawStarChart(
    c: CanvasRenderingContext2D,
    graph: StarGraphSpec,
    r: Rect,
    highlighted = false
  ): void {
    c.save();
    roundPillPath(c, r, 10);
    c.fillStyle = highlighted ? '#27435c' : '#1b2c3e';
    c.fill();
    c.strokeStyle = highlighted ? '#ffd56b' : '#738fa3';
    c.lineWidth = highlighted ? 2.2 : 1.2;
    c.stroke();

    const pad = Math.min(r.w, r.h) * 0.12;
    const iw = r.w - pad * 2;
    const ih = r.h - pad * 2;
    const ox = r.x + pad;
    const oy = r.y + pad;

    c.strokeStyle = 'rgba(255, 224, 152, 0.78)';
    c.lineWidth = 1.8;
    for (const [a, b] of graph.edges) {
      const na = graph.nodes[a];
      const nb = graph.nodes[b];
      if (!na || !nb) continue;
      c.beginPath();
      c.moveTo(ox + na.x * iw, oy + na.y * ih);
      c.lineTo(ox + nb.x * iw, oy + nb.y * ih);
      c.stroke();
    }

    for (const n of graph.nodes) {
      const sx = ox + n.x * iw;
      const sy = oy + n.y * ih;
      c.fillStyle = '#fff5cf';
      c.beginPath();
      c.arc(sx, sy, 3.6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ffb84d';
      c.lineWidth = 1.1;
      c.stroke();
    }
    c.restore();
  }

  private paintSingleCatPoseToSurface(
    surf: { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D },
    atlas: HTMLImageElement,
    catId: CatId,
    poseIndex: number,
    moodCfg: MoodVisualConfig,
    lampDir: { dx: number; dy: number; hasLit: boolean },
    silhouette: boolean
  ): void {
    const bufSize = 400;
    const SIX_CELL_IDX: Partial<Record<CatId, number>> = {
      huahua: 0,
      ali: 1,
      tuantuan: 2,
      diandian: 3,
      yindou: 4,
      nuonuo: 5,
    };
    const isActionPair = catId === 'xiaoju' || catId === 'momo';
    const sc = surf.ctx;
    const sx = isActionPair
      ? Math.max(0, Math.min(3, poseIndex)) * (atlas.width / 4)
      : ((SIX_CELL_IDX[catId] ?? 0) % 3) * (atlas.width / 3);
    const sy = isActionPair ? 0 : Math.floor((SIX_CELL_IDX[catId] ?? 0) / 3) * (atlas.height / 2);
    const cw = isActionPair ? atlas.width / 4 : atlas.width / 3;
    const ch = isActionPair ? atlas.height : atlas.height / 2;
    sc.clearRect(0, 0, bufSize, bufSize);
    sc.imageSmoothingEnabled = true;
    sc.imageSmoothingQuality = 'high';
    sc.globalCompositeOperation = 'source-over';
    sc.globalAlpha = 1;
    // 对 6 只伴侣猫奇数姿态启用柔和水平镜像微侧身，确保全 8 猫均有双帧渐变转姿表现
    if (!isActionPair && poseIndex % 2 === 1) {
      sc.save();
      sc.translate(bufSize, 0);
      sc.scale(-1, 1);
      sc.drawImage(atlas, sx, sy, cw, ch, 0, 0, bufSize, bufSize);
      sc.restore();
    } else {
      sc.drawImage(atlas, sx, sy, cw, ch, 0, 0, bufSize, bufSize);
    }

    if (silhouette) {
      sc.save();
      sc.globalCompositeOperation = 'source-atop';
      sc.fillStyle = '#735f4d';
      sc.fillRect(0, 0, bufSize, bufSize);
      sc.restore();
    } else {
      if (moodCfg.catShadeAlpha > 0.01) {
        sc.save();
        sc.globalCompositeOperation = 'source-atop';
        sc.globalAlpha = moodCfg.catShadeAlpha;
        sc.fillStyle = moodCfg.catShadeHex;
        sc.fillRect(0, 0, bufSize, bufSize);
        sc.restore();
      }
      if (lampDir.hasLit && moodCfg.catRimAlpha > 0.02) {
        sc.save();
        sc.globalCompositeOperation = 'source-atop';
        const rim = sc.createLinearGradient(
          200 + lampDir.dx * 190,
          200 + lampDir.dy * 190,
          200 - lampDir.dx * 140,
          200 - lampDir.dy * 140
        );
        rim.addColorStop(0, `rgba(255, 208, 126, ${(0.56 * moodCfg.catRimAlpha).toFixed(3)})`);
        rim.addColorStop(0.45, `rgba(246, 168, 78, ${(0.18 * moodCfg.catRimAlpha).toFixed(3)})`);
        rim.addColorStop(1, 'rgba(246, 168, 78, 0)');
        sc.fillStyle = rim;
        sc.fillRect(0, 0, bufSize, bufSize);
        sc.restore();
      }
    }
    sc.save();
    sc.globalCompositeOperation = 'source-atop';
    const footAO = sc.createLinearGradient(0, 340, 0, bufSize);
    footAO.addColorStop(0, 'rgba(30, 22, 14, 0)');
    footAO.addColorStop(1, 'rgba(30, 22, 14, 0.20)');
    sc.fillStyle = footAO;
    sc.fillRect(0, 340, bufSize, 60);
    sc.restore();
  }

  public drawRelitCat(
    c: CanvasRenderingContext2D,
    catId: CatId,
    poseIndex: number,
    footX: number,
    footY: number,
    size: number,
    bounce: number,
    clockSec: number,
    reducedMotion: boolean,
    moodCfg: MoodVisualConfig,
    lampDir: { dx: number; dy: number; hasLit: boolean },
    silhouette = false,
    prevPoseInfo?: { poseIndex: number; blend: number }
  ): Rect {
    // 贴地顺毛受抚曲线：脚底零腾空乱跳，柔顺下伏蹭手 + 微歪头弹性回弹
    const petProgress = Math.max(0, Math.min(1, 1 - bounce));
    const petActive = !reducedMotion && bounce > 0.005;
    const petCrouch = petActive ? Math.sin(bounce * Math.PI) : 0;
    const squashX = petActive ? 1 + petCrouch * 0.068 : 1;
    const squashY = petActive ? 1 - petCrouch * 0.085 : 1;
    const headTilt = petActive ? Math.sin(bounce * Math.PI * 2) * bounce * 0.042 : 0;
    const breathe = reducedMotion ? 0 : Math.sin(clockSec * 2.1) * 0.012;
    const blend = prevPoseInfo ? Math.max(0, Math.min(1, prevPoseInfo.blend)) : 1;
    const turnSqueeze = blend < 1 && !reducedMotion ? 1 - Math.sin(blend * Math.PI) * 0.055 : 1;

    c.save();
    c.translate(footX, footY);

    // 柔和接地漫反射投影 + 脚底环境遮蔽 AO（永远稳稳贴地）
    const castOx = -lampDir.dx * 5;
    const castOy = 2 - lampDir.dy * 2;
    const outerShadow = c.createRadialGradient(castOx, castOy, size * 0.06, castOx, castOy, size * 0.44 * squashX);
    outerShadow.addColorStop(0, 'rgba(38, 28, 18, 0.30)');
    outerShadow.addColorStop(0.55, 'rgba(38, 28, 18, 0.14)');
    outerShadow.addColorStop(1, 'rgba(38, 28, 18, 0)');
    c.save();
    c.scale(1, 0.34);
    c.fillStyle = outerShadow;
    c.beginPath();
    c.arc(castOx, castOy * 2.4, size * 0.44 * squashX, 0, Math.PI * 2);
    c.fill();
    c.restore();

    const aoShadow = c.createRadialGradient(0, 0, size * 0.03, 0, 0, size * 0.28 * squashX);
    aoShadow.addColorStop(0, 'rgba(26, 18, 10, 0.40)');
    aoShadow.addColorStop(1, 'rgba(26, 18, 10, 0)');
    c.save();
    c.scale(1, 0.26);
    c.fillStyle = aoShadow;
    c.beginPath();
    c.arc(0, 0, size * 0.28 * squashX, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.rotate(headTilt);
    c.scale(squashX * turnSqueeze, squashY + breathe);

    const atlas =
      catId === 'xiaoju'
        ? this.assets.orangeActions
        : catId === 'momo'
          ? this.assets.blackActions
          : this.assets.sixCompanions;

    if (atlas) {
      const bufSize = 400;
      if (!this.catLitSurface) this.catLitSurface = this.makeSurface(bufSize, bufSize);
      this.paintSingleCatPoseToSurface(this.catLitSurface, atlas, catId, poseIndex, moodCfg, lampDir, silhouette);

      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      const baseAlpha = silhouette ? 0.78 : 1;

      if (prevPoseInfo && blend < 0.99 && prevPoseInfo.poseIndex !== poseIndex) {
        if (!this.catBlendSurface) this.catBlendSurface = this.makeSurface(bufSize, bufSize);
        this.paintSingleCatPoseToSurface(
          this.catBlendSurface,
          atlas,
          catId,
          prevPoseInfo.poseIndex,
          moodCfg,
          lampDir,
          silhouette
        );
        // 三次平滑缓动 + 等功率余弦/正弦混合：确保双离屏叠化全程实心不虚透
        const smoothT = blend * blend * (3 - 2 * blend);
        const alphaOld = baseAlpha * Math.cos(smoothT * Math.PI * 0.5);
        const alphaNew = baseAlpha * Math.sin(smoothT * Math.PI * 0.5);
        c.globalAlpha = alphaOld;
        c.drawImage(this.catBlendSurface.image, -size / 2, -size * 0.94, size, size);
        c.globalAlpha = alphaNew;
        c.drawImage(this.catLitSurface.image, -size / 2, -size * 0.94, size, size);
        c.globalAlpha = 1;
      } else {
        c.globalAlpha = baseAlpha;
        c.drawImage(this.catLitSurface.image, -size / 2, -size * 0.94, size, size);
        c.globalAlpha = 1;
      }
    } else {
      c.fillStyle = silhouette ? '#735f4d' : CAT_PROFILES[catId].furHex;
      c.save();
      c.translate(0, -size * 0.35);
      c.scale(1, 0.86);
      c.beginPath();
      c.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();

    // 轻抚受抚微光爱心（随进度缓缓上浮渐隐）
    if (petActive && bounce > 0.08) {
      const hAlpha = Math.sin(bounce * Math.PI);
      const rise = petProgress * 22;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, hAlpha));
      paintText(c, '♥', footX + size * 0.22, footY - size * 0.86 - rise, 14, '#e05b3f', 'center', 700);
      if (bounce < 0.82) {
        paintText(c, '♥', footX - size * 0.20, footY - size * 0.76 - rise * 1.15, 11, '#f08b5c', 'center', 700);
      }
      c.restore();
    }

    const hw = Math.max(48, size * 0.88);
    const hh = Math.max(48, size * 0.92);
    return { x: footX - hw / 2, y: footY - hh * 0.88, w: hw, h: hh };
  }
}
