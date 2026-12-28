import type {CatId} from '../core/types.ts';
import {playSteps,playPrompt} from '../core/friends.ts';
import type {Control} from './types.ts';
import {playStamp,hues,toy} from './friend-art.ts';
import {glint,halo} from './room-life.ts';
import {disc,text} from './paint.ts';

type C=CanvasRenderingContext2D;
type Spot={x:number;y:number};
export type Play={step:number;at:number;won?:boolean};
export const catchMs=600;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
// Marks stay put for a tap. Only the paper pieces within them bob or drift.
export function playWithCat(c:C,out:Control[],id:CatId,p:Play,w:number,top:number,shelf:number,
  center:number,scale:number,time:number,still:boolean){
  const age=time-p.at,done=p.step===playSteps[id],u=still?1:clamp(age/(id===6?catchMs:760)),arc=Math.sin(Math.PI*u);
  const sky=top+Math.max(126,(shelf-top)*.43),span=Math.min(78,w*.179);
  const floor=shelf-36*scale,mid=Math.min(shelf-65,sky+58);
  const spot=(n:number):Spot=>{
    const side=[0,1,-1,1][n%4];
    if(id===4)return {x:center-(n?14:0)*scale,y:shelf-(n?34:56)*scale};
    if(id===3)return n?{x:center+span*.8,y:floor-16}:{x:center-span*.77,y:mid};
    if(id===6)return n?{x:center-span*.45,y:mid}:{x:center+span*.2,y:sky};
    if(id===7)return {x:center+[-1,0,1][n]*span*.74,y:n===1?mid:sky+9};
    return {x:center+(id===2?-1:1)*(side||-.7)*span,y:n===1?mid:sky+14};
  };
  const tone=hues[id];
  c.save();c.lineCap='round';
  if(id===7)for(let i=0;i<p.step;i++){
    const a=spot(i);
    if(i){const b=spot(i-1);c.strokeStyle='#fff3af';c.lineWidth=1.8;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}
    halo(c,a.x,a.y,33,tone);glint(c,a.x,a.y,13);
  }
  if(p.step){
    const a=spot(p.step-1),b=!done?spot(p.step):id===6?{x:center+23*scale,y:shelf-62*scale}:{x:center,y:id===3?shelf-8:floor};
    const dx=(b.x-a.x)*u,dy=(b.y-a.y)*u;
    if(id===1){
      for(let i=0;i<7;i++){
        const f=still?.65:clamp(age/1250-i*.03);
        c.save();c.translate(a.x+Math.sin(i*3+f*4)*(15+f*46),a.y+(floor-a.y)*f);
        c.rotate(i+f*5);c.globalAlpha*=1-f;
        c.fillStyle=i%2?'#ffadbb':'#fff0ce';c.beginPath();c.ellipse(0,0,4,8,0,0,Math.PI*2);c.fill();c.restore();
      }
    }else if(id===2||id===6){
      if(!still)for(let i=0;i<6;i++){
        const f=clamp(u-i*.046);
        if(f<1)glint(c,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f-(id===6?16:32)*Math.sin(f*Math.PI),10-i);
      }
      if(id===6&&u<1)toy(c,id,a.x+dx,a.y+dy-16*arc,done?19-8*u:19,u*975);
    }else if(id===3){
      const x=a.x+dx,y=a.y+dy-44*arc,tail=done?1:-1;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+tail*19,y+23,x+tail*34,y+9);
      c.lineWidth=2;c.strokeStyle='#ef9852';c.stroke();toy(c,id,x,y,16,u*975);
    }else if(id===4){
      for(let i=0;i<3;i++)text(c,'♡',center+(i-1)*22,shelf-88-20*u-i%2*14,17+i,'#ffdfbd','center',700);
    }else if(id===5){
      for(let i=0;i<10;i++){
        const r=15+u*28,t=i*.628;
        disc(c,a.x+r*Math.cos(t),a.y+r*Math.sin(t)+12*u,3*(1-u)+.5,'#d4fffa');
      }
    }
  }
  if(done){
    if(id===7)text(c,'Z  z',center+40*scale,floor-58-7*arc,17,'#fff1ae','center',750);
    if(p.won&&age<1950){
      const y=sky-6;
      halo(c,center,y,48,tone);disc(c,center,y,24,'#f8cb83');disc(c,center,y,22,'#933b30');
      playStamp(c,id,center,y,17);glint(c,center+17,y-17,8);
    }
  }else{
    const {x,y}=spot(p.step);
    const oscillate=still?0:Math.sin(age/280);
    const r=id===4?16:19;
    halo(c,x,y,37+oscillate*3,tone);
    c.beginPath();c.arc(x,y,24+oscillate*2,0,Math.PI*2);
    c.strokeStyle='#fff6bee0';c.lineWidth=1.5;c.stroke();glint(c,x+18,y-16,5);
    if(!p.step||id!==3&&(id!==6||u===1))toy(c,id,x,y+oscillate*2,r,still?0:age);
    out.push({id:'pal-touch-'+p.step,label:playPrompt[id][p.step],x:x-28,y:y-28,w:56,h:56});
  }
  c.restore();
}
