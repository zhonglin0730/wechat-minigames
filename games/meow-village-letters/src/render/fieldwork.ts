import { ITEMS_CATALOG } from '../content/open-world.ts';
import { MEALS, mealKinds, secretTitle, specimenIds, specimenMeasure, TOWN_SECRETS } from '../core/fieldwork.ts';
import type { FieldworkState } from '../core/fieldwork.ts';
import type { Rect } from '../core/slice.ts';
import type { DestinationTownId } from '../core/types.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText } from './ui-primitives.ts';

export function mealStatus(field: FieldworkState): string {
  return mealKinds.filter((k) => field.buffs[k] > 0).map((k) => MEALS[k].name + '×' + field.buffs[k]).join(' ');
}

// 每镇在背景美术上的三个参考点；小视口裁切后就近落在未被控件占用的景物上。
const anchors: Record<DestinationTownId, number[][]> = {
  riverbend: [[.20,.46],[.36,.57],[.81,.58]], wheatfield: [[.33,.42],[.75,.55],[.21,.61]],
  bambooshade: [[.21,.40],[.76,.53],[.31,.63]], mistsong: [[.66,.44],[.28,.58],[.83,.60]],
  breezeport: [[.20,.61],[.69,.48],[.85,.58]], starhill: [[.70,.39],[.26,.54],[.76,.60]],
};

type SceneBox = { drawX: number; drawY: number; drawW: number; drawH: number };
let lastLayout: { key: string; slots: Array<Rect | undefined> } | undefined;

function placeSecrets(town: DestinationTownId, w: number, minY: number, maxY: number, stage: SceneBox, obstacles: Rect[]) {
  const key = [town, w, minY, maxY, stage.drawX, stage.drawY, stage.drawW, stage.drawH,
    ...obstacles.map((r) => [r.x, r.y, r.w, r.h].join(','))].join('/');
  if (key === lastLayout?.key) return lastLayout.slots;
  const slots = anchors[town].map(([ax, ay]) => {
    const nominalX = stage.drawX + ax * stage.drawW;
    const nominalY = stage.drawY + ay * stage.drawH;
    let best: Rect | undefined;
    let distance = Infinity;
    for (let y = minY; y + 44 <= maxY; y += 16) {
      for (let x = 6; x + 44 <= w - 6; x += 16) {
        const score = (x + 22 - nominalX) ** 2 + (y + 22 - nominalY) ** 2;
        if (score >= distance || obstacles.some((r) => x < r.x + r.w + 2 && x + 46 > r.x && y < r.y + r.h + 2 && y + 46 > r.y)) continue;
        best = { x, y, w: 44, h: 44 };
        distance = score;
      }
    }
    if (best) obstacles.push(best);
    return best;
  });
  lastLayout = { key, slots };
  return slots;
}

export function renderFieldSecrets(host: WorldHostContext, c: CanvasRenderingContext2D, town: DestinationTownId,
  w: number, minY: number, maxY: number, stage: SceneBox, obstacles: Rect[], clockSec: number) {
  const field = host.engine.state.world.fieldwork;
  const slots = placeSecrets(town, w, minY, maxY, stage, obstacles);
  TOWN_SECRETS[town].forEach(([object], index) => {
    const best = slots[index];
    if (!best) return;
    const found = field.discoveries.includes(town + '_' + index);
    const x = best.x + 22;
    const y = best.y + 22;
    c.save();
    c.globalAlpha = found ? .5 : host.engine.state.settings.reducedMotion ? .9 : .82 + .16 * Math.sin(clockSec * 2 + index);
    paintText(c, found ? '✧' : '✦', x, y, found ? 13 : 18, '#ffdf91', 'center', 600, true);
    c.restore();
    host.registerBtn({
      id: 'field_secret_' + town + '_' + index,
      label: '轻触' + object,
      rect: best,
      run: () => {
        const result = host.engine.discoverScenicSecret(town, index);
        host.showToast(result.message);
        host.save();
        return result.ok ? 'stampChord' : 'woodKnock';
      },
    });
  });
}

