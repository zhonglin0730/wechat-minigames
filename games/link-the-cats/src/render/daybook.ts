import {cloth,ready,surprise,familiar,playSlot,type Yard} from '../core/yard.ts';
import type {CatId} from '../core/types.ts';
import {passingCat} from '../core/daybook.ts';
import {catNames} from '../copy.ts';
import {text} from './paint.ts';
import type {Cast} from './types.ts';
import {ornament,petal,tracer} from './patio-art.ts';
import {courtyardCat,butterfly} from './courtyard.ts';
import {halo,glint} from './room-life.ts';
import {paintLevelProp,paintSleepBasketBack,paintSleepBasketFront,sleepBasketBounds} from './room-decor.ts';
import {contact} from './room-air.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
const tones=['#ffbaac','#87e6c6','#f7be63','#bddcff'];
const tau=Math.PI*2;

export function garland(c:C,art:Cast,k:number,x:number,y:number,w:number,t:number){
  const tone=tones[k],d=w*.16;
  c.save();
  for(const side of [-1,1]){
    const cx=x+side*w*.43;
    c.save();
    c.beginPath();c.moveTo(cx+side*d*.71,y-d*.75);
    c.bezierCurveTo(cx+side*d*.08,y-d*.21,cx,y-d*.45,cx-side*d*.38,y+d*.12);
    c.strokeStyle='#4b281c';c.lineWidth=3.8;c.stroke();c.strokeStyle='#bd7e48';c.lineWidth=1.35;c.stroke();
    for(let j=0;j<5;j++){
      const u=j/5,bx=cx+side*d*(.39-u*.79),by=y-d*(.47-.49*u)+(j%2)*3;
      petal(c,bx+side*5,by-6,9,j%2?'#75864a':'#a3a753',j%2?.85:-.88);
      if(k===0||k===2){
        const r=k===0?4.2:3;
        halo(c,bx,by,11,tone);
        for(let i=0;i<5;i++){
          const a=i*1.257+u;
          petal(c,bx+Math.cos(a)*r,by+Math.sin(a)*r,r*1.27,i%2?tone:'#ffe8bf',a);
        }
        glint(c,bx,by,2.5);
      }
    }
    c.restore();
    if(k%2){
      halo(c,cx,y+d*.23,d*.59,tone);
      ornament(c,art,k===1?4:2,k===1?0:1,cx,y+d*.28,d*.58,.3+.22*Math.sin(t/1550));
    }
    for(let i=0;i<7;i++){
      const u=(t/6300+i*.397)%1,dx=cx-side*d*(.28+.7*Math.sin(u*tau+i)),dy=y+d*u*1.7;
      c.globalAlpha=Math.sin(u*Math.PI)*.82;
      if(k%2)glint(c,dx,dy,1+i%3);
      else petal(c,dx,dy,3.4,tone,i+u*4);
    }
    c.globalAlpha=1;
  }
  c.restore();
}

export function chase(c:C,art:Cast,toy:number,x:number,y:number,d:number,t:number){
  const u=(t%2800)/2800,f=.5-.5*Math.cos(u*tau);
  const tx=x+d*(f-.5)*.95,ty=y-d*.28*Math.sin(Math.PI*f);
  if(toy===0)butterfly(c,tx,ty,t/440);
  if(toy===1)tracer(c,x+d*(.4-u),y+d*(u-.5)*.46,d*.32,.32+.68*Math.sin(Math.PI*u));
  if(toy===2)ornament(c,art,1,0,tx,ty,d*.28,f);
  if(toy===3)ornament(c,art,2,0,tx*.25+x*.75,ty,d*.26,f);
}

