import { describe, expect, it } from 'vitest';
import { levels } from '../src/core/levels';
import { baselineLevels } from '../src/core/baseline-levels';
import { measureLevel } from '../src/core/metrics';
import { available, auditOrders, tryRemove, validateLevel } from '../src/core/game';

const current=levels.slice(0,10).map(measureLevel);
const baseline=baselineLevels.map(measureLevel);
for(const [name,collection,metrics] of [['新版',levels.slice(0,10),current],['基线',baselineLevels,baseline]] as const){
 describe(`${name}十关`,()=>{
  it('难度指标完整回归',()=>{
   expect(collection).toHaveLength(10);
   for(const m of metrics){
    expect(m.solvable).toBe(true);expect(m.minMoves).toBe(m.ribbons);
    expect(m.deadStates).toBe(0);expect(m.randomFailureRate).toBe(0);expect(m.blind.failureRate).toBe(0);
    expect(m.firstChoices).toBeGreaterThanOrEqual(2);expect(m.meanChoices).toBeGreaterThanOrEqual(1);
    expect(m.maxChoices).toBeLessThanOrEqual(m.ribbons);expect(m.maxStackLayers).toBeLessThanOrEqual(name==='新版'?3:m.ribbons);expect(m.reachableStates).toBeGreaterThan(m.ribbons);
    expect(m.typicalCurve).toHaveLength(m.ribbons+1);expect(m.typicalCurve.at(-1)).toBe(0);
    expect(m.randomMeanCurve).toHaveLength(m.ribbons+1);
    expect(m.blind.meanOperations).toBeCloseTo(m.ribbons+m.blind.meanInvalidClicks,2);
    expect(m.purposeful).toEqual({invalidClicks:0,operations:m.ribbons});
   }
   expect(metrics).toMatchSnapshot();
  });
  for(const [index,level] of collection.entries())it(`第 ${level.id} 关：核心规则穷举与指标一致，典型路径实际可执行`,()=>{
   expect(validateLevel(level)).toEqual([]);
   const audit=auditOrders(level);
   expect(audit.safe).toBe(true);expect(audit.states).toBe(metrics[index].reachableStates);
   let removed=new Set<string>();
   for(const [step,id] of metrics[index].typicalOrder.entries()){
    expect(available(level,removed).length).toBe(metrics[index].typicalCurve[step]);
    const result=tryRemove(level,id,removed);
    expect(result.ok).toBe(true);expect(result.unlocked.length).toBe(metrics[index].typicalUnlocks[step]);
    removed=result.removed;
   }
   expect(removed.size).toBe(level.ribbons.length);
  });
 });
}
it('新关卡结构梯度：入口占比递减、遮挡深度不回退、观察收益递增，保留成组释放',()=>{
 for(let i=1;i<current.length;i++){
  expect(current[i].initialChoiceRatio).toBeLessThan(current[i-1].initialChoiceRatio);
  expect(current[i].maxOcclusionDepth).toBeGreaterThanOrEqual(current[i-1].maxOcclusionDepth);
  expect(current[i].blind.meanInvalidClicks).toBeGreaterThan(current[i-1].blind.meanInvalidClicks);
 }
 expect(current[0].maxOcclusionDepth).toBe(1);
 expect(current.at(-1)!.maxOcclusionDepth).toBeGreaterThanOrEqual(6);
 for(const m of current.slice(2)){
  expect(m.firstChoices).toBe(2);
  expect(m.maxUnlocked).toBeGreaterThanOrEqual(2);
  expect(Math.max(...m.typicalCurve)).toBeGreaterThan(m.firstChoices);
 }
 for(const i of [4,6,8,9])expect(current[i].maxUnlocked).toBeGreaterThanOrEqual(3);
});
it('互挡环会计入不可解局面与随机失败，而非假报安全',()=>{
 const r={id:'a',x:40,y:200,length:70,width:24,axis:'h' as const,from:'start' as const,color:0,z:0};
 expect(measureLevel({id:99,ribbons:[r,{...r,id:'b',x:200,from:'end'}]})).toMatchObject({solvable:false,minMoves:null,reachableStates:1,deadStates:1,terminalDeadStates:1,deadRatio:1,randomFailureRate:1});
});
it('同种子结果可复现，简单两独立纸带不存在无效点击',()=>{
 const ribbons=levels[0].ribbons.filter(r=>r.id!=='base');
 const m=measureLevel({id:99,ribbons});
 expect(m).toEqual(measureLevel({id:99,ribbons}));
 expect(m.blind).toMatchObject({meanInvalidClicks:0,meanOperations:2,failureRate:0});
 expect(m.typicalCurve).toEqual([2,1,0]);
});
