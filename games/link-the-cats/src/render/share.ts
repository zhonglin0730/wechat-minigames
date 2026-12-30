import {catNames,sceneNames} from '../copy.ts';
import {lastStop} from '../core/itinerary.ts';
import type {CatId,LevelDefinition,RunState} from '../core/types.ts';
import type {Cast} from './types.ts';
import {coverCompanion,coverText,coverWordmark,courtyardBackdrop,courtyardCat,courtyardPanel} from './courtyard.ts';
import {cut,disc,text} from './paint.ts';
import {glint,halo} from './room-life.ts';
import {paintWindChime} from './room-decor.ts';
import {bellSeal} from './reveal.ts';
import {babies} from './wishes.ts';
import {paw} from './match-feel.ts';

type Brush=CanvasRenderingContext2D;
export interface Moment {
  title:string;
  caption:string;
  highlight:string;
  cat?:CatId;
  bell?:boolean;
  kitten?:CatId;
  guest?:CatId;
  record?:number;
}

// In CatId order. The outcome and every number come from the finished board.
const voices=[
  ['今天的小鱼干得加倍！','开饭前再来一盘！','我回来了，小鱼干呢？'],
  ['一不小心就连上啦～','送你一朵小花。','我到家啦，带了一朵花给你。'],
  ['嗯，还行。','嗯，我看见了。','我到家了。窗边那块月光，归我。'],
  ['看清我的爪子了吗？','毛线球呢？轮到我啦！','到家啦！我把毛线球也叼回来了。'],
  ['呼噜，躺着也能连。','该揉揉肚皮啦。','到家了，沙发上给我挪个窝～'],
  ['啪！比戳泡泡还快！','再来一盘嘛！','我到家啦！谁来陪我戳泡泡？'],
  ['快赶上流星啦！','送你一颗小星星。','我跟着一颗流星，找到家啦。'],
  ['可以抱抱我了吗？','抱着我歇一会儿吧。','到家啦。今晚可以挨着你睡吗？'],
];
function speak(cat:CatId,fact:string,combo=false){
  return catNames[cat]+'「'+fact+voices[cat][combo?0:1]+'」';
}

export function welcomeMoment(cat:CatId|undefined,count:number):Moment|undefined {
  if(count===8)return {title:'八只猫终于到齐了，给你看看我家的全家福！',caption:'八猫全家福',highlight:''};
  if(cat===undefined)return;
  return {title:catNames[cat]+'「'+voices[cat][2]+'」',cat,caption:'第 '+count+' 只猫',highlight:catNames[cat]+'来啦'};
}

// A stable visitor per board. Retrying an export must not roll a different cat.
function visitor(runId:string,cat:CatId,owned:readonly CatId[]){
  const turn=Number(runId.slice(4));
  if(!turn||turn%5||owned.length<2)return;
  const friends=owned.filter(id=>id!==cat);
  return friends[(turn/5-1)%friends.length];
}

interface Outcome {gift?:boolean;graduation?:boolean;comboRecord?:boolean;owned?:readonly CatId[]}
export function winMoment(s:RunState,level:LevelDefinition,companion:CatId,
    {gift,graduation,comboRecord,owned=[]}:Outcome={}):Moment {
  const n=level.number,cat=s.companionAtStart??companion,peak=s.peakCombo??0;
  const record=comboRecord&&peak?peak:undefined;
  const stage='第'+n+'关',caption='第 '+n+' 关';
  const base={cat,caption,record};
  if(s.levelId.startsWith('rescue-'))return {...base,caption:sceneNames[level.chapter-1],kitten:babies[level.chapter-1],
    highlight:'小猫得救啦',title:speak(cat,'小猫得救啦！')};
  if(gift)return {...base,cat:1,highlight:'花花来啦',title:'花花「'+stage+'，我带着小花来陪你啦！」'};
  if(n===lastStop)return {...base,highlight:'千关达成',title:catNames[cat]+'「'+stage+'，谢谢你陪我走到家。」'};
  if(n===140&&!s.dailyReview)return {...base,highlight:'再访篇完成',title:speak(cat,stage+'，再访篇通关啦！')};
  if(level.stages[s.stageIndex].bellCat!==undefined)return {...base,bell:true,highlight:'找到风铃啦',title:speak(cat,stage+'的风铃找到了！')};
  if(graduation)return {...base,highlight:catNames[cat]+'毕业啦',title:speak(cat,stage+'，我毕业啦！')};
  const guest=visitor(s.runId,cat,owned);
  // Only a finisher that removed tiles sets fullHit. Rush totals include line combos.
  if(record||peak>=12||peak>=6&&!s.fullHit){
    const fact=stage+'，连了'+peak+'对'+(record?'，新纪录！':cat===2?'。':'！');
    return {...base,guest,highlight:peak+' 连击',title:speak(cat,fact,true)};
  }
  if(s.fullHit)return {...base,guest,highlight:catNames[cat]+'放大招',title:speak(cat,stage+'，我使出了必杀技！')};
  if(s.rush?.assists)return {...base,guest,highlight:'猫咪暴走',title:speak(cat,stage+'，我暴走啦！',true)};
  return {...base,guest,highlight:'过关啦',title:speak(cat,stage+'过啦！')};
}

