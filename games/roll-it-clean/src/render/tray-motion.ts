import type {Level} from '../core/game';
import {paperPoint} from '../core/geometry';
import type {StorageBoard} from '../core/storage-game';
import type {ArtAssets,CanvasContext} from './types';
import type {Rect,BoardLayout} from './layout';
import {rollDuration} from './motion';
import {smallPaperRoll,storageRack,paperBundle,paperBundleCells,paperMark} from './storage-art';
import {ribbonColors} from './paper';
import {paperFont} from './typography';

const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>1-(1-clamp(t))**3;
const smooth=(t:number)=>t*t*(3-2*t);
const LAND=110,GATHER=140,TIE=110,PASS=330,REACH=150;
export function restingBundleSize(art:ArtAssets){return art.images.catsPaperCut?{w:46,h:33}:{w:62,h:44};}
export const lastSlotRescue=(before:StorageBoard)=>!!before.fullMatch||before.tray.length===before.capacity-1;
interface PackCue {combo:number;rescue:boolean;}
interface Transfer {
 id:string;at:number;rollMs:number;arrival:number;packStart:number;settled:number;end:number;
 from:{x:number;y:number};before:string[];after:string[];pack:string[];
 packedBefore:number;packedAfter:number;color:number;slotIndex:number;landed:boolean;tied:boolean;delivered:boolean;
 packCue?:PackCue;
}

