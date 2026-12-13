import {describe,expect,it} from 'vitest';
import {offerRelay,relayBoard,replayRelay} from '../src/content/bundle-relay';
import {relayDeals} from '../src/content/relay-deals';
import {emptyDailyData,parseDailyData,type BundleRelay} from '../src/core/daily';
import {validateLevel} from '../src/core/game';
import {polygonArea} from '../src/core/geometry';
import {createStorageSolver,storageAvailable,storageClear,storageStep} from '../src/core/storage-game';
import {createHitMap,visibleEndPoint} from '../src/render/hit';

describe('招募集齐后的纸包接力',()=>{
 it('只展示两种真正收过的纸包，攒券时不会顶掉留好的包，过关后再换盘',()=>{
  expect(offerRelay(undefined,[6,6])).toBeUndefined();
  const offer=offerRelay(undefined,[6,6,2,4])!;
  expect(offer).toEqual({colors:[6,2],deal:0});
  expect(offerRelay(offer,[1,2])).toBe(offer);
  const run={...offer,run:{choice:0 as const,challengeId:'challenge-2',tray:{events:[],elapsedMs:0}}};
  expect(offerRelay(run,[1,2])).toBe(run);
  expect(offerRelay(run,[1,2],true)).toEqual({deal:1,colors:[1,2]});
 });
 for(const [deal,[id]] of relayDeals.entries())it(`第 ${deal+1} 副盘，两包都能七格卷完，换包会改变安全的第一手`,()=>{
  const options=([0,1] as const).map(choice=>{
   const offer:BundleRelay={colors:[6,1],deal};
   const {level,board,color}=relayBoard(offer,choice);
   expect(level.id).toBe(id);
   expect(validateLevel(level)).toEqual([]);
   expect(board.removed).toHaveLength(2);
   expect(board.tray).toEqual(board.removed);
   expect(board.undo).toBeUndefined();
   expect(board.score).toBe(0);
   const gone=new Set(board.removed);
   expect(level.ribbons.filter(r=>gone.has(r.id)&&r.color===color)).toHaveLength(2);
   const targets=level.ribbons.filter(r=>!gone.has(r.id)&&r.color===color);
   expect(targets).toHaveLength(1);
   const tip=createHitMap(level.ribbons,gone).targets.find(t=>t.ribbon.id===targets[0].id)!;
   const area=(polys:typeof tip.exposed)=>polys.reduce((a,p)=>a+polygonArea(p),0);
   expect(area(tip.exposed)/area(tip.outline)).toBeGreaterThanOrEqual(.8);
   const opens=storageAvailable(level,board.removed).map(r=>r.id);
   expect(opens).not.toContain(targets[0].id);
   const solver=createStorageSolver(level);
   const safe=opens.filter(i=>solver.solve([...board.removed,i],7));
   const route=solver.solve(board.removed,7)!;
   let s=board;
   for(const key of route){
    expect(visibleEndPoint(level.ribbons,new Set(s.removed),key)).toBeTruthy();
    s=storageStep(level,s,{kind:'take',id:key});
   }
   expect(storageClear(level,s)).toBe(true);
   expect(s.peakSlots).toBeLessThanOrEqual(7);
   const run={choice,challengeId:'challenge-1',tray:{events:route.map(id=>({kind:'take' as const,id})),elapsedMs:123}};
   const loaded=parseDailyData({...emptyDailyData(),relay:{...offer,run}});
   expect(replayRelay(loaded.relay!).board).toEqual(s);
   return {opens,safe};
  });
  for(const [i,a] of options.entries()){
   const b=options[1-i];
   expect(a.safe.some(id=>b.opens.includes(id)&&!b.safe.includes(id))).toBe(true);
  }
  if(deal===0){
   expect(options[0].opens).toEqual(options[1].opens);
   expect(options.map(o=>o.safe)).toEqual([['m10-11'],['m10-2']]);
  }
 });
 it('存档不接受非法颜色、改盘、越界选择或伪造的初始两卷',()=>{
  const run={choice:0 as const,challengeId:'challenge-1',tray:{events:[],elapsedMs:0}};
  const offer:BundleRelay={deal:0,colors:[1,3],run};
  for(const patch of [{deal:-1},{deal:relayDeals.length},{colors:[4,4]},{colors:[2,7]},{run:{...run,choice:9}},{run:{...run,tray:{elapsedMs:0,events:[{kind:'take',id:'m1-1'}]}}}]){
   expect(()=>parseDailyData({...emptyDailyData(),relay:{...offer,...patch}})).toThrow();
  }
  const [id]=relayBoard(offer,0).board.removed;
  expect(()=>replayRelay({...offer,run:{...run,tray:{elapsedMs:0,events:[{kind:'take',id}]}}})).toThrow();
 });
});
