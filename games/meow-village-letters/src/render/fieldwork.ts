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

const printOrder = ['crucian_carp','river_shrimp','golden_koi','sea_bream','stream_trout',
  'island_coral_wrasse','island_lotus_perch','island_onsen_char'];

export function printSpecimen(host:WorldHostContext,c:CanvasRenderingContext2D,id:string,box:Rect) {
  const fishCell=printOrder.indexOf(id);
  const assets=host.brush.getAssets();
  const image=fishCell>=0 ? assets.museumPrints : assets.museumFieldPrints;
  const cell=fishCell>=0 ? fishCell : ['wild_chestnut','night_matsutake','wild_honey','star_berry',
    'farm_egg','wheat_flour','otter_watch','tide_chest','island_coral_melon','island_lotus_seed','island_onsen_orange'].indexOf(id);
  if(image && cell>=0) {
    const side=image.width/4;
    // 原拓纸每格上下留白，取出带墨的区域，始终保持鱼身比例。
    const sourceH=side*(fishCell>=0?.82:1);
    const scale=Math.min(box.w/side,box.h/sourceH);
    const dw=side*scale, dh=sourceH*scale;
    c.drawImage(image,(cell%4)*side,Math.floor(cell/4)*side+(side-sourceH)/2,side,sourceH,
      box.x+(box.w-dw)/2,box.y+(box.h-dh)/2,dw,dh);
  } else {
    c.save();c.translate(box.x+box.w/2,box.y+box.h/2);
    const scale=Math.min(box.w,box.h)/36;
    c.scale(scale,scale);drawSpecimenStamp(c,id,true,0,0);c.restore();
  }
}

export function renderMuseum(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number) {
  const world=host.engine.state.world, field=world.fieldwork;
  const box=host.drawModalSheet(c,w,h,Math.min(h-20,600),'博物手账','museum_close',()=>host.setMuseumOpen(false));
  const left=box.x+16, right=box.x+box.w-16, inner=right-left;
  const bottom=box.y+box.h-56;
  const stories=world.islands?.stories.length??0;
  const island=()=>{host.openIslandLog();return 'paperTap' as const;};
  const selected=host.museumSpecimen, record=selected && field.records[selected];
  if(selected && record) {
    const pageY=box.y+64, pageH=bottom-pageY-13;
    c.fillStyle='#ccb99a';c.fillRect(left+2,pageY+3,inner,pageH);
    c.fillStyle='#fcf5e6';c.fillRect(left,pageY,inner,pageH);
    const printH=Math.min(inner*.82,pageH-155);
    const iy=pageY+(pageH-printH-124)/2;
    printSpecimen(host,c,selected,{x:left+12,y:iy,w:inner-24,h:printH});
    const nameY=iy+printH+21;
    paintText(c,ITEMS_CATALOG[selected].name,left+14,nameY,21,'#263e38','left',700,true);
    if(record.donated){
      c.save();c.translate(right-35,nameY);c.rotate(-.08);
      c.strokeStyle='#98402f';c.lineWidth=2;c.strokeRect(-20,-13,40,26);
      paintText(c,'入藏',0,0,15,'#98402f','center',700,true);c.restore();
    }
    paintText(c,'个人纪录  '+specimenMeasure(selected,record.best),left+14,nameY+36,17,'#35483e','left',600);
    paintText(c,`累计找到 ${record.count} 件 · 包里还有 ${world.inventory[selected]??0} 件`,left+14,nameY+65,15,'#655541','left',500);
    host.drawBtn(c,'museum_index','翻回目录',{x:left,y:bottom,w:inner*.45,h:44},'secondary','day',()=>{
      host.selectMuseumSpecimen(null);return 'paperTap';
    },15);
    host.drawBtn(c,'museum_island_log','离岛见闻',{x:left+inner*.45+8,y:bottom,w:inner*.55-8,h:44},'ghost','day',island,15);
    return;
  }
  const donated=Object.values(field.records).filter(r=>r.donated).length;
  paintText(c,`入藏 ${donated}/${specimenIds.length} 件`,left,box.y+65,15,'#534531','left',600);
  paintText(c,`秘密 ${field.discoveries.length}/18 ${secretTitle(field)}`,right,box.y+65,13,'#655541','right',500);
  const ids=[...specimenIds].sort((a,b)=>Number(!!field.records[b])-Number(!!field.records[a]));
  const pages=Math.ceil(ids.length/4), page=Math.min(pages-1,Math.max(0,host.museumPage));
  const rowH=Math.min(88,(bottom-54-(box.y+85))/4);
  ids.slice(page*4,page*4+4).forEach((id,i)=>{
    const row=field.records[id], y=box.y+85+i*rowH;
    const thumb=Math.min(54,rowH-8);
    c.save();
    if(!row) c.globalAlpha=.27;
    printSpecimen(host,c,id,{x:left,y:y+(rowH-thumb)/2,w:thumb,h:thumb});
    c.restore();
    const tx=left+thumb+6;
    paintText(c,ITEMS_CATALOG[id].name,tx,y+rowH/2-10,15,'#2b443a','left',650);
    paintText(c,row ? specimenMeasure(id,row.best) : '尚未找到',tx,y+rowH/2+12,13,'#635a4c','left',500);
    if(row) host.drawBtn(c,'museum_donate_'+id,row.donated?'翻看':world.inventory[id]>0?'捐一件':'看记录',
      {x:right-64,y:y+(rowH-44)/2,w:64,h:44},!row.donated && world.inventory[id]>0?'accent_green':'ghost','day',()=>{
        if(!row.donated && world.inventory[id]>0){
          const result=host.engine.donateToMuseum(id);
          if(result.ok){host.save(); if(result.paper) host.showToast(result.message);}
        }
        host.selectMuseumSpecimen(id);return 'paperTap';
      },14);
    c.fillStyle='#d5c6ad';c.fillRect(left,y+rowH-1,inner,1);
  });
  host.drawBtn(c,'museum_island_log','离岛见闻 · '+stories+'/3',{x:left,y:bottom-50,w:inner,h:44},'secondary','day',island,15);
  host.drawBtn(c,'museum_prev','上一页',{x:left,y:bottom,w:76,h:44},'ghost','day',()=>{host.setMuseumPage((page+pages-1)%pages);return 'paperTap';},14);
  paintText(c,(page+1)+' / '+pages,w/2,bottom+22,14,'#675541');
  host.drawBtn(c,'museum_next','下一页',{x:right-76,y:bottom,w:76,h:44},'ghost','day',()=>{host.setMuseumPage((page+1)%pages);return 'paperTap';},14);
}
