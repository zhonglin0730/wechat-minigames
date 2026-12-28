import type {CatId} from '../core/types.ts';
import type {Art} from './types.ts';
import {catFace,cut,star} from './paint.ts';
import {burstRing,confetti,paw} from './match-feel.ts';
import {glint,halo} from './room-life.ts';
import {emblem} from './friend-art.ts';
import {craftProp} from './craft-show.ts';

type C=CanvasRenderingContext2D;
type Point={x:number;y:number};
type Lane=Point&{w:number;h:number;cell:number;footer?:number};
type Finale=Point&{u:number;again:boolean;small:boolean;points:Point[];faces:Point[]};
export const hits=[160,335],returnAt=590;
const tau=Math.PI*2;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const coat=['#e78134','#fff0d2','#34323d','#995d3c','#858194','#d6aa87','#afa798','#fce9cd'];
const shade=['#a43f1d','#b45127','#171729','#593323','#57526a','#744238','#666270','#aa7044'];

// Paper cutout rig in local units. During a dive the near forepaw is the origin.
function kitten(c:C,art:import('./types.ts').Cast,id:CatId,phase:number,dive:number,brake:number){
  const fur=coat[id],dark=shade[id],sock=id===2?fur:'#fff0cc';
  const stretch=Math.cos(phase),reach=stretch*7+dive*10;
  const back=-11-reach*.42+brake*6;
  const line=(ink:string,size:number,x:number,y:number,u:number,v:number,a:number,b:number)=>{
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);
    c.strokeStyle=ink;c.lineWidth=size;c.stroke();
  };
  c.lineCap='round';c.lineJoin='round';
  const wave=6*Math.sin(phase*.5)+brake*13;
  for(const [ink,w] of [['#ffda8b',9],[dark,7],[fur,5]] as const)
    line(ink,w,back,-1,back-15,6-wave,back-24,-10-wave);
  line(dark,6,back-20,-5-wave,back-21,-6-wave,back-22,-7-wave);
  function leg(front:boolean,near:boolean){
    const a=phase+(near?0:.98)+(front?0:Math.PI);
    const x=front?8:back;
    const swing=Math.cos(a),lift=Math.max(0,Math.sin(a));
    const foot=x+(13*swing+(front?2:-2))*(1-dive)+(front?(near?23:17):-17)*dive;
    const y=(15-9*lift-4*Math.abs(swing))*(1-dive)+(front?(near?5:0):-4)*dive;
    const joint=x+(front?-5:7)+5*swing;
    line(near?fur:dark,near?7:6,x,0,joint,10-lift*8,foot,y);
    line(near?sock:dark,6,foot-1,y,foot,y,foot+1,y);
  }
  leg(false,false);leg(true,false);
  line('#ffd988',20,back,0,-2,-6+stretch*4,10,-1);
  line(fur,18,back,0,-2,-6+stretch*4,10,-1);
  line(sock,5,back+3,5,-1,4+stretch*2,10,3);
  for(let i=0;i<3;i++){
    const x=back+2+i*5;
    line(dark,2.7,x,-8,x+3,-6,x+3,-3);
  }
  leg(false,true);leg(true,true);
  c.save();c.translate(15,-8+brake*4);
  c.rotate(.22+dive*.32+Math.sin(phase)*.06);
  if(id===2||id===6)c.scale(-1,1);
  catFace(c,art,id,{x:-19,y:-19,w:38,h:38});c.restore();
  if(!id)art.scarf?.(c,-6,-11,24,'run');
  if(!id)art.collar?.(c,-6,-11,24,'run');
}

