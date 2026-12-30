import {costs,gifts,fulfilled,type Wishes} from '../core/wishes.ts';
import {chapter} from '../core/chapters.ts';
import type {Growth} from '../core/growth.ts';
import {catNames} from '../copy.ts';
import type {LevelDefinition,ActionResult,CatId,StageGoal,LineKind} from '../core/types.ts';
import type {Cast,Control} from './types.ts';
import {glint,halo} from './room-life.ts';
import {catFace,cut,disc,text} from './paint.ts';
import {courtyardCat,courtyardInk,courtyardPanel,courtyardTitle} from './courtyard.ts';
import {paintSleepBasketBack,paintSleepBasketFront,sleepBasketBounds} from './room-decor.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
const {cream,gold}=courtyardInk;
const light='#ffeab1',red='#bd402d';
export const babies:CatId[]=[1,3,5,4,2,6];

function plaid(c:C,x:number,y:number,w:number,h:number){
  c.save();c.translate(x,y);
  cut(c,{x:0,y:0,w,h},h*.2);c.fillStyle='#a72c27';c.fill();c.clip();
  c.fillStyle='#ef5b35';c.fillRect(0,0,w,h*.72);
  c.fillStyle='#ffd59c9c';c.fillRect(0,h*.35,w,h*.18);
  for(let i=.4;i<w/h;i+=.84){
    c.fillRect(i*h,0,h*.19,h);c.fillRect((i+.29)*h,0,h*.07,h);
  }
  c.restore();
}
export const scarf:Cast['scarf']=(c,x,y,s,pose)=>{
  const [a,b,angle,d]=pose==='front'?[50,88,.01,.96]:pose==='run'?[49,58,.25,1.36]:
    pose==='jump'?[56,61,.23,1]:pose==='sit'?[58,59,.05,1.25]:[63,67,.32,1.16];
  c.save();c.translate(x+a*s/100,y+b*s/100);c.scale(s*d/100,s*d/100);
  c.shadowBlur=0;c.shadowOffsetY=0;c.rotate(angle);
  c.save();c.translate(-8,0);c.rotate(pose==='run'?3:2.3);plaid(c,-3,-3,pose==='front'?13:19,6);c.restore();
  plaid(c,-12,-3.5,24,7);disc(c,-9,1,4,'#ad3323');disc(c,-9,0,3,'#ff8952');
  c.restore();
};

function basket(c:C,art:Cast,x:number,y:number,size:number,front=false){
  const b=sleepBasketBounds;
  c.save();c.translate(x,y);c.scale(size/b.w,size/b.w);c.translate(-b.x-b.w/2,-b.y-b.h);
  if(art.roomProps)(front?paintSleepBasketFront:paintSleepBasketBack)(c,art.roomProps);
  if(!front){
    c.fillStyle='#ffdbaa';c.beginPath();c.ellipse(b.x+b.w*.5,b.y+b.h*.49,b.w*.35,b.h*.19,0,0,Math.PI*2);c.fill();
  }else{
    for(let i=-3;i<=3;i++)disc(c,b.x+b.w*(.5+i*.09),b.y+b.h*(.61-i*i*.008),b.w*.061,'#fff1cd');
    disc(c,b.x+b.w*.5,b.y+b.h*.7,b.w*.068,red);paw(c,b.x+b.w*.5,b.y+b.h*.7,b.w*.045);
  }
  c.restore();
}
function fish(c:C,x:number,y:number,size:number,tilt:number){
  c.save();c.translate(x,y);c.scale(size/40,size/40);c.lineCap='round';
  c.strokeStyle='#eaa34d';c.lineWidth=3;c.beginPath();c.moveTo(16,19);c.lineTo(6,-16);c.stroke();
  c.translate(6,-16);c.rotate(tilt);c.strokeStyle=cream;c.lineWidth=1.2;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-16,0,-19,20);c.stroke();
  c.translate(-19,22);c.rotate(-.26);
  c.fillStyle='#61c6be';c.beginPath();c.moveTo(-3,0);c.lineTo(-13,6);c.lineTo(-13,-6);c.fill();
  c.beginPath();c.ellipse(0,0,9,6,0,0,Math.PI*2);c.fill();
  disc(c,4,-1,1.5,'#142939');c.fillStyle=light;c.fillRect(-3,-5,2,10);c.restore();
}
export function paperToy(c:C,i:number,x:number,y:number,size:number,t:number){
  c.save();c.translate(x,y);c.scale(size/44,size/44);
  c.lineWidth=1.5;c.lineCap='round';
  if(i===3){
    c.rotate(.3*Math.sin(4*Math.PI*t));
    for(const [j,color] of ['#ff8e62','#ffe19a','#67d5c8'].entries()){
      c.save();c.translate(0,11);c.rotate((j-1)*.45);
      c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-13,-17,1,-32);
      c.quadraticCurveTo(12,-15,0,0);c.fill();
      c.strokeStyle=cream;c.beginPath();c.moveTo(0,0);c.lineTo(0,-23);c.stroke();c.restore();
    }
    disc(c,0,12,6,light);disc(c,0,11,5,'#d54329');
  }else if(i===4){
    c.fillStyle='#fbb65d';c.fillRect(-1,-4,3,26);c.translate(0,-4);c.rotate(6*Math.PI*t*(2-t));
    for(const color of ['#f58b37','#ffd55a','#f16a59','#65cbc1']){
      c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.lineTo(4,-18);
      c.quadraticCurveTo(22,-6,0,0);c.fill();c.rotate(Math.PI*.5);
    }
    disc(c,0,0,4,light);
  }else{
    c.rotate(.13*Math.sin(t*Math.PI*6));
    c.fillStyle=cream;c.beginPath();c.moveTo(-12,8);c.lineTo(0,-12);c.lineTo(12,8);c.fill();
    glint(c,0,-13,6);
    c.fillStyle='#f6ad57';c.beginPath();c.moveTo(-22,0);c.lineTo(22,0);c.lineTo(13,12);c.lineTo(-13,12);c.fill();
    c.fillStyle='#db6149';c.beginPath();c.moveTo(-22,0);c.lineTo(4,5);c.lineTo(-13,12);c.fill();
    c.strokeStyle='#a5e2ee';c.beginPath();c.moveTo(-16,15);c.lineTo(20,15);c.stroke();
  }
  c.restore();
}

