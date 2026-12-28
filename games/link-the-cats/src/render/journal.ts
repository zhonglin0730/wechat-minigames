import type {Cast,Control,Rect} from './types.ts';
import type {CatId} from '../core/types.ts';
import type {Progress} from '../platform/store.ts';
import {reached,streakTitle} from '../core/growth.ts';
import {destination,lastStop,travelId,stampCount,stampAt,totalStamps,missingStamp,firstStop,stationSize,stationCount} from '../core/itinerary.ts';
import {advanceHint,finisherName,nextGoal} from '../core/friends.ts';
import {thresholds,training,quests,talents,heirlooms,specialties,trials,type Partner} from '../core/orange.ts';
import {catNames,sceneNames} from '../copy.ts';
import {courtyardCat,courtyardInk,courtyardPanel,courtyardTitle} from './courtyard.ts';
import {cut,disc,star,text} from './paint.ts';
import {glint,halo} from './room-life.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
const {cream,gold}=courtyardInk;
const amber='#ffbc5c',navy='#142236';
const palette=['#ed7636','#ed8983','#9d95dc','#df7149','#fbbe59','#59c6a5','#8bc6f2','#98a9ff'];
export const treasures=['暮光提灯','胡桃座钟','云朵脚凳','垂花木架','青瓷茶炉','星轨仪'];
export const journalTitles=['成长档案','珍藏家具','旅途勋章'];
export function history(p:Progress,records=Object.values(p.records)){
  let stars=0,visits=0,high=0,stamps=0,paws=0;
  for(const r of records){
    stars+=r.stars;visits+=r.clears;high=Math.max(high,r.score);
    if(r.paw)paws++;
    if(r.stamp)stamps++;
  }
  return {stars,visits,high,stamps,paws,missing:missingStamp(p.records,reached(p.growth))};
}
function line(c:C,x:number,y:number,a:number,b:number,w:number,ink:string){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function oval(c:C,x:number,y:number,w:number,h:number,color:string){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function medallion(c:C,x:number,y:number,r:number,ink:string){
  disc(c,x,y,r,'#9d5026');disc(c,x,y-r*.08,r*.93,'#ffe4a2');disc(c,x,y-r*.08,r*.79,ink);
}

// Keepsakes use a shared enamel rim. The motif and ribbon belong to the cat.
export function pendant(c:C,id:CatId,x:number,y:number,r:number,master:boolean){
  c.save();c.translate(x,y);c.scale(r/20,r/20);c.shadowBlur=0;c.shadowOffsetY=0;
  c.lineCap='round';const hue=palette[id];
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate(-.25);
    line(c,5,0,18,14,9,'#832d2d');line(c,6,-1,18,12,7,hue);
    if(master){line(c,7,1,28,-15,7,amber);line(c,10,2,31,-5,5,cream);}
    c.restore();
  }
  medallion(c,0,0,17,master?'#ac5021':navy);
  if(id===0){disc(c,0,-1,10,amber);disc(c,-3,-5,3,cream);line(c,-7,3,7,3,2,'#853e26');line(c,0,4,0,9,2,'#853e26');}
  if(id===1||id===5){
    for(let i=0;i<5;i++){oval(c,0,-7,4.5,6,hue);c.rotate(Math.PI*.4);}
    disc(c,0,0,3.5,cream);
  }
  if(id===2){disc(c,0,-1,10,cream);disc(c,4,-5,9,master?'#ac5021':navy);glint(c,6,-1,5);}
  if(id===3)for(let i=-1;i<=1;i++){c.save();c.rotate(i*.78);oval(c,0,-4,4,9,hue);c.restore();}
  if(id===4)paw(c,0,-1,10);
  if(id>=6){if(id===6)line(c,-7,7,7,-7,5,hue);star(c,5,-5,7,true,true);glint(c,-5,4,6);}
  c.restore();
}

export function furniture(c:C,id:number,x:number,y:number,size:number,age=Infinity){
  const u=Math.min(1,age/980),wave=Math.sin(u*Math.PI);
  const wood='#773d28',brass='#df8b39',mint='#62a98a';
  c.save();c.translate(x,y-4*wave);c.scale(size/80,size/80);c.lineCap='round';
  oval(c,0,26,35,6,'#180f1c70');halo(c,0,0,46+wave*16,'#ffb03a');
  for(const sign of [-1,1])line(c,16*sign,17,19*sign,26,6,wood);
  if(id===0){
    c.strokeStyle=amber;c.lineWidth=3;c.beginPath();c.arc(0,-21,12,Math.PI,2*Math.PI);c.stroke();
    oval(c,0,1,24,25,'#e47d28');oval(c,0,1,18,24,'#ffca66');oval(c,0,1,11,23,cream);
    for(let i=-2;i<=2;i++)line(c,-23,i*7,23,i*7,1.5,brass);
    paw(c,0,0,8);line(c,-17,-20,17,-20,6,wood);
    halo(c,0,0,18+wave*22,cream);
  }else if(id===1){
    c.fillStyle=wood;c.fillRect(-24,-5,48,29);medallion(c,0,-6,25,'#fff1c4');
    c.save();c.translate(0,-6);
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);disc(c,0,-18,1.3,brass);}c.restore();
    const a=2*Math.PI*u-.53;
    line(c,0,-6,-9,-13,3,wood);line(c,0,-6,14*Math.cos(a),-6+14*Math.sin(a),2,wood);disc(c,0,-6,3,brass);
  }else if(id===2){
    const squeeze=wave*Math.sin(u*Math.PI*3);
    c.save();c.translate(0,20);c.scale(1+.1*squeeze,1-.21*squeeze);c.translate(0,-20);
    oval(c,0,10,34,16,'#b74e37');oval(c,0,6,34,15,amber);
    for(let i=-2;i<=2;i++)disc(c,i*11,Math.abs(i)*4-9,14,cream);
    oval(c,0,4,31,10,'#ffe1a6');paw(c,0,6,8);c.restore();
  }else if(id===3){
    for(const sign of [-1,1])line(c,sign*21,19,sign*21,-20,5,wood);
    line(c,-28,-19,28,-19,5,amber);line(c,-26,2,26,2,4,wood);
    for(let i=-2;i<=2;i++){
      const px=i*11,py=-10+(i%2)*6;
      oval(c,px,py,8,13,mint);disc(c,px+3,py-10-wave*4,6+wave*2,i%2?'#eb8765':'#ffce6b');
      if(i%2)oval(c,px,8,4,10,'#88dc96');
    }
  }else if(id===4){
    oval(c,0,5,26,21,'#286f72');oval(c,0,0,26,17,'#7bc9b2');oval(c,0,-14,20,7,'#d6eee0');
    disc(c,0,-22,5,brass);line(c,-20,2,-32,-8,7,mint);
    c.beginPath();c.arc(23,-2,10,-Math.PI/2,Math.PI/2);c.strokeStyle='#a3e2c8';c.lineWidth=4;c.stroke();
    glint(c,0,3,10);
    if(u<1){
      c.save();c.globalAlpha*=wave;
      for(let i=0;i<3;i++)disc(c,-30+4*Math.sin(u*8+i),-12-16*u-4*i,2+u,cream);
      c.restore();
    }
  }else{
    line(c,0,0,0,22,5,brass);medallion(c,0,-4,24,'#284577');
    c.save();c.translate(0,-4);c.rotate(-.42+u*Math.PI*2);
    c.beginPath();c.ellipse(0,0,32,12,0,0,Math.PI*2);c.strokeStyle=amber;c.lineWidth=3;c.stroke();
    disc(c,27,-6,5,cream);star(c,-2,0,10,true,true);c.restore();
  }
  line(c,-24,22,24,22,6,wood);line(c,-24,20,24,20,2,amber);
  glint(c,20,-18,4+6*wave);c.restore();
}

