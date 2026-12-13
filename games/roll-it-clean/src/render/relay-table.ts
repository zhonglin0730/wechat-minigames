import type {Rect} from './layout';
import type {ArtAssets,CanvasContext} from './types';
import {paperCat} from './paper';
import {drawPaperCatCatch,paperCatchAsset} from './orange-paper-catch';
import {paperBundle,smallPaperRoll,storageRack} from './storage-art';

export const relayPickRect=(end:number,i:number):Rect=>({x:22+i*163,y:end-251,w:153,h:95});
// 短屏把招募概率和开盘并排，给盘面多留一行。显示与两只猫的触控位置共用这个基线。
export function relayFooter(end:number,height:number){
 const compact=height<620;
 return {compact,base:end+(compact?68:0)};
}
const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

// 两只猫从两侧向中间递纸，卷口和纸架使用正式对局的画法与格距。
export function drawRelayTable(c:CanvasContext,art:ArtAssets,end:number,rack:Rect,colors:readonly number[],choice:number,age:number){
 storageRack(c,art,rack,[],7);
 const push=smooth(age/165),loosen=smooth((age-125)/135),settle=smooth((age-440)/160);
 const box=relayPickRect(end,0);
 for(const [i,cat] of (['black','british'] as const).entries()){
  const active=i===choice;
  const image=paperCatchAsset(art,cat);
  const reach=active?push-settle:0;
  const x=box.x+7+reach*4,y=box.y+1;
  const packX=box.x+70+reach*9,packY=box.y+24-(active?6:0);
  c.save();
  if(i){c.translate(360,0);c.scale(-1,1);}
  const stage={x,y,w:84,h:84};
  c.fillStyle='#58382224';c.beginPath();c.ellipse(stage.x+42,y+84,40,5,0,0,Math.PI*2);c.fill();
  if(image)drawPaperCatCatch(c,image,stage,reach>.45?1:0,active&&settle>.5?320:160,cat,true);
  else paperCat(c,art,cat,stage);
  c.restore();
  const bundle={x:i?360-packX-65:packX,y:packY,w:65,h:49};
  paperBundle(c,art,colors[i],bundle,active?1-loosen+settle:1);
  if(!active)continue;
  const cell=(rack.w-12)/8;
  for(let j=0;j<2;j++){
   const flight=smooth((age-180-60*j)/310);
   if(!flight)continue;
   const targetX=rack.x+7+j*cell+(cell-3)/2,targetY=rack.y+7+(rack.h-15)/2;
   const fromX=bundle.x+20+22*j,fromY=bundle.y+25;
   c.save();c.translate(fromX+(targetX-fromX)*flight,fromY+(targetY-fromY)*flight-24*Math.sin(Math.PI*flight));
   c.rotate((i?-.58:.58)*(1-flight));c.globalAlpha*=Math.min(1,flight*7);
   const w=24+(cell-27)*flight,h=23+(rack.h-38)*flight;
   smallPaperRoll(c,art,colors[i],{x:-w/2,y:-h/2,w,h});c.restore();
  }
 }
}
