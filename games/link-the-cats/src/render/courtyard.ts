import {eyelids} from './eyelids.ts';
import {applyPose,reunionPose} from './reunion.ts';
import {livingCover} from './cover-idle.ts';
import {actionCat} from './cat-acting.ts';
import {welcome} from './friend-art.ts';
import {glint,halo,mote,petPose,watchLight} from './room-life.ts';
import {roomKeys} from '../platform/assets.ts';
import { catFace, cut, material, text } from './paint.ts';
import type { CatId } from '../core/types.ts';
import type { Art, Rect } from './types.ts';

type Brush = CanvasRenderingContext2D;
export type CourtyardScene = 'home'|'room'|'game'|'result'|'menu';
export const courtyardInk = {cream:'#fff0d0', gold:'#efd198', dim:'#dbcca8', alert:'#ffc088'};
const chapterShade=['#5c391c00','#59423738','#8a473729','#42653e28','#65352536','#14285369'];

export function sceneArt(art:Art,scene:CourtyardScene,chapter:number){
  if(scene==='home')return art.courtyard;
  return art[roomKeys[chapter-1]]??art.windowRoom;
}
// All six illustrations share a horizontal stage. Pin the paw line while cropping on tall phones.
export function stageFrame(width:number,height:number,iw=508,ih=1024){
  const scale=Math.max(width/iw,height/ih);
  const w=iw*scale,h=ih*scale;
  return {x:(width-w)/2,y:Math.min(0,Math.max(height-h,height*.681-h*.69)),w,h};
}
export function courtyardBackdrop(c:Brush,art:Art,width:number,height:number,scene:CourtyardScene,chapter:number) {
  const image=sceneArt(art,scene,chapter);
  if(image&&scene!=='home'){
    const f=stageFrame(width,height,image.width,image.height);
    c.drawImage(image,f.x,f.y,f.w,f.h);
  }else if(image){
    // The sill starts at 60.4% of the painting. Keep enough desk for both tiles on short screens.
    const scale=Math.max(width/image.width,height/image.height,(160+.27*width)/(image.height*.396));
    const cropX=Math.max(0,(image.width-width/scale)*.25),cropY=Math.max(0,(image.height-height/scale)*(width>height*.52?1:.58));
    c.drawImage(image,cropX,cropY,width/scale,height/scale,0,0,width,height);
  }else{
    const base=c.createLinearGradient(0,0,width,height);
    base.addColorStop(0,'#202e3e');base.addColorStop(.68,'#3e3b40');base.addColorStop(1,'#644937');
    c.fillStyle=base;c.fillRect(0,0,width,height);
  }
  const themed=image&&image!==art.windowRoom&&scene!=='home';
  c.fillStyle=scene==='room'?'#00000000':themed?'#12183116':chapterShade[chapter-1];
  c.fillRect(0,0,width,height);
  if(scene==='room'&&!themed&&chapter>=5){
    c.save();
    c.globalCompositeOperation='multiply';
    c.fillStyle=chapter===6?'#172748d9':'#7d4b4675';
    c.fillRect(0,0,width,height);
    c.globalCompositeOperation='screen';
    const light=c.createRadialGradient(width*.28,height*.44,0,width*.28,height*.44,width*.68);
    light.addColorStop(0,chapter===6?'#9cbcff49':'#ffab623e');
    light.addColorStop(1,'#27374800');
    c.fillStyle=light;c.fillRect(0,0,width,height);
    c.restore();
  }
  const shade=c.createLinearGradient(0,0,0,height);
  if(scene==='game'){
    shade.addColorStop(0,'#1c2734f5');shade.addColorStop(.28,'#283549cf');
    shade.addColorStop(.66,'#452719ad');shade.addColorStop(1,'#1b2833fa');
  }else if(scene==='menu'){
    shade.addColorStop(0,'#182331f0');shade.addColorStop(.40,'#222d3cd4');
    shade.addColorStop(.70,'#2c2930b6');shade.addColorStop(1,'#161e2bf8');
  }else if(scene==='result'){
    shade.addColorStop(0,'#182331ee');shade.addColorStop(.44,'#1b253873');shade.addColorStop(1,'#151e2cfa');
  }else if(scene==='room'){
    shade.addColorStop(0,'#111c2bf2');shade.addColorStop(.105,'#111c2ba8');
    shade.addColorStop(.24,'#111c2b00');shade.addColorStop(.54,'#29192515');
    shade.addColorStop(.69,'#29192500');shade.addColorStop(.735,'#17162286');
    shade.addColorStop(.91,'#131c2ac9');shade.addColorStop(1,'#121c2afc');
  }else{
    shade.addColorStop(0,'#182532bd');shade.addColorStop(.28,'#19232c15');
    shade.addColorStop(.64,'#231c1600');shade.addColorStop(1,'#141d29f5');
  }
  c.fillStyle=shade;c.fillRect(0,0,width,height);
}

