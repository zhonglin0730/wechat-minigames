import {describe,expect,it} from 'vitest';
import {featuredTrayLevel,replayFeaturedTray} from '../src/content/featured-tray';
import {canonicalContentIdentity} from '../src/core/content';
import {
 FIXED_GOAL_WINDMILL_VERSION,tomorrowWindmillQuestion,
 emptyDailyData,featuredQuestion,featuredRecordKey,featuredTrayQuestion,isFeaturedTrayQuestion,parseDailyData,scheduledFeaturedTrayQuestion,scheduledWindmillQuestion,PREVIOUS_WINDMILL_TRAY_LIST_VERSION,FOUR_WEEK_WINDMILL_TRAY_LIST_VERSION,WINDMILL_TRAY_LIST_VERSION,
} from '../src/core/daily';
import {mainTimeLimitMs} from '../src/core/main-tray';
import {auditMainlineDifficulty} from '../scripts/mainline-difficulty';
import {auditDailyCraft} from '../scripts/audit-daily-craft';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';
import {dailyCraftGoal,completesDailyCraftGoal,nextWindmillPaper,parseWindmillData,windmillWeek} from '../src/core/windmill';
import {ribbonObstruction,validateLevel} from '../src/core/game';
import {createStorageSolver,replayStorage,storageClear} from '../src/core/storage-game';

