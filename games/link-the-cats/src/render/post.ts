import {atOrigin,postalStep,requiredStep,type Route} from '../core/post.ts';
import {tileCount} from '../core/board.ts';
import type {LegalPair,RunState} from '../core/types.ts';
import {cut,disc,text} from './paint.ts';
import {glint} from './room-life.ts';
import type {Rect} from './types.ts';
import {stationIndex,stationSize} from '../core/itinerary.ts';

// Each reply finishes the tiny event on that station's outgoing card.
const stories=[
  ['渔船把月亮摇碎了。','我捞了一片，夹在信里。'],
  ['纸鸢的尾巴少了一截。','咦，原来系在我的尾巴上。'],
  ['最红的草莓躲在叶子底下。','留给你的那颗，晒得暖乎乎的。'],
  ['青苔上多了一串小脚印。','走到尽头，是我昨天藏的铃铛。'],
  ['桂花落进了茶杯。','打开信封闻闻，还有一点香。'],
  ['我守着山头等流星。','刚一眨眼，它就溜走了！'],
  ['今天第一次坐船。','我没晕船，倒是胡子被吹歪了。'],
  ['在海边捡了一只空贝壳。','贴在耳朵边，听见我叫你了吗？'],
  ['门口的蜜蜂在跳舞。','跟着它们，找到了整片花田。'],
  ['河边的薄荷挠了挠我的鼻子。','阿嚏！把倒影里的鱼都吓跑了。'],
  ['小镇的屋檐都落满了山茶。','我顶着一朵，走了三条街。'],
  ['沙丘上有两弯月牙。','一弯在天上，一弯是我的尾巴。'],
  ['长街上的风铃都不响。','跑过去的时候，风跟上了我。'],
  ['今天演小老虎，排练了好久。','一开口，还是喵。'],
  ['炉边有块琥珀色的地毯。','太阳一走，地毯也跟着走了。'],
  ['紫藤把小路遮得严严实实。','出去时，背上多了一场花雨。'],
  ['碗底画着一条小青鱼。','喝完水才发现，它还在。'],
  ['夜里的沙滩会发光。','我跑了一圈，画了个大鱼干。'],
  ['灯塔的光扫到我啦。','它转回来时，我也眨了一下眼。'],
  ['借了一本比我还厚的书。','读到第三页，睡到了下午。'],
  ['挑了个最大的南瓜。','滚到门口，才发现进不去。'],
  ['雨停了，树底下还在下雨。','我抖了抖毛，也下了一场。'],
  ['温泉里漂着一只小柚子。','它游得好慢，我在岸边陪它。'],
  ['天上飘起一条绿围巾。','雪地也被它染绿了。'],
  ['候鸟问我家在哪一边。','我指了指寄信的方向。'],
  ['用一根胡子换来一张彩纸。','折了条小鱼，寄给你。'],
  ['阁楼里总有咚咚声。','是松鼠在楼上滚橡果呢。'],
  ['草丛里藏了好多小灯。','我刚趴下，小灯就飞起来了。'],
  ['茶铺今天来了位特别的客人。','一朵云在窗边坐了一下午。'],
  ['码头的烟花开了两次。','一次在天上，一次在海里。'],
  ['风车转得比尾巴还快。','我追了半天，它还在原地。'],
  ['织坊里有一团雪白的毛线。','再看一眼，原来是只睡着的猫。'],
  ['炉火噼啪响，像在讲故事。','我听懂了结尾，该钻被窝啦。'],
  ['向日葵都朝着同一个方向。','我也跟着看，等到了日出。'],
  ['樱花飘到茶碟里。','我把最小的那片压在邮票下。'],
  ['月亮今晚离天台特别近。','差一点，就能用爪尖碰到。'],
  ['雾里传来一声长长的汽笛。','船靠岸了，带来你的信。'],
  ['巷子上空有条会飞的鱼。','原来是风筝，线在小孩手里。'],
  ['旅馆的枕头有点硌。','翻开一看，藏着两颗栗子。'],
  ['帐篷外面沙沙响。','早上拉开门，铺满了松针。'],
  ['山房的梅子闻起来好甜。','舔了一口，酸得胡子都翘了。'],
  ['列车开进了一条星河。','下一站，我就要到家了。'],
  ['远远看见窗边亮着一盏灯。','不用寄信啦，我就在你脚边。'],
];
export const letterText=(n:number)=>stories[stationIndex(n)][n%stationSize===14?1:0];
// Match the illustration to the letter (moonlight, desk, garden, fireside...).
const settings=[
  5,1,3,3,4,5,0,1,2,3,4,5,0,1,2,3,4,5,0,1,2,3,4,5,
  0,1,2,3,4,5,0,1,2,0,3,5,0,1,2,3,4,5,0,
];
export const letterScene=(n:number)=>settings[stationIndex(n)];