export function courtyardTitle(c:Brush,label:string,x:number,y:number,size:number,maxWidth?:number) {
  c.save();
  c.font='900 '+size+'px "STZhongsong","Songti SC","SimSun",serif';
  if(maxWidth){
    const span=c.measureText(label).width;
    if(span>maxWidth)c.font='900 '+size*maxWidth/span+'px "STZhongsong","Songti SC","SimSun",serif';
  }
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.strokeStyle='#21160e82';c.lineWidth=Math.max(2,size*.07);c.strokeText(label,x+1,y+2);
  c.fillStyle=courtyardInk.cream;c.fillText(label,x,y);
  c.restore();
}

const coverScript='"KaiTi","Kaiti SC","STKaiti","Songti SC","SimSun",serif';

export function coverText(c:Brush,label:string,x:number,y:number,size:number) {
  c.save();c.font='700 '+size+'px '+coverScript;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=courtyardInk.cream;
  c.fillText(label,x,y);c.restore();
}

export function coverWordmark(c:Brush,art:Pick<Art,'courtyardWordmark'>,x:number,y:number,w:number){
  const image=art.courtyardWordmark;
  if(!image){courtyardTitle(c,'连个喵喵',x,y,w*.18);return;}
  const h=w*image.height/image.width;
  c.save();c.shadowColor='#21180fa8';c.shadowBlur=4;c.shadowOffsetY=2;
  c.drawImage(image,x-w/2,y-h/2,w,h);c.restore();
}

export function courtyardPanel(c:Brush,r:Rect,state:'normal'|'selected'|'muted'|'tool'='normal') {
  c.save();cut(c,r,8);
  c.fillStyle=state==='selected'?'#504337f4':state==='muted'?'#202837ba':'#202c3be8';
  c.fill();
  c.lineWidth=state==='selected'?1.8:state==='tool'?1.5:1;
  c.strokeStyle=state==='selected'?'#efce86':state==='tool'?'#d9a441':state==='muted'?'#c6b79a43':'#dbc39375';
  c.stroke();
  if(state==='tool'){
    cut(c,{x:r.x+3,y:r.y+3,w:r.w-6,h:r.h-6},6);
    c.strokeStyle='#f5cc7040';c.lineWidth=1;c.stroke();
  }
  c.restore();
}

export function courtyardSwitch(c:Brush,x:number,y:number,on:boolean,muted=false) {
  c.save();
  if(muted)c.globalAlpha*=.62;
  cut(c,{x:x-26,y:y-13,w:52,h:26},9);
  c.fillStyle=on?'#29665f':'#181f2e';c.fill();
  c.lineWidth=1;c.strokeStyle=on?'#f6d18c':'#827b70';c.stroke();
  const thumb=x+(on?13:-13);
  c.beginPath();c.arc(thumb,y,10.5,0,Math.PI*2);
  c.fillStyle=on?'#ffd987':'#cabda6';c.fill();
  c.fillStyle=on?'#854525':'#564e4e';
  for(const [dx,dy,r] of [[0,2.5,3.3],[-4.6,-1.2,1.45],[-1.6,-3.8,1.6],[1.6,-3.8,1.6],[4.6,-1.2,1.45]]){
    c.beginPath();c.arc(thumb+dx,y+dy,r,0,Math.PI*2);c.fill();
  }
  c.restore();
}

