import type {ArtAssets,CanvasContext} from './types';
import {paperMaterial} from './paper';

type Point=readonly [number,number];
type Face=readonly [ink:string,...points:Point[]];

const crane:Face[]=[
 ['#bd6b4a',[34,49],[65,62],[45,73],[20,61]],
 ['#ead7aa',[29,43],[16,27],[21,26],[45,54],[45,69]],
 ['#fff1d0',[36,59],[62,31],[76,33],[61,60],[46,70]],
 ['#d1ae78',[21,26],[15,29],[10,34],[16,23]],
 ['#f2dfb6',[65,61],[81,53],[74,65],[45,73]],
];
const swatches:Face[]=[
 ['#b97753',[21,45],[40,44],[36,77],[15,71]],
 ['#cfaa61',[36,41],[55,45],[51,77],[31,74]],
 ['#66877a',[49,39],[70,49],[63,77],[47,71]],
 ['#d9c299',[22,37],[64,35],[66,43],[23,46]],
];
const pennants:Face[]=[
 ['#b48266',[11,43],[32,47],[20,68]],
 ['#809580',[33,47],[54,46],[45,72]],
 ['#c7a16d',[55,46],[75,40],[67,66]],
];
const leaves:Face[]=[
 ['#637c65',[43,65],[25,49],[14,30],[31,34],[45,48]],
 ['#9ca686',[43,65],[14,30],[35,43]],
 ['#78906b',[44,54],[60,32],[76,26],[71,44],[56,56]],
 ['#a9af85',[44,54],[76,26],[62,49]],
 ['#a6a773',[51,73],[62,57],[77,56],[68,67]],
];
const tassel:Face[]=[
 ['#d8a575',[37,35],[62,35],[61,53],[37,53]],
 ['#a65336',[41,54],[61,54],[62,79],[37,79]],
 ['#d78d5e',[43,55],[47,55],[45,77],[40,77]],
 ['#d38151',[52,55],[56,55],[56,78],[51,78]],
];
const stars:Face[]=[
 ['#e7bd70',[42,27],[48,39],[62,41],[51,51],[54,65],[42,58],[29,65],[32,51],[21,41],[36,39]],
 ['#a87642',[42,27],[42,47],[21,41],[36,39]],
 ['#fcdf9e',[42,47],[62,41],[51,51],[54,65]],
 ['#d5a465',[69,53],[73,62],[81,65],[73,69],[69,77],[65,69],[57,65],[65,62]],
];
const crafts=[
 {faces:crane,side:'left',swing:.11},
 {faces:swatches,side:'right',swing:.059},
 {faces:pennants,side:'left',swing:.078},
 {faces:leaves,side:'right',swing:.16},
 {faces:tassel,side:'left',swing:.075},
 {faces:stars,side:'left',swing:.095},
] as const;

function position(scene:number,height:number,playing:boolean){
 const spec=crafts[scene-1],size=playing?67:84;
 return {size,x:spec.side==='left'?(playing?25:64):(playing?335:296),y:height*(playing?.235:.224)};
}

export function roomPaperTouch(scene:number,height:number){
 const {x,y}=position(scene,height,false);
 return {x:x-25,y:y+18,w:50,h:62};
}

export function createRoomPaperLife(art:ArtAssets,createSurface?:(w:number,h:number)=>{image:unknown;ctx:CanvasContext}){
 const tiles=new Map<number,unknown>();
 let touchedScene=0,touchedAt=-Infinity;
 function sprite(scene:number){
  if(tiles.has(scene))return tiles.get(scene);
  if(!createSurface)return;
  const {image,ctx}=createSurface(96,96);
  ctx.strokeStyle=scene===6?'#bfa77a':'#a58a64';
  ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(45,1);ctx.quadraticCurveTo(46,20,scene===6?42:45,scene===6?28:44);ctx.stroke();
  if(scene===3){
   ctx.beginPath();ctx.moveTo(9,39);ctx.quadraticCurveTo(42,53,78,39);ctx.stroke();
  }
  for(const [ink,...points] of crafts[scene-1].faces){
   ctx.beginPath();ctx.moveTo(...points[0]);
   for(const p of points.slice(1))ctx.lineTo(...p);
   ctx.closePath();
   ctx.shadowColor='#543b2450';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
   ctx.fillStyle=ink;ctx.fill();
   ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   ctx.strokeStyle='#fff2cd62';ctx.stroke();
   ctx.save();ctx.clip();ctx.globalAlpha=.16;
   paperMaterial(ctx,art,6,{x:0,y:0,w:96,h:96});
   ctx.restore();
  }
  tiles.set(scene,image);
  return image;
 }
 function draw(ctx:CanvasContext,scene:number,height:number,time:number,playing:boolean,reduced=false){
  const spec=crafts[scene-1];
  if(!spec)return;
  const tile=sprite(scene);if(!tile)return;
  const {size,x,y}=position(scene,height,playing);
  const age=scene===touchedScene&&!playing?time-touchedAt:Infinity;
  const flutter=age<950?Math.sin(age/92)*(.28*(1-age/950)):0;
  const angle=reduced?0:Math.sin(time/(610+scene*54))*spec.swing+flutter;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.globalAlpha=playing?.83:reduced&&age<500?.72:1;
  ctx.drawImage(tile,-size*.47,0,size,size);
  ctx.restore();
 }
 function touch(scene:number,time:number){touchedScene=scene;touchedAt=time;}
 return {draw,touch};
}
