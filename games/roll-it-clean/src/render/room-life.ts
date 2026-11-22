import type {ArtAssets,CanvasContext,RoomKeepsakeArtKey} from './types';
import type {Rect} from './layout';
import {sceneCopy} from '../copy';
import {DECORATIONS} from '../core/permanent-rewards';
import {paperPaw} from './paper-ui';

const lateAssets:Partial<Record<number,RoomKeepsakeArtKey>>={2:'keepsakesC2',3:'keepsakesC3',4:'keepsakesC4',5:'keepsakesC5',6:'keepsakesC6'};
function keepsakeImage(art:ArtAssets,scene:number){
 const key=lateAssets[scene];
 return scene===1?art.images.keepsakes:key?art.images[key]:undefined;
}
export function hasKeepsakeArt(art:ArtAssets,scene:number){return !!keepsakeImage(art,scene);}

export function paperKeepsake(c:CanvasContext,art:ArtAssets,scene:number,index:number,r:Rect){
 const image=keepsakeImage(art,scene);if(!image||index<0||index>3)return false;
 if(scene!==1){
  const size=Math.min(r.w,r.h);
  c.drawImage(image,index*160,0,160,160,r.x+(r.w-size)/2,r.y+(r.h-size)/2,size,size);
  return true;
 }
 // 首章图集带底色，沿现有轮廓裁切；后期图集直接使用透明通道。
 const s=Math.min(r.w,r.h)/160;c.save();c.translate(r.x+(r.w-160*s)/2,r.y+(r.h-160*s)/2);c.scale(s,s);c.beginPath();
 if(index===0){
  c.moveTo(20,73);c.bezierCurveTo(16,57,37,54,45,52);c.bezierCurveTo(43,34,70,33,79,44);c.bezierCurveTo(91,28,115,39,113,56);c.bezierCurveTo(142,55,147,78,126,91);c.bezierCurveTo(125,119,108,126,81,120);c.bezierCurveTo(54,130,31,112,33,95);c.bezierCurveTo(22,89,19,83,20,73);
 }else if(index===1){
  c.moveTo(60,89);c.lineTo(94,89);c.bezierCurveTo(89,103,120,112,104,135);c.bezierCurveTo(96,148,63,147,54,135);c.bezierCurveTo(39,113,68,105,60,89);
  c.moveTo(76,91);c.lineTo(74,71);c.lineTo(84,62);c.lineTo(101,42);c.lineTo(104,44);c.lineTo(88,65);c.lineTo(78,76);c.lineTo(79,91);
  c.moveTo(80,77);c.lineTo(113,57);c.lineTo(114,60);c.lineTo(81,81);
  for(const [x,y,rx,ry,a] of [[104,36,12,16,.17],[128,51,20,9,-.15],[79,59,11,15,-.7],[68,75,16,8,.15],[98,73,15,8,.2]]){c.moveTo(x+rx,y);c.ellipse(x,y,rx,ry,a,0,Math.PI*2);}
 }else if(index===2){
  c.moveTo(103,32);c.bezierCurveTo(54,19,9,55,11,88);c.bezierCurveTo(10,112,37,135,74,138);c.bezierCurveTo(111,141,135,119,135,99);c.bezierCurveTo(115,112,91,103,78,89);c.bezierCurveTo(69,75,76,54,103,32);c.closePath();
  c.moveTo(93,74);c.lineTo(101,84);c.lineTo(118,88);c.lineTo(106,96);c.lineTo(106,108);c.lineTo(93,103);c.lineTo(80,110);c.lineTo(82,96);c.lineTo(72,88);c.lineTo(88,86);c.closePath();
 }else{
  c.moveTo(14,103);c.bezierCurveTo(25,63,51,35,77,40);c.bezierCurveTo(110,41,147,51,147,79);c.lineTo(135,102);c.lineTo(108,113);c.lineTo(104,125);c.lineTo(88,130);c.lineTo(26,126);c.lineTo(12,119);c.closePath();
 }
 c.clip();c.drawImage(image,index*160,0,160,160,0,0,160,160);c.restore();return true;
}