type C=CanvasRenderingContext2D;
export function letter(c:C,x:number,y:number,size:number,sent:boolean){
  c.save();c.translate(x,y);c.scale(size/18,size/18);
  c.fillStyle=sent?'#ffdfa0':'#b2a697';
  cut(c,{x:-9,y:-6,w:18,h:12},1.5);c.fill();
  c.strokeStyle='#784a30';c.lineWidth=1.4;c.beginPath();c.moveTo(-9,-5);c.lineTo(0,1);c.lineTo(9,-5);c.stroke();
  if(sent)disc(c,0,1,2.6,'#c94425');
  c.restore();
}

export function postHint(route:Route,s:RunState,moves:LegalPair[]){
  const {from,to,steps}=route,done=s.post??0;
  if(done===steps)return steps===3?'信送到啦，清盘收好明信片':'收到回信啦，清盘收好明信片';
  if(tileCount(s.board)<(steps-done)*2)return '先清盘，下次再来送信';
  const step=requiredStep(done);
  const picked=s.selected;
  const qualifies=({a,b}:LegalPair)=>postalStep(route,s.board,a,b)===step;
  if(!moves.some(qualifies))return '暂时没有合适的路线，先拆牌';
  if(picked!==null){
    const origin=atOrigin(route,s.board,picked);
    if(step!==2&&origin!==(step===1))return '送信要两张都在'+(step===1?from:to)+'半边';
    if(!moves.some(p=>(p.a===picked||p.b===picked)&&qualifies(p)))return '这张暂时送不了信，试试别的猫';
    return (step===2?'跨区 · ':'送信 · ')+'另一张选'+((step===2?!origin:origin)?from:to)+'半边的同款';
  }
  if(done===0)return '连续配对 · '+from+'半边、跨区、'+to+'半边'+(steps===5?'，再返回':'');
  if(done===1)return '下一对跨区连，'+from+to+'各一张';
  if(done===2)return '下一对都在'+to+'半边，送到对岸';
  return done===3?'带回信 · 再跨区连一对':'最后一对都在'+from+'半边';
}

export function postMeter(c:C,route:Route,done:number,x:number,y:number,age:number){
  if(done===route.steps){
    letter(c,x-33,y,17,true);
    text(c,route.steps===5?'收到回信':'信已送达',x+7,y+1,12,'#8df4d3','center',700);
    if(age<680)glint(c,x-26,y-3,8*Math.sin(Math.PI*age/680));
    return;
  }
  const dx=route.steps===3?18:14;
  letter(c,x-dx*(route.steps-1)/2-17,y,15,false);
  for(let i=0;i<route.steps;i++){
    const cx=x+(i-(route.steps-1)/2)*dx;
    const now=i===done;
    if(now)disc(c,cx,y,7,'#ffda8b');
    text(c,i%2?'跨':i===2?route.to:route.from,cx,y+1,11,now?'#482715':i<done?'#8df4d3':'#e2caa2','center',700);
    if(i===done-1&&age<560)glint(c,cx+4,y-4,6*Math.sin(Math.PI*age/560));
  }
}

// Keep the dividing line off the faces. Two small arrowheads sit on the rim.
export function divider(c:C,r:Rect,route:Route){
  c.save();c.translate(r.x+r.w/2,r.y+r.h/2);
  if(route.vertical)c.rotate(Math.PI/2);
  const h=(route.vertical?r.w:r.h)/2;
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(0,h);
    c.beginPath();c.moveTo(-7,11);c.lineTo(0,1);c.lineTo(7,11);
    c.fillStyle='#ffdb83';c.strokeStyle='#603615';c.lineWidth=2;c.stroke();c.fill();c.restore();
  }
  c.restore();
}
