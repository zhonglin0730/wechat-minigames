import {courtyardCat} from './courtyard.ts';
import type {Cast} from './types.ts';
import {paw} from './match-feel.ts';
import {blink} from './eyelids.ts';
import {glint,halo} from './room-life.ts';
import {contact} from './room-air.ts';

const chapters=[5,9,12,16];
const invite=['碰一碰窗边的尾巴','顺着爪印找一找','摸摸窗边的小耳朵','朝花花招招手'];
const answers=['尾巴一卷，躲到窗外去了','爪印一路跑到了睡篮边','叮，花花也听到了','花花靠过来啦 · 第 20 关来作伴'];
const captions=['窗外闪过一截三色尾巴','睡篮旁怎么多了一串小爪印？','风铃一响，花花探出了头','小橘等到了花花 · 第 20 关来作伴'];
export function sighting(n:number,owned:readonly number[],room=false){
  if(n>=20||owned.includes(1))return -1;
  return room?chapters.filter(k=>k<=n).length-1:chapters.indexOf(n);
}
export function glimpse(c:CanvasRenderingContext2D,art:Cast,k:number,x:number,feet:number,d:number,age:number,still:boolean,reaction?:number){
  if(k<0)return '';
  const active=reaction!==undefined&&reaction<2400;
  const u=active?Math.min(1,reaction/1400):1;
  const bow=active?(still?.55:Math.sin(Math.PI*u)):0;
  const t=still?2200:Math.max(0,age-320);
  const show=still?1:Math.min(1,t/560);
  c.save();
  c.translate(x,feet);c.scale(d/100,d/100);
  c.globalAlpha*=show;
  if(reaction!==undefined&&!active){
    const x=k===0?-24:k===1?0:-35,y=k===1?-30:-71;
    halo(c,x,y,13,'#ffb650');
    glint(c,x,y,still?5:5+1.7*Math.sin(t/236));
  }
  if(k===0){
    c.translate(48*bow,0);c.rotate(-.31*bow);
    c.rotate(still?0:.09*Math.sin(t/430));
    if(art.visitor)c.drawImage(art.visitor,0,0,254,256,-50,-100,100,100);
  }else if(k===1){
    for(let j=0;j<4;j++){
      c.save();c.translate(32-j*22,5-j*7+(j%2?6:-5));c.rotate(-1.08);
      c.globalAlpha*=still?1:Math.min(1,Math.max(0,(t-j*230)/210));
      const step=active?still?1:Math.max(0,1-Math.abs(u*6-j-1)):0;
      if(step)halo(c,0,0,22*step,'#ffb041');
      paw(c,0,0,8+step*3,true);c.restore();
    }
  }else{
    if(k===2){
      c.translate(-12*bow,0);c.rotate(-.18*bow);
      if(art.visitor)c.drawImage(art.visitor,258,0,254,256,-50,-100,100,100);
      if(bow)glint(c,35,-59,8*bow);
    }else{
      c.translate(-23*bow,0);
      contact(c,0,0,34,7);
      if(bow)glint(c,-40,-76,9*bow);
      c.scale(-1,1);c.rotate(.12*bow);
      courtyardCat(c,art,1,{x:-50,y:-93,w:100,h:100},still?0:blink(1,t));
    }
  }
  c.restore();
  return active?answers[k]:reaction===undefined?captions[k]:invite[k];
}