const keepsakeBase=[.75,.9,.86,.81];
const vaseLedge=245;
const roomVaseTarget:Rect={x:0,y:vaseLedge-60,w:64,h:70};
export const roomPropCooldown=1800;
export const roomPropDuration=1550;
type RoomView='play'|'home'|'display'|'memorial';
type Placement=readonly [x:number,floorOffset:number,size:number,hung?:true];
const roomPlacements:Partial<Record<number,readonly Placement[]>>={
 2:[[287,0,55],[19,2,67],[263,-35,70],[18,-34,70]],
 3:[[18,2,65],[287,2,56],[260,-34,77],[18,-39,78]],
 4:[[20,0,68],[23,0,58,true],[280,2,69],[249,-35,91]],
 5:[[293,0,54],[238,4,61],[280,-35,61],[10,0,104]],
 6:[[291,0,61],[291,-35,60],[244,1,69],[8,0,87]],
};
const interactions:Partial<Record<number,{slot:number;label:string;line:string}>>={
 1:{slot:1,label:sceneCopy.tapVase,line:sceneCopy.vaseLeaf},
 2:{slot:3,label:sceneCopy.tapLamp,line:sceneCopy.lampLit},
 3:{slot:0,label:sceneCopy.tapYarn,line:sceneCopy.yarnRolled},
 4:{slot:1,label:sceneCopy.tapChime,line:sceneCopy.chimeRang},
 5:{slot:3,label:sceneCopy.tapChair,line:sceneCopy.chairSoft},
 6:{slot:3,label:sceneCopy.tapTent,line:sceneCopy.tentLit},
};
const effectTime:Record<number,readonly [number,number]>={2:[60,1400],3:[80,1080],4:[80,1100],5:[80,1200],6:[60,1420]};
function placedRect([x,offset,size,hung]:Placement,slot:number,cat:Rect,view:RoomView):Rect{
 const floor=cat.y+cat.h;
 const scale=view==='play'?.48:view==='display'?.73:Math.max(.68,Math.min(1,cat.h/195));
 const w=size*scale;
 const left=view==='play'?(x<180?4+(slot%2)*13:132-w-(slot%2)*9):x+(x>180?size-w:0);
 const y=hung?(view==='play'?cat.y-2:cat.y+(view==='memorial'?14:12)):floor+(view==='play'?(offset<0?-24-offset*.16:5):offset*scale)-w*.912;
 return {x:left,y,w,h:w};
}
function primaryRoomProp(art:ArtAssets,ids:readonly string[],scene:number,cat:Rect){
 const info=interactions[scene];
 if(!info||!hasKeepsakeArt(art,scene)||!ids.includes(`decor_c${scene}_${info.slot+1}`))return;
 const prop=scene===1?roomVaseTarget:placedRect(roomPlacements[scene]![info.slot],info.slot,cat,'memorial');
 const rect=scene===1?prop:{x:Math.max(3,prop.x-3),y:prop.y-2,w:prop.w+6,h:prop.h+4};
 return {...info,prop,rect,id:scene===1?'room-vase':'room-prop',sound:scene===4?'chime' as const:'flip' as const};
}

function coasterPlacement(cat:Rect){
 const size=Math.min(cat.w,cat.h);
 const w=Math.max(48,Math.min(70,size*.38)),floor=cat.y+cat.h+11;
 return {x:cat.x+cat.w/2+size*.32-w*.26+10,y:floor-w*.75*.72,w,h:w*.72};
}
export function roomInteractions(art:ArtAssets,ids:readonly string[],scene:number,cat:Rect){
 const main=primaryRoomProp(art,ids,scene,cat);
 const list=main?[main]:[];
 if(scene===1&&art.images.keepsakes&&ids.includes('decor_c1_1')){
  const prop=coasterPlacement(cat);
  list.push({id:'room-coaster',slot:0,prop,rect:{x:prop.x-3,y:prop.y-5,w:prop.w+6,h:Math.max(48,prop.h+10)},label:sceneCopy.tapCoaster,line:sceneCopy.coasterPrint,sound:'flip'});
 }
 return list;
}

function drawRoomVaseLeaf(c:CanvasContext,age:number,reduced:boolean){
 if(age<80||age>=1550)return;
 const t=Math.min(1,(age-80)/880);
 c.save();c.globalAlpha=t<.1?t*10:Math.min(1,(1550-age)/350);
 c.translate(reduced?37:34+60*t+10*Math.sin(t*2*Math.PI),reduced?221:204+114*t);
 c.rotate(reduced?-.22:.3+Math.sin(t*Math.PI*3)*.72);
 c.fillStyle='#728456';c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(0,-8,9,0);c.quadraticCurveTo(0,7,-8,0);c.fill();
 c.strokeStyle='#b3be83';c.lineWidth=.8;c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.stroke();c.restore();
}

