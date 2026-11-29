import { hitRect, type Rect } from '../core/slice.ts';

type Point = { x: number; y: number };
type View = Point & { scale: number };
const overview: View = { x: 0, y: 0, scale: 1 };
const maxScale = 2.5;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export class WorldMapCamera {
  view = overview;
  area: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private fingers = new Map<number, Point>();
  private origin = { x: 0, y: 0, span: 0 };
  private startView = overview;
  private tapId: string | null = null;
  private moved = false;

  layout(w: number, top: number, bottom: number) {
    if (this.area.w === w && this.area.y === top && this.area.h === bottom - top) return;
    this.cancel();
    this.area = { x: 0, y: top, w, h: Math.max(0, bottom - top) };
    this.view = overview;
  }

  project(rect: Rect): Rect {
    // 纸签跟随地图锚点，字和触区始终以屏幕像素绘制。
    const { x, y, scale } = this.view;
    if (scale === 1) return rect;
    return { ...rect, x: x + (rect.x + rect.w / 2) * scale - rect.w / 2,
      y: y + (rect.y + rect.h / 2) * scale - rect.h / 2 };
  }

  visiblePart(r: Rect): Rect | null {
    const a = this.area;
    const x = Math.max(a.x, r.x), y = Math.max(a.y, r.y);
    const w = Math.min(a.x + a.w, r.x + r.w) - x;
    const h = Math.min(a.y + a.h, r.y + r.h) - y;
    return w >= 44 && h >= 44 - 1e-7 ? { x, y, w, h: Math.max(h, 44) } : null;
  }

  private focus(from: Point, to: Point, base: View, targetScale: number) {
    const scale = clamp(targetScale, 1, maxScale);
    if (scale === 1) { this.view = overview; return; }
    const ratio = scale / base.scale, a = this.area;
    this.view = {
      scale,
      x: clamp(to.x - (from.x - base.x) * ratio, (a.x+a.w)*(1-scale), a.x*(1-scale)),
      y: clamp(to.y - (from.y - base.y) * ratio, (a.y+a.h)*(1-scale), a.y*(1-scale)),
    };
  }

  zoomAt(point: Point, scale: number) {
    if (!this.fingers.size) this.focus(point, point, this.view, scale);
  }

  private measure() {
    const [a, b] = this.fingers.values();
    return b ? { x: (a.x+b.x)/2, y: (a.y+b.y)/2, span: Math.hypot(a.x-b.x, a.y-b.y) }
      : { ...a, span: 0 };
  }

  private rebase() {
    this.origin = this.measure();
    this.startView = this.view;
  }

  down(id: number, point: Point, target: string | null): boolean {
    if (!this.fingers.size && !hitRect(this.area, point.x, point.y)) return false;
    if (this.fingers.has(id)) return true;
    this.fingers.set(id, point);
    this.moved = this.fingers.size > 1;
    this.tapId = this.moved ? null : target;
    this.rebase();
    return true;
  }

  move(id: number, point: Point): boolean {
    if (!this.fingers.has(id)) return false;
    this.fingers.set(id, point);
    const current = this.measure();
    if (!this.moved && Math.hypot(current.x-this.origin.x, current.y-this.origin.y) < 6) return true;
    this.moved = true;
    this.tapId = null;
    if (this.fingers.size > 1 && this.origin.span < 1) {
      this.rebase();
      return true;
    }
    const factor = this.origin.span > 0 ? current.span / this.origin.span : 1;
    this.focus(this.origin, current, this.startView, this.startView.scale * factor);
    return true;
  }

  up(id: number, point: Point): { tap: string | null } | null {
    if (!this.move(id, point)) return null;
    const tap = this.tapId;
    this.tapId = null;
    this.fingers.delete(id);
    if (this.fingers.size) this.rebase();
    return { tap };
  }

  cancel() {
    this.fingers.clear();
    this.tapId = null;
    this.moved = false;
  }
}
