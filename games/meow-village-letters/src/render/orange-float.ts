import { ORANGE_POOL, type OrangeFloatState } from '../core/orange-float.ts';
import type { Rect } from '../core/slice.ts';
import type { WorldHostContext } from './screens-world.ts';
import { MOOD_VISUALS, paintText, roundPillPath } from './ui-primitives.ts';

type Point = { x: number; y: number };
type WoodIndex = 0 | 1;
type FloatControls = { turn(index: WoodIndex): void; launch(): void; reset(): void; back(): void };
const TAU = Math.PI * 2;

/** 水面逻辑、木片触区、拖动输入共用的矩形，以归一化坐标定位。 */
export function orangeFloatPoolRect(w: number, h: number, topInset: number): Rect {
  const top = Math.max(12, topInset) + 70;
  const floor = h - 128;
  const width = Math.min(w - 46, 428);
  const height = Math.min(width * .70, floor - top);
  return { x: (w - width) / 2, y: top + (floor - top - height) * .60, w: width, h: height };
}

function project(pool: Rect, point: Point): Point {
  return { x: pool.x + point.x * pool.w, y: pool.y + point.y * pool.h };
}

function ring(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, width = 1.2) {
  c.save();
  c.translate(x, y);
  c.scale(1, .42);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, radius, 0, TAU);
  c.stroke();
  c.restore();
}

// 取景使用原画 720 × 1080 的坐标，逻辑水面四周仍是同一张照片里的岸。
const springWater = {x:83,y:553,w:386,h:216};

function poolBowl(c: CanvasRenderingContext2D, p: Rect, time: number, photo?: HTMLImageElement) {
  c.save();
  c.translate(p.x,p.y);
  c.scale(p.w/springWater.w,p.h/springWater.h);
  c.translate(-springWater.x,-springWater.y);
  if (photo) {
    c.drawImage(photo,0,0,720,1080);
    c.fillStyle='rgba(30,43,56,.32)';
    c.fillRect(0,0,720,1080);
  }
  c.restore();
  // 泉心上方的水汽遮住原画里的果实，岸石和实物木片仍保留清晰轮廓。
  c.save();
  c.translate(p.x+p.w*.5,p.y+p.h*.52);
  c.scale(p.w*.55,p.h*.54);
  const mist=c.createRadialGradient(0,0,.18,0,0,1);
  mist.addColorStop(0,'rgba(134,190,185,.66)');
  mist.addColorStop(.60,'rgba(137,192,189,.61)');
  mist.addColorStop(.82,'rgba(140,195,191,.41)');
  mist.addColorStop(1,'rgba(149,199,192,0)');
  c.fillStyle=mist;
  c.fillRect(-1,-1,2,2);
  c.restore();
  // 呼吸水纹只落在泉心；保留原画的入水口、石阶、石灯和不规则岸线。
  for (let i=0;i<9;i++) {
    const x=p.x+p.w*(.20+((i*31)%56)/100);
    const y=p.y+p.h*(.28+((i*17)%44)/100);
    const swell=Math.sin(time*.85+i);
    c.beginPath(); c.moveTo(x-8,y+swell); c.quadraticCurveTo(x,y-3+swell,x+10,y);
    c.strokeStyle='rgba(232,249,225,'+(.18+swell*.12)+')';
    c.lineWidth=1; c.stroke();
  }
}

