import { courtyardCat } from './courtyard.ts';
import { paintSleepBasketFront, sleepBasketBounds } from './room-decor.ts';
import type { Art } from './types.ts';
import type { CatId } from '../core/types.ts';

type Point = [number, number];
type Brush = CanvasRenderingContext2D;

// Coordinates are in the 360 × 315 paper model, independent of the phone size.
function piece(c: Brush, points: Point[], ink: string) {
  c.beginPath();
  points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.fillStyle=ink;
  c.fill();
}

function disc(c: Brush, x:number, y:number, radius:number, ink:string){
  c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=ink;c.fill();
}

export const basketTravelMs=820;
export const windChimeMs=1580;
export const curtainMs=460;
export const sniffMs=1700;
export const pencilTapMs=1290;
export const pencilContactMs=278;
const ease=(t:number)=>t*t*(3-2*t);
const unit=(t:number)=>Math.max(0,Math.min(1,t));
const phase=(t:number,start:number,end:number)=>ease(unit((t-start)/(end-start)));

export function pencilTapPose(age:number,reducedMotion:boolean) {
  if(age<0||age>=pencilTapMs)return {approach:0,reach:0,sway:0,accent:0};
  if(reducedMotion)return {approach:1,reach:1,sway:0,accent:1};
  const impact=pencilContactMs,swayDuration=675;
  const approach=phase(age,4,214)*(1-phase(age,892,pencilTapMs));
  const reach=phase(age,142,impact)*(1-phase(age,310,592));
  const oscillation=unit((age-impact)/swayDuration);
  const sway=.31*Math.sin(oscillation*4*Math.PI)*(1-oscillation)**1.35;
  return {approach,reach,sway,accent:phase(age,impact-12,impact+31)*(1-phase(age,impact+45,impact+180))};
}

export function paintDeskCompanion(c:Brush,art:Art,companion:CatId,approach:number,reach:number) {
  const center=198.5-62.5*approach-4*reach;
  const footfall=Math.sin(approach*Math.PI*2)**2*Math.sin(approach*Math.PI)*3;
  c.save();c.translate(center,248);c.scale(1,.18);disc(c,0,0,44,'#4c352d35');c.restore();
  c.save();c.translate(center,253-footfall-4*reach);c.rotate(-.06*reach);c.scale(-1-.03*reach,1-.027*reach);
  courtyardCat(c,art,companion,{x:-67.5,y:-135,w:135,h:135});c.restore();
}

export function plantSniffPose(age:number,reducedMotion:boolean) {
  if(age<0||age>=sniffMs)return {reach:0,scent:0,lean:0,dip:0};
  if(reducedMotion)return {reach:1,scent:.7,lean:0,dip:.32};
  const reach=phase(age,0,460)*(1-phase(age,1130,sniffMs));
  const first=phase(age,482,575)*(1-phase(age,596,739));
  const second=phase(age,747,842)*(1-phase(age,865,1064));
  const dip=Math.max(first,second*.89);
  const scent=Math.max(phase(age,577,648)*(1-phase(age,664,827)),phase(age,846,916)*(1-phase(age,926,1128)));
  return {reach,scent,lean:(first-second*.7)*.06,dip};
}

export function paintWindowSunlight(c:Brush,open:number) {
  if(open<=0)return;
  c.save();c.globalAlpha=open*.64;
  const light=c.createLinearGradient(25,83,250,250);
  light.addColorStop(0,'#fff6ba39');light.addColorStop(.65,'#ffd2801e');light.addColorStop(1,'#ffd58006');
  c.beginPath();c.moveTo(0,58);c.lineTo(48,70);c.lineTo(290,252);c.lineTo(129,250);c.closePath();
  c.fillStyle=light;c.fill();
  piece(c,[[78,251],[163,242],[284,248],[216,256]],'#ffdc7e48');
  c.restore();
}

export function windChimePose(age:number,reducedMotion:boolean) {
  if(age<0||age>=windChimeMs)return {swing:0,tailSwing:0,glint:0,gaze:0};
  const decay=Math.exp(-age/605)*(1-phase(age,1020,windChimeMs));
  const raise=phase(age,26,212)*(1-phase(age,985,windChimeMs));
  return {
    swing:reducedMotion?0:.34*Math.sin(age/99)*decay,
    tailSwing:reducedMotion?0:-.26*Math.sin(age/85)*decay+.09*Math.sin(age/50)*decay,
    glint:1-phase(age,42,470),
    gaze:reducedMotion?1:raise,
  };
}

export function paintWindowCompanion(c:Brush,art:Art,companion:CatId,hasBasket:boolean,progress:number,gaze=0,sniff=0,sniffDip=0,firstRoom=false) {
  const shift=phase(progress,.08,.78);
  const settle=phase(progress,.68,1);
  const resting=settle*(1-sniff);
  const basketCenter=sleepBasketBounds.x+sleepBasketBounds.w/2;
  const size=(hasBasket?135-17*resting:firstRoom?144:148)-4*sniff;
  const idleCenter=hasBasket?218+(basketCenter-218)*shift:firstRoom?202:198.5;
  const sniffCenter=companion===0?238:246;
  const center=idleCenter+(sniffCenter-idleCenter)*sniff+(companion===0?4*resting:0);
  const step=Math.sin(shift*2*Math.PI)**2*Math.sin(shift*Math.PI)*4;
  const climb=(phase(progress,.46,.67)-phase(progress,.69,.88))*9*(1-sniff);
  const footfall=(step+climb)*(1-sniff);
  const feet=253-5*resting-footfall;
  const tilt=-.048*resting-.16*gaze+.055*sniff+.075*sniffDip;
  c.save();c.translate(center,247);c.scale(1,.18);
  disc(c,0,0,size*.35,'#3c261d54');c.restore();
  const settleWidth=companion===0?-.08:.032;
  c.save();c.translate(center,feet);c.rotate(tilt);c.scale(1+settleWidth*resting+.028*footfall,1+.10*gaze-.11*resting-.038*sniffDip);
  courtyardCat(c,art,companion,{x:-size/2,y:-size,w:size,h:size});c.restore();
  if(hasBasket)paintSleepBasketFront(c,art.roomProps);
}
