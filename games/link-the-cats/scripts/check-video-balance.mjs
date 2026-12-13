// 只验证有券可用。每到开放关立刻寻访，不兑换、不看广告，抽到旧猫时继续用券。
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {completeLevel,completeJourney,flowerGiftLevel,newGrowth,recruit,recruitMilestones} from '../src/core/growth.ts';

const day='2026-12-12',checkpoints=[];
let paths=[{growth:newGrowth(),owned:[0],used:0}];
function visit(state){
  const {growth,owned,used}=state;
  // 同一开放关只有一个新猫候选。抽到任何一只旧猫后，券、爪印、保底与猫名单变化完全相同。
  const outcomes=[];
  for(const roll of [0,.999999]){
    const d=recruit(growth,owned,'ticket',()=>roll);
    assert.ok(d,'开放新猫时缺券');
    const next={growth:d.growth,owned:d.owned,used:used+1};
    if(d.duplicate)outcomes.push(...visit(next));
    else{outcomes.push(next);break;}
  }
  return outcomes;
}
for(let n=1;n<=140;n++){
  for(const p of paths){
    p.growth=(n<=72?completeLevel(p.growth,n,day):completeJourney(p.growth,n-72,day)).growth;
    if(n===flowerGiftLevel)p.owned.push(1);
  }
  const index=recruitMilestones.indexOf(n);
  if(index===-1)continue;
  paths=paths.flatMap(visit);
  assert.ok(paths.every(p=>p.owned.includes(index+2)&&p.growth.tickets>=0&&!p.growth.repeats));
  const obtained=new Set(paths.map(p=>p.used+p.growth.tickets));
  assert.equal(obtained.size,1);
  checkpoints.push({level:n,earned:[...obtained][0],maxUsed:Math.max(...paths.map(p=>p.used)),
    minLeft:Math.min(...paths.map(p=>p.growth.tickets)),maxLeft:Math.max(...paths.map(p=>p.growth.tickets)),paths:paths.length});
}
assert.equal(paths.length,243);
assert.ok(paths.every(p=>p.owned.length===8));
assert.deepEqual(checkpoints.map(p=>p.minLeft),[3,2,0,1,2,2]);
const report={scope:'同一天依次完成 140 关，领取一次日券，按开放顺序立即用券。枚举每轮遇到新猫前重复 0、1、2 次的可达组合。各路径概率不同，不能当作真人转化率。',checkpoints};
const out=resolve(import.meta.dirname,'../artifacts/rewards');
await mkdir(out,{recursive:true});
await writeFile(resolve(out,'balance.json'),JSON.stringify(report,null,2)+'\n');
console.log(checkpoints);
