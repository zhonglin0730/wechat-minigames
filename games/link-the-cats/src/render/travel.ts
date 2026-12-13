import type {CatId} from '../core/types.ts';
import type {Art,Rect} from './types.ts';
import {courtyardCat,sceneArt} from './courtyard.ts';
import {cut,text,tile} from './paint.ts';
import {inlay,lacquer,foil,motifs} from './game-table.ts';
import {glint,halo} from './room-life.ts';
import {paintPrintProp} from './room-decor.ts';

type Brush=CanvasRenderingContext2D;
const tau=Math.PI*2;
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const colors=['#b9462b','#774162','#a66b33','#346857','#a13138','#3c487b'];

export function charm(c:Brush,art:Art,i:number,x:number,y:number,d:number,earned:boolean,chosen=false){
  const atlas=i?art.laterRoomProps:art.roomProps;
  c.save();c.translate(x,y);c.scale(d/48,d/48);
  if(chosen)halo(c,0,0,36);
  c.fillStyle='#1a1324';cut(c,{x:-21,y:-20,w:42,h:44},9);c.fill();
  cut(c,{x:-21,y:-22,w:42,h:43},9);
  const g=c.createLinearGradient(-20,-20,12,22);
  g.addColorStop(0,'#ffefb7');g.addColorStop(.58,'#b8793a');g.addColorStop(1,'#ffe4a6');
  c.fillStyle=earned?g:'#68687a';c.fill();
  cut(c,{x:-18,y:-19,w:36,h:37},7);c.fillStyle=earned?colors[i]:'#252e3e';c.fill();
  if(atlas){
    c.save();c.clip();
    const zoom=i?.7:1.23;
    c.scale(zoom,zoom);c.translate(i?-32:-30,i?-25:-6);
    if(!earned)c.globalAlpha=.33;
    paintPrintProp(c,atlas,i,motifs[i],i!==0);
    c.restore();
  }
  if(chosen){glint(c,16,-18,7);c.fillStyle='#ffda93';c.fillRect(-10,25,20,2);}
  c.restore();
}

// 避开窗台风铃、客厅与茶室的灯、阳台左侧的吊兰。屋顶两边都挂，给月牙留空。
function lanterns(c:Brush,w:number,h:number,page:number){
  const scale=Math.min(1.1,h/250,w/330);
  for(const dir of page===5?[1,-1]:[page===3?-1:1]){
    c.save();c.translate(dir>0?13:w-13,10);c.scale(dir*scale,scale);
    c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(45,21,94,-1);
    c.strokeStyle='#8c3b26';c.lineWidth=2.8;c.stroke();
    c.strokeStyle='#ffcf68';c.lineWidth=1;c.stroke();
    for(let j=1;j<5;j++)glint(c,20*j,10-(20*j-45)**2/220,j%2?3:5);
    for(const [x,y,s] of [[60,32,.53],[23,49,1]]){
      c.save();c.translate(x,y);c.scale(s,s);
      c.strokeStyle='#67231e';c.lineWidth=2;c.beginPath();c.moveTo(0,-60);c.lineTo(0,38);c.stroke();
      halo(c,0,0,53,'#ffad42');
      const silk=c.createLinearGradient(-22,0,22,0);
      for(const [stop,ink] of [[0,'#7e1820'],[.22,'#df3b20'],[.56,'#ffaf38'],[.81,'#e84321'],[1,'#661020']] as const)silk.addColorStop(stop,ink);
      c.fillStyle=silk;c.beginPath();c.ellipse(0,0,22,19,0,0,tau);c.fill();
      c.lineWidth=1;c.strokeStyle='#ffd273cc';
      for(const r of [7,15,22]){c.beginPath();c.ellipse(0,0,r,19,0,0,tau);c.stroke();}
      for(const f of [-1,1]){
        c.fillStyle='#82241f';c.fillRect(-11,f*18-2,22,5);
        c.fillStyle='#ffc25b';c.fillRect(-10,f*18-1,20,2);
      }
      c.fillStyle='#bd241b';c.fillRect(-3,28,6,13);
      glint(c,0,27,6);glint(c,1,0,7);c.restore();
    }
    c.restore();
  }
}

