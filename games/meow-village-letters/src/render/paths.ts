// 仅使用微信画布和浏览器都支持的基础变换与圆弧。
export function ovalArc(c: CanvasRenderingContext2D, x: number, y: number, rx: number,
  ry: number, angle: number, start: number, end: number): void {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.scale(rx, ry);
  c.arc(0, 0, 1, start, end);
  c.restore();
}