// A keepsake is mounted above the four interactive props. The short brass
// hanger attaches to a stud so it never crosses the room's title or buttons.
export function shelfDisplay(c:C,id:number,x:number,y:number,size:number,age:number){
  c.save();c.translate(x,y);c.scale(size/80,size/80);c.lineCap='round';
  for(const side of [-1,1]){
    line(c,side*35,-30,0,-45,2.8,'#42221a');
    line(c,side*35,-31,0,-46,1,amber);
  }
  disc(c,0,-46,4,'#582c1c');disc(c,0,-47,2.6,amber);disc(c,-.8,-48,.9,cream);
  c.shadowColor='#150918c9';c.shadowBlur=7;c.shadowOffsetY=4;
  const frame=c.createLinearGradient(-38,-38,24,38);
  frame.addColorStop(0,'#f8cf88');frame.addColorStop(.18,'#98512a');frame.addColorStop(.66,'#6b331e');frame.addColorStop(1,'#cd8846');
  cut(c,{x:-39,y:-34,w:78,h:66},8);c.fillStyle=frame;c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  cut(c,{x:-35,y:-31,w:70,h:58},7);c.fillStyle='#2a1e26';c.fill();
  c.lineWidth=1;c.strokeStyle='#db9954';c.stroke();
  for(const side of [-1,1]){
    line(c,side*29,32,side*23,38,5,'#492522');disc(c,side*29,31,1.4,cream);
  }
  line(c,-41,28,41,28,7,'#58291c');line(c,-41,25,41,25,2.5,'#e79d51');
  furniture(c,id,0,2,66,age);
  c.restore();
}