export function postcard(c:Brush,art:Art,r:Rect,i:number,skin:number,cats:CatId[],title:string,lit=false){
  const {w,h}=r,img=sceneArt(art,'room',i+1),floor=h-41;
  c.save();c.translate(r.x,r.y);
  cut(c,{x:0,y:4,w,h},11);c.fillStyle='#150e1c';c.fill();
  cut(c,{x:0,y:0,w,h},11);c.fillStyle=lacquer[skin];c.fill();
  c.fillStyle='#fae6c0';c.fillRect(6,6,w-12,h-12);inlay(c,w,h,skin);
  c.save();c.beginPath();c.rect(10,10,w-20,h-47);c.clip();
  const pw=w-20,ph=h-47,wide=pw>ph*1.31;
  const sheet=wide?art.landscapes:art.postcards;
  if(sheet&&cats.length){
    // The lantern hangs on the right, the balcony planter on the left. Protect
    // the crescent at the top of the roof picture, even in the widest frames.
    const cols=wide?2:3,cw=sheet.width/cols,ch=sheet.height/(6/cols);
    const scale=Math.max(pw/(cw-2),ph/(ch-2)),sw=pw/scale,sh=ph/scale;
    const sx=cw*(i%cols)+1+(cw-sw-2)*[.76,.5,.92,.16,.94,.5][i];
    const sy=ch*Math.floor(i/cols)+1+(ch-sh-2)*(i===5||i===1||pw>2*ph?.04:.32);
    c.drawImage(sheet,sx,sy,sw,sh,10,10,pw,ph);
  }else if(img){
    const scale=Math.max((w-20)/img.width,(h-47)/img.height);
    c.drawImage(img,(w-img.width*scale)/2,Math.min(10,floor-img.height*scale*.71),img.width*scale,img.height*scale);
  }else{c.fillStyle='#704a39';c.fillRect(0,0,w,h);}
  const d=Math.min(w*.49,(h-53)*.86);
  if(cats.length){
    for(const [k,id] of cats.entries()){
      const dir=k===0?1:-1;
      c.save();c.translate(w/2+(cats.length===1?0:-dir*d*.41),floor);c.scale(dir,1);
      c.fillStyle='#21152b69';c.beginPath();c.ellipse(0,-4,d*.42,6,0,0,tau);c.fill();
      courtyardCat(c,art,id,{x:-d/2,y:-d+(id?d*.055:0),w:d,h:d});c.restore();
    }
  }else {c.fillStyle='#111b318c';c.fillRect(0,0,w,h);}
  if(lit)lanterns(c,w,h-47,i);
  c.restore();
  text(c,title,w/2,h-22,14,'#66391f','center',700);
  c.restore();
}

// 从烟芯到拖尾依次绘制，火星落下时受重力影响。减动模式留在盛开的一帧。
function burst(c:Brush,x:number,y:number,r:number,t:number,ink:string){
  if(!(t>=0&&t<=1))return;
  c.save();c.translate(x,y);
  c.globalCompositeOperation='screen';c.globalAlpha=(1-t*t)*.98;
  halo(c,0,0,r*.61,ink);
  c.strokeStyle=c.fillStyle=ink;
  for(let j=0;j<43;j++){
    const a=j*tau/43,d=r*(.58+.42*Math.abs(Math.sin(j*43)))*(1-(1-t)**3);
    const u=d*Math.cos(a),v=d*Math.sin(a),fall=r*.52*t*t;
    c.strokeStyle=ink;c.lineWidth=j%2?1.7:1;c.beginPath();
    c.moveTo(u*.51,v*.51+fall*.26);c.quadraticCurveTo(u*.78,v*.78+fall*.54,u,v+fall);c.stroke();
    if(j%4===0)glint(c,u,v+fall,4);
    else{c.fillStyle=ink;c.fillRect(u-1,v+fall,2,2);}
    c.fillRect(u*.4,v*.4+fall*.2,1.6,1.6);
    c.fillRect(u*1.1,v*1.1+fall*1.2,1.3,1.3);
  }
  c.scale(r*.29*Math.min(1,t*5),r*.29*Math.min(1,t*5));
  c.fillStyle='#ffe6a0';
  for(const [x,y,s] of [[0,.38,.54],[-.67,-.12,.22],[.67,-.12,.22],[-.26,-.56,.25],[.26,-.56,.25]]){
    c.beginPath();c.arc(x,y,s,0,tau);c.fill();
  }
  c.restore();
}

