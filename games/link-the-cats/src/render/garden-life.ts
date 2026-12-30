import {destinations,travelId} from '../core/itinerary.ts';
import {keepsakeLevel,keepsakes} from '../core/landmark.ts';
import type {CatId} from '../core/types.ts';
import type {Memories} from '../core/memories.ts';
import {gardenCompany,habitArt,habits,littleHabit,type GardenRecord} from './garden-company.ts';
import {catNames} from '../copy.ts';
import {butterfly,courtyardCat} from './courtyard.ts';
import {keepsake} from './landmark.ts';
import {paintLevelProp} from './room-decor.ts';
import {contact} from './room-air.ts';
import {glint,halo} from './room-life.ts';
import {blink} from './eyelids.ts';
import {actionCat} from './cat-acting.ts';
import type {Cast,Control} from './types.ts';

type C=CanvasRenderingContext2D;
const tau=Math.PI*2;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const rise=(t:number)=>.5-.5*Math.cos(clamp(t)*Math.PI);
const charmAt=(slot:number,count:number)=>.5+(slot-(count-1)/2)*.185;

// No clock, collection or player writes during painting. Only a finished
// station with its own earned pin can add a new pendant to the cord.
export function createGardenLife(){
  let collection:number[]=[],pins:number[]=[],seed=0,page=0,touched=-Infinity,slot=-1;
  let company=gardenCompany(0,{});
  const times=new Uint16Array(8);
  function showPage(index:number){
    page=index;slot=-1;
    pins=collection.slice(page*3,page*3+3);
  }
  function enter(n:number,records:Record<string,GardenRecord>,now:number,memories?:Memories){
    company=gardenCompany(n,records,memories);times.fill(0);
    collection=[];
    for(let i=keepsakes.length-1;i>=0;i--){
      const stop=keepsakeLevel(i);
      if(n>=stop&&records[travelId(stop)]?.keepsake)collection.push(i);
    }
    seed=Math.floor(now/1000);touched=-Infinity;showPage(0);
  }
  function press(id:string,clock:number){
    if(id==='yard-charm-next'&&collection.length>3){
      showPage((page+1)%Math.ceil(collection.length/3));
    }else if(/^yard-charm:[0-2]$/.test(id)&&Number(id.slice(-1))<pins.length){
      slot=Number(id.slice(-1));
    }else{
      // Touching a cat, door, light switch or camera takes priority.
      if(/^yard-cat:[0-7]$/.test(id))times[Number(id.slice(-1))]++;
      touched=-Infinity;slot=-1;return false;
    }
    touched=clock;return true;
  }
  function story(id:CatId,other?:CatId){
    return company.recall(id,other,Math.max(0,times[id]-1));
  }
  function guide(room:number,hero:CatId,all:readonly CatId[],group:boolean,selected:CatId|undefined,age:number){
    if(selected===undefined||age>=2500||!all.includes(selected))return hero;
    const partner=company.friends(hero,all)[0];
    const other=group?undefined:selected===hero?partner:selected===partner?hero:undefined;
    return story(selected,other)?.room===room?selected:hero;
  }
  function frame(clock:number,quietFor:number,reduced:boolean,night:boolean,cats:readonly CatId[],selected?:CatId){
    const age=clock-touched;
    const pin=age<3450?pins[slot]:undefined;
    const wait=Math.min(quietFor,clock)-3000-(slot<0?0:3450);
    const cycle=Math.floor(wait/10200),idle=wait%10200;
    const pet=selected!==undefined&&quietFor<2500&&cats.includes(selected);
    const bond=cats.length===2?company.affinity[cats[0]][cats[1]]:0;
    const rest=!pet&&pin===undefined&&cats.length>1&&cycle%3===1;
    const t=pet?reduced?.43:quietFor/2500:pin!==undefined?age/3450:reduced||wait<0?1:clamp(idle/4150);
    const routine=pet?selected:pin===undefined&&!rest&&t<1?cats[cycle%3===2&&cats.length===2?1:0]:undefined;
    const name=pin===undefined?'':keepsakes[pin];
    const kind=pin===undefined?(night?'spark':'butterfly'):pin===0?'fish':/鸢|风筝/.test(name)?'kite':/花|叶|梅|藤|枝|果|栗|莓|柚|羽/.test(name)?'petal':
      /星|灯|月|火|盏|光|雪/.test(name)?'spark':'butterfly';
    const line=pin!==undefined?destinations[pin]+' · '+name:
      age<2200?'带回了 '+collection.length+' 件纪念物':
      routine!==undefined?catNames[routine]+habits[routine]:
      t<1&&rest?bond===2?catNames[cats[1]]+'挨着'+catNames[cats[0]]+'打了个盹':'两只猫一起打了个盹':
      pins.length&&clock%16700>=9300&&clock%16700<13000?'碰一碰檐下的纪念物':'';
    return {pins,more:collection.length>3,slot,pin,t:reduced&&!pet?1:t,kind,rest,line,seed,
      routine,right:routine!==undefined&&cats[1]===routine,bond};
  }
  return {enter,press,frame,story,guide,friends:(id:CatId,all:readonly CatId[])=>company.friends(id,all)};
}
export type GardenLife=ReturnType<typeof createGardenLife>;
export type GardenFrame=ReturnType<GardenLife['frame']>;