export function voyageMedal(c:C,n:number,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/50,r/50);
  const foil=c.createLinearGradient(-40,-47,28,47);
  for(const [i,hue] of ['#fff5c4','#ffcd74','#b35627','#ffea94','#dc8335'].entries())
    foil.addColorStop(i/4,hue);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.beginPath();c.moveTo(7,30);c.lineTo(29,22);c.lineTo(47,62);c.lineTo(29,56);c.lineTo(18,69);c.closePath();
    c.fillStyle='#a43924';c.fill();c.lineWidth=2;c.strokeStyle=foil;c.stroke();
    line(c,24,39,31,53,3,'#f39247');
    for(let i=0;i<6;i++){
      c.save();c.rotate(i*.245-.22);c.translate(56,11);c.rotate(.52);
      oval(c,0,0,4.4,9,i%2?'#ffecaf':'#e6a04d');c.restore();
    }
    c.restore();
  }
  disc(c,0,3,50,'#784020');
  c.beginPath();c.arc(0,0,50,0,Math.PI*2);c.fillStyle=foil;c.fill();
  disc(c,0,0,43,'#452324');disc(c,0,0,40,n===lastStop?'#803621':'#1c3743');
  for(let j=0;j<20;j++){
    c.rotate(Math.PI/10);disc(c,0,46,1.3,'#fffbdb');
  }
  paw(c,0,-20,10,true);
  text(c,String(n),0,4,n===lastStop?26:31,cream,'center',800);
  for(let i=-1;i<=1;i++)star(c,i*13,24,4.7,true,true);
  glint(c,34,-33,10);c.restore();
}

