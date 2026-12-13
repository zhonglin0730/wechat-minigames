import {expect,it} from 'vitest';
import {trayMainLevels} from '../src/content/tray-main';
import {auditOrders,blockers,clipFor,clipPairs,ribbonObstruction,solve,tryRemove,validateLevel} from '../src/core/game';
import {beforeClipLevel,parseMainTray} from '../src/core/main-tray';
import {canPackInLastSlots,createStorageSolver,emptyStorageBoard,replayStorage,storageTakeFits,storageTakeSteps,storageStep} from '../src/core/storage-game';

const trials=trayMainLevels.filter(l=>l.clip);
const [tutorial,blockedTrial,rescueTrial]=trials;
const take=(id:string)=>({kind:'take' as const,id});

it('回形针按章节增加，几何求解和七、八格收纳均以整对为一步',()=>{
 const boards=trayMainLevels.filter(l=>clipPairs(l).length);
 expect(boards.map(l=>[l.id,clipPairs(l).length])).toEqual([
  [23,1],[31,1],[42,2],[54,1],[56,2],[81,1],[84,2],[95,2],[100,2],
 ]);
 for(const l of boards){
  expect(auditOrders(l).safe).toBe(true);
  const moves=l.ribbons.length-clipPairs(l).length;
  expect(solve(l)).toHaveLength(moves);
  for(const size of [7,8] as const){
   const route=createStorageSolver(l).solve([],size)!;
   expect(route).toHaveLength(moves);
   expect(replayStorage(l,route.map(take),size).removed).toHaveLength(l.ribbons.length);
  }
 }
 expect(validateLevel({...tutorial,clip:['unknown',tutorial.clip![0]]})).not.toEqual([]);
 expect(validateLevel({...tutorial,clips:[tutorial.clip!]})).not.toEqual([]);
});

it('双夹关只收当前一组，另一组与它的出口不会随点按消失',()=>{
 const level=trayMainLevels[41],route=createStorageSolver(level).solve()!;
 const step=route.findIndex(id=>clipFor(level,id)!);
 const before=replayStorage(level,route.slice(0,step).map(take));
 const first=clipFor(level,route[step])!,other=clipPairs(level).find(pair=>pair!==first)!;
 const next=storageStep(level,before,take(route[step]));
 expect(next.removed.slice(before.removed.length)).toEqual(expect.arrayContaining([...first]));
 expect(next.removed.slice(before.removed.length)).toHaveLength(2);
 expect(other.every(id=>!next.removed.includes(id))).toBe(true);
 expect(createStorageSolver(level).solve(next.removed)).not.toBeNull();
});

it('开场双卷可点任一端，无打包时一次撤回两卷',()=>{
 const initial=emptyStorageBoard();
 for(const id of tutorial.clip!){
  const next=storageStep(tutorial,initial,take(id));
  expect(next.removed).toHaveLength(2);
  expect(next.tray[0]).toBe(id);
  expect(next).toEqual(replayStorage(tutorial,[take(id)]));
  // 撤回还原盘面；两卷确实入过架，历史最高占格仍为 2。
  expect(storageStep(tutorial,next,{kind:'undo'})).toEqual({...initial,peakSlots:2});
 }
});

it('仅另一端被挡时两端均报告同一条挡路纸',()=>{
 const [a,b]=blockedTrial.clip!,gone=new Set<string>();
 const causes=ribbonObstruction(blockedTrial,b,gone);
 expect(ribbonObstruction(blockedTrial,a,gone)).toEqual({covered:[],path:[]});
 expect(blockers(blockedTrial,a,gone)).toEqual([...new Set([...causes.covered,...causes.path])]);
 expect(tryRemove(blockedTrial,a,gone)).toMatchObject({ok:false,removed:gone});
 expect(()=>storageStep(blockedTrial,emptyStorageBoard(),take(a))).toThrow('invalid-take');
});

it('可达末格两端任点都先救回，同一操作打包后不可撤回',()=>{
 const ids=[4,15,18,19,21,13].map(n=>'m81-'+n);
 const board=replayStorage(rescueTrial,ids.map(take));
 expect(board.tray).toHaveLength(6);
 expect(canPackInLastSlots(rescueTrial,board)).toBe(true);
 const steps=rescueTrial.clip!.map(id=>storageTakeSteps(rescueTrial,board,id));
 expect(steps[0].map(s=>s.id)).toEqual(steps[1].map(s=>s.id));
 expect(steps[0][0].board.packed).toBe(board.packed+1);
 for(const id of rescueTrial.clip!){
  const end=storageStep(rescueTrial,board,take(id));
  expect(end).toEqual(steps[0][1].board);
  expect(end.undo).toBeUndefined();
  expect(end.tray).toHaveLength(5);
  expect(createStorageSolver(rescueTrial).solve(end.removed)).not.toBeNull();
 }
});

it('余一格且两端均无配对时原子拒绝，扩格后可收两卷',()=>{
 const partnerColors=tutorial.clip!.map(id=>tutorial.ribbons.find(r=>r.id===id)!.color);
 const rest=tutorial.ribbons.filter(r=>!tutorial.clip!.includes(r.id));
 const colors=new Map<number,number>();
 const tray:string[]=[];
 for(const r of rest){
  const count=colors.get(r.color)??0;
  if(count>=(partnerColors.includes(r.color)?1:2))continue;
  colors.set(r.color,count+1);tray.push(r.id);if(tray.length===6)break;
 }
 expect(tray).toHaveLength(6);
 const b={...emptyStorageBoard(),removed:tray.slice(),tray};
 for(const id of tutorial.clip!){
  expect(storageTakeFits(tutorial,b,id)).toBe(false);
  expect(()=>storageStep(tutorial,b,take(id))).toThrow('clip-needs-space');
  expect(storageTakeFits(tutorial,storageStep(tutorial,b,{kind:'expand'}),id)).toBe(true);
 }
});

it('两种颜色都已有两卷时，点击端先打包，两包都记入本局',()=>{
 const [a,b]=tutorial.clip!,ids=[a,b];
 const rack=ids.flatMap(id=>{
  const color=tutorial.ribbons.find(r=>r.id===id)!.color;
  return tutorial.ribbons.filter(r=>r.color===color&&r.id!==id).slice(0,2).map(r=>r.id);
 });
 for(const id of ids){
  const board={...emptyStorageBoard(),removed:rack.slice(),tray:rack};
  const steps=storageTakeSteps(tutorial,board,id);
  expect(steps[0].id).toBe(id);
  expect(steps.map(s=>s.board.packed)).toEqual([1,2]);
  expect(steps[1].board).toMatchObject({tray:[],undo:undefined});
 }
});

it('旧百关档只有进行中的试点保留无夹子盘',()=>{
 const old=trayMainLevels.map(beforeClipLevel),save=parseMainTray(undefined,old);
 for(const level of [30,31]){
  const id=level===31?tutorial.clip![0]:createStorageSolver(old[level-1]).solve()![0];
  const previous={...save,current:{level,challengeId:'challenge-1',initialCapacity:7,elapsedMs:45,events:[take(id)]}};
  const updated=parseMainTray(previous,trayMainLevels);
  expect(updated.current?.beforeClip).toBe(level===31?true:undefined);
  expect(parseMainTray(updated,trayMainLevels)).toEqual(updated);
  expect(replayStorage(old[level-1],updated.current!.events).removed).toEqual([id]);
 }
});