export function drawRoomPropEffect(c:CanvasContext,scene:number,p:Rect,age:number,reduced:boolean){
 if(scene===1){drawRoomVaseLeaf(c,age,reduced);return;}
 const [start,end]=effectTime[scene];
 if(age<(reduced?0:start)||age>=(reduced?1200:end))return;
 const fade=reduced?1:Math.min(1,(age-start)/95,(end-age)/235);
 const t=reduced?.36:(age-start)/(end-start);
 const x=p.x+p.w/2,foot=p.y+p.h*.912;
 c.save();c.globalAlpha=fade;
 if(scene===2){
  const light=c.createLinearGradient(x,foot-p.h*.6,x,foot+3);
  light.addColorStop(0,'#ffdf924d');light.addColorStop(.57,'#ffe3a4a0');light.addColorStop(1,'#ffe9b700');
  c.fillStyle=light;c.beginPath();c.ellipse(x,foot-p.h*.36,p.w*.59,p.h*.42,0,0,Math.PI*2);c.fill();
  c.fillStyle='#d59d45';
  for(const [dx,dy,r] of [[-13,4,4],[16,11,3]]){
   const a=x+dx,b=p.y+dy-15*t;
   c.beginPath();c.moveTo(a,b-r*1.5);c.lineTo(a+r,b);c.lineTo(a,b+r*1.5);c.lineTo(a-r,b);c.closePath();c.fill();
  }
 }else if(scene===3){
  const travel=reduced?0:56*(1-(1-t)**3);
  c.translate(p.x+p.w*.78+travel,foot-7);c.rotate(reduced?0:travel/8);
  c.fillStyle='#bc603e';c.beginPath();c.ellipse(0,0,8,7.4,0,0,Math.PI*2);c.fill();
  c.lineWidth=.8;c.strokeStyle='#f4c49a';c.beginPath();c.moveTo(-6,-2);c.quadraticCurveTo(2,-7,5,4);c.moveTo(-4,-5);c.quadraticCurveTo(5,-2,0,6);c.stroke();
 }else if(scene===4){
  c.fillStyle='#6c8157';c.strokeStyle='#6c8157';c.lineWidth=1.35;
  for(const [dx,dy] of [[12,9],[26,22]]){
   const a=x+dx+t*13,b=foot+dy-t*27;
   c.beginPath();c.ellipse(a,b,3.5,2.5,-.3,0,Math.PI*2);c.fill();
   c.beginPath();c.moveTo(a+3,b);c.lineTo(a+3,b-10);c.quadraticCurveTo(a+5,b-7,a+8,b-7);c.stroke();
  }
 }else if(scene===5){
  c.strokeStyle='#ba8d55';c.lineWidth=1.25;
  for(const dx of [-9,11]){
   const a=x+dx+t*9,b=p.y+p.h*.24-t*17;
   c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a-10,b-9,a+10,b-12,a+3,b-23);c.stroke();
  }
 }else if(scene===6){
  const y=p.y+p.h*.69;
  const light=c.createLinearGradient(x,y-p.h*.19,x,foot+p.h*.08);
  light.addColorStop(0,'#ffdc7c00');light.addColorStop(.57,'#ffd07a74');light.addColorStop(1,'#ffe4a600');
  c.fillStyle=light;c.beginPath();c.ellipse(x,y,p.w*.32,p.h*.23,0,0,Math.PI*2);c.fill();
  c.fillStyle='#e9bb53';c.strokeStyle='#a67336';c.lineWidth=.65;
  for(const [dx,dy,r] of [[-.16,.35,4],[.22,.44,3.2]] as const){
   const a=x+(dx+(reduced?0:dx*.35*t))*p.w,b=p.y+dy*p.h-(reduced?0:18*t);
   c.beginPath();c.moveTo(a,b-r);c.lineTo(a+r*.32,b-r*.32);c.lineTo(a+r,b);
   c.lineTo(a+r*.32,b+r*.32);c.lineTo(a,b+r);c.lineTo(a-r*.32,b+r*.32);
   c.lineTo(a-r,b);c.lineTo(a-r*.32,b-r*.32);c.closePath();c.fill();c.stroke();
  }
 }
 c.restore();
}