export function courtyardButton(c:Brush,r:Rect,label:string,size:number,disabled=false) {
  c.save();
  cut(c,{...r,y:r.y+3},11);c.fillStyle='#110f10b7';c.fill();
  cut(c,r,11);
  const face=c.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);
  face.addColorStop(0,disabled?'#6b655c':'#435b74');face.addColorStop(1,disabled?'#514c48':'#25354b');
  c.fillStyle=face;c.fill();c.strokeStyle=disabled?'#aa9a77':'#e4c78b';
  c.lineWidth=1.1;c.stroke();
  text(c,label,r.x+r.w/2,r.y+r.h/2,size,disabled?'#e2d6bb':courtyardInk.cream,'center',750);
  c.restore();
}

export function coverButton(c:Brush,ink:Art['homeInk'],r:Rect,label:string,line:number) {
  if(!ink)return courtyardButton(c,r,label,23);
  const h=Math.min(75,r.w*.2),w=Math.min(143,r.w*.45);
  const x=r.x+r.w/2,y=r.y+r.h/2;
  c.save();
  c.shadowColor='#160f15bd';c.shadowBlur=6;c.shadowOffsetY=4;
  c.drawImage(ink,0,0,640,128,r.x-4,y-h/2,r.w+8,h);
  c.shadowColor='transparent';
  c.drawImage(ink,0,130+line*76,288,74,x-w/2,y-w*.128,w,w*.256);
  c.strokeStyle=courtyardInk.cream;c.lineWidth=3;
  c.beginPath();c.moveTo(x+r.w*.395,y-6);c.lineTo(x+r.w*.395+6,y);c.lineTo(x+r.w*.395,y+6);c.stroke();
  c.restore();
}

function paintCourtyardPose(c:Brush,art:Art,id:CatId,x:number,y:number,size:number,lid:number){
  const atlas=id===0?undefined:art.courtyardCats;
  if(!atlas){catFace(c,art,id,{x:x+size*.12,y:y+size*.22,w:size*.76,h:size*.76});return;}
  const cell=atlas.width/4;
  c.drawImage(atlas,id%4*cell,Math.floor(id/4)*cell,cell,cell,x,y,size,size);
  eyelids(c,id,x,y,size/cell,lid);
}

// The eight paintings have different silhouettes. Pin to each chest or shoulder.
const pins=[[.69,.89],[.60,.48],[.34,.714],[.34,.637],[.44,.61],[.61,.5],[.67,.61],[.67,.62]];
const clips=[[0,0],[.44,.235],[.49,.54],[.45,.51],[.18,.25],[.404,.266],[.50,.26],[.531,.37]];
function pin(c:Brush,art:import('./types.ts').Cast,id:CatId,x:number,y:number,size:number){
  const [u,v]=pins[id];
  if(id&&size>=85){
    const [ex,ey]=clips[id];
    art.pin?.(c,id,x+ex*size,y+ey*size,Math.max(6,size*.051));
  }
  art.charm?.(c,id,x+size*u,y+size*v,size*(id===5?.045:id===2||id===3?.052:.064));
}
export function courtyardCat(c:Brush,art:import('./types.ts').Cast,id:CatId,r:Rect,lid=0) {
  const size=Math.min(r.w,r.h);
  const x=r.x+(r.w-size)/2,y=r.y+(r.h-size)/2;
  // The shorter crouching pose has transparent space beneath its paws.
  if(id===0&&art.windowOrange){
    c.drawImage(art.windowOrange,x,y+size*.17,size,size);
    eyelids(c,8,x,y+size*.17,size/334,lid);
    art.scarf?.(c,x,y+size*.17,size,'side');
    art.collar?.(c,x,y+size*.17,size,'side');
  }else paintCourtyardPose(c,art,id,x,y,size,lid);
  pin(c,art,id,x,y,size);
}

function coverTile(c:Brush,art:Art,id:CatId,x:number,y:number,size:number,angle:number){
  const r={x:-size/2,y:-size/2,w:size,h:size},depth=size*.16;
  c.save();c.translate(x,y);c.rotate(angle);
  c.transform(1,.018,.13,.76,0,0);
  cut(c,{...r,y:r.y+depth},size*.14);
  c.shadowColor='#28150ff0';c.shadowBlur=9;c.shadowOffsetY=5;
  const edge=c.createLinearGradient(r.x,0,r.x+r.w,0);
  edge.addColorStop(0,'#b58459');edge.addColorStop(.6,'#e4b47e');edge.addColorStop(1,'#8b5837');
  c.fillStyle=edge;c.fill();
  c.shadowBlur=0;c.shadowColor='transparent';
  cut(c,r,size*.14);
  const face=c.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);
  face.addColorStop(0,'#ffefd1');face.addColorStop(1,'#e9bb87');
  c.fillStyle=face;c.fill();c.strokeStyle='#fff2d4';c.lineWidth=1.35;c.stroke();c.clip();
  material(c,art,r,6,.14);
  catFace(c,art,id,{x:-size*.405,y:-size*.405,w:size*.81,h:size*.81});
  c.restore();
}