export function stringPins(c:C,s:GardenFrame,x:number,w:number,h:number,top:number,time:number,buttons:Control[]){
  const count=s.pins.length;
  if(!count)return;
  const y=Math.min(h*.309-Math.max(44,w*.149)/2-23,Math.max(top+72,h*.20));
  const left=x+w*.109,span=w*.782,d=Math.min(w*.05,21);
  // The three knots sit on the same quadratic silk cord as the tassels.
  c.save();c.lineWidth=1.7;c.strokeStyle='#874022';
  c.beginPath();c.moveTo(left,y-d*1.62);c.quadraticCurveTo(x+w/2,y-d*.24,left+span,y-d*1.62);
  c.stroke();c.strokeStyle='#ffda94';c.lineWidth=.76;c.stroke();
  for(const x of [left,left+span]){
    c.beginPath();c.arc(x,y-d*1.62,2.8,0,tau);c.fillStyle='#883d20';c.fill();c.stroke();
    glint(c,x,y-d*1.62,2.3);
  }
  s.pins.forEach((id,i)=>{
    const cx=x+w*charmAt(i,count),u=(cx-left)/span;
    const knot=y+d*(-1.62+2.76*u*(1-u)),active=s.pin===id;
    const swing=time?Math.sin(time/780+i)*.045+(active?.42*Math.sin(23*s.t)*(1-s.t)**2:0):0;
    c.save();c.translate(cx,knot);c.rotate(swing);
    const r=d*(active?1.14:1);
    if(active)halo(c,0,d,r*2.15);
    c.fillStyle='#773417';c.fillRect(-1.4,0,2.8,d*2.6);
    c.fillStyle='#ffc868';c.fillRect(-.6,0,1.2,d*2.6);
    for(let j=-1;j<=1;j++){
      c.fillStyle=j?'#bd5229':'#ffd778';c.fillRect(j*1.5-1,d*2.32,1.9,d*(j?.33:.48));
    }
    keepsake(c,id,0,d,r);glint(c,-r*.57,d-r*.72,active?4:2);
    c.restore();
    buttons.push({id:'yard-charm:'+i,label:'轻拨'+keepsakes[id],x:cx-22,y:knot+d-22,w:44,h:44});
  });
  c.restore();
}

function petal(c:C,x:number,y:number,a:number,d:number){
  c.save();c.translate(x,y);c.rotate(a);c.scale(d,d*(.65+.26*Math.cos(a*2)));
  c.fillStyle='#b15774';c.beginPath();c.ellipse(1,1,7,4,0,0,tau);c.fill();
  c.fillStyle='#ffc8d4';c.beginPath();c.ellipse(0,0,7,4,0,0,tau);c.fill();
  c.strokeStyle='#fff2cc';c.lineWidth=1.1;c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(-1,-1.7,4,-1);c.stroke();c.restore();
}

