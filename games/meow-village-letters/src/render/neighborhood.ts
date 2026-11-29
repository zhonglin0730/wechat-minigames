import { foodCells } from './kitchen-stove.ts';
import { printSpecimen } from './fieldwork.ts';
import { ovalArc } from './paths.ts';
import type { WorldHostContext } from './screens-world.ts';
import { ALL_PHOTOS } from '../content/catalog.ts';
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
  const left=box.x+16, inner=box.w-32, top=box.y+110;
  const jar=host.brush.getAssets().teaJar;
  const artH=Math.min(inner/2,box.h-308);
  if(jar){
    const frame=jar.height/2;
    c.drawImage(jar,0,life.teaCakes?frame:0,jar.width,frame,left,top,inner,artH);
  }
  const y=top+artH+26;
  paintText(c,'鲜芽茶饼',left,y,20,'#294936','left',700);
  paintText(c,session+' · '+clock.dayKey.slice(5).replace('-','月')+'日',left+inner,y,14,'#736046','right',500);
  paintText(c,'每饼 '+price+' 喵币',left,y+38,21,'#9c4e32','left',700);
  paintText(c,'罐里 '+life.teaCakes+' 饼',left+inner,y+38,16,'#294936','right',600);
  c.fillStyle='#cbb89b';c.fillRect(left,y+61,inner,1);
  paintText(c,(clock.hour<12?'中午十二点':'午夜零点')+'换价。茶饼可留在罐里慢慢卖。',left,y+82,14,'#665641','left',500);
  const width=(inner-8)/2;
  for(const [i,buy] of [true,false].entries()){
    const available=buy?engine.state.world.coins>=price:life.teaCakes>0;
    host.drawBtn(c,buy?'tea_buy':'tea_sell',buy?'买一饼入罐':'取一饼卖出',
      {x:left+i*(width+8),y:box.y+box.h-58,w:width,h:46},available?(buy?'accent_green':'secondary'):'ghost','day',()=>{
        host.showToast(tradeTea(engine.state,engine.getEffectiveClockParts(),buy));
        host.save();return 'paperTap';
      },15);
  }
}

// 在现有场景空隙里画实物；44 像素触区与顶栏、猫、来信和下方操作区留开间距。
export function courtyardObjects(host: WorldHostContext, c: CanvasRenderingContext2D, w:number, h:number, seconds:number,
  occupied: Rect[], open:(slot:Slot)=>void): Record<Slot,Rect|null> {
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
  const anchors:Record<Slot,Rect|null>={wall:null,table:null};
  for (const slot of ['wall','table'] as const) {
    const r=place(slot==='wall'?0.86:0.68,slot==='wall'?0.245:0.285);
    if(!r)continue;
    anchors[slot]=r;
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
  return anchors;
}

export function renderExhibitPreview(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,inset:number,
  slot:Slot,anchor:Rect,id:string|null,select:(id:string|null)=>void,leave:(saved:boolean)=>void):void {
  const save=host.engine.state;
  const choices=[null,...courtyardCollection(save)];
  const idx=Math.max(0,choices.findIndex(p=>(p?.id??null)===id));
  const piece=choices[idx];
  drawExhibit(host,c,anchor,slot,piece);
  const top=Math.max(8,inset);
  host.drawBtn(c,'display_close','先放回去',{x:12,y:top,w:96,h:44},'ghost','day',()=>{
    leave(false);return 'paperTap';
  },15);
  const panelH=188, y=h-panelH;
  c.fillStyle='#f5e8d2';c.fillRect(0,y,w,panelH);
  c.fillStyle='#ac8a64';c.fillRect(0,y,w,2);
  // 手边的大样和窗下的小框共用绘制，保留院子本身的大小和落点。
  c.save();c.translate(61,y+57);c.rotate(-.04);c.scale(1.85,1.85);
  drawExhibit(host,c,{x:-22,y:-22,w:44,h:44},slot,piece);
  c.restore();
  paintText(c,piece?.name??(slot==='wall'?'空相框':'廊下的陈列台'),115,y+38,17,'#354638','left',700);
  const caption=piece ? (ALL_PHOTOS[piece.id] || slot==='table' ? piece.caption : kindName[piece.kind]) : slot==='wall' ? '把窗下留空' : choices.length>1 ? '挑一件摆在木台上' : '做好的料理可以摆在这里';
  paintText(c,caption,115,y+65,14,'#655640','left',500);
  const side=12, arrowW=62, btnY=h-63;
  if(choices.length>1) {
    host.drawBtn(c,'frame_prev','上一件',{x:side,y:btnY,w:arrowW,h:46},'ghost','day',()=>{
      select(choices[(idx+choices.length-1)%choices.length]?.id??null);return 'paperTap';
    },14);
    host.drawBtn(c,'frame_next','下一件',{x:w-side-arrowW,y:btnY,w:arrowW,h:46},'ghost','day',()=>{
      select(choices[(idx+1)%choices.length]?.id??null);return 'paperTap';
    },14);
  }
  const bx=side+arrowW+7;
  host.drawBtn(c,'frame_place',slot==='table' ? (piece?'摆在廊下':'留空木台') : (piece?'挂在窗下':'留空相框'),{x:bx,y:btnY,w:w-2*bx,h:46},'accent_green','day',()=>{
    if(arrangeDisplay(save,slot,piece?.id??null)){host.save();leave(true);}
    return 'paperTap';
  },16);
}

function drawExhibit(host: WorldHostContext, c:CanvasRenderingContext2D,r:Rect,slot:Slot,piece:DisplayPiece|null):void {
  const x=r.x+22,y=r.y+22;
  c.save();
  if(slot==='wall'){
    c.fillStyle='rgba(59,38,25,.48)';c.fillRect(x-21,y-15,44,35);
    c.fillStyle='#704c35';c.fillRect(x-22,y-18,44,35);
    c.fillStyle='#b99162';c.fillRect(x-20,y-16,40,31);
    c.fillStyle='#f1deba';c.fillRect(x-18,y-14,36,27);
  }
  else {
    c.fillStyle='rgba(53,38,25,.24)';c.beginPath();ovalArc(c,x+1,y+17,21,4,0,0,Math.PI*2);c.fill();
    c.fillStyle='#714e35';c.fillRect(x-16,y+8,5,10);c.fillRect(x+11,y+8,5,10);
    c.fillStyle='#936943';c.fillRect(x-21,y+4,42,6);
    c.fillStyle='#d2a670';c.beginPath();c.moveTo(x-21,y+4);c.lineTo(x-16,y-2);c.lineTo(x+17,y-2);c.lineTo(x+21,y+4);c.closePath();c.fill();
    c.fillStyle='#a4a37d';c.fillRect(x-9,y+1,18,5);
  }
  if(piece){
    if (ALL_PHOTOS[piece.id]) {
      host.brush.drawPhotoOrIllust(c,{x:x-16,y:y-12,w:32,h:23},piece.id,null,true);
    } else if (piece.id.startsWith('specimen_')) {
      printSpecimen(host,c,piece.id.slice(9),{x:x-17,y:y-14,w:34,h:22});
    } else if (piece.kind==='dish' && host.brush.getAssets().kitchenFood && foodCells[piece.id]!==undefined) {
      const image=host.brush.getAssets().kitchenFood!, cell=foodCells[piece.id], side=image.width/3;
      c.drawImage(image,cell%3*side,Math.floor(cell/3)*side,side,side,x-16,y-23,32,32);
    } else if (piece.kind === 'card') {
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

  }
  c.restore();
}