type Pose=Point&{dir:number;size:number;tilt:number;dive:number;brake:number};
function run(r:Lane,t:number,narrow:boolean):Pose{
  // Keep the running paws above the buttons even in a short WebView. The leap is full size.
  const room=narrow&&r.footer!==undefined?Math.max(.53,Math.min(1,(r.footer-r.y-r.h)/32)):1;
  const s=narrow?.79*room:1.12;
  const leg=narrow?790:950;
  const a=Math.max(0,t-350)/leg,u=a%1,dir=Math.floor(a)%2?-1:1;
  const turn=clamp(1-Math.min(u,1-u)*10);
  const x=r.x+45+(r.w-90)*(dir===1?u:1-u);
  const y=(narrow?Math.min(r.y+r.h+14*room,(r.footer??Infinity)-18*room):r.y-24)-3*room*Math.cos(t/260*tau);
  return {x,y,dir,size:s,tilt:0,dive:0,brake:turn};
}
function hop(a:Pose,b:Pose,t:number,arc:number):Pose{
  const q=clamp(t),v=q*q*(3-2*q),lift=4*q*(1-q);
  const mix=(x:number,y:number)=>x+(y-x)*v;
  return {x:mix(a.x,b.x),y:mix(a.y,b.y)-arc*lift,dir:q<.5?a.dir:b.dir,
    size:mix(a.size,b.size)+lift*.22,tilt:mix(a.tilt,b.tilt)-.24*lift,
    dive:mix(a.dive,b.dive),brake:mix(a.brake,b.brake)};
}
function patrol(r:Lane,t:number,narrow:boolean,end:number):Pose{
  let p=run(r,t,narrow);
  const home={...p,x:narrow?r.x-26:r.x+39,y:r.y+r.h+(narrow?14:55),dir:1,size:.75,brake:1};
  const boost=narrow?.26:.55;
  if(t<350)p=hop(home,{...p,size:p.size+boost},t/350,narrow?13:45);
  else if(t<580)p.size+=boost*(580-t)/230;
  else if(t>end){
    const from=run(r,end,narrow);
    p=hop({...from,brake:1},{...home,dir:-1},(t-end)/430,narrow?9:34);
  }
  if(!narrow)p.y=Math.max(p.y,r.y-65+34*p.size);
  return p;
}

export function dashPose(r:Lane,t:number,narrow:boolean,end:number,age:number,targets:Point[]){
  if(!targets.length||age<0||age>=returnAt)return patrol(r,t,narrow,end);
  const start=patrol(r,t-age,narrow,end);
  // The hand lands at (31,5) in rig space, including at a board edge.
  const land=(p:Point,from:Point):Pose=>{
    const dir=p.x<r.x+55?-1:p.x>r.x+r.w-55?1:p.x<from.x?-1:1;
    const tilt=.44,s=1.14;
    return {x:p.x-dir*s*(31*Math.cos(tilt)-5*Math.sin(tilt)),y:p.y-s*(31*Math.sin(tilt)+5*Math.cos(tilt)),dir,size:s,tilt,dive:1,brake:0};
  };
  const a=land(targets[0],start),b=land(targets[1],a);
  if(age<hits[0])return hop(start,a,age/hits[0],16);
  if(age<hits[1])return hop(a,b,(age-hits[0]-32)/(hits[1]-hits[0]-32),29);
  return hop(b,patrol(r,t-age+returnAt,narrow,end),(age-hits[1]-32)/(returnAt-hits[1]-32),42);
}

const light=['#ff9329','#fa6b99','#6765e9','#ee583c','#b587ed','#42caea','#538af1','#b46aff'];
function clipTray(c:C,r:Lane){
  cut(c,{x:r.x-6,y:r.y-6,w:r.w+12,h:r.h+12},9);c.clip();
}
export function rushLight(c:C,r:Lane,t:number,id:CatId,again=false){
  c.save();
  clipTray(c,r);
  const g=c.createLinearGradient(0,r.y,0,r.y+r.h);
  const glow=light[id];
  g.addColorStop(0,glow+'9a');g.addColorStop(.48,glow+'21');g.addColorStop(1,glow+'91');
  c.fillStyle=g;c.fillRect(r.x-6,r.y-6,r.w+12,r.h+12);
  if(again){
    cut(c,{x:r.x-4,y:r.y-4,w:r.w+8,h:r.h+8},8);
    c.strokeStyle='#ffdd86';c.lineWidth=2;c.stroke();
    for(const sign of [-1,1]){
      const x=r.x+r.w/2+sign*r.w*.5,y=r.y+r.h/2+sign*((t*.34)%r.h-r.h/2);
      halo(c,x,y,28,'#ffb442');glint(c,x,y,12);
    }
  }
  for(let i=0;i<16;i++){
    const y=r.y+r.h-(t*.18+i*41)%r.h,x=r.x+(i*89%r.w);
    glint(c,x,y,2+i%4);
  }
  c.restore();
}

