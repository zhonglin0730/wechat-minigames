import {keepsakes,landmarkAt,landmarkAction,landmarkStep,moveNames,keepsakeLevel,fitsMove,type Landmark} from '../core/landmark.ts';
import type {LegalPair,RunState} from '../core/types.ts';
import {tileCount} from '../core/board.ts';
import {cut,disc,star,text} from './paint.ts';
import type {Control} from './types.ts';

type C=CanvasRenderingContext2D;
const pigments=['#286378','#b94a31','#ae425c','#306957','#ab6333','#404d8f','#325785'];
const cream='#fff0cd',gold='#f6b951',red='#ed7748',sea='#86d4bf',ink='#293443';

/** Cut-paper pin on the route, shelf and photo. */
export function keepsake(c:C,page:number,x:number,y:number,radius:number){
  c.save();c.translate(x,y);c.scale(radius/30,radius/30);
  const paper=(color:string,...xy:number[])=>{
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  };
  const oval=(x:number,y:number,a:number,b:number,angle:number,color:string)=>{
    c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  const paint=pigments[page%7];
  disc(c,0,2,30,'#783b23');disc(c,0,0,30,'#ebb161');disc(c,0,-1,28,cream);disc(c,0,-1,26,paint);
  for(let i=0;i<12;i++){
    const marked=i===Math.floor(page/pigments.length);
    disc(c,23*Math.cos(i*Math.PI/6),23*Math.sin(i*Math.PI/6)-1,marked?2.4:1,marked?gold:'#ffefcda6');
  }
  const name=keepsakes[page];
  if(page===0){
    c.rotate(-.22);paper(gold,-7,-1,-18,-10,-16,0,-18,9);
    paper(sea,-5,-6,-1,-14,6,-6);oval(4,-1,13,8,0,cream);disc(c,10,-3,2,ink);paper(red,1,-3,3,5,-5,1);
  }else if(name.includes('鸢')||name.includes('风筝')){
    c.rotate(.25);paper(cream,-14,-6,0,-18,14,-6,0,10);paper(gold,-14,-6,0,-18,0,-6);paper(red,0,-6,14,-6,0,10);
    paper(sea,0,10,5,14,-4,17,-1,13);
  }else if(name.includes('果')||page===22||page===38){
    oval(0,2,12,13,0,page===2?'#ed5d4d':gold);oval(-5,-10,9,4,.35,sea);oval(6,-12,8,4,-.5,cream);
    for(const x of [-4,3])for(const y of [0,7])disc(c,x,y,1.4,cream);
  }else if(name.includes('灯')||page===27){
    c.fillStyle=cream;c.fillRect(-6,-16,12,29);oval(0,-2,15,13,0,red);oval(0,-2,9,13,0,gold);
    oval(0,-2,4,12,0,cream);paper(gold,0,10,-3,17,3,17);
  }else if(name.includes('雾')||name.includes('帆')){
    paper(gold,-19,6,18,6,10,13,-11,13);paper(cream,0,-19,0,4,-15,4);paper(red,3,-12,15,4,3,4);
  }else if(name.includes('月')){
    disc(c,-2,-2,15,gold);disc(c,4,-8,14,paint);star(c,9,-2,6,true);
  }else if(name.includes('杯')||name.includes('盏')){
    disc(c,11,0,7,cream);disc(c,11,0,4,paint);paper(cream,-15,-4,11,-4,6,11,-9,11);
    oval(-2,-4,13,4,0,gold);oval(-2,12,15,2,0,sea);oval(0,-12,2,5,.28,cream);
  }else if(name.includes('星')||[17,23,29].includes(page)){
    star(c,0,-1,17,true);star(c,-12,-11,4,true);
  }else if(page===41){
    c.rotate(-.4);c.fillStyle=cream;c.fillRect(-16,-11,32,20);
    for(const x of [-16,16])disc(c,x,-1,4,paint);star(c,0,-1,8,true);
  }else if(page===13){
    paper(gold,-14,-1,-14,-17,0,-9,14,-17,14,-1);oval(0,0,15,12,0,gold);
    for(const x of [-6,6])disc(c,x,-2,2,ink);oval(0,5,6,4,0,cream);disc(c,0,2,2,red);
  }else if(page===7||page===8||page===21){
    if(page===7)for(let i=-2;i<=2;i++){
      c.save();c.rotate(i*.52);oval(0,-5,6,12,0,i%2?sea:cream);c.restore();
    }
    paper(page===7?red:page===8?gold:sea,0,-17,12,-2,10,11,0,16,-10,11,-12,-2);
    disc(c,0,3,10,page===7?cream:page===8?gold:sea);
    disc(c,-4,1,3,cream);
  }else if(page===12||page===15){
    c.fillStyle=cream;c.fillRect(-1,-19,2,34);oval(0,-7,11,9,0,page===12?sea:'#e2aee7');
    paper(gold,-12,-4,12,-4,14,-1,-14,-1);paper(red,-3,5,4,5,5,17,-2,17);
  }else if(page===30){
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);paper(i%2?cream:gold,0,0,-6,-17,7,-12);
    }
    disc(c,0,0,4,red);
  }else if([3,9,19,24,39].includes(page)){
    c.rotate(.45);oval(0,-3,10,16,.16,sea);paper(cream,-2,18,-1,-15,1,15);
    for(const d of [-1,1])paper(cream,0,6,d*8,-5,0,1);
  }else{
    const count=5+page%4;
    for(let i=0;i<count;i++){
      c.rotate(2*Math.PI/count);oval(0,-10,5,8,.15,page%2?cream:sea);
    }
    disc(c,0,0,7,gold);disc(c,-1,-1,4,red);
  }
  c.restore();
}