// Later stops leave the little courtyard changed even when no pin was earned.
export function seasons(c:C,art:Cast,n:number,x:number,w:number,h:number,time:number,night:boolean,
  guest:CatId|undefined,selected:CatId|undefined,age:number,buttons:Control[]){
  if(n>=600){
    for(let i=0;i<9;i++){
      const u=(i*.691+time/7600)%1;
      c.save();c.globalAlpha=.86*Math.sin(Math.PI*u);
      petal(c,x+w*(.30+.55*u+.14*Math.cos(time/890+i*4)),h*(.345+.31*u),i*6+u*7,.4+.28*u);
      c.restore();
    }
  }
  if(n>=700&&guest!==undefined){
    const d=w*.159,cx=x+w*.294,feet=h*.541;
    const box={x:cx-d/2,y:feet-d+(guest?d*.095:0),w:d,h:d};
    contact(c,cx,feet,d*.43,d*.09);
    if(!time||selected!==guest||!actionCat(c,art,guest,box,age/1340,false))
      courtyardCat(c,art,guest,box,time?blink(guest,time):0);
    if(selected===guest)littleHabit(c,guest,cx,feet,d,age,false,!time);
    buttons.push({id:'yard-cat:'+guest,label:'摸摸门边的'+catNames[guest],x:cx-22,y:feet-d*.42-22,w:44,h:44});
  }
  if(n>=800){
    const cx=x+w*.155,cy=h*.399;
    if(night)halo(c,cx,cy,w*.143,'#ffbd66');
    paintLevelProp(c,art,5,3,cx,cy,w*.198);
  }
  if(n>=900){
    const u=(time+560)%8900/1680;
    if(u>=1)return;
    c.save();c.globalAlpha=Math.sin(u*Math.PI);
    for(let i=0;i<12;i++){
      const p=u-i*.019;if(p<0)continue;
      const px=x+w*(.84-p*.67),py=h*(.058+p*.121);
      c.globalAlpha=Math.sin(u*Math.PI)*(1-i/12);
      if(!i)halo(c,px,py,16);
      glint(c,px,py,i?2-i*.12:5.6);
    }
    c.restore();
  }
}

export function chase(c:C,s:GardenFrame,w:number,h:number,floor:number,size:number,count:number){
  if(s.rest||s.t>=1)return;
  if(s.routine!==undefined){
    c.save();c.translate(0,floor);
    habitArt(c,s.routine,s.t,size,s.right,count===1,!!s.bond);c.restore();return;
  }
  const u=s.t;
  const start=s.pin===undefined?.14:charmAt(s.slot,s.pins.length);
  const glide=rise(u/.36),finish=rise((u-.72)/.28);
  const side=count===1?.12:.24;
  const cx=w*(start-.5)*(1-glide)+size*(side*Math.sin((u-.52)*10)*glide+finish*.57);
  const y=h*(s.pin===undefined?.443:.193)*(1-glide)+glide*(floor-size*(.77+Math.sin(u*19)*.105+finish*.62));
  c.save();c.globalAlpha=clamp(u*11)*clamp((1-u)*8);
  if(s.kind==='butterfly')butterfly(c,cx,y,u*9);
  if(s.kind==='fish'){
    // Silver tail, gold fin and single glass eye match the first harbour pin.
    c.translate(cx,y);halo(c,0,0,24,'#a8ffea');
    c.rotate(-.29+.27*Math.sin(19*u));
    c.fillStyle='#efab41';c.beginPath();c.moveTo(-6,0);
    c.lineTo(-17,-8+3*Math.sin(u*48));c.lineTo(-15,1);c.lineTo(-17,8+3*Math.sin(u*48));c.fill();
    c.beginPath();c.ellipse(2,0,12,7,0,0,tau);c.fillStyle='#ffefca';c.fill();
    c.beginPath();c.ellipse(2,1,11,6,0,0,Math.PI);c.fillStyle='#7bcec3';c.fill();
    c.beginPath();c.arc(8,-1,1.65,0,tau);c.fillStyle='#242d44';c.fill();
    glint(c,-5,-4,3);
  }
  if(s.kind==='kite'){
    c.translate(cx,y);c.rotate(.43*Math.sin(17*u));halo(c,0,0,24);
    c.beginPath();c.moveTo(0,11);c.bezierCurveTo(-11,16,11,23,9*Math.cos(u*24),31);
    c.strokeStyle='#ffd27d';c.lineWidth=1.7;c.stroke();
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(0,-13);c.lineTo(12*side,-3);c.lineTo(0,13);c.closePath();
      c.fillStyle=side===1?'#fc6749':'#ffcc5c';c.fill();c.strokeStyle='#fff4c2';c.lineWidth=1;c.stroke();
    }
  }
  if(s.kind==='petal'){
    halo(c,cx,y,23,'#ffb36c');petal(c,cx,y,u*14,1.58);
    petal(c,cx+22,y-11,u*9,.74);
  }
  if(s.kind==='spark'){
    halo(c,cx,y,23);glint(c,cx,y,10);glint(c,cx+12,y+7,4);glint(c,cx-10,y-9,3);
  }
  c.restore();
}