/** 规则立即提交；卷起可并行，入架按操作顺序排队。每关最多 24 条。 */
export function createTrayMotion(){
 let transfers:Transfer[]=[];
 const busy=(now:number)=>transfers.some(f=>now<f.end);
 const pendingPack=(now:number)=>transfers.some(f=>f.pack.length&&now<f.settled);
 const packing=(now:number)=>transfers.some(f=>f.pack.length&&now>=f.packStart&&now<f.settled);
 function view(now:number,state:StorageBoard){
  if(!transfers.length)return {tray:state.tray,packed:state.packed};
  const settled=transfers.filter(f=>now>=f.settled).at(-1),first=transfers[0];
  return {tray:settled?.after??first.before,packed:settled?.packedAfter??first.packedBefore};
 }
 return {busy,view,pendingPack,packing,clear(){transfers=[];},
  take(level:Level,id:string,before:StorageBoard,after:StorageBoard,board:Rect,layout:BoardLayout,now:number){
   if(!busy(now)&&transfers.every(f=>f.landed&&(!f.pack.length||f.delivered)))transfers=[];
   const ribbon=level.ribbons.find(r=>r.id===id)!,p=paperPoint(ribbon,ribbon.from==='start'?ribbon.length:0,ribbon.width/2),rollMs=rollDuration(ribbon.length);
   const pack=after.packed>before.packed?[...before.tray,id].filter(n=>level.ribbons.find(r=>r.id===n)!.color===ribbon.color):[];
   const previous=transfers.at(-1),arrival=Math.max(now+rollMs+175,previous?previous.settled+62:0);
   // A full rack uses the matching compartment directly. Otherwise the third roll has its own landing.
   const packStart=arrival+(pack.length&&!before.fullMatch?LAND:0);
   const settled=packStart+(pack.length?GATHER+TIE:0);
   transfers.push({id,at:now,rollMs,arrival,packStart,settled,end:settled+(pack.length?PASS:LAND),
    from:{x:board.x+layout.boardX+p.x*layout.boardScale,y:board.y+layout.boardY+p.y*layout.boardScale},
    before:before.tray,after:after.tray,pack,packedBefore:before.packed,packedAfter:after.packed,color:ribbon.color,
    packCue:pack.length?{combo:before.combo+1,rescue:lastSlotRescue(before)}:undefined,
    slotIndex:before.fullMatch?before.tray.indexOf(pack[0]):before.tray.length,landed:false,tied:false,delivered:false});
  },
  reach(now:number,packNumber?:number,anticipate=false){
   const arriving=transfers.find(f=>f.pack.length&&(packNumber===undefined||packNumber===f.packedAfter)&&now>=(anticipate?f.packStart:f.end-REACH)&&now<f.end);
   if(!arriving)return 0;
   return anticipate?Math.max(.1,ease((now-arriving.packStart)/REACH)):ease(1-(arriving.end-now)/REACH);
  },
  cues(now:number){
   let land=false,tie:PackCue|undefined;
   for(const f of transfers){
    if(!f.landed&&now>=f.arrival){f.landed=true;land=true;}
    if(f.packCue&&!f.tied&&now>=f.settled){f.tied=true;tie=f.packCue;}
   }
   return {land,tie};
  },
  deliveries(now:number){
   const ready=transfers.filter(f=>f.pack.length&&!f.delivered&&now>=f.end);
   for(const f of ready)f.delivered=true;
   return ready.map(f=>({color:f.color,packed:f.packedAfter,at:f.end}));
  },
  draw(c:CanvasContext,art:ArtAssets,level:Level,state:StorageBoard,rack:Rect,catchPoint:{x:number;y:number},now:number,reduced=false,matchColor?:number,firstMatch=false,rest=restingBundleSize(art)){
   storageRack(c,art,rack,[],state.capacity);
   const cell=(rack.w-12)/8,slot=(i:number)=>({x:rack.x+6+i*cell+1,y:rack.y+7,w:cell-3,h:rack.h-15});
   const color=(id:string)=>level.ribbons.find(p=>p.id===id)!.color;
   function roll(id:string,r:Rect){
    // Anchor the fiber pattern to the roll itself in flight, on the rack, and while gathering.
    c.save();c.translate(r.x,r.y);
    smallPaperRoll(c,art,color(id),{x:0,y:0,w:r.w,h:r.h});
    c.restore();
   }
   function land(r:Rect,elapsed:number){
    const bounce=Math.sin(Math.PI*clamp(elapsed/LAND));
    return {...r,y:r.y-bounce*2.5};
   }
   function mark(r:Rect,index:number,waiting=false){
    c.save();c.globalAlpha=waiting?.55:.9;c.strokeStyle=firstMatch&&!waiting?'#a43d28':ribbonColors[index];c.lineWidth=firstMatch&&!waiting?2:1.3;
    if(waiting)c.setLineDash([3,3]);
    c.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);c.setLineDash([]);
    c.fillStyle=ribbonColors[index];
    if(waiting){
     c.globalAlpha=.25;c.beginPath();c.ellipse(r.x+r.w/2,r.y+r.h/2,r.w*.31,r.h*.3,0,0,Math.PI*2);c.fill();
     c.globalAlpha=.75;paperMark(c,index,r.x+r.w/2,r.y+r.h/2,4);
    }else c.fillRect(r.x+r.w*.22,r.y+r.h-1,r.w*.56,3);
    c.restore();
   }
   const display=view(now,state),gather=transfers.find(f=>f.pack.length&&now>=f.packStart&&now<f.settled);
   const staged=transfers.filter(f=>f.pack.length&&now>=f.arrival&&now<f.settled),reserved=new Set<number>();
   if(!reduced)for(const f of transfers){
    const i=f.before.length;
    if(now>=f.arrival||i<display.tray.length||i>=state.capacity||reserved.has(i))continue;
    mark(slot(i),f.color,true);reserved.add(i);
   }
   const shift=transfers.filter(f=>f.pack.length&&now>=f.settled&&now<f.settled+140).at(-1);
   for(const [i,id] of display.tray.entries()){
    if(gather?.pack.includes(id))continue;
    const r=slot(i),old=shift?.before.indexOf(id)??-1;
    if(old>=0)r.x=slot(old).x+(r.x-slot(old).x)*ease((now-shift!.settled)/140);
    const landed=transfers.find(f=>f.id===id&&!f.pack.length&&now>=f.arrival&&now<f.end);
    roll(id,landed?land(r,now-landed.arrival):r);
    if(color(id)===matchColor||staged.some(f=>f.pack.includes(id)))mark(r,color(id));
   }
   if(firstMatch&&matchColor!==undefined&&display.tray.length===2&&state.tray.length===2){
    const target=slot(2),x=target.x+target.w/2,y=target.y+target.h/2;
    const cellGuide='#9f3b26';
    c.save();c.fillStyle='#fff2db';c.fillRect(target.x+2,target.y+2,target.w-4,target.h-4);
    c.strokeStyle=cellGuide;c.lineWidth=1.6;c.setLineDash([3,2]);c.strokeRect(target.x+1,target.y+1,target.w-2,target.h-2);c.setLineDash([]);
    c.fillStyle=cellGuide;c.textAlign='center';c.font=paperFont(13);c.fillText('+1',x,y+3);
    for(let i=-1;i<=1;i++){
     c.beginPath();c.ellipse(x+5*i,y+10,1.45,1.45,0,0,Math.PI*2);
     if(i<1)c.fill();else c.stroke();
    }
    c.restore();
   }
   if(reduced)return;
   for(const f of transfers){
    const flightStart=f.at+f.rollMs,destination=slot(f.slotIndex);
    if(now>=flightStart&&now<f.arrival){
     const t=(now-flightStart)/(f.arrival-flightStart),e=smooth(t);
     c.save();c.translate(f.from.x+(destination.x+destination.w/2-f.from.x)*e,f.from.y+(destination.y+destination.h/2-f.from.y)*e-23*Math.sin(Math.PI*t));
     c.rotate((1-e)*-.34);roll(f.id,{x:-destination.w/2,y:-destination.h/2,w:destination.w,h:destination.h});c.restore();
    }
    if(!f.pack.length||now<f.arrival||now>=f.end)continue;
    if(now<f.packStart){
     roll(f.id,land(destination,now-f.arrival));
     mark(destination,f.color);
     continue;
    }
    const packed=now-f.packStart,slots=f.pack.map(id=>slot(id===f.id?f.slotIndex:f.before.indexOf(id)));
    const cx=slots.reduce((n,s)=>n+s.x+s.w/2,0)/3,cy=rack.y+10;
    if(packed<GATHER){
     const t=smooth(packed/GATHER),cells=paperBundleCells({x:cx-31,y:cy-22,w:62,h:44});
     for(const [i,id] of f.pack.entries()){const a=slots[i],b=cells[i];roll(id,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t,h:a.h+(b.h-a.h)*t});}
    }else{
     const after=packed-GATHER,tie=ease(after/TIE),t=smooth(clamp((now-f.settled)/PASS));
     if(after<180&&!reduced){
      const p=after/180,ringR=12+24*p;
      c.save();c.globalAlpha=(1-p)*.65;c.strokeStyle='#f6d97e';c.lineWidth=2.5;
      c.beginPath();c.ellipse(cx,cy,ringR,ringR*.72,0,0,Math.PI*2);c.stroke();
      c.fillStyle='#fff2bc';
      for(let d=0;d<6;d++){
       const a=d*Math.PI/3+p*.55,dist=10+20*p,rad=2.2*(1-p*.5);
       c.beginPath();c.ellipse(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist*.72,rad,rad,0,0,Math.PI*2);c.fill();
      }
      c.restore();
     }
     const x=cx+(catchPoint.x-cx)*t,y=cy+(catchPoint.y-cy)*t-22*Math.sin(Math.PI*t);
     const arc=Math.sin(t*Math.PI);
     const w=62+(rest.w-62)*t+arc*4,h=44+(rest.h-44)*t+arc*3;
     c.save();c.translate(x,y);c.rotate(-.11*arc);paperBundle(c,art,f.color,{x:-w/2,y:-h/2,w,h},tie);c.restore();
    }
   }
  },
  state(now:number){
   const active=transfers.filter(f=>now<f.end),f=active[0];
   return {busy:!!f,active:active.length,pendingPack:pendingPack(now),phase:!f?'idle':now<f.at+f.rollMs?'rolling':now<f.arrival?'flying':!f.pack.length||now<f.packStart?'landing':now<f.settled?'packing':'passing'};
  },
 };
}