function petals(c:C,x:number,y:number,angle:number,radius:number,count:number){
  c.save();c.translate(x,y);c.rotate(angle);
  for(let i=0;i<count;i++){
    c.rotate(tau/count);
    const d=radius*(1+i%3*.13);
    c.beginPath();c.moveTo(0,d-9);
    c.bezierCurveTo(-13,d+1,-2,d+13,0,d+7);
    c.bezierCurveTo(5,d+11,10,d-2,0,d-9);
    c.fillStyle=i%2?'#ff709b':'#ffd5d9';c.fill();
    c.lineWidth=1;c.strokeStyle='#fff3c7';c.stroke();
  }
  c.restore();
}

function line(c:C,a:Point,b:Point,ink:string,w:number){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function ring(c:C,p:Point,r:number,ink:string,w:number){
  c.beginPath();c.arc(p.x,p.y,r,0,tau);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function actor(c:C,art:Art,id:CatId,p:Pose,t:number){
  c.save();c.translate(p.x,p.y);c.scale(p.dir*p.size,p.size);c.rotate(p.tilt);
  kitten(c,art,id,t/260*tau,p.dive,p.brake);c.restore();
}

// Three cats cast from the rim. The other two physically cross the board.
function signature(c:C,art:Art,id:CatId,r:Lane,start:Pose,exit:Pose,t:number,a:number,targets:Point[]){
  const f=clamp(a/returnAt),lift=Math.sin(f*Math.PI),ink=light[id];
  const center={x:r.x+r.w/2,y:r.y+r.h/2};
  const stage=hop(start,exit,f,0);
  const move=(u:Point,v:Point,k:number)=>({x:u.x+(v.x-u.x)*k,y:u.y+(v.y-u.y)*k});
  const body={...stage,brake:lift,dir:stage.x<center.x?1:-1};
  if(id===3){
    const hub={...center,y:center.y-r.cell*.75};
    const split=clamp(Math.min(a/135,(returnAt-a)/160));
    Object.assign(body,move(stage,hub,split));
    body.size+=.18*lift;body.tilt=-.3*lift;
    for(let i=0;i<2;i++){
      const k=clamp(a/hits[i]),back=clamp((a-hits[i]-35)/(returnAt-hits[i]-35));
      const sign=i?1:-1,target=targets[i];
      const dir=target.x<center.x?-1:1;
      const dest={x:target.x-dir*24,y:target.y-10};
      const p=move(move(start,dest,k),exit,back);
      p.x+=sign*Math.sin(Math.PI*k)*r.w*.25;
      p.y+=Math.sin(back*Math.PI)*r.cell*.6;
      c.save();c.globalAlpha*=.8*clamp(lift*3);
      line(c,body,p,'#ffca77aa',2);
      halo(c,p.x,p.y,42,ink);
      actor(c,art,id,{...body,...p,dir,dive:1,size:.85,tilt:.25},t+100*i);
      c.restore();
    }
    actor(c,art,id,body,t);
  }else if(id===4){
    const roll=(ms:number)=>{
      const i=ms<hits[0]?0:ms<hits[1]?1:2;
      const u=i?hits[i-1]:0,v=hits[i]??returnAt,q=clamp((ms-u)/(v-u));
      const p=move(targets[i-1]??start,targets[i]??exit,q);
      p.y-=Math.sin(q*Math.PI)*(i===1?16:30);
      return p;
    };
    const p=roll(a),radius=Math.min(31,r.cell*.59);
    const squash=.28*clamp(1-Math.min(...hits.map(h=>Math.abs(a-h)))/56);
    for(let j=3;j>0;j--)ring(c,roll(Math.max(0,a-18*j)),radius*(1-j*.13),'#ffd18888',4);
    c.save();c.translate(p.x,p.y);c.scale(1+squash,1-squash);c.rotate(a/42);
    const zero={x:0,y:0};
    ring(c,zero,radius,'#ffe3ae',3);c.fillStyle=coat[id];c.fill();
    c.beginPath();c.arc(0,0,radius*.77,.1,4.8);c.lineWidth=7;c.strokeStyle=shade[id];c.stroke();
    catFace(c,art,id,{x:-radius*.84,y:-radius*.92,w:radius*1.76,h:radius*1.76});
    c.restore();
  }else{
    if(id===5){
      body.y-=lift*8;body.tilt=-lift*.36;
      body.size+=.22*Math.sin(a/55)*lift;
    }else if(id===6){
      body.tilt=-.83*lift;body.y+=lift*(start.y>center.y?-39:24);
      body.dive=lift;
      glint(c,body.x+body.dir*22,body.y-26,12*lift);
    }else{
      Object.assign(body,move(stage,center,clamp(lift*1.5)));
      body.y-=lift*24;body.tilt=-lift*.25;
      const rad=r.cell*(.5+lift*.72);
      ring(c,body,rad,'#ffe190',1.6);
      const orbit=(k:number)=>({x:body.x+rad*Math.cos(a/350+k*tau/5),y:body.y+rad*Math.sin(a/350+k*tau/5)});
      for(let k=0;k<5;k++){
        const p=orbit(k);
        line(c,p,orbit(k+2),'#ffe2a0be',1.5);
        glint(c,p.x,p.y,8);
      }
    }
    actor(c,art,id,body,t);
    for(const [i,target] of targets.entries()){
      const u=(a-hits[i])/215,q=clamp(1+u);
      if(u>1)continue;
      c.save();c.globalAlpha*=1-clamp(u);
      if(id===5){
        const from={x:body.x+body.dir*24,y:body.y-9};
        for(let j=2;j>=0;j--){
          const v=clamp(q-j*.15),p=move(from,target,v);
          p.y-=Math.sin(v*Math.PI)*(20+j*6);
          const rad=(j?8-j*2:r.cell*.55)*(.25+.75*v)*(1+.55*clamp(u));
          ring(c,p,rad,'#abfaff',2);
          c.fillStyle='#74e3ff48';c.fill();
          glint(c,p.x-rad*.42,p.y-rad*.52,rad*.28);
        }
      }else if(id===6){
        const from={x:target.x+(target.x<center.x?1:-1)*r.w*.33,y:r.y+10};
        const p=move(from,target,q*q);
        const tail=move(from,p,.38);
        line(c,tail,p,'#6499ff99',10);line(c,tail,p,'#fffbd2',3);
        halo(c,p.x,p.y,35,ink);star(c,p.x,p.y,15,true,true);
      }else{
        line(c,body,target,'#be97ffb8',6);
        line(c,body,target,'#fff8dc',1.5);
        const p=move(body,target,q);
        glint(c,p.x,p.y,16);ring(c,target,r.cell*.47,'#ffe499',2);
      }
      c.restore();
    }
  }
}

const impactTime=(ms:number,index:number)=>(ms-72*Math.floor(index/2))/185;
function finish(c:C,art:Art,id:CatId,r:Lane,f:Finale,busy:boolean){
  const u=f.u,k=1-(1-u)**3,d=r.cell*1.48,ink=light[id];
  const origin={x:0,y:0};
  const orbit=(a:number,length:number)=>({x:Math.cos(a)*length,y:Math.sin(a)*length});
  const streak=(a:Point,b:Point,w:number)=>{
    line(c,a,b,ink,w);line(c,a,b,'#fff6c1',w*.36);
  };
  c.save();
  c.translate(f.x,f.y);c.globalAlpha*=(busy?.35:.94)*Math.min(1,3*(1-u));
  // Scale only the central motif. The shadows still land on the actual cards.
  if(f.small&&id!==3){
    const size=f.again?.86:.74;
    c.scale(size,size);
  }
  c.lineCap='round';
  if(id===0){
    for(let j=0;j<3;j++){
      const v=clamp((u-j*.16)*3);
      if(!v)continue;
      c.rotate(j===1?-1.6:.81);
      for(const x of [-10,0,10])streak({x,y:-d*.8},{x:x+9,y:d*(1.65*v-.8)},8-5*v);
      paw(c,8,d*(1.65*v-.8),11);
    }
  }else if(id===1){
    petals(c,0,0,k*3,k*d,15);petals(c,0,0,-k*4,k*d*.55,9);
    ring(c,origin,k*d*.79,'#fff1b4',3);
  }else if(id===2){
    c.rotate(-.72+u*.24);
    for(const v of [k,clamp((u-.15)*4)]){
      c.rotate(tau/4);
      if(v)streak({x:-d*1.7,y:0},{x:d*(3.4*v-1.7),y:0},15-8*u);
    }
    ring(c,origin,d*k*.78,'#abfaff',4);
  }else if(id===3){
    // Send one shadow to each pair from inside the tray, even at an edge.
    if(!f.points.length)paw(c,0,0,18*k);
    for(let i=0;i<f.points.length;i+=2){
      const t=impactTime(u*600,i);
      if(t<=0||t>=2.3)continue;
      const p=f.points[i],dir=p.x<r.x+r.w/2?-1:1;
      const v=clamp(t),size=Math.min(.8,r.cell/76);
      const x=p.x-f.x-dir*(size*2+r.cell*(1-v));
      const y=Math.max(r.y+r.cell*.43,p.y+size*6-r.cell*.32*Math.sin(v*Math.PI))-f.y;
      c.save();c.globalAlpha*=Math.min(1,t*3,2.3-t);
      actor(c,art,id,{x,y,dir,size,dive:1,tilt:v*.38-.22,brake:0},u*600-i*36);
      c.restore();
    }
  }else if(id===4){
    const h=Math.max(0,1-u*3)**2;
    c.save();c.scale(1,.45);
    if(!h)for(const scale of [1,1.6])ring(c,origin,(u-.33)*d*2*scale,'#ffe0a2',6*(1-u));
    c.restore();
    c.translate(0,-d*h);c.rotate(tau*clamp(3*u));paw(c,0,0,23+10*Math.sin(u*Math.PI));
  }else if(id===5){
    for(let j=0;j<9;j++){
      const v=clamp(2*u-j*.09),p=orbit(tau*j/9,d*k*(j%2?.6:1));
      if(v<.58){ring(c,p,7+16*v,'#83faff',3);glint(c,p.x-4,p.y-4,5)}
      else burstRing(c,p.x,p.y,24,(v-.58)/.42);
    }
  }else if(id===6){
    const v=Math.max(0,1-2.7*u),p={x:d*v,y:-2*d*v};
    streak({x:d,y:-2*d},p,18*(1-u));
    star(c,p.x,p.y,22,true,true);
    if(!v)for(let i=0;i<9;i++){
      const q=orbit(i*tau/9,d*(u-.37)*2);star(c,q.x,q.y,8,true,true);
    }
  }else{
    const points=Array.from({length:5},(_,j)=>orbit(j*tau*2/5+k-2.5,d*(.5+.5*k)));
    points.forEach((p,j)=>{
      if(j<k*5)streak(p,points[(j+1)%5],5);
      star(c,p.x,p.y,10,true,true);
    });
  }
  c.restore();
}

function impacts(c:C,id:CatId,r:Lane,origin:Point&{again:boolean},points:Point[],ms:number,busy:boolean){
  c.save();c.lineCap='round';
  const surge=origin.again&&id>=6&&points.length>=4;
  points.forEach((p,i)=>{
    const t=impactTime(ms,i);
    if(t<0||t>2.05)return;
    const a=id===6?{x:p.x+32,y:p.y-110}:id===2?{x:p.x,y:origin.y}:
      id===3?{x:r.x+(i%2)*r.w,y:r.y+Math.floor(i/2)*r.h/3}:
      (id===4||id===5||id===7)&&i?points[i-1]:origin;
    const u=clamp(t),q={x:a.x+(p.x-a.x)*u,y:a.y+(p.y-a.y)*u};
    c.globalAlpha=(busy?.24:.84)*Math.min(1,2.05-t);
    if(id!==1){
      line(c,a,q,light[id],id===4?7:4);line(c,a,q,'#fff4ae',1.5);
    }
    const size=r.cell*(.22+.22*u);
    if(id===0)paw(c,q.x,q.y,size*.7);
    if(id===1)petals(c,p.x,p.y,t*3,size,6);
    if(id===2)line(c,{x:q.x-size,y:q.y},{x:q.x+size,y:q.y},'#b0ffff',4);
    if(id===3)glint(c,q.x,q.y,11);
    if(id===4||id===5)ring(c,q,size,id===5?'#9afaff':'#ffd487',3);
    if(surge){
      if(id===6){
        const tail={x:q.x+13,y:q.y-45};
        line(c,tail,q,'#a1efff',7);line(c,tail,q,'#fff7ce',3);
      }else if(i%2&&t>=1){
        const prev=points[i-1];
        line(c,prev,p,'#ffe5a6',3);
        glint(c,(p.x+prev.x)/2,(p.y+prev.y)/2,11);
      }
      if(t>=1&&!busy){
        const v=clamp(t-1);
        ring(c,p,r.cell*(.24+v*.65),id===6?'#9feaff':'#ffe9a8',3*(1-v)+.1);
      }
    }
    if(id>=6)star(c,q.x,q.y,surge?15:11,true,true);
    if(t>1)burstRing(c,p.x,p.y,r.cell*.65,clamp(t-1));
  });
  c.restore();
}
export function drawDash(c:C,art:import('./types.ts').Cast,id:CatId,r:Lane,t:number,narrow:boolean,end:number,age:number,targets:Point[],busy:boolean,finale?:Finale,show?:{craft:number;craftAge:number}){
  if(finale){
    // Exposed tiles cannot overlap. Reverse winding keeps their faces clear
    // while petals, trails and sparks can still fill the gaps and the rim.
    c.save();c.beginPath();
    c.rect(r.x-8,r.y-8,r.w+16,r.h+16);
    const w=r.cell*.87;
    for(const p of finale.faces)c.rect(p.x+w/2,p.y-w/2,-w,w);
    c.clip();
    if(finale.again&&!busy&&finale.points.length){
      const impact=finale.small?finale.points[0]:finale;
      const size=finale.small?1.15:1.85;
      burstRing(c,impact.x,impact.y,r.cell*size,finale.u);
      confetti(c,impact.x,impact.y,r.cell*(size-.1),finale.u,finale.small?10:20);
    }
    if(!busy&&!finale.small&&art.graduate?.(id)&&finale.points.length){
      const last=finale.points[finale.points.length-1];
      const t=clamp((finale.u-.24)*1.55);
      if(t>0&&t<1){
        burstRing(c,last.x,last.y,r.cell*1.18,t);
        c.save();c.globalAlpha*=Math.sin(t*Math.PI);
        paw(c,last.x,last.y,r.cell*(.19+t*.16),true);c.restore();
      }
    }
    if(id&&art.master?.(id)&&!busy&&!finale.small&&finale.points.length>2){
      // The second sweep follows only the actual catches, under the exposed-face clip.
      const pts=finale.points;
      for(let i=2;i<pts.length;i+=2){
        const v=clamp((finale.u-.17-(i-2)*.05)*2.25);
        if(v<=0||v>=1)continue;
        const a=pts[i-2],b=pts[i],k=1-(1-v)**2;
        const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*r.cell*.48;
        c.save();c.globalAlpha*=Math.sin(v*Math.PI);
        emblem(c,id,x,y,r.cell*.28);c.restore();
      }
    }
    if(!id&&(art.tier??0)>=5&&!finale.small){
      // A second claw sweeps back through the actual catches, never through
      // exposed faces. The existing hit clock and input priority stay intact.
      c.save();c.globalAlpha*=busy?.27:.95;
      finale.points.forEach((p,i)=>{
        const v=clamp((finale.u-i*.072)*2.15),a=finale.points[i-1]??finale;
        if(!v||v===1)return;
        const k=1-(1-v)**3,dx=p.x-a.x,dy=p.y-a.y;
        c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx));
        const length=Math.hypot(dx,dy)*k,bend=(i%2?1:-1)*r.cell*.65*Math.sin(k*Math.PI);
        c.globalAlpha*=1-v*v;c.lineCap='round';
        for(const y of [-5,0,5]){
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(length/2,bend+y,length,y);
          c.strokeStyle=y?'#ff8f43':'#fff1ae';c.lineWidth=y?3:5;c.stroke();
        }
        paw(c,length,0,13);c.restore();
      });
      c.restore();
    }
    if(id!==3)finish(c,art,id,r,finale,busy);
    impacts(c,id,r,finale,finale.points,finale.u*600,busy);
    if(id===3)finish(c,art,id,r,finale,busy);
    c.restore();
  }
  const flying=targets.length>0&&age>=0&&age<returnAt;
  const flower=id===1,shadow=id===2;
  const cx=r.x+r.w/2,cy=r.y+r.h/2;
  const pose=(d:number)=>{
    const a=age-d;
    if(flower&&targets.length&&a>=0&&a<returnAt){
      const mid={x:cx,y:cy,dir:1,size:1.22,dive:0,tilt:0,brake:1};
      const p=a<300?hop(patrol(r,t-age,narrow,end),mid,a/140,26):
        hop(mid,patrol(r,t-age+returnAt,narrow,end),(a-370)/220,44);
      const spin=clamp((a-110)/290)*tau;
      p.dir=Math.cos(spin)<0?-1:1;
      p.x+=28*Math.sin(spin);p.tilt=.35*Math.sin(spin);p.y-=32*Math.sin(spin/2);
      return p;
    }
    const p=dashPose(r,t-d,narrow,end,a,targets);
    // The tuck between the two landings resolves before the second contact.
    if(!id&&(art.tier??0)>=3&&targets.length&&a>hits[0]+32&&a<hits[1]){
      const v=(a-hits[0]-32)/(hits[1]-hits[0]-32),lift=Math.sin(v*Math.PI);
      p.tilt-=.78*lift;p.brake=lift;p.y-=11*lift;
    }
    return p;
  };
  const p=pose(0),launch=t<350,leaving=t>end;
  c.save();
  if(leaving)c.globalAlpha*=clamp(1-(t-end-280)/150);
  if(!flying&&!launch&&!leaving){
    // Throw the paw forward at the first impact (185 ms). Physical dives
    // already have their own contact pose and must keep their exact targets.
    if(finale?.points.length&&!busy){
      const reach=Math.sin(Math.PI*clamp(finale.u*600/370));
      p.dive=reach;
      p.tilt+=(narrow?-.18:.26)*reach;
      p.x+=p.dir*reach*6;
      const x=p.x+p.dir*p.size*(10+21*reach),y=p.y+p.size*(narrow?0:9);
      halo(c,x,y,reach*26,light[id]);
      glint(c,x,y,reach*(finale.again?15:11));
    }
    if(show)craftProp(c,art,show.craft,show.craftAge,p.x-p.dir*(narrow?35:48),narrow?r.y+r.h+12:r.y-24,narrow?.33:.46);
    for(let j=1;j<=4;j++){
      const q=pose(95*j);
      if(t-j*95<350)continue;
      c.save();c.globalAlpha*=1-j*.19;
      c.translate(q.x,q.y+10);c.rotate(q.dir*1.4);
      paw(c,0,0,5);c.restore();
    }
  }
  const rush=flying||launch||leaving;
  if(busy&&rush)c.globalAlpha*=.38;
  if(flying&&id>=3){
    signature(c,art,id,r,patrol(r,t-age,narrow,end),patrol(r,t-age+returnAt,narrow,end),t,age,targets);
  }else{
  if(flying&&flower){
    petals(c,p.x,p.y,age/78,39+age*.056,11);
    targets.forEach(({x,y},i)=>{
      const v=clamp((age-hits[i]+115)/115);
      if(v<1)petals(c,p.x+(x-p.x)*v,p.y+(y-p.y)*v,age/54,10,5);
    });
  }
  if(flying&&shadow){
    const flash=Math.min(...hits.map(h=>Math.abs(age-h)));
    for(let i=3;i>0;i--){
      const q=pose(i*24);
      c.save();c.globalAlpha*=.5/i;c.translate(q.x,q.y);c.scale(q.dir,1);c.rotate(q.tilt);
      kitten(c,art,id,t/42,1,0);c.restore();
    }
    c.globalAlpha*=1-.88*clamp((flash-30)/50);
  }
  for(let i=0;i<(flower&&flying?1:4);i++){
    const q=pose(Math.min(t,32+i*22));
    c.beginPath();c.moveTo(q.x,q.y+i*4-7);c.lineTo(p.x,p.y+i*3-5);
    c.strokeStyle=i%2?'#fff7b9b8':shadow?'#93dfff':flower?'#ff90b5':'#ff9a29b3';c.lineWidth=i%2?1.5:4;c.stroke();
  }
  if(rush)c.globalAlpha*=.84;
  halo(c,p.x,p.y,p.size*39,shadow?'#809aff':flower?'#ff689a':'#ffb833');
  actor(c,art,id,p,t);
  }
  c.restore();
  // 猫可以沿框外跑，起扑金圈和击中纸屑留在盘内，避开提示行。
  if(t>=560&&(!targets.length||age>=hits[1]+310))return;
  c.save();clipTray(c,r);
  if(t<560){
    const k=t/560;
    const x=r.x+38,y=narrow?r.y+r.h:r.y;
    burstRing(c,x,y,72,k);confetti(c,x,y,120,k,24);
  }
  targets.forEach(({x,y},i)=>{
    const u=(age-hits[i])/310;
    if(u<0){glint(c,x,y,9);return}
    if(u>=1)return;
    c.save();c.globalAlpha*=(busy?.44:1)*(1-u*u);
    c.translate(x,y);c.rotate(i?.7:-.7);
    if(id>=4){
      for(let j=0;j<8;j++){
        c.rotate(tau/8);
        const y=r.cell*((id===4?.63:.25)+.65*u);
        if(id===5)ring(c,{x:0,y},4,'#96faff',2);
        else if(id===4)line(c,{x:0,y},{x:0,y:y+12},'#ffe8a5',4);
        else glint(c,0,y,9*(1-u));
      }
    }else if(flower)petals(c,0,0,u*2,13+u*r.cell,7);
    else if(shadow){
      c.rotate(1.3*u);c.beginPath();c.arc(0,0,r.cell*(.42+u*.25),0,5);
      c.strokeStyle='#393064';c.lineWidth=9*(1-u);c.stroke();
      c.strokeStyle='#a5faff';c.lineWidth=4*(1-u);c.stroke();
      c.fillStyle='#f6ffff';c.fillRect(-2,-r.cell*.75,4,r.cell*1.5);
    }else for(const side of [-1,0,1]){
      const h=r.cell*(.51+.32*u);
      c.beginPath();c.moveTo(side*9-4,-h);c.quadraticCurveTo(side*9+5,0,side*9-3,h);
      c.strokeStyle='#a0371f';c.lineWidth=6*(1-u);c.stroke();
      c.strokeStyle='#fff5af';c.lineWidth=3*(1-u);c.stroke();
    }
    c.restore();
    if(id!==4)burstRing(c,x,y,r.cell*.56,u);
    confetti(c,x,y,r.cell*.86,u,11);
  });
  c.restore();
}
