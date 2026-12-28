import {beforeProp, halo, teaNote, type RoomMotion} from './room-life.ts';
import type {Art, Rect, SceneImage} from './types.ts';
import type {StageGoal} from '../core/types.ts';
import {disc} from './paint.ts';

type Brush = CanvasRenderingContext2D;
type Point = [number, number];

const gold = '#d7a35c';
const red = '#a74f3e';
const pine = '#365a4e';
const blue = '#577c82';

function piece(c: Brush, fill: string, ...points: Point[]) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function thread(c: Brush, color: string, weight: number, ...points: Point[]) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.lineWidth = weight;
  c.strokeStyle = color;
  c.stroke();
}

type Atlas = SceneImage;

export const flowerpotBounds = {x:276,y:140,w:65,h:111};
export const sleepBasketBounds = {x:34,y:177,w:118,h:98};

// The curtain runs in front of the beam. Only the visible part below the header is tappable.
export function windowLayout(top:number,beam:number,open:number) {
  const height=270-top;
  const w=Math.min(110,height*.267)*(1-.43*open);
  const h=Math.min(220,(250-beam)*.58);
  return {
    curtain:{x:-20,y:top-4,w,h:height+4},
    handle:{x:-6,y:beam,w:w*.72,h:252-beam},
    bell:{x:289-h*.138,y:beam,w:h*.276,h},
  };
}

export function paintWindowCurtain(c:Brush,atlas:Atlas,pair:Atlas|undefined,r:Rect) {
  const {x,y,w,h}=r;
  if(pair)c.drawImage(pair,0,0,140,520,x,y,w,h);
  else c.drawImage(atlas,0,24,180,291,x,y,w,h);
}

export function paintWindowFlowerpot(c: Brush, atlas: Atlas, lean: number, scent: number) {
  const {x,y,w,h}=flowerpotBounds;
  const leaves=149*h/252;
  const stemX=x+w/2,stemY=y+leaves;
  c.save();c.translate(stemX,stemY);c.rotate(lean);c.translate(-stemX,-stemY);
  c.drawImage(atlas,188,0,148,149,x,y,w,leaves);
  c.restore();
  c.drawImage(atlas,188,149,148,103,x,stemY,w,h-leaves);
  if(scent<=0)return;
  c.save();c.globalAlpha*=scent*.76;c.lineCap='round';c.strokeStyle='#ffe6ab';c.lineWidth=1.15;
  c.beginPath();c.moveTo(288,194);c.bezierCurveTo(281,192,281,188,288,186);
  c.moveTo(284,185);c.bezierCurveTo(278,183,280,179,286,178);
  c.stroke();c.restore();
}

export function paintSleepBasketBack(c: Brush, atlas: Atlas) {
  const {x,y,w,h}=sleepBasketBounds;
  c.drawImage(atlas,0,324,228,188,x,y,w,h);
}

export function paintSleepBasketFront(c: Brush, atlas: Atlas) {
  const {x,y,w,h}=sleepBasketBounds;
  // The chime's paper tail uses the atlas space above the basket rim.
  const crop=51*h/188;
  c.drawImage(atlas,236,375,228,137,x,y+crop,w,h-crop);
}

export function paintWindChime(c:Brush,atlas:Atlas,r:Rect,swing=0,tailSwing=0,glint=0) {
  const {x,y,w,h}=r;
  const pinX=x+w*.5,tail=h*255/349;
  c.save();c.translate(pinX,y);c.rotate(swing*.69);c.translate(-pinX,-y);
  c.drawImage(atlas,348,26,96,255,x,y,w,tail);
  if(glint>0){
    c.save();c.globalAlpha*=glint;
    thread(c,'#fff1c4',1.6,[x+w-3,y+h*.49],[x+w+5,y+h*.46]);
    thread(c,'#fff1c4',1.6,[x+w,y+h*.54],[x+w+11,y+h*.53]);
    c.restore();
  }
  c.translate(pinX,y+tail);c.rotate(tailSwing);c.translate(-pinX,-y-tail);
  c.drawImage(atlas,348,281,96,94,x,y+tail,w,h-tail);
  c.restore();
}