// The day outing previews one of the three toys. A fulfilled wish keeps it
// available on other days, also for cats who joined after the wish was made.
function playToy(c:C,art:Cast,cat:CatId,i:number,cx:number,base:number,size:number,age:number){
  const t=Math.min(1,age/1650),arc=4*((t*2)%1)*(1-(t*2)%1);
  const lift=i===3?.1*(1-arc)*Math.sin(t*Math.PI):0;
  const step=i===5?.24*(1-t):0;
  courtyardCat(c,art,cat,{x:cx-size*(.68-step),y:base-size*(1+lift),w:size,h:size},i===4?.8*Math.sin(t*Math.PI):0);
  const x=cx+size*(i===5?.28+.27*t:.45),y=base-size*(i===3?.29+arc*.52:i===4?.43:.2);
  paperToy(c,i,x,y,.41*size,t);
  if(t<1){
    for(let j=0;j<3;j++){
      const f=(t*2+j/3)%1;
      glint(c,x+(j-1)*size*.16,y-f*size*.23,size*.04*Math.sin(f*Math.PI));
    }
  }
}
function dayOut(c:C,art:Cast,cat:CatId,g:Growth,played:boolean,span:number,cx:number,top:number,end:number,age:number,controls:Control[],pages:number,logged:boolean,older:number){
  const page=chapter(pages-older,logged||played),ready=older>0||g.dailyLevels.length>0;
  const history=Math.min(69,pages-Number(logged||played));
  for(const back of [true,false])if(back?older<history:older>0){
    const x=cx+(back?-1:1)*(span/2-22);
    text(c,back?'‹':'›',x,top+83,24,gold,'center',650);
    controls.push({id:back?'day-older':'day-newer',label:back?'往前翻一页':'往后翻一页',x:x-22,y:top+60,w:44,h:44});
  }
  const h=end-top,base=top+(h-224)*.78+126;
  courtyardTitle(c,page.title,cx,top+82,Math.min(27,span*.092));
  text(c,'第 '+(page.i+1)+' / 7 天  ·  '+catNames[cat],cx,top+112,14,gold,'center',650);
  const size=Math.min(span*.71,(base-top-122)*.90);
  if(ready)playToy(c,art,cat,page.toy,cx,base,size,age);
  else courtyardCat(c,art,cat,{x:cx-size/2,y:base-size,w:size,h:size});
  const line=!older&&played&&age<2400?page.reply:page.line;
  text(c,line,cx,base+20,Math.min(16,span/line.length),cream,'center',650);
  const steps=older?'回看 · '+older+' 页前':played?'今天的故事已收好':ready?'招募券 · 今日不同关卡  '+g.dailyLevels.length+' / 2':'今天过一关，就能接着玩';
  text(c,steps,cx,base+48,13,gold,'center',600);
  if(!ready){
    const r={x:cx-span*.42,y:end-56,w:span*.84,h:48};
    courtyardPanel(c,r,'selected');text(c,'去连一盘',cx,r.y+24,17,cream,'center',700);
    controls.push({id:'day-start',label:'去连一盘',...r});
  }else{
    const r={x:cx-span*.42,y:end-56,w:span*.84,h:48},label=older||played?'再玩一次':page.button;
    controls.push({id:'day-toy',label:'碰一碰'+gifts[page.toy],x:cx-size*.7,y:base-size,w:size*1.46,h:size});
    courtyardPanel(c,r,'selected');text(c,label,cx,r.y+24,17,cream,'center',700);
    controls.push({id:'day-play',label,...r});
  }
}