export function shareIcon(c:Brush,x:number,y:number,save:boolean){
  c.save();c.translate(x,y);
  courtyardPanel(c,{x:-17,y:-17,w:34,h:34});
  c.strokeStyle='#ffe5af';c.lineWidth=2;c.lineCap=c.lineJoin='round';
  c.beginPath();c.moveTo(-8,1);c.lineTo(-8,8);c.lineTo(8,8);c.lineTo(8,1);
  if(save){
    c.moveTo(0,-9);c.lineTo(0,3);c.moveTo(-5,-2);c.lineTo(0,3);c.lineTo(5,-2);
  }else{
    c.moveTo(-4,3);c.quadraticCurveTo(-4,-5,7,-5);
    c.moveTo(3,-9);c.lineTo(7,-5);c.lineTo(3,-1);
  }
  c.stroke();c.restore();
}

function backdrop(c:Brush,art:Cast,night:boolean,family:boolean,cat?:CatId){
  const sky=art.starlight;
  if(night&&sky){
    // Reframe the painted moon above the ears; keep the roof ledge at paw height.
    const w=family?346:cat===2||cat===3?399:486;
    c.drawImage(sky,0,152,w,w*.55,0,0,400,220);
    c.save();c.beginPath();c.moveTo(0,216);
    c.bezierCurveTo(144,215,315,185,400,153);
    c.lineTo(400,320);c.lineTo(0,320);c.closePath();c.clip();
    c.drawImage(sky,0,500,508,231,0,139,400,182);
    c.restore();
  }else{
    if(art.courtyard)c.drawImage(art.courtyard,0,-140,400,600);
    else courtyardBackdrop(c,art,400,320,'home',1);
    if(night){
      c.fillStyle='#0a2148a1';c.fillRect(0,0,400,320);
      halo(c,274,42,48,'#fcdf9d');disc(c,274,42,16,'#fff1bf');
    }
  }
  const shade=c.createLinearGradient(0,0,family?0:256,family?200:32);
  shade.addColorStop(0,night?'#091633bb':'#0b1d34ea');shade.addColorStop(.52,night?'#11224796':'#122337b8');shade.addColorStop(1,'#16203700');
  c.fillStyle=shade;c.fillRect(0,0,400,320);
  if(night){
    glint(c,56,102,2);glint(c,166,21,2.5);glint(c,357,38,3);
  }
}

function recordSeal(c:Brush,x:number,y:number,peak:number,showCount:boolean){
  c.save();c.translate(x,y);c.rotate(-.1);
  const edge=c.createLinearGradient(-16,-28,15,30);
  edge.addColorStop(0,'#c87924');edge.addColorStop(.33,'#fff4ad');
  edge.addColorStop(.7,'#ebb053');edge.addColorStop(1,'#a1561d');
  c.shadowColor='#2212239c';c.shadowBlur=6;c.shadowOffsetY=3;
  disc(c,0,0,29,'#8a4821');c.shadowColor='transparent';
  c.fillStyle=edge;c.beginPath();c.arc(0,-1,29,0,Math.PI*2);c.fill();
  disc(c,0,-1,25.5,'#883d24');c.strokeStyle='#ffcd6b';c.lineWidth=.85;
  c.beginPath();c.arc(0,-1,23,0,Math.PI*2);c.stroke();
  paw(c,0,-7,14);
  const w=showCount?77:58;
  cut(c,{x:-w/2,y:6,w,h:19},5);c.fillStyle='#852f20';c.fill();c.strokeStyle=edge;c.lineWidth=1.4;c.stroke();
  text(c,(showCount?peak+'连':'')+'新纪录',0,15,showCount?11:12,'#fff2be','center',800);
  glint(c,21,-19,5);c.restore();
}

