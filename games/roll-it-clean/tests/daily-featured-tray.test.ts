import {describe,expect,it} from 'vitest';
import {featuredTrayLevel} from '../src/content/featured-tray';
import {canonicalContentIdentity} from '../src/core/content';
import {
 emptyDailyData,featuredQuestion,featuredRecordKey,featuredTrayQuestion,isFeaturedTrayQuestion,parseDailyData,scheduledFeaturedTrayQuestion,
} from '../src/core/daily';
import {validateLevel} from '../src/core/game';
import {createStorageSolver,replayStorage,storageClear} from '../src/core/storage-game';

describe('每日精选七格题库',()=>{
 it('同日同盘，连续二十八天各不相同，七格、八格都能按真实选卷顺序清空',()=>{
  const boards=new Set<string>();
  for(let date=1;date<=28;date++){
   const day=`2026-11-${String(date).padStart(2,'0')}`;
   const question=featuredTrayQuestion(day);
   expect(featuredTrayQuestion(day)).toEqual(question);
   expect(isFeaturedTrayQuestion(question)).toBe(true);
   const level=featuredTrayLevel(question);
   expect(validateLevel(level)).toEqual([]);
   expect(level.ribbons.length).toBeGreaterThan(6);
   boards.add(canonicalContentIdentity([{stageId:'stage-1',level}]));
   const solver=createStorageSolver(level);
   for(const capacity of [7,8] as const){
    const route=solver.solve([],capacity);
    expect(route).not.toBeNull();
    const board=replayStorage(level,route!.map(id=>({kind:'take',id})),capacity);
    expect(storageClear(level,board)).toBe(true);
   }
  }
  expect(boards.size).toBe(28);
  expect(featuredTrayQuestion('2026-11-10').questionId).not.toBe(featuredTrayQuestion('2026-11-11').questionId);
  expect(featuredTrayQuestion('2026-11-30').questionId).not.toBe(featuredTrayQuestion('2026-12-01').questionId);
  expect(()=>featuredTrayQuestion('2026-02-29')).toThrow('invalid-featured-day');
 });

 it('新版在途事件和旧版成绩及占位记录均可读，拒绝混用两种盘面状态',()=>{
  const day='2026-11-21';
  const question=featuredTrayQuestion(day),legacy=featuredQuestion(day);
  const level=featuredTrayLevel(question),[id]=createStorageSolver(level).solve()!;
  const active={question,challengeId:'challenge-1',snapshot:null,tray:{events:[{kind:'take',id}],elapsedMs:1250,hint:id}};
  const data={...emptyDailyData(),featuredRecords:{[featuredRecordKey(legacy)]:600,[featuredRecordKey(question)]:2400},active};
  expect(parseDailyData(data)).toEqual(data);
  const historical={...data,active:{question:legacy,challengeId:'challenge-2',snapshot:{challengeId:'challenge-2'}}};
  expect(parseDailyData(historical)).toEqual(historical);
  for(const invalid of [
   {...active,snapshot:{challengeId:'challenge-1'}},
   {...active,question:legacy},
   {...active,question:{...question,questionId:featuredTrayQuestion('2026-11-22').questionId}},
   {...active,tray:{...active.tray,events:[{kind:'take'}]}},
   {...active,tray:{...active.tray,hint:'m100-1'}},
   {...active,tray:{...active.tray,elapsedMs:-1}},
  ])expect(()=>parseDailyData({...data,active:invalid})).toThrow('invalid-daily-data');
 });
 it('当天已开局或已过关的十盘版仍保留原盘，次日换用二十八盘版',()=>{
  const day='2026-11-21',tomorrow='2026-11-22';
  const previous=featuredTrayQuestion(day,'featured-tray-list-v2');
  const [id]=createStorageSolver(featuredTrayLevel(previous)).solve()!;
  const active={question:previous,challengeId:'challenge-1',snapshot:null,tray:{events:[{kind:'take',id}],elapsedMs:1250}};
  const saved=parseDailyData({...emptyDailyData(),active});
  expect(scheduledFeaturedTrayQuestion(saved,day)).toEqual(previous);
  const finished=parseDailyData({...saved,active:null,featuredRecords:{[featuredRecordKey(previous)]:2400}});
  expect(scheduledFeaturedTrayQuestion(finished,day)).toEqual(previous);
  expect(scheduledFeaturedTrayQuestion(finished,tomorrow)).toEqual(featuredTrayQuestion(tomorrow));
 });

});
