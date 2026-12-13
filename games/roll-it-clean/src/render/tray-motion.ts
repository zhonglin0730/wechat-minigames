import type {Level} from '../core/game';
import {paperPoint} from '../core/geometry';
import {storageAvailable,type StorageBoard} from '../core/storage-game';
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
export interface PackCue {streak:number;rescue:boolean;opened?:true;}
// 只认玩家刚刚亲手挪开的压纸。上一手若是夹子，按整夹取走前的盘面核对。
function packCue(level:Level,id:string,before:StorageBoard,streak:number):PackCue{
 const cue:PackCue={streak,rescue:lastSlotRescue(before)};
 if(before.undo&&before.tray.length>=before.capacity-2){
  const prior=before.removed.slice(0,-before.undo.count);
  if(!storageAvailable(level,prior).some(r=>r.id===id))cue.opened=true;
 }
 return cue;
}
interface Transfer {
 id:string;at:number;speed:number;rollMs:number;arrival:number;packStart:number;settled:number;end:number;
 from:{x:number;y:number};before:string[];after:string[];pack:string[];
 packedBefore:number;packedAfter:number;color:number;slotIndex:number;landed:boolean;tied:boolean;delivered:boolean;
 packCue?:PackCue;
}

/** 规则立即提交；卷起可并行，入架按操作顺序排队。 */
export function createTrayMotion(){
 let transfers:Transfer[]=[];
 let streak=0;
 // 一次点击只起一拍，夹子两端共用。停手断乐句，不断连续成包。
 let beat=0,lastTap=-Infinity;
 const notes=[1,2,3,5,4,6,5,3];
 function rest(){beat=0;lastTap=-Infinity;}
 function tap(now:number){
  beat=now-lastTap<=480&&now>lastTap?beat+1:1;
  lastTap=now;
 }
 function pounce(now:number){
  let jump=0;
  for(const f of transfers){
   if(!f.packCue||f.speed===1)continue;
   const t=now-f.end;
   if(t>=-160&&t<190)jump=Math.max(jump,Math.sin(Math.PI*(t+160)/350));
  }
  return jump;
 }
 let relief:{at:number;opened:boolean;streak:number}|undefined;
 // 按实际入架顺序计数。两次点卷隔多久都行，不能从点击连击或动画队列推断。
 function recordRoll(level:Level,id:string,before:StorageBoard,after:StorageBoard){
  if(after.packed===before.packed){streak=0;return;}
  return packCue(level,id,before,++streak);
 }
 function markPack(cue:PackCue,at:number){
  relief=cue.streak>1||cue.opened||cue.rescue?{at,opened:!!cue.opened,streak:cue.streak}:undefined;
 }
 const busy=(now:number)=>transfers.some(f=>now<f.end);
 const pendingPack=(now:number)=>transfers.some(f=>f.pack.length&&now<f.settled);
 const packing=(now:number)=>transfers.some(f=>f.pack.length&&now>=f.packStart&&now<f.settled);
 function view(now:number,state:StorageBoard){
  if(!transfers.length)return {tray:state.tray,packed:state.packed};
  const settled=transfers.filter(f=>now>=f.settled).at(-1),first=transfers[0];
  return {tray:settled?.after??first.before,packed:settled?.packedAfter??first.packedBefore};
 }
 return {busy,view,pendingPack,packing,tap,rest,pounce,beat:()=>beat,note:()=>notes[(beat-1)%notes.length],clear(){rest();transfers=[];relief=undefined;streak=0;},
  breakStreak(){rest();streak=0;},
  occupied(now:number,state:StorageBoard){
   if(state.tray.length>=state.capacity-1)return state.tray.length;
   // 首包仍立即更新，连收时只等正在扎的那一包，不能跳到队尾。
   const next=transfers.find(f=>f.packCue&&now<f.settled);
   if(!next)return state.tray.length;
   return Math.max(state.tray.length,next.packCue!.streak>1?next.before.length:next.after.length);
  },
  relief(now:number){return relief&&now-relief.at<1250?relief:undefined;},
  instantTake(level:Level,id:string,before:StorageBoard,after:StorageBoard,now:number){
   const cue=recordRoll(level,id,before,after);
   if(cue)markPack(cue,now);
   return cue;
  },
  take(level:Level,id:string,before:StorageBoard,after:StorageBoard,board:Rect,layout:BoardLayout,now:number){
   if(!busy(now)&&!pounce(now)&&transfers.every(f=>f.landed&&(!f.pack.length||f.delivered)))transfers=[];
   const ribbon=level.ribbons.find(r=>r.id===id)!,p=paperPoint(ribbon,ribbon.from==='start'?ribbon.length:0,ribbon.width/2),rollMs=rollDuration(ribbon.length);
   const cue=recordRoll(level,id,before,after);
   const pack=cue?[...before.tray,id].filter(n=>level.ribbons.find(r=>r.id===n)!.color===ribbon.color):[];
   const speed=1+Math.min(3,Math.max(0,beat-1))*.22;
   const previous=transfers.at(-1),arrival=Math.max(now+rollMs+175,previous?previous.settled+62/speed:0);
   // A full rack uses the matching compartment directly. Otherwise the third roll has its own landing.
   const packStart=arrival+(pack.length&&!before.fullMatch?LAND/speed:0);
   const settled=packStart+(pack.length?(GATHER+TIE)/speed:0);
   transfers.push({id,at:now,speed,rollMs,arrival,packStart,settled,end:settled+(pack.length?PASS:LAND),
    from:{x:board.x+layout.boardX+p.x*layout.boardScale,y:board.y+layout.boardY+p.y*layout.boardScale},
    before:before.tray,after:after.tray,pack,packedBefore:before.packed,packedAfter:after.packed,color:ribbon.color,
    packCue:cue,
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
    if(f.packCue&&!f.tied&&now>=f.settled){f.tied=true;tie=f.packCue;markPack(tie,f.settled);}
   }
   return {land,tie};
  },
  deliveries(now:number){
   const ready=transfers.filter(f=>f.pack.length&&!f.delivered&&now>=f.end);
   for(const f of ready)f.delivered=true;
   return ready.map(f=>({color:f.color,packed:f.packedAfter,at:f.end,streak:f.packCue!.streak}));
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
   // 刚空出的格底轻轻翻起，露出同色的纸边，始终画在新落卷下方。
   if(!reduced)for(const f of transfers){
    if(!f.packCue||f.packCue.streak<2||now<f.settled||now>=f.settled+260)continue;
    const t=(now-f.settled)/260,lift=(f.packCue.streak===2?9:14)*Math.sin(Math.PI*t);
    c.save();c.fillStyle='#fff4d9';c.strokeStyle=ribbonColors[f.color];c.lineWidth=1.5;c.globalAlpha=1-t;
    for(let i=f.after.length;i<f.before.length;i++){
     const r=slot(i),y=r.y+r.h;
     c.beginPath();c.moveTo(r.x,y);c.quadraticCurveTo(r.x+r.w*.67,y-lift,r.x+r.w,y);
     c.fill();c.stroke();
    }
    c.restore();
   }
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
     if(f.speed>1){
      c.save();c.strokeStyle=ribbonColors[f.color];
      for(let i=1;i<=2;i++){
       c.beginPath();c.globalAlpha=.48/i;c.lineWidth=2.4/i;
       const step=Math.min(.028,5/Math.max(1,Math.hypot(destination.x-f.from.x,destination.y-f.from.y)));
       for(let j=0;j<=5;j++){
        const u=Math.max(0,t-j*step*i),v=smooth(u);
        c.lineTo(f.from.x+(destination.x+destination.w/2-f.from.x)*v,f.from.y+(destination.y+destination.h/2-f.from.y)*v-23*Math.sin(Math.PI*u)+i*4);
       }
       c.stroke();
      }
      c.restore();
     }
     c.save();c.translate(f.from.x+(destination.x+destination.w/2-f.from.x)*e,f.from.y+(destination.y+destination.h/2-f.from.y)*e-23*Math.sin(Math.PI*t));
     c.rotate((1-e)*-.34);roll(f.id,{x:-destination.w/2,y:-destination.h/2,w:destination.w,h:destination.h});c.restore();
    }
    if(!f.packCue||now<f.arrival||now>=f.end)continue;
    if(now<f.packStart){
     roll(f.id,land(destination,(now-f.arrival)*f.speed));
     mark(destination,f.color);
     continue;
    }
    const packed=(now-f.packStart)*f.speed,slots=f.pack.map(id=>slot(id===f.id?f.slotIndex:f.before.indexOf(id)));
    const cx=slots.reduce((n,s)=>n+s.x+s.w/2,0)/3,cy=rack.y+10;
    if(packed<GATHER){
     const t=smooth(packed/GATHER),cells=paperBundleCells({x:cx-31,y:cy-22,w:62,h:44});
     for(const [i,id] of f.pack.entries()){const a=slots[i],b=cells[i];roll(id,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t,h:a.h+(b.h-a.h)*t});}
    }else{
     const after=packed-GATHER,tie=smooth(clamp(after/TIE)),t=smooth(clamp((now-f.settled)/PASS));
     // 绳子拉拢的瞬间压实三卷，随交到猫爪的抛物线松回来。到达和音效时刻不变。
     const pinch=reduced?0:Math.sin(Math.PI*clamp(after/(TIE+70)));
     const burst=(now-f.settled)/270;
     if(f.speed>1&&burst>=0&&burst<1){
      c.save();c.globalAlpha=1-burst*burst;
      for(let i=0;i<8;i++){
       const a=(i+.5)*Math.PI/4,d=(38+i%3*8)*ease(burst);
       c.save();c.translate(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.65-14*burst+24*burst*burst);
       c.rotate(a+burst*5);c.fillStyle=i%2?ribbonColors[f.color]:'#df9c36';c.fillRect(-3,-1,6,2.5);c.restore();
      }
      c.restore();
     }
     const boost=Math.min(2,f.packCue.streak-1);
     const arc=Math.sin(t*Math.PI);
     const pop=boost*Math.sin(Math.PI*clamp((now-f.settled)/145));
     const x=cx+(catchPoint.x-cx)*t,y=cy+(catchPoint.y-cy)*t-22*arc-4*pop+2*pinch;
     const w=62+(rest.w-62)*t+arc*4+5*pop-4.5*pinch,h=44+(rest.h-44)*t+arc*3+3*pop-4*pinch;
     c.save();c.translate(x,y);c.rotate(-.11*arc-.055*pop);paperBundle(c,art,f.color,{x:-w/2,y:-h/2,w,h},tie);c.restore();
    }
   }
  },
  state(now:number){
   const active=transfers.filter(f=>now<f.end),f=active[0];
   return {busy:!!f,active:active.length,pendingPack:pendingPack(now),phase:!f?'idle':now<f.at+f.rollMs?'rolling':now<f.arrival?'flying':!f.pack.length||now<f.packStart?'landing':now<f.settled?'packing':'passing'};
  },
 };
}