function peek(c:Brush,art:Cast,id:CatId){
  // Anchor the eyes to the corner, leaving the body outside the photograph.
  const [u,v]=[[.64,.60],[.55,.26],[.68,.62],[.62,.5],[.34,.34],[.53,.26],[.57,.35],[.63,.43]][id];
  c.save();c.translate(23,278);c.rotate(.2);
  c.shadowColor='#29163288';c.shadowBlur=6;c.shadowOffsetY=4;
  const d=id===0?144:170;
  // The tabby's raised tail loops back into the crop above its ears.
  if(id===3){c.beginPath();c.rect(-60,-38,180,150);c.clip();}
  courtyardCat(c,art,id,{x:-d*u,y:-d*v,w:d,h:d});
  c.restore();
}

// Use the same wardrobe callbacks as the home screen. On the front portrait
// the collar bell and a brooch would otherwise hang on exactly the same spot.
function dressedPortrait(art:Cast,front:boolean){
  const portrait:Cast=Object.create(art);
  if(front){
    if(art.collar)portrait.collar=(c,x,y,s,pose)=>art.collar!(c,x,y-s*.023,s,pose);
    if(art.scarf)portrait.scarf=(c,x,y,s,pose)=>art.scarf!(c,x,y-s*.023,s,pose);
  }
  portrait.charm=(c,id,x,y,r)=>{
    if(!id&&art.collar){
      x-=r*1.77;y-=r*1.11;
    }
    art.charm?.(c,id,x,y,r*(id?.81:front?.66:.8));
  };
  return portrait;
}

// No device screenshot. This surface exists only after an explicit tap.
export function paintMoment(c:Brush,art:Cast,m:Moment,hour:number){
  const night=hour<6||hour>=18;
  backdrop(c,art,night,m.cat===undefined,m.cat);
  const cast=dressedPortrait(art,m.cat===0);
  if(m.cat===undefined){
    coverWordmark(c,art,200,43,180);
    coverText(c,m.caption,200,93,22);
    for(const [i,id] of ([4,5,1,3,2,0,6,7] as const).entries()){
      const x=58+i%4*95,y=i<4?225:296,d=110;
      c.save();c.translate(x,y);if(i%4>1)c.scale(-1,1);
      c.shadowColor='#2b180eba';c.shadowBlur=10;c.shadowOffsetY=5;
      courtyardCat(c,cast,id,{x:-d/2,y:-d*(id?.92:1),w:d,h:d});
      c.restore();
    }
    glint(c,125,93,4);glint(c,275,93,4);
    return;
  }
  const rescued=m.kitten!==undefined;
  halo(c,275,169,152,night?'#a0bff1':'#ffbc54');
  c.save();c.translate(142,0);
  coverCompanion(c,cast,m.cat,256,36,235,316,3000,true,0);
  c.restore();
  if(m.bell){
    c.save();c.shadowColor='#44261890';c.shadowBlur=5;
    if(art.roomProps)paintWindChime(c,art.roomProps,{x:9,y:-68,w:53,h:193},-.05,.12,1);
    else{
      c.fillStyle='#ffdf93';c.fillRect(34,0,2,45);
      c.translate(17,42);c.scale(2.4,2.4);bellSeal(c,0,0);
    }
    c.restore();
  }
  const tail=m.cat===2||m.cat===3||m.cat===4||m.cat===6;
  coverWordmark(c,art,m.bell?131:tail?104:111,tail?51:62,m.bell?141:tail?174:192);
  const y=rescued?114:134;
  text(c,m.caption,97,y,16,'#ffe0a2','center',650);
  if(!m.bell)glint(c,40,y-1,3.5);
  glint(c,154,y-1,3.5);
  c.save();c.shadowColor='#190e07aa';c.shadowBlur=5;c.shadowOffsetY=2;
  coverText(c,m.highlight,97,y+37,m.highlight.length>4?25:30);
  c.restore();
  if(m.kitten!==undefined){
    c.save();c.shadowColor='#20142b9c';c.shadowBlur=8;c.shadowOffsetY=5;
    courtyardCat(c,art,m.kitten,{x:m.record?69:37,y:181,w:119,h:119});
    c.restore();
  }else if(m.guest!==undefined)peek(c,cast,m.guest);
  if(m.record)recordSeal(c,rescued?47:m.guest!==undefined?121:97,249,m.record,!!m.bell||rescued||!m.highlight.endsWith(' 连击'));
}
