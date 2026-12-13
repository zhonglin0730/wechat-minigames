import { roomPropActions,type MemoryRoute } from '../core/memories.ts';
import { paintPrintProp } from './room-decor.ts';
import type { CatId } from '../core/types.ts';
import type { Art, SceneImage } from './types.ts';
import { courtyardCat, sceneArt, stageFrame } from './courtyard.ts';
import { glint, halo } from './room-life.ts';

type Brush=CanvasRenderingContext2D;
export const alternateLight=['月下窗影','纸鹤灯会','雨夜微光','萤火山谷','青月茶会','极光之夜'];

// 只在房间底图换景时合成。色带与光源跟原画共用裁切坐标，前景触摸区保持不变。
export function atmosphere(c:Brush,w:number,h:number,i:number,image?:SceneImage){
  const f=stageFrame(w,h,image?.width,image?.height);
  c.save();
  c.translate(f.x,f.y);c.scale(f.w/508,f.h/1024);
  const tint=c.createLinearGradient(0,40,0,900);
  const ink=['#21367c','#49337a','#15366b','#102c6b','#173996','#462582'][i];
  tint.addColorStop(0,'#131b37aa');tint.addColorStop(.28,i===5?'#5947915c':i===1?'#7f4b68':ink);
  tint.addColorStop(.5,ink+'e8');tint.addColorStop(.78,'#9e6e75a0');tint.addColorStop(1,'#23294c00');
  c.globalCompositeOperation='multiply';
  c.fillStyle=tint;c.fillRect(0,0,508,1024);
  c.globalCompositeOperation='screen';
  if(i===5){
    for(let j=0;j<254;j++){
      const x=j*2,y=383+48*Math.sin(x/89)+24*Math.sin(x/34);
      const g=c.createLinearGradient(x,100,x,y);
      const t=Math.round(156+65*Math.sin(j/49));
      g.addColorStop(0,'#50329a00');g.addColorStop(.68,'rgba(85,'+t+',255,.14)');
      g.addColorStop(.85,'rgba(55,'+t+',212,'+(.28+Math.sin(j*1.5)*.04)+')');g.addColorStop(1,'#3f889700');
      c.fillStyle=g;c.fillRect(x,100,2,y-100);
    }
    halo(c,273,246,96,'#ffc97a');
  }else{
    const x=[110,266,311,295,210][i],y=[302,265,359,328,380][i];
    if(i!==1)halo(c,x,y,193,'#649de2');
    if(i===3||i===4){
      halo(c,x,y,49,'#b7daff');
      c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.fillStyle='#faefcb';c.fill();
    }
    if(i===1){
      // 留出中间的纸鹤，灯穗沿两侧梁柱垂下。
      for(const [u,v,r] of [[63,282,16],[108,229,11],[424,311,13],[459,386,19]]){
        c.fillStyle='#ffc173ad';c.fillRect(u-1,0,2,v+2*r);
        halo(c,u,v,4*r,'#ef772b');
        const g=c.createLinearGradient(u-r,v,u+r,v);
        g.addColorStop(0,'#ef6228');g.addColorStop(.5,'#ffdf88');g.addColorStop(1,'#ea5225');
        c.fillStyle=g;c.beginPath();c.ellipse(u,v,r,r*1.18,0,0,Math.PI*2);c.fill();
        c.fillStyle='#a7402b';
        for(const k of [-1,1])c.fillRect(u-r*.53,v+k*r*1.08-2,r*1.06,4);
        c.fillRect(u-2,v+r*1.55,4,r*.65);
      }
    }
    const noise=(n:number)=>Math.abs(Math.sin(n*127.1+i*88.6)*43758.5453)%1;
    for(let j=0;j<(i===3?36:19);j++){
      const u=39+noise(j+1)*435,v=235+noise(j+71)*286;
      if(i===4 && Math.hypot(u-246,v-322)>145)continue;
      const size=2.5+noise(j+128)*(i===3?7:3);
      halo(c,u,v,size,i===3?'#cdf774':'#ffb276');
      if(i===3||j%4===0)glint(c,u,v,size*.42);
    }
  }
  halo(c,i===1||i===4?394:267,644,178,i===5?'#9675ba':'#ff9e49');
  c.restore();
}

const fabric=['#b94c27','#ba4871','#384888','#517559','#487fa3','#b27133','#695383','#388582'];
export function cushion(c:Brush,cat:CatId,x:number,y:number,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  function oval(dy:number,w:number,h:number,color:string|CanvasGradient){
    c.beginPath();c.ellipse(0,dy,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  oval(7,72,18,'#26141866');
  const rim=c.createLinearGradient(0,-12,0,16);
  rim.addColorStop(0,'#ffedbb');rim.addColorStop(.54,fabric[cat]);rim.addColorStop(1,'#441e2d');
  oval(1,69,21,rim);
  oval(-4,68,19,'#e9ac6e');
  oval(-5,67,18,fabric[cat]);
  c.strokeStyle='#ffe1a9';c.lineWidth=1;
  for(let j=0;j<34;j++){
    c.beginPath();c.ellipse(0,-5,63,16,0,j*.185,j*.185+.092);c.stroke();
  }
  for(let j=-3;j<=3;j++)if(j)glint(c,j*13,17-j*j*.47,2);
  c.translate(0,16);c.fillStyle='#ffdfa2';
  const petals=cat+3;
  for(let i=0;i<petals;i++){
    c.rotate(2*Math.PI/petals);
    c.beginPath();c.ellipse(0,3,cat<3?2:1.2,2.3,0,0,Math.PI*2);c.fill();
  }
  oval(0,1.6,1.6,'#ffe9b8');
  c.restore();
}

export function memoryPrint(c:Brush,art:Art,cat:CatId,route:MemoryRoute,x:number,y:number,size:number,saved:boolean){
  const room=route.chapter,slot=roomPropActions[room].findIndex(a=>a===route.action);
  const img=sceneArt(art,'room',room+1);
  c.save();c.translate(x+size/2,y+size/2);c.rotate((slot%2?1:-1)*.05);
  const a=-size/2;
  c.fillStyle=saved?'#f9d693':'#c3ac85';c.fillRect(a-2,a-2,size+4,size+6);
  if(img)c.drawImage(img,0,img.height*.22,img.width,img.width, a,a,size,size);
  else {c.fillStyle='#412e34';c.fillRect(a,a,size,size);}
  if(!saved){c.fillStyle='#1723389c';c.fillRect(a,a,size,size);c.globalAlpha=.64;}
  c.save();c.scale(size/100,size/100);
  c.beginPath();c.rect(-50,-50,100,100);c.clip();
  const basket=!room&&slot===2,curtain=!room&&slot===0;
  const atlas=room?art.laterRoomProps:art.roomProps;
  if(atlas)paintPrintProp(c,atlas,room,slot,false,art.windowPair);
  const d=basket?80:curtain?88:82;
  courtyardCat(c,art,cat,{x:basket?-40:curtain?-37:-53,y:basket?-44:43-d,w:d,h:d});
  if(atlas)paintPrintProp(c,atlas,room,slot,true,art.windowPair);
  c.restore();
  if(saved)glint(c,-a-2,a+4,7);
  c.restore();
}
