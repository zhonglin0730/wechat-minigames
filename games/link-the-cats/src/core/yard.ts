import type {CatId} from './types.ts';
import {routesFor,type Memories} from './memories.ts';
import {availableCats,reached,type Growth} from './growth.ts';

// Each slot has one free arrangement, a second obtained by playing, and a permanent
// hand-finished version. Empty (-1) is always allowed. A visit is never a reward timer.
export const corners=[
  ['小花圃','播下花种','把种子藏进花盆了','花开了','花开了，鼻尖蹭了一点花粉',[1,12,15]],
  ['中庭','留下毛线','毛线绕过了爪尖','找到线头了','毛线绕了三圈，线头藏在尾巴下',[10,6,8]],
  ['窗边','教它摇铃','猫爪碰到了铃舌','听见铃声了','还没招手，它就学会自己摇铃了',[3,20,14]],
  ['小憩角','铺好小窝','它踩了踩新垫子','小窝暖了','睡得正香，爪子还搭在窝沿上',[2,11,21]],
  ['屋檐','点一盏灯','檐下亮起一点光','谁在守灯','夜里守着小灯，等来了一颗星星',[23,19,7]],
  ['月洞门','放只纸船','小船顺着水漂走了','纸船回来了','船上捎来一片沾着露水的花瓣',[24,17,18]]
] as const;
export const keeps=['花圃添新绿','彩线绕桐木','窗边一颗星','一起睡个好觉','晚归的小灯','门前摆茶席'];
export const thresholds=[1,4,12,24,48,72];
export const relationNames=['初识','熟悉','好朋友','形影不离'];
export const bondSteps=[0,2,6,14];
export const seasons=['春樱','夏萤','秋桂','冬雪'];
export const seasonsOf=(day:string)=>Math.floor(((Number(day.slice(5,7))+9)%12)/3);
export const seasonsAt=[14,12,44,22];
export function weather(day:string,season=seasonsOf(day)){
  const n=Date.parse(day)/86400000;
  const mood=(n+Math.floor(n/7))%3;
  return {season,mood,label:seasons[season]+' · '+['晴',season===3?'飘雪':'细雨','微风'][mood]};
}
export type Errand={when:string;slot:number;cat:CatId;mate?:CatId;style?:number};
export type Print=Errand&{kind:number;sky:number};
export const printKinds=22;
type Visit={days:number;last:string};
type TouchLog={day:string;mask:number;recent:number[]};
export interface Yard {
  touches?:Partial<Record<CatId,TouchLog>>;
  task?:Errand;
  seed?:Errand;
  printedDay?:string;
  prints?:Print[];
  lastPrint?:number;
  pageDay?:string;
  collection?:number;
  theme?:number;
  bed?:CatId;
  toy?:number;
  last?:Errand;
  styles?:number[];
  made?:number;
  season?:number;
  pair?:[CatId,CatId];
  visits?:Record<string,Visit>;
  chapters?:number;
}
export const surprise=(y:Yard|undefined,day:string)=>!y?.task&&y?.seed&&y.seed.when<day?y.seed:undefined;
export const ready=(yard:Yard|undefined,day:string)=>!!yard?.task&&yard.task.when<day;
export const pairKey=(a:CatId,b:CatId)=>a<b?''+a+b:''+b+a;
export function leave(y:Yard,when:string,slot:number,cat:CatId,mate?:CatId):Yard|undefined{
  if(y.task||y.last&&when<=y.last.when||!corners[slot])return;
  return {...y,seed:undefined,task:{when,slot,cat,...(slot===3&&mate!==undefined&&cat!==mate?{mate}:{})}};
}
export function discover(y:Yard,day:string){
  const {task,...rest}=y;
  if(!task||task.when>=day)return;
  const next={...rest,last:task};
  return task.mate===undefined?next:{...meet(next,task.cat,task.mate,day),last:task};
}
export function meet(y:Yard,a:CatId,b:CatId,day:string){
  const key=pairKey(a,b),v=y.visits?.[key];
  if(a===b||v&&v.last>=day)return y;
  return {...y,visits:{...y.visits,[key]:{last:day,days:(v?.days??0)+1}}};
}
export function bond(a:CatId,b:CatId,p:{yard?:Yard;memories?:Memories;records:Record<string,{practice?:number;orange?:number}>}){
  const saved=(id:CatId)=>routesFor(p.memories,id).filter((_,i)=>(p.memories?.[id]?.savedMask??0)&1<<i);
  const left=saved(a),right=saved(b);
  const common=left.filter(r=>right.some(s=>r.action===s.action)).length;
  const both=(1<<(3*a))|(1<<(3*b));
  let boards=0;
  for(const r of Object.values(p.records))if((((r.practice??0)|Number(!!r.orange))&both)===both)boards++;
  const days=p.yard?.visits?.[pairKey(a,b)]?.days??0;
  const score=days+boards+common*2,tier=bondSteps.filter(t=>score>=t).length-1;
  return {tier,score,common,days,boards};
}
export function cloth(y:Yard|undefined,i:number){return y?.styles?.[i]??-1;}
// Slots 0–5 are shared activities. 6 means being stroked. Only the first
// deliberate interaction at each spot per day counts, never idle animation.
export function rememberTouch(y:Yard,cat:CatId,slot:number,day:string):Yard{
  const prev=y.touches?.[cat],mask=prev?.day===day?prev.mask:0;
  if(!uint(slot,6)||prev&&day<prev.day||mask&1<<slot)return y;
  const recent=[slot,...prev?.recent.slice(0,13)??[]];
  return {...y,touches:{...y.touches,[cat]:{day,mask:mask|1<<slot,recent}}};
}
export function familiar(y:Yard|undefined,cat:CatId){
  const list=y?.touches?.[cat]?.recent;
  let best=-1,max=1;
  if(list)for(let i=0;i<list.length;i++){
    let count=1;
    for(let j=i+1;j<list.length;j++)if(list[j]===list[i])count++;
    if(count>max){max=count;best=list[i];}
  }
  return best;
}
const habits=['又蹭了蹭你们种的花','叼着线头等你来拉','还记得你教的铃声','给你留了半个窝','像往常那样等你点灯','认得你折的小船','自己把脑袋送到你手心'];
export function touchLine(y:Yard|undefined,cat:CatId,slot:number){
  const learned=familiar(y,cat);
  return learned>=0&&(slot===6||slot===learned)?habits[learned]:'';
}
const favorites=[1,0,4,5,3,2,4,3];
export const favoriteSlot=(cat:CatId)=>favorites[cat];
const neighbors=[2,3,0,1,5,4];
export const partnerSlot=(slot:number)=>neighbors[slot];
const paired=(y:Yard|undefined,slot:number)=>cloth(y,slot)>=0&&cloth(y,partnerSlot(slot))>=0;
// Return the starting spot, not just a set id. Different cats approach
// the same two objects from different ends.
export function playSlot(y:Yard|undefined,cat:CatId){
  if(!y?.styles)return -1;
  const learned=familiar(y,cat);
  if(learned>=0&&learned<6&&paired(y,learned))return learned;
  const favorite=favoriteSlot(cat);
  if(paired(y,favorite))return favorite;
  for(const slot of [0,1,4])if(paired(y,slot))return slot;
  return -1;
}
export function arrange(g:Growth,owned:CatId[],y:Yard,slot:number,style:number){
  const cost=style===2&&!((y.made??0)&1<<slot)?4:0;
  // Leave enough for all missing currently eligible recruits, plus the next one.
  const missing=availableCats(g).filter(id=>!owned.includes(id)).length;
  const reserve=3*(missing+Number(reached(g)<140&&owned.length<8));
  const blocked=style>0&&reached(g)<thresholds[slot]?'过第 '+thresholds[slot]+' 关可摆':
    cost&&reached(g)<40?'第 40 关开放精制':
    cost&&g.tickets<cost+reserve?(reserve?'预留 '+reserve+' 张寻访券 · ':'')+'还差 '+(cost+reserve-g.tickets)+' 张':'';
  const styles=y.styles?.slice()??Array(6).fill(-1);
  styles[slot]=style;
  return {cost,reserve,blocked,next:{...y,styles,made:(y.made??0)|(cost?1<<slot:0)},growth:{...g,tickets:g.tickets-cost}};
}

