import {it,expect} from 'vitest';
import {strategySamples} from '../src/content/strategy-samples';
import {createStorageSolver,emptyStorageBoard,storageStep,storageFull,storageClear,storageAvailable,replayStorage,type StorageBoard} from '../src/core/storage-game';
import {createStrategySession,parseStrategySave} from '../src/core/strategy-session';
import {validateLevel,type Level} from '../src/core/game';
import {orangePose} from '../src/render/orange-motion';
const free:Level={id:1,ribbons:[0,0,1,1,2,2,3,3,0,1,2,3].map((color,i)=>({id:String(i),x:30,y:20+i*44,length:100,width:32,z:1,color,axis:'h',from:'start'}))};
const take=(s:StorageBoard,id:number)=>storageStep(free,s,{kind:'take',id:String(id)});

it('三卷打包先于满架判断；第七卷配对成功继续操作',()=>{
 let s=emptyStorageBoard();for(const i of [0,1,2,3,4,5])s=take(s,i);expect(s.tray).toHaveLength(6);
 s=take(s,8);expect(s.tray).toHaveLength(4);expect(s.packed).toBe(1);expect(storageFull(s)).toBe(false);expect(s.undo).toBeUndefined();
});
it('未凑三的第七卷架满，后续输入拒绝；扩八格后才可再卷',()=>{
 let s=emptyStorageBoard();for(let i=0;i<7;i++)s=take(s,i);expect(storageFull(s)).toBe(true);expect(()=>take(s,8)).toThrow('board-not-playing');
 s=storageStep(free,s,{kind:'expand'});s=take(s,8);expect(s.capacity).toBe(8);expect(s.tray).toHaveLength(5);expect(storageFull(s)).toBe(false);
});
it('撤回仅最近未打包的一卷，成绩一起回退；不能越过打包节点',()=>{
 let s=emptyStorageBoard();s=take(s,0);s=take(s,1);s=take(s,8);const packed=structuredClone(s);
 expect(()=>storageStep(free,s,{kind:'undo'})).toThrow('no-undo');s=take(s,2);s=storageStep(free,s,{kind:'undo'});
 expect(s.removed).toEqual(packed.removed);expect(s.tray).toEqual([]);expect(s.packed).toBe(1);expect(s.score).toBe(packed.score);expect(s.combo).toBe(packed.combo);
 expect(()=>storageStep(free,s,{kind:'undo'})).toThrow('no-undo');
});
it('扩格可开局使用、同关仅扩一次；扩格后撤回保持八格',()=>{
 let s=storageStep(free,emptyStorageBoard(),{kind:'expand'});s=take(s,0);s=storageStep(free,s,{kind:'undo'});
 expect(s.capacity).toBe(8);expect(s.removed).toEqual([]);expect(()=>storageStep(free,s,{kind:'expand'})).toThrow('invalid-expansion');
 s=take(s,0);s=take(s,1);expect(s.undo?.id).toBe('1');
 s=storageStep(free,s,{kind:'undo'});expect(s.undo?.id).toBe('0');s=storageStep(free,s,{kind:'undo'});expect(s.undo).toBeUndefined();
});
it('架满可以撤回最近一卷；三卷打包已经移除的纸不回棋盘',()=>{
 let s=emptyStorageBoard();for(let i=0;i<7;i++)s=take(s,i);s=storageStep(free,s,{kind:'undo'});expect(s.tray).toHaveLength(6);expect(storageFull(s)).toBe(false);
 s=take(s,8);expect(s.packed).toBe(1);expect(s.undo).toBeUndefined();
});
it('卷纸后发生误卷再撤回，保留误卷记录与断连击结果',()=>{
 const l={...free,ribbons:[...free.ribbons,{...free.ribbons[0],id:'cover',z:2}]};let s=emptyStorageBoard();
 for(const id of ['1','2'])s=storageStep(l,s,{kind:'take',id});s=storageStep(l,s,{kind:'blocked',id:'0'});s=storageStep(l,s,{kind:'undo'});
 expect(s.errors).toBe(1);expect(s.combo).toBe(0);expect(s.score).toBe(100);expect(s.removed).toEqual(['1']);
});
for(const definition of strategySamples)for(const [stage,l] of definition.stages.entries()){
 it(`S${definition.id}-${stage+1} 每色数量配平、真实几何合法、七格有完整解`,()=>{
  expect(validateLevel(l)).toEqual([]);const colors=l.ribbons.reduce((m,r)=>m.set(r.color,(m.get(r.color)??0)+1),new Map<number,number>());for(const n of colors.values())expect(n%3).toBe(0);
  const solver=createStorageSolver(l),route=solver.solve();expect(route).not.toBeNull();let state=emptyStorageBoard();for(const id of route!){expect(storageFull(state)).toBe(false);state=storageStep(l,state,{kind:'take',id});}expect(storageClear(l,state)).toBe(true);
 });
 if(definition.id>1)it(`S${definition.id}-${stage+1} 同一局面存在好坏合法选择，安全提示不会把合法当可解`,()=>{
  const solver=createStorageSolver(l),seen=new Set<string>();let fork=false;
  const visit=(s:StorageBoard)=>{const key=[...s.removed].sort().join(',');if(seen.has(key)||fork||storageFull(s))return;seen.add(key);
   const choices=storageAvailable(l,s.removed),next=choices.map(r=>storageStep(l,s,{kind:'take',id:r.id})),safe=next.map(n=>solver.solve(n.removed)!==null);
   if(safe.some(Boolean)&&safe.some(x=>!x)){fork=true;return;}next.forEach(visit);
  };visit(emptyStorageBoard());expect(fork).toBe(true);
 });
}
it('已扩格跨重开、退出回放和切幕保留；完成后重玩或下一关回到七格',()=>{
 const definitions=[{id:1,stages:[free,free]},{id:2,stages:[free]}];let saved:unknown;
 const create=()=>createStrategySession(definitions,parseStrategySave(saved,definitions),s=>{saved=structuredClone(s);return true;});
 let session=create();session.start(1);session.event({kind:'expand'});session.start(1);expect(session.view().board.capacity).toBe(8);session=create();expect(session.view().board.capacity).toBe(8);
 const clear=()=>{for(const id of createStorageSolver(free).solve(session.view().board.removed,session.view().board.capacity)!)expect(session.event({kind:'take',id})).toBe(true);};
 clear();expect(session.advance()).toBe(true);expect(session.view().board.capacity).toBe(8);clear();expect(session.view().complete).toBe(true);
 session.start(1);expect(session.view().board.capacity).toBe(7);session.event({kind:'expand'});session.start(2);expect(session.view().board.capacity).toBe(7);session.start(1);expect(session.view().board.capacity).toBe(8);
});
it('拒写保留原局面，重试同一权益不重复发；迟到操作不能落到新状态',()=>{
 let writable=true;const session=createStrategySession([{id:1,stages:[free]}],parseStrategySave(undefined,[{id:1,stages:[free]}]),()=>writable);
 session.start(1);const revision=session.view().data.revision;writable=false;
 expect(session.event({kind:'expand'},revision)).toBe(false);expect(session.view().board.capacity).toBe(7);writable=true;
 expect(session.event({kind:'expand'},revision)).toBe(true);expect(session.event({kind:'expand'},revision)).toBe(false);expect(session.view().board.capacity).toBe(8);
 session.start(1);expect(session.event({kind:'undo'},revision)).toBe(false);
});
it('第二幕重玩保留已完成幕和第一幕成绩，扩格不丢也不再发',()=>{
 const definitions=[{id:1,stages:[free,free]}],session=createStrategySession(definitions,parseStrategySave(undefined,definitions),()=>true);
 session.start(1);for(const id of createStorageSolver(free).solve()!)session.event({kind:'take',id});const firstScore=session.view().totalScore;
 session.advance();session.event({kind:'take',id:'0'});session.event({kind:'expand'});session.restart();
 expect(session.view().stageIndex).toBe(1);expect(session.view().board.removed).toEqual([]);expect(session.view().board.capacity).toBe(8);expect(session.view().totalScore).toBe(firstScore);
 expect(parseStrategySave(session.view().data,definitions)).toEqual(session.view().data);expect(session.view().data.expandedLevels).toEqual([1]);
});
it('存档按操作重放，坏版本、非法卷纸、非法撤回、未完成切幕被拒绝',()=>{
 const definitions=[{id:1,stages:[free,free]}],session=createStrategySession(definitions,parseStrategySave(undefined,definitions),()=>true);session.start(1);
 const valid=session.view().data;expect(parseStrategySave(valid,definitions)).toEqual(valid);
 expect(()=>parseStrategySave({...valid,version:2},definitions)).toThrow();
 for(const stages of [[[{kind:'take',id:'missing'}]],[[{kind:'undo'}]],[[],[]]])expect(()=>parseStrategySave({...valid,current:{...valid.current,stages,hints:stages.map(()=>null)}},definitions)).toThrow();
 expect(()=>replayStorage(free,[{kind:'expand'},{kind:'expand'}])).toThrow();
});
it('三组小橘动作使用不同帧，减少动态固定为静帧',()=>{
 expect(orangePose(0,'pet',120).selected).toBe('pet');expect(orangePose(0,'pet',120).frame).not.toBe(0);
 expect(orangePose(0,'win',350).selected).toBe('win');expect(orangePose(3000,'pet',1200).selected).toBe('idle');
 expect(orangePose(2300,'pet',150,true)).toMatchObject({selected:'idle',frame:0});
});
