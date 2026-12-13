import {blockers, emptyColorCounts,clipPartner,type Level} from './game';
import {paperPoint} from './geometry';

export type Capacity=7|8;
export type StorageEvent={kind:'take';id:string}|{kind:'blocked';id:string}|{kind:'undo'}|{kind:'expand'}|{kind:'shuffle'};
interface UndoStep {id:string;count:number;score:number;combo:number;maxCombo:number;errors:number;previous?:UndoStep;}
export interface StorageBoard {
 removed:string[];tray:string[];packed:number;score:number;combo:number;maxCombo:number;errors:number;capacity:Capacity;
 peakSlots?:number;firstPackAt?:number;secondPackAt?:number;undo?:UndoStep;
 shuffledLevel?:Level; fullMatch?:true;
}
export const emptyStorageBoard=(capacity:Capacity=7):StorageBoard=>({removed:[],tray:[],packed:0,score:0,combo:0,maxCombo:0,errors:0,capacity});
export const storageFull=(s:StorageBoard)=>s.tray.length>=s.capacity;
export const storageClear=(level:Level,s:StorageBoard)=>s.removed.length===level.ribbons.length&&s.tray.length===0;
const dependencyCache=new WeakMap<Level,Map<string,string[]>>();
export function storageAvailable(level:Level,removed:readonly string[]){
 let deps=dependencyCache.get(level);if(!deps){deps=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)]));dependencyCache.set(level,deps);}
 const gone=new Set(removed);return level.ribbons.filter(r=>!gone.has(r.id)&&deps!.get(r.id)!.every(id=>gone.has(id)));
}

/** 同一转移用于运行、存档回放与测试。打包是不可撤回的节点。 */
export function storageStep(base:Level,s:StorageBoard,event:StorageEvent):StorageBoard {
 const level=s.shuffledLevel??base;
 if(event.kind==='shuffle'){
  const shuffledLevel=storageShuffle(level,s);
  if(!shuffledLevel)throw Error('invalid-shuffle');
  return {...s,shuffledLevel,fullMatch:storageFull(s)?true:undefined,undo:undefined};
 }
 if(event.kind==='expand'){
  if(s.capacity!==7||storageClear(level,s))throw Error('invalid-expansion');
  return {...s,capacity:8,fullMatch:undefined};
 }
 if(event.kind==='undo'){
  const u=s.undo;
  if(!u)throw Error('no-undo');
  return {...s,removed:s.removed.slice(0,-u.count),tray:s.tray.slice(0,-u.count),score:u.score,combo:s.errors>u.errors?0:u.combo,maxCombo:u.maxCombo,undo:u.previous};
 }
 if(storageFull(s)&&!s.fullMatch||storageClear(level,s))throw Error('board-not-playing');
 const exists=level.ribbons.some(r=>r.id===event.id)&&!s.removed.includes(event.id),legal=exists&&storageAvailable(level,s.removed).some(r=>r.id===event.id);
 if(event.kind==='blocked'){
  if(legal||!exists)throw Error('invalid-blocked');
  return {...s,combo:0,errors:s.errors+1};
 }
 if(!legal)throw Error('invalid-take');
 return storageTakeSteps(level,s,event.id).at(-1)!.board;
}

// 只能先收一卷时，优先拿可打包的颜色。两卷都没有去处时，整夹留在桌面。
function fitsTake(space:number,count:number,partnerCount:number|undefined,fullMatch:boolean) {
 const canMatch=count===2||partnerCount===2;
 if(space===0)return fullMatch&&canMatch;
 return partnerCount===undefined||space>1||canMatch;
}
function rackCount(level:Level,s:StorageBoard,color:number){
 return s.tray.filter(id=>level.ribbons.find(r=>r.id===id)!.color===color).length;
}
export function storageTakeFits(level:Level,s:StorageBoard,id:string){
 const ribbon=level.ribbons.find(r=>r.id===id);
 if(!ribbon)return false;
 const partner=clipPartner(level,id),space=s.capacity-s.tray.length;
 if(space>=2||space===1&&!partner)return true;
 const second=level.ribbons.find(r=>r.id===partner);
 return fitsTake(space,rackCount(level,s,ribbon.color),second&&rackCount(level,s,second.color),!!s.fullMatch);
}
export function storageTakeSteps(level:Level,s:StorageBoard,id:string){
 if(!storageTakeFits(level,s,id))throw Error(storageFull(s)?'full-needs-match':'clip-needs-space');
 const partner=clipPartner(level,id);
 const order=partner?[id,partner]:[id];
 if(partner){
  const color=(key:string)=>level.ribbons.find(r=>r.id===key)!.color;
  if(rackCount(level,s,color(id))!==2&&rackCount(level,s,color(partner))===2)order.reverse();
 }
 let board=s;
 return order.map((key,index)=>{
  const color=level.ribbons.find(r=>r.id===key)!.color;
  let tray=[...board.tray,key];
  const matching=tray.filter(rolled=>level.ribbons.find(r=>r.id===rolled)!.color===color);
  const pack=matching.length===3;
  if(pack)tray=tray.filter(rolled=>!matching.includes(rolled));
  const combo=board.combo+1,packed=board.packed+Number(pack);
  const undo=index===order.length-1&&packed===s.packed
   ?{id,count:order.length,score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.errors,previous:s.undo}:undefined;
  const firstPackAt=board.firstPackAt??(pack?board.removed.length+1:undefined);
  const secondPackAt=pack&&board.packed===1?board.removed.length+1:board.secondPackAt;
  board={...board,peakSlots:Math.max(board.peakSlots??0,Math.min(board.capacity,board.tray.length+1)),...(firstPackAt===undefined?{}:{firstPackAt}),...(secondPackAt===undefined?{}:{secondPackAt}),removed:[...board.removed,key],tray,packed,score:board.score+combo*100,combo:tray.length>=s.capacity?0:combo,
   maxCombo:Math.max(board.maxCombo,combo),fullMatch:undefined,undo};
  return {id:key,board};
 });
}
export function replayStorage(level:Level,events:readonly StorageEvent[],capacity:Capacity=7){return events.reduce((s,e)=>storageStep(level,s,e),emptyStorageBoard(capacity));}

