import {blockers,type Level} from './game';
import {paperPoint} from './geometry';

export type Capacity=7|8;
export type StorageEvent={kind:'take';id:string}|{kind:'blocked';id:string}|{kind:'undo'}|{kind:'expand'}|{kind:'shuffle'};
interface UndoStep {id:string;score:number;combo:number;maxCombo:number;errors:number;previous?:UndoStep;}
export interface StorageBoard {
 removed:string[];tray:string[];packed:number;score:number;combo:number;maxCombo:number;errors:number;capacity:Capacity;
 undo?:UndoStep;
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
  if(!u||s.removed[s.removed.length-1]!==u.id||s.tray[s.tray.length-1]!==u.id)throw Error('no-undo');
  return {...s,removed:s.removed.slice(0,-1),tray:s.tray.slice(0,-1),score:u.score,combo:s.errors>u.errors?0:u.combo,maxCombo:u.maxCombo,undo:u.previous};
 }
 if(storageFull(s)&&!s.fullMatch||storageClear(level,s))throw Error('board-not-playing');
 const exists=level.ribbons.some(r=>r.id===event.id)&&!s.removed.includes(event.id),legal=exists&&storageAvailable(level,s.removed).some(r=>r.id===event.id);
 if(event.kind==='blocked'){
  if(legal||!exists)throw Error('invalid-blocked');
  return {...s,combo:0,errors:s.errors+1};
 }
 if(!legal)throw Error('invalid-take');
 const color=level.ribbons.find(r=>r.id===event.id)!.color;
 let tray=[...s.tray,event.id];
 const matching=tray.filter(id=>level.ribbons.find(r=>r.id===id)!.color===color),pack=matching.length===3;
 if(storageFull(s)&&!pack)throw Error('full-needs-match');
 if(pack)tray=tray.filter(id=>!matching.includes(id));
 const combo=s.combo+1;
 return {...s,removed:[...s.removed,event.id],tray,packed:s.packed+(pack?1:0),score:s.score+combo*100,combo:tray.length>=s.capacity?0:combo,maxCombo:Math.max(s.maxCombo,combo),
  fullMatch:undefined,undo:pack?undefined:{id:event.id,score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.errors,previous:s.undo}};
}
export function replayStorage(level:Level,events:readonly StorageEvent[],capacity:Capacity=7){return events.reduce((s,e)=>storageStep(level,s,e),emptyStorageBoard(capacity));}

/** 几何阻挡单调；颜色余数由已移除集合确定。记忆完整集合，不能用贪心合法步骤冒充安全提示。 */
export function createStorageSolver(level:Level){
 const rs=level.ribbons,all=(1<<rs.length)-1,index=new Map(rs.map((r,i)=>[r.id,i]));
 if(rs.length>24)throw Error('storage-sample-too-large');
 const deps=rs.map(r=>blockers(level,r.id,new Set()).reduce((mask,b)=>mask|(1<<index.get(b.id)!),0));
 const memo=new Map<string,number|null>();
 function residues(mask:number){const counts=[0,0,0,0,0,0];rs.forEach((r,i)=>{if(mask&(1<<i))counts[r.color]=(counts[r.color]+1)%3;});return counts;}
 function visit(mask:number,capacity:Capacity):boolean{
  if(mask===all)return residues(mask).every(n=>n===0);
  const key=`${capacity}:${mask}`;if(memo.has(key))return memo.get(key)!==null;
  const counts=residues(mask);if(counts.reduce((a,b)=>a+b,0)>=capacity){memo.set(key,null);return false;}
  const choices=rs.map((_,i)=>i).filter(i=>!(mask&(1<<i))&&(deps[i]&mask)===deps[i]);
  choices.sort((a,b)=>Number(counts[rs[b].color]===2)-Number(counts[rs[a].color]===2));
  for(const i of choices)if(visit(mask|(1<<i),capacity)){memo.set(key,i);return true;}
  memo.set(key,null);return false;
 }
 return {solve(removed:readonly string[]=[],capacity:Capacity=7,fullMatch=false):string[]|null{
  let mask=removed.reduce((m,id)=>m|(1<<index.get(id)!),0);
  const route:string[]=[];
  if(fullMatch){
   const counts=residues(mask);
   const i=rs.findIndex((r,i)=>counts[r.color]===2&&!(mask&(1<<i))&&(deps[i]&mask)===deps[i]&&visit(mask|(1<<i),capacity));
   if(i<0)return null;
   route.push(rs[i].id);mask|=1<<i;
  }
  if(!visit(mask,capacity))return null;
  while(mask!==all){const i=memo.get(`${capacity}:${mask}`)!;if(i===null||i===undefined)return null;route.push(rs[i].id);mask|=1<<i;}return route;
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
  slots.push(next.id);order.push(next.id);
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
