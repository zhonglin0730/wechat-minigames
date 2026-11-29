import type { WorldHostContext } from './screens-world.ts';
import { paintText } from './ui-primitives.ts';
import { arrangeDisplay, courtyardCollection } from '../core/courtyard-collection.ts';
import { collectStardust, meteorVisible, neighbors, teaQuote, tradeTea, wishOnMeteor, type DisplayPiece } from '../core/neighbors.ts';
import type { Rect } from '../core/slice.ts';

type Slot = 'wall' | 'table';
const kindName = { fish: '鱼拓', card: '明信片', dish: '料理', keepsake: '信物' };

export function renderTea(host: WorldHostContext, c: CanvasRenderingContext2D, box: Rect): void {
  const {engine} = host;
  const clock = engine.getEffectiveClockParts();
  const {price, session} = teaQuote(clock);
  const life = neighbors(engine.state);
  const x = box.x + 20, y = box.y + 125;
  paintText(c, '鲜芽茶饼', x, y, 20, '#244b39', 'left', 700);
  paintText(c, clock.dayKey + ' · ' + session, x, y + 30, 13, '#665437', 'left');
  paintText(c, '每饼 ' + price + ' 喵币', x, y + 75, 24, '#a1472f', 'left', 700);
  paintText(c, '茶罐里有 ' + life.teaCakes + ' 饼', x, y + 113, 14, '#314b37', 'left');
  paintText(c, '每日零点、正午换价。封罐久存，茶饼不腐。', x, y + 144, 11, '#625a48', 'left');
  const width = (box.w - 48) / 2;
  for (const [i, buy] of [true, false].entries()) {
    host.drawBtn(c, buy ? 'tea_buy' : 'tea_sell', buy ? '买一饼' : '卖一饼',
      { x: x + i * (width + 8), y: y + 171, w: width, h: 46 }, buy ? 'accent_green' : 'secondary', 'day', () => {
        host.showToast(tradeTea(engine.state, engine.getEffectiveClockParts(), buy));
        host.save();
        return 'paperTap';
      });
  }
}

export function renderCollection(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  slot: Slot, page: number, setPage: (page: number) => void, close: () => void): void {
  const save = host.engine.state;
  const all = courtyardCollection(save);
  const current = neighbors(save)[slot];
  const box = host.drawModalSheet(c, w, h, 480, slot === 'wall' ? '窗下的相框' : '廊下的陈列台', 'display_close', close);
  const x = box.x + 16;
  paintText(c, current ? '正在展示 · ' + current.name : '这里可以摆一份自己的回忆', x, box.y + 73, 14, '#284d39', 'left');
  if (!all.length) {
    for (const [i,line] of ['给阿噗装一船货，或亲手做一道菜。','钓到的鱼王、读过的天气明信片也能摆在这里。'].entries()) {
      paintText(c, line, x, box.y + 123 + i * 26, 12, '#62513d', 'left');
    }
  }
  const offset = Math.min(page, Math.max(0, Math.ceil(all.length / 4) - 1)) * 4;
  all.slice(offset, offset + 4).forEach((piece, i) => host.drawBtn(c, 'display_item_' + piece.id,
    kindName[piece.kind] + ' · ' + piece.name, { x, y: box.y + 101 + i * 54, w: box.w - 32, h: 46 },
    current?.id === piece.id ? 'accent_green' : 'ghost', 'day', () => {
      if (arrangeDisplay(save, slot, piece.id)) { host.save(); close(); host.showToast('摆好了：' + piece.name); }
      return 'paperTap';
    }));
  const bw = (box.w - 44) / 3;
  const nav = (i:number, id:string, label:string, run:()=>void) => host.drawBtn(c,id,label,
    {x:x+i*(bw+6),y:box.y+box.h-64,w:bw,h:44},'ghost','day',()=>{run();return 'paperTap';});
  if (offset > 0) nav(0,'display_prev','上一页',()=>setPage(page-1));
  if (current) nav(1,'display_clear','收起来',()=>{arrangeDisplay(save,slot,null);host.save();close();});
  if (offset+4<all.length) nav(2,'display_next','下一页',()=>setPage(page+1));
}

