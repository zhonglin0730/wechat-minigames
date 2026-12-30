import {catNames} from '../copy.ts';
import {scenes,skyMotif,type Sky,stitchTitle} from '../core/scroll.ts';
import {chaptersAt,leaves,painted,storyProp,storyRoom,tales,verse,vistaProp,vistaRoom,volumeCount} from '../core/letters.ts';
import {travelId} from '../core/itinerary.ts';
import {reached} from '../core/growth.ts';
import type {Progress} from '../platform/store.ts';
import type {Partner} from '../core/orange.ts';
import type {RunState} from '../core/types.ts';
import type {Cast,Control,Rect} from './types.ts';
import {courtyardCat,courtyardTitle,courtyardInk,courtyardPanel} from './courtyard.ts';
import {paintLevelProp} from './room-decor.ts';
import {actionCat} from './cat-acting.ts';
import {halo,glint} from './room-life.ts';
import {petal,tracer} from './patio-art.ts';
import {contact} from './room-air.ts';
import {disc,text} from './paint.ts';

type C=CanvasRenderingContext2D;
const {gold,cream}=courtyardInk;
const colors=['#ffb1a1','#ffd579','#a1d8ff','#a1e3b3','#eeba70','#a4cfff','#ffc594','#fee1a7','#e6f494','#ffad66'];
// Four strokes of light on the lower bevel. No additional touch target on the board.
export function threadLights(c:C,s:RunState,r:Rect){
  const x=r.x+r.w*.5,y=r.y+r.h+8;
  for(let i=0;i<4;i++){
    const cx=x+(i-1.5)*14;
    disc(c,cx,y,4,'#3c271e');
    if((s.thread??0)>i){halo(c,cx,y,10);glint(c,cx,y,4);}
    else disc(c,cx,y,2,'#97714c');
  }
}

