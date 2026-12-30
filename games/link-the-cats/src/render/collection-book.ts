import type {CatId} from '../core/types.ts';
import type {Art,Rect} from './types.ts';
import {courtyardCat,courtyardInk,sceneArt} from './courtyard.ts';
import {cut,disc,material,text} from './paint.ts';
import {glint} from './room-life.ts';
import {paw} from './match-feel.ts';

type Brush=CanvasRenderingContext2D;

function lock(c:Brush,x:number,y:number){
  c.save();c.translate(x,y);c.lineWidth=1.45;c.strokeStyle='#ddc394';
  c.beginPath();c.arc(0,-1,3.3,Math.PI,2*Math.PI);c.stroke();
  cut(c,{x:-5,y:-1,w:10,h:8},2);c.fillStyle='#ddc394';c.fill();
  disc(c,0,2.5,1.25,'#373344');c.restore();
}

// 像册里的照片沿猫爪落点对齐，空白处留下纸签，不拉伸场景。
export function portrait(c:Brush,art:Art,r:Rect,id:CatId,owned:boolean,next:boolean,current:boolean,name:string,label:string,count:number,tier:number,fit?:string){
  c.save();c.translate(r.x,r.y);
  const {w,h}=r,tab=h<110?24:29,base=h-tab;
  const image=sceneArt(art,'room',[1,4,2,3,5,1,4,6][id]);
  const card={x:0,y:0,w,h};
  cut(c,{...card,y:3},8);c.fillStyle='#110d1caa';c.fill();
  cut(c,card,8);c.fillStyle=owned?'#b3733d':'#343c49';c.fill();
  c.strokeStyle=current?'#ffdb85':owned?'#d8ba88':next?'#d29557':'#aa927c88';c.lineWidth=current?2.5:1;c.stroke();c.clip();
  if(image){
    const sw=Math.min(image.width,image.height*w/base),sh=sw*base/w;
    c.drawImage(image,(image.width-sw)/2,(image.height-sh)*.53,sw,sh,0,0,w,base);
  }
  const shade=c.createLinearGradient(0,0,0,base);
  shade.addColorStop(0,'#191a32bd');shade.addColorStop(.55,owned?'#231a2608':next?'#36243282':'#151f33be');
  shade.addColorStop(1,'#231721ca');c.fillStyle=shade;c.fillRect(0,0,w,base);
  const d=Math.min(w*.87,base*(id?.99:1.2)),center=w*.5;
  c.fillStyle='#1e1017a6';c.beginPath();c.ellipse(center,base-3,d*.41,d*.064,0,0,Math.PI*2);c.fill();
  c.globalAlpha=owned?1:next?.86:.53;
  courtyardCat(c,art,id,{x:center-d/2,y:base-d*(id?.92:1),w:d,h:d});
  c.globalAlpha=1;
  if(current){
    c.beginPath();c.moveTo(8,0);c.lineTo(29,0);c.lineTo(29,28);c.lineTo(18.5,23);c.lineTo(8,28);c.closePath();
    c.fillStyle='#973326';c.fill();c.strokeStyle='#f3c580';c.lineWidth=1;c.stroke();
    paw(c,18.5,12,8);
  }
  if(owned){
    cut(c,{x:w-36,y:4,w:31,h:16},4);c.fillStyle='#191424c7';c.fill();
    text(c,count+'/3',w-20,12,11,'#ffe0a4','center',650);
  }else lock(c,14,12);
  if(fit){
    const x=current?32:5;
    cut(c,{x,y:4,w:53,h:17},4);c.fillStyle='#6e241cf0';c.fill();
    text(c,fit,x+26.5,12,11,'#ffeab1','center',650);
  }
  const slip={x:0,y:base,w,h:tab};
  c.fillStyle=current?'#ffda8d':owned?'#fae8c7':'#1d2839';c.fillRect(0,base,w,tab);
  material(c,art,slip,6,owned?.46:.1);
  c.fillStyle=owned?'#e6b467':'#ac855f88';c.fillRect(0,base,w,1);
  const cy=base+tab/2,small=w<150;
  text(c,name,small?10:14,cy,small?14:16,owned?'#46252a':next?'#ffe6ac':'#e1cfb6','left',750);
  if(owned)text(c,'Lv.'+tier,small?42:52,cy+1,small?11:12,'#7b462b','left',650);
  text(c,label,w-(small?9:13),cy,small?11.5:13,owned?current?'#892f19':'#624333':next?'#ffda88':'#ccbfae','right',600);
  c.restore();
}

export function levelPaper(c:Brush,art:Art,r:Rect,current:boolean,locked:boolean,hasCaption:boolean){
  const {x,y,w,h}=r;
  c.save();
  if(!locked){
    cut(c,{...r,y:y+3},8);c.fillStyle=current?'#a46732':'#67402b';c.fill();
  }
  cut(c,r,8);
  const surface=c.createLinearGradient(x,y,x+w*.46,y+h);
  surface.addColorStop(0,current?'#fff6d3':locked?'#233040e8':'#faeed5');
  surface.addColorStop(1,current?'#ffbf64':locked?'#19202de8':'#e4c499');
  c.fillStyle=surface;c.fill();c.strokeStyle=current?'#ffd26b':locked?'#ac8d6569':'#f8d69a';
  c.lineWidth=current?2:1;c.stroke();c.clip();
  if(!locked)material(c,art,r,6,.36);
  if(current){
    cut(c,{x:x+4,y:y+4,w:w-8,h:h-8},5);c.lineWidth=1;c.strokeStyle='#aa5834';c.stroke();
    glint(c,x+w-6,y+6,5);
  }else if(locked&&!hasCaption)lock(c,x+w/2,y+h*.7);
  c.restore();
}

export function settingsMark(c:Brush,i:number,x:number,y:number){
  c.save();c.translate(x,y);
  disc(c,0,0,16,'#172233');c.lineWidth=1;c.strokeStyle='#ae8550';c.stroke();
  c.lineWidth=1.7;c.lineCap='round';c.fillStyle=c.strokeStyle=courtyardInk.gold;
  if(i===0){
    c.beginPath();c.moveTo(-9,-3);c.lineTo(-5,-3);c.lineTo(0,-8);c.lineTo(0,8);c.lineTo(-5,3);c.lineTo(-9,3);c.fill();
    for(const r of [5,9]){c.beginPath();c.arc(-1,0,r,-.8,.8);c.stroke();}
  }else if(i===1){
    glint(c,-3,2,8);glint(c,6,-6,4);glint(c,7,6,2.4);
  }else{
    c.beginPath();c.moveTo(-4,6);c.lineTo(-4,-6);c.lineTo(7,-8);c.lineTo(7,4);c.stroke();
    for(const dx of [-6,5])disc(c,dx,dx<0?6:4,3,courtyardInk.gold);
  }
  c.restore();
}