// 只在放不下时找最近的可解点。保留玩家这一手前后的真实盘面，不把解法交给回看界面。
export function findRecovery(level:Level,board:StorageBoard,solver:ReturnType<typeof createStorageSolver>){
 let after=board;
 for(let steps=1;after.undo;steps++){
  const before=storageStep(level,after,{kind:'undo'});
  if(solver.solve(before.removed,before.capacity))return {steps,before,after};
  after=before;
 }
}

// 整盘无解时仍有可能凑出一包。只检查末两格，按真实入架顺序处理整夹。
export function canPackInLastSlots(level:Level,board:StorageBoard):boolean|undefined{
 if(board.capacity-board.tray.length>2)return;
 if(storageFull(board))return false;
 return storageAvailable(level,board.removed).some(r=>{
  if(!storageTakeFits(level,board,r.id))return false;
  const next=storageTakeSteps(level,board,r.id).at(-1)!.board;
  return next.packed>board.packed||canPackInLastSlots(level,next);
 });
}

/** 几何阻挡单调；颜色余数由已移除集合确定。记忆完整集合，不能用贪心合法步骤冒充安全提示。 */
export function createStorageSolver(level:Level){
 const rs=level.ribbons,index=new Map(rs.map((r,i)=>[r.id,i]));
 if(rs.length>72)throw Error('storage-sample-too-large');
 const partners=rs.map(r=>index.get(clipPartner(level,r.id)??''));
 if(rs.length<=24){
  const all=(1<<rs.length)-1;
  const deps=rs.map(r=>blockers(level,r.id,new Set()).reduce((mask,b)=>mask|(1<<index.get(b.id)!),0));
  const takes=partners.map((p,i)=>p===undefined?1<<i:(1<<i)|(1<<p));
  const memo=new Map<string,number|null>();
  function residues(mask:number){const counts=emptyColorCounts();for(let i=0;i<rs.length;i++)if(mask&(1<<i))counts[rs[i].color]=(counts[rs[i].color]+1)%3;return counts;}
  function visit(mask:number,capacity:Capacity):boolean{
   if(mask===all)return residues(mask).every(n=>n===0);
   const key=`${capacity}:${mask}`;if(memo.has(key))return memo.get(key)!==null;
   const counts=residues(mask),space=capacity-counts.reduce((a,b)=>a+b,0);
   if(space<=0){memo.set(key,null);return false;}
   const choices:number[]=[];
   for(let i=0;i<rs.length;i++){
    if((mask&takes[i])!==0||(deps[i]&mask)!==deps[i])continue;
    const p=partners[i];
    if(p===undefined||fitsTake(space,counts[rs[i].color],counts[rs[p].color],false))choices.push(i);
   }
   choices.sort((a,b)=>Number(counts[rs[b].color]===2)-Number(counts[rs[a].color]===2));
   for(const i of choices)if(visit(mask|takes[i],capacity)){memo.set(key,i);return true;}
   memo.set(key,null);return false;
  }
  return {solve(removed:readonly string[]=[],capacity:Capacity=7,fullMatch=false):string[]|null{
   let mask=removed.reduce((m,id)=>m|(1<<index.get(id)!),0);
   const route:string[]=[];
   if(fullMatch){
    const counts=residues(mask);
    const i=rs.findIndex((r,i)=>counts[r.color]===2&&!(mask&takes[i])&&(deps[i]&mask)===deps[i]&&visit(mask|takes[i],capacity));
    if(i<0)return null;
    route.push(rs[i].id);mask|=takes[i];
   }
   if(!visit(mask,capacity))return null;
   while(mask!==all){const i=memo.get(`${capacity}:${mask}`)!;if(i===null||i===undefined)return null;route.push(rs[i].id);mask|=takes[i];}return route;
  },states:()=>memo.size};
 }
 const all=(1n<<BigInt(rs.length))-1n;
 const bits=rs.map((_,i)=>1n<<BigInt(i));
 const deps=rs.map(r=>blockers(level,r.id,new Set()).reduce((mask,b)=>mask|bits[index.get(b.id)!],0n));
 const takes=partners.map((p,i)=>p===undefined?bits[i]:bits[i]|bits[p]);
 const unlocks=rs.map((_,i)=>deps.reduce((n,d)=>n+Number((d&bits[i])!==0n),0));
 const memo=new Map<string,number|null>();
 const nodeLimit=80000;
 function residues(mask:bigint){const counts=emptyColorCounts();for(let i=0;i<rs.length;i++)if((mask&bits[i])!==0n)counts[rs[i].color]=(counts[rs[i].color]+1)%3;return counts;}
 function visit(mask:bigint,capacity:Capacity,budget:{left:number}):boolean{
  if(mask===all)return residues(mask).every(n=>n===0);
  const key=`${capacity}:${mask}`;if(memo.has(key))return memo.get(key)!==null;
  if(budget.left<=0)return false;
  budget.left--;
  const counts=residues(mask),space=capacity-counts.reduce((a,b)=>a+b,0);
  if(space<=0){memo.set(key,null);return false;}
  const choices:number[]=[];
  for(let i=0;i<rs.length;i++){
   if((mask&takes[i])!==0n||(deps[i]&mask)!==deps[i])continue;
   const p=partners[i];
   if(p===undefined||fitsTake(space,counts[rs[i].color],counts[rs[p].color],false))choices.push(i);
  }
  const score=(i:number)=>{
   const c=counts[rs[i].color],p=partners[i],pc=p===undefined?0:counts[rs[p].color];
   return (c===2||pc===2?100:c===1||pc===1?20:0)+unlocks[i];
  };
  choices.sort((a,b)=>score(b)-score(a));
  for(const i of choices)if(visit(mask|takes[i],capacity,budget)){memo.set(key,i);return true;}
  if(budget.left>0)memo.set(key,null);
  return false;
 }
 return {solve(removed:readonly string[]=[],capacity:Capacity=7,fullMatch=false):string[]|null{
  let mask=removed.reduce((m,id)=>m|bits[index.get(id)!],0n);
  const route:string[]=[];
  const budget={left:nodeLimit};
  if(fullMatch){
   const counts=residues(mask);
   const i=rs.findIndex((r,i)=>counts[r.color]===2&&(mask&takes[i])===0n&&(deps[i]&mask)===deps[i]&&visit(mask|takes[i],capacity,budget));
   if(i<0)return null;
   route.push(rs[i].id);mask|=takes[i];
  }
  if(!visit(mask,capacity,budget))return null;
  while(mask!==all){const i=memo.get(`${capacity}:${mask}`)!;if(i===null||i===undefined)return null;route.push(rs[i].id);mask|=takes[i];}return route;
 },states:()=>memo.size};
}

