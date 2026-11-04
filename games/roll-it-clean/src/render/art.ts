import { copy } from '../copy';
import type { CanvasContext } from './types';
let textureSeed=731;
const fibers=Array.from({length:240},()=>{const next=()=>{textureSeed=(Math.imul(textureSeed,1664525)+1013904223)>>>0;return textureSeed/4294967296;};return {x:next(),y:next(),length:2+next()*4,dy:(next()-.5)*1.2};});
// 固定种子纹理：不依赖时钟或外部素材，所有平台使用相同纸纤维。
export function paper(ctx:CanvasContext,x:number,y:number,w:number,h:number,clean=false){
 ctx.save();ctx.shadowColor='#49361e38';ctx.shadowBlur=8;ctx.shadowOffsetY=4;ctx.fillStyle=clean?'#f4e9d0':'#dfc69b';ctx.fillRect(x,y,w,h);ctx.shadowColor='transparent';
 const light=ctx.createLinearGradient(x,y,x+w,y+h);light.addColorStop(0,clean?'#fff9e630':'#fff1cc55');light.addColorStop(.55,'#fff1cc00');light.addColorStop(1,'#80603b12');ctx.fillStyle=light;ctx.fillRect(x,y,w,h);
 ctx.strokeStyle='#6e543714';ctx.lineWidth=.55;
 for(const f of fibers){const px=x+f.x*w,py=y+f.y*h;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(Math.min(x+w,px+f.length),py+f.dy);ctx.stroke();}
 if(!clean){ctx.fillStyle='#76553105';for(const [u,v] of [[.07,.2],[.94,.63],[.18,.91]]){ctx.beginPath();ctx.ellipse(x+w*u,y+h*v,w*.045,h*.011,-.3,0,Math.PI*2);ctx.fill();}}
 ctx.strokeStyle='#fff4d880';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();ctx.strokeStyle='#8d704e66';ctx.beginPath();ctx.moveTo(x+w,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.stroke();
 // 角部压痕与薄纸反翘，保持纸边而不是内嵌边框。
 for(const [cx,cy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){ctx.fillStyle='#fff1d74d';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+sx*12,cy);ctx.lineTo(cx,cy+sy*10);ctx.closePath();ctx.fill();ctx.strokeStyle='#80603b22';ctx.beginPath();ctx.moveTo(cx+sx*12,cy+sy*2);ctx.lineTo(cx+sx*2,cy+sy*10);ctx.stroke();}
 ctx.restore();
}
export function desk(ctx:CanvasContext,w:number,h:number){ctx.fillStyle='#e9e0cf';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#806c4c0c';ctx.lineWidth=.6;for(let y=3;y<h;y+=7){ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(w*.3,y-3,w*.7,y+3,w,y+1);ctx.stroke();}ctx.fillStyle='#fff9ec26';for(let x=5;x<w;x+=11)ctx.fillRect(x,0,.6,h);}
export function tag(ctx:CanvasContext,x:number,y:number,w:number,h:number,ink=false){ctx.save();ctx.shadowColor='#49361e24';ctx.shadowBlur=2;ctx.shadowOffsetY=2;ctx.fillStyle=ink?'#9b503b':'#f2e6ca';ctx.beginPath();ctx.moveTo(x+2,y);ctx.lineTo(x+w,y+1);for(let i=0;i<6;i++)ctx.lineTo(x+w-(i%2?2:0),y+h*(i+1)/6);ctx.lineTo(x,y+h-1);ctx.lineTo(x+1,y+h*.45);ctx.closePath();ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle=ink?'#fff2cf77':'#9d80512b';ctx.lineWidth=.7;ctx.strokeRect(x+4,y+4,w-8,h-8);ctx.restore();}
export function lettering(ctx:CanvasContext,label:string,x:number,y:number,size=14,color='#514431',bold=false){ctx.fillStyle=color;ctx.font=`${bold?'bold ':''}${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;ctx.textAlign='center';if(bold){ctx.save();ctx.fillStyle='#54270855';ctx.fillText(label,x,y+1.3);ctx.fillStyle='#fff4de88';ctx.fillText(label,x,y-0.7);ctx.restore();}ctx.fillText(label,x,y);}
export function headerArt(ctx:CanvasContext,w:number,h:number,level:number){desk(ctx,w,h);tag(ctx,1,7,92,h-14);tag(ctx,w-65,9,64,h-18);lettering(ctx,copy.level(level),47,h/2+5,16,'#5c4933',true);lettering(ctx,copy.title,w/2,h/2+5,15,'#866a49',true);lettering(ctx,copy.restart,w-33,h/2+5,13);}
export function footerArt(ctx:CanvasContext,w:number,h:number,s:{score:number;combo:number;total:number;removed:string[];ribbons:unknown[]},enabled:boolean){desk(ctx,w,h);ctx.fillStyle='#9a7d4d33';ctx.fillRect(0,4,w,1);lettering(ctx,copy.score(s.score,s.combo,s.total),(w-64)/2,h/2+7,12,'#665037',true);tag(ctx,w-64,10,64,h-14);lettering(ctx,enabled?copy.soundOn:copy.soundOff,w-32,h/2+7,11);}
export function winArt(ctx:CanvasContext,level:number,score:number,maxCombo:number,total:number,delta:number,newRecord:boolean){
 paper(ctx,0,0,360,620,true);ctx.save();ctx.translate(180,226);ctx.rotate(-.075);ctx.strokeStyle='#a2543d';ctx.lineWidth=2;ctx.strokeRect(-108,-39,216,72);ctx.lineWidth=.7;ctx.strokeRect(-102,-33,204,60);lettering(ctx,level===10?copy.allClear:copy.clear,0,12,36,'#a2543d',true);ctx.restore();
 lettering(ctx,copy.points(score),180,335,42,'#59442c',true);lettering(ctx,copy.bestCombo(maxCombo),180,370,15,'#8d7452');lettering(ctx,copy.total(total),180,402,20,'#59442c',true);if(newRecord)lettering(ctx,copy.record(delta),180,147,22,'#a2543d',true);ctx.fillStyle='#aa8c5e55';ctx.fillRect(124,416,112,1);tag(ctx,75,620,210,64,true);lettering(ctx,level===10?copy.replay:copy.next,180,663,17,'#fff3d9',true);
}
export function pickerArt(ctx:CanvasContext,current:number,bests:Record<string,number>){paper(ctx,0,0,360,620,true);for(let i=0;i<10;i++){const x=i%2?199:39,y=155+Math.floor(i/2)*60;tag(ctx,x,y,122,44,i+1===current);lettering(ctx,copy.level(i+1),x+61,y+19,15,i+1===current?'#fff3d9':'#665037',true);lettering(ctx,copy.points(bests[i+1]??0),x+61,y+36,11,i+1===current?'#fff3d9':'#665037');}}