describe('每日精选七格题库',()=>{
 it('allows lifting past a distant ribbon and preserves genuine overlap and legacy replay',()=>{
  const question=featuredTrayQuestion('2026-11-27',FIXED_GOAL_WINDMILL_VERSION);
  const level=featuredTrayLevel(question),id='m27-11',original={...level,liftAfterRoll:undefined};
  const old=ribbonObstruction(original,id,new Set());
  expect(old.path.length).toBeGreaterThan(0);
  expect(old.covered).toEqual([]);
  const blocked={kind:'blocked' as const,id},take={kind:'take' as const,id};
  expect(replayFeaturedTray(question,{events:[blocked],elapsedMs:0}).errors).toBe(1);
  const resumed=replayFeaturedTray(question,{events:[blocked,take],liftFromEvent:1,elapsedMs:0});
  expect(resumed.removed).toEqual([id]);
  expect(resumed.errors).toBe(1);
  const covered=level.ribbons.find(r=>ribbonObstruction(level,r.id,new Set()).covered.length)!;
  expect(()=>replayStorage(level,[{...take,id:covered.id}])).toThrow('invalid-take');
  expect(replayStorage(level,[{...blocked,id:covered.id}]).errors).toBe(1);
 });
 it('七天回顾按北京时间题日保留跳日和旧版达成，跨年和闰日顺序正确',()=>{
  const old=featuredRecordKey(featuredTrayQuestion('2026-12-29',PREVIOUS_WINDMILL_TRAY_LIST_VERSION));
  const updated=featuredRecordKey(featuredTrayQuestion('2027-01-02',WINDMILL_TRAY_LIST_VERSION));
  const standard=featuredRecordKey(featuredTrayQuestion('2026-12-31'));
  const data=parseDailyData({...emptyDailyData(),featuredRecords:{[old]:1200,[updated]:1200,[standard]:1200},featuredCraftGoals:{[old]:true}});
  const week=windmillWeek(data,'2027-01-03');
  expect(week.map(({day})=>day)).toEqual(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  expect(week.filter(({cleared})=>cleared).map(({day})=>day)).toEqual(['2026-12-29','2027-01-02']);
  expect(week.filter(({achieved})=>achieved).map(({day})=>day)).toEqual(['2026-12-29']);
  expect(windmillWeek(data,'2024-03-01').at(-2)?.day).toBe('2024-02-29');
 });
 it('风车试玩的七盘沿用七格可解短盘，题日跨月和跳日仍按日轮换',()=>{
  const boards=new Set<string>();
  const expected:Record<number,[moves:number,deadlocks:number]>={7:[15,19],8:[15,2],9:[15,22],11:[15,11],12:[18,50],16:[18,18],17:[15,16]};
  const dates=['2026-11-27','2026-11-28','2026-11-29','2026-11-30','2026-12-01','2026-12-02','2026-12-03'];
  for(const day of dates){
   const question=featuredTrayQuestion(day,PREVIOUS_WINDMILL_TRAY_LIST_VERSION),level=featuredTrayLevel(question);
   boards.add(question.questionId);
   expect(validateLevel(level)).toEqual([]);
   expect(mainTimeLimitMs(level.id,false,false,true)).toBeGreaterThanOrEqual(60000);
   expect(mainTimeLimitMs(level.id,false,false,true)).toBeLessThanOrEqual(90000);
   const [moves,deadlocks]=expected[level.id];
   const audit=auditMainlineDifficulty(level),goal=dailyCraftGoal(question)!;
   expect(audit).toMatchObject({moves,deadlocks});
   expect(goal.limit).toBeGreaterThanOrEqual(goal.kind==='firstPack'?audit.firstPack:minimumSevenSlots(level));
   for(const capacity of [7,8] as const){
    const route=createStorageSolver(level).solve([],capacity)!;
    expect(route.length).toBe(level.ribbons.length);
    expect(storageClear(level,replayStorage(level,route.map(id=>({kind:'take',id})),capacity))).toBe(true);
   }
  }
  expect(boards.size).toBe(7);
  expect(featuredTrayQuestion('2026-12-04',PREVIOUS_WINDMILL_TRAY_LIST_VERSION).questionId).toBe(featuredTrayQuestion(dates[0],PREVIOUS_WINDMILL_TRAY_LIST_VERSION).questionId);
 });

 it('旧版四周巧卷各盘都存在达成和未达成的清盘走法',()=>{
  const layouts=new Set<string>(),total={slots:0,firstPack:0,secondPack:0};
  for(let week=0;week<4;week++){
   const kinds=new Set<string>();
   for(let i=0;i<7;i++){
    const day=new Date(Date.UTC(2026,10,19+week*7+i)).toISOString().slice(0,10);
    const question=featuredTrayQuestion(day,FIXED_GOAL_WINDMILL_VERSION),level=featuredTrayLevel(question),goal=dailyCraftGoal(question)!;
    expect(validateLevel(level)).toEqual([]);
    const identity=canonicalContentIdentity([{stageId:'stage-1',level}]);
    expect(layouts.has(identity)).toBe(false);
    layouts.add(identity);kinds.add(goal.kind);total[goal.kind]++;
    const rates=auditDailyCraft(level,goal),matching=rates.matchingGoal/rates.matchingClear;
    expect(rates.goal,day).toBeGreaterThan(0);
    expect(rates.goal,day).toBeLessThan(rates.clear);
    expect(matching,day).toBeGreaterThan(.05);
    expect(matching,day).toBeLessThan(.95);
   }
   expect(kinds.has('slots')).toBe(true);
   expect(kinds.has('firstPack')).toBe(true);
  }
  expect(layouts.size).toBe(28);expect(total).toEqual({slots:13,firstPack:14,secondPack:1});
 });
 it('四周版在途题和已完成记录沿用原配色与目标，次日才用新题表',()=>{
  const day='2026-12-12',question=featuredTrayQuestion(day,FIXED_GOAL_WINDMILL_VERSION);
  const original=featuredTrayLevel(question),key=featuredRecordKey(question);
  const events=createStorageSolver(original).solve()!.slice(0,4).map(id=>({kind:'take' as const,id}));
  const tray={events,liftFromEvent:0,elapsedMs:5180};
  const active=parseDailyData({...emptyDailyData(),active:{question,challengeId:'challenge-1',snapshot:null,tray}});
  const saved=parseDailyData({...emptyDailyData(),featuredRecords:{[key]:1200},featuredCraftGoals:{[key]:true},featuredCraftBests:{[key]:4}});
  for(const data of [active,saved]){
   const prior=scheduledWindmillQuestion(data,day);
   expect(prior).toEqual(question);
   expect(dailyCraftGoal(prior)).toEqual({kind:'firstPack',limit:4});
   expect(replayFeaturedTray(prior,tray)).toEqual(replayStorage(original,events));
   expect(tomorrowWindmillQuestion(data,day)).toEqual(featuredTrayQuestion('2026-12-13',WINDMILL_TRAY_LIST_VERSION));
  }
  const current=scheduledWindmillQuestion(emptyDailyData(),day);
  expect(dailyCraftGoal(current)).toEqual({kind:'firstPack',limit:5});
  expect(featuredTrayLevel(current).ribbons).not.toEqual(original.ribbons);
  expect(()=>replayFeaturedTray(current,{...tray,liftFromEvent:1})).toThrow('invalid-featured-rule-boundary');
 });
 it('明日预告跨年、闰月、末日都沿用实际排期',()=>{
  const data=emptyDailyData();
  for(const [from,to] of [['2026-12-31','2027-01-01'],['2028-02-28','2028-02-29'],['2028-02-29','2028-03-01'],['2026-02-28','2026-03-01']]){
   expect(tomorrowWindmillQuestion(data,from)).toEqual(scheduledWindmillQuestion(data,to));
  }
  expect(tomorrowWindmillQuestion(data,'9999-12-31')).toBeUndefined();
 });

 it('第三天抢两包按实际第二包入架序号结算，旧四周版保留首包目标与记录',()=>{
  const day='2026-11-25',old=featuredTrayQuestion(day,FOUR_WEEK_WINDMILL_TRAY_LIST_VERSION),current=featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION);
  expect(old.questionId).toBe(current.questionId);
  expect(dailyCraftGoal(old)).toEqual({kind:'firstPack',limit:7});
  expect(dailyCraftGoal(current)).toEqual({kind:'secondPack',limit:9});
  const key=featuredRecordKey(old),saved=parseDailyData({...emptyDailyData(),featuredRecords:{[key]:1200},featuredCraftGoals:{[key]:true}});
  expect(scheduledWindmillQuestion(saved,day)).toEqual(old);
  const level=featuredTrayLevel(current),events=createStorageSolver(level).solve()!.map(id=>({kind:'take' as const,id}));
  const board=replayStorage(level,events);
  expect(board.secondPackAt).toBeGreaterThan(board.firstPackAt!);
  expect(replayStorage(level,events.slice(0,board.secondPackAt!-1)).secondPackAt).toBeUndefined();
  expect(replayStorage(level,events.slice(0,board.secondPackAt)).secondPackAt).toBe(board.secondPackAt);
 });

 it('旧七日盘续玩、成绩和已贴风车跨升级保留，次日使用四周排期',()=>{
  const day='2026-11-27',old=featuredTrayQuestion(day,PREVIOUS_WINDMILL_TRAY_LIST_VERSION),current=featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION);
  expect(current.questionId).not.toBe(old.questionId);
  const key=featuredRecordKey(old),event={kind:'take' as const,id:createStorageSolver(featuredTrayLevel(old)).solve()![0]};
  const base=emptyDailyData(),active={question:old,challengeId:'challenge-1',snapshot:null,tray:{events:[event],elapsedMs:1200}};
  const open=parseDailyData({...base,active});
  expect(scheduledWindmillQuestion(open,day)).toEqual(old);
  expect(open.active?.tray?.events).toEqual([event]);
  const saved=parseDailyData({...base,featuredRecords:{[key]:1200},featuredCraftGoals:{[key]:true}});
  expect(scheduledWindmillQuestion(saved,day)).toEqual(old);
  expect(scheduledWindmillQuestion(saved,'2026-11-28').listVersion).toBe(WINDMILL_TRAY_LIST_VERSION);
  const empty=parseWindmillData(undefined,saved.featuredRecords),paper=nextWindmillPaper(empty,saved.featuredRecords)!;
  const oldColors=[...new Set(featuredTrayLevel(old).ribbons.map(ribbon=>ribbon.color))].sort((a,b)=>a-b);
  expect(paper).toEqual({day,colors:oldColors});
  const craft={...empty,leaves:[{day,color:paper.colors[0]}]};
  expect(parseWindmillData(craft,saved.featuredRecords)).toEqual(craft);
  expect(nextWindmillPaper(craft,saved.featuredRecords)).toBeUndefined();
 });

 it('打包和占格使用实际入架顺序，使用辅助取消目标，历史普通成绩仍保留',()=>{
  const question=featuredTrayQuestion('2026-11-23',WINDMILL_TRAY_LIST_VERSION),level=featuredTrayLevel(question);
  const events=createStorageSolver(level).solve()!.map(id=>({kind:'take' as const,id})),board=replayStorage(level,events);
  expect(board.firstPackAt).toBeGreaterThanOrEqual(3);
  for(const goal of [{kind:'firstPack',limit:board.firstPackAt!},{kind:'slots',limit:board.peakSlots!}] as const){
   expect(completesDailyCraftGoal(goal,board,events)).toBe(true);
   expect(completesDailyCraftGoal({...goal,limit:goal.limit-1},board,events)).toBe(false);
   expect(completesDailyCraftGoal(goal,board,[{kind:'undo'},...events])).toBe(false);
  }
  const key=featuredRecordKey(question),data={...emptyDailyData(),featuredRecords:{[key]:board.score}};
  expect(parseDailyData(data)).toEqual(data);
  const passed={...data,featuredCraftGoals:{[key]:true as const}};
  expect(parseDailyData(passed)).toEqual(passed);
  expect(()=>parseDailyData({...passed,featuredRecords:{}})).toThrow('invalid-featured-craft-goals');
 });

 it('每日精选历法替换保留已有两版排期，包含闰日、世纪年和纪元之前',()=>{
  const versions=[['featured-tray-list-v2',[9,15,6,16,7,12,14,10,17,11]],['featured-tray-list-v3',[9,22,13,31,17,40,11,10,27,16,36,19,48,14,12,29,18,42,23,54,15,7,33,20,45,26,60,8]]] as const;
  for(const date of ['0001-01-01','1900-03-01','1969-12-31','1970-01-01','2000-02-29','2026-11-23','2027-01-01','9999-12-31']){
   const index=Date.parse(`${date}T00:00:00Z`)/86400000;
   for(const [version,deck] of versions)expect(featuredTrayQuestion(date,version).questionId).toBe(`main-${deck[(index%deck.length+deck.length)%deck.length]}`);
  }
 });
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
