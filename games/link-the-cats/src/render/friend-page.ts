import type {Cast,Control} from './types.ts';
import {games,pins,ways,styleHints,keepsakes,finisherName,nextGoal,advanceHint,greetings,followText,type Traits} from '../core/friends.ts';
import {thresholds,quests,type Partner} from '../core/orange.ts';
import {catNames} from '../copy.ts';
import {courtyardCat,courtyardInk,courtyardPanel,courtyardTitle} from './courtyard.ts';
import {glint,halo} from './room-life.ts';
import {contact} from './room-air.ts';
import {disc,text} from './paint.ts';
import {emblem,hues,playStamp} from './friend-art.ts';
import {actionCat} from './cat-acting.ts';

const {cream,gold}=courtyardInk;
export function friendPage(c:CanvasRenderingContext2D,art:Cast,b:Partner,note:Traits|undefined,
  w:number,top:number,end:number,out:Control[],fromBook:boolean,time:number,pet:number,still:boolean){
  const {id,tier}=b,h=end-top,short=h<565,x=w/2,margin=Math.max(14,x-194),span=w-margin*2;
  const foot=end-49,action=foot-(short?50:60),choose=action-(short?82:104);
  const bar=choose-(short?43:62),floor=bar-(short?25:34);
  const size=Math.min(span*.68,244,floor-top-(short?56:84));
  const y=floor-size*.46,color=hues[id],half=(span-8)/2;
  const shade=c.createLinearGradient(0,top,0,end);
  shade.addColorStop(0,'#0b1526e6');shade.addColorStop(.26,'#16193140');
  shade.addColorStop((floor-top)/h,'#17192a88');shade.addColorStop((bar-top)/h,'#121c2cf5');
  shade.addColorStop(1,'#111926');c.fillStyle=shade;c.fillRect(0,0,w,end+80);
  courtyardTitle(c,catNames[id],x,top+(short?25:39),short?28:37);
  text(c,'Lv.'+tier+'   ·   '+b.name,x,top+(short?51:73),14,gold,'center',700);
  halo(c,x,y,size*.8,color);contact(c,x,floor-2,size*.44,9);
  c.save();c.lineWidth=1.5;c.strokeStyle='#ffdaa177';c.beginPath();
  c.arc(x,y,size*.6,Math.PI*.75,Math.PI*2.25);c.stroke();c.restore();
  for(let i=0;i<5;i++){
    const a=i*1.21+3.45,px=x+size*.62*Math.cos(a),py=y+size*.45*Math.sin(a)+(still?0:Math.sin(i+time/540)*3);
    if(i===1||i===3&&note?.seal)continue;
    if(i===2||i===4)glint(c,px,py,5);
    else emblem(c,id,px,py,Math.min(10,size*.054));
  }
  const portrait={x:x-size/2,y:floor-size,w:size,h:size};
  if(!actionCat(c,art,id,portrait,pet/1680,still))courtyardCat(c,art,id,portrait);
  out.push({...portrait,id:'pal-pet',label:'摸摸'+catNames[id]});
  if(note?.seal){
    const cx=x+Math.min(span*.38,size*.66),cy=floor-(short?26:42);
    disc(c,cx,cy,20,'#ffdc8c');disc(c,cx,cy,18,'#852f28');playStamp(c,id,cx,cy,13);
    if(!short)text(c,keepsakes[id],cx,cy+32,12,gold);
  }
  const next=b.left?'再得 '+b.left+' 点  ·  '+nextGoal(b):tier===10?'已毕业  ·  同行 '+b.boards+' 关':b.ready?'去档案参加毕业试炼':'去档案查看毕业条件';
  text(c,'亲密 '+b.xp,margin+2,bar-12,13,cream,'left',700);
  text(c,next,w-margin-2,bar-12,13,gold,'right',650);
  const lo=thresholds[tier-1],hi=thresholds[tier]??lo;
  c.fillStyle='#4e4547';c.fillRect(margin,bar,span,4);
  const fill=hi>lo?span*(b.xp-lo)/(hi-lo):span;
  c.fillStyle=color;c.fillRect(margin,bar,fill,4);glint(c,margin+fill,bar+2,5);
  const detail=tier<5?'专长  ·  '+quests[id]:finisherName(b)+'  ·  '+followText[id];
  const hint=pet<1800?greetings[id]:advanceHint(b)??detail;
  text(c,hint,x,(bar+choose)/2,short?13:15,cream,'center',650);
  function option(key:string,label:string,i:number,row:number,height:number,locked:boolean,selected=false){
    const r={x:margin+i*(half+8),y:row,w:half,h:height};
    courtyardPanel(c,r,locked?'muted':selected?'selected':'normal');
    text(c,label,r.x+half/2,row+height/2,short?14:15,selected?gold:locked?'#b8b1a9':cream,'center',700);
    out.push({...r,id:key,label,pressed:selected,disabled:locked});
  }
  for(let i=0;i<2;i++)option('pal-way-'+(i+1),ways[id][i],i,choose,short?45:55,tier<4,note?.way===i+1);
  text(c,tier<4?'Lv.4 可以选择战斗习惯':note?.way?styleHints[id][note.way-1]+' · 再点取消':'选择暴走时优先抓哪种牌',x,action-(short?19:25),12,gold);
  option('pal-pin',tier<3?'Lv.3 · '+pins[id]:(note?.pinOff?'戴上':'摘下')+pins[id],0,action,46,tier<3,tier>=3&&!note?.pinOff);
  option('pal-room',(tier<7?'Lv.7 · ':'去')+games[id],1,action,46,tier<7,tier>=7);
  const back=fromBook?'‹ 返回成长档案':'‹ 返回';
  text(c,back,fromBook?x:margin+38,foot+22,15,cream);
  out.push({id:'pal-back',label:back,x:margin,y:foot,w:fromBook?span:90,h:44});
  if(!fromBook){
    text(c,'成长档案 ›',w-margin-46,foot+22,15,gold);
    out.push({id:'pal-book',label:'成长档案',x:w-margin-98,y:foot,w:98,h:44});
  }
}
