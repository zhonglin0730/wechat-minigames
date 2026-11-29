import type {RealTimePeriod, WeatherKind} from '../core/types.ts';
import {drawWeatherOverlay, PERIOD_VISUALS} from './ui-primitives.ts';

export function paintDoorstep(c: CanvasRenderingContext2D, w: number, h: number, img?: HTMLImageElement) {
  c.fillStyle = '#b4a385';
  c.fillRect(0, 0, w, h);
  const iw = img?.width ?? 720, ih = img?.height ?? 1080;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale, dh = ih * scale;
  const x = (w - dw) / 2, y = (h - dh) / 2;
  if (img) c.drawImage(img, x, y, dw, dh);
  return {x, y, w: dw, h: dh};
}

// 桌面和羊毛毡道具一起受光，檐外的天气单独绘制，操作纸签在受光层之后绘制。
export function lightDoorstep(c: CanvasRenderingContext2D, w: number, h: number, period: RealTimePeriod,
  weather: WeatherKind, clock: number, reduced: boolean, outdoors = false): void {
  const light = PERIOD_VISUALS[period];
  c.save();
  c.globalCompositeOperation = 'multiply';
  if (light.multiplyHex) {
    c.globalAlpha = light.multiplyAlpha;
    const shade = c.createLinearGradient(0, 0, 0, h * .80);
    shade.addColorStop(0, light.multiplyHex);
    shade.addColorStop(.42, light.multiplyHex);
    shade.addColorStop(1, outdoors ? light.multiplyHex : '#d8cfc0');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  }
  if (weather !== 'clear') {
    c.globalAlpha = weather === 'rain' ? .40 : .25;
    c.fillStyle = '#a5bccc';
    c.fillRect(0, 0, w, h);
  }
  c.restore();
  c.save();
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, 0);
  const rainBottom = outdoors ? h : h * .45;
  c.lineTo(w, rainBottom);
  c.lineTo(0, rainBottom);
  c.closePath();
  c.clip();
  drawWeatherOverlay(c, w, h, weather, period, clock, reduced);
  c.restore();
}