export function cushion(c:C,id:CatId,x:number,y:number,d:number){
  c.save();c.translate(x,y);
  const trim=['#e98842','#cf706c','#525880','#a0482e','#c88767','#a26a44','#63839d','#d6b590'][id];
  const g=c.createLinearGradient(0,-d*.19,0,d*.19);
  g.addColorStop(0,'#ffe2ac');g.addColorStop(.35,trim);g.addColorStop(1,'#432636');
  c.shadowColor='#1f0d0ebe';c.shadowBlur=9;c.shadowOffsetY=4;
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,d*.5,d*.17,0,0,tau);c.fill();
  c.shadowBlur=c.shadowOffsetY=0;c.strokeStyle='#ffd687';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.ellipse(0,-d*.038,d*.465,d*.107,0,0,tau);c.setLineDash([3,2]);c.stroke();
  for(const sign of [-1,1])glint(c,sign*d*.38,d*.067,d*.034);
  c.restore();
}

// Keep only the glazed lower section of the original flowerpot before bloom.
export function planter(c:C,art:Cast,x:number,y:number,d:number,sprout:number){
  const rim=y+d*.124;
  c.save();c.beginPath();c.rect(x-d*.32,rim,d*.64,d*.6);c.clip();
  paintLevelProp(c,art,0,1,x,y,d);c.restore();
  x+=d*.065;
  c.fillStyle='#e2c38b';c.beginPath();c.ellipse(x,rim,d*.178,d*.052,0,0,tau);c.fill();
  c.fillStyle='#603922';c.beginPath();c.ellipse(x,rim,d*.162,d*.038,0,0,tau);c.fill();
  if(sprout>0){
    const r=sprout*d*.093;
    c.strokeStyle='#8c993d';c.lineWidth=1.65;c.beginPath();c.moveTo(x,rim);c.lineTo(x,rim-r);c.stroke();
    petal(c,x-r*.69,rim-r*1.55,r,'#99af4e',.68);
    petal(c,x+r*.76,rim-r*1.77,r*1.13,'#bdc86d',-.75);
  }
}

// Show one familiar gesture beside the cat, never over its face or the linked tiles.
function greeting(c:C,art:Cast,slot:number,cx:number,sill:number,d:number,u:number,flower:boolean){
  const wave=Math.sin(u*Math.PI),x=cx-d*.395,y=sill-d*(flower?.23:.09);
  c.save();c.globalAlpha*=Math.min(1,u*10,(1-u)*5);
  if(slot===0||slot===2){
    const bx=slot===0?x:cx+d*.405;
    butterfly(c,bx+(cx-bx)*wave*.17,y-d*wave*.086,u*7);
    for(let i=0;i<3;i++)petal(c,bx+Math.sin(i*5+u*3)*12,y+7*i,4,'#ffd0a5',i+u*5);
  }else if(slot===1||slot===5){
    const tx=x+d*.105*wave;
    ornament(c,art,slot,0,tx,y-d*.025*Math.sin(2*Math.PI*u),d*.163,u);
    glint(c,tx+d*.049,y-13,4);
  }else if(slot===4)tracer(c,x+d*.09*(1-u),y+d*.055*u,d*.138,.95);
  else if(slot===3){
    for(let i=0;i<3;i++){
      c.strokeStyle='#ffecba';c.beginPath();c.arc(x+i*6,y-11*i-8*wave,2+i,0,tau);c.stroke();
    }
  }else{
    halo(c,x,y,19);paw(c,x,y-7*wave,9,true);
  }
  c.restore();
}

