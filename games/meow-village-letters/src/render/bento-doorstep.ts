import type { BentoId, CatId, RealTimePeriod, WeatherKind } from '../core/types.ts';
import { BENTO_CATALOG, CAT_PROFILES } from '../content/catalog.ts';
import { CraftUiBrush, MOOD_VISUALS, paintText } from './ui-primitives.ts';
import { paintDoorstep, lightDoorstep } from './doorstep.ts';
import type { UiButton } from './pilot-app.ts';

interface PackingScene {
  cat: CatId;
  pressedId: string | null;
  packed: BentoId | null;
  town: string;
  time: string;
  charmIcon: number | null;
  lift: number;
  departure: number | null;
  reduced: boolean;
  topInset: number;
  clock: number;
  period: RealTimePeriod;
  weather: WeatherKind;

  add: (button: UiButton) => void;
  choose: (food: BentoId) => void;
  remove: () => void;
  route: () => void;
  close: () => void;
  send: UiButton['run'];
}

export const SENDOFF_SECONDS = 2.85;

// 两只后爪在十六格原画中的爪垫位置，单位是像素。
const REAR_PADS = {
  dry: [
    [[20,97],[20,97],[20,96],[19,94],[19,92],[18,92],[18,93],[18,93],[17,93],[18,93],[18,93],[19,93],[21,92],[20,93],[19,94],[19,96]],
    [[44,96],[43,96],[43,96],[42,96],[41,96],[41,96],[39,95],[38,95],[38,94],[38,95],[38,96],[38,97],[39,98],[40,98],[41,97],[43,97]],
  ],
  wet: [
    [[18,97],[18,96],[18,95],[18,94],[18,92],[18,92],[17,92],[17,93],[16,93],[16,93],[18,93],[19,92],[22,93],[19,93],[19,94],[19,95]],
    [[42,95],[42,95],[41,95],[41,95],[40,95],[40,95],[38,95],[37,95],[37,95],[37,95],[37,96],[38,97],[38,98],[39,98],[40,97],[41,96]],
  ],
};

function smoothUnit(value: number) {
  const u = Math.max(0, Math.min(1, value));
  return u * u * (3 - 2 * u);
}

// 三次贝塞尔经过阶下石板、院门和门外落点。沿整条弧线量距离，换脚不会重置速度。
function pathAt(t: number) {
  const b = 1 - t;
  return {
    x: b*b*b*.40 + 3*b*b*t*.68 + 3*b*t*t*.551 + t*t*t*.721,
    y: b*b*b*.487 + 3*b*b*t*.538 + 3*b*t*t*.656 + t*t*t*.751,
  };
}

const pathLengths = [0];
const pathSamples = 48;
for (let i = 1; i <= pathSamples; i++) {
  const a = pathAt((i - 1) / pathSamples), b = pathAt(i / pathSamples);
  // 院景宽高比为 2:3。
  pathLengths.push(pathLengths[i-1] + Math.hypot((b.x-a.x)*2/3, b.y-a.y));
}

export function courtyardRunPoint(progress: number) {
  const distance = progress * pathLengths[pathSamples];
  let lo = 0, hi = pathSamples;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pathLengths[mid] < distance) lo = mid;
    else hi = mid;
  }
  const part = (distance - pathLengths[lo]) / (pathLengths[hi] - pathLengths[lo]);
  return pathAt((lo + part) / pathSamples);
}