function choice(c:C,out:Control[],id:string,label:string,r:Rect,active=false,disabled=false,size=14){
  courtyardPanel(c,r,disabled?'muted':active?'selected':'normal');
  text(c,label,r.x+r.w/2,r.y+r.h/2,size,active?gold:cream,'center',700);
  out.push({...r,id,label,pressed:active,disabled});
}
export function journal(c:C,art:Cast,p:Progress,b:Partner,stats:ReturnType<typeof history>,tab:number,room:number,w:number,top:number,end:number,age:number,out:Control[],from:string){
  const x=w/2,margin=Math.max(12,x-198),span=w-margin*2,H=end-top,short=H<560;
  const y=top+53,foot=end-49,act=foot-53;
  const id=b.id,done=reached(p.growth);
  const nav=(side:number,at:number)=>{
    const r={x:side<0?margin:w-margin-48,y:at,w:48,h:45};
    choice(c,out,side<0?'book-prev':'book-next',side<0?'‹':'›',r,false,tab===0&&p.owned.length===1,23);
  };
  courtyardTitle(c,journalTitles[tab],x,top+25,short?24:30);
  for(let i=0;i<3;i++)choice(c,out,'book-tab-'+i,['伙伴','藏品','成就'][i],
    {x:margin+i*(span+6)/3,y,w:(span-12)/3,h:44},tab===i);
  const band=act-(short?105:145),head=y+49;
  const spare=Math.max(0,(band-head-320));
  const labelY=head+14+spare*.42;
  const floor=band-6-spare*.32;
  const s=Math.min(235,span*.57,floor-head-25);
  const bounce=age<640?Math.sin(age*Math.PI/640):0;
  if(tab!==2){
    if(!tab){nav(-1,floor-s*.47-22);nav(1,floor-s*.47-22);}
    halo(c,x,floor-s*.44,s*.87,tab?amber:palette[id]);
    const radius=s*.57;
    c.save();c.lineWidth=1.4;c.strokeStyle='#ffcd7b98';c.beginPath();c.arc(x,floor-s*.44,radius,Math.PI*.92,Math.PI*2.08);c.stroke();c.restore();
    const center=floor-s*.47;
    for(const sign of [-1,1])glint(c,x+sign*radius*.84,center-radius*.63,4+3*bounce);
  }
  if(!tab){
    const t=b.tier;
    text(c,catNames[id]+'   Lv.'+t+'  '+b.name,x,labelY,short?15:18,cream,'center',750);
    const side=s*(t===10?.92:.95);
    if(t>=7){
      const cy=labelY;
      text(c,'合影 ›',w-margin-21,cy,12,gold,'center',650);
      out.push({id:'book-poster',label:t===10?'毕业合影':'星光合影',x:w-margin-47,y:cy-18,w:47,h:44});
    }
    courtyardCat(c,art,id,{x:x-side/2,y:floor-side-7*bounce,w:side,h:side},0);
    if(t===10)glint(c,x-side*.53,floor-side*.43,9);
    const dy=short?24:33;
    const trial=b.ready&&t<10,report=t===10||trial;
    const status=t===10?'毕业试炼已通过':trial?'毕业试炼  ·  推荐第 '+trials[id]+' 关':
      b.needsMemory?'再留下 '+(training.memories-b.memories)+' 段回忆就能试炼':
      b.left?'亲密 '+b.xp+' / '+thresholds[t]+'   ·   '+(t<7?'Lv.'+(t+1)+' ':'')+nextGoal(b):'亲密已满  ·  还需完成毕业目标';
    const totals=report?'同行 '+b.boards+' 关   ·   专长 '+b.skill+' 关   ·   完整必杀 '+b.full+' 关':
      '毕业  同行 '+Math.min(b.boards,training.boards)+'/'+training.boards+'   专长 '+Math.min(b.skill,training.skill)+'/'+training.skill+
      '   完整必杀 '+Math.min(b.full,training.full)+'/'+training.full;
    const skillText=trial?'同局完成专长和完整必杀，不用道具或续玩':
      advanceHint(b)??(t<5?'完整必杀  ·  '+finisherName(b):finisherName(b)+' · '+(b.evolved?specialties[id]:'Lv.8 可进阶'));
    const first=band+(short?12:18);
    text(c,status,x,first,short?13:15,gold,'center',700);
    text(c,talents[id]+'  ·  '+quests[id],x,first+dy,13,cream,'center',650);
    text(c,totals,x,first+dy*2,span<330?12:13,cream);
    text(c,skillText,x,first+dy*3,short?12:13,'#a7eadb','center',600);
    choice(c,out,'book-wear',t<6?'Lv.6 · '+heirlooms[id]:((p.hiddenCharms??0)&1<<id?'戴上':'摘下')+heirlooms[id],{x:margin,y:act,w:span*.49,h:45},false,t<6);
    choice(c,out,'book-trial',trial?'去毕业试炼':done===lastStop?'一起重温':'一起闯关',{x:x+3,y:act,w:span*.5-3,h:45},true);
  }else if(tab===1){
    const on=!!((p.display??0)&1<<room),goal=(room+1)*20,locked=done<goal;
    text(c,sceneNames[room]+'   '+(room+1)+' / 6',x,labelY,15,gold,'center',700);
    c.save();if(locked)c.globalAlpha=.55;
    furniture(c,room,x,floor-s*.44,s*.94,age);c.restore();
    text(c,treasures[room],x,band+17,21,cream,'center',750);
    text(c,locked?'通过第 '+goal+' 关收藏':on?'已经摆在'+sceneNames[room]:'已收藏 · 可以摆进猫屋',x,band+(short?45:55),14,gold);
    const d=Math.min(50,span/6);
    for(let i=0;i<6;i++){
      const cx=x+(i-2.5)*d,cy=act-24;
      disc(c,cx,cy,14,i===room?'#9c4529':navy);
      if(done>=(i+1)*20)paw(c,cx,cy,10);else text(c,String((i+1)*20),cx,cy,11,gold);
      out.push({id:'book-room-'+i,label:treasures[i],pressed:i===room,x:cx-d/2,y:cy-22,w:d,h:44});
    }
    choice(c,out,'book-place',on?'收起来':'摆进猫屋',{x:margin,y:act,w:span*.49,h:45},true,locked);
    choice(c,out,'book-visit',on?'去看看':'去猫屋',{x:x+3,y:act,w:span*.5-3,h:45},false,locked);
  }else{
    const base=top+106,gap=Math.min((act-base-70)/5,82);
    text(c,'足迹  '+done+' 关   ·   '+stats.stars+' 星   ·   '+stats.paws+' 枚金爪章',x,base+13,13,gold,'center',650);
    const chain=p.growth.streak;
    const rank=streakTitle(chain?.best??0);
    text(c,'当前 '+(chain?.current??0)+' 连胜    ·    最佳 '+(chain?.best??0)+' 连胜'+(rank?'   '+rank:''),x,base+35,13,cream,'center',650);
    const first=base+54+gap*.5;
    line(c,margin+27,first,margin+27,first+gap*4,2,'#cfa76a70');
    const milestones=[100,300,500,800,lastStop];
    const next=milestones.findIndex(n=>n>done);
    const prev=milestones[next-1];
    if(next!==0)line(c,margin+27,first,margin+27,first+gap*(next<0?4:next-1+(done-prev)/(milestones[next]-prev)),2,gold);
    for(const [i,n] of milestones.entries()){
      const mid=base+54+gap*(i+.5),on=done>=n;
      const color=on?cream:'#a69e92';
      if(on)halo(c,margin+27,mid,24,amber);
      medallion(c,margin+27,mid,Math.min(gap*.37,22),on?'#954623':navy);
      if(on)star(c,margin+27,mid,10,true,true);
      else text(c,'·',margin+27,mid,20,gold);
      text(c,['百关同行','三百次相伴','半程星河','八方足迹','千关有你'][i],margin+56,mid,16,color,'left',700);
      text(c,n+' 关  '+(on?'已收藏':'未到达'),w-margin-6,mid,12,on?gold:color,'right');
    }
    if(act-10-(first+gap*4)>100){
      const cy=(act-10+first+gap*4)/2,sz=Math.min(22,span/15);
      for(let i=0;i<6;i++){
        const cx=x+(i-2.5)*sz*2.25;
        if(done>=20*(i+1))furniture(c,i,cx,cy,sz*1.95);
        else {medallion(c,cx,cy,sz*.71,navy);text(c,String(20*(i+1)),cx,cy,11,gold);}
      }
    }
    const title=done===lastStop?'重看千关庆典':'共通关 '+stats.visits+' 次  ·  最高分 '+stats.high;
    if(done===lastStop)choice(c,out,'book-thousand',title,{x:margin,y:act,w:span,h:46},true);
    else text(c,title,x,act+22,14,cream);
    text(c,'远行印章 '+stats.stamps+' / '+totalStamps+(done===lastStop?'   ·   最高分 '+stats.high+'   ·   共 '+stats.visits+' 次':''),x,act-10,12,gold);
  }
  text(c,'‹ 返回',margin+35,foot+22,16,cream,'center',700);
  out.push({id:'book-back',label:'返回',x:margin,y:foot,w:76,h:44});
  function more(key:string,label:string,right:number,width:number){
    text(c,label,right-width/2,foot+22,14,gold,'center',650);
    out.push({id:key,label,x:right-width,y:foot,w:width,h:44});
  }
  if(tab===0){
    if(id||from!=='orange')more('book-habit',catNames[id]+'的习惯',w-margin-105,100);
    more('book-memory','回忆 '+b.memories+'/3 ›',w-margin,104);
  }else if(tab===2){
    if(stats.missing)more('book-missing','补章 · 第 '+stats.missing+' 关 ›',w-margin,148);
    else if(from!=='trip')more('book-levels','翻开关卡 ›',w-margin,104);
  }
}