// The sill is deliberately sparse. Keep the title, primary cat and linked cards in their original places.
export function windowsill(c:C,art:Cast,y:Yard|undefined,cat:CatId,owned:CatId[],n:number,day:string,
  w:number,top:number,sill:number,clock:number,pet:number,still:boolean){
  if(!n||!art.courtyard||!art.courtyardOrange||sill-top<90)return;
  const d=Math.min(w,400,(sill-top)*1.6),cx=w/2;
  const t=still?0:clock,visit=ready(y,day)?y?.task:surprise(y,day);
  const date=Math.floor(Date.parse(day)/86400000),moment=visit?.slot??y?.last?.slot;
  const flower=cloth(y,0);
  const pot=flower>=0?flower:0;
  const today=y?.task??y?.seed;
  const potted=flower>=0||moment===0||today?.slot===0||n>=6&&date%3!==2;
  if(potted&&art.roomProps){
    const x=cx-d*.412,high=sill+d*.035;
    contact(c,x,high,d*.073,d*.016);
    const sprout=!visit&&today?.slot===0&&pot===0;
    const scale=pot?.235:.199;
    if(sprout)planter(c,art,x,high-d*scale*.535,d*scale,1);
    else ornament(c,art,0,pot,x,high-d*scale*(pot?.31:.535),d*scale,1);
    if(!sprout&&moment===0)butterfly(c,x+d*.04,sill-d*(.205+.015*Math.sin(t/810)),t/440);
  }
  const hasBell=n>=12||cloth(y,2)>=0;
  if(hasBell&&art.roomProps&&y?.theme===undefined){
    const x=cx+w*.456,cy=top+d*.239;
    c.save();c.translate(x,0);c.rotate(.015*Math.sin(t/970));c.translate(-x,0);
    c.strokeStyle='#e3bf82';c.lineWidth=1.2;
    c.beginPath();c.moveTo(x,-16);c.lineTo(x,cy);c.stroke();
    ornament(c,art,2,Math.max(0,cloth(y,2)),x,cy,d*.16,1);
    c.restore();
  }
  const guest=owned.length>1?y?.pair?.find(i=>i!==cat)??owned.filter(i=>i!==cat)[date%(owned.length-1)]:undefined;
  const visitor=art.courtyardCats&&!y?.pair&&y?.task?.slot!==3?passingCat(n,owned):undefined;
  const pal=visitor??(y?.bed!==undefined&&y.bed!==cat?y.bed:guest);
  if(pal!==undefined&&art.courtyardCats&&(visitor!==undefined||date%3!==0||moment===3||y?.bed!==undefined)){
    const x=cx+d*.407,base=sill+d*.037,sz=d*.18;
    const asleep=visitor===undefined&&(moment===3||y?.bed===pal);
    const b=sleepBasketBounds;
    const rim=(front:boolean)=>{
      if(!art.roomProps||!asleep||y?.bed!==undefined)return;
      c.save();c.translate(x,base);c.scale(sz/b.w,sz/b.w);c.translate(-b.x-b.w/2,-b.y-b.h);
      (front?paintSleepBasketFront:paintSleepBasketBack)(c,art.roomProps);c.restore();
    };
    if(y?.bed===pal)cushion(c,pal,x,base-d*.015,sz);
    else contact(c,x,base,sz*.44,sz*.064);
    rim(false);
    c.save();c.translate(2*x,0);c.scale(-1,1);
    const hello=visitor!==undefined&&!still&&pet<720?Math.sin(pet/720*Math.PI):0;
    courtyardCat(c,art,pal,{x:x-sz*.42,y:base-sz*(asleep?1.04:.79)+Math.sin(t/750)*1.1-hello*7,w:sz*.84,h:sz*.84},asleep?1:hello);
    c.restore();rim(true);
    if(visitor!==undefined){
      c.save();c.shadowColor='#1f0e06';c.shadowBlur=4;c.shadowOffsetY=1;
      text(c,catNames[visitor]+'来串门',x-6,base-sz*.99,12,'#ffedbf','center',650);
      c.restore();
    }
  }else if(n>=9&&art.roomProps&&date%2)
    ornament(c,art,3,0,cx+d*.414,sill-d*.015,d*.147,1);
  if(n>=60&&t%13400<1470&&!still){
    const f=t%13400/1470;
    tracer(c,cx+d*(.26-.45*f),top+40+d*.127*f,d*.24,Math.sin(f*Math.PI));
  }
  if(y?.theme!==undefined)garland(c,art,y.theme,cx,top+66,d,t);
  if(y?.toy!==undefined&&pet<2800)chase(c,art,y.toy,cx,sill-d*.18,d*.55,still?1000:pet);
  else if(pet>=0&&pet<2200&&!visit&&visitor===undefined){
    const learned=familiar(y,cat),slot=learned>=0?learned:playSlot(y,cat);
    if(slot>=0&&!(slot===0&&moment===0))greeting(c,art,slot,cx,sill,d,still?.52:pet/2200,potted);
  }
  return visitor;
}