export function wishTag(c:C,w:Wishes|undefined,x:number,y:number,gain?:number,small=false):Control{
  const next=w?.tracks.findIndex((row,k)=>row.length>0&&row.length<costs[k])??-1;
  const i=w?.target??(next>=0?next:undefined),done=gain!==undefined&&w&&fulfilled(w,gain);
  const caption=small?'心愿':done?'已得'+['围巾','睡篮','小鱼','毽子','风车','纸船'][gain!]:i===undefined?'心愿单':'心愿 '+w!.tracks[i].length+'/'+costs[i];
  const width=small?60:96;
  courtyardPanel(c,{x,y:y+7,w:width,h:30},done?'selected':'tool');
  if(!small)paw(c,x+15,y+21,7);
  text(c,caption,x+width/2+(small?0:8),y+22,13,cream,'center',700);
  return {id:'wishes',label:'猫咪心愿单，'+caption,x,y,w:width,h:44};
}

export function wishRoom(c:C,art:Cast,w:Wishes,rescues:LevelDefinition[],g:Growth,width:number,top:number,end:number,controls:Control[],action:number,age:number,page:number,cat:CatId,pages=0,pageDay?:string,older=0){
  const cx=width/2,margin=Math.max(13,cx-200),span=width-2*margin;
  const H=end-top,row=Math.min(84,Math.max(55,H*.112)),bottom=end-51;
  const buttons=bottom-78,first=buttons-37-row*3;
  const base=first-11,size=Math.max(30,Math.min(span*.44,base-top-71));
  c.fillStyle='#100c1f3f';c.fillRect(0,0,width,end+60);
  const col=(span+6)/3;
  for(const [j,label] of ['心愿单','新心愿','猫咪的一天'].entries()){
    const r={x:margin+j*col,y:top+1,w:col-6,h:44};
    if(page===j)courtyardPanel(c,{...r,y:top+4,h:37},'selected');
    text(c,label,r.x+r.w/2,top+23,15,page===j?light:cream,'center',700);
    controls.push({id:['wish-first','wish-more','wish-day'][j],label,...r,pressed:page===j});
  }
  text(c,'‹ 返回',margin+32,bottom+22,16,cream,'center',700);
  const go={x:width-margin-132,y:bottom,w:132,h:44},label='庭院心愿  ›';
  courtyardPanel(c,{...go,y:bottom+6,h:32},'tool');
  text(c,label,go.x+66,bottom+22,14,gold,'center',700);
  controls.push({...go,id:'patio',label});
  controls.push({id:'wish-back',label:'返回',x:margin-6,y:bottom,w:76,h:44});
  if(page===2){
    dayOut(c,art,cat,g,w.played===g.day,span,cx,top,bottom,age,controls,pages,pageDay===g.day,older);
    return;
  }
  const firstItem=page*3;
  const active=w.target;
  const shade=c.createLinearGradient(0,first-10,0,buttons+70);
  shade.addColorStop(0,'#160e1800');shade.addColorStop(.86,'#150d21c9');shade.addColorStop(1,'#150d2100');
  c.fillStyle=shade;c.fillRect(0,first-10,width,buttons-first+80);
  const who=page?catNames[cat]:'小橘';
  const msg=active!==undefined?'再过 '+(costs[active]-w.tracks[active].length)+' 关，带回'+gifts[active]:
    w.tracks.every((_,i)=>fulfilled(w,i))?'心愿都实现了，来陪'+who+'玩吧':'正攒'+gifts[w.tracks.findIndex((_,i)=>!fulfilled(w,i))]+'，也可以挑一件喜欢的';
  text(c,msg,cx,top+58,13,cream,'center',650);
  const sleep=action===1,play=action===2;
  const progress=Math.min(1,age/680),p=play?Math.min(1,age/1900):1;
  const leap=play?Math.sin(Math.PI*p*2)**2:0;
  const shift=play?-.1+leap*.3:sleep?.24*progress:0;
  const x=cx+size*shift,feet=base-size*(sleep?.21*progress+.24*Math.sin(progress*Math.PI):.21*leap);
  if(sleep)basket(c,art,cx+size*.24,base+5,size*.98);
  const s=size*(sleep?1-progress*.32:.92);
  if(action>=3){
    playToy(c,art,cat,action,cx,base,size,age);
    const d=Math.max(size,44);
    controls.push({id:'wish-toy',label:'再玩'+gifts[action],x:cx-d*.7,y:base-d,w:d*1.5,h:d});
  }
  else courtyardCat(c,art,page?cat:0,{x:x-s/2,y:feet-s,w:s,h:s},sleep?progress:0);
  if(sleep)basket(c,art,cx+size*.24,base+5,size*.98,true);
  if(play)fish(c,cx+size*.64,base-size*.54,size*.53,Math.sin(p*4*Math.PI)*.72);
  if(age<750)glint(c,x+s*.4,feet-s*.71,6*Math.sin(age/750*Math.PI));
  for(let i=0;i<3;i++)if((w.rescued??0)&1<<(i+firstItem)){
    const d=size*.34;
    courtyardCat(c,art,babies[i+firstItem],{x:cx-size*1.05+i*d*.65,y:base-d,w:d,h:d});
  }
  for(let j=0;j<3;j++){
    const i=firstItem+j,y=first+j*row,r={x:margin,y,w:span,h:row-5};
    const done=fulfilled(w,i),selected=active===i,cy=y+r.h/2;
    courtyardPanel(c,r,selected?'selected':'normal');
    const ix=margin+33,tx=margin+62;
    if(i===0){
      c.save();c.translate(ix,cy);c.rotate(.24);
      plaid(c,-17,-11,34,12);c.rotate(1.66);plaid(c,-4,2,24,11);c.restore();
    }else if(i===1){
      basket(c,art,ix,cy+19,46);basket(c,art,ix,cy+19,46,true);
    }else if(i===2)fish(c,ix,cy,40,0);
    else paperToy(c,i,ix,cy,42,0);
    text(c,gifts[i],tx,cy-9,16,cream,'left',700);
    const help=done?['戴在小橘身上','小橘蜷进绒窝','陪小橘扑小鱼','抛给'+who,'给'+who+'吹风','陪'+who+'捞星星'][i]:'不同关卡   '+w.tracks[i].length+' / '+costs[i];
    text(c,help,tx,cy+11,12,gold,'left',550);
    const act=done?[w.worn?'摘下':'戴上','窝进去','逗一逗','抛一抛','转起来','去放船'][i]:selected?'正在攒':active===undefined?'许愿':'换这个';
    const bx=width-margin-48;
    if(!selected){cut(c,{x:bx-35,y:cy-15,w:70,h:30},7);c.fillStyle=done?'#ffcb73':'#ffebbc';c.fill();}
    text(c,act,bx,cy,14,selected?cream:'#432a26','center',700);
    controls.push({...r,id:'wish-'+i,label:gifts[i]+'，'+help+'，'+act,pressed:selected,disabled:selected});
  }
  text(c,'营救小猫  ·  解开红结就过关',cx,buttons-20,15,cream,'center',700);
  for(let j=0;j<3;j++){
    const i=firstItem+j,l=rescues[i],done=!!((w.rescued??0)&1<<i),locked=g.cleared<l.number;
    const r={x:margin+j*col,y:buttons,w:col-6,h:64},mid=r.x+r.w/2;
    courtyardPanel(c,r,locked?'muted':done?'selected':'normal');
    text(c,['窗下纸箱','书桌下','沙发后','花丛唤醒','茶室毛线','屋顶双锁'][i],mid,buttons+20,14,cream,'center',700);
    text(c,locked?'过 '+l.number+' 关开启':done?'已救 · 再玩':'去营救 ›',mid,buttons+44,12,gold,'center',600);
    controls.push({...r,id:l.id,label:l.label+(locked?'，第'+l.number+'关后解锁':done?'，再玩':'，营救'),disabled:locked});
  }
}