// Same objects as in the room, laid beside the winner. Origin is the cat's paw line.
export function paintPrize(c:Brush,art:Art,x:number,feet:number,size:number,bell:boolean,goal?:StageGoal){
  c.save();c.translate(x,feet);c.scale(size/180,size/180);
  const atlas=art.laterRoomProps;
  if(bell||goal?.kind==='dismantle'){
    const pin=bell?-155:-117;
    halo(c,0,pin+75,49);disc(c,0,pin,3,'#f9d387');
    if(bell&&art.roomProps)paintWindChime(c,art.roomProps,{x:-20,y:pin,w:40,h:146});
    else if(!bell&&atlas)c.drawImage(atlas,0,512,200,128,-83,pin,166,106);
  }else if(goal?.theme==='lamp'){
    if(atlas)c.drawImage(atlas,600,0,200,128,-71,-95,148,95);
  }else if(goal?.kind==='collect'){
    for(const i of [-1,1]){
      c.save();c.translate(8*i,-17+i*5);c.rotate(i*.17);c.scale(.9,.9);c.translate(-58,-237);
      teaNote(c,{slot:-1,age:-1,reduced:true,lights:false});c.restore();
    }
  }else{
    for(const [i,col] of [red,pine,'#b67522'].entries()){
      c.save();c.translate(i===1?0:i===0?-15:16,i===1?-32:-15);c.rotate(i-.7);c.scale(1,.78);
      disc(c,0,3,15,'#422234');disc(c,0,0,15,'#f8cd8b');disc(c,0,0,12.5,col);
      for(const a of [-3,3])for(const b of [-3,3])disc(c,a,b,1.8,'#ffe6a9');
      c.restore();
    }
  }
  c.restore();
}

const propWidth=200,propHeight=128;

export function paintLevelProp(c:Brush,art:Art,room:number,i:number,x:number,y:number,d:number){
  const atlas=room?art.laterRoomProps:art.roomProps;
  if(!atlas)return;
  if(room){
    c.drawImage(atlas,i*propWidth,(room-1)*propHeight,propWidth,propHeight,x-d*.7,y-d*.448,1.4*d,.896*d);
  }else if(i===0){
    paintWindowCurtain(c,atlas,art.windowPair,{x:x-d*.25,y:y-d*.6,w:d*.5,h:d*1.16});
  }else if(i===1)c.drawImage(atlas,188,0,148,252,x-d*.32,y-d*.5,d*.64,d*1.08);
  else if(i===3)paintWindChime(c,atlas,{x:x-d*.171,y:y-d*.64,w:d*.342,h:d*1.24});
  else{
    c.save();c.translate(x,y);c.scale(d/118,d/118);c.translate(-93,-226);
    paintSleepBasketBack(c,atlas);paintSleepBasketFront(c,atlas);c.restore();
  }
}
type PropPlacement=readonly [x:number,y:number,height:number];
const laterRoomPlacements:readonly (readonly PropPlacement[])[]=[
  [[8,196,60],[56,180,76],[232,206,50],[254,158,98]],
  [[14,194,64],[95,146,129],[249,187,72],[77,150,90]],
  [[-4,180,76],[266,194,62],[222,52,88],[36,160,94]],
  [[22,194,68],[23,178,66],[226,202,56],[254,158,98]],
  [[12,52,86],[18,184,72],[95,146,129],[222,54,84]],
];
// Bit positions follow the chapter's decoration reward order.
// 书桌线轴在猫尾巴前面，不能被蓬松的长尾盖住。
const foregroundMasks=[0b0100,0b0101,0,0,0b1011];

export function propRect(chapter:number,index:number):Rect {
  const [x,y,h]=laterRoomPlacements[chapter-2][index];
  return {x,y,w:h*propWidth/propHeight,h};
}

// Include the tips at full sway and the actual opaque cup, without its transparent padding.
export const pencilPotBounds={x:23,y:166,w:65,h:89};
export const deskLampBounds={x:301,y:158,w:48,h:98};

const pencils=[[46,185,red,-6],[51,176,pine,2],[59,182,gold,6],[65,192,blue,10]] as const;