/** 窗台承托花瓶，桌面承托软毯、靠枕和杯垫。猫咪独立绘制。 */
export function drawRoomKeepsakes(c:CanvasContext,art:ArtAssets,ids:readonly string[],scene:number,cat:Rect,view:RoomView,height:number,age=Infinity,reduced=false,coaster=false,rack?:Rect){
 const floor=cat.y+cat.h;
 function contact(x:number,y:number,w:number,h:number){
  c.fillStyle='#81603f21';c.beginPath();c.ellipse(x+w*.13,y+1,w,h,0,0,Math.PI*2);c.fill();
  c.fillStyle='#71523928';c.beginPath();c.ellipse(x,y,w*.74,h*.49,0,0,Math.PI*2);c.fill();
 }
 function visibleKeepsakes(){
  return DECORATIONS.filter(item=>ids.includes(item.id)&&hasKeepsakeArt(art,item.chapterId));
 }
 function showKeepsake(item:(typeof DECORATIONS)[number],x:number,baseline:number,size:number){
  const foot=item.chapterId===1?keepsakeBase[item.slotIndex-1]:.912;
  contact(x+size*.5,baseline,size*.28,size*.05);
  paperKeepsake(c,art,item.chapterId,item.slotIndex-1,{x,y:baseline-size*foot,w:size,h:size});
 }
 if(view==='play'){
  contact(cat.x+cat.w*.5,floor,cat.w*.29,4);
  const windowVase=scene===1&&!!art.images.keepsakes&&ids.includes('decor_c1_2');
  if(rack&&!windowVase){
   const keepsakes=visibleKeepsakes();
   const item=keepsakes.filter(item=>item.chapterId===scene).at(-1)??keepsakes.at(-1);
   if(item){showKeepsake(item,rack.x+5,rack.y-3,29);return true;}
  }
 }
 const active=!reduced&&age>=0&&age<roomPropDuration;
 const sway=(duration:number,degrees:number)=>active&&age<duration?Math.sin(age/duration*Math.PI*2)*(1-age/duration)*degrees*Math.PI/180:0;
 if(scene!==1){
  const placements=roomPlacements[scene];
  if(view==='play'||!placements)return;
  const keepsakes=visibleKeepsakes();
  if(!keepsakes.some(item=>item.chapterId===scene)){
   keepsakes.slice(-2).forEach((item,i)=>showKeepsake(item,i===0?24:279,floor,55));
   return;
  }
  const ordered=scene===4?[1,3,0,2]:[2,3,0,1];
  for(const slot of ordered){
   if(!ids.includes(`decor_c${scene}_${slot+1}`))continue;
   const placement=placements[slot],r=placedRect(placement,slot,cat,view),hung=placement[3];
   const x=r.x+r.w*.5,base=r.y+r.h*.912,pivot=hung?r.y+r.h*.12:base;
   if(hung){
    c.strokeStyle='#ae956b';c.lineWidth=1;
    c.beginPath();c.moveTo(x,r.y-11);c.lineTo(x,r.y+r.h*.12);c.stroke();
   }else contact(x,base,r.w*.30,r.w*.056);
   const reacting=active&&interactions[scene]?.slot===slot;
   c.save();c.translate(x,pivot);
   if(reacting&&scene!==6){
    if(scene===5&&age<320)c.scale(1,1-.085*Math.sin(Math.PI*2*age/320)*(1-age/320));
    else c.rotate(scene===4?sway(420,8):sway(260,scene===2?4:5));
   }
   c.translate(-x,-pivot);
   paperKeepsake(c,art,scene,slot,r);c.restore();
  }
  return;
 }
 if(!art.images.keepsakes)return;
 const enabled=(index:number)=>ids.includes(`decor_c1_${index+1}`);
 function object(index:number,x:number,ground:number,w:number,depth=1){
  if(!enabled(index))return;
  contact(x+w*.47,ground,w*(index===1?.16:.32),w*(index===1?.045:.068));
  c.save();c.translate(x,ground);c.scale(1,depth);
  if(index===1&&active&&!coaster){c.translate(w*.47,0);c.rotate(sway(260,5));c.translate(-w*.47,0);}
  paperKeepsake(c,art,1,index,{x:0,y:-w*keepsakeBase[index],w,h:w});c.restore();
 }
 if(enabled(1)){
  const ledgeY=vaseLedge;
  // 从窗框内侧伸出的木托，沿着场景里原有窗台的走向收窄。
  c.fillStyle='#84664724';c.beginPath();c.moveTo(0,ledgeY+3);c.lineTo(57,ledgeY-3);c.lineTo(53,ledgeY+7);c.lineTo(0,ledgeY+11);c.closePath();c.fill();
  c.fillStyle='#ba9b68';c.beginPath();c.moveTo(0,ledgeY+1);c.lineTo(57,ledgeY-5);c.lineTo(57,ledgeY-1);c.lineTo(0,ledgeY+6);c.closePath();c.fill();
  c.fillStyle='#e5cda0';c.beginPath();c.moveTo(0,ledgeY-6);c.lineTo(49,ledgeY-10);c.lineTo(57,ledgeY-5);c.lineTo(0,ledgeY+1);c.closePath();c.fill();
  object(1,1,ledgeY-4,view==='play'?42:53);
 }
 if(view==='play'){
  object(3,5,floor+1,49,.78);
  object(2,103,floor-7,40,.94);
  object(0,107,floor+4,34,.66);
 }else if(view==='home'){
  object(3,18,floor+1,70,.72);
  object(2,280,floor-6,61);
  object(0,300,floor+3,43,.66);
 }else{
  object(3,23,floor+1,66,.78);
  object(2,276,floor-5,66);
  if(view==='memorial'&&enabled(0)){
   const p=coasterPlacement(cat);
   const lift=coaster&&age<roomPropDuration?
    reduced?.84:Math.sin(Math.PI*Math.min(1,Math.max(0,(age-90)/370))*.5)**2*
     (1-Math.sin(Math.PI*Math.min(1,Math.max(0,(age-980)/450))*.5)**2):0;
   const travel=Math.min(35,346-p.x-p.w*.76)*lift;
   if(lift>.02){
    c.save();c.translate(p.x+p.w*.49,p.y+p.h*.7);c.scale(1,.74);c.rotate(-.19);
    paperPaw(c,0,0,21,`rgba(154,87,55,${.72*lift})`);c.restore();
   }
   object(0,p.x+travel,p.y+p.h*.75-lift*2,p.w,.72);
  }else object(0,294,floor+5,44,.68);
 }
}

