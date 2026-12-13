import {expect,it} from 'vitest';
import {rooftopBoard,rooftopCrafts} from '../src/content/rooftop-crafts';
import {parseRooftopData,replayRooftopRun,rooftopRunBoard,type RooftopRun} from '../src/core/rooftop-crafts';
import {clipPairs,obstruction,validateLevel} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,replayStorage,storageClear,storageStep} from '../src/core/storage-game';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';
import {exactCampaignDifficulty} from '../scripts/exact-campaign-difficulty';
import {trayMainLevels} from '../src/content/tray-main';
import {CAT_COLLECTION_V2} from '../src/core/cat-collection';
import {emptyRecruitmentData} from '../src/core/recruitment';
import {parseProgress,type Progress} from '../src/core/progress';
import {visibleEndPoint} from '../src/render/hit';
import {createProduct} from '../src/render/product';
import type {CanvasContext} from '../src/render/types';

it('屋顶六个部件使用不同的盘，保持材料三卷成包并能在七格内收完',()=>{
 const ids=new Set<number>(),peaks:number[]=[];
 for(const craft of rooftopCrafts)for(const [step,part] of craft.parts.entries()){
  const board=rooftopBoard(craft.id,step);
  ids.add(board.id);
  expect(validateLevel(board)).toEqual([]);
  expect(board.liftAfterRoll).toBe(true);
  const materials=board.ribbons.filter(ribbon=>ribbon.color===part.color);
  expect(materials.length).toBeGreaterThanOrEqual(3);
  expect(materials.length%3).toBe(0);
  const route=createStorageSolver(board).solve()!;
  expect(route).toBeTruthy();
  expect(storageClear(board,route.reduce((state,id)=>storageStep(board,state,{kind:'take',id}),emptyStorageBoard()))).toBe(true);
  peaks.push(minimumSevenSlots(board));
  const rates=exactCampaignDifficulty(board);
  expect(rates.matching).toBeLessThan(.85);
  expect(rates.lookahead).toBeGreaterThan(rates.matching+.1);
 }
 expect(ids.size).toBe(6);
 expect(peaks).toEqual([6,5,5,6,6,5]);
 expect(clipPairs(rooftopBoard('lamp',0))).toHaveLength(2);
});

it('冷恢复保留已做部件，拒绝让完成过的局再发一次部件',()=>{
 const board=rooftopBoard('tent',1),id=createStorageSolver(board).solve()![0];
 const run={craft:'tent',step:1,colorVersion:2,challengeId:'challenge-3',events:[{kind:'take',id}],elapsedMs:1500};
 const saved={version:1,parts:{tent:1,lamp:0},selected:'tent',run};
 expect(parseRooftopData(saved,3)).toEqual(saved);
 expect(parseRooftopData({...saved,parts:{tent:2,lamp:0}},3)).toEqual({version:1,parts:{tent:2,lamp:0},selected:'tent'});
 expect(parseRooftopData(saved,2).run).toBeUndefined();
});

const oldTent:RooftopRun={craft:'tent',step:0,challengeId:'challenge-1',events:[],elapsedMs:4200};
const tentSave=(run:RooftopRun)=>({version:1,parts:{tent:0,lamp:1},selected:'tent',run});

it('远处的纸放行，真实压纸与夹子的另一端仍受相压限制',()=>{
 const board=rooftopBoard('tent',0);
 expect(obstruction(board,'m16-18',new Set())).toEqual({covered:[],path:[]});
 const first=storageStep(board,emptyStorageBoard(),{kind:'take',id:'m16-18'});
 expect(first.removed).toEqual(['m16-18']);
 expect(obstruction(board,'m16-1',new Set(first.removed)).covered.map(r=>r.id)).toContain('m16-17');
 expect(()=>storageStep(board,first,{kind:'take',id:'m16-1'})).toThrow('invalid-take');
 const clipped=rooftopBoard('lamp',0),[a,b]=clipPairs(clipped)[0];
 const covered=obstruction(clipped,a,new Set());
 expect(covered.covered.length).toBeGreaterThan(0);
 expect(obstruction(clipped,b,new Set())).toEqual(covered);
});

it('星芒盘还有两格时，两条朱橘都能卷，只有露出靛蓝的那条能接着打包',()=>{
 const level=rooftopBoard('lamp',2),solver=createStorageSolver(level);
 const color=(id:string)=>level.ribbons.find(r=>r.id===id)!.color;
 const take=(board:ReturnType<typeof emptyStorageBoard>,id:string)=>storageStep(level,board,{kind:'take',id});
 const board=['m81-4','m81-7','m81-11','m81-15','m81-21'].reduce(take,emptyStorageBoard());
 expect(board.tray.map(color)).toEqual([4,3,4,3,1]);
 expect([color('m81-13'),color('m81-16')]).toEqual([0,0]);
 const opensBlue=take(board,'m81-13'),opensGreen=take(board,'m81-16');
 expect(opensBlue.tray).toHaveLength(6);expect(opensGreen.tray).toHaveLength(6);
 expect(take(opensBlue,'m81-10').packed).toBe(1);
 expect(solver.solve(opensBlue.removed,7)).toBeTruthy();
 expect(solver.solve(opensGreen.removed,7)).toBeNull();
});

