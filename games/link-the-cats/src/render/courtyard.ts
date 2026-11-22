import { catFace, cut, material, text } from './paint.ts';
import type { CatId } from '../core/types.ts';
import type { Art, MakeSurface, Rect } from './types.ts';

type Brush = CanvasRenderingContext2D;
export type CourtyardScene = 'home'|'room'|'game'|'result'|'menu';
export const courtyardInk = {cream:'#fff0d0', gold:'#efd198', dim:'#dbcca8', alert:'#ffc088'};
const chapterShade=['#5c391c00','#59423738','#8a473729','#42653e28','#65352536','#14285369'];

export function courtyardBackdrop(make:MakeSurface,art:Art,width:number,height:number,scene:CourtyardScene,chapter:number) {
  const surface=make(Math.ceil(width),Math.ceil(height));
  const c=surface.ctx,image=scene==='home'?art.courtyard:art.windowRoom;
  const scale=Math.max(width/image.width,height/image.height);
  const cropX=Math.max(0,(image.width-width/scale)*.25),cropY=Math.max(0,(image.height-height/scale)*.58);
  c.drawImage(image,cropX,cropY,width/scale,height/scale,0,0,width,height);
  c.fillStyle=chapterShade[chapter-1];
  c.fillRect(0,0,width,height);
  if(scene==='room'&&chapter>=5){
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
  }else{
    shade.addColorStop(0,'#182532bd');shade.addColorStop(.28,'#19232c15');
    shade.addColorStop(.64,'#231c1600');shade.addColorStop(1,'#141d29f5');
  }
  c.fillStyle=shade;c.fillRect(0,0,width,height);
  return surface;
}

export function courtyardTitle(c:Brush,label:string,x:number,y:number,size:number) {
  c.save();
  c.font='900 '+size+'px "STZhongsong","Songti SC","SimSun",serif';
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

export function coverWordmark(c:Brush,art:Art,x:number,y:number,w:number){
  const image=art.courtyardWordmark,h=w*image.height/image.width;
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

export function courtyardSwitch(c:Brush,x:number,y:number,on:boolean) {
  c.save();
  cut(c,{x:x-25,y:y-12,w:50,h:24},8);
  c.fillStyle=on?'#e9c788':'#384455';c.fill();
  c.lineWidth=1;c.strokeStyle=on?'#f6e1aa':'#a69881';c.stroke();
  const thumb=x+(on?13:-13);
  c.beginPath();c.arc(thumb,y,8,0,Math.PI*2);
  c.fillStyle=on?'#504034':'#e1d4b8';c.fill();c.restore();
}

export function courtyardButton(c:Brush,r:Rect,label:string,size:number,disabled=false,lettering?:HTMLImageElement) {
  c.save();
  cut(c,{...r,y:r.y+3},11);c.fillStyle='#110f10b7';c.fill();
  cut(c,r,11);
  const face=c.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);
  face.addColorStop(0,disabled?'#6b655c':'#435b74');face.addColorStop(1,disabled?'#514c48':'#25354b');
  c.fillStyle=face;c.fill();c.strokeStyle=disabled?'#aa9a77':'#e4c78b';
  c.lineWidth=1.1;c.stroke();
  if(lettering){
    const w=Math.min(r.w*.55,r.h*.61*lettering.width/lettering.height),h=w*lettering.height/lettering.width;
    c.drawImage(lettering,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);
  }else text(c,label,r.x+r.w/2,r.y+r.h/2,size,disabled?'#e2d6bb':courtyardInk.cream,'center',750);
  c.restore();
}

function paintCourtyardPose(c:Brush,art:Art,id:CatId,x:number,y:number,size:number){
  const atlas=art.courtyardCats,cell=atlas.width/4;
  c.drawImage(atlas,id%4*cell,Math.floor(id/4)*cell,cell,cell,x,y,size,size);
}

export function courtyardCat(c:Brush,art:Art,id:CatId,r:Rect) {
  const size=Math.min(r.w,r.h);
  const x=r.x+(r.w-size)/2,y=r.y+(r.h-size)/2;
  // The shorter crouching pose has transparent space beneath its paws.
  if(id===0){
    c.drawImage(art.windowOrange,x,y+size*.17,size,size);
  }else paintCourtyardPose(c,art,id,x,y,size);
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

// Scale, horizontal center and paw baseline for each cover pose, in CatId order.
const coverPoses=[
  [.88,.51,.90], [.84,.53,.86], [.90,.51,.86], [.88,.52,.86],
  [.84,.52,.86], [.83,.52,.86], [.85,.52,.86], [.90,.51,.86],
] as const;

export function coverCompanion(c:Brush,art:Art,id:CatId,width:number,headY:number,sill:number,labelY:number) {
  const [widthRatio,centerRatio,feet]=coverPoses[id];
  const size=Math.min(width*widthRatio,(sill-headY)*(id===0?1.15:1.28));
  const center=width*centerRatio;
  if(size<=0)return;
  c.save();
  const footprint=size*(id===1||id===5?.28:.39);
  const shadowY=id===0?sill-3:sill+size*(.91-feet);
  for(const [span,ink] of [[1.18,'#2e1b1013'],[1,'#2e1b101d'],[.79,'#2e1b1028'],[.55,'#2e1b1030']] as const){
    c.beginPath();c.ellipse(center,shadowY,footprint*span,size*.045*span,0,0,Math.PI*2);
    c.fillStyle=ink;c.fill();
  }
  c.shadowColor='#42240a90';c.shadowOffsetY=4;c.shadowBlur=7;
  const x=center-size/2,y=sill-size*feet;
  if(id===0)c.drawImage(art.courtyardOrange,x,y,size,size);
  else paintCourtyardPose(c,art,id,x,y,size);
  c.restore();
  const tileSize=Math.min(width*.181,76),drop=Math.min(width*.085,36);
  const b={x:width*.75,y:Math.min(sill+width*.14,labelY-tileSize*.45-14)};
  const a={x:width*.327,y:b.y-drop};
  const bend=a.x+(b.x-a.x)*.59;
  c.save();
  c.lineJoin='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(bend,a.y);
  c.lineTo(bend,b.y);c.lineTo(b.x,b.y);
  c.shadowColor='#ffaa3c';c.shadowBlur=12;c.strokeStyle='#ffb351c7';c.lineWidth=6;c.stroke();
  c.shadowBlur=0;c.strokeStyle='#fff2bb';c.lineWidth=2.8;c.stroke();c.restore();
  coverTile(c,art,id,a.x,a.y,tileSize*.90,-.08);
  coverTile(c,art,id,b.x,b.y,tileSize,.085);
}