export function renderBentoDoorstep(c: CanvasRenderingContext2D, brush: CraftUiBrush, w: number, h: number, s: PackingScene): void {
  const assets = brush.getAssets();
  const departing = s.departure !== null;
  const t = s.departure ?? 0;
  const wet = s.weather === 'rain' || s.weather === 'snow';
  const atlas = wet ? assets.xiaojuRaincoat ?? assets.xiaojuSendoff : assets.xiaojuSendoff;
  const wide = departing && s.cat === 'xiaoju' && !s.reduced && t >= .32 && !!assets.openCourtyardGate && !!atlas;
  const size = Math.min(w, h * .67);
  const catSize = size * .53;
  const catX = w * .35, catY = h * .635;
  const lighting = () => lightDoorstep(c, w, h, s.period, s.weather, s.clock, s.reduced, wide);
  let x = catX, ground = catY, side = catSize, rise = 0, squash = 1;
  let pawDx = 0, pawDy = 0;
  const rearFeet: {u: number; v: number; grip: number; tuck: number; stoneX: number; stoneY: number}[] = [];
  let shoulderDip = 0, hipDip = 0, sway = 0;
  let frame = s.reduced || t >= .13 ? 1 : 0;
  if (wide && assets.openCourtyardGate) {
    const yard = assets.openCourtyardGate;
    const jump = Math.min(1, Math.max(0, (t - .35) / .16));
    const elapsed = Math.min(1, Math.max(0, (t - .57) / .43));
    // 落稳后先迈一个小步，再连贯地加快脚步。
    const run = elapsed * (.78 + .22 * elapsed);
    const point = run > 0 ? courtyardRunPoint(run)
      : {x: .275 + .125 * jump, y: .409 + .078 * jump};
    // 三个小跑周期，每周期两组对角爪交班；躯干一直向前。
    const beat = Math.min(11, Math.floor(run * 12));
    frame = run > 0 ? 4 + Math.min(47, Math.floor(run * 48)) % 16 : jump > 0 && jump < 1 ? 2 : 3;
    if (t >= .51 && t < .57) squash = 1 - .10 * Math.sin(Math.PI * (t - .51) / .06);

    // 用上一个镜头的小橘尺寸和脚底位置接镜。只跟台阶落差的一部分，给跳弧与落点留空间。
    const fullW = Math.max(w, h * yard.width / yard.height);
    const closeW = Math.max(fullW, catSize / .119);
    const progress = Math.min(1, Math.max(0, (t - .66) / .31));
    const reveal = progress * progress * (3 - 2 * progress);
    const dw = closeW * Math.pow(fullW / closeW, reveal);
    const dh = dw * yard.height / yard.width;
    const followY = .409 + (point.y - .409) * .80;
    const dx = Math.max(w - dw, Math.min(0, (catX - dw * point.x) * (1 - reveal) + (w - dw) / 2 * reveal));
    const dy = Math.max(h - dh, Math.min(0, (catY - dh * followY) * (1 - reveal) + (h - dh) / 2 * reveal));
    c.drawImage(yard, dx, dy, dw, dh);
    x = dx + dw * point.x;
    ground = dy + dh * point.y;
    side = dw * (.119 + .108 * Math.max(0, point.y - .41));
    rise = run > 0 ? 0 : dh * .032 * 4 * jump * (1 - jump);
    if (run > 0) {
      const pads = atlas === assets.xiaojuRaincoat ? REAR_PADS.wet : REAR_PADS.dry;
      for (let foot = 0; foot < 2; foot++) {
        // 每只爪跨两个半步。下一只提前接地，旧爪随后抬起再向腹下折回。
        const contactStride = foot + 2 * Math.floor((run * 6 - foot + .13) / 2);
        const phase = run * 6 - contactStride;
        const pad = pads[foot][frame - 4], contact = pads[foot][foot * 8];
        const stone = courtyardRunPoint(Math.max(0, Math.min(1, (contactStride + .23) / 6)));
        const contactSize = dw * (.119 + .108 * Math.max(0, stone.y - .41));
        const grip = contactStride < 0 ? 0 : smoothUnit((phase + .13) / .22) * (1 - smoothUnit((phase - .53) / .52));
        const swing = Math.max(0, Math.min(1, (phase - .58) / 1.29));
        const tuck = Math.sin(Math.PI * swing) ** 2 * smoothUnit(run * 24);
        rearFeet.push({u: pad[0] / 112, v: pad[1] / 112, grip, tuck,
          stoneX: dx + stone.x * dw + (contact[0] / 112 - .5) * contactSize,
          stoneY: dy + stone.y * dh + (contact[1] / 112 - .91) * contactSize});
      }
      const gait = run * 6 * Math.PI;
      const weight = Math.min(1, run * 24);
      shoulderDip = side * weight * .014 * Math.sin(gait - .26);
      hipDip = -side * weight * .019 * Math.sin(gait - .94);
      sway = side * weight * .010 * Math.sin(gait - .32);
      // 承重时固定支点，换脚前后用平滑曲线把支点移给另一只爪。
      const phase = run * 12 - beat;
      const transfer = Math.max(0, Math.min(1, (phase - .5) / .64 + .5));
      const eased = transfer * transfer * (3 - 2 * transfer);
      const planted = courtyardRunPoint((beat + eased) / 12);
      pawDx = (planted.x - point.x) * dw;
      pawDy = (planted.y - point.y) * dh;
    }
  } else {
    const stage = paintDoorstep(c, w, h, assets.feltDoorstep ?? assets.courtyardDiorama);
    if (!departing && assets.wrapCloth) {
      c.drawImage(assets.wrapCloth, stage.x + stage.w * 216 / 720, stage.y + stage.h * 546 / 1080,
        stage.w * 288 / 720, stage.h * 240 / 1080);
    }
  }
  if (departing && s.cat === 'xiaoju' && atlas) {
    const shadowSize = side * .29 / (1 + rise / side);
    c.save();
    c.translate(x, ground);
    c.scale(1, .22);
    c.fillStyle = 'rgba(65,45,27,.20)';
    c.beginPath(); c.arc(0, 0, shadowSize, 0, 2 * Math.PI); c.fill();
    c.restore();
    const running = frame >= 4;
    const columns = running ? 6 : 3, cell = atlas.width / columns;
    const index = running ? frame - 4 : frame;
    const left = x - side / 2, top = ground - rise - side * squash * .91;
    const sx = (index % columns) * cell;
    const sy = (running ? 4 * cell : 0) + Math.floor(index / columns) * cell;
    if (frame < 4) {
      c.drawImage(atlas, sx, sy, cell, cell, left, top, side, side * squash);
    } else {
      // 肩背按路径移动，腿从腹部下缘向固定脚点倾斜。
      const split = Math.round(cell * .70), joint = top + side * split / cell;
      // 前肩先承重，后胯略晚反摆。两侧位移按肩、胯在画格里的位置插值。
      const tilt = (shoulderDip - hipDip) / (.52 * side);
      const middle = (shoulderDip + hipDip) / 2;
      c.save();
      c.transform(1, tilt, 0, 1, sway, middle - tilt * x);
      c.drawImage(atlas, sx, sy, cell, split, left, top, side, joint - top);
      c.restore();

      // 腿部上沿接随肩胯倾斜的腹线，下沿仍贴石板。沿对角线分成两片映射。
      const leg = ground - joint, right = left + side;
      // 独立变换后腿、腹下过渡区与前腿。承重期间后爪垫在院景中的位置恒定。
      const feet = rearFeet.map(foot => {
        const toe = left + side * foot.u, sole = top + side * foot.v;
        const depth = (sole - joint) / leg;
        const dip = middle + tilt * (toe - x);
        const lockX = (foot.stoneX - toe - (1 - depth) * sway) / depth;
        const lockY = (foot.stoneY - sole - (1 - depth) * dip) / depth;
        return {x: toe, dx: foot.grip * lockX + (1 - foot.grip) * (pawDx + side * .050 * foot.tuck),
          dy: foot.grip * lockY + (1 - foot.grip) * (pawDy - side * .079 * foot.tuck)};
      });
      const fore = {x: left + side * .55, dx: pawDx, dy: pawDy};
      const edges = [{...feet[0], x: left}, ...feet, fore, {...fore, x: right}];
      for (let strip = 0; strip < edges.length - 1; strip++) {
        const {x: lo, dx: lx, dy: ly} = edges[strip];
        const {x: hi, dx: rx, dy: ry} = edges[strip + 1];
        const lowerX = (rx - lx) / (hi - lo), lowerY = (ry - ly) / (hi - lo);
        const leftDip = middle + tilt * (lo - x), rightDip = middle + tilt * (hi - x);
        for (const upper of [true, false]) {
          c.save();
          c.translate(0, joint);
          c.transform(upper ? 1 : 1 + lowerX, upper ? tilt : lowerY, ((upper ? rx : lx) - sway) / leg,
            1 + ((upper ? ry : ly) - (upper ? rightDip : leftDip)) / leg,
            upper ? sway : sway - lowerX * lo, upper ? middle - tilt * x : leftDip - lowerY * lo);
          c.beginPath();
          c.moveTo(lo, 0);
          if (upper) c.lineTo(hi, 0);
          c.lineTo(hi, leg);
          if (!upper) c.lineTo(lo, leg);
          c.closePath();
          c.clip();
          c.drawImage(atlas, sx, sy + split, cell, cell - split, left, 0, side, side * (1 - split / cell));
          c.restore();
        }
      }
    }
    lighting();
    return;
  }
  c.save();
  const waitingX = w * .26, waitingY = h * .59;
  c.translate(waitingX * 2, 0);
  c.scale(-1, 1);
  brush.drawRelitCat(c, s.cat, departing ? 0 : 1, waitingX, waitingY, catSize, 0, s.clock, s.reduced,
    MOOD_VISUALS.day, {dx: -.5, dy: -.8, hasLit: false});
  c.restore();
  if (departing) {
    lighting();
    return;
  }
  const foods = ['nori_riceball', 'sesame_riceball'] as const;
  const ink = '#3f3026';
  function slip(x: number, y: number, sw: number, sh: number, color = '#fff1cf') {
    brush.drawBadge(c, {x, y, w: sw, h: sh}, {materialIdx: 6, tint: color, tintAlpha: .89,
      edgeHex: '#ae906b', stitchHex: 'rgba(143,109,74,.40)', radius: Math.min(12, sh / 3),
      shadow: false});

  }
  const riceY = h * .81, plateSize = Math.min(size * .24, h * .145);
  const centreX = w * .50, centreY = h * .65;
  if (s.charmIcon !== null) brush.drawCraftIcon(c, s.charmIcon, w * .75, h * .57, size * .13);
  foods.forEach((id, i) => {
    const xx = w * (i ? .73 : .27);
    const selected = s.packed === id;
    if (!selected) brush.drawCraftIcon(c, BENTO_CATALOG[id].craftIconIndex, xx, riceY - plateSize / 2, plateSize);
    else {
      const t = s.reduced ? 1 : 1 - s.lift;
      const side = plateSize * (1 + .16 * t);
      brush.drawCraftIcon(c, BENTO_CATALOG[id].craftIconIndex, xx + (centreX - xx) * t,
        riceY + (centreY - riceY) * t - Math.sin(Math.PI * t) * 24 - side / 2, side);
    }
  });
  lighting();
  const safe = Math.max(s.topInset, 10);
  slip(12, safe + 3, 68, 32);
  paintText(c, '回小院', 46, safe + 19, 16, ink);
  s.add({id: 'close_bag_modal', label: '回小院', rect: {x: 10,y: safe,w: 72,h: 44}, run: () => { s.close(); return 'paperTap'; }});

  const tagW = Math.min(158, w * .45), tagH = 68;
  const tagX = w - tagW - 15, tagY = Math.max(safe + 49, h * .27);
  c.save();
  c.strokeStyle = '#a88860';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(w * .53, h * .39);
  c.quadraticCurveTo(w * .49, tagY + tagH * .61, tagX + 9, tagY + tagH * .45);
  c.stroke();
  c.restore();
  c.save();
  c.translate(tagX + tagW / 2, tagY + tagH / 2);
  c.rotate(.048);
  slip(-tagW / 2, -tagH / 2, tagW, tagH, '#f0d7a6');
  c.fillStyle = '#765437';
  c.beginPath(); c.arc(-tagW / 2 + 8, 0, 3, 0, Math.PI * 2); c.fill();
  paintText(c, s.town, 3, -12, 17, ink, 'center', 650, true);
  paintText(c, s.time, 3, 13, 15, ink);
  c.restore();
  s.add({id: 'bag_route', label: '改行李签，' + s.town + '，' + s.time, rect: {x: tagX,y: tagY,w: tagW,h: tagH},
    run: () => {s.route(); return 'paperTap';}});

  foods.forEach((id, i) => {
    const xx = w * (i ? .73 : .27);
    const selected = s.packed === id;
    const labelY = riceY + 13;
    slip(xx - 42, labelY - 13, 84, 26);
    paintText(c, selected ? '已装进饭兜' : BENTO_CATALOG[id].name, xx, labelY, 16, ink, 'center', selected ? 650 : 500);
    s.add({id: 'bag_bento_' + id, label: '放入' + BENTO_CATALOG[id].name,
      rect: {x: xx - Math.max(46,plateSize / 2), y: riceY - plateSize, w: Math.max(92,plateSize), h: plateSize + 28},
      run: () => {s.choose(id); return 'paperTap';}});
  });
  if (s.packed) {
    const side = Math.max(44, plateSize);
    s.add({id: 'bag_unpack', label: '拿出饭团', rect: {x: centreX - side / 2,y: centreY - side,w: side,h: side}, run: () => {s.remove(); return 'paperTap';}});
  }
  const action = s.packed ? '系好，送' + CAT_PROFILES[s.cat].name + '出门' : '挑个饭团放进布里';
  const bw = s.packed ? 220 : 156, by = h - 56;
  if (s.packed) {
    const rect = {x: (w - bw) / 2, y: by, w: bw, h: 44};
    brush.drawHeroPassButton(c, rect, s.cat, action, null, s.pressedId === 'confirm_depart', 17);
    s.add({id: 'confirm_depart', label: action, rect, run: s.send});
  } else {
    slip((w - bw) / 2, by + 3, bw, 36);
    paintText(c, action, w / 2, by + 21, 17, ink);
  }
}
