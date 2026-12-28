import type {CatId} from '../core/types.ts';
import {disc,star} from './paint.ts';
import {glint,halo} from './room-life.ts';
type C=CanvasRenderingContext2D;
export const hues=['#f59a55','#ff999e','#b9a0ff','#ff975b','#ffd169','#76e9c6','#87ccff','#e0bcff'];
const cream='#ffefba',ink='#462639';
function stroke(c:C,x:number,y:number,toX:number,toY:number,w:number,color:string){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
}
function petal(c:C,x:number,y:number,w:number,h:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}

// Folded-paper silhouettes double as a small wearable and as a large seal.
export function emblem(c:C,id:CatId,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/14,r/14);c.lineCap='round';
  if(id===1||id===4){
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4);
      petal(c,0,-8,5.4,7,ink);
      petal(c,0,-8,4.6,6.4,id===1?'#db5c7d':'#de8825');
      petal(c,-1,-9,3.3,5,hues[id]);
      stroke(c,0,-12,1,-14,1.5,cream);
    }
    disc(c,0,0,5,ink);disc(c,0,0,3.8,cream);
    if(id===4)disc(c,0,0,2.1,'#ed8d2d');
  }else if(id===2){
    disc(c,0,0,14,ink);disc(c,0,0,12.4,hues[id]);disc(c,3,-3,10,'#34305c');
    glint(c,4,-3,7);disc(c,-7,6,1.8,cream);
  }else if(id===3){
    c.rotate(.36);
    c.beginPath();c.moveTo(0,-15);
    for(const [a,b] of [[5,-6],[11,-9],[9,-2],[15,1],[6,6],[7,10],[-7,10],[-6,6],[-15,1],[-9,-2],[-11,-9],[-5,-6]])c.lineTo(a,b);
    c.closePath();c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.fillStyle='#dc5324';c.fill();
    for(const v of [-1,1])stroke(c,0,6,8*v,-1,2,hues[id]);
    stroke(c,0,14,0,-9,2.5,cream);
  }else if(id===5){
    for(const side of [-1,1]){
      c.save();c.rotate(side*.83);
      petal(c,0,-8,6.5,9,ink);petal(c,0,-8,5.7,8.2,'#318b73');
      petal(c,-1,-10,4.4,6,hues[id]);stroke(c,0,1,0,-11,1.6,cream);c.restore();
    }
    disc(c,0,5,6,ink);disc(c,0,5,4.8,cream);disc(c,0,6,3.2,'#75cbc1');
  }else{
    if(id===6)for(let j=0;j<3;j++)stroke(c,0,0,-10-j*2,14-j*5,3,j===1?cream:hues[id]);
    const shift=id===7?-3:3;
    star(c,shift,-1,14,true,true);star(c,shift,-1,9,true,true);
    disc(c,shift,-1,4.1,id===7?'#b35b9c':'#3889bf');
    if(id===7){disc(c,9,8,7,ink);glint(c,9,8,7);}
  }
  c.restore();
}

export function welcome(c:C,id:CatId,x:number,y:number,size:number,age:number){
  if(age>=1550||age<0)return;
  const u=age/1550,beat=Math.sin(u*Math.PI),side=[0,1,-1,-1,1,1,1,-1][id];
  // A greeting begins at the sill and releases before any petting pose.
  const lean=[0,1,.72,1.25,.4,1.15,.65,.45][id];
  c.translate(x+side*size*beat*.04*lean,y);
  c.rotate(side*beat*[0,.082,.12,-.09,.06,-.06,-.08,.07][id]);
  c.scale(1+.04*beat,1+.05*beat*lean);c.translate(-x,-y);
  c.save();c.globalAlpha*=Math.min(1,beat*2);
  for(let i=0;i<3;i++){
    const px=x+side*size*(.31+.07*i+.035*Math.sin((u*2+i)*Math.PI));
    const py=y-size*(.29+.34*u+.04*i);
    if(i===1)emblem(c,id,px,py,Math.min(16,size*.077));
    else glint(c,px,py,4+beat*3);
  }
  c.restore();
}

export function playStamp(c:C,id:CatId,x:number,y:number,size:number){
  if(id===3||id===5)toy(c,id,x,y,size,0);
  else emblem(c,id,x,y,size);
}

export function hangingSeal(c:C,id:CatId,x:number,y:number,lit:boolean){
  c.save();c.translate(x,y);
  stroke(c,0,-25,0,-9,2,'#e3b05b');disc(c,0,-24,3,cream);
  if(lit)halo(c,0,0,32,hues[id]);
  for(const side of [-1,1])stroke(c,0,9,side*3,20,3,'#b45131');
  disc(c,0,0,16,'#582818');disc(c,0,-1,15,'#f6c274');disc(c,0,-1,13,'#25243e');
  emblem(c,id,0,-1,10);
  c.restore();
}

export function toy(c:C,id:CatId,x:number,y:number,r:number,age:number){
  c.save();c.translate(x,y);c.scale(r/18,r/18);c.lineCap='round';
  if(id===3){
    disc(c,0,0,17,'#8d3928');disc(c,0,-1,15,'#e66635');
    c.rotate(age*.006);
    for(let i=-2;i<3;i++){
      c.beginPath();c.moveTo(i*4-6,-11);c.quadraticCurveTo(i*7,0,i*4+4,11);
      c.strokeStyle=i%2?'#ffc278':'#ad402b';c.lineWidth=2;c.stroke();
    }
  }else if(id===5){
    const fill=c.createRadialGradient(-5,-5,2,0,0,17);
    fill.addColorStop(0,'#83deff24');fill.addColorStop(.76,'#68dfec61');fill.addColorStop(1,'#bdfff5');c.fillStyle=fill;
    c.beginPath();c.arc(0,0,17,0,Math.PI*2);c.fill();
    petal(c,-7,-9,4,2.3,'#fff');disc(c,6,10,2.5,'#ffe3ad');
  }else if(id===2){
    halo(c,0,0,32,'#fff87c');disc(c,0,0,8,'#ffe64c');disc(c,0,0,5,'#fffce6');glint(c,0,0,17);
  }else if(id===4){
    for(let j=-1;j<=1;j++)disc(c,j*8,-8+2*Math.abs(j),4.1,cream);
    petal(c,0,5,10,8,cream);petal(c,0,5,7,5,'#ee967c');
  }else emblem(c,id,0,0,16);
  c.restore();
}
