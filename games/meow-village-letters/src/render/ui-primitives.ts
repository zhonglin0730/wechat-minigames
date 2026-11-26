// 共享 Canvas 2D 手作缝线 UI 与羊毛毡精灵实时受光绘制原语（400px 高清精灵管线）
import { ALL_PHOTOS, CAT_PROFILES, ILLUSTRATIONS } from '../content/catalog.ts';
import type { Rect } from '../core/slice.ts';
import { getOccupiedCells } from '../core/solver.ts';
import type { CatId, PlacedPiece, PuzzlePieceSpec, TimeMood } from '../core/types.ts';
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
   * 首页专用手工棉纸叠原木铭牌与朱红猫爪火漆印章
   */
  public drawTitlePlaque(c: CanvasRenderingContext2D, r: Rect, title: string, subtitle: string): void {
    // 底层原木背板微倾
    c.save();
    c.translate(r.x + r.w / 2, r.y + r.h / 2);
    c.rotate(-0.015);
    c.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    this.drawBadge(c, { x: r.x + 2, y: r.y + 4, w: r.w, h: r.h }, {
      materialIdx: 4,
      tint: '#a7845e',
      tintAlpha: 0.9,
      edgeHex: '#6c4e31',
      radius: 14,
      cutCorner: true,
    });
    c.restore();

    // 上层暖棉纸铭牌
    this.drawBadge(c, r, {
      materialIdx: 6,
      tint: '#fdf7eb',
      tintAlpha: 0.94,
      edgeHex: '#c6af8b',
      stitchHex: 'rgba(154, 130, 96, 0.5)',
      radius: 12,
      cutCorner: true,
    });

    // 左侧小巧朱红火漆印章
    const sealX = r.x + 26;
    const sealY = r.y + r.h / 2 - 4;
    this.drawPawStamp(c, sealX, sealY, 0.72);

    // 标题与副标题（居中偏右以避开火漆章视觉平衡）
    const tx = r.x + r.w / 2 + 12;
    paintText(c, title, tx, r.y + Math.round(r.h * 0.37), r.w < 300 ? 22 : 25, '#1d4537', 'center', 700, true);
    paintText(c, subtitle, tx, r.y + Math.round(r.h * 0.72), r.w < 300 ? 11.5 : 12.5, '#76664f', 'center', 500);
  }

  /**
   * 绘制统一针毡八猫头像徽章（支持 cat-heads-paper-cut.webp 4x2 网格全部 0..7 索引）
   */
  public drawCatHead(
    c: CanvasRenderingContext2D,
    catOrIndex: CatId | number,
    cx: number,
    cy: number,
    size: number
  ): void {
    const atlas = this.assets.catHeads;
    const idx = typeof catOrIndex === 'number' ? catOrIndex : catOrIndex === 'xiaoju' ? 0 : 2;
    if (atlas) {
      const cols = 4;
      const rows = atlas.height > atlas.width * 0.45 ? 2 : 1;
      const cw = atlas.width / cols;
      const ch = atlas.height / rows;
      const col = idx % cols;
      const row = Math.min(rows - 1, Math.floor(idx / cols));
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, cx - size / 2, cy - size / 2, size, size);
      c.restore();
    } else {
      const hex = typeof catOrIndex === 'string' && CAT_PROFILES[catOrIndex] ? CAT_PROFILES[catOrIndex].furHex : '#dc7338';
      c.fillStyle = hex;
      c.beginPath();
      c.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      c.fill();
    }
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
    c.ellipse(0, 3, 5.5, 4, 0, 0, Math.PI * 2);
    c.arc(-5.5, -3.5, 2, 0, Math.PI * 2);
    c.arc(0, -6, 2, 0, Math.PI * 2);
    c.arc(5.5, -3.5, 2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  public drawCourtyardProp(
    c: CanvasRenderingContext2D,
    propIndex: number,
    cx: number,
    cy: number,
    size: number,
    flipX = false,
    framedPhotoId?: string | null
  ): void {
    const atlas = this.assets.courtyardProps;
    c.save();
    c.translate(cx, cy);
    // 接地柔影
    c.fillStyle = 'rgba(28, 20, 12, 0.26)';
    c.beginPath();
    c.ellipse(0, size * 0.37, size * 0.31, size * 0.095, 0, 0, Math.PI * 2);
    c.fill();

    if (flipX) c.scale(-1, 1);
    if (atlas) {
      const cw = atlas.width / 3;
      const ch = atlas.height / 2;
      const col = propIndex % 3;
      const row = Math.floor(propIndex / 3);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(atlas, col * cw, row * ch, cw, ch, -size / 2, -size * 0.54, size, size);
    } else {
      c.fillStyle = '#c89b68';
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
    illustId: string | null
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
        c.drawImage(srcImg, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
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
    lampDir: { dx: number; dy: number; hasLit: boolean }
  ): Rect {
    const atlas = catId === 'xiaoju' ? this.assets.orangeActions : this.assets.blackActions;
    const jumpY = reducedMotion ? 0 : Math.sin(bounce * Math.PI) * bounce * 10;
    const squash = reducedMotion ? 1 : 1 + Math.sin(bounce * Math.PI * 2) * bounce * 0.08;
    const breathe = reducedMotion ? 0 : Math.sin(clockSec * 2.1) * 0.014;

    c.save();
    c.translate(footX, footY);

    // 柔和接地漫反射投影 + 脚底环境遮蔽 AO（消除悬浮与白边感）
    const air = Math.max(0.65, 1 - jumpY * 0.03);
    const castOx = -lampDir.dx * 5;
    const castOy = 2 - lampDir.dy * 2;
    const outerShadow = c.createRadialGradient(castOx, castOy, size * 0.06, castOx, castOy, size * 0.44 * air);
    outerShadow.addColorStop(0, `rgba(38, 28, 18, ${(0.30 * air).toFixed(3)})`);
    outerShadow.addColorStop(0.55, `rgba(38, 28, 18, ${(0.14 * air).toFixed(3)})`);
    outerShadow.addColorStop(1, 'rgba(38, 28, 18, 0)');
    c.save();
    c.scale(1, 0.34);
    c.fillStyle = outerShadow;
    c.beginPath();
    c.arc(castOx, castOy * 2.4, size * 0.44 * air, 0, Math.PI * 2);
    c.fill();
    c.restore();

    const aoShadow = c.createRadialGradient(0, 0, size * 0.03, 0, 0, size * 0.28 * air);
    aoShadow.addColorStop(0, `rgba(26, 18, 10, ${(0.40 * air).toFixed(3)})`);
    aoShadow.addColorStop(1, 'rgba(26, 18, 10, 0)');
    c.save();
    c.scale(1, 0.26);
    c.fillStyle = aoShadow;
    c.beginPath();
    c.arc(0, 0, size * 0.28 * air, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.translate(0, -jumpY);
    c.scale(squash, 2 - squash + breathe);

    if (atlas) {
      const bufSize = 400;
      if (!this.catLitSurface) this.catLitSurface = this.makeSurface(bufSize, bufSize);
      const sc = this.catLitSurface.ctx;
      const cw = atlas.width / 4;
      const ch = atlas.height;
      const col = Math.max(0, Math.min(3, poseIndex));
      sc.clearRect(0, 0, bufSize, bufSize);
      sc.imageSmoothingEnabled = true;
      sc.imageSmoothingQuality = 'high';
      sc.globalCompositeOperation = 'source-over';
      sc.globalAlpha = 1;
      sc.drawImage(atlas, col * cw, 0, cw, ch, 0, 0, bufSize, bufSize);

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
      sc.save();
      sc.globalCompositeOperation = 'source-atop';
      const footAO = sc.createLinearGradient(0, 340, 0, bufSize);
      footAO.addColorStop(0, 'rgba(30, 22, 14, 0)');
      footAO.addColorStop(1, 'rgba(30, 22, 14, 0.20)');
      sc.fillStyle = footAO;
      sc.fillRect(0, 340, bufSize, 60);
      sc.restore();

      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(this.catLitSurface.image, -size / 2, -size * 0.94, size, size);
    } else {
      c.fillStyle = CAT_PROFILES[catId].furHex;
      c.beginPath();
      c.ellipse(0, -size * 0.35, size * 0.28, size * 0.24, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    const hw = Math.max(48, size * 0.88);
    const hh = Math.max(48, size * 0.92);
    return { x: footX - hw / 2, y: footY - hh * 0.88, w: hw, h: hh };
  }
}
