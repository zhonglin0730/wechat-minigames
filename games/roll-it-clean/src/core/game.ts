import { polygonBounds, paperPolygon, pathPolygon, polygonsOverlap } from './geometry';
export const PAPER_COLOR_COUNT = 7;
export const emptyColorCounts = () => Array<number>(PAPER_COLOR_COUNT).fill(0);
export type Ribbon = { id: string; x: number; y: number; length: number; width: number; axis: 'h' | 'v'; from: 'start' | 'end'; color: number; z: number; angle?: number; kraft?: true };
export type ClipPair = readonly [string,string];
export type Level = { id: number; ribbons: Ribbon[]; liftAfterRoll?: true; clip?: ClipPair; clips?: readonly ClipPair[] };
export function clipPairs(level:Level):readonly ClipPair[] {
 return level.clip?[level.clip,...(level.clips??[])]:level.clips??[];
}
export function clipFor(level:Level,id:string) {
 return level.clip?.includes(id)?level.clip:level.clips?.find(pair=>pair.includes(id));
}
export function clipPartner(level:Level,id:string) {
 const pair=clipFor(level,id);
 if(pair?.[0]===id)return pair[1];
 if(pair?.[1]===id)return pair[0];
}
export function bounds(r: Ribbon) { return polygonBounds(paperPolygon(r)); }
export function overlaps(a: Ribbon, b: Ribbon): boolean { return polygonsOverlap(paperPolygon(a), paperPolygon(b)); }
export function kraftCovers(level:Level,ribbon:Ribbon):Ribbon[]{
 return ribbon.kraft?level.ribbons.filter(other=>other.z>ribbon.z&&overlaps(ribbon,other)):[];
}
// 出场通道从纸带末端延伸至画布边缘；实际旋转多边形参与判定。
export function exitPath(r: Ribbon) { return polygonBounds(pathPolygon(r)); }
export function ribbonObstruction(level: Level, id: string, removed: ReadonlySet<string>) {
 const r=level.ribbons.find(r=>r.id===id);
 if(!r || removed.has(id)) return {covered:[] as Ribbon[],path:[] as Ribbon[]};
 const remaining=level.ribbons.filter(b=>b.id!==id&&!removed.has(b.id));
 const covered=remaining.filter(b=>b.z>r.z&&overlaps(r,b));
 if(level.liftAfterRoll)return {covered,path:[] as Ribbon[]};
 const path=pathPolygon(r);
 return {covered,path:remaining.filter(b=>polygonsOverlap(path,paperPolygon(b)))};
}
export function obstruction(level:Level,id:string,removed:ReadonlySet<string>){
 const own=ribbonObstruction(level,id,removed);
 const partner=clipPartner(level,id);
 if(!partner||removed.has(id))return own;
 const other=ribbonObstruction(level,partner,removed);
 return {covered:[...new Set([...own.covered,...other.covered])],path:[...new Set([...own.path,...other.path])]};
}
export function blockers(level: Level, id: string, removed: ReadonlySet<string>): Ribbon[] { const reason=obstruction(level,id,removed);return [...new Set([...reason.covered,...reason.path])]; }
export function available(level: Level, removed: ReadonlySet<string>): Ribbon[] { return level.ribbons.filter(r => !removed.has(r.id) && blockers(level, r.id, removed).length === 0); }
export function tryRemove(level: Level, id: string, removed: ReadonlySet<string>): { ok: boolean; removed: Set<string>; blockedBy: string[]; unlocked: string[] } {
 const r=level.ribbons.find(r=>r.id===id),blockedBy=blockers(level,id,removed).map(r=>r.id);
 if(!r||removed.has(id)||blockedBy.length)return {ok:false,removed:new Set(removed),blockedBy,unlocked:[]};
 const before=new Set(available(level,removed).map(r=>r.id)),next=new Set(removed).add(id);
 const partner=clipPartner(level,id);
 if(partner)next.add(partner);
 return {ok:true,removed:next,blockedBy:[],unlocked:available(level,next).filter(r=>!before.has(r.id)).map(r=>r.id)};
}
export function validateLevel(level: Level): string[] {
 const errors:string[]=[],ids=new Set<string>();
 for(const r of level.ribbons){
  const b=bounds(r);
  if(ids.has(r.id))errors.push(`重复 id: ${r.id}`);
  ids.add(r.id);
  if(![r.x,r.y,r.length,r.width,r.z,r.angle??0].every(Number.isFinite)||r.width<20||r.length<r.width||
    b.x<12-1e-7||b.y<12-1e-7||b.x+b.w>348+1e-7||b.y+b.h>608+1e-7)errors.push(`无效尺寸: ${r.id}`);
 }
 for(const a of level.ribbons)for(const b of level.ribbons)
  if(a.id<b.id&&a.z===b.z&&overlaps(a,b))errors.push(`重叠层级不明确: ${a.id}/${b.id}`);
 const clipped=new Set<string>();
 for(const pair of clipPairs(level)){
  const [a,b]=pair;
  if(pair.length!==2||!ids.has(a)||!ids.has(b)||a===b)errors.push('回形针需要两条不同的纸带');
  else if(clipped.has(a)||clipped.has(b))errors.push('同一条纸带只能连一枚回形针');
  else if(blockers(level,a,new Set()).some(r=>r.id===a||r.id===b))errors.push('回形针两端互相阻挡');
  clipped.add(a);clipped.add(b);
 }
 return errors;
}
export function solve(level:Level):string[]|null {
 if(validateLevel(level).length)return null;
 const removed=new Set<string>(),order:string[]=[];
 while(removed.size<level.ribbons.length){
  const next=available(level,removed)[0];
  if(!next)return null;
  order.push(next.id);removed.add(next.id);
  const partner=clipPartner(level,next.id);if(partner)removed.add(partner);
 }
 return order;
}

// 穷举所有合法选择；记忆状态避免重复遍历，验证任意顺序都能清空。
export function auditOrders(level: Level): {safe:boolean; states:number} {
 // 阻挡集合静态且移除单调：当前阻挡恰好是初始阻挡减去 removed。
 const dependencies=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)]));
 const seen=new Set<string>();
 function visit(removed:Set<string>):boolean {
  const key=level.ribbons.map(r=>removed.has(r.id)?'1':'0').join('');
  if(seen.has(key))return true;seen.add(key);
  if(removed.size===level.ribbons.length)return true;
  const choices=level.ribbons.filter(r=>!removed.has(r.id)&&dependencies.get(r.id)!.every(id=>removed.has(id)));
  return choices.length>0&&choices.every(r=>{
   const next=new Set(removed).add(r.id),partner=clipPartner(level,r.id);
   if(partner)next.add(partner);
   return visit(next);
  });
 }
 return {safe:validateLevel(level).length===0&&visit(new Set()),states:seen.size};
}
