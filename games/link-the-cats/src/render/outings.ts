import {catNames} from '../copy.ts';
import {stationIndex,tripNumber} from '../core/itinerary.ts';
import {hideLimit,hidingCat,outingAt,outingSteps,outingTitles,twinTarget} from '../core/outings.ts';
import type {RunState,CatId} from '../core/types.ts';
import type {Cast,Rect} from './types.ts';
import {actionCat} from './cat-acting.ts';
import {catFace,cut,disc,text} from './paint.ts';
import {glint} from './room-life.ts';

type Brush=CanvasRenderingContext2D;
const gold='#ffda8b',mint='#96efce',ink='#3c2830';
const won=['','双生猫重逢啦','毛线绕好啦','两只都找到啦','双猫接力成功'];
const route=['',['左','右'],['上','下','上'],[],['直','弯','竖','弯']];
export function relayPartner(n:number,lead:CatId,owned:readonly CatId[]){
  const others=owned.filter(id=>id!==lead);
  if(others.length)return others[Math.floor(stationIndex(n)/4)%others.length];
}

export function outingResult(n:number,s:RunState){
  const k=outingAt(n);
  if(k)return s.outing===outingSteps[k]?won[k]:outingTitles[k]+' · 下次再试试';
}

// An assist may have taken the twin. The ribbon and its caption must agree.
export function outingStep(k:number,s:RunState){
  return k===1&&s.outing===1&&twinTarget(s)===undefined?0:s.outing??0;
}
export function outingHint(n:number,s:RunState,step=outingStep(outingAt(n),s)){
  const k=outingAt(n);
  if(!k)return;
  if(step===outingSteps[k])return s.elapsedMs-s.outingTime!<2200?won[k]:undefined;
  if(k===1){
    const cat=step?s.outingCat:undefined;
    return cat===undefined?'先连左半边，紧接着在右半边连同款':'下一手在右半边连一对'+catNames[cat];
  }
  if(k===2)return ['上、下、上连续三手，各揭至少 2 张','下一手在下半盘揭开至少 2 张','最后一圈，在上半盘揭开至少 2 张'][step];
  if(k===3){
    const left=hideLimit-(s.hideTries??0);
    if(left<=0)return;
    return '看特征，拐弯连同款 '+step+'/2 · 余'+left+'手';
  }
  return !step?'连续四手 · 直连、拐弯、竖直连、拐弯':step===2?'下一手竖着直连，把星星传过去':'下一手连一对会拐弯的猫';
}

// Centre points of the tail and paw of each painted companion in its own cell.
const details=[
  [.17,.48,.56,.77],[.29,.84,.73,.52],[.20,.16,.55,.87],[.29,.15,.61,.85],
  [.84,.57,.35,.88],[.31,.46,.63,.88],[.19,.29,.88,.51],[.26,.79,.65,.85],
];
function peek(c:Brush,art:Cast,id:CatId,slot:0|2){
  const atlas=id?art.courtyardCats:art.windowOrange;
  if(!atlas)return;
  const cell=atlas.width/(id?4:1),x=slot?31:-31;
  const u=id%4+details[id][slot],v=Math.floor(id/4)+details[id][slot+1];
  c.save();disc(c,x,0,10,gold);disc(c,x,0,9,'#594337');c.clip();
  c.drawImage(atlas,(u-.12)*cell,(v-.12)*cell,.24*cell,.24*cell,x-9,-9,18,18);
  c.restore();
}

function thread(c:Brush,x:number,y:number,size:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  disc(c,0,0,size,ink);disc(c,0,0,size-1,'#c34e34');
  c.strokeStyle='#ffe4ab';c.lineWidth=1;
  for(const d of [-.42,0,.42]){
    c.beginPath();c.ellipse(0,0,size*.92,size*(.4+d*.35),.79+d,0,Math.PI*2);c.stroke();
  }
  c.restore();
}