// The same two cards stay on the sill once the full portrait arrives.
function coverPair(c:Brush,art:Art,id:CatId,ax:number,ay:number,bx:number,by:number,size:number){
  const bend=ax+(bx-ax)*.59;
  c.save();
  c.lineJoin='round';c.beginPath();c.moveTo(ax,ay);c.lineTo(bend,ay);
  c.lineTo(bend,by);c.lineTo(bx,by);
  c.shadowColor='#ffaa3c';c.shadowBlur=12;c.strokeStyle='#ffb351c7';c.lineWidth=6;c.stroke();
  c.shadowBlur=0;c.strokeStyle='#fff2bb';c.lineWidth=2.8;c.stroke();c.restore();
  coverTile(c,art,id,ax,ay,size*.90,-.08);
  coverTile(c,art,id,bx,by,size,.085);
}

// Cat scale, centre, paw line and the point its eyes follow, in CatId order.
const coverPoses=[
  [.88,.51,.90,0,0], [.87,.49,.89,.81,.76], [.90,.48,.89,.88,.43], [.88,.49,.89,.88,.5],
  [.84,.50,.89,.7,.78], [.87,.46,.89,.77,.79], [.85,.48,.89,.87,.69], [.90,.48,.89,.82,.73],
] as const;

// Two folded petals pick up the same light as the gold thread below.
export function butterfly(c:Brush,x:number,y:number,time:number){
  c.save();c.translate(x,y);c.rotate(-.36+.13*Math.sin(time));
  halo(c,0,0,24);
  const flap=.76+.24*Math.cos(6*time);
  for(const sign of [-1,1]){
    c.save();c.scale(sign*flap,1);
    c.fillStyle='#fff0a4';c.beginPath();c.moveTo(0,1);
    c.bezierCurveTo(1,-11,17,-14,12,-6);c.quadraticCurveTo(10,0,0,1);c.fill();
    c.fillStyle='#ffb63c';c.beginPath();c.ellipse(5,3,5.5,3.5,.47,0,Math.PI*2);c.fill();
    c.restore();
  }
  c.restore();
}

