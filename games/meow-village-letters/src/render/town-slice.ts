import { ovalArc } from './paths.ts';
import {
  CATS,
  LETTERS,
  MOOD_LABELS,
  getActiveTown,
  getCameraTarget,
  getFocusedSpot,
  getReplyKey,
  type CatId,
  type HudLayout,
  type Rect,
  type SliceState,
  type TimeMood,
} from '../core/slice.ts';
import type { SliceAssets } from '../platform/assets.ts';

export interface Hotspot {
  kind: 'spot' | 'cat' | 'lantern' | 'prop' | 'water' | 'track';
  id: string;
  rect: Rect;
  normX: number;
  normY: number;
}

export interface RenderOutput {
  hotspots: Hotspot[];
  spotPills: Array<{ id: string; rect: Rect }>;
}

interface MoodStyle {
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

const MOOD_STYLES: Record<TimeMood, MoodStyle> = {
  day: {
    multiplyHex: null,
    multiplyAlpha: 0,
    dawnMistAlpha: 0,
    sunBeamAlpha: 0.14,
    glowStrength: 0.28,
    topInk: '#fffaf0',
    subInk: 'rgba(255, 248, 232, 0.92)',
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
    subInk: 'rgba(255, 248, 236, 0.92)',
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
    subInk: 'rgba(222, 234, 245, 0.92)',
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function roundPill(c: CanvasRenderingContext2D, r: Rect, radius: number): void {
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

function cutPaperRect(c: CanvasRenderingContext2D, r: Rect, corner = 7): void {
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

function drawText(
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

function wrapLines(
  c: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number
): string[] {
  c.font = `400 ${fontSize}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`;
  const chars = Array.from(text);
  const noLineStart = new Set(['，', '。', '、', '」', '』', '！', '？', '；', '：', '…']);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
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

export interface SurfaceMaker {
  (w: number, h: number): { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
}

export class TownSliceRenderer {
  private assets: SliceAssets;
  private makeSurface: SurfaceMaker;
  private camX = 0.5;
  private camY = 0.5;
  private camZoom = 1;
  private moodBlend = 1;
  private prevMood: TimeMood = 'day';
  private curMood: TimeMood = 'day';
  private pressedBtnId: string | null = null;
  private btnPressScale: Record<string, number> = {};
  private materialTiles = new Map<number, CanvasPattern>();
  private fallbackPaperPattern: CanvasPattern | null = null;
  // 离屏小画布：专门做猫精灵与场景实时光照（环境压暗 + 最近暖灯轮廓光）的像素级融合
  private catLitSurface: { image: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;

  constructor(makeSurface: SurfaceMaker, assets: SliceAssets = {}) {
    this.makeSurface = makeSurface;
    this.assets = assets;
  }

  setAssets(assets: SliceAssets): void {
    this.assets = assets;
  }

  setPressedButton(id: string | null): void {
    this.pressedBtnId = id;
  }

  private getMaterialPattern(c: CanvasRenderingContext2D, index: number): CanvasPattern | null {
    const mat = this.assets.materials;
    if (!mat) return this.ensureFallbackTexture(c);
    const cached = this.materialTiles.get(index);
    if (cached) return cached;

    const cw = mat.width / 4;
    const ch = mat.height / 2;
    const size = 96;
    const surf = this.makeSurface(size, size);
    const sc = surf.ctx;
    sc.drawImage(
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

  private ensureFallbackTexture(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.fallbackPaperPattern) return this.fallbackPaperPattern;
    const tile = this.makeSurface(128, 128);
    const tc = tile.ctx;
    tc.fillStyle = '#f4eee0';
    tc.fillRect(0, 0, 128, 128);
    this.fallbackPaperPattern = ctx.createPattern(tile.image, 'repeat');
    return this.fallbackPaperPattern;
  }

  stepVisuals(state: SliceState, dtSeconds: number): boolean {
    const dt = Math.max(0, Math.min(0.1, dtSeconds));
    let anim = false;

    const targetCam = getCameraTarget(state);
    if (state.reducedMotion) {
      this.camX = targetCam.x;
      this.camY = targetCam.y;
      this.camZoom = targetCam.zoom;
    } else {
      const k = 1 - Math.exp(-8.5 * dt);
      if (
        Math.abs(this.camX - targetCam.x) > 0.001 ||
        Math.abs(this.camY - targetCam.y) > 0.001 ||
        Math.abs(this.camZoom - targetCam.zoom) > 0.001
      ) {
        this.camX = lerp(this.camX, targetCam.x, k);
        this.camY = lerp(this.camY, targetCam.y, k);
        this.camZoom = lerp(this.camZoom, targetCam.zoom, k);
        anim = true;
      } else {
        this.camX = targetCam.x;
        this.camY = targetCam.y;
        this.camZoom = targetCam.zoom;
      }
    }

    if (this.curMood !== state.mood) {
      this.prevMood = this.curMood;
      this.curMood = state.mood;
      this.moodBlend = state.reducedMotion ? 1 : 0;
    }
    if (this.moodBlend < 1) {
      this.moodBlend = state.reducedMotion ? 1 : Math.min(1, this.moodBlend + dt * 2.5);
      if (this.moodBlend < 1) anim = true;
    }

    const ids = ['cat', 'mute', 'motion', 'town', 'mood', 'letter', 'opt0', 'opt1', 'close'];
    for (const id of ids) {
      const targetScale = this.pressedBtnId === id ? 0.93 : 1;
      const cur = this.btnPressScale[id] ?? 1;
      if (state.reducedMotion) {
        this.btnPressScale[id] = targetScale;
      } else if (Math.abs(cur - targetScale) > 0.002) {
        this.btnPressScale[id] = lerp(cur, targetScale, 1 - Math.exp(-18 * dt));
        anim = true;
      } else {
        this.btnPressScale[id] = targetScale;
      }
    }
    return anim;
  }

  private drawWarmGlow(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    intensity: number,
    kind: 'lantern' | 'casement' | 'hearth'
  ): void {
    if (intensity <= 0.02) return;
    c.save();
    c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(x, y, radius * 0.06, x, y, radius);
    if (kind === 'hearth') {
      g.addColorStop(0, `rgba(255, 200, 122, ${(0.75 * intensity).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(240, 118, 56, ${(0.34 * intensity).toFixed(3)})`);
    } else {
      g.addColorStop(0, `rgba(255, 224, 148, ${(0.70 * intensity).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(244, 166, 78, ${(0.30 * intensity).toFixed(3)})`);
    }
    g.addColorStop(1, 'rgba(244, 166, 78, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /**
   * 任天堂手作缝线厚纸徽章 / 按钮：
   * 去掉冷冰冰的工具 App 细实线描边，改用 3px 厚纸底缘 + 真实压纹纤维纸面 + 内圈细腻虚线针脚
   */
  private drawCraftBadge(
    c: CanvasRenderingContext2D,
    r: Rect,
    options: {
      materialIdx: number;
      tint?: string;
      tintAlpha?: number;
      edgeHex: string;
      stitchHex: string;
      radius: number;
      cutCorner?: boolean;
      scale?: number;
      shadow?: boolean;
      insetStitch?: boolean;
    }
  ): void {
    const scale = options.scale ?? 1;
    const isPressed = scale < 0.97;
    const depth = isPressed ? 1.2 : 3.2;

    c.save();
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.translate(-cx, -cy);

    const trace = (rect: Rect, rad = options.radius) => {
      if (options.cutCorner) cutPaperRect(c, rect, rad);
      else roundPill(c, rect, rad);
    };

    // 柔和落影
    if (options.shadow !== false) {
      trace({ x: r.x, y: r.y + depth + 2.5, w: r.w, h: r.h });
      c.fillStyle = 'rgba(22, 18, 14, 0.22)';
      c.fill();
    }

    // 手作厚纸板/毛毡底缘（按下时压扁，产生任天堂实体按键手感）
    trace({ x: r.x, y: r.y + depth, w: r.w, h: r.h });
    c.fillStyle = options.edgeHex;
    c.fill();

    // 表层纤维纸面
    trace(r);
    c.save();
    c.clip();
    const pat = this.getMaterialPattern(c, options.materialIdx);
    if (pat) {
      c.fillStyle = pat;
      c.fillRect(r.x, r.y, r.w, r.h);
    } else {
      c.fillStyle = '#faf3e4';
      c.fillRect(r.x, r.y, r.w, r.h);
    }
    if (options.tint) {
      c.globalAlpha = options.tintAlpha ?? 0.7;
      c.fillStyle = options.tint;
      c.fillRect(r.x, r.y, r.w, r.h);
    }
    // 顶部极轻自然受光高光边
    c.globalAlpha = 0.22;
    c.fillStyle = '#fffdf7';
    c.fillRect(r.x, r.y, r.w, 2.5);
    c.restore();

    // 内圈细腻手工虚线针脚（核心手作温度）
    if (options.insetStitch !== false) {
      c.save();
      c.setLineDash([3.5, 3]);
      c.strokeStyle = options.stitchHex;
      c.lineWidth = 1.05;
      const pad = 3.5;
      trace(
        { x: r.x + pad, y: r.y + pad, w: r.w - pad * 2, h: r.h - pad * 2 },
        Math.max(4, options.radius - pad)
      );
      c.stroke();
      c.restore();
    }

    c.restore();
  }

  /**
   * 彻底消除猫的“贴纸感”：
   * 1. 双层软硬复合接地投影（AO 接触暗核 + 顺光柔和漫反射投影）
   * 2. 在离屏精灵画布上用 source-atop 将实时环境色温与最近亮灯方向的暖金轮廓边光（Rim Light）直接融合到猫毛上！
   */
  private drawIntegratedCatSprite(
    c: CanvasRenderingContext2D,
    state: SliceState,
    footX: number,
    footY: number,
    size: number,
    clockSec: number,
    shadeHex: string,
    shadeAlpha: number,
    rimAlpha: number,
    nearestLampDir: { dx: number; dy: number; hasLit: boolean }
  ): Rect {
    const atlas = state.catId === 'xiaoju' ? this.assets.orangeActions : this.assets.blackActions;
    const bounce = state.catBounce;
    const jumpY = state.reducedMotion ? 0 : Math.sin(bounce * Math.PI) * bounce * 10;
    const squash = state.reducedMotion ? 1 : 1 + Math.sin(bounce * Math.PI * 2) * bounce * 0.09;
    const breathe = state.reducedMotion ? 0 : Math.sin(clockSec * 2.1) * 0.016;
    const sx = squash;
    const sy = 2 - squash + breathe;

    c.save();
    c.translate(footX, footY);

    // 1. 外圈柔和漫反射投影（随弹跳略微缩放淡化）
    const airFactor = Math.max(0.65, 1 - jumpY * 0.03);
    const castOx = -nearestLampDir.dx * 5;
    const castOy = 2 - nearestLampDir.dy * 2;
    const outerShadow = c.createRadialGradient(
      castOx,
      castOy,
      size * 0.08,
      castOx,
      castOy,
      size * 0.44 * airFactor
    );
    outerShadow.addColorStop(0, `rgba(34, 24, 16, ${(0.34 * airFactor).toFixed(3)})`);
    outerShadow.addColorStop(0.58, `rgba(34, 24, 16, ${(0.16 * airFactor).toFixed(3)})`);
    outerShadow.addColorStop(1, 'rgba(34, 24, 16, 0)');
    c.save();
    c.scale(1, 0.34);
    c.fillStyle = outerShadow;
    c.beginPath();
    c.arc(castOx, castOy * 2.5, size * 0.44 * airFactor, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 2. 内核贴地 AO 接触暗影（让猫爪真正压在木板/石板上）
    const aoShadow = c.createRadialGradient(0, 0, size * 0.04, 0, 0, size * 0.30 * airFactor);
    aoShadow.addColorStop(0, `rgba(28, 18, 10, ${(0.46 * airFactor).toFixed(3)})`);
    aoShadow.addColorStop(1, 'rgba(28, 18, 10, 0)');
    c.save();
    c.scale(1, 0.28);
    c.fillStyle = aoShadow;
    c.beginPath();
    c.arc(0, 0, size * 0.30 * airFactor, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 3. 在离屏画布上把猫精灵与实时环境光 + 最近灯笼的暖金轮廓边光融为一体
    c.translate(0, -jumpY);
    c.scale(sx, sy);

    if (atlas) {
      if (!this.catLitSurface) {
        this.catLitSurface = this.makeSurface(240, 240);
      }
      const sc = this.catLitSurface.ctx;
      const cw = atlas.width / 4;
      const ch = atlas.height;
      const col = Math.max(0, Math.min(3, state.catPoseIndex));

      sc.clearRect(0, 0, 240, 240);
      sc.globalCompositeOperation = 'source-over';
      sc.globalAlpha = 1;
      sc.drawImage(atlas, col * cw, 0, cw, ch, 0, 0, 240, 240);

      // 3a. 环境光染色（使猫在清晨薄雾与暮夜靛蓝中自然沉入场景色温）
      if (shadeAlpha > 0.01) {
        sc.save();
        sc.globalCompositeOperation = 'source-atop';
        sc.globalAlpha = shadeAlpha;
        sc.fillStyle = shadeHex;
        sc.fillRect(0, 0, 240, 240);
        sc.restore();
      }

      // 3b. 顺着最近亮灯方向洒在猫毛边缘的暖琥珀边光（Rim Light）
      if (nearestLampDir.hasLit && rimAlpha > 0.02) {
        sc.save();
        sc.globalCompositeOperation = 'source-atop';
        const gx0 = 120 + nearestLampDir.dx * 115;
        const gy0 = 120 + nearestLampDir.dy * 115;
        const gx1 = 120 - nearestLampDir.dx * 85;
        const gy1 = 120 - nearestLampDir.dy * 85;
        const rimGrad = sc.createLinearGradient(gx0, gy0, gx1, gy1);
        rimGrad.addColorStop(0, `rgba(255, 208, 126, ${(0.58 * rimAlpha).toFixed(3)})`);
        rimGrad.addColorStop(0.45, `rgba(246, 168, 78, ${(0.18 * rimAlpha).toFixed(3)})`);
        rimGrad.addColorStop(1, 'rgba(246, 168, 78, 0)');
        sc.fillStyle = rimGrad;
        sc.fillRect(0, 0, 240, 240);
        sc.restore();
      }

      // 3c. 底部极轻微环境反光阴影，消除底部边缘割裂感
      sc.save();
      sc.globalCompositeOperation = 'source-atop';
      const footAO = sc.createLinearGradient(0, 200, 0, 240);
      footAO.addColorStop(0, 'rgba(30, 22, 14, 0)');
      footAO.addColorStop(1, 'rgba(30, 22, 14, 0.24)');
      sc.fillStyle = footAO;
      sc.fillRect(0, 200, 240, 40);
      sc.restore();

      const drawY = -size * 0.965;
      c.drawImage(this.catLitSurface.image, -size / 2, drawY, size, size);
    } else {
      c.fillStyle = CATS[state.catId].furHex;
      c.beginPath();
      ovalArc(c, 0, -size * 0.35, size * 0.28, size * 0.24, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    const hitW = Math.max(48, size * 0.9);
    const hitH = Math.max(48, size * 0.95);
    return {
      x: footX - hitW / 2,
      y: footY - hitH * 0.9,
      w: hitW,
      h: hitH,
    };
  }

  private drawCatHeadBadge(c: CanvasRenderingContext2D, catId: CatId, cx: number, cy: number, size: number): void {
    const atlas = this.assets.catHeads;
    if (atlas) {
      const cell = atlas.width / 4;
      const idx = catId === 'xiaoju' ? 0 : 2;
      c.drawImage(atlas, idx * cell, 0, cell, cell, cx - size / 2, cy - size / 2, size, size);
    } else {
      c.fillStyle = CATS[catId].furHex;
      c.beginPath();
      c.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
      c.fill();
    }
  }

  /**
   * 打破“静态底图”的活度生命力层：
   * - 河湾镇：连续流淌的水光丝带、水獭木船周围随水呼吸的水线环、暮夜灯火在水面的摇曳倒影、热汤三缕白气
   * - 雾松镇：陶窑烟囱口升腾的毛毡质感圆烟团、暮夜松林间缓慢明灭的 5 颗微光萤火
   */
  private drawLivingWorldDetails(
    c: CanvasRenderingContext2D,
    state: SliceState,
    drawX: number,
    drawY: number,
    drawW: number,
    drawH: number,
    clockSec: number,
    glowStrength: number
  ): void {
    const town = getActiveTown(state);

    if (state.townId === 'riverbend') {
      // 1. 沿河湾连续流淌的柔光水波丝带
      c.save();
      c.lineCap = 'round';
      const streamLines: Array<[number, number, number, number]> = [
        [0.54, 0.14, 24, 0.0],
        [0.48, 0.21, 30, 0.22],
        [0.57, 0.27, 26, 0.45],
        [0.44, 0.32, 32, 0.68],
        [0.51, 0.38, 26, 0.85],
        [0.34, 0.43, 22, 0.33],
      ];
      for (const [nx, ny, len, phase] of streamLines) {
        const flow = state.reducedMotion ? 0.5 : (clockSec * 0.18 + phase) % 1;
        const alpha = Math.sin(flow * Math.PI) * (state.mood === 'night' ? 0.22 : 0.36);
        const x = drawX + (nx - flow * 0.045) * drawW;
        const y = drawY + (ny + flow * 0.055) * drawH;
        c.strokeStyle =
          state.mood === 'night'
            ? `rgba(156, 218, 232, ${alpha.toFixed(3)})`
            : `rgba(255, 252, 245, ${alpha.toFixed(3)})`;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x - len / 2, y);
        c.quadraticCurveTo(x, y - 2.5, x + len / 2, y + 1.5);
        c.stroke();
      }

      // 2. 水獭木船水线下的轻柔起伏水波环（让小船看起来真的泊在活水里）
      if (!state.reducedMotion) {
        const bx = drawX + 0.74 * drawW;
        const by = drawY + 0.765 * drawH;
        const wave = (clockSec * 0.35) % 1;
        const wa = Math.sin(wave * Math.PI) * 0.30;
        c.strokeStyle =
          state.mood === 'night'
            ? `rgba(170, 226, 236, ${wa.toFixed(3)})`
            : `rgba(255, 252, 244, ${wa.toFixed(3)})`;
        c.lineWidth = 1.4;
        c.beginPath();
        ovalArc(c, bx, by, 42 + wave * 12, 16 + wave * 5, -0.18, 0.1, Math.PI * 1.15);
        c.stroke();
      }

      // 3. 暮夜/清晨渡亭暖灯在河面的摇曳倒影光纹
      if (glowStrength > 0.35 && (state.lanterns['river-pavilion-left'] || state.lanterns['river-pavilion-right'])) {
        c.save();
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 4; i++) {
          const sway = state.reducedMotion ? 0 : Math.sin(clockSec * 2.2 + i * 1.4) * 4;
          const rx = drawX + 0.85 * drawW + sway;
          const ry = drawY + (0.58 + i * 0.032) * drawH;
          const rw = 16 - i * 2.2;
          c.fillStyle = `rgba(255, 194, 102, ${(0.22 * glowStrength * (1 - i * 0.18)).toFixed(3)})`;
          c.beginPath();
          ovalArc(c, rx, ry, rw, 2.6, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
      c.restore();

      // 4. 玩家点击水面产生的柔光涟漪
      for (const r of state.ripples) {
        const p = r.age / r.maxAge;
        const rx = drawX + r.x * drawW;
        const ry = drawY + r.y * drawH;
        const rad = 10 + p * 44;
        const alpha = (1 - p) * 0.80;
        c.save();
        c.strokeStyle =
          state.mood === 'night'
            ? `rgba(164, 226, 238, ${alpha.toFixed(3)})`
            : `rgba(255, 252, 244, ${alpha.toFixed(3)})`;
        c.lineWidth = 2;
        c.beginPath();
        ovalArc(c, rx, ry, rad, rad * 0.44, -0.15, 0, Math.PI * 2);
        c.stroke();
        if (p > 0.2) {
          c.strokeStyle = `rgba(255, 252, 244, ${(alpha * 0.5).toFixed(3)})`;
          c.lineWidth = 1.1;
          c.beginPath();
          ovalArc(c, rx, ry, rad * 0.58, rad * 0.26, -0.15, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      }
    }

    // 5. 热汤白气（河湾）或毛茸茸软烟团（雾松陶窑）
    if (!state.reducedMotion) {
      const sx = drawX + town.steamAnchor.x * drawW;
      const sy = drawY + town.steamAnchor.y * drawH;
      c.save();
      if (state.townId === 'mistsong') {
        // 陶窑烟囱口缓慢飘散的毛毡感圆软烟球
        for (let i = 0; i < 3; i++) {
          const phase = (clockSec * 0.28 + i * 0.33) % 1;
          const ox = Math.sin(phase * Math.PI * 2 + i) * 7 + phase * 6;
          const oy = -phase * 34;
          const rad = 5 + phase * 9;
          const alpha = Math.sin(phase * Math.PI) * 0.38;
          c.fillStyle = `rgba(250, 244, 234, ${alpha.toFixed(3)})`;
          c.beginPath();
          c.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2);
          c.fill();
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const phase = (clockSec * 0.48 + i * 0.33) % 1;
          const sway = Math.sin(phase * Math.PI * 2 + i) * 3.5;
          const alpha = Math.sin(phase * Math.PI) * 0.48;
          c.strokeStyle = `rgba(255, 250, 240, ${alpha.toFixed(3)})`;
          c.lineWidth = 1.7;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(sx + (i - 1) * 4, sy - phase * 18);
          c.quadraticCurveTo(sx + sway, sy - phase * 18 - 8, sx - sway * 0.5, sy - phase * 18 - 16);
          c.stroke();
        }
      }
      c.restore();
    }

    // 6. 暮夜微光萤火（至多 5 颗缓慢明灭游走，增添活气但不杂乱）
    if (!state.reducedMotion && glowStrength > 0.65) {
      c.save();
      c.globalCompositeOperation = 'screen';
      const fireflies: Array<[number, number, number]> = [
        [0.18, 0.36, 0.0],
        [0.42, 0.28, 1.3],
        [0.78, 0.52, 2.4],
        [0.32, 0.68, 3.8],
        [0.66, 0.64, 5.1],
      ];
      for (const [fx, fy, seed] of fireflies) {
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(clockSec * 1.6 + seed), 2);
        const x = drawX + (fx + Math.sin(clockSec * 0.45 + seed) * 0.025) * drawW;
        const y = drawY + (fy + Math.cos(clockSec * 0.38 + seed) * 0.02) * drawH;
        const g = c.createRadialGradient(x, y, 0.5, x, y, 8);
        g.addColorStop(0, `rgba(255, 236, 162, ${(0.85 * pulse * glowStrength).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 210, 110, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, 8, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  private drawPuffs(
    c: CanvasRenderingContext2D,
    drawX: number,
    drawY: number,
    drawW: number,
    drawH: number,
    state: SliceState
  ): void {
    for (const puff of state.puffs) {
      const p = puff.age / puff.maxAge;
      const x = drawX + puff.x * drawW;
      const y = drawY + puff.y * drawH - p * 36;
      const alpha = (1 - p) * 0.94;
      c.save();
      c.globalAlpha = alpha;
      if (puff.kind === 'heart') {
        c.fillStyle = '#d9583e';
        c.beginPath();
        c.arc(x - 4, y, 4.5, 0, Math.PI * 2);
        c.arc(x + 4, y, 4.5, 0, Math.PI * 2);
        c.moveTo(x - 8.5, y + 1);
        c.lineTo(x, y + 10);
        c.lineTo(x + 8.5, y + 1);
        c.fill();
      } else {
        c.fillStyle = '#fff9ed';
        c.beginPath();
        c.arc(x, y, 5 + p * 4, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  render(
    c: CanvasRenderingContext2D,
    layout: HudLayout,
    state: SliceState,
    clockSec: number
  ): RenderOutput {
    const { width: w, height: h } = layout.viewport;
    const town = getActiveTown(state);
    const hotspots: Hotspot[] = [];
    const spotPills: Array<{ id: string; rect: Rect }> = [];

    c.clearRect(0, 0, w, h);

    const diorama =
      state.townId === 'riverbend' ? this.assets.riverbendDiorama : this.assets.mistsongDiorama;
    const imgW = diorama ? diorama.width : 720;
    const imgH = diorama ? diorama.height : 1080;
    const coverScale = Math.max(w / imgW, h / imgH);
    const drawW = imgW * coverScale;
    const drawH = imgH * coverScale;
    const drawX = (w - drawW) / 2;
    const drawY = (h - drawH) / 2;

    // 极轻柔呼吸微镜（全景时让整个微缩世界缓慢呼吸，减少动态下静止）
    const idleBreathZoom =
      state.reducedMotion || state.focusedSpotId || state.letterOpen
        ? 0
        : Math.sin(clockSec * 0.55) * 0.008;
    const idleBreathX =
      state.reducedMotion || state.focusedSpotId || state.letterOpen
        ? 0
        : Math.sin(clockSec * 0.35) * 0.004;
    const activeZoom = this.camZoom + idleBreathZoom;
    const activeCamX = this.camX + idleBreathX;
    const activeCamY = this.camY;

    const toScreen = (nx: number, ny: number) => {
      const wx = drawX + nx * drawW;
      const wy = drawY + ny * drawH;
      const camWx = drawX + activeCamX * drawW;
      const camWy = drawY + activeCamY * drawH;
      return {
        x: (wx - camWx) * activeZoom + w * 0.5,
        y: (wy - camWy) * activeZoom + h * 0.5,
      };
    };

    const prevS = MOOD_STYLES[this.prevMood];
    const curS = MOOD_STYLES[this.curMood];
    const t = this.moodBlend;
    const mulAlpha = lerp(prevS.multiplyAlpha, curS.multiplyAlpha, t);
    const mistAlpha = lerp(prevS.dawnMistAlpha, curS.dawnMistAlpha, t);
    const sunAlpha = lerp(prevS.sunBeamAlpha, curS.sunBeamAlpha, t);
    const glowStrength = lerp(prevS.glowStrength, curS.glowStrength, t);
    const catShadeAlpha = lerp(prevS.catShadeAlpha, curS.catShadeAlpha, t);
    const catRimAlpha = lerp(prevS.catRimAlpha, curS.catRimAlpha, t);

    // 计算离猫最近的已点亮暖灯方向，供猫精灵边缘受光（Rim Light）使用
    let nearestLampDir = { dx: 0.6, dy: -0.8, hasLit: false };
    let bestDist = Infinity;
    for (const l of town.lanterns) {
      if (!state.lanterns[l.id]) continue;
      const dx = l.pos.x - town.catAnchor.x;
      const dy = l.pos.y - town.catAnchor.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001 && dist < bestDist) {
        bestDist = dist;
        nearestLampDir = { dx: dx / dist, dy: dy / dist, hasLit: true };
      }
    }

    // 1. 世界层：羊毛毡微缩底图 + 活度环境动态 + 环境受光融合的猫精灵
    c.save();
    const camWx = drawX + activeCamX * drawW;
    const camWy = drawY + activeCamY * drawH;
    c.translate(w * 0.5, h * 0.5);
    c.scale(activeZoom, activeZoom);
    c.translate(-camWx, -camWy);

    if (diorama) {
      c.drawImage(diorama, drawX, drawY, drawW, drawH);
    } else {
      const pat = this.getMaterialPattern(c, 6);
      c.fillStyle = pat ?? '#efe7d6';
      c.fillRect(drawX, drawY, drawW, drawH);
    }

    this.drawLivingWorldDetails(c, state, drawX, drawY, drawW, drawH, clockSec, glowStrength);

    const catSize = Math.round(drawW * 0.165);
    const catScreenFoot = toScreen(town.catAnchor.x, town.catAnchor.y);
    const catHitLocal = this.drawIntegratedCatSprite(
      c,
      state,
      drawX + town.catAnchor.x * drawW,
      drawY + town.catAnchor.y * drawH,
      catSize,
      clockSec,
      curS.catShadeHex,
      catShadeAlpha,
      catRimAlpha,
      nearestLampDir
    );
    const catHitW = Math.max(48, catHitLocal.w * activeZoom);
    const catHitH = Math.max(48, catHitLocal.h * activeZoom);
    hotspots.push({
      kind: 'cat',
      id: state.catId,
      rect: {
        x: catScreenFoot.x - catHitW / 2,
        y: catScreenFoot.y - catHitH * 0.9,
        w: catHitW,
        h: catHitH,
      },
      normX: town.catAnchor.x,
      normY: town.catAnchor.y,
    });

    this.drawPuffs(c, drawX, drawY, drawW, drawH, state);
    c.restore();

    // 2. 电影级昼夜混合光影管线（Multiply 压调 + Screen 局部暖灯晕）
    const activeMulHex = curS.multiplyHex ?? prevS.multiplyHex;
    if (activeMulHex && mulAlpha > 0.01) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = mulAlpha;
      c.fillStyle = activeMulHex;
      c.fillRect(0, 0, w, h);
      c.restore();
    }

    if (mistAlpha > 0.01) {
      c.save();
      const mist = c.createLinearGradient(0, 0, 0, h * 0.68);
      mist.addColorStop(0, `rgba(244, 240, 246, ${(mistAlpha * 0.85).toFixed(3)})`);
      mist.addColorStop(0.55, `rgba(232, 238, 240, ${(mistAlpha * 0.45).toFixed(3)})`);
      mist.addColorStop(1, 'rgba(232, 238, 240, 0)');
      c.fillStyle = mist;
      c.fillRect(0, 0, w, h * 0.68);
      c.restore();
    }

    if (sunAlpha > 0.01) {
      c.save();
      c.globalCompositeOperation = 'screen';
      const sun = c.createRadialGradient(w * 0.88, h * 0.08, 12, w * 0.85, h * 0.12, w * 0.9);
      sun.addColorStop(0, `rgba(255, 242, 206, ${sunAlpha.toFixed(3)})`);
      sun.addColorStop(1, 'rgba(255, 242, 206, 0)');
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h);
      c.restore();
    }

    // 灯光点源暖晕 + 注册开关热区
    for (const l of town.lanterns) {
      const sc = toScreen(l.pos.x, l.pos.y);
      const isLit = Boolean(state.lanterns[l.id]);
      if (isLit) {
        const flicker = state.reducedMotion ? 1 : 0.93 + Math.sin(clockSec * 2.9 + sc.x * 0.1) * 0.07;
        this.drawWarmGlow(c, sc.x, sc.y, l.radius * activeZoom, glowStrength * flicker, l.kind);
      }
      hotspots.push({
        kind: 'lantern',
        id: l.id,
        rect: { x: sc.x - 24, y: sc.y - 24, w: 48, h: 48 },
        normX: l.pos.x,
        normY: l.pos.y,
      });
    }

    if (state.townFade < 0.999) {
      c.fillStyle = `rgba(246, 240, 226, ${(1 - state.townFade).toFixed(3)})`;
      c.fillRect(0, 0, w, h);
    }

    // 注册河面与地标物件点击热区
    if (town.waterRect.w > 0) {
      const wTL = toScreen(town.waterRect.x, town.waterRect.y);
      const wBR = toScreen(town.waterRect.x + town.waterRect.w, town.waterRect.y + town.waterRect.h);
      hotspots.push({
        kind: 'water',
        id: 'river-water',
        rect: { x: wTL.x, y: wTL.y, w: wBR.x - wTL.x, h: wBR.y - wTL.y },
        normX: 0.45,
        normY: 0.30,
      });
    }
    for (const sp of town.spots) {
      const sc = toScreen(sp.anchor.x, sp.anchor.y);
      hotspots.push({
        kind: 'prop',
        id: sp.id,
        rect: { x: sc.x - 28, y: sc.y - 28, w: 56, h: 56 },
        normX: sp.anchor.x,
        normY: sp.anchor.y,
      });
    }

    // 3. 顶部与底部极轻暗衬（护字不抢画）
    const topShade = c.createLinearGradient(0, 0, 0, 114);
    topShade.addColorStop(0, 'rgba(18, 26, 30, 0.46)');
    topShade.addColorStop(0.65, 'rgba(18, 26, 30, 0.16)');
    topShade.addColorStop(1, 'rgba(18, 26, 30, 0)');
    c.fillStyle = topShade;
    c.fillRect(0, 0, w, 114);

    const botShade = c.createLinearGradient(0, h - 130, 0, h);
    botShade.addColorStop(0, 'rgba(16, 22, 24, 0)');
    botShade.addColorStop(0.55, 'rgba(16, 22, 24, 0.32)');
    botShade.addColorStop(1, 'rgba(16, 22, 24, 0.56)');
    c.fillStyle = botShade;
    c.fillRect(0, h - 130, w, 130);

    // 4. 极简地标信标（平时只放温润呼吸圆点，不满屏贴白牌子；聚焦后才浮出地标名签与风物卡！）
    const hud = curS;
    if (!state.letterOpen) {
      for (let idx = 0; idx < town.spots.length; idx++) {
        const spot = town.spots[idx];
        const sc = toScreen(spot.anchor.x + spot.pillOffset.x * 0.45, spot.anchor.y + spot.pillOffset.y * 0.55);
        const isFocused = state.focusedSpotId === spot.id;
        const bx = Math.max(22, Math.min(w - 22, Math.round(sc.x)));
        const by = Math.max(layout.headerPos.y + 74, Math.min(layout.trackBar.y - 28, Math.round(sc.y)));

        if (!isFocused) {
          // 极克制的温润呼吸圆点（不遮挡微缩沙盘）
          const pulse = state.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clockSec * 2.4 + idx * 2.1);
          c.save();
          c.strokeStyle = `rgba(255, 248, 232, ${(0.28 + pulse * 0.42).toFixed(3)})`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.arc(bx, by, 7.5 + pulse * 4.5, 0, Math.PI * 2);
          c.stroke();

          c.fillStyle = 'rgba(255, 250, 238, 0.94)';
          c.beginPath();
          c.arc(bx, by, 5.2, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = spot.dotColor;
          c.beginPath();
          c.arc(bx, by, 3.0, 0, Math.PI * 2);
          c.fill();
          c.restore();

          const hitPad: Rect = { x: bx - 24, y: by - 24, w: 48, h: 48 };
          spotPills.push({ id: spot.id, rect: hitPad });
          hotspots.push({
            kind: 'spot',
            id: spot.id,
            rect: hitPad,
            normX: spot.anchor.x,
            normY: spot.anchor.y,
          });
        } else {
          // 仅聚焦当前地标时浮出手作名签
          c.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
          const textW = c.measureText(spot.trackLabel).width;
          const pw = Math.round(textW + 26);
          const ph = 26;
          const px = Math.max(12, Math.min(w - pw - 12, Math.round(bx - pw / 2)));
          const py = Math.max(layout.headerPos.y + 70, Math.min(layout.trackBar.y - 36, Math.round(by - ph / 2)));
          this.drawCraftBadge(c, { x: px, y: py, w: pw, h: ph }, {
            materialIdx: 0,
            tint: '#c84b31',
            tintAlpha: 0.85,
            edgeHex: '#8d2f1b',
            stitchHex: 'rgba(255, 242, 220, 0.5)',
            radius: 13,
          });
          drawText(c, spot.trackLabel, px + pw / 2, py + ph / 2 + 0.5, 12, '#fffaf0', 'center', 600);

          const hitPad: Rect = { x: px - 6, y: py - 9, w: pw + 12, h: 44 };
          spotPills.push({ id: spot.id, rect: hitPad });
          hotspots.push({
            kind: 'spot',
            id: spot.id,
            rect: hitPad,
            normX: spot.anchor.x,
            normY: spot.anchor.y,
          });
        }
      }

      // 聚焦风物手工纸签卡
      const focused = getFocusedSpot(state);
      if (focused) {
        const cardW = Math.min(w - 32, 290);
        const lines = wrapLines(c, focused.note, cardW - 28, 13);
        const cardH = 42 + lines.length * 19;
        const sc = toScreen(focused.anchor.x + focused.pillOffset.x * 0.45, focused.anchor.y + focused.pillOffset.y * 0.55);
        const cx = Math.max(16, Math.min(w - cardW - 16, Math.round(sc.x - cardW / 2)));
        const cy = Math.max(
          layout.headerPos.y + 72,
          Math.min(layout.trackBar.y - cardH - 18, Math.round(sc.y - 24 - cardH))
        );
        this.drawCraftBadge(c, { x: cx, y: cy, w: cardW, h: cardH }, {
          materialIdx: 6,
          tint: '#fbf5e8',
          tintAlpha: 0.72,
          edgeHex: '#bfa988',
          stitchHex: 'rgba(154, 130, 96, 0.45)',
          radius: 8,
          cutCorner: true,
        });

        for (let i = 0; i < lines.length; i++) {
          drawText(c, lines[i], cx + 14, cy + 21 + i * 19, 13, '#263e38', 'left', 400);
        }
        drawText(c, '再点此处或空白处拉远', cx + cardW - 14, cy + cardH - 12, 10.5, '#7c7465', 'right', 500);
      }
    }

    // 5. 左上角绘本扉页式地域落款（带朱橘手作小圆印）
    c.save();
    c.shadowColor = 'rgba(15, 22, 24, 0.55)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 1.5;
    c.fillStyle = '#d95b3b';
    c.beginPath();
    c.arc(layout.headerPos.x + 4, layout.headerPos.y + 18, 4.2, 0, Math.PI * 2);
    c.fill();
    drawText(c, town.name, layout.headerPos.x + 14, layout.headerPos.y + 18, 24, hud.topInk, 'left', 700, true);
    const sub = town.subtitles[state.mood];
    const subSize = w < 350 ? 11.5 : 12;
    const subY = w < 380 ? layout.headerPos.y + 52 : layout.headerPos.y + 43;
    drawText(c, sub, layout.headerPos.x, subY, subSize, hud.subInk, 'left', 500);
    c.restore();

    // 6. 右上角三枚手作缝线圆扣（换猫、声响、动效）
    this.drawCraftBadge(c, layout.catBtn, {
      materialIdx: state.mood === 'night' ? 3 : 6,
      tint: hud.hudBaseHex,
      tintAlpha: hud.hudAlpha,
      edgeHex: hud.hudEdgeHex,
      stitchHex: hud.stitchHex,
      radius: 22,
      scale: this.btnPressScale['cat'] ?? 1,
    });
    const cbx = layout.catBtn.x + layout.catBtn.w / 2;
    const cby = layout.catBtn.y + layout.catBtn.h / 2 - 4;
    this.drawCatHeadBadge(c, state.catId, cbx, cby, 24);
    drawText(c, CATS[state.catId].name, cbx, layout.catBtn.y + layout.catBtn.h - 7, 9, hud.hudInk, 'center', 600);

    this.drawCraftBadge(c, layout.muteBtn, {
      materialIdx: state.mood === 'night' ? 3 : 6,
      tint: hud.hudBaseHex,
      tintAlpha: hud.hudAlpha,
      edgeHex: hud.hudEdgeHex,
      stitchHex: hud.stitchHex,
      radius: 22,
      scale: this.btnPressScale['mute'] ?? 1,
    });
    drawText(
      c,
      state.muted ? '静音' : '声响',
      layout.muteBtn.x + layout.muteBtn.w / 2,
      layout.muteBtn.y + layout.muteBtn.h / 2,
      11.5,
      hud.hudInk,
      'center',
      600
    );

    this.drawCraftBadge(c, layout.motionBtn, {
      materialIdx: state.reducedMotion ? 2 : state.mood === 'night' ? 3 : 6,
      tint: state.reducedMotion ? '#1e503e' : hud.hudBaseHex,
      tintAlpha: state.reducedMotion ? 0.88 : hud.hudAlpha,
      edgeHex: state.reducedMotion ? '#113327' : hud.hudEdgeHex,
      stitchHex: state.reducedMotion ? 'rgba(240, 232, 214, 0.45)' : hud.stitchHex,
      radius: 22,
      scale: this.btnPressScale['motion'] ?? 1,
    });
    drawText(
      c,
      state.reducedMotion ? '静帧' : '动效',
      layout.motionBtn.x + layout.motionBtn.w / 2,
      layout.motionBtn.y + layout.motionBtn.h / 2,
      11.5,
      state.reducedMotion ? '#fff7e8' : hud.hudInk,
      'center',
      600
    );

    // 7. 轻反馈 Toast（缝线小布条）
    if (state.toastText) {
      c.font = '500 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      const tw = Math.min(w - 36, Math.round(c.measureText(state.toastText).width + 30));
      const tr: Rect = { x: Math.round((w - tw) / 2), y: layout.headerPos.y + 68, w: tw, h: 30 };
      this.drawCraftBadge(c, tr, {
        materialIdx: 2,
        tint: '#1e4235',
        tintAlpha: 0.88,
        edgeHex: '#122b22',
        stitchHex: 'rgba(235, 222, 194, 0.42)',
        radius: 15,
      });
      drawText(c, state.toastText, tr.x + tr.w / 2, tr.y + tr.h / 2, 12.5, '#fbf6eb', 'center', 500);
    }

    // 8. 底部手作虚线地标小径
    if (!state.letterOpen) {
      const tb = layout.trackBar;
      const lineY = tb.y + 8;
      const x0 = tb.x + 28;
      const x2 = tb.x + tb.w - 28;
      const x1 = (x0 + x2) / 2;
      c.save();
      c.setLineDash([4, 4]);
      c.strokeStyle = 'rgba(250, 244, 232, 0.58)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x0, lineY);
      c.lineTo(x2, lineY);
      c.stroke();
      c.restore();

      const xs = [x0, x1, x2];
      for (let i = 0; i < 3; i++) {
        const spot = town.spots[i];
        const active = state.focusedSpotId === spot.id;
        c.fillStyle = active ? '#ff7d56' : '#f8f2e4';
        c.beginPath();
        c.arc(xs[i], lineY, active ? 5.2 : 3.6, 0, Math.PI * 2);
        c.fill();
        c.save();
        c.shadowColor = 'rgba(10, 14, 16, 0.65)';
        c.shadowBlur = 4;
        drawText(
          c,
          town.trackStops[i],
          xs[i],
          lineY + 13,
          10.5,
          active ? '#ffd6c2' : 'rgba(248, 242, 228, 0.92)',
          'center',
          active ? 600 : 500
        );
        c.restore();
        hotspots.push({
          kind: 'track',
          id: spot.id,
          rect: { x: xs[i] - 34, y: lineY - 14, w: 68, h: 36 },
          normX: spot.anchor.x,
          normY: spot.anchor.y,
        });
      }
    }

    // 9. 左下角缝线手作按钮 + 右下角朱橘厚纸主行动键
    this.drawCraftBadge(c, layout.townBtn, {
      materialIdx: state.mood === 'night' ? 3 : 6,
      tint: hud.hudBaseHex,
      tintAlpha: hud.hudAlpha,
      edgeHex: hud.hudEdgeHex,
      stitchHex: hud.stitchHex,
      radius: 23,
      scale: this.btnPressScale['town'] ?? 1,
    });
    drawText(
      c,
      '⇄ 换一处',
      layout.townBtn.x + layout.townBtn.w / 2,
      layout.townBtn.y + layout.townBtn.h / 2,
      w < 350 ? 12.5 : 13.5,
      hud.hudInk,
      'center',
      600
    );

    this.drawCraftBadge(c, layout.moodBtn, {
      materialIdx: state.mood === 'night' ? 3 : 6,
      tint: hud.hudBaseHex,
      tintAlpha: hud.hudAlpha,
      edgeHex: hud.hudEdgeHex,
      stitchHex: hud.stitchHex,
      radius: 23,
      scale: this.btnPressScale['mood'] ?? 1,
    });
    drawText(
      c,
      MOOD_LABELS[state.mood],
      layout.moodBtn.x + layout.moodBtn.w / 2,
      layout.moodBtn.y + layout.moodBtn.h / 2,
      w < 350 ? 12.5 : 13.5,
      hud.hudInk,
      'center',
      600
    );

    const hasReplied = Boolean(state.replies[getReplyKey(state)]);
    this.drawCraftBadge(c, layout.letterBtn, {
      materialIdx: 0,
      tint: '#c84b31',
      tintAlpha: 0.78,
      edgeHex: '#8d2f1b',
      stitchHex: 'rgba(255, 240, 218, 0.5)',
      radius: 23,
      scale: this.btnPressScale['letter'] ?? 1,
    });
    drawText(
      c,
      hasReplied ? '✉ 已写回信' : '✉ 寄一封短笺',
      layout.letterBtn.x + layout.letterBtn.w / 2,
      layout.letterBtn.y + layout.letterBtn.h / 2,
      w < 350 ? 12.5 : 13.5,
      '#fffaf0',
      'center',
      700
    );

    // 10. 邮票信笺抽屉卡片（展开态）
    if (state.letterOpen) {
      const dr = layout.drawerRect;
      const entry = LETTERS[getReplyKey(state)];
      const chosenId = state.replies[getReplyKey(state)];

      c.fillStyle = 'rgba(18, 22, 26, 0.34)';
      c.fillRect(0, 0, w, h);

      this.drawCraftBadge(c, dr, {
        materialIdx: 6,
        tint: '#fbf5e8',
        tintAlpha: 0.65,
        edgeHex: '#bfa885',
        stitchHex: 'rgba(165, 144, 112, 0.45)',
        radius: 10,
        cutCorner: true,
      });

      this.drawCatHeadBadge(c, state.catId, dr.x + 32, dr.y + 30, 28);
      drawText(c, entry.title, dr.x + 52, dr.y + 30, 15.5, '#1e4a3b', 'left', 700, true);

      this.drawCraftBadge(c, layout.drawerCloseBtn, {
        materialIdx: 4,
        tint: '#eadec9',
        tintAlpha: 0.78,
        edgeHex: '#bda887',
        stitchHex: 'rgba(136, 118, 92, 0.38)',
        radius: 22,
        scale: this.btnPressScale['close'] ?? 1,
        shadow: false,
      });
      drawText(
        c,
        '收起',
        layout.drawerCloseBtn.x + layout.drawerCloseBtn.w / 2,
        layout.drawerCloseBtn.y + layout.drawerCloseBtn.h / 2,
        12,
        '#4b473e',
        'center',
        600
      );

      const bodyLines = wrapLines(c, entry.body, dr.w - 38, 14);
      for (let i = 0; i < bodyLines.length; i++) {
        drawText(c, bodyLines[i], dr.x + 18, dr.y + 66 + i * 22, 14, '#294038', 'left', 400);
      }

      if (chosenId) {
        const stampScale = state.reducedMotion ? 1 : 1 + state.stampAnim * 0.45;
        c.save();
        c.translate(dr.x + dr.w - 48, dr.y + dr.h - 138);
        c.rotate(-0.18);
        c.scale(stampScale, stampScale);
        c.strokeStyle = 'rgba(200, 75, 49, 0.80)';
        c.lineWidth = 1.9;
        c.beginPath();
        c.arc(0, 0, 20, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(200, 75, 49, 0.80)';
        c.beginPath();
        ovalArc(c, 0, 3, 6, 4.5, 0, 0, Math.PI * 2);
        c.arc(-6, -4, 2.2, 0, Math.PI * 2);
        c.arc(0, -6.5, 2.2, 0, Math.PI * 2);
        c.arc(6, -4, 2.2, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      for (let i = 0; i < 2; i++) {
        const opt = entry.options[i];
        const r = layout.replyOptionRects[i];
        const selected = chosenId === opt.id;
        this.drawCraftBadge(c, r, {
          materialIdx: selected ? 2 : 4,
          tint: selected ? '#1e503e' : '#f1e6d2',
          tintAlpha: selected ? 0.82 : 0.78,
          edgeHex: selected ? '#123326' : '#c0ab89',
          stitchHex: selected ? 'rgba(240, 232, 214, 0.45)' : 'rgba(148, 128, 98, 0.4)',
          radius: 23,
          scale: this.btnPressScale[`opt${i}`] ?? 1,
          shadow: false,
        });
        drawText(
          c,
          selected ? `✓ ${opt.label}` : opt.label,
          r.x + r.w / 2,
          r.y + r.h / 2,
          14,
          selected ? '#fff7e5' : '#263e38',
          'center',
          selected ? 700 : 600
        );
      }
    }

    return { hotspots, spotPills };
  }
}