// Only empty board slots show the kitten. The matching HUD portrait remains visible.
export function kitten(c:C,art:Cast,n:number,x:number,y:number,size:number,g:StageGoal,mask:number){
  const f=g.tiles.filter((_,i)=>mask&1<<i).length/g.tiles.length;
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  cut(c,{x:-42,y:-14,w:84,h:55},5);c.fillStyle='#6e391f';c.fill();
  catFace(c,art,babies[n-1],{x:-37,y:-34-30*f,w:74,h:74});
  cut(c,{x:-43,y:7,w:86,h:37},4);c.fillStyle='#c37a3c';c.fill();
  c.fillStyle='#ffd089';c.fillRect(-43,7,86,6);c.fillStyle=red;c.fillRect(-5,7,10,37);
  if(f>.3)for(const pos of [-25,25])disc(c,pos,8,8,cream);
  c.restore();
}
export function rescueWin(c:C,art:Cast,n:number,cat:CatId,width:number,top:number,end:number,age:number,left:number,controls:Control[]){
  const cx=width/2,size=Math.min(width*.58,(end-top-230)*.8),base=top+(end-top-42)*.57;
  const t=Math.min(1,age/800),lift=Math.sin(t*Math.PI);
  courtyardTitle(c,'小猫得救啦',cx,top+48,Math.min(width*.105,39));
  text(c,left?'还剩 '+left+' 张，解开红结就过关':'解开了所有红结',cx,top+94,16,gold,'center',700);
  courtyardCat(c,art,cat,{x:cx-size*.66,y:base-size+lift*8,w:size,h:size},.7*lift);
  const d=size*.54;
  courtyardCat(c,art,babies[n-1],{x:cx+size*(.48-t*.4),y:base-d-lift*size*.43,w:d,h:d});
  if(t>.75)glint(c,cx+size*.31,base-d*1.1,5);
  text(c,'小猫搬进心愿单啦',cx,base+30,16,cream,'center',650);
  for(const [i,id] of ['wishes','next','home'].entries()){
    const r={x:width*.14,y:end-159+i*54,w:width*.72,h:47},label=['去看看小猫','继续闯关','回到首页'][i];
    if(i!==2)courtyardPanel(c,r,i?'normal':'selected');
    text(c,label,cx,r.y+24,i?16:18,cream,'center',700);
    controls.push({...r,id,label});
  }
}