export function travelMap(c:C,p:Progress,page:number,w:number,top:number,end:number,out:Control[]){
  const x=w/2,margin=Math.max(12,x-222),span=w-margin*2,done=reached(p.growth);
  const start=firstStop(page),prev=page===0,next=page===stationCount-1;
  const y=top+96,foot=end-49,nav=foot-51,space=nav-y;
  const gap=space<240?5:8,h=Math.min(102,(space-5*gap)/4),tw=(span-4*gap)/5;
  courtyardTitle(c,destination(start),x,top+30,Math.min(32,w*.083));
  const seals=stampCount(p.records,page);
  text(c,'第 '+(page+1)+' / '+stationCount+' 站   ·   印章 '+seals+'/4',margin+4,top+71,13,gold,'left');
  text(c,'今日重温 ›',w-margin-4,top+71,14,cream,'right',650);
  out.push({id:'trip-review',label:'今日重温',x:w-margin-90,y:top+49,w:90,h:44});
  const stampNames=['','双窗','纸花','线球','露水','回甘','星座'];
  for(let i=0;i<stationSize;i++){
    const n=start+i,id=travelId(n),r=p.records[id],locked=n>done+1,live=n===done+1;
    const cy=y+(space-4*h-3*gap)*.5+Math.floor(i/5)*(h+gap),cx=margin+(i%5)*(tw+gap);
    const box={x:cx,y:cy,w:tw,h};
    courtyardPanel(c,box,locked?'muted':live?'selected':'normal');
    const mid=cx+tw/2;
    text(c,String(n),mid,cy+h/2-7,17,locked?'#bba898':live?gold:cream,'center',700);
    const mark=stampNames[stampAt(n)];
    if(r){
      for(let j=0;j<3;j++)star(c,mid+(j-1)*12,cy+h/2+11,5,j<r.stars);
      if(mark){
        const px=cx+tw-7;
        if(r.stamp)paw(c,px,cy+7,5,true);
        else {disc(c,px,cy+7,5,gold);disc(c,px,cy+7,3,navy);}
      }
    }else text(c,n%20===0?'庆典':n%5===0?'寻宝':mark|| (live?'出发':'·'),mid,cy+h/2+11,11,locked?'#c1ab90':gold);
    const label='第 '+n+' 关，'+(locked?'未开放':r?r.stars+' 星':'出发')+(mark?'，'+mark+(r?.stamp?'已盖章':r?'可补章':'挑战'):'');
    out.push({...box,id:'level:'+id,label,disabled:locked});
  }
  for(const [i,id] of ['earlier','prev','next','later'].entries()){
    choice(c,out,'trip-'+id,['‹ 百关','上一站','下一站','百关 ›'][i],{x:margin+(span+4)*i/4,y:nav,w:(span-12)/4,h:44},false,i<2?prev:next,13);
  }
  for(const [i,id] of ['trip-return','book','back'].entries()){
    const label=['前 140 关','旅途勋章','返回'][i];
    text(c,label,margin+span*(i+.5)/3,foot+22,14,i===1?gold:cream);
    out.push({x:margin+span*i/3,y:foot,w:span/3,h:44,id,label});
  }
}