export function landmarkHint(t:Landmark,run:RunState,moves:LegalPair[]){
  const progress=run.landmark??0;
  if(progress===t.steps)return t.slot?landmarkAction(t,0)+'完成，接着清盘':'清盘带走'+t.name;
  if(tileCount(run.board)<(t.steps-progress)*2)return '先清盘，下次再试'+landmarkAction(t,progress);
  const rule=landmarkStep(t,progress),name=moveNames[rule];
  const valid=({a,b,path}:LegalPair)=>fitsMove(run.board,rule,a,b,path.turns);
  if(!moves.some(valid))return name+'暂时不行，先拆牌';
  if(run.selected!==null){
    if(!moves.some(p=>(p.a===run.selected||p.b===run.selected)&&valid(p)))return '这张暂时不能'+landmarkAction(t,progress)+'，试试别的猫';
    return landmarkAction(t,progress)+' · '+name;
  }
  if(t.slot)return landmarkAction(t,0)+' '+progress+'/3 · '+name;
  const left=[t.a,t.b,t.b,t.a].slice(progress).join('›');
  return (progress?progress+'/4 ':'连做 ')+left+' · '+name;
}

export function pinPage(c:C,page:number,owned:boolean,open:boolean,x:number,y:number,w:number,h:number,out:Control[]){
  const t=landmarkAt(keepsakeLevel(page))!,cx=x+w/2,small=h<312;
  const paper={x:x+3,y:y+3,w:w-6,h:h-7};
  c.save();cut(c,paper,11);c.fillStyle=cream;c.fill();
  c.clip();c.fillStyle='#f1d7ac';
  for(let i=1;i<h/17;i++)c.fillRect(x,y+i*17,w,1);
  const r=Math.max(16,Math.min(w*.27,88,(h-160)/2));
  const gap=Math.max(0,h-160-2*r);
  const center=y+r+12+gap*.22;
  keepsake(c,page,cx,center,r);
  const start=center+r+17+gap*.12;
  text(c,(owned?'已收好 · ':'纪念物 · ')+t.name,cx,start,small?16:19,ink,'center',800);
  const delta=(small?19:22)+Math.min(17,gap*.08);
  text(c,t.a+' · '+moveNames[t.first],cx,start+delta,14,ink,'center',650);
  text(c,t.b+' · '+moveNames[t.second],cx,start+2*delta,14,ink,'center',650);
  text(c,'连做 '+t.a+'、'+t.b+'、'+t.b+'、'+t.a+'，再清盘',cx,start+3*delta,12,'#923817','center',700);
  if(gap>144){
    const base=start+3*delta;
    const foot=y+h-54;
    const mid=(base+foot)*.5;
    for(let i=-2;i<=2;i++){
      const left=cx+i*34;
      disc(c,left,mid+Math.sin(i)*6,4,i===0?red:'#a77949');
      for(let k=-1;k<=1;k++)disc(c,left+k*3,mid+Math.sin(i)*6-6-Math.cos(k),1.4,'#a77949');
    }
  }
  const btn={x:x+20,y:y+h-54,w:w-40,h:44};
  cut(c,btn,6);c.fillStyle=open?'#204756':'#ccb892';c.fill();
  const label=(open?(owned?'重温':'挑战'):'待开放')+' · 第 '+keepsakeLevel(page)+' 关';
  text(c,label,cx,btn.y+22,15,open?cream:ink,'center',700);
  out.push({...btn,id:'level:trip-'+keepsakeLevel(page),label,disabled:!open});
  c.restore();
}