function drawSpecimenStamp(c: CanvasRenderingContext2D, itemId: string, lit: boolean, x: number, y: number) {
  const isFish = ITEMS_CATALOG[itemId].category === 'fish' || itemId === 'golden_koi';
  const isArtifact = ITEMS_CATALOG[itemId].category === 'quest';
  c.save();
  c.translate(x, y);
  c.fillStyle = lit ? isFish ? '#528c89' : '#b28048' : '#c6bbab';
  c.beginPath();
  if (isFish) {
    c.moveTo(-11, 0);
    c.quadraticCurveTo(0, -14, 13, 0);
    c.quadraticCurveTo(0, 13, -11, 0);
    c.lineTo(-17, 6);
    c.lineTo(-17, -6);
  } else if (isArtifact) {
    c.arc(0, 2, 10, 0, Math.PI * 2);
    c.moveTo(-3, -12);
    c.lineTo(3, -12);
    c.lineTo(3, -6);
    c.lineTo(-3, -6);
  } else {
    c.moveTo(-8, 11);
    c.quadraticCurveTo(-17, -8, 10, -12);
    c.quadraticCurveTo(16, 5, -8, 11);
  }
  c.closePath();
  c.fill();
  if (lit && isFish) {
    c.fillStyle = '#f3e7cb';
    c.beginPath();
    c.arc(6, -2, 1.7, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function renderMuseum(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number) {
  const field = host.engine.state.world.fieldwork;
  const box = host.drawModalSheet(c,w,h,490,'博物手账','museum_close',() => host.setMuseumOpen(false));
  const donated = Object.values(field.records).filter((r) => r.donated).length;
  paintText(c,'已捐 ' + donated + '/' + specimenIds.length + ' 件 · 秘密 ' + field.discoveries.length + '/18 ' + secretTitle(field),box.x+14,box.y+63,12,'#614928','left',600);
  const pageSize = 4;
  const pages = Math.ceil(specimenIds.length/pageSize);
  const page = Math.max(0,Math.min(pages-1,host.museumPage));
  specimenIds.slice(page*pageSize,(page+1)*pageSize).forEach((id,index) => {
    const row = field.records[id];
    const y = box.y + 82 + index*67;
    const name = ITEMS_CATALOG[id].name;
    const tone = row?.donated ? '#477361' : '#806d57';
    drawSpecimenStamp(c, id, !!row?.donated, box.x + 30, y + 22);
    paintText(c,name,box.x+50,y+15,13,'#263e38','left',700);
    paintText(c,row ? specimenMeasure(id,row.best)+' · '+row.count+'件' : '等你亲手发现',box.x+50,y+35,11,tone,'left',500);
    host.drawBtn(c,'museum_donate_'+id,row?.donated ? '已入藏' : '捐一件',{x:box.x+box.w-82,y,w:68,h:44},row?.donated ? 'ghost':'secondary','day',()=>{
      const res=host.engine.donateToMuseum(id); host.showToast(res.message); if (res.ok) host.save();
      return res.ok ? 'stampChord':'paperTap';
    },11);
  });
  const y = box.y+box.h-58;
  const stories = host.engine.state.world.islands?.stories.length ?? 0;
  host.drawBtn(c, 'museum_island_log', '离岛见闻 · ' + stories + ' / 3',
    { x: box.x + 14, y: y - 52, w: box.w - 28, h: 44 }, 'secondary', 'day',
    () => { host.openIslandLog(); return 'paperTap'; }, 12);
  host.drawBtn(c,'museum_prev','上一页',{x:box.x+14,y,w:76,h:44},'ghost','day',()=>{host.setMuseumPage((page+pages-1)%pages);return 'paperTap';},12);
  paintText(c,(page+1)+' / '+pages,box.x+box.w/2,y+22,12,'#6a5748','center',600);
  host.drawBtn(c,'museum_next','下一页',{x:box.x+box.w-90,y,w:76,h:44},'ghost','day',()=>{host.setMuseumPage((page+1)%pages);return 'paperTap';},12);
}
