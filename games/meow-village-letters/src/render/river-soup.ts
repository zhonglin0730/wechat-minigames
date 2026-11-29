import { TOWNS } from '../core/slice.ts';

export function drawRiverSoupSteam(c: CanvasRenderingContext2D, x: number, y: number,
  width: number, height: number, clock: number, still: boolean): void {
  const bowl = TOWNS.riverbend.steamAnchor;
  c.save();
  c.translate(x + width * bowl.x, y + height * bowl.y);
  c.scale(width / 720, height / 1080);
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const phase = ((still ? 1 : clock) * .48 + i / 3) % 1;
    const drift = Math.sin(phase * Math.PI * 2 + i) * 4;
    const base = (i - 1) * 6;
    const rise = -phase * 22;
    c.strokeStyle = 'rgba(255,248,225,' + Math.sin(phase * Math.PI) * .65 + ')';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(base, rise);
    c.quadraticCurveTo(base + drift, rise - 5, base, rise - 9);
    c.quadraticCurveTo(base - drift, rise - 13, base + 2, rise - 17);
    c.stroke();
  }
  c.restore();
}