// 在现有场景空隙里画实物；44 像素触区与顶栏、猫、来信和下方操作区留开间距。
export function courtyardObjects(host: WorldHostContext, c: CanvasRenderingContext2D, w:number, h:number, seconds:number,
  occupied: Rect[], open:(slot:Slot)=>void): void {
  const engine=host.engine, state=engine.state, life=neighbors(state);
  const clock=engine.getEffectiveClockParts();
  const weather=engine.getWeatherSnapshot().kind;
  const spots = [...occupied];
  const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
  const place=(ax:number,ay:number):Rect|null=>{
    for (const dy of [0,-48,48,-96,96]) for(const dx of [0,-49,49]) {
      const r={x:clamp(Math.round(w*ax)-22+dx,6,w-50),y:clamp(Math.round(h*ay)-22+dy,82,h-173),w:44,h:44};
      if(spots.every(s=>r.x+r.w+2<=s.x||s.x+s.w+2<=r.x||r.y+r.h+2<=s.y||s.y+s.h+2<=r.y)){spots.push(r);return r;}
    }
    return null;
  };
  for (const slot of ['wall','table'] as const) {
    const r=place(slot==='wall'?0.86:0.68,slot==='wall'?0.245:0.285);
    if(!r)continue;
    const piece=life[slot];
    drawExhibit(host,c,r,slot,piece);
    host.registerBtn({id:'yard_display_'+slot, label:slot==='wall'?'布置窗下的相框':'布置廊下的陈列台',rect:r,run:()=>{open(slot);return 'paperTap';}});
  }
  if(meteorVisible(clock,weather,engine.meteorPreview) && life.wishDay!==clock.dayKey){
    const r=place(0.44,0.16);
    if(r){
      const phase=state.settings.reducedMotion?0.5:(seconds%3)/3;
      const x=r.x+8+26*phase, y=r.y+9+18*phase;
      c.save();c.strokeStyle='#f0d897';c.lineWidth=2;c.beginPath();c.moveTo(x-15,y-8);c.lineTo(x,y);c.stroke();c.restore();
      paintText(c,'✦',x,y,19,'#fffbd5','center',700);
      host.registerBtn({id:'wish_meteor',label:'向划过夜空的流星许愿',rect:r,run:()=>{
        if(wishOnMeteor(state,engine.getEffectiveClockParts(),engine.getWeatherSnapshot().kind,engine.meteorPreview)){
          host.save();host.showToast('愿望化作星光。明天到小院石阶看看。');
        }return 'lanternChime';
      }});
    }
  }
  if(life.wishes.some(day=>day<clock.dayKey)){
    const r=place(0.27,0.63);
    if(r){
      paintText(c,'✧',r.x+22,r.y+23,32,'#f0d075','center',700);
      host.registerBtn({id:'collect_stardust',label:'拾起石阶上的星尘碎片',rect:r,run:()=>{
        const qty=collectStardust(state,engine.getEffectiveClockParts().dayKey);
        host.save();host.showToast('石阶上捡到星尘碎片 ×'+qty);return 'lanternChime';
      }});
    }
  }
}

function drawExhibit(host: WorldHostContext, c:CanvasRenderingContext2D,r:Rect,slot:Slot,piece:DisplayPiece|null):void {
  const x=r.x+22,y=r.y+22;
  c.save();
  if(slot==='wall'){c.fillStyle='#694936';c.fillRect(x-15,y-13,30,26);c.fillStyle='#dfcea1';c.fillRect(x-12,y-10,24,20);}
  else{c.fillStyle='#99764d';c.fillRect(x-13,y+4,26,3);}
  if(piece){
    if (piece.kind === 'card') {
      c.rotate(0);c.fillStyle='#fff0cf';c.fillRect(x-12,y-10,24,16);
      c.fillStyle='#749480';c.fillRect(x-10,y-8,12,12);
      c.fillStyle='#bf684c';c.fillRect(x+6,y-8,4,4);
    } else if (piece.id === 'paddle') {
      host.brush.drawCourtyardProp(c,4,x,y-2,37);
    } else if (piece.kind === 'keepsake' && piece.id.startsWith('gift_')) {
      const icons: Record<string,number> = {gift_riverbend:10,gift_wheatfield:5,gift_bambooshade:9,gift_mistsong:3,gift_breezeport:10,gift_starhill:4};
      host.brush.drawCraftIcon(c,icons[piece.id] ?? 5,x,y-4,34);
    } else {
      const symbol = piece.kind === 'fish' ? '🐟' : piece.kind === 'dish' ? '🍲' : '✦';
      paintText(c,symbol,x,y-2,22,'#b86a35','center',700);
    }
  }else{
    if (slot === 'wall') paintText(c,'❀',x,y,12,'#ac9169','center');
    else { c.fillStyle='#d5c49a';c.fillRect(x-10,y-1,20,4); }
  }
  c.restore();
}
