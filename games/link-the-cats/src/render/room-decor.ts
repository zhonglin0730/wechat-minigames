import type { Art, Rect } from './types.ts';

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

type Atlas = Art['roomProps'];

export const curtainBounds = {x:18,y:82,w:82,h:144};
export const flowerpotBounds = {x:278,y:154,w:60,h:102};
export const sleepBasketBounds = {x:48,y:175,w:112,h:96};
export const windChimeBounds = {x:255,y:26,w:38,h:133};

export function paintWindowCurtain(c: Brush, atlas: Atlas, open: number) {
  const {x,y,w,h}=curtainBounds;
  const rail=24*h/315;
  c.drawImage(atlas,0,0,180,24,x,y,w,rail);
  c.drawImage(atlas,0,24,180,291,x,y+rail,w*(1-.62*open),h-rail);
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

export function paintWindChime(c: Brush, atlas: Atlas, hangerTop: number, swing: number, tailSwing: number, glint: number) {
  const {x,y,w,h}=windChimeBounds;
  const pinX=x+w*.5,pinY=y+10;
  const tail=h*281/375;
  thread(c,'#ae8560',.9,[pinX,hangerTop],[pinX,pinY]);
  c.save();c.translate(pinX,pinY);c.rotate(swing);c.translate(-pinX,-pinY);
  c.drawImage(atlas,348,0,96,281,x,y,w,tail);
  c.translate(pinX,y+tail);c.rotate(tailSwing);c.translate(-pinX,-y-tail);
  c.drawImage(atlas,348,281,96,94,x,y+tail,w,h-tail);
  c.restore();
  if(glint>0){
    c.save();c.globalAlpha*=glint*.72;
    thread(c,'#fff1c4',1.25,[x+w-5,y+h*.54],[x+w,y+h*.52]);
    thread(c,'#fff1c4',1.05,[x+w,y+h*.60],[x+w+6,y+h*.60]);
    c.restore();
  }
}

const propWidth=200,propHeight=128;
type PropPlacement=readonly [x:number,y:number,height:number];
const laterRoomPlacements:readonly (readonly PropPlacement[])[]=[
  [[8,196,60],[56,180,76],[232,206,50],[254,158,98]],
  [[14,194,64],[123,172,96],[254,190,68],[88,166,78]],
  [[-4,180,76],[266,194,62],[222,52,88],[36,160,94]],
  [[22,194,68],[23,178,66],[226,202,56],[254,158,98]],
  [[12,52,86],[18,184,72],[123,172,96],[222,54,84]],
];
// Bit positions follow the chapter's decoration reward order.
const foregroundMasks=[0,0b0101,0,0,0b1011];

function propRect(chapter:number,index:number):Rect {
  const [x,y,h]=laterRoomPlacements[chapter-2][index];
  return {x,y,w:h*propWidth/propHeight,h};
}

// Include the tips at full sway and the actual opaque cup, without its transparent padding.
export const pencilPotBounds={x:23,y:166,w:65,h:89};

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

export function paintRoomDecor(c:Brush,atlas:Art['laterRoomProps'],chapter:number,placed:number,
  foreground:boolean,hangerTop:number,pencil:{sway:number;accent:number}) {
  const foregroundMask=foregroundMasks[chapter-2];
  for(let index=0;index<placed;index++){
    if(Boolean(foregroundMask&(1<<index))!==foreground)continue;
    const r=propRect(chapter,index);
    if(chapter===4&&index===2)thread(c,'rgba(174,133,96,.86)',.9,[291,hangerTop],[291,56]);
    if(chapter===6&&index===0)thread(c,'rgba(240,215,162,.82)',.9,[79,hangerTop],[79,56]);
    if(chapter===6&&index===3){
      thread(c,'rgba(240,215,162,.72)',.85,[238,hangerTop],[238,58]);
      thread(c,'rgba(240,215,162,.72)',.85,[337.5,hangerTop],[337.5,58]);
    }
    c.drawImage(atlas,index*propWidth,(chapter-2)*propHeight,propWidth,propHeight,r.x,r.y,r.w,r.h);
    if(chapter===2&&index===0)paintPencils(c,pencil.sway,pencil.accent);
  }
}