function paintPencils(c:Brush,sway:number,accent:number) {
  // Follow the near edge of the cup opening to tuck the rod ends inside it.
  c.save();c.beginPath();c.moveTo(15,145);c.lineTo(100,145);c.lineTo(100,209);c.lineTo(79,209);
  c.quadraticCurveTo(55,221,30,209);c.lineTo(15,209);c.closePath();c.clip();
  for(const [index,[x,y,color,lean]] of pencils.entries()){
    c.save();c.translate(x,212);c.rotate(sway*(.83+index*.1));c.translate(-x,-212);
    thread(c,'#614934',3.7,[x,217],[x+lean,y],[x+lean,y-4]);
    thread(c,color,2.85,[x,217],[x+lean,y]);
    thread(c,'#f3ddb286',.75,[x-.8,217],[x+lean-.9,y+1]);
    piece(c,'#e1b98a',[x+lean-1.65,y+1],[x+lean+1.65,y+1],[x+lean,y-4]);
    thread(c,'#4a3832',.9,[x+lean,y-4],[x+lean,y-2.7]);
    c.restore();
  }
  c.restore();
  if(accent>0){
    c.save();c.globalAlpha*=accent*.82;
    thread(c,'#f9edca',1.3,[78,186],[82,181]);
    thread(c,'#f9edca',1.2,[82,193],[88,191]);
    c.restore();
  }
}

// 回忆册小相片按 100 × 100 取景，和屋内动作共用同一件摆件。
export function paintPrintProp(c:Brush,atlas:Atlas,room:number,slot:number,front:boolean,pair?:Atlas){
  if(room===0){
    if(slot===2){
      c.save();c.translate(-sleepBasketBounds.x-sleepBasketBounds.w/2,-215);
      if(front)paintSleepBasketFront(c,atlas);else paintSleepBasketBack(c,atlas);
      c.restore();
    }else if(slot===0&&!front){
      if(pair)c.drawImage(pair,0,0,140,520,-53,-50,32,112);
      else c.drawImage(atlas,0,0,180,315,-55,-50,36,94);
    }
    else if(slot===1&&front)c.drawImage(atlas,188,0,148,252,14,-9,32,55);
    else if(slot===3&&!front)c.drawImage(atlas,348,0,96,375,18,-50,24,91);
  }else if(front){
    const hanging=room===5&&(slot===0||slot===3);
    const y=hanging?-54:0;
    c.drawImage(atlas,slot*propWidth,(room-1)*propHeight,propWidth,propHeight,-7,y,78,50);
    if(room===1&&slot===0){
      c.save();c.translate(-13,-164);c.scale(.83,.83);paintPencils(c,0,0);c.restore();
    }
  }
}

export function paintRoomDecor(c:Brush,atlas:Atlas,chapter:number,placed:number,
  foreground:boolean,hangerTop:number,pencil:{sway:number;accent:number},motion?:RoomMotion) {
  const foregroundMask=chapter===4&&motion?.slot===3?0b1001:foregroundMasks[chapter-2];
  for(let index=0;index<placed;index++){
    if(Boolean(foregroundMask&(1<<index))!==foreground)continue;
    const r=propRect(chapter,index);
    if(chapter===4&&index===2)thread(c,'rgba(174,133,96,.86)',.9,[291,hangerTop],[291,56]);
    if(chapter===6&&index===0)thread(c,'rgba(240,215,162,.82)',.9,[79,hangerTop],[79,56]);
    if(chapter===6&&index===3){
      thread(c,'rgba(240,215,162,.72)',.85,[291,hangerTop],[238,58]);
      thread(c,'rgba(240,215,162,.72)',.85,[337.5,hangerTop],[337.5,58]);
    }
    c.save();
    if(motion)beforeProp(c,r,chapter,index,motion);
    c.drawImage(atlas,index*propWidth,(chapter-2)*propHeight,propWidth,propHeight,r.x,r.y,r.w,r.h);
    c.restore();
    if(chapter===2&&index===0)paintPencils(c,pencil.sway,pencil.accent);
  }
}