/** 镜像整张桌面以保持遮挡和出口，再给剩余卷安排可完成的颜色顺序。 */
export function storageShuffle(level:Level,s:StorageBoard):Level|undefined{
 if(s.shuffledLevel)return;
 const gone=new Set(s.removed),remaining=level.ribbons.filter(r=>!gone.has(r.id));
 if(!remaining.length||remaining.length===1&&!storageFull(s))return;
 const palette=[...new Set(remaining.map(r=>r.color))];
 const order=s.removed.slice(),slots:string[]=[];
 while(slots.length<remaining.length){
  const next=storageAvailable(level,order).at(-1);
  if(!next)return;
  const partner=clipPartner(level,next.id),group=partner?[next.id,partner]:[next.id];
  slots.push(...group);order.push(...group);
 }
 const rack=s.tray.map(id=>level.ribbons.find(r=>r.id===id)!.color);
 const needed=palette.map(color=>({color,count:rack.filter(c=>c===color).length})).filter(c=>c.count).sort((a,b)=>b.count-a.count);
 const lead=needed.flatMap(({color,count})=>Array<number>(3-count).fill(color));
 const triples=palette.flatMap(color=>Array<number>(remaining.filter(r=>r.color===color).length-lead.filter(c=>c===color).length).fill(color));
 const colors=[...lead,...triples],byId=new Map(slots.map((id,i)=>[id,colors[i]]));
 const candidate:Level={...level,ribbons:level.ribbons.map(r=>{
  const end=paperPoint(r,r.length,0);
  return {...r,x:360-end.x,y:end.y,angle:-(r.angle??(r.axis==='v'?90:0)),from:r.from==='start'?'end':'start',color:byId.get(r.id)??r.color};
 })};
 return createStorageSolver(candidate).solve(s.removed,s.capacity,storageFull(s))?candidate:undefined;
}
