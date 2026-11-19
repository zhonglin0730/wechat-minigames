import {describe,expect,it} from 'vitest';
import {kraftCovers,tryRemove,validateLevel} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,replayStorage,storageClear,storageStep} from '../src/core/storage-game';
import {kraftLevel} from '../src/diagnostics/kraft-level';

describe('盲盒牛皮卷',()=>{
 const level=kraftLevel, hidden=level.ribbons[0];
 const covers=kraftCovers(level,hidden).map(r=>r.id);
 const take=(id:string)=>({kind:'take' as const,id});
 it('两张上层纸都要离开，卷才可收；撤回会恢复最后一张压纸',()=>{
  expect(validateLevel(level)).toEqual([]);
  expect(covers).toEqual(['cover-left','cover-right']);
  let state=emptyStorageBoard();
  expect(()=>storageStep(level,state,take(hidden.id))).toThrow('invalid-take');
  for(const [i,id] of covers.entries()){
   state=storageStep(level,state,take(id));
   expect(tryRemove(level,hidden.id,new Set(state.removed)).ok).toBe(i===covers.length-1);
  }
  state=storageStep(level,state,{kind:'undo'});
  expect(tryRemove(level,hidden.id,new Set(state.removed)).ok).toBe(false);
 });
 it('按七格解回放，用真实颜色凑成两包',()=>{
  const route=createStorageSolver(level).solve();
  expect(route).toHaveLength(6);
  for(const id of covers)expect(route!.indexOf(id)).toBeLessThan(route!.indexOf(hidden.id));
  const result=replayStorage(level,route!.map(take));
  expect(result.packed).toBe(2);
  expect(storageClear(level,result)).toBe(true);
 });
});
