import { describe,it,expect } from 'vitest';
import { baselineLevels as levels } from '../src/core/baseline-levels';
import { available,blockers,solve,tryRemove,validateLevel,overlaps } from '../src/core/game';
describe('手工关卡',()=>{for(const level of levels){it(`第 ${level.id} 关：合法、有多个入口、可完整清空`,()=>{expect(validateLevel(level)).toEqual([]);expect(available(level,new Set()).length).toBeGreaterThanOrEqual(2);const order=solve(level);expect(order).not.toBeNull();let removed=new Set<string>();for(const id of order!){const result=tryRemove(level,id,removed);expect(result.ok).toBe(true);removed=result.removed;}expect(removed.size).toBe(level.ribbons.length);});}});
it('被压住时不可移除，不修改原状态',()=>{const state=new Set<string>();const r=tryRemove(levels[0],'a',state);expect(r.ok).toBe(false);expect(r.blockedBy).toEqual(['b']);expect(state.size).toBe(0);expect(r.removed.size).toBe(0);});
it('短条释放长条，长条解放交错的双向分支',()=>{const l=levels[2];const first=tryRemove(l,'key',new Set());expect(first.unlocked).toContain('long');const next=tryRemove(l,'long',first.removed);expect(next.unlocked).toEqual(expect.arrayContaining(['north','south']));});
it('移除只会增加其他条的可用性',()=>{for(const l of levels){let s=new Set<string>();for(const id of solve(l)!){const before=available(l,s).map(r=>r.id).filter(x=>x!==id);s=tryRemove(l,id,s).removed;expect(available(l,s).map(r=>r.id)).toEqual(expect.arrayContaining(before));}}});
it('未知、已移除 id 不会假成功',()=>{expect(tryRemove(levels[0],'missing',new Set()).ok).toBe(false);expect(tryRemove(levels[0],'b',new Set(['b'])).ok).toBe(false);});
it('相接边缘不算覆盖，重复 id 和同层交叠不能通过校验',()=>{const r=levels[0].ribbons[0];expect(overlaps(r,{...r,x:r.x+r.length})).toBe(false);expect(solve({id:99,ribbons:[r,{...r}]})).toBeNull();expect(validateLevel({id:99,ribbons:[r,{...r,id:'other'}]}).length).toBeGreaterThan(0);});
it('移除顶层后不再阻挡下层',()=>expect(blockers(levels[0],'a',new Set(['b']))).toEqual([]));

import { auditOrders, obstruction, exitPath, type Ribbon } from '../src/core/game';
for(const level of levels)it(`第 ${level.id} 关任意合法顺序无死局`,()=>{expect(auditOrders(level).safe).toBe(true);});
it('至少三关有短条释放长条、长条释放多条',()=>{
 for(const number of [3,5,8]){
  const l=levels[number-1];let state=new Set<string>();
  // 按真实合法顺序清理支链，保留钥匙和长梁，不能凭 id 假定出口已通。
  while(!available(l,state).some(r=>r.id==='key')){
   const next=available(l,state).find(r=>r.id!=='long');expect(next).toBeDefined();
   state=tryRemove(l,next!.id,state).removed;
  }
  // 第五关的底门也必须先开；钥匙留到最后，以验证释放时刻。
  while(blockers(l,'long',state).some(r=>r.id!=='key')){
   const next=available(l,state).find(r=>r.id!=='key');expect(next).toBeDefined();
   state=tryRemove(l,next!.id,state).removed;
  }
  const key=tryRemove(l,'key',state);expect(key.unlocked).toContain('long');
  expect(tryRemove(l,'long',key.removed).unlocked.length).toBeGreaterThanOrEqual(2);
 }
});
it('第三关起混合方向、卷边与至少三层，底纸不再使用整齐竖排',()=>{
 for(const l of levels.slice(2)){
  expect(new Set(l.ribbons.map(r=>r.z)).size).toBeGreaterThanOrEqual(3);
  const bottom=l.ribbons.filter(r=>r.z===0);
  expect(new Set(bottom.map(r=>r.axis)).size).toBe(2);
  expect(new Set(l.ribbons.map(r=>r.from)).size).toBe(2);
  expect(new Set(bottom.map(r=>r.length)).size).toBeGreaterThanOrEqual(2);
  expect(l.ribbons.every(r=>r.width>=24)).toBe(true);
 }
});
it('第四关起都有纸面未受压、但出路仍被挡的决策时刻',()=>{
 for(const l of levels.slice(3)){
  let state=new Set<string>();const decoys=new Set<string>();
  for(const id of solve(l)!){
   for(const r of l.ribbons.filter(r=>!state.has(r.id))){
    const reason=obstruction(l,r.id,state);
    if(!reason.covered.length&&reason.path.length)decoys.add(r.id);
   }
   state=tryRemove(l,id,state).removed;
  }
  expect(decoys.size,`第 ${l.id} 关缺少出路诱饵`).toBeGreaterThanOrEqual(1);
 }
});
it('出口阻挡不看层级、严格正面积相交，四个方向一致',()=>{
 const base:Ribbon={id:'a',x:100,y:200,length:80,width:24,axis:'h',from:'start',color:0,z:4};
 for(const axis of ['h','v'] as const)for(const from of ['start','end'] as const){
  const r={...base,axis,from},p=exitPath(r);
  const b:Ribbon={...r,id:'b',axis:'h',x:p.x+1,y:p.y+1,length:24,width:20,z:-1};
  const l={id:99,ribbons:[r,b]};expect(obstruction(l,'a',new Set()).path.map(r=>r.id)).toEqual(['b']);
  expect(tryRemove(l,'a',new Set()).ok).toBe(false);expect(tryRemove(l,'a',new Set(['b'])).ok).toBe(true);
 }
 const edge={...base,id:'edge',x:220,y:224};expect(obstruction({id:99,ribbons:[base,edge]},'a',new Set()).path).toEqual([]);
});
it('第二关有纯挡路状态，原纸面下层不当作出口障碍',()=>{
 expect(obstruction(levels[1],'a',new Set()).covered).toEqual([]);expect(obstruction(levels[1],'a',new Set()).path.map(r=>r.id)).toEqual(['gate']);
 const l=levels[2];expect(obstruction(l,'long',new Set()).path).toEqual([]);
});
it('求解器识别互相挡路的环',()=>{
 const r:Ribbon={id:'a',x:40,y:200,length:70,width:24,axis:'h',from:'start',color:0,z:0};
 const l={id:99,ribbons:[r,{...r,id:'b',x:200,from:'end' as const}]};expect(solve(l)).toBeNull();expect(auditOrders(l).safe).toBe(false);
});
