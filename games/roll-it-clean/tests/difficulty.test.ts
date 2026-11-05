import { expect,it,describe } from 'vitest';
import { levels } from '../src/core/levels';
import { measureDifficulty } from '../src/core/difficulty';
import { auditOrders,available,blockers,solve,validateLevel } from '../src/core/game';
import { fitBoard,productLayout } from '../src/render/layout';
import { localPoint,paperPoint } from '../src/core/geometry';
// 历史纸面可读性指标只看真实纸面，不代表P1-09卷端验收。
function paperOwner(level:typeof levels[number],removed:Set<string>,x:number,y:number){return level.ribbons.filter(r=>!removed.has(r.id)).sort((a,b)=>b.z-a.z).find(r=>{const p=localPoint(r,x,y);return p.x>=-1e-7&&p.x<=r.length+1e-7&&p.y>=-1e-7&&p.y<=r.width+1e-7;});}
const metrics=levels.map(measureDifficulty);
it('固定20关编号，估时与全部几何指标有审查快照',()=>{
 expect(levels.map(l=>l.id)).toEqual(Array.from({length:20},(_,i)=>i+1));
 expect(metrics.map(({level,ribbons,dependencyDepth,meanChoices,simulation,expectedSeconds,reachableStates,maxStackLayers})=>({level,ribbons,dependencyDepth,meanChoices,simulation,expectedSeconds,reachableStates,maxStackLayers}))).toMatchSnapshot();
});
for(const level of levels.slice(10))describe(`新增第 ${level.id} 关`,()=>{
 const m=metrics[level.id-1];
 it('几何、求解、全部合法可达状态穷举无死局',()=>{
  expect(validateLevel(level)).toEqual([]);expect(solve(level)).toHaveLength(level.ribbons.length);
  expect(auditOrders(level)).toEqual({safe:true,states:m.reachableStates});
  expect(m.deadStates).toBe(0);expect(m.terminalDeadStates).toBe(0);
  expect(m.randomFailureRate).toBe(0);expect(m.firstChoices).toBe(2);
 });
 it('条数、最长依赖、模拟辨认代价逐关增加，时长落在目标区间',()=>{
  const previous=metrics[level.id-2];expect(m.ribbons).toBeGreaterThan(previous.ribbons);
  expect(m.dependencyDepth).toBeGreaterThanOrEqual(previous.dependencyDepth);
  expect(m.blind.meanInvalidClicks).toBeGreaterThan(previous.blind.meanInvalidClicks);
  expect(m.meanChoices).toBeLessThan(metrics[9].meanChoices);
  expect(m.expectedSeconds).toBeGreaterThan(previous.expectedSeconds);
  expect(m.expectedSeconds).toBeGreaterThanOrEqual(level.id<16?120:180);
  expect(m.expectedSeconds).toBeLessThanOrEqual(level.id<16?240:300);
 });
 it('历史纸面可读性：390×844纸宽/可见方形30px、中心间距44px（不作卷端合格结论）',()=>{
  const p=productLayout(390,844,8,8),l=fitBoard(level.ribbons,p.board.w,p.board.h),scale=l.boardScale*p.unit;
  expect(Math.min(...level.ribbons.map(r=>r.width*scale))).toBeGreaterThanOrEqual(30);
  // 每个可卷条上均有完整30px方形可见触区；遍历每个合法状态，防止只验开局。
  const deps=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)])),seen=new Set<string>();
  function visit(removed:Set<string>){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);
   const choices=level.ribbons.filter(r=>!removed.has(r.id)&&deps.get(r.id)!.every(id=>removed.has(id))),centers:{x:number;y:number}[]=[];
   expect(choices.map(r=>r.id)).toEqual(available(level,removed).map(r=>r.id));
   for(const r of choices){let target:{x:number;y:number}|undefined;
    for(const u of [.5,.3,.7,.15,.85]){const point=paperPoint(r,r.length*u,r.width/2);let good=true;
     for(const dx of [-15,0,15])for(const dy of [-15,0,15]){const {x,y}=paperPoint(r,r.length*u+dx/scale,r.width/2+dy/scale),local=localPoint(r,x,y);if(local.x<0||local.x>r.length||local.y<0||local.y>r.width||paperOwner(level,removed,x,y)?.id!==r.id)good=false;}
     if(good){target=point;break;}
    }
    expect(target,`第${level.id}关 ${r.id} 缺完整可见触区`).toBeDefined();centers.push(target!);
    visit(new Set(removed).add(r.id));
   }
   for(let i=0;i<centers.length;i++)for(let j=i+1;j<centers.length;j++)expect(Math.hypot(centers[i].x-centers[j].x,centers[i].y-centers[j].y)*scale).toBeGreaterThanOrEqual(44);
  }visit(new Set());expect(seen.size).toBe(m.reachableStates);
 });
});
it('教学关估时小于1分钟，3–10关约1–2分钟',()=>{
 for(const m of metrics.slice(0,2))expect(m.expectedSeconds).toBeLessThan(60);
 for(const m of metrics.slice(2,10)){expect(m.expectedSeconds).toBeGreaterThanOrEqual(60);expect(m.expectedSeconds).toBeLessThanOrEqual(120);}
});