const names={beam:'长直连',arc:'外圈双拐',lift:'一次揭开四张以上'};
export function lineCaption(r:ActionResult){
  const b=r.burst;
  if(b)return (b.combo?'组合引爆':'火花引爆')+(b.hit?' · 多消一对':' · 加分')+(b.combo?' +400':' +200');
  return names[r.lit!]+' · 配对火花牌引爆';
}
export function lineMark(c:C,x:number,y:number,s:number,k:LineKind,t:number){
  c.save();
  const r=s*.19,u=x+s-r-2,v=y+s-r-3;
  cut(c,{x:x+2,y:y+2,w:s-4,h:s-5},s*.09);
  c.lineWidth=3;c.strokeStyle='#ed8a1b';c.stroke();
  c.strokeStyle=light;c.lineWidth=1;c.stroke();
  disc(c,u,v,r+1.5,light);disc(c,u,v,r,k==='beam'?red:k==='arc'?'#673979':'#137169');
  glint(c,u,v,r*.85);glint(c,u+r*.55,v-r*.55,r*.23);
  glint(c,x+6,y+6,3+1.6*Math.cos(t*.008));
  c.restore();
}
type Point={x:number;y:number};
export function burstTrail(c:C,b:NonNullable<ActionResult['burst']>,point:(i:number)=>Point,s:number,age:number,still:boolean){
  if(age>580)return;
  const p=point(b.from),u=age/580;
  c.save();c.globalAlpha=1-u*u;c.lineCap='round';
  const radius=still?s*.5:s*(.2+u*.88);
  halo(c,p.x,p.y,radius,'#ffa128');
  for(const i of b.hit?[b.hit.a,b.hit.b]:[b.from]){
    const q=point(i),shape=b.combo??b.kind,h=shape==='arc'?-s:shape==='lift'?s*.65:0;
    c.strokeStyle=b.combo?'#ffaf4e':'#ffdf7c';c.lineWidth=b.combo?4:2;
    if(b.hit&&!still){
      const m=Math.min(u*4,1),x=p.x+(q.x-p.x)*m,y=p.y+(q.y-p.y)*m;
      c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo((p.x+x)/2,(p.y+y)/2+h*m,x,y+2*h*m*(1-m));c.stroke();
    }
    if(!still&&b.hit&&u<.17)continue;
    c.beginPath();c.arc(q.x,q.y,radius*.66,0,Math.PI*2);c.stroke();
    if(b.combo){
      c.strokeStyle=cream;c.lineWidth=1.6;
      c.beginPath();c.arc(q.x,q.y,radius*.89,0,Math.PI*2);c.stroke();
    }
    glint(c,q.x,q.y,s*.25);
    if(!still)for(let j=0;j<6;j++)glint(c,q.x+Math.sin(j*1.047)*radius,q.y+Math.cos(j*1.047)*radius,(1-u)*4);
  }
  c.restore();
}