// Reuse the moonlit stone and tiles from the roof painting at both portrait scales.
export function roofStep(c:Brush,art:Art,x:number,feet:number,w:number,h:number){
  const y=feet-11;
  if(art.starlight)c.drawImage(art.starlight,0,720,508,Math.min(275,h*508/w*1.65),x,y,w,h+1);
  const sheen=c.createLinearGradient(0,y,0,y+h);
  sheen.addColorStop(0,'#13142a12');sheen.addColorStop(.46,'#20183340');sheen.addColorStop(1,'#111727eb');
  c.fillStyle=sheen;c.fillRect(x,y,w,h+1);
}

export function festival(c:Brush,art:Art,owned:CatId[],width:number,top:number,base:number,elapsed:number,still:boolean,cat:CatId|undefined,flash?:{x:number;y:number;t:number}){
  const band=base-top,center=width/2;
  const time=still?0:Math.max(0,elapsed);
  const radius=Math.min(width*.24,band*.235);
  const mid=top+band*.448;
  for(const [i,col] of ['#ffba56','#ff7361','#70ddff','#ffd85c'].entries()){
    const t=(time-360-i*408)/1820;
    const y=mid+[0,.039,.151,-.1][i]*band;
    burst(c,width*[.22,.79,.49,.64][i],y,radius*(i>1?.62:1),still?.43:t,col);
  }
  for(let j=0;j<21;j++){
    const phase=(.78+j*.618+time/10600)%1;
    const x=width*((.067+j*.279+Math.sin(j*214)*.114)%1)+Math.sin(phase*7)*9;
    const y=base-phase*band;
    c.save();c.globalAlpha=Math.sin(phase*Math.PI)*.87;
    const z=2+j%5;
    halo(c,x,y,z*4,'#ff8537');
    glint(c,x,y,z*.9);c.restore();
  }
  if(!still&&cat!==undefined&&time<370){
    const t=time/370,d=36-27*t,reach=(width*.34)*(1-t*t);
    c.save();c.globalAlpha=1-t*t;
    c.strokeStyle='#ffe389';c.lineWidth=2;c.beginPath();c.moveTo(center-reach,mid);c.lineTo(center+reach,mid);c.stroke();
    for(const side of [-1,1]){
      c.save();c.translate(center+side*reach,mid);c.rotate(.14*side);tile(c,art,cat,{x:-d/2,y:-d/2,w:d,h:d});c.restore();
    }
    c.restore();
  }
  const rows=owned.length>4?2:1;
  const d=Math.min(width*1.07/Math.min(4,owned.length),band*.56/rows*1.18);
  for(let row=0;row<rows;row++){
    const cats=owned.slice(row*4,row*4+4),feet=base-(rows-row-1)*d*.75;
    roofStep(c,art,0,feet,width,row===0&&rows===2?d*.75:40);
    for(const [k,id] of cats.entries()){
      const x=center+(k-(cats.length-1)/2)*d*.88;
      const u=still?1:clamp((time-(k+4*row)*104)/570);
      c.save();c.translate(x,feet);
      c.fillStyle='#180f2699';c.beginPath();c.ellipse(0,-6,d*.42,d*.076,0,0,tau);c.fill();
      c.scale(x>center?-1:1,1);
      c.translate(-d*.25*(1-u),-.29*d*Math.sin(Math.PI*u));
      courtyardCat(c,art,id,{x:-d/2,y:-d+(id?d*.05:0),w:d,h:d});c.restore();
    }
  }
  if(flash&&!still)burst(c,flash.x,flash.y,radius*.93,flash.t,'#ffbd5a');
}
