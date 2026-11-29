import type { Rect } from '../core/slice.ts';
import type { HomeHostContext } from './screens-home.ts';
import { MOOD_VISUALS, paintText, wrapChineseLines } from './ui-primitives.ts';

export function drawMomoPrint(c: CanvasRenderingContext2D, photo: HTMLImageElement | undefined, width: number): void {
  c.fillStyle = '#665141';
  c.fillRect(0, 2, width, width*.67);
  c.fillStyle = '#f1dfb9';
  c.fillRect(0, 0, width, width*.67);
  if (photo) {
    c.drawImage(photo, photo.width*.16, photo.height*.43, photo.width*.42, photo.height*.18,
      width*.05, width*.05, width*.90, width*.48);
    c.fillStyle = 'rgba(177,142,93,.35)';
    c.fillRect(width*.05, width*.05, width*.90, width*.48);
  }
}

export function drawRosterKeepsake(host: HomeHostContext, c: CanvasRenderingContext2D,
  rect: Rect, id: 'momo' | 'xiaoju', clock: number, status: string): void {
  const orange = id === 'xiaoju';
  const assets = host.brush.getAssets();
  const opened = host.getCatPosePreview() % 2 === 1;
  const compact = rect.h < 360;
  const sceneH = rect.h - (compact ? 98 : 124);
  const size = Math.min(sceneH * .85, rect.w * .60);
  const movement = host.engine.state.settings.reducedMotion ? 0 : Math.sin(Math.PI * host.getCatBounce());
  const footX = rect.w * (orange ? .55 : .46) + (orange ? -1 : 1) * movement * 3;
  const footY = sceneH * .89;
  c.save();
  c.translate(rect.x, rect.y);
  const backdrop = orange ? assets.feltDoorstep : assets.riverbendDiorama;
  c.fillStyle = '#c0a07c';
  c.fillRect(0, 0, rect.w, sceneH);
  if (backdrop) {
    const sw = backdrop.width * (orange ? .98 : .72);
    const sh = Math.min(backdrop.height * .77, sw * sceneH / rect.w);
    c.drawImage(backdrop, 0, backdrop.height * (orange ? .83 : .99) - sh,
      sw, sh, 0, 0, rect.w, sceneH);
  }
  const prop = size * (orange ? .37 : .55);
  c.save();
  c.translate(footX + size * (orange ? -.32 : .38) + movement * (orange ? 3 : -3), footY - size * .035);
  c.rotate((orange ? -.10 : -.16) + movement * .04);
  if (orange) {
    if (assets.bentoParcels) {
      const side = assets.bentoParcels.height;
      c.drawImage(assets.bentoParcels, side * 2, 0, side, side, -prop*.55, -prop*.84, prop, prop);
    } else if (assets.wrapCloth) c.drawImage(assets.wrapCloth, -prop*.65, -prop*.5, prop*1.3, prop);
  } else {
    c.translate(-prop*.6, -prop*.46);
    drawMomoPrint(c, assets.riverbendDiorama, prop);
  }
  c.restore();
  const settings = host.engine.state.settings;
  if (orange && !opened) {
    c.translate(2*footX, 0);
    c.scale(-1, 1);
  }
  host.brush.drawRelitCat(c, id, opened ? 1 : 0,
    footX, footY, size, host.getCatBounce(), clock, settings.reducedMotion,
    MOOD_VISUALS[settings.mood], {dx:.2,dy:-.9,hasLit:false});
  c.restore();

  const label = orange ? '小橘的饭兜' : '墨墨的旧相纸';
  paintText(c, label, rect.x+6, rect.y+sceneH+21, compact ? 18 : 21, '#304c3c', 'left', 700);
  const prompt = opened ? '再看一眼' : orange ? '碰碰饭兜' : '看看相纸';
  paintText(c, prompt, rect.x+rect.w-6, rect.y+sceneH+21, 13, '#745738', 'right', 500);
  const words = opened
    ? orange ? '“搬来那晚喝的汤，也是这个味儿。我们去问问谁家正揭锅？”' : '“栏杆底下有半截尾巴。你陪我去河湾，看看它是谁的？”'
    : orange ? '小橘把饭兜往爪边拢了拢，鼻尖朝着院门嗅了嗅。' : '墨墨按着卷起的纸角。木栏下面，有一小截影子。';
  const font = compact ? 15 : 17;
  wrapChineseLines(c, words, rect.w-12, font).forEach((line,i) =>
    paintText(c, line, rect.x+6, rect.y+sceneH+49+i*(font+5), font, '#443b32', 'left', 500));
  host.registerBtn({id:'roster_preview_pose', label:prompt,
    rect:{...rect,h:sceneH+35},run:()=>{
      host.stepCatPosePreview();
      host.triggerCatBounce();
      return 'ripple';
    }});
  if (status && (opened || !compact)) paintText(c, status, rect.x+6, rect.y+rect.h-6, 13, '#695841','left',500);
}