it('旧挡路、撤回和用时按原规则还原，续点后仍保留原盘配色',()=>{
 const run:RooftopRun={...oldTent,events:[{kind:'blocked',id:'m16-18'},{kind:'take',id:'m16-17'},{kind:'undo'}]};
 const saved=parseRooftopData(tentSave(run),1);
 const resumed=saved.run!;
 expect(resumed).toEqual({...run,liftFromEvent:3});
 expect(saved.parts).toEqual({tent:0,lamp:1});
 const level=rooftopRunBoard(resumed);
 expect(level.ribbons.find(r=>r.id==='m16-10')?.color).toBe(2);
 expect(rooftopBoard('tent',0).ribbons.find(r=>r.id==='m16-10')?.color).toBe(4);
 const before=replayRooftopRun(resumed);
 expect(before).toMatchObject({errors:1,removed:[],score:0});
 const next:RooftopRun={...resumed,events:[...resumed.events,{kind:'take',id:'m16-18'}]};
 const cold=parseRooftopData(tentSave(next),1).run!;
 expect(cold.liftFromEvent).toBe(3);
 expect(replayRooftopRun(cold)).toEqual(storageStep(level,before,{kind:'take',id:'m16-18'}));
});

it('旧打乱保留当时的颜色和布局，恢复后可取原先仅被出口挡住的纸卷',()=>{
 const run:RooftopRun={...oldTent,events:[{kind:'shuffle'}]};
 const original={...rooftopRunBoard(run),liftAfterRoll:undefined};
 const oldShuffle=replayStorage(original,run.events).shuffledLevel!;
 const saved=parseRooftopData(tentSave(run),1).run!;
 const resumed=replayRooftopRun(saved);
 expect(resumed.shuffledLevel).toEqual({...oldShuffle,liftAfterRoll:true});
 expect(obstruction(oldShuffle,'m16-18',new Set()).path.length).toBeGreaterThan(0);
 const continued:RooftopRun={...saved,events:[...saved.events,{kind:'take',id:'m16-18'}]};
 const cold=parseRooftopData(tentSave(continued),1).run!;
 expect(replayRooftopRun(cold)).toMatchObject({removed:['m16-18'],shuffledLevel:resumed.shuffledLevel});
 const fresh={...run,colorVersion:2 as const};
 expect(replayRooftopRun(fresh).shuffledLevel?.ribbons).not.toEqual(oldShuffle.ribbons);
 expect(parseRooftopData(tentSave({...continued,liftFromEvent:4}),1).run).toBeUndefined();
});

it('从正式首页进屋顶，新开盘和旧打乱盘都能卷走空路纸并保存续玩',()=>{
 const progress=parseProgress(undefined,{100:1234},'off',100);
 const recruitment=emptyRecruitmentData(CAT_COLLECTION_V2);
 recruitment.collection.highestMainLevelCleared=100;
 recruitment.firstRecruitmentTicketGranted=true;
 progress.recruitmentData=recruitment;
 function openTent(durable:Progress){
  const noop=()=>{};
  const app=createProduct({} as CanvasContext,{
   progress:durable,art:{status:'failed',images:{},failed:[]},now:()=>0,serverDay:()=>'2026-12-01',
   sound:{enabled:false,unlock:noop,play:noop},windmillTrial:'craft',reducedMotion:true,
   save(value){durable=structuredClone(value);return true;},
  },trayMainLevels);
  app.resize(390,844,8,8);
  app.activate('start');expect(app.state().screen).toBe('workbench');
  app.activate('roof-craft-tent');expect(app.state().screen).toBe('playing');
  function takeLooseRoll(){
   const state=app.state();
   expect(state.available).toContain('m16-18');
   const p=visibleEndPoint(state.ribbons,new Set(state.removed),'m16-18');
   const x=state.layout.boardX+p.x*state.layout.boardScale,y=state.layout.boardY+p.y*state.layout.boardScale;
   app.pointerDown(1,x,y);app.pointerUp(1,x,y);
   expect(app.state().mainTray?.tray).toEqual(['m16-18']);
  }
  return {app,takeLooseRoll,saved:()=>durable};
 }
 const fresh=openTent(progress);
 fresh.takeLooseRoll();
 expect(fresh.saved().rooftopData).toMatchObject({run:{colorVersion:2}});
 const old=openTent({...progress,continueData:{...progress.continueData,challengeSequence:1},
  rooftopData:tentSave({...oldTent,events:[{kind:'blocked',id:'m16-18'},{kind:'shuffle'}]})});
 expect(old.app.state().mainTray?.shuffled).toBe(true);
 old.takeLooseRoll();
 expect(old.saved().rooftopData).toMatchObject({parts:{tent:0,lamp:1},run:{liftFromEvent:2}});
 const cold=openTent(old.saved());
 expect(cold.app.state().mainTray?.tray).toEqual(['m16-18']);
 expect(cold.app.state().ribbons).toEqual(old.app.state().ribbons);
});
