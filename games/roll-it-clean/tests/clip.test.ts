import {expect,it} from 'vitest';
import {trayMainLevels} from '../src/content/tray-main';
import {auditOrders,blockers,ribbonObstruction,solve,tryRemove,validateLevel} from '../src/core/game';
import {beforeClipLevel,parseMainTray} from '../src/core/main-tray';
import {createStorageSolver,emptyStorageBoard,replayStorage,storageTakeFits,storageTakeSteps,storageStep} from '../src/core/storage-game';

const trials=trayMainLevels.filter(l=>l.clip);
const [tutorial,blockedTrial,rescueTrial]=trials;
const take=(id:string)=>({kind:'take' as const,id});

it('仅三关配对，几何求解和七、八格收纳均以整对为一步',()=>{
 expect(trials.map(l=>l.id)).toEqual([31,54,81]);
 for(const l of trials){
  expect(auditOrders(l).safe).toBe(true);
  expect(solve(l)).toHaveLength(l.ribbons.length-1);
  for(const size of [7,8] as const){
   const route=createStorageSolver(l).solve([],size)!;
   expect(route).toHaveLength(l.ribbons.length-1);
   expect(replayStorage(l,route.map(take),size).removed).toHaveLength(l.ribbons.length);
  }
 }
 expect(validateLevel({...tutorial,clip:['unknown',tutorial.clip![0]]})).not.toEqual([]);
});

it('开场双卷可点任一端，无打包时一次撤回两卷',()=>{
 const initial=emptyStorageBoard();
 for(const id of tutorial.clip!){
  const next=storageStep(tutorial,initial,take(id));
  expect(next.removed).toHaveLength(2);
  expect(next.tray[0]).toBe(id);
  expect(next).toEqual(replayStorage(tutorial,[take(id)]));
  expect(storageStep(tutorial,next,{kind:'undo'})).toEqual(initial);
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