/** 仅两个低分辨率透明缓存；逐帧只合成，不创建纹理或采样像素。 */
export function createRoomLight(createSurface?: (w:number,h:number)=>{image:unknown;ctx:CanvasContext}){
 let cache:{height:number;sun:unknown;leaves:unknown}|undefined;
 function draw(c:CanvasContext,height:number,time:number,reduced=false,strength=1){
  if(!createSurface)return;
  if(cache?.height!==height){
   const sun=createSurface(180,height/2),leaves=createSurface(180,height/2);
   const p=sun.ctx;
   p.scale(.5,.5);
   const windowY=height*.22;
   const beam=p.createLinearGradient(65,windowY,345,windowY+height*.30);
   beam.addColorStop(0,'#fff7d828');
   beam.addColorStop(.46,'#fff8dfe8');
   beam.addColorStop(1,'#fff7d856');
   p.fillStyle=beam;
   p.shadowColor='#fff7db85';
   p.shadowBlur=7;
   // 四块投在墙上的窗格，横竖窗棂由光斑间的留白形成。
   for(const row of [0,1])for(const col of [0,1]){
    const x=81+col*129-row*24,y=windowY+col*64+row*height*.133;
    const paneHeight=height*.115;
    p.beginPath();
    p.moveTo(x,y);
    p.lineTo(x+116,y+58);
    p.lineTo(x+95,y+58+paneHeight);
    p.lineTo(x-21,y+paneHeight);
    p.closePath();
    p.fill();
   }
   const q=leaves.ctx;
   q.scale(.5,.5);
   q.fillStyle='#786746';
   q.strokeStyle='#786746';
   q.shadowColor='#786746ad';
   q.shadowBlur=6;
   // 把枝影伸进窗光覆盖的墙面，留出中间的纸卷操作区。
   for(const [x,y,side] of [[63,height*.34,1],[319,height*.43,-1],[333,height*.62,-1]]){
    q.save();
    q.translate(x,y);
    q.scale(side,1);
    q.lineWidth=2;
    q.beginPath();
    q.moveTo(-47,43);
    q.quadraticCurveTo(-8,28,31,-32);
    q.stroke();
    for(const [leafX,leafY,rx,ry,angle] of [[-26,19,8,18,-.82],[-13,35,7,16,1.2],[-4,0,8,17,-.47],[12,15,8,18,1.03],[19,-21,7,16,-.22],[33,-17,7,14,1.06]]){
     q.beginPath();
     q.ellipse(leafX,leafY,rx,ry,angle,0,Math.PI*2);
     q.fill();
    }
    q.restore();
   }
   cache={height,sun:sun.image,leaves:leaves.image};
  }
  const t=reduced?0:time/1000;
  c.save();
  c.globalAlpha=.68*strength;
  c.drawImage(cache.sun,Math.sin(t*.31)*4,0,360,height);
  c.globalAlpha=(.17+Math.sin(t*.61)*.025)*strength;
  c.drawImage(cache.leaves,Math.sin(t*.87)*19,Math.sin(t*.71)*8,360,height);
  c.restore();
 }
 return {draw};
}
