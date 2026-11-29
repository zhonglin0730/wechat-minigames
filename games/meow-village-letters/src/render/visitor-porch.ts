import type { BoatHeading, RealTimePeriod, WeatherKind } from '../core/types.ts';
import { ILLUSTRATIONS } from '../content/catalog.ts';
import { FRIEND_DIALOGUES } from '../content/letters.ts';
import type { UiButton } from './pilot-app.ts';
import { CraftUiBrush, paintText, wrapChineseLines } from './ui-primitives.ts';
import { lightDoorstep } from './doorstep.ts';

interface OtterPorch {
  handoff: HTMLImageElement;
  porch: HTMLImageElement;
  boat: HTMLImageElement;
  photo: HTMLImageElement;
  stage: 'offered' | 'holding' | 'placed' | 'photo';
  heading: BoatHeading | null;
  replay: boolean;
  date?: string | null;
  elapsed: number;
  reduced: boolean;
  topInset: number;
  period: RealTimePeriod;
  weather: WeatherKind;
  clock: number;
  add(button: UiButton): void;
  take: UiButton['run'];
  place(heading: BoatHeading): ReturnType<UiButton['run']>;
  seePhoto: UiButton['run'];
  close: UiButton['run'];
}

export function renderOtterPorch(c: CanvasRenderingContext2D, brush: CraftUiBrush, w: number, h: number, s: OtterPorch): void {
  const ink = '#41372c';
  function tag(x: number, y: number, width: number, height: number, label: string, dark = false) {
    brush.drawBadge(c, {x,y,w:width,h:height}, {
      materialIdx: dark ? 0 : 6, tint: dark ? '#ad5437' : '#fff1d4', tintAlpha: .93,
      edgeHex: dark ? '#7b3c2b' : '#ae906d', stitchHex: dark ? '#f4ceb1' : '#d2b896',
      radius: Math.min(14, height / 3), shadow: true,
    });
    paintText(c, label, x + width / 2, y + height / 2, 16, dark ? '#fffaf0' : ink, 'center', 600);
  }
  function button(id: string, label: string, x: number, y: number, width: number, run: UiButton['run'], dark = false) {
    tag(x, y, width, 44, label, dark);
    s.add({id, label, rect: {x,y,w:width,h:44}, run});
  }

  // 延长桌面木纹以适应窄屏，保留门槛上的湿脚印以及两位角色的脸。
  const bh = Math.min(h, w * 1.90);
  const sceneW = bh * s.porch.width / s.porch.height;
  const sceneX = (w - sceneW) * .38;
  const seam = Math.round(s.porch.height * .76);
  const tableTop = bh * seam / s.porch.height;
  if (s.stage === 'placed' || s.stage === 'photo') {
    c.drawImage(s.porch, 0,0,s.porch.width,seam,sceneX,0,sceneW,tableTop);
    c.drawImage(s.porch, 0,seam,s.porch.width,s.porch.height-seam,sceneX,tableTop,sceneW,h-tableTop);
  }

  const offered = s.stage === 'offered', placed = s.stage === 'placed';
  const caught = s.reduced || s.elapsed >= 1.45;
  const settle = s.reduced ? 1 : Math.min(1, s.elapsed / .32);
  // 船与两位角色同帧拍摄，爪子可以盖住船舷。三段分别推船、低头、接稳。
  const progress = (start: number, duration: number) => Math.min(1, Math.max(0, (s.elapsed-start)/duration));
  const frame = offered ? 0 : caught || placed ? 15 : Math.round(5*progress(0,.47) +
    5*progress(.47,.43) + 5*progress(.94,.51));
  const fw = s.handoff.width / 4, fh = s.handoff.height / 4;
  const sx = frame % 4 * fw, sy = Math.floor(frame / 4) * fh;
  const split = Math.round(fh * .76);
  if (s.stage !== 'photo' && (!placed || settle < 1)) {
    c.save();
    c.globalAlpha = placed ? 1 - settle : 1;
    c.drawImage(s.handoff,sx,sy,fw,split,sceneX,0,sceneW,tableTop);
    c.drawImage(s.handoff,sx,sy+split,fw,fh-split,sceneX,tableTop,sceneW,h-tableTop);
    c.restore();
  }
  const boatW = sceneW * .38, boatH = boatW * s.boat.height / s.boat.width;
  const cx = sceneX + sceneW * .40, restY = bh * .58;
  if (placed) {
    const fromX = sceneX + sceneW * .67, toX = w * (s.heading === 'door' ? .38 : .62);
    const boatX = fromX + (toX - fromX) * settle;
    c.save();
    c.globalAlpha = settle;
    c.translate(boatX,bh * (.58 + .075 * settle));
    if (s.heading === 'door') c.scale(-1,1);
    c.drawImage(s.boat,-boatW/2,-boatH/2,boatW,boatH);
    c.restore();
  }
  lightDoorstep(c,w,h,s.period,s.weather,s.clock,s.reduced);
  const footY = h - 60;
  const closeId = placed || s.stage === 'photo' ? 'finish_visit_scene' : 'close_visit_scene';
  if (s.stage === 'photo') {
    c.fillStyle = 'rgba(44,32,22,.50)'; c.fillRect(0,0,w,h);
    const pw = w - 38, ph = (pw - 16) * s.photo.height / s.photo.width;
    const py = Math.max(s.topInset + 65, (h - ph - 100) / 2);
    c.save(); c.translate(w/2,py); c.rotate(-.027);
    c.fillStyle = 'rgba(37,23,15,.30)'; c.fillRect(-pw/2+3,5,pw,ph+96);
    c.fillStyle = '#fff0d7'; c.fillRect(-pw/2,0,pw,ph+96);
    c.drawImage(s.photo,-pw/2+8,8,pw-16,ph);
    paintText(c,'水獭船主和小橘',0,ph+32,19,ink,'center',650,true);
    const caption = ILLUSTRATIONS.illust_otter_visit.caption;
    paintText(c,caption,0,ph+58,15,ink);
    if (s.date) paintText(c,s.date,0,ph+80,13,'#765f49');
    c.restore();
    button(closeId,s.replay ? '合上相片' : '收好合影，送它回家', (w-188)/2,footY,188,s.close,true);
    return;
  }
  button(closeId,'回小院',12,Math.max(12,s.topInset),76,s.close);
  if (s.stage === 'offered') {
    const tagY = restY + boatH/2 + 7;
    tag(cx-60,tagY,120,30,'接过小木船');
    s.add({id:'visit_take_boat',label:'接过水獭的小木船',
      rect:{x:cx-boatW/2,y:restY-boatH/2,w:boatW,h:boatH+39},run:s.take});
  }
  if (s.stage === 'holding' && !caught) return;
  const speech = placed
    ? (s.heading === 'door' ? '下回进门，我先跟小船打个招呼。' : '好，这边看得见天色。')
    : s.stage === 'holding' ? '船头朝哪边？你来摆。' : '给你削了条小船。放水盆里也能浮。';
  const paperWidth = Math.min(354, w-24);
  const lines = wrapChineseLines(c, speech, paperWidth-32, 18);
  const noteH = 52 + lines.length*24;
  const noteY = s.stage === 'offered' ? h-noteH-22 : footY-noteH-12;
  brush.drawBadge(c,{x:(w-paperWidth)/2,y:noteY,w:paperWidth,h:noteH},{
    materialIdx:6,tint:'#fff1d9',tintAlpha:.95,edgeHex:'#b99b76',radius:9,shadow:true,
  });
  const tx = (w-paperWidth)/2 + 16;
  paintText(c,'水獭船主',tx,noteY+21,15,'#78513a','left',650);
  lines.forEach((line,i) => paintText(c,line,tx,noteY+49+i*24,18,ink,'left',500));
  if (s.stage === 'holding') {
    const bw = Math.min(153,(w-42)/2);
    for (const choice of FRIEND_DIALOGUES.otter.visitChoices) {
      const isDoor = choice.id === 'door';
      button('visit_heading_'+choice.id,choice.label,isDoor ? w/2-bw-5 : w/2+5,footY,bw,() => s.place(choice.id));
    }
  } else if (placed) {
    button('visit_open_photo','看看合影',(w-146)/2,footY,146,s.seePhoto,true);
  }
}