function date(s:unknown):s is string{
  return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
}
const uint=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max;
export function validYard(y:Yard,owned:CatId[],n:number){
  if(!y||Array.isArray(y)||typeof y!=='object')return false;
  if(y.touches!==undefined){
    if(!y.touches||Array.isArray(y.touches)||typeof y.touches!=='object')return false;
    for(const [id,row] of Object.entries(y.touches)){
      if(!/^[0-7]$/.test(id)||!owned.includes(+id as CatId)||!row||!date(row.day)||!uint(row.mask,127)||!row.mask||
        !Array.isArray(row.recent)||row.recent.length>14||!row.recent.every(k=>uint(k,6)))return false;
      let bits=row.mask;
      for(const slot of row.recent){
        if(!bits)break;
        if(!(bits&1<<slot))return false;
        bits^=1<<slot;
      }
      if(bits)return false;
    }
  }
  if(y.prints!==undefined&&(!Array.isArray(y.prints)||y.prints.length>printKinds||
    !y.prints.every(p=>p&&uint(p.kind,printKinds-1)&&uint(p.sky,3)&&
      (p.kind<18?Math.floor(p.kind/3)===p.slot:p.kind===21?owned.length===8:p.mate!==undefined))||
    new Set(y.prints.map(p=>p.kind)).size!==y.prints.length))return false;
  if(y.task&&y.seed||y.pageDay!==undefined&&(!date(y.pageDay)||!y.chapters)||
     y.printedDay!==undefined&&!date(y.printedDay)||y.lastPrint!==undefined&&!y.prints?.some(p=>p.kind===y.lastPrint))return false;
  if(y.collection!==undefined&&(!uint(y.collection,65535)||owned.length<8))return false;
  for(const [value,offset,max] of [[y.theme,0,3],[y.bed,4,7],[y.toy,12,3]] as const)
    if(value!==undefined&&(!uint(value,max)||!((y.collection??0)&1<<(value+offset))))return false;
  for(const t of [y.last,y.task,y.seed,...y.prints??[]])if(t!==undefined&&(!t||!date(t.when)||!uint(t.slot,5)||!owned.includes(t.cat)||
    t.style!==undefined&&!uint(t.style,2)||
    t.mate!==undefined&&(!('kind' in t)&&t.slot!==3||t.mate===t.cat||!owned.includes(t.mate))))return false;
  if(y.last&&y.task&&y.last.when>=y.task.when)return false;
  if(y.season!==undefined&&(!uint(y.season,3)||n<seasonsAt[y.season]))return false;
  if(y.made!==undefined&&(!uint(y.made,63)||thresholds.some((t,i)=>!!(y.made!&1<<i)&&n<Math.max(40,t))))return false;
  if(y.styles!==undefined&&(!Array.isArray(y.styles)||y.styles.length!==6||!y.styles.every((s,i)=>
    s===-1||s===0||s===1&&n>=thresholds[i]||s===2&&!!((y.made??0)&1<<i))))return false;
  if(y.pair!==undefined&&(!Array.isArray(y.pair)||y.pair.length!==2||y.pair[0]===y.pair[1]||!y.pair.every(c=>owned.includes(c))))return false;
  if(y.visits!==undefined&&(!y.visits||typeof y.visits!=='object'||Array.isArray(y.visits)||Object.entries(y.visits).some(([key,v])=>
    !/^[0-7]{2}$/.test(key)||key[0]>=key[1]||![...key].every(i=>owned.includes(+i as CatId))||!v||!date(v.last)||!uint(v.days,1000000)||!v.days)))return false;
  return (y.chapters===undefined||uint(y.chapters,1000000));
}