export function coverCompanion(c:Brush,art:import('./types.ts').Cast,id:CatId,width:number,headY:number,sill:number,labelY:number,age:number,still:boolean,clock:number,greeting=Infinity,reunion?:number) {
  const [widthRatio,centerRatio,feet,lookX,lookY]=coverPoses[id];
  const size=Math.min(width*widthRatio,(sill-headY)*(id===0?1.15:1.28));
  const center=width*centerRatio;
  if(size<=0)return;
  const portrait=id?art.courtyardCats:art.courtyardOrange;
  const wake=portrait&&reunion!==undefined?reunionPose(id,reunion,clock,still):undefined;
  if(wake)age=greeting=Infinity;
  const pet=petPose(id,age,still);
  if(!portrait&&(id!==0||!art.windowOrange)){
    // Only the board atlas is guaranteed at first paint. Give the faces a
    // pair of real paper tiles instead of stretching a head into a body.
    const r=Math.min(width*.39,(labelY-headY)*.42),t=still?0:clock/680;
    c.save();c.translate(width/2,(headY+labelY)/2-5);
    halo(c,0,0,r*1.45,'#bd733e');
    c.save();
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);
    const light=c.createLinearGradient(0,-r,0,r);
    light.addColorStop(0,'#1b394f');light.addColorStop(.62,'#a46046');light.addColorStop(1,'#f9bb60');
    c.fillStyle=light;c.fill();
    c.strokeStyle='#ebbf7d';c.lineWidth=1.5;c.stroke();c.clip();
    material(c,art,{x:-r,y:-r,w:r*2,h:r*2},1,.11);
    halo(c,-r*.25,r*.54,r*.65);
    c.restore();
    c.beginPath();c.arc(0,0,r+5,0,Math.PI*2);c.strokeStyle='#edc18567';c.lineWidth=1;c.stroke();
    for(const [x,y,d] of [[-.17,-.71,5],[.21,-.45,3],[-.62,.39,5],[.47,.76,6],[-.32,-.61,3]]){
      glint(c,r*x,r*y,d+Math.sin(t+x*5));
    }
    butterfly(c,r*.57,r*-.55+3*Math.sin(t),t);
    c.translate(pet.x*.4,pet.y*.4);c.rotate(pet.angle);c.scale(pet.size,pet.size);
    coverPair(c,art,id,-r*.59,-r*.2,r*.57,r*.21,r*.84);
    c.restore();return;
  }
  c.save();
  const footprint=size*(id===1||id===5?.28:.39);
  const shadowY=id===0?sill-3:sill+size*(.91-feet);
  for(const [span,ink] of [[1.18,'#2e1b1013'],[1,'#2e1b101d'],[.79,'#2e1b1028'],[.55,'#2e1b1030']] as const){
    c.beginPath();c.ellipse(center,shadowY,footprint*span,size*.045*span,0,0,Math.PI*2);
    c.fillStyle=ink;c.fill();
  }
  c.translate(center+pet.x,sill+pet.y);c.rotate(pet.angle*.45);c.scale(pet.size,pet.size);c.translate(-center,-sill);
  if(wake)applyPose(c,wake,center,sill,size);
  const focus=wake?undefined:watchLight(id,Math.min(age,clock,greeting),still);
  if(focus){
    const {lean,dip}=focus;
    c.translate(center,sill);c.rotate((id===4?-1:1)*(id?-.041:.025)*lean);
    c.scale(1+.012*dip,1+.018*lean-.034*dip);c.translate(-center,-sill);
  }
  if(id&&!still&&age>1680)welcome(c,id,center,sill,size,greeting);
  if(!id&&!still&&greeting<1450&&age>1680){
    const u=greeting/1450,lean=Math.sin(u*Math.PI)**2;
    c.translate(center+lean*size*.04,sill);
    c.rotate(lean*.085);c.scale(1+.05*lean,1+.08*lean);
    c.translate(-center,-sill);
    glint(c,center-size*.38,sill-size*(.45+.22*u),lean*12);
  }
  c.shadowColor='#42240a90';c.shadowOffsetY=4;c.shadowBlur=7;
  const x=center-size/2,y=sill-size*feet;
  const reach=Math.min(sill-headY,width*.68)/(id===7?1.17:1);
  if(!actionCat(c,art,id,{x:center-reach/2,y:sill-reach,w:reach,h:reach},age/1680,still)){
    if(portrait){
      livingCover(c,portrait,id,x,y,size,wake||still||age<2300?0:clock,wake);
      if(!id)art.scarf?.(c,x,y,size,'front');
      if(!id)art.collar?.(c,x,y,size,'front');
      if(id)pin(c,art,id,x,y,size);
      else art.charm?.(c,0,x+size*.50,y+size*.92,size*.056);
    }
    else courtyardCat(c,art,id,{x,y,w:size,h:size});
  }
  c.restore();
  const tileSize=Math.min(width*.181,76),drop=Math.min(width*.067,30,(labelY-sill)*.17);
  const yPair=Math.min(sill+width*.16,labelY-tileSize*.41-13);
  coverPair(c,art,id,width*.327,yPair-drop,width*.735,yPair,tileSize);
  if(!id&&focus){
    const {t,lift}=focus;
    mote(c,width*(.327+.408*t),yPair-drop*(1-t)-lift*(yPair-sill+size*.039),lift);
  }
  if(id){
    const time=still?0:clock/410;
    const t=still||age>=1680?0:Math.sin(Math.PI*age/1680)**2;
    const px=width*lookX+5*Math.sin(time),py=sill-size*lookY+4*Math.sin(time*1.35);
    // 花花仰头，点点向前跃。金蝶始终在它们视线前方。
    const aimX=id===1 ? -.077 : id===5 ? .135 : -.02;
    const aimY=id===5?py+size*.22:Math.max(headY+11,py-size*.12);
    const approach=focus?.lift??0;
    butterfly(c,px+width*aimX*t+9*Math.sin(t*Math.PI)-size*.079*approach,py+(aimY-py)*t+size*.085*approach,time);
  }
}
