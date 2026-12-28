import { eyelids } from './eyelids.ts';
import { courtyardCat } from './courtyard.ts';
import { disc } from './paint.ts';
import { actionCat } from './cat-acting.ts';
import { paintSleepBasketFront, sleepBasketBounds } from './room-decor.ts';
import type { Art,Cast } from './types.ts';
import type { CatId } from '../core/types.ts';

type Point = [number, number];
type Brush = CanvasRenderingContext2D;

// Coordinates are in the 360 × 315 paper model, independent of the phone size.
function piece(c: Brush, points: Point[], ink: string|CanvasGradient) {
  c.beginPath();
  points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.fillStyle=ink;
  c.fill();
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

export function paintDeskCompanion(c:Brush,art:Art,companion:CatId,approach:number,reach:number,lamp=0,lid=0) {
  const nearLamp=lamp*(1-approach);
  const center=198.5+39*nearLamp-62.5*approach-4*reach;
  const footfall=(Math.sin(approach*Math.PI*2)**2*Math.sin(approach*Math.PI)+Math.sin(lamp*Math.PI*2)**2*Math.sin(lamp*Math.PI)*(1-approach))*3;
  c.save();c.translate(center,248);c.scale(1,.18);disc(c,0,0,44,'#4c352d35');c.restore();
  c.save();c.translate(center,253+(companion?10:0)-footfall-4*reach);c.rotate(-.06*reach+.035*nearLamp);c.scale(nearLamp>.5?1:-1-.03*reach,1-.027*reach);
  courtyardCat(c,art,companion,{x:-67.5,y:-135,w:135,h:135},lid);c.restore();
}

export function paintDeskLight(c:Brush,amount:number) {
  if(amount<=0)return;
  c.save();c.globalAlpha=amount;
  const glow=c.createRadialGradient(323,195,4,304,216,117);
  glow.addColorStop(0,'#ffe4a55c');glow.addColorStop(.35,'#ffd17b28');glow.addColorStop(1,'#ffd17b00');
  c.fillStyle=glow;c.fillRect(185,95,175,175);
  const pool=c.createLinearGradient(0,200,0,258);
  pool.addColorStop(0,'#ffe9b508');pool.addColorStop(1,'#ffe9b53d');
  piece(c,[[306,197],[339,197],[360,253],[226,253]],pool);
  c.restore();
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

export function paintWindowSunlight(c:Brush,open:number,moon=false) {
  if(open<=0)return;
  c.save();c.globalAlpha=open*.64;
  const light=c.createLinearGradient(20,60,259,237);
  light.addColorStop(0,moon?'#a8dfff47':'#fff6ba54');light.addColorStop(.65,moon?'#a8dfff24':'#ffd28024');light.addColorStop(1,'#ffd58000');
  const x=78+65*open;
  piece(c,[[0,19],[72,55],[x+160,248],[x,258]],light);
  c.translate(x+40,252);c.transform(1,-.04,.7,1,0,0);
  const pool=c.createLinearGradient(-60,-6,61,26);
  pool.addColorStop(0,'#fff9e100');pool.addColorStop(.5,moon?'#cceaff6b':'#ffe98a73');pool.addColorStop(1,'#fff9e100');
  c.fillStyle=pool;
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)c.fillRect(i*51-22,j*16-8,45,13);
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

export function basketPosition(progress:number){
  const target=sleepBasketBounds.x+sleepBasketBounds.w/2;
  return 218+(target-218)*phase(progress,.16,.78);
}

export function paintWindowCompanion(c:Brush,art:Cast,companion:CatId,hasBasket:boolean,progress:number,gaze=0,sniff=0,sniffDip=0,firstRoom=false,empty=false,chime=false,lid=0) {
  const settle=phase(progress,.68,1);
  const resting=settle*(1-sniff);
  // Use a real seated silhouette for the tall pose. The lower pose still fits under the basket rim.
  if(chime&&!companion&&art.windowPair&&progress<.14&&sniff<.12){
    c.save();c.translate(210,254);c.rotate(.09-.13*gaze);
    c.scale(1,1+.045*gaze-.1*phase(Math.max(sniff,progress),0,.14));
    c.drawImage(art.windowPair,144,0,326,380,-81,-169,150,175);
    eyelids(c,9,-81-144*150/326,-169,150/326,lid);
    art.scarf?.(c,-81,-169,150,'sit');
    art.collar?.(c,-81,-169,150,'sit');
    art.charm?.(c,0,16.5,-76,10);
    c.restore();
    if(art.roomProps)paintSleepBasketFront(c,art.roomProps);
    return;
  }
  const size=(empty?191:hasBasket?139-21*resting:firstRoom?149:154)-4*sniff;
  const idleCenter=empty?180:hasBasket?basketPosition(progress):firstRoom?202:198.5;
  const sniffCenter=companion===0?242:253;
  const center=idleCenter+(sniffCenter-idleCenter)*sniff+(companion===0?4*resting:0);
  const step=Math.sin(phase(progress,.16,.78)*Math.PI*2)**2*4;
  const climb=(phase(progress,.46,.67)-phase(progress,.69,.88))*9*(1-sniff);
  const footfall=(step+climb)*(1-sniff);
  const feet=253+(companion?size*.076:0)-5*resting-footfall;
  const tilt=-.048*resting-.16*gaze+(companion ? .04 : -.15)*sniff+.04*sniffDip;
  c.save();c.translate(center,247);c.scale(1,.18);
  disc(c,0,0,size*.35,'#3c261d54');c.restore();
  const settleWidth=companion===0?-.08:.032;
  const towardBasket=progress>=.14&&progress<.82&&sniff===0;
  // 先转身，再用扑跃原画越过篮沿。抵消部分扑跃位移，让落脚点和睡篮对齐。
  const jump=(progress-.22)/.52;
  const leaping=towardBasket&&companion===0&&actionCat(c,art,0,
    {x:center-62+60*jump*(1-jump),y:feet-124,w:124,h:124},jump,false,0);
  if(!leaping){
    c.save();c.translate(center,feet);c.rotate(tilt);
    c.scale((towardBasket?-1:1)*(1+settleWidth*resting+.028*footfall),1+.10*gaze-.11*resting-.038*sniffDip);
    courtyardCat(c,art,companion,{x:-size/2,y:-size,w:size,h:size},lid);c.restore();
  }
  if(hasBasket&&art.roomProps)paintSleepBasketFront(c,art.roomProps);
}