// Use the painted world as the paper. Each completed ten-level stretch adds a
// new point to the constellation. The optional four-stroke seal colours the sky.
function knot(i:number,t:number){
  const a=t*2*Math.PI;
  switch(i){
    case 0:return [Math.cos(a)*(.71+.29*Math.cos(5*a)),Math.sin(a)*(.71+.29*Math.cos(5*a))];
    case 1:return [Math.sin(a)*.7,Math.cos(a)*(1-.45*Math.abs(Math.sin(a)))];
    case 2:return [2*t-1,.8-1.6*Math.sin(t*Math.PI)];
    case 3:return [Math.sin(a)*.6,Math.sin(2*a)*.64+.34*Math.cos(a)];
    case 4:return [2*t-1,.7*Math.cos(a)];
    case 5:return [2*t-1,Math.cos(a*.5)*.88];
    case 6:return [2*t-1,.9-1.7*Math.abs(t*2-1)];
    case 7:return [Math.sin(a)*(.6+.4*Math.cos(4*a)),Math.cos(a)*(.6+.4*Math.cos(4*a))];
    case 8:return [2*t-1,.72*Math.sin(a*1.5)];
    default:return [Math.cos(a),Math.sin(a)*.65];
  }
}
export function constellation(c:C,i:number,x:number,y:number,w:number,h:number,count:number,lit:boolean,t:number){
  c.save();c.lineWidth=1.35;
  const color=colors[i];
  let px=x,py=y;
  for(let j=0;j<10;j++){
    const [u,v]=knot(i,j/(i===2||i===4||i===5||i===6||i===8?9:10)),cx=x+u*w*.48,cy=y+v*h*.48;
    const on=j<count;
    if(j){
      c.beginPath();c.moveTo(px,py);c.lineTo(cx,cy);c.strokeStyle=on?lit?'#ffeab8':color+'cf':'#e3cdb742';c.stroke();
    }
    const pulse=Number.isFinite(t)?.6*Math.sin(t/390-j*.75):0;
    if(on){
      halo(c,cx,cy,(lit?14:8)+pulse,color);glint(c,cx,cy,(lit?4:3)+pulse);
    }else disc(c,cx,cy,1.6,'#ffe6bc83');
    px=cx;py=cy;
  }
  c.restore();
}
export function paintedAir(c:C,i:number,w:number,top:number,bottom:number,age:number){
  const t=Number.isFinite(age)?age:1800,ink=colors[i];
  c.save();
  const shade=c.createLinearGradient(0,top,0,bottom);
  shade.addColorStop(0,ink+'18');shade.addColorStop(1,ink+'00');
  c.fillStyle=shade;c.fillRect(0,top,w,bottom-top);
  for(let j=0;j<14;j++){
    const f=(j*.413+t/(4200+i*415))%1;
    const side=j%2?1:-1;
    const x=w*(.5+side*(.3+.125*Math.sin(j*13+f*4)));
    const y=top+(bottom-top)*(i%2?1-f:f);
    c.globalAlpha=.8*Math.sin(f*Math.PI);
    if(i===0||i===3||i===6)petal(c,x,y,3+j%3,ink,j+5*f);
    else if(i===5&&j%3===0)tracer(c,x,y,w*.115,.7);
    else {halo(c,x,y,i===9?16:9,ink);glint(c,x,y,2+j%3);}
  }
  c.restore();
}
export type Folio={kind:number;index:number};
function pageMotif(f:Folio,sky?:Sky){
  return skyMotif(sky,Math.min(sky?.lights??0,3*f.index+2));
}
export function lastLeaf(kind:number,b:Partner,n:number,sky?:Sky){
  if(kind===2)return Math.floor((sky?.lights??0)/3);
  return Math.max(0,(kind===0?leaves(b.boards):volumeCount(n))-1);
}
export function background(f:Folio,b:Partner,sky?:Sky){
  return 1+(f.kind===0?storyRoom[b.id]:vistaRoom[f.kind===1?f.index:pageMotif(f,sky)]);
}
export function folioName(f:Folio,b:Partner,sky?:Sky){
  return f.kind===0?tales[b.id][0]:scenes[f.kind===1?f.index:pageMotif(f,sky)];
}
export function storyPage(c:C,art:Cast,p:Progress,b:Partner,f:Folio,w:number,top:number,end:number,t:number,out:Control[]){
  const n=reached(p.growth),x=w/2,m=Math.max(14,x-190),span=w-2*m,H=end-top;
  const {kind,index}=f,cat=kind===0,id=b.id,sky=kind===2,last=lastLeaf(kind,b,n,p.sky),finished=sky&&index<last;
  const i=sky?pageMotif(f,p.sky):cat?(index+id)%10:index;
  const marks=finished?3:sky?(p.sky?.lights??0)%3:painted(n,i);
  const lit=!cat&&(sky?marks>0:!!p.records[travelId((i+1)*100)]?.bloom);
  const title=folioName(f,b,p.sky);
  const floor=top+H*.667,size=Math.min(span*.61,(H*.59-96)*.88,245);
  const navY=top+Math.min(94,H*.13);
  const shade=c.createLinearGradient(0,top,0,end);
  for(const [a,s] of [[0,'#0b1424ef'],[.26,'#1e152479'],[.42,'#26182809'],[.64,'#30192a22'],[.74,'#1d1923dc'],[1,'#0f1c2bf9']] as const)shade.addColorStop(a,s);
  c.fillStyle=shade;c.fillRect(0,0,w,end+60);
  paintedAir(c,i,w,navY+32,floor,t);
  const tabs=n===1000?3:2;
  for(let k=0;k<tabs;k++){
    const r={x:m+span*k/tabs+2,y:top,w:span/tabs-4,h:44};
    const label=[catNames[id]+'小传','百关画卷','星河漫游'][k];
    if(kind===k)courtyardPanel(c,r,'selected');
    text(c,label,r.x+r.w/2,top+22,14,kind===k?gold:cream,'center',650);
    out.push({...r,id:'folio-tab-'+k,label,pressed:k===kind});
  }
  courtyardTitle(c,title,x,navY,Math.min(31,span*.09),span-95);
  for(const sign of [-1,1])if(index+sign>=0&&index+sign<=last){
    const xx=sign<0?m+22:w-m-22;
    text(c,sign<0?'‹':'›',xx,navY,28,gold);
    out.push({x:xx-22,y:navY-22,w:44,h:44,id:sign<0?'folio-prev':'folio-next',label:sign<0?'上一页':'下一页'});
  }
  const label=sky?'星图 '+(1+index)+'   ·   '+marks+'/3 颗星':
    cat&&!b.boards?catNames[id]+'   ·   还没一起闯关':cat?catNames[id]+'   ·   同行 '+chaptersAt[index]+' 关':(i*100+1)+' — '+((i+1)*100)+' 关   ·   '+marks+'/10 笔';
  text(c,label,x,navY+32,14,gold,'center',650);
  const band=navY+50,available=floor-size-band;
  if(!cat)constellation(c,i,x,band+Math.max(16,available*.48),span*.73,Math.max(42,available*.82),sky?marks*4:marks,lit,t);
  const prop=cat?storyProp[id]:vistaProp[i],d=size*.54;
  const hang=prop===3||prop===20,px=hang?w-m-46:x+size*.49;
  const py=hang?floor-size:floor-d*.38;
  if(hang){
    c.save();c.beginPath();c.moveTo(px,band);c.lineTo(px,py-d*.23);c.strokeStyle='#eac28a9c';c.lineWidth=1;c.stroke();glint(c,px,band,4);c.restore();
  }
  else contact(c,px,floor,d*.36,d*.072);
  paintLevelProp(c,art,Math.floor(prop/4),prop%4,px,py,d);
  const cx=x-size*.185;
  contact(c,cx,floor,size*.415,size*.055);
  const r={x:cx-size/2,y:floor-size+(id?size*.066:0),w:size,h:size};
  const opening=Number.isFinite(t)?Math.min(1,t/1450):1;
  if(opening>=1||!actionCat(c,art,id,r,opening,false))courtyardCat(c,art,id,r);
  const line=finished?verse[i]:sky?'每次连对两手，拼出两半星再清盘。':
    cat?b.boards?tales[id][index+1]:'一起过一关，翻开第一页。':
    marks<10?'再过 '+(i*100+(marks+1)*10-n)+' 关，给画卷添一笔。':verse[i];
  const sub=finished?'这幅星图已收好':sky?'半星保留到本局结束，三道不同关卡合成星图':
    cat&&!b.boards?'选它陪伴，再去闯关':cat?index<5?'下一页 · 同行 '+chaptersAt[index+1]+' 关':'六页小传已收好':
    lit?'已题金印 · '+title:marks<10?'每十关一笔，满百关可题金印':'重玩第 '+(i+1)*100+' 关，按顺序连四对题印';
  text(c,line,x,floor+H*.104,Math.min(16,(span-5)/line.length),cream,'center',650);
  text(c,sub,x,floor+H*.159,Math.min(13,(span-5)/sub.length),gold);
  text(c,'‹ 返回',m+32,end-27,16,cream,'center',700);
  out.push({id:'folio-back',label:'返回',x:m,y:end-51,w:72,h:46});
  if(last)text(c,(index+1)+' / '+(last+1),w-m,end-27,14,gold,'right');
}
export function skyCaption(s:RunState,n:number,sky?:Sky){
  const lights=sky?.lights??0;
  return stitchTitle(s)+' · '+(s.thread!==4?n%100===0?'连续四手来作画':'下次连两手，先画半星':n%100===0?'画卷已题金印':
    lights%3===0?'星图完成 · 第 '+lights/3+' 幅':'星河漫游 '+lights%3+'/3');
}