function eddy(c: CanvasRenderingContext2D, pt: Point, time: number) {
  c.save();
  c.translate(pt.x, pt.y);
  c.scale(1, .62);
  const shade = c.createRadialGradient(0,0,1,0,0,27);
  shade.addColorStop(0,'rgba(14,66,66,.78)');
  shade.addColorStop(.82,'rgba(52,118,111,.38)');
  shade.addColorStop(1,'rgba(69,136,127,0)');
  c.fillStyle = shade;
  c.fillRect(-28,-28,56,56);
  c.rotate(-time * .8);
  for (let i = 0; i < 2; i++) {
    c.beginPath();
    for (let j = 0; j <= 35; j++) {
      const a = i * Math.PI + j * .16;
      const r = 2 + j * .61;
      if (j === 0) c.moveTo(Math.cos(a)*r,Math.sin(a)*r);
      else c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    c.strokeStyle = i ? '#90c6ae' : '#cbe7cc';
    c.lineWidth = 1.8;
    c.stroke();
  }
  c.restore();
}

const woodMotion = new WeakMap<OrangeFloatState,{angles:number[];time:number}>();

function woodCurrent(c: CanvasRenderingContext2D, here: Point, targetAngle: number, length: number, time: number) {
  c.save();
  c.translate(here.x, here.y);
  c.rotate(targetAngle);
  c.lineCap = 'round';
  for (let lane = 0; lane < 3; lane++) {
    const side = lane - 1;
    const progress = (time * .91 + lane * .34 + .14) % 1;
    const head = 21 + progress * length;
    const tail = head - 8 - progress * 5;
    const spread = side * (4 + progress * 5);
    c.globalAlpha = Math.sin(progress * Math.PI) * .92;
    c.beginPath();
    c.moveTo(tail, spread - side * 2);
    c.quadraticCurveTo(head - 4, spread + side, head, spread);
    c.strokeStyle = '#e3f9da';
    c.lineWidth = 2.1;
    c.stroke();
    c.beginPath();
    c.arc(head + 4, spread + side, 1.8, 0, TAU);
    c.fillStyle = '#fff7de';
    c.fill();
  }
  c.restore();
}

function wetPaw(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.rotate(-.26);
  c.fillStyle = '#afd8be';
  for (const [dx, dy, radius] of [[-7,-3,2.4],[-3,-7,2.5],[2,-8,2.5],[7,-5,2.4]]) {
    c.beginPath(); c.arc(dx,dy,radius,0,TAU); c.fill();
  }
  c.beginPath();
  c.moveTo(-6,3); c.quadraticCurveTo(-1,-8,5,1);
  c.quadraticCurveTo(11,10,2,8); c.quadraticCurveTo(-10,11,-6,3);
  c.fill();
  c.restore();
}

function renderWood(c: CanvasRenderingContext2D, here: Point, angle: number, scale: number) {
  ring(c,here.x,here.y+5,26*scale,'rgba(207,234,203,.5)');
  c.save();
  c.translate(here.x,here.y);
  c.rotate(angle);
  c.scale(scale,scale);
  const piece = {x:-24,y:-8,w:48,h:16};
  roundPillPath(c, { ...piece, y:-5 },6);
  c.fillStyle = 'rgba(37,70,55,.48)';
  c.fill();
  const timber = c.createLinearGradient(0,-9,0,8);
  timber.addColorStop(0,'#efd39b');
  timber.addColorStop(.45,'#d3a366');
  timber.addColorStop(1,'#a16b3f');
  roundPillPath(c,piece,6);
  c.fillStyle = timber;
  c.fill();
  c.strokeStyle = '#75533b';
  c.lineWidth = 1.5;
  c.stroke();
  c.strokeStyle = '#a57348';
  c.lineWidth = 1;
  for (const y of [-4,4]) {
    c.beginPath(); c.moveTo(-18,y); c.quadraticCurveTo(-9,y-2,1,y); c.stroke();
  }
  c.strokeStyle = '#674331';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(-3,0); c.lineTo(17,0); c.moveTo(11,-4); c.lineTo(17,0); c.lineTo(11,4); c.stroke();
  c.restore();
}

function fruit(c: CanvasRenderingContext2D, at: Point, scale: number, photo?: HTMLImageElement) {
  c.save(); c.translate(at.x,at.y); c.scale(scale,scale);
  c.beginPath(); c.arc(0,0,12,0,TAU); c.fillStyle='#df8c2a'; c.fill();
  if (photo) {
    c.save(); c.clip();
    c.drawImage(photo,photo.width*.391,photo.height*.520,photo.width*.073,photo.height*.047,-13,-12,26,24);
    c.restore();
  } else {
    c.beginPath(); c.arc(-4,-4,5,0,TAU); c.fillStyle='#ffc95a'; c.fill();
  }
  c.beginPath(); c.arc(0,0,12,0,TAU); c.strokeStyle='#f6c86a'; c.lineWidth=1.1; c.stroke();
  c.beginPath(); c.moveTo(1,-10); c.quadraticCurveTo(4,-18,12,-15); c.quadraticCurveTo(8,-8,1,-10);
  c.fillStyle='#4e783d'; c.fill(); c.restore();
}

export function renderOrangeFloat(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  topInset: number, state: OrangeFloatState, clockSec: number, controls: FloatControls, aim: Point | null = null) {
  const p = orangeFloatPoolRect(w,h,topInset);
  const reduced = host.engine.state.settings.reducedMotion;
  const time = reduced ? 0 : clockSec;
  const photo = host.brush.getAssets().islandOnsenDiorama;
  poolBowl(c,p,time,photo);
  const whirl = project(p,ORANGE_POOL.whirlpool);
  eddy(c,whirl,time);
  const cat = project(p,ORANGE_POOL.cat);
  const pt = project(p,state);
  const size = Math.min(95,p.w*.29);
  const returning = state.phase === 'returning';
  host.brush.drawRelitCat(c,'xiaoju',returning ? 0 : 1,cat.x-4,cat.y-1,size,0,time,reduced,
    MOOD_VISUALS.day,{dx:-.6,dy:-.5,hasLit:true});
  if (returning) {
    const reach = reduced ? .5 : Math.max(0,1-state.phaseTime*1.3);
    c.save(); c.translate(cat.x-9,cat.y-10); c.rotate(-.45);
    roundPillPath(c,{x:-7,y:0,w:14,h:14+12*reach},7);
    c.fillStyle='#ecc394'; c.fill(); c.restore();
    ring(c,cat.x-10,cat.y+6,13+reach*12,'#dfebcb',2);
  }
  let motion = woodMotion.get(state);
  const dt = Math.max(0,Math.min(.10,time-(motion?.time ?? time)));
  if (!motion) { motion = {angles:[],time}; woodMotion.set(state,motion); }
  for (const index of [0,1] as const) {
    const here = project(p,ORANGE_POOL.woods[index]);
    const next = !state.woods[index] ? whirl : index === 0 ? project(p,ORANGE_POOL.woods[1]) : cat;
    const target = Math.atan2(next.y-here.y,next.x-here.x);
    const last = motion.angles[index] ?? target;
    const angle = reduced ? target : last + Math.atan2(Math.sin(target-last),Math.cos(target-last))*(1-Math.exp(-18*dt));
    motion.angles[index] = angle;
    woodCurrent(c,here,target,Math.min(44,Math.hypot(next.x-here.x,next.y-here.y)*.40),time+index*.37);
    renderWood(c,here,angle,p.w<300 ? .94 : 1.08);
    host.registerBtn({id:'orange_wood_'+index,label:'转动第'+(index+1)+'块引水木片',rect:{x:here.x-27,y:here.y-25,w:54,h:50},
      run:()=>{ controls.turn(index); return 'woodKnock'; }});
  }
  motion.time=time;
  const bob = Math.sin(time*2.3)*1.6;
  ring(c,pt.x,pt.y+9,24+Math.sin(time*2)*2,'#fff5c9',2);
  if (state.phase === 'drifting' || aim) ring(c,pt.x,pt.y+8,27,'rgba(225,242,208,.6)',1.3);
  fruit(c,{x:pt.x,y:pt.y+bob},1.55,photo);
  if (aim && Math.hypot(aim.x*p.w,aim.y*p.h)>2) {
    const dx=aim.x*p.w, dy=aim.y*p.h;
    const length=Math.min(56,Math.hypot(dx,dy));
    c.save(); c.translate(pt.x,pt.y); c.rotate(Math.atan2(dy,dx));
    c.beginPath(); c.moveTo(0,-5); c.quadraticCurveTo(length*.55,-10,length,0);
    c.lineTo(length-8,-5); c.moveTo(length,0); c.lineTo(length-7,5);
    c.strokeStyle='#fff2bb'; c.lineWidth=2.5; c.stroke(); c.restore();
  }
  const top=Math.max(12,topInset);
  host.brush.drawBadge(c,{x:14,y:top,w:123,h:44},{materialIdx:6,tint:'#fff2d5',tintAlpha:.94,edgeHex:'#b39265',radius:9,cutCorner:true});
  paintText(c,'温泉漂橘',75,top+22,18,'#31483b','center',700,true);
  host.drawBtn(c,'orange_back','回岸边',{x:w-90,y:top,w:76,h:44},'secondary','day',()=>{controls.back();return 'paperTap';},12);
  const instructions = {
    ready:'点木片转水向，轻拨白色水圈里的暖橘。',
    drifting:'留意木片上的箭头，橘子会顺着水流走。',
    whirlpool:'橘子打起了转。轻拨出涡，再调第二块木片。',
    returning:'小橘伸了伸爪，把橘子拨回来了！',
    caught:'接住啦！小橘盖了个湿爪章。',
  };
  const strip={x:14,y:h-111,w:w-28,h:36};
  roundPillPath(c,strip,12); c.fillStyle='rgba(41,51,43,.89)'; c.fill();
  if (state.phase==='caught') wetPaw(c,strip.x+22,strip.y+18);
  paintText(c,instructions[state.phase],w/2,strip.y+18,w<350?12:13,'#fff3d9','center',550);
  const ready=state.phase==='ready';
  const buttonText=ready?'轻轻放橘入水':state.phase==='caught'?'再漂一颗':'捞回橘子';
  host.drawBtn(c,ready?'orange_release':'orange_reset',buttonText,{x:w/2-91,y:h-64,w:182,h:46},
    ready?'primary':'secondary','day',()=>{if(ready)controls.launch();else controls.reset();return 'ripple';},14,ready);
}
