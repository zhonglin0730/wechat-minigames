import type {Cast} from './types.ts';
import type {Partner} from '../core/orange.ts';
import type {Progress} from '../platform/store.ts';
import {reached} from '../core/growth.ts';
import {catNames,sceneNames} from '../copy.ts';
import {cut,disc,star,text} from './paint.ts';
import {glint,halo} from './room-life.ts';
import {postcard} from './travel.ts';
import {keepsake} from './landmark.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
const enamel=['','#cf5961','#2b988e','#475ea4'];
export function brooch(c:C,kind:number,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/10,r/10);
  disc(c,0,1,11,'#743c2a');disc(c,0,0,10.6,'#ffdf91');disc(c,0,0,8.9,enamel[kind]);
  if(kind===1){
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4);c.beginPath();c.ellipse(0,-4.6,2.6,3.4,0,0,Math.PI*2);
      c.fillStyle='#ffe7dc';c.fill();
    }
    disc(c,0,0,2.4,'#ffb745');
  }else if(kind===2){
    for(const d of [-1,1]){
      c.beginPath();c.ellipse(d*3.8,-2,2.5,4.7,d*.7,0,Math.PI*2);
      c.fillStyle='#defbe8';c.fill();
    }
    disc(c,0,2,3.7,'#fff379');disc(c,0,-2,2,'#593626');
  }else star(c,0,0,7.6,true,'paper');
  c.restore();
}

// Three slow, short responses to petting. Never cover the eye line or take input.
export function flourish(c:C,kind:number,x:number,y:number,size:number,age:number,still:boolean){
  if(!kind||age<0||age>1660)return;
  const t=still?.48:age/1660;
  c.save();c.globalAlpha*=Math.min(1,(1-t)*4,t*8);
  for(let i=0;i<7;i++){
    const d=i%2?1:-1,u=(i/7+t)%1;
    const px=x+d*size*(.38+.18*Math.sin(i*5+t*5));
    const py=y-size*(kind===1?1-u:.24+.68*u);
    if(kind===1){
      c.beginPath();c.ellipse(px,py,size*.036,size*.017,i+t*5,0,Math.PI*2);
      c.fillStyle=i%3?'#ffd1bb':'#fc858e';c.fill();
    }else if(kind===2){
      halo(c,px,py,12,'#deff78');disc(c,px,py,2,'#fcffba');
    }else glint(c,px,py,3+4*Math.sin(u*Math.PI));
  }
  c.restore();
}

// A 5:4 share card is drawn off-screen using the same paint path as its preview.
// Do not include buttons, account identifiers or a screenshot of the phone.
export function printCard(c:C,art:Cast,p:Progress,b:Partner,place:number,kind:number,pin:number|undefined,best:number,age:number){
  const title=catNames[b.id]+'  ·  '+b.name+'     同行 '+b.boards+' 关';
  c.fillStyle='#211827';c.fillRect(0,0,400,320);
  postcard(c,art,{x:0,y:0,w:400,h:320},place,p.skin??0,[b.id],title,p.lantern);
  c.save();c.beginPath();c.rect(10,10,380,273);c.clip();
  const shade=c.createLinearGradient(0,10,0,116);
  shade.addColorStop(0,'#081226e0');shade.addColorStop(1,'#11183000');
  c.fillStyle=shade;c.fillRect(10,10,380,106);
  text(c,'连个喵喵',26,39,22,'#ffe7b3','left',800);
  text(c,sceneNames[place],26,64,13,'#ffe7b3','left',650);
  if(pin!==undefined)keepsake(c,pin,354,51,25);
  else if(kind)brooch(c,kind,354,51,17);
  flourish(c,kind,200,269,199,age,p.reducedMotion);
  const caption='已过 '+reached(p.growth)+' 关'+(best?'  ·  最佳连胜 '+best:'');
  const w=best?199:101;
  cut(c,{x:23,y:78,w,h:25},6);c.fillStyle='#0d1a2abf';c.fill();
  text(c,caption,23+w/2,91,13,'#fff3d3','center',650);
  c.restore();
}

export function traces(c:C,x:number,y:number,r:number,b:Partner,pin?:number){
  if(b.tier<2&&pin===undefined)return;
  c.save();c.translate(x,y);
  const count=Math.min(4,Math.floor(b.tier/2));
  for(let i=0;i<count;i++){
    c.save();c.translate((i-(count-1)/2)*r*1.47,(i%2-.5)*r*.67);
    c.rotate(i%2?.38:.14);c.globalAlpha*=.55+i*.1;paw(c,0,0,r*.65,true);c.restore();
  }
  if(pin!==undefined)keepsake(c,pin,r*4.6,-r*.4,1.54*r);
  c.restore();
}