// All moving pieces travel on the wood rim, outside the matchable faces.
export function paintOuting(c:Brush,art:Cast,k:number,step:number,s:RunState,r:Rect&{compact:boolean;tight:boolean},
                            y:number,owned:readonly CatId[],still:boolean,aiming:boolean){
  const n=tripNumber(s.levelId),x=r.x+r.w/2,cy=r.y+r.h/2;
  const t=still||aiming||s.outingTime===undefined?1:Math.min(1,(s.elapsedMs-s.outingTime)/760);
  const beat=Math.sin(t*Math.PI),done=s.outing===outingSteps[k];
  c.save();
  if(!aiming&&!done&&k===1){
    for(const edge of [r.y-6,r.y+r.h+6]){
      disc(c,x,edge,5,ink);
      glint(c,x,edge,4);
      const dx=(step?1:-1)*r.w*.25;
      c.beginPath();c.moveTo(x+dx-14,edge);c.lineTo(x+dx+14,edge);
      c.strokeStyle=gold;c.lineCap='round';c.lineWidth=2;c.stroke();
      if(step)glint(c,x+dx*(2*t-1),edge,4+beat*3);
    }
  }
  if(k===2&&!aiming&&(!done||t<1)){
    const side=step===1?1:-1;
    for(const edge of [r.x-7,r.x+r.w+7]){
      const by=cy+side*r.h*.25*(done?-1:step?2*t-1:1);
      c.beginPath();c.moveTo(edge,cy);c.lineTo(edge,by);
      c.lineWidth=3;c.strokeStyle=ink;c.stroke();
      c.lineWidth=1.5;c.strokeStyle=gold;c.stroke();
      glint(c,edge,cy,4);thread(c,edge,by,7,t*5*side);
    }
  }
  c.translate(x-(r.compact?8:0),y);
  if(r.tight)c.scale(.75,.75);
  if(done&&t===1){
    text(c,'已完成',0,0,12,mint,'center',700);
    glint(c,-26,0,5);glint(c,26,0,5);
  }else if(k===3){
    const target=hidingCat(n,s),left=hideLimit-(s.hideTries??0);
    if(done||left<=0||target===undefined)text(c,done?'已找到':'找到 '+step+' / 2',0,0,12,done?mint:gold);
    else{
      peek(c,art,target,0);peek(c,art,target,2);
      c.save();c.beginPath();c.rect(-16,-10,32,19);c.clip();
      catFace(c,art,target,{x:-16,y:left>8? -9:-15,w:32,h:32});
      c.fillStyle='#c98a54';c.fillRect(-16,7,32,2);c.restore();
      if(beat>0)glint(c,12,-4,7*beat);
    }
  }else{
    const marks=route[k],dx=16;
    for(let j=0;j<marks.length;j++){
      const cx=(j-(marks.length-1)/2)*dx;
      if(j===step)disc(c,cx,0,7,gold);
      text(c,marks[j],cx,0,11,j===step?ink:j<step?mint:gold,'center',700);
    }
    if(k===1&&s.outingCat!==undefined&&step){
      c.save();c.translate(29,-beat*2);c.scale(Math.max(.09,Math.abs(Math.cos(Math.PI*t))),1);
      cut(c,{x:-10,y:-10,w:20,h:20},3);c.fillStyle='#fff1cd';c.fill();
      if(t>.5||done)catFace(c,art,s.outingCat,{x:-9,y:-9,w:18,h:18});c.restore();
    }
    if(k===4){
      const lead=s.companionAtStart??owned[0],guest=relayPartner(n,lead,owned);
      // Let a pass play out at full size on a tall tray, leaving the rush lane
      // and the compact score row clear. Reduced motion uses the same two faces.
      const stage=x>=178&&r.y-y>=114&&(!s.rush?.until||s.elapsedMs>s.rush.until+430);
      const size=r.compact?17:22,span=stage?53:32+size*.55;
      const turn=step%2?1:-1;
      for(const side of [-1,1]){
        const cat=side<0?lead:guest;
        if(cat===undefined)continue;
        const active=side===turn||done;
        const actor=stage?40:size;
        if(active&&t<1&&actionCat(c,art,cat,{x:side*span-actor/2,y:-actor*.34,w:actor,h:actor},t,still,side<0?.9:.1))continue;
        if(side===turn&&!done)disc(c,side*span,0,size*.5,gold);
        catFace(c,art,cat,{x:side*span-size/2,y:-size/2,w:size,h:size});
      }
      if(t<1)glint(c,turn*span*(2*t-1),-9*beat,4+beat*2);
    }
  }
  c.restore();
}
