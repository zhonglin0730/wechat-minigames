export type Ribbon = { id: string; x: number; y: number; length: number; width: number; axis: 'h' | 'v'; from: 'start' | 'end'; color: number; z: number };
export type Level = { id: number; ribbons: Ribbon[] };
export function bounds(r: Ribbon) { return { x: r.x, y: r.y, w: r.axis === 'h' ? r.length : r.width, h: r.axis === 'v' ? r.length : r.width }; }
export function overlaps(a: Ribbon, b: Ribbon): boolean { const p = bounds(a), q = bounds(b); return p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h; }
// 收卷末端以外的扫掠通道；原纸面不属于出场路径，边缘接触不阻挡。
export function exitPath(r: Ribbon) {
 const b = bounds(r);
 if (r.axis === 'h') return r.from === 'start' ? {x:b.x+b.w,y:b.y,w:360-b.x-b.w,h:b.h} : {x:0,y:b.y,w:b.x,h:b.h};
 return r.from === 'start' ? {x:b.x,y:b.y+b.h,w:b.w,h:620-b.y-b.h} : {x:b.x,y:0,w:b.w,h:b.y};
}
export function obstruction(level: Level, id: string, removed: ReadonlySet<string>) {
 const r=level.ribbons.find(r=>r.id===id);
 if(!r || removed.has(id)) return {covered:[] as Ribbon[],path:[] as Ribbon[]};
 const p=exitPath(r), remaining=level.ribbons.filter(b=>b.id!==id&&!removed.has(b.id));
 return {covered:remaining.filter(b=>b.z>r.z&&overlaps(r,b)),path:remaining.filter(b=>{const q=bounds(b);return p.x<q.x+q.w&&q.x<p.x+p.w&&p.y<q.y+q.h&&q.y<p.y+p.h;})};
}
export function blockers(level: Level, id: string, removed: ReadonlySet<string>): Ribbon[] { const reason=obstruction(level,id,removed);return [...new Set([...reason.covered,...reason.path])]; }
export function available(level: Level, removed: ReadonlySet<string>): Ribbon[] { return level.ribbons.filter(r => !removed.has(r.id) && blockers(level, r.id, removed).length === 0); }
export function tryRemove(level: Level, id: string, removed: ReadonlySet<string>): { ok: boolean; removed: Set<string>; blockedBy: string[]; unlocked: string[] } { const r = level.ribbons.find(r => r.id === id); const blockedBy = blockers(level, id, removed).map(r => r.id); if (!r || removed.has(id) || blockedBy.length) return { ok: false, removed: new Set(removed), blockedBy, unlocked: [] }; const before = new Set(available(level, removed).map(r => r.id)); const next = new Set(removed).add(id); return { ok: true, removed: next, blockedBy: [], unlocked: available(level, next).filter(r => !before.has(r.id)).map(r => r.id) }; }
export function validateLevel(level: Level): string[] { const errors: string[] = []; const ids = new Set<string>(); for (const r of level.ribbons) { const b = bounds(r); if (ids.has(r.id)) errors.push(`重复 id: ${r.id}`); ids.add(r.id); if (![r.x,r.y,r.length,r.width,r.z].every(Number.isFinite) || r.width < 20 || r.length < r.width || b.x < 12 || b.y < 12 || b.x + b.w > 348 || b.y + b.h > 608) errors.push(`无效尺寸: ${r.id}`); } for (const a of level.ribbons) for (const b of level.ribbons) if (a.id < b.id && a.z === b.z && overlaps(a,b)) errors.push(`重叠层级不明确: ${a.id}/${b.id}`); return errors; }
export function solve(level: Level): string[] | null { if (validateLevel(level).length) return null; const removed = new Set<string>(), order: string[] = []; while (removed.size < level.ribbons.length) { const choices = available(level, removed); if (!choices.length) return null; const r = choices[0]; removed.add(r.id); order.push(r.id); } return order; }

// 穷举所有合法选择；记忆状态避免重复遍历，验证任意顺序都能清空。
export function auditOrders(level: Level): {safe:boolean; states:number} {
 const seen=new Set<string>();
 function visit(removed:Set<string>):boolean {
  const key=level.ribbons.map(r=>removed.has(r.id)?'1':'0').join('');
  if(seen.has(key))return true;seen.add(key);
  if(removed.size===level.ribbons.length)return true;
  const choices=available(level,removed);
  return choices.length>0&&choices.every(r=>visit(new Set(removed).add(r.id)));
 }
 return {safe:validateLevel(level).length===0&&visit(new Set()),states:seen.size};
}
