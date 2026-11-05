import {available,blockers,obstruction,tryRemove,type Level} from '../core/game';

function searchStates<T>(level:Level,inspect:(removed:Set<string>,order:string[])=>T|null,holdId?:string):T|null{
 const ribbons=level.ribbons,deps=ribbons.map(r=>blockers(level,r.id,new Set()).reduce((m,b)=>m|(1<<ribbons.indexOf(b)),0)),seen=new Set<number>();
 function visit(mask:number,order:string[]):T|null{
  if(seen.has(mask))return null;seen.add(mask);const removed=new Set(order),found=inspect(removed,order);if(found)return found;
  for(let i=0;i<ribbons.length;i++)if(!(mask&(1<<i))&&(deps[i]&mask)===deps[i]&&ribbons[i].id!==holdId){const result=visit(mask|(1<<i),[...order,ribbons[i].id]);if(result)return result;}
  return null;
 }return visit(0,[]);
}
export function freeTailWitness(level:Level,connectorId:string,minimum=5){
 return searchStates(level,(removed,order)=>{
  if(!available(level,removed).some(r=>r.id===connectorId))return null;
  const change=tryRemove(level,connectorId,removed),remaining=level.ribbons.filter(r=>!change.removed.has(r.id)).map(r=>r.id),choices=available(level,change.removed).map(r=>r.id);
  if(remaining.length<minimum||choices.length!==remaining.length||change.unlocked.length<4)return null;
  return {before:order,connector:connectorId,tail:remaining,newlyReleased:change.unlocked,tailSize:remaining.length,method:'真实tryRemove后全部在场目标同时available；任意尾段顺序均可清空'};
 },connectorId);
}
export function mixedReasonWitness(level:Level,holdId?:string){
 const candidates=level.ribbons.filter(r=>{const c=obstruction(level,r.id,new Set());return c.covered.length&&c.path.length;});
 return searchStates(level,(removed,order)=>{
  for(const r of candidates){if(removed.has(r.id))continue;const c=obstruction(level,r.id,removed);if(c.covered.length||!c.path.length)continue;
   const next=new Set(removed),exitClear:string[]=[];while(!available(level,next).some(b=>b.id===r.id)){const first=available(level,next).find(b=>b.id!==holdId);if(!first)break;next.add(first.id);exitClear.push(first.id);}
   if(!available(level,next).some(b=>b.id===r.id))continue;
   return {target:r.id,before:order,initial:obstruction(level,r.id,new Set()),exitOnly:c.path.map(b=>b.id),exitClear,method:'初始同时受压/出口；合法前缀移走覆盖后仍有真实出口阻挡，再清通才available'};
  }return null;
 },holdId);
}
