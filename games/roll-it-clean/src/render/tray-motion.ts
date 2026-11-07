import type {Level} from '../core/game';
import {paperPoint} from '../core/geometry';
import type {StorageBoard} from '../core/storage-game';
import type {ArtAssets,CanvasContext} from './types';
import type {Rect,BoardLayout} from './layout';
import {rollDuration} from './motion';
import {smallPaperRoll,storageRack,paperBundle} from './storage-art';
const ease=(t:number)=>1-(1-Math.max(0,Math.min(1,t)))**3;
interface Transfer {id:string;at:number;rollMs:number;arrival:number;settled:number;end:number;from:{x:number;y:number};before:string[];after:string[];pack:string[];packedBefore:number;packedAfter:number;color:number;delivered:boolean;}
/** 规则立即提交；卷起可并行，入架按操作顺序排队。每关最多 24 条。 */
export function createTrayMotion(){
 let transfers:Transfer[]=[];
 const busy=(now:number)=>transfers.some(f=>now<f.end);
 function view(now:number,state:StorageBoard){
  if(!transfers.length)return {tray:state.tray,packed:state.packed};
  const settled=transfers.filter(f=>now>=f.settled).at(-1),first=transfers[0];
  return {tray:settled?.after??first.before,packed:settled?.packedAfter??first.packedBefore};
 }
 return {busy,view,clear(){transfers=[];},
  take(level:Level,id:string,before:StorageBoard,after:StorageBoard,board:Rect,layout:BoardLayout,now:number){
   if(!busy(now))transfers=[];
   const ribbon=level.ribbons.find(r=>r.id===id)!,p=paperPoint(ribbon,ribbon.from==='start'?ribbon.length:0,ribbon.width/2),rollMs=rollDuration(ribbon.length);
   const pack=after.packed>before.packed?[...before.tray,id].filter(n=>level.ribbons.find(r=>r.id===n)!.color===ribbon.color):[];
   const previous=transfers.at(-1),arrival=Math.max(now+rollMs+190,previous?previous.settled+70:0),settled=arrival+(pack.length?150:0);
   transfers.push({id,at:now,rollMs,arrival,settled,end:arrival+(pack.length?620:110),from:{x:board.x+layout.boardX+p.x*layout.boardScale,y:board.y+layout.boardY+p.y*layout.boardScale},before:[...before.tray],after:[...after.tray],pack,packedBefore:before.packed,packedAfter:after.packed,color:ribbon.color,delivered:false});
  },
  deliveries(now:number){const ready=transfers.filter(f=>f.pack.length&&!f.delivered&&now>=f.arrival+570);for(const f of ready)f.delivered=true;return ready.map(f=>({color:f.color,packed:f.packedAfter}));},
  draw(c:CanvasContext,art:ArtAssets,level:Level,state:StorageBoard,rack:Rect,catchPoint:{x:number;y:number},now:number,reduced=false){
   storageRack(c,art,rack,[],state.capacity);
   const cell=(rack.w-12)/8,slot=(i:number)=>({x:rack.x+6+i*cell+1,y:rack.y+7,w:cell-3,h:rack.h-15});
   const roll=(id:string,r:Rect)=>smallPaperRoll(c,art,level.ribbons.find(p=>p.id===id)!.color,r);
   if(reduced||!transfers.length){for(const [i,id] of state.tray.entries())roll(id,slot(i));return;}
   const display=view(now,state),gather=transfers.find(f=>f.pack.length&&now>=f.arrival&&now<f.settled);
   const shift=transfers.filter(f=>f.pack.length&&now>=f.settled&&now<f.settled+140).at(-1);
   for(const [i,id] of display.tray.entries()){
    if(gather?.pack.includes(id))continue;
    const r=slot(i),old=shift?.before.indexOf(id)??-1;
    if(old>=0)r.x=slot(old).x+(r.x-slot(old).x)*ease((now-shift!.settled)/140);
    const landed=transfers.find(f=>f.id===id&&!f.pack.length&&now>=f.arrival&&now<f.end);
    if(landed)r.y-=Math.sin((now-landed.arrival)/110*Math.PI)*2;
    roll(id,r);
   }
   for(const f of transfers){
    const flightStart=f.at+f.rollMs,destination=slot(f.before.length);
    if(now>=flightStart&&now<f.arrival){const t=(now-flightStart)/(f.arrival-flightStart),e=ease(t);c.save();c.translate(f.from.x+(destination.x+destination.w/2-f.from.x)*e,f.from.y+(destination.y+destination.h/2-f.from.y)*e-30*Math.sin(Math.PI*t));c.rotate((1-e)*-.2);roll(f.id,{x:-destination.w/2,y:-destination.h/2,w:destination.w,h:destination.h});c.restore();}
    if(!f.pack.length||now<f.arrival||now>=f.end)continue;
    const packed=now-f.arrival,slots=f.pack.map(id=>slot(id===f.id?f.before.length:f.before.indexOf(id))),cx=slots.reduce((n,s)=>n+s.x+s.w/2,0)/3;
    if(packed<150){const t=ease(packed/150);for(const [i,id] of f.pack.entries()){const a=slots[i],x=cx+(i-1)*13-a.w/2,y=rack.y-9+(i===1?-8:0);roll(id,{...a,x:a.x+(x-a.x)*t,y:a.y+(y-a.y)*t});}}
    else {const t=ease((packed-150)/420),x=cx+(catchPoint.x-cx)*t,y=rack.y-22+(catchPoint.y-(rack.y-22))*t-25*Math.sin(t*Math.PI);paperBundle(c,art,f.color,{x:x-30,y:y-24,w:60,h:48},Math.min(1,(packed-150)/90));}
   }
  },
  state(now:number){const f=transfers.find(t=>now<t.end);return {busy:!!f,active:transfers.filter(t=>now<t.end).length,phase:!f?'idle':now<f.at+f.rollMs?'rolling':now<f.arrival?'flying':f.pack.length?'packing':'landing'};},
 };
}
