import type {Rect} from './layout';
import type {ArtAssets,CanvasContext} from './types';
import {drawRoomCatFrame,roomCatAtlas} from './room-cat-actions';
import {paperKeepsake} from './room-life';

const ease=(ms:number,duration:number)=>{
 const t=Math.max(0,Math.min(1,ms/duration));
 return t*t*(3-2*t);
};
const press=(age:number,at:number,span:number)=>age>at&&age<at+span?Math.sin(Math.PI*(age-at)/span)**2:0;

// 道具的接触点随猫的实际图集尺寸走。按下时纸面随爪落下，收手后留下完成姿势。
export function drawFirstCraftCat(c:CanvasContext,art:ArtAssets,cat:'orange'|'calico',stage:Rect,age:number,reduced:boolean,pet:boolean){
 if(!art.images.keepsakes||!roomCatAtlas(art,cat))return false;
 const time=reduced?Infinity:age;
 const size=Math.min(stage.w,stage.h*1.08),cx=stage.x+stage.w/2,foot=stage.y+stage.h;
 const mat=cat==='calico';
 const first=press(time,235,245),second=press(time,515,245);
 const down=mat?first+second:press(time,280,350);
 const settle=mat?ease(time-745,230):ease(time-125,225);
 const x=mat?cx+4:cx+size*.38+16*(1-settle);
 const w=mat?size*1.25:Math.min(125,size*.84);
 const depth=mat?.45:.73;
 c.save();
 if(!mat){
  c.fillStyle='#7846231c';c.beginPath();c.ellipse(cx-size*.08,foot-5,size*.41,size*.043,0,0,2*Math.PI);c.fill();
 }
 c.translate(x,foot-3-(mat?size*.052:0)+down*1.5);c.scale(1,depth*(1-.06*down));
 c.rotate(mat?-.055+(.02*first-.02*second):.17*(1-settle)-.07);
 c.fillStyle='#7846232b';c.beginPath();c.ellipse(0,w*.16,w*.39,w*.095,0,0,2*Math.PI);c.fill();
 paperKeepsake(c,art,1,mat?3:0,{x:-w/2,y:-w*.54,w,h:w});
 c.restore();
 if(pet)return false;
 // 先左右踩实，再摊开。缩放锚点落在脚底，不能围绕画面中心漂移。
 const stretch=mat?1:1-ease(time-115,170);
 const roll=mat?press(time,742,230):0;
 const ground=foot-(mat?6-settle*4:5)+down*2;
 c.save();c.translate(cx+(mat?3*(first-second):0),ground);
 c.rotate(mat?.045*(first-second)-.07*roll:-.04*stretch+.022*down);
 c.scale(1+.035*down+.045*roll,1-.064*down-.065*roll-.145*(mat?settle:0));
 const frame=mat?(settle>.5?3:2):stretch>.5?0:2;
 drawRoomCatFrame(c,art,cat,{x:-stage.w/2,y:-stage.h,w:stage.w,h:stage.h},frame,0,true);
 c.restore();
 return true;
}

export function drawMoonCat(c:CanvasContext,art:ArtAssets,stage:Rect,age:number,reduced:boolean){
 if(!roomCatAtlas(art,'american'))return false;
 const look=reduced?1:ease(age-390,310);
 const pivot=stage.x+stage.w/2,ground=stage.y+stage.h;
 c.save();c.translate(pivot,ground);
 c.rotate(.038-.085*look);c.scale(1,reduced?1:1-.04*press(age,410,240));
 drawRoomCatFrame(c,art,'american',{x:-stage.w/2,y:-stage.h,w:stage.w,h:stage.h},look>.52?1:0,0,true);
 c.restore();
 return true;
}
