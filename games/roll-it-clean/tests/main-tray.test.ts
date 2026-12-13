import {campaignRounds,campaignSlotTarget} from '../src/content/campaign-rounds';
import {campaignTimeLimitMs,type MainTrayData} from '../src/core/main-tray';
import {describe,it,expect,vi} from 'vitest';
import {createProduct,type ProductHost} from '../src/render/product';
import {beforeDifficultyTrayMainLevels,beforeHardeningTrayMainLevels,beforeSixthRetuneTrayMainLevels,beforeCurveRetuneTrayMainLevels,beforeChapterTrayMainLevels,beforeOpeningTrayMainLevels,trayMainLevels,previousTrayMainLevels,firstFortyTrayMainLevels,firstSixtyTrayMainLevels,firstEightyTrayMainLevels,firstEightyTrayMainLevelsWithEarlyKraft} from '../src/content/tray-main';
import {chapterBreathingMs} from '../src/content/paper-chapters';
import {parseProgress,type Progress} from '../src/core/progress';
import {beforeClipLevel,parseMainTray,formatRunTime,mainTimeLimitMs,formatCountdown} from '../src/core/main-tray';
import {emptyRecruitmentData} from '../src/core/recruitment';
import {CAT_COLLECTION_V2} from '../src/core/cat-collection';
import {featuredTrayLevel} from '../src/content/featured-tray';
import {replayRelay} from '../src/content/bundle-relay';
import {emptyDailyData,featuredRecordKey,featuredTrayQuestion,parseDailyData,WINDMILL_TRAY_LIST_VERSION} from '../src/core/daily';
import {loadMainProgress} from '../src/platform/main-progress';
import {createStorageSolver,storageStep,replayStorage,emptyStorageBoard,storageClear,storageFull,storageAvailable,storageTakeFits,type StorageBoard} from '../src/core/storage-game';
import {clipPairs,kraftCovers,validateLevel} from '../src/core/game';
import {SCENES} from '../src/core/scene-display';
import {paperPoint} from '../src/core/geometry';
import {visibleEndPoint,createHitMap} from '../src/render/hit';
import {blockedCopy,clearCopy,collectionCopy,firstCraftCopy,paperWorkNote,relayCopy,sceneCopy,windmillCopy,mainPlayCopy as playWords} from '../src/copy';
import {windowPaperSteps} from '../src/render/first-craft';
import {clearLayout,pauseLayout,fitBoard,trayPlayLayout} from '../src/render/layout';
import {createTrayMotion} from '../src/render/tray-motion';
import {ribbonColors} from '../src/render/paper';
import {paperFont} from '../src/render/typography';
import type {ArtAssets,CanvasContext} from '../src/render/types';
function boot(progress=parseProgress(undefined,undefined,'off',trayMainLevels.length),motion=false,images:ArtAssets['images']={},day=()=> '2026-11-07',windmillTrial?:ProductHost['windmillTrial'],assistAd?:ProductHost['assistAd']){let now=0,allow:(save:Progress)=>boolean=()=>true,durable:Progress|undefined;const texts:string[]=[];
 const play=vi.fn(),noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const)(ctx[key] as unknown)=noop;
 ctx.fillText=(text:string)=>texts.push(text);
 const paperFaces:string[]=[];
 ctx.fillRect=(x,y,w,h)=>{if(x===0&&y===0&&ribbonColors.includes(String(ctx.fillStyle)))paperFaces.push(`${ctx.fillStyle}:${w}:${h}`);};
 const app=createProduct(ctx,{progress,art:{images,status:Object.keys(images).length?'ready':'failed',failed:[]},now:()=>now,random:()=>0,serverDay:day,windmillTrial,assistAd,sound:{enabled:false,unlock:noop,play},reducedMotion:!motion,save(p){if(!allow(p))return false;durable=structuredClone(p);return true;}},trayMainLevels);
 const tick=(dt=500)=>{now+=dt;texts.length=0;paperFaces.length=0;app.draw(now);};
 const tap=(id:string)=>{const s=app.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),id);expect(p).toBeTruthy();const x=s.layout.boardX+p.x*s.layout.boardScale,y=s.layout.boardY+p.y*s.layout.boardScale;app.pointerDown(1,x,y);app.pointerUp(1,x,y);};
 const clearBoard=()=>{
  const state=app.state(),run=(durable?.mainTray as MainTrayData|undefined)?.current;
  const round=campaignRounds(state.level)[run?.roundIndex??0];
  const definition=round?.ribbons[0]?.id===state.ribbons[0]?.id?round:trayMainLevels[state.level-1];
  const solver=createStorageSolver({...definition,ribbons:state.ribbons});
  const route=solver.solve(state.removed,state.mainTray!.capacity,state.mainTray!.fullMatch);
  expect(route).toBeTruthy();
  for(const id of route!){tap(id);tick(1200);}
  tick(1600);
 };
 const clear=()=>{
  for(let i=0;i<24&&app.state().screen==='playing';i++)clearBoard();
 };
 const takeFirstPack=(tickMs=0)=>{
  const s=app.state(),round=campaignRounds(s.level)[0];
  const def=round.ribbons[0]?.id===s.ribbons[0]?.id?round:trayMainLevels[s.level-1];
  const route=createStorageSolver({...def,ribbons:s.ribbons}).solve(s.removed,s.mainTray!.capacity)!;
  const taken:string[]=[];
  for(const id of route){
   tap(id);taken.push(id);if(tickMs)tick(tickMs);
   if(app.state().mainTray!.packed>s.mainTray!.packed)break;
  }
  return taken;
 };
 const driveToDeadlock=()=>{
  const picked:string[]=[];
  for(let step=0;step<40&&app.state().screen==='playing';step++){
   const s=app.state(),tray=s.mainTray!.tray;
   const counts=new Map<number,number>();
   for(const id of tray){const c=s.ribbons.find(r=>r.id===id)!.color;counts.set(c,(counts.get(c)??0)+1);}
   const avail=[...s.available].sort((a,b)=>{
    const ca=counts.get(s.ribbons.find(r=>r.id===a)!.color)??0;
    const cb=counts.get(s.ribbons.find(r=>r.id===b)!.color)??0;
    return ca-cb;
   });
   if(!avail.length)break;
   tap(avail[0]);picked.push(avail[0]);
  }
  return picked;
 };
 return {app,tick,tap,clear,clearBoard,takeFirstPack,driveToDeadlock,texts,paperFaces,ctx,play,jump:(dt:number)=>{now+=dt;},durable:()=>durable!,allow:(v:boolean|typeof allow)=>allow=typeof v==='function'?v:()=>v};
}
it.each([[320,568],[390,844]])('点第八格信封复用加一格确认，邻格和已开格不响应 %i×%i',(w,h)=>{
 const t=boot();t.app.resize(w,h,8,8);t.app.activate('start');t.tick();
 const v=t.app.state().viewport,{rack}=trayPlayLayout(v.height,v.top,v.bottom);
 function tap(offset:number){
  const x=(rack.x+rack.w-offset)*v.unit,y=(rack.y+rack.h/2)*v.unit;
  t.app.pointerDown(1,x,y);t.app.pointerUp(1,x,y);
 }
 tap(64);expect(t.app.state().mainTray!.assist).toBeUndefined();
 tap(25);expect(t.app.state().mainTray).toMatchObject({capacity:7,assist:'expand'});
 t.app.activate('assist-cancel');expect(t.app.state().mainTray!.capacity).toBe(7);
 tap(25);t.app.activate('assist-confirm');tap(25);
 expect(t.app.state().mainTray!.capacity).toBe(8);
 expect(t.app.state().mainTray!.assist).toBeUndefined();
});

describe('正式版纸包接力',()=>{
 function setup(tickets:number,ready=true){
  const recruitmentData=emptyRecruitmentData(CAT_COLLECTION_V2);
  Object.assign(recruitmentData.collection,{ownedCats:['orange','black','british'],highestMainLevelCleared:8,freeTickets:tickets,duplicateMarks:2});
  recruitmentData.firstRecruitmentTicketGranted=true;
  const dailyData=emptyDailyData();
  if(ready)dailyData.relay={deal:0,colors:[1,0]};
  return {...parseProgress(undefined,{},'off',100),currentLevel:9,unlockedLevel:9,tutorialDone:true,recruitmentData,dailyData};
 }
 const open=(p:Progress,date='2026-11-23')=>boot(p,false,{},()=>date,'craft');
 const balance=(t:ReturnType<typeof boot>)=>t.app.state().collection!.draw_tickets;
 const relay=(p:Progress)=>parseDailyData(p.dailyData).relay;
 it.each([665,720])('每日结算连点接力不直接用券，停下后点开盘才扣一张，屏高 %i',height=>{
  const t=open(setup(2,false));
  t.app.resize(360,height,8,8);
  t.app.activate('windmill-open');t.clear();
  const entry=t.app.state().controls.find(c=>c.id==='relay-next')!;
  const x=entry.x+entry.w/2,y=entry.y+entry.h/2;
  function tap(dx=0){t.app.pointerDown(1,x+dx,y);t.app.pointerUp(1,x+dx,y);}
  tap();
  const charge=t.app.state().controls.find(c=>c.id==='relay-start')!;
  const overlap=y>charge.y&&y<charge.y+charge.h;
  // 短屏的概率入口移到开盘旁边。常规屏仍有两个入口重叠的情形，需防穿透。
  expect(overlap).toBe(height===720);
  t.tick(120);tap(4);
  expect(t.app.state().screen).toBe('recruitment');
  expect(relay(t.durable())!.run).toBeUndefined();
  expect(balance(t)).toBe(2);
  t.tick(500);
  if(overlap)tap();
  else{
   tap();expect(balance(t)).toBe(2);
   const cx=charge.x+charge.w/2,cy=charge.y+charge.h/2;
   t.app.pointerDown(1,cx,cy);t.app.pointerUp(1,cx,cy);
  }
  expect(t.app.state().screen).toBe('playing');
  expect(balance(t)).toBe(1);
 });
 it('从第二包去攒券，回来仍选中原来的包，换到下一副才重置',()=>{
  const t=open(setup(0));
  t.app.activate('recruitment');t.app.activate('relay-pick-1');
  t.app.activate('daily-ticket');t.app.activate('daily-home');t.app.activate('recruitment');
  expect(t.app.state().controls.find(c=>c.id==='relay-pick-1')?.pressed).toBe(true);
 });
 it('只有奖池集齐后才替换招募入口，旧档从免费盘获得两种真纸包，预览、返回和看概率不扣券',()=>{
  const t=open(setup(2,false));
  t.app.activate('recruitment');t.tick();
  expect(t.app.state().controls.map(c=>c.id)).not.toContain('ticket-draw');
  t.app.activate('relay-start');expect(balance(t)).toBe(2);
  t.app.activate('windmill-start');t.clear();
  expect(t.app.state().screen).toBe('win');
  const offered=relay(t.durable())!;
  expect(new Set(offered.colors).size).toBe(2);
  expect(offered.run).toBeUndefined();
  t.app.activate('relay-next');t.app.activate('relay-pick-1');t.tick();
  t.app.activate('recruitment-probability');t.app.activate('recruitment');
  expect(t.app.state().controls.find(c=>c.id==='relay-pick-1')?.pressed).toBe(true);
  t.app.activate('cats');
  expect(t.app.state().screen).toBe('home');expect(balance(t)).toBe(2);
  const none=open(setup(0));none.app.activate('recruitment');none.app.activate('relay-start');none.tick();
  expect(none.app.state().screen).toBe('recruitment');
  none.app.activate('daily-ticket');expect(none.app.state().screen).toBe('daily-ticket');
 });
 it.each([0,1] as const)('选包 %i 后开局扣一券，连点、重开、退出、跨天恢复和过关不再扣',choice=>{
  const t=open(setup(1));
  t.app.activate('recruitment');t.app.activate('relay-pick-'+choice);
  t.app.activate('relay-start');t.app.activate('relay-start');t.tick();
  const s=t.app.state(),paper=choice===0?'m10-11':'m10-2';
  expect(s.mainTray!.tray.map(id=>s.ribbons.find(r=>r.id===id)!.color)).toEqual(choice===0?[1,1]:[0,0]);
  expect(s.mainTray!.canUndo).toBe(false);
  expect(s.collection!.duplicateMarks).toBe(2);expect(balance(t)).toBe(0);
  const started=relay(t.durable())!.run!;
  expect(started.choice).toBe(choice);
  t.tap(paper);t.tick();
  t.app.activate('pause');t.app.activate('restart');t.tick();
  expect(t.app.state().removed).toHaveLength(2);
  expect(relay(t.durable())!.run).toEqual(started);
  t.tap(paper);t.tick();t.app.activate('exit');
  const cold=open(t.durable(),'2026-11-26');
  cold.app.activate('recruitment');cold.tick();cold.app.activate('relay-pick-'+(1-choice));cold.app.activate('relay-start');
  expect(cold.app.state().removed).toContain(paper);expect(balance(cold)).toBe(0);
  const {board,level}=replayRelay(relay(t.durable())!);
  const route=createStorageSolver(level).solve(board.removed,7)!;
  for(const key of route){cold.tap(key);cold.tick(750);}
  cold.tick(1600);expect(cold.app.state().screen).toBe('win');
  expect(relay(cold.durable())).toMatchObject({deal:1});
  expect(relay(cold.durable())!.run).toBeUndefined();
  expect(parseDailyData(cold.durable().dailyData)).toMatchObject({accepted:[],pending:[],featuredRecords:{},active:null});
  expect(cold.durable().bests).toEqual({});
  cold.app.activate('relay-next');expect(cold.app.state().screen).toBe('recruitment');
  expect(cold.app.state().controls.find(c=>c.id==='relay-pick-0')?.pressed).toBe(true);
  expect(balance(cold)).toBe(0);
 });
 it('接力先选错、后来又成包，满架能看最初那一手，但不能回滚纸包或重扣券',()=>{
  const t=open(setup(1));
  t.app.activate('recruitment');t.app.activate('relay-start');
  const opening=t.app.state().mainTray!.tray;
  expect(opening).toHaveLength(2);
  for(const n of [8,7,6,10,11,2,4,1]){t.tap('m10-'+n);t.tick();}
  const full=t.app.state(),saved=structuredClone(relay(t.durable()));
  expect(full.screen).toBe('deadlock');
  expect(full.mainTray!.tray).toHaveLength(7);
  expect(full.controls.find(c=>c.id==='inspect')?.label).toBe('看刚才');
  expect(full.controls.find(c=>c.id==='undo')?.label).toBe('撤回一步');
  t.app.activate('inspect');t.tick();
  expect(t.texts).toContain('停表 · 8 步前');
  expect(t.texts).toContain('2 / 7');
  expect(t.texts).toContain('收好 0 包');
  expect(t.texts).toContain(playWords.afterTake(relayCopy.pastPack));
  expect(t.app.state().controls.map(c=>c.id)).toEqual(['compare','close-inspect']);
  t.app.activate('compare');t.tick(60000);
  expect(t.texts).toContain('放满了');
  expect(t.texts).toContain('收好 1 包');
  expect(t.app.state().mainTray!.tray).toHaveLength(7);
  t.app.activate('close-inspect');t.tick();
  expect(t.app.state().screen).toBe('deadlock');
  expect(relay(t.durable())).toEqual(saved);
  t.app.activate('restart');t.tick();
  expect(t.app.state().mainTray!.tray).toEqual(opening);
  expect(balance(t)).toBe(0);
 });
 it('主线、接力、免费每日三局并存，满架重试和超时重试沿用同一张券',()=>{
  const t=open(setup(2));
  t.app.activate('start');const pick=t.app.state().available[0];t.tap(pick);t.tick();t.app.activate('exit');
  const main=structuredClone(t.durable().mainTray);
  t.app.activate('windmill-open');t.tap(t.app.state().available[0]);t.tick();t.app.activate('exit');
  const free=parseDailyData(t.durable().dailyData).active;
  t.app.activate('recruitment');t.app.activate('relay-start');
  t.tap('m10-2');t.tick();
  for(let i=0;i<9&&t.app.state().screen==='playing';i++){t.tap(t.app.state().available[0]);t.tick();}
  expect(t.app.state().screen).toBe('deadlock');
  expect(t.texts).toContain(relayCopy.retry);
  t.app.activate('restart');t.tick();
  expect(t.app.state().mainTray!.tray).toHaveLength(2);
  t.tick(120000);expect(t.app.state().screen).toBe('timeout');
  expect(t.texts).toContain(relayCopy.retry);
  t.app.activate('restart');expect(t.app.state().screen).toBe('playing');
  expect(balance(t)).toBe(1);
  t.tap('m10-11');t.tick();t.app.activate('exit');
  const paid=relay(t.durable());
  t.app.activate('windmill-open');expect(t.app.state().removed).toHaveLength(1);
  expect(parseDailyData(t.durable().dailyData).active).toEqual(free);
  t.clear();expect(relay(t.durable())).toEqual(paid);
  expect(t.durable().mainTray).toEqual(main);
  t.app.activate('relay-next');t.app.activate('relay-start');expect(t.app.state().removed).toContain('m10-11');
  t.clear();expect(t.durable().mainTray).toEqual(main);
  expect(balance(t)).toBe(1);
 });
 it('开局落盘失败不扣券，重试成功后仍可在旧档续玩',()=>{
  const t=open(setup(1));
  t.app.activate('recruitment');
  let rejected:Progress|undefined;
  t.allow(next=>{if(!relay(next)?.run)return true;rejected=next;return false;});
  t.app.activate('relay-start');t.tick();
  expect(rejected!.recruitmentData).toMatchObject({collection:{freeTickets:0}});
  expect(relay(rejected!)!.run).toBeDefined();
  expect(t.durable().recruitmentData).toMatchObject({collection:{freeTickets:1}});
  expect(relay(t.durable())!.run).toBeUndefined();
  expect(t.app.state().screen).toBe('recruitment');expect(balance(t)).toBe(1);
  expect(t.texts).toContain(playWords.saveError);
  t.allow(true);t.app.activate('relay-start');expect(balance(t)).toBe(0);
  expect(relay(t.durable())!.run).toBeDefined();
 });
});
describe('第 19 关连续成包',()=>{
 it.each([
  {kind:'tidy',route:[17,24,27,29,8,26,30,1,28,18,19,21,25,22,23,11,9,20,10,12,14,16,13,4,15,2,3,7,5,6],peak:4},
  {kind:'streak',route:[17,1,24,8,25,26,30,27,28,29,18,19,9,20,12,21,22,23,10,11,13,14,2,15,16,3,4,5,6,7],peak:7},
 ] as const)('同分走法的结算认出 $kind，保留用格纪录，不给连收玩家下发省格目标',({kind,route,peak})=>{
  const t=boot({...parseProgress(undefined,{},'on',100),currentLevel:19,unlockedLevel:19,tutorialDone:true});
  t.app.activate('start');
  for(const n of route){t.tap('sb19-'+n);t.tick(450);}
  t.tick(1200);
  expect(t.app.state()).toMatchObject({screen:'win',score:46500});
  expect(t.texts).toContain(clearCopy.moments[kind]);
  expect(t.texts).toContain(kind==='tidy'?clearCopy.tidyLine(peak):clearCopy.catchLines.streak);
  expect((t.durable().mainTray as MainTrayData).bestSevenSlots?.[19]).toBe(peak);
  expect(t.app.state().controls.find(c=>c.id==='replay')?.label).toBe('再卷一遍');
  t.app.activate('replay');
  expect(t.app.state().screen).toBe('playing');
  expect((t.durable().mainTray as MainTrayData).current?.slotTarget).toBeUndefined();
 });
 function ready(motion:boolean){
  const t=boot({...parseProgress(undefined,{},'on',100),currentLevel:19,unlockedLevel:19,tutorialDone:true},motion);
  t.app.activate('start');
  for(const n of [17,1,24,25,27,28,29,26,30]){t.tap('sb19-'+n);t.tick(1400);}
  expect(t.app.state().mainTray!.tray).toHaveLength(6);
  t.play.mockClear();return t;
 }
 it('快点随手起拍，停手后重新起音，快慢两种卷法结算一致',()=>{
  const play=(gap:number)=>{
   const t=ready(true);
   for(const n of [18,19,8]){t.tap('sb19-'+n);t.tick(gap);}
   t.tick(1700);
   const notes=t.play.mock.calls.filter(([kind])=>kind==='roll').map(([,pitch])=>pitch);
   const {score,mainTray}=t.app.state();
   expect(mainTray!.tray).toHaveLength(0);
   return {notes,score};
  };
  const fast=play(180),slow=play(1400);
  expect(fast.notes).toEqual([1,2,3]);
  expect(slow.notes).toEqual([1,1,1]);
  expect(fast.score).toBe(slow.score);
 });
 function pitches(t:ReturnType<typeof boot>){return t.play.mock.calls.filter(([kind])=>kind==='tie').map(([,pitch])=>pitch);}
 it.each([true,false])('慢慢想也能依次听到三次扎带，纸签与猫同步回应，动态 %s',motion=>{
  const t=ready(motion);
  for(const [i,n] of [18,19,8].entries()){
   t.tap('sb19-'+n);t.tick(950);
   const tag=i?playWords.streakTag(i+1):playWords.openedTag;
   expect(t.texts).toContain(tag);
   expect(t.texts).toContain(playWords.tray(4-2*i,7));
   if(i)expect(t.texts).toContain(i===1?playWords.doubleCatch:playWords.tripleCatch);
   t.tick(3000);expect(t.texts).not.toContain(tag);
  }
  expect(pitches(t)).toEqual([3,4,6]);
  expect(t.play.mock.calls.filter(([kind])=>kind==='rescue')).toHaveLength(1);
 });
 it('快速连点立即记账，显示的空格按每包扎带进度依次腾出',()=>{
  const t=ready(true);
  for(const n of [18,19,8])t.tap('sb19-'+n);
  expect(t.app.state().mainTray).toMatchObject({tray:[],packed:4});
  t.tick(920);expect(t.texts).toContain(playWords.tray(4,7));
  t.tick(420);expect(t.texts).toContain(playWords.tray(2,7));expect(t.texts).toContain(playWords.streakTag(2));
  t.tick(430);expect(t.texts).toContain(playWords.tray(0,7));expect(t.texts).toContain(playWords.streakTag(3));
  expect(pitches(t)).toEqual([3,4,6]);
 });
 it('写入失败不抢播，重开存档和中间收散卷都从首包起算',()=>{
  const t=ready(false);
  t.tap('sb19-18');t.tick(1200);
  const cold=boot(t.durable());cold.app.activate('start');
  cold.tap('sb19-19');cold.tick(100);expect(pitches(cold)).toEqual([3]);
  t.allow(false);t.tap('sb19-19');t.tick(100);expect(pitches(t)).toEqual([3]);
  t.allow(true);t.tap('sb19-19');t.tick(100);expect(pitches(t)).toEqual([3,4]);
  t.tap('sb19-9');t.tick(100);t.tap('sb19-8');t.tick(100);
  expect(pitches(t)).toEqual([3,4,3]);expect(t.texts).not.toContain(playWords.streakTag(3));
 });
 it('误点被压的纸会中断连收，不会冲掉已经在途的包',()=>{
  const t=ready(true);
  t.tap('sb19-18');t.tap('sb19-16');expect(t.app.state().feedback.blocked).toBeTruthy();
  t.tap('sb19-19');t.tick(950);t.tick(500);
  expect(pitches(t)).toEqual([3,3]);expect(t.texts).not.toContain(playWords.streakTag(2));
 });
 it.each([true,false])('第 38 关整夹同取两包，减少动态时合并声音并保留末格反馈，动态 %s',motion=>{
  const t=boot({...parseProgress(undefined,{},'on',100),currentLevel:38,unlockedLevel:38,tutorialDone:true},motion);
  t.app.activate('start');
  for(const n of [32,35,38,37,36,39]){t.tap('sb38-'+n);t.tick(1200);}
  t.play.mockClear();t.tap('sb38-30');t.tick(950);if(motion)t.tick(500);
  expect(t.app.state().mainTray).toMatchObject({packed:2});
  expect(t.texts).toContain(playWords.streakTag(2));
  expect(pitches(t)).toEqual(motion?[3,4]:[4]);
  expect(t.play.mock.calls.filter(([kind])=>kind==='rescue')).toHaveLength(1);
 });
});
describe('第 4 关两条红纸的分叉',()=>{
 function fork(motion:boolean,assistAd?:ProductHost['assistAd']){
  const t=boot({...parseProgress(undefined,{1:600,2:600,3:600},'off',100),currentLevel:4,unlockedLevel:4,tutorialDone:true},motion,{},undefined,undefined,assistAd);
  t.app.activate('start');
  for(const n of [17,16,20,15,21,14,8,19,13,12,5,18,11,10]){t.tap('sb4-'+n);t.tick(1200);}
  expect(t.app.state().mainTray!.tray).toHaveLength(5);
  return t;
 }
 it.each([true,false])('满架后能看盘、退回最近可解位置，另选红纸后收绿包（动效 %s）',motion=>{
  const t=fork(motion),choice=t.app.state();
  t.tap('sb4-9');t.tick(1200);
  expect(t.texts).toContain(playWords.lastNoMatch);
  expect(t.app.state().screen).toBe('playing');
  t.tap('sb4-7');t.tick(1200);
  const full=t.app.state(),saved=structuredClone(t.durable().mainTray);
  expect(full).toMatchObject({screen:'deadlock',timerRunning:false});
  expect(full.controls.find(c=>c.primary)).toMatchObject({id:'undo',label:playWords.rewind(2)});
  expect(t.texts).toContain(playWords.reviewCause(playWords.chosenPaper('朱橘',playWords.above),playWords.short(1)));
  t.app.activate('inspect');t.tick(5000);
  expect(t.app.state().controls.map(c=>c.id)).toEqual(['compare','close-inspect']);
  expect(t.texts).not.toContain(playWords.deadlock);
  expect(t.texts).toEqual(expect.arrayContaining([playWords.earlier(2),playWords.tray(5,7),playWords.reviewedPaper,playWords.afterTake(playWords.short(1))]));
  expect(t.texts).not.toContain(playWords.full);
  expect(t.app.state().mainTray!.tray).toEqual(full.mainTray!.tray);
  t.tap('sb4-6');expect(t.app.state().removed).toEqual(full.removed);
  t.app.activate('undo');expect(t.app.state().mainTray!.assist).toBeUndefined();
  t.app.activate('compare');t.tick(3000);
  expect(t.texts).toEqual(expect.arrayContaining([playWords.now,playWords.full,playWords.review]));
  expect(t.texts).not.toContain(playWords.reviewedPaper);
  t.app.activate('compare');t.tick(3000);
  expect(t.texts).toContain(playWords.earlier(2));
  expect(t.app.state()).toMatchObject({score:full.score,remainingMs:full.remainingMs,timerRunning:false,removed:full.removed});
  expect(t.durable().mainTray).toEqual(saved);
  t.app.activate('close-inspect');t.app.activate('undo');t.tick(0);
  expect(t.texts).toContain(playWords.rewindTitle(2));
  expect(t.texts).toContain(playWords.returnSlots(2));
  t.allow(false);t.app.activate('assist-confirm');
  expect(t.durable().mainTray).toEqual(saved);
  expect(t.app.state().removed).toEqual(full.removed);
  t.allow(true);t.app.activate('assist-confirm');
  expect(t.app.state()).toMatchObject({screen:'playing',remainingMs:full.remainingMs,score:choice.score,mainTray:{tray:choice.mainTray!.tray,packed:3}});
  const run=(t.durable().mainTray as MainTrayData).current!;
  expect(run.usedUndo).toBe(true);
  expect(run.events.slice(-2)).toEqual([{kind:'undo'},{kind:'undo'}]);
  const resume=t.durable();
  t.tick(100);expect(t.texts).toContain(playWords.keepSlot(2));
  expect(t.app.state().hint.target).toBeUndefined();
  t.tap('sb4-7');t.tick(100);expect(t.texts).not.toContain(playWords.keepSlot(2));
  const cold=boot(resume,motion);cold.app.activate('start');
  expect(new Set(cold.app.state().removed)).toEqual(new Set(choice.removed));
  cold.tap('sb4-7');cold.tick(1200);
  expect(cold.texts).not.toContain(playWords.lastNoMatch);
  cold.tap('sb4-6');cold.tick(0);
  if(motion)expect(cold.texts).not.toContain(playWords.openedTag);
  cold.tick(950);
  expect(cold.app.state().mainTray!.tray).toHaveLength(4);
  expect(cold.texts).toContain(playWords.openedTag);
  cold.tick(1400);expect(cold.texts).not.toContain(playWords.openedTag);
  cold.clear();expect(cold.app.state().screen).toBe('win');
 });
 it('一次退两步只算一次辅助，第二次看完视频才一起生效',async()=>{
  const show=vi.fn().mockResolvedValueOnce('dismissed').mockResolvedValueOnce('rewarded');
  const t=fork(false,{mode:'rewarded',show});
  const fail=()=>{t.tap('sb4-9');t.tap('sb4-7');t.app.activate('undo');t.app.activate('assist-confirm');};
  fail();expect(show).not.toHaveBeenCalled();
  expect(t.app.state().mainTray!.tray).toHaveLength(5);
  fail();t.app.activate('assist-confirm');await Promise.resolve();
  expect(show).toHaveBeenCalledTimes(1);
  expect(t.app.state().mainTray!.tray).toHaveLength(7);
  t.app.activate('assist-confirm');await Promise.resolve();
  expect(show).toHaveBeenCalledTimes(2);
  expect(t.app.state().mainTray!.tray).toHaveLength(5);
 });
});
it('第 44 关还能先凑一包时，回看只说后来实际卷了什么',()=>{
 const attempt=()=>{
  const t=boot({...parseProgress(undefined,{},'off',100),currentLevel:44,unlockedLevel:44,tutorialDone:true});
  t.app.activate('start');
  for(const i of [39,37,35,33,38,36,29,27,30,34,25,23,20,21])t.tap('sb44-'+i);
  return t;
 };
 const t=attempt();
 t.tap('sb44-19');t.tick(0);
 expect(t.app.state().screen).toBe('deadlock');
 t.app.activate('inspect');t.tick(0);
 expect(t.texts).toEqual(expect.arrayContaining([playWords.earlier(3),playWords.afterTake(playWords.usedSlots(2))]));
 expect(t.texts).not.toContain(playWords.afterTake(playWords.short(2)));
 const other=attempt();
 other.tap('sb44-32');
 expect(other.app.state().mainTray!.packed).toBe(4);
 expect(other.app.state().mainTray!.tray).toHaveLength(4);
});
it('第 26 关退一夹保留五卷，不把刚塞满纸架的夹子当作提示',()=>{
 const t=boot({...parseProgress(undefined,{},'off',100),currentLevel:26,unlockedLevel:26,tutorialDone:true});
 t.app.activate('start');
 for(const i of [32,33,31,27,26])t.tap('sb26-'+i);
 const before=t.app.state();
 t.tap('sb26-30');
 expect(t.app.state().screen).toBe('deadlock');
 expect(t.app.state().controls.find(c=>c.primary)?.label).toBe(playWords.undo);
 t.app.activate('inspect');t.tick(0);
 expect(t.texts).toEqual(expect.arrayContaining([playWords.earlier(1),playWords.tray(5,7),playWords.reviewedClip,playWords.afterTake(playWords.noRoom)]));
 t.app.activate('close-inspect');
 t.app.activate('undo');t.tick(0);
 expect(t.texts).toContain(playWords.undoClipTitle);
 expect(t.texts).toContain(playWords.returnSlots(2));
 t.app.activate('assist-confirm');
 const state=t.app.state();
 expect(state.mainTray!.tray).toEqual(before.mainTray!.tray);
 expect(state.removed).toHaveLength(5);
 expect(state.hint.target).toBeUndefined();
});
it.each([
 {revision:2, steps:[26,22,27,24,23,25,21,20,14,19,18,17,12,11,13,6,7,16,10]},
 {revision:3, steps:[23,24,25,26,27,21,20,14,19,13,18,12,17,7,11,6,22,16,10]},
] as const)('第 14 关第 $revision 版退到上次打包仍然无解，不推荐白花一次撤回',({revision,steps})=>{
 const progress={...parseProgress(undefined,{},'off',100),currentLevel:14,unlockedLevel:14,tutorialDone:true};
 const fresh=boot(progress);fresh.app.activate('start');
 const saved=fresh.durable(),run=(saved.mainTray as MainTrayData).current!;
 run.campaignPalette=revision;
 run.events=[{kind:'take',id:'sb14-'+steps[0]}];
 const t=boot(saved);
 t.app.activate('start');
 expect(t.app.state().ribbons).toEqual(campaignRounds(14,8,true,revision)[0].ribbons);
 for(const i of steps.slice(1))t.tap('sb14-'+i);
 const full=t.app.state();
 expect(full.screen).toBe('deadlock');
 expect(full.controls.some(c=>c.id==='undo')).toBe(false);
 expect(['expand','shuffle']).toContain(full.controls.find(c=>c.primary)?.id);
 t.tick(0);expect(t.texts).toContain(playWords.pastPack);
 t.app.activate('inspect');t.tick(0);
 expect(t.app.state().controls.map(c=>c.id)).toEqual(['close-inspect']);
 expect(t.texts).toContain(playWords.full);
 expect(t.texts).not.toContain(playWords.reviewedPaper);
});
it('第81关六色旧局与七色新局分别按开局配色续盘',()=>{
 const progress={...parseProgress(undefined,{},'off',100),currentLevel:81,unlockedLevel:81,tutorialDone:true};
 const fresh=boot(progress);fresh.app.activate('start');fresh.tap('sb81-46');fresh.tick();
 const saved=fresh.durable();
 for(const deal of [6,7,8] as const){
  const copy=structuredClone(saved),run=(copy.mainTray as MainTrayData).current!;
  expect(run.palette81).toBeUndefined();
  delete run.campaignPalette;
  if(deal===6)delete run.palette81;else run.palette81=deal;
  const cold=boot(copy);cold.app.activate('start');
  const live=cold.app.state();
  expect(live.removed).toEqual(['sb81-46']);
  expect(new Set(live.ribbons.map(r=>r.color)).size).toBe(deal===6?6:7);
  expect(live.ribbons).toEqual(campaignRounds(81,deal)[0].ribbons);
 }
});
it('跨版本续玩保留开局配色和架上纸卷，新开关卡使用百关新版', () => {
 const progress={...parseProgress(undefined,{},'off',100),currentLevel:23,unlockedLevel:23,tutorialDone:true};
 const fresh=boot(progress);fresh.app.activate('start');
 const first=fresh.app.state().available[0];fresh.tap(first);fresh.tick();
 const saved=fresh.durable();
 for(const current of [true,false]){
  const copy=structuredClone(saved),run=(copy.mainTray as MainTrayData).current!;
  expect(run.campaignPalette).toBe(2);
  if(!current)delete run.campaignPalette;
  const cold=boot(copy);cold.app.activate('start');
  const s=cold.app.state();
  expect(s.ribbons).toEqual(campaignRounds(23,8,current)[0].ribbons);
  expect(s.removed).toContain(first);
  expect(s.mainTray?.tray).toContain(first);
 }
});
it('改过分叉的关卡，上一版进行中的纸架继续使用开局配色', () => {
 const progress={...parseProgress(undefined,{},'off',100),currentLevel:99,unlockedLevel:99,tutorialDone:true};
 const fresh=boot(progress);fresh.app.activate('start');
 const first=fresh.app.state().available[0];fresh.tap(first);fresh.tick();
 const saved=fresh.durable(),run=(saved.mainTray as MainTrayData).current!;
 run.campaignPalette=1;
 const cold=boot(saved);cold.app.activate('start');
 expect(cold.app.state().ribbons).toEqual(campaignRounds(99,8,true,1)[0].ribbons);
 expect(cold.app.state().mainTray?.tray).toContain(first);
 expect(cold.app.state().ribbons).not.toEqual(fresh.app.state().ribbons);
});
it('一关一盘新主线中途跨后台续玩，最终清盘结算',()=>{
 const t=boot();t.app.activate('start');t.takeFirstPack(600);
 const midway=t.durable(),run=(midway.mainTray as MainTrayData).current!;
 expect(run).toMatchObject({level:1,roundIndex:0});
 expect(t.app.state()).toMatchObject({screen:'playing',progress:{unlockedLevel:1},mainTray:{packed:1}});
 const cold=boot(midway);cold.app.activate('start');
 const board=campaignRounds(1)[0];
 expect(cold.app.state().ribbons).toEqual(board.ribbons);
 expect(cold.app.state().elapsedMs).toBe(run.elapsedMs);
 cold.clear();
 expect(cold.app.state()).toMatchObject({screen:'win',progress:{unlockedLevel:2}});
 expect(cold.app.state().score).toBeGreaterThan(t.app.state().score);
});
it('正式百关版图鉴显示银豆可首通获得，结算可带银豆去屋顶',()=>{
 const progress={...parseProgress(undefined,{},'off',100),currentLevel:100,unlockedLevel:100,tutorialDone:true};
 const t=boot(progress);
 t.app.activate('cats');t.app.activate('cats-next');t.tick();
 expect(t.texts).toContain(collectionCopy.unlock(100));
 t.app.activate('collection-home');t.app.activate('start');
 expect(t.app.state().level).toBe(100);
 t.clear();
 t.tick(1200);
 expect(t.app.state().collection!.cats.find(c=>c.id==='american')?.status).toBe('owned');
 expect(t.app.state().controls.find(c=>c.id==='roof-table')?.label).toBe('带银豆去屋顶');
 t.app.activate('roof-table');
 expect(t.durable().companionCat).toBe('american');
 const cold=boot(t.durable());
 expect(cold.app.state().companionCat).toBe('american');
});
describe('每日风车试玩',()=>{
 it('风车桌跟着已选的猫，预告不提前开盘，跨日改为今天的真实目标',()=>{
  let day='2026-12-12';
  const pool=emptyRecruitmentData(CAT_COLLECTION_V2);
  pool.collection.ownedCats=CAT_COLLECTION_V2.cats.map(cat=>cat.id);
  pool.collection.highestMainLevelCleared=100;
  const key=(date:string)=>featuredRecordKey(featuredTrayQuestion(date,WINDMILL_TRAY_LIST_VERSION));
  const leaves=['2026-11-23','2026-11-24','2026-11-25'].map((day,color)=>({day,color}));
  const featuredRecords=Object.fromEntries([...leaves.map(l=>l.day),day].map(d=>[key(d),1200]));
  const dailyData={...emptyDailyData(),featuredRecords,featuredCraftGoals:{[key(day)]:true}};
  const progress={...parseProgress(undefined,{100:1200},'off',100),recruitmentData:pool,companionCat:'american',dailyData};
  const t=boot({...progress,windmillData:{version:1,leaves,placed:true}},false,{},()=>day,'craft');
  t.app.activate('windmill-open');t.tick();
  expect(t.app.state().screen).toBe('windmill');
  expect(t.texts).toContain('银豆');
  expect(t.texts).toContain('明天起手 2 对 · 8 卷内收两包');
  expect(t.app.state().daily?.canResume).toBe(false);
  expect(t.app.state().daily?.question.questionDate).toBe(day);
  day='2026-12-13';t.tick();
  expect(t.texts).toContain('今天起手 2 对 · 8 卷内收两包');
  t.app.activate('windmill-home');t.app.activate('windmill-open');t.tick();
  expect(t.app.state().daily?.question).toEqual(featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION));
  expect(t.texts).toContain('8 卷内收两包');
 });
 it.each([['2026-11-23',1],['2026-11-25',2]] as const)('%s 等第 %i 包扎好才显示实际耗卷', (day,target)=>{
  const t=boot(undefined,true,{},()=>day,'craft');
  t.app.activate('windmill-open');
  const level=featuredTrayLevel(featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION));
  for(const id of createStorageSolver(level).solve()!){
   t.tap(id);t.tick(0);
   const s=t.app.state();
   const label=(target===1?windmillCopy.firstPackResult:windmillCopy.secondPackResult)(s.removed.length);
   expect(t.texts).not.toContain(label);
   t.tick(1350);
   if(s.mainTray!.packed===target){expect(t.texts).toContain(label);return;}
  }
  throw Error('未完成目标纸包');
 });
 it('只有仍能招募猫咪的玩家才会看到每日结算的招募券入口',()=>{
  for(const owned of [['orange'],['orange','black'],['orange','black','british']] as const){
   const pool=emptyRecruitmentData(CAT_COLLECTION_V2);
   pool.collection.ownedCats=[...owned];
   pool.collection.highestMainLevelCleared=owned.length===1?0:8;
   pool.firstRecruitmentTicketGranted=owned.length>1;
   pool.collection.freeTickets=2;
   const progress={...parseProgress(undefined,{},'off',100),recruitmentData:pool};
   const t=boot(progress,false,{},()=> '2026-11-23','craft');
   t.app.activate('windmill-open');t.clear();
   expect(t.app.state().screen).toBe('win');
   const links=t.app.state().controls.map(c=>c.id);
   expect(links.includes('daily-ticket')).toBe(owned.length===2);
   expect(links).toContain('windmill-finish');
   expect(t.app.state().collection!.draw_tickets).toBe(2);
  }
 });
 it('每日满架且撤回一步仍无解时，优先显示能接着玩的操作',()=>{
  const t=boot(undefined,false,{},()=> '2026-11-23','craft');
  t.app.activate('windmill-open');
  for(const n of [7,9,4,1,3,13,11]){t.tap(`m17-${n}`);t.tick(500);}
  expect(t.app.state().screen).toBe('deadlock');
  expect(t.app.state().controls.find(control=>control.primary)?.id).toBe('expand');
  expect(t.app.state().controls.some(control=>control.id==='undo')).toBe(true);
  t.app.activate('expand');t.app.activate('assist-confirm');
  const level=featuredTrayLevel(featuredTrayQuestion('2026-11-23',WINDMILL_TRAY_LIST_VERSION));
  for(const id of createStorageSolver(level).solve(t.app.state().removed,8)!){t.tap(id);t.tick(1200);}
  t.tick(1600);
  expect(t.app.state().screen).toBe('win');
  expect(t.app.state().controls.some(control=>control.id==='windmill-finish')).toBe(true);
 });
 it('同一盘重玩保留最佳无辅助走法，较差或有辅助的清盘不覆盖',()=>{
  const day='2026-11-25',key=featuredRecordKey(featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION));
  const open=(progress?:Progress)=>boot(progress,false,{},()=>day,'craft');
  let t=open();
  const run=(order:number[])=>{
   for(const n of [4,1,2,8,11,9,15,7,...order,14,13,3,10,5]){t.tap(`m8-${n}`);t.tick(500);}
   t.tick(1600);expect(t.app.state().screen).toBe('win');
  };
  const best=()=>parseDailyData(t.durable().dailyData).featuredCraftBests?.[key];
  t.app.activate('windmill-open');run([12,6]);
  expect(best()).toBe(10);expect(t.texts).toContain('离目标差 1 卷');
  t.app.activate('windmill-finish');
  t.app.activate(t.app.state().controls.find(c=>c.id.startsWith('windmill-color-'))!.id);
  t=open(parseProgress(t.durable(),undefined,'off',100));
  t.app.activate('windmill-open');expect(t.app.state().screen).toBe('playing');
  t.app.activate('expand');t.app.activate('assist-confirm');run([6,12]);expect(best()).toBe(10);
  t.app.activate('replay');run([6,12]);
  expect(best()).toBe(9);expect(t.texts).toContain('刷新今日最好');
  t.app.activate('replay');run([12,6]);expect(best()).toBe(9);
  t=open(parseProgress(t.durable(),undefined,'off',100));
  t.app.activate('windmill-open');expect(t.app.state().screen).toBe('playing');
 });
 it('仅通关给纸，跨日各贴一片，拒写可重试，漏日和刷新保留原盘或作品',()=>{
  let day='2026-11-23';
  const open=(progress?:Progress)=>boot(progress,false,{},()=>day,'craft');
  let t=open();
  t.app.activate('start');
  const mainRoll=t.app.state().available[0];t.tap(mainRoll);t.tick();t.app.pause();t.app.activate('home');
  const main=t.durable().mainTray;
  t.app.activate('windmill-open');
  t.tick(0);expect(t.texts).toContain('先凑同色，三卷成一包。');
  expect(t.app.state().levelLabel).toBe('今日风车 · 第 1 片');
  const dailyRoll=t.app.state().available[0];t.tap(dailyRoll);t.tick();t.app.pause();t.app.activate('home');
  t=open(parseProgress(t.durable(),undefined,'off',100));t.app.activate('windmill-open');
  expect(t.app.state().removed).toEqual([dailyRoll]);
  expect(t.app.state().controls.some(c=>c.id.startsWith('windmill-color-'))).toBe(false);
  t.clear();expect(t.app.state().screen).toBe('win');t.app.activate('windmill-finish');
  const color=t.app.state().controls.find(c=>c.id.startsWith('windmill-color-'))!.id;
  t.allow(false);t.app.activate(color);t.tick(0);expect(t.texts).toContain('刚才没保存下来，再试一次。');
  expect(t.durable().windmillData).toBeUndefined();
  t=open(parseProgress(t.durable(),undefined,'off',100));t.app.activate('windmill-open');t.app.activate(color);t.app.activate(color);
  expect(t.durable().windmillData).toEqual({version:1,leaves:[{day,color:Number(color.at(-1))}],placed:false});
  t.app.activate('windmill-start');expect(t.app.state().levelLabel).toBe('今日风车 · 重玩');
  t.clear();expect(t.app.state().controls.some(c=>c.id==='windmill-finish')).toBe(false);
  t.tick();expect(t.texts).toContain(windmillCopy.replayTitle);
  t.app.activate('daily-home');
  for(day of ['2026-11-25','2026-11-26']){
   t.app.activate('windmill-open');
   const leaf=day==='2026-11-25'?2:3;
   expect(t.app.state().levelLabel).toBe(`今日风车 · 第 ${leaf} 片`);
   t.clear();t.tick();expect(t.texts).toContain(windmillCopy.leafReady(leaf));t.app.activate('windmill-finish');
   t.app.activate(t.app.state().controls.find(c=>c.id.startsWith('windmill-color-'))!.id);
   t.app.activate('windmill-home');
  }
  t.app.activate('windmill-open');t.allow(false);t.app.activate('windmill-place');expect(t.app.state().screen).toBe('windmill');
  t.allow(true);t.app.activate('windmill-place');expect(t.app.state().screen).toBe('memorial');
  expect(t.durable().windmillData).toMatchObject({placed:true,leaves:[{day:'2026-11-23'},{day:'2026-11-25'},{day:'2026-11-26'}]});
  expect(t.durable().mainTray).toEqual(main);
  t=open(parseProgress(t.durable(),undefined,'off',100));t.app.activate('memorial');
  expect(t.app.state().controls.some(c=>c.id==='room-windmill')).toBe(true);
  t.app.activate('room-windmill');t.tick(0);expect(t.texts).toContain('小橘伸爪，轻轻碰了碰。');
  t.app.activate('cats');day='2026-11-27';
  expect(t.app.state().controls.find(c=>c.id==='windmill-open')?.label).toBe('今日巧卷');
  t.app.activate('windmill-open');expect(t.app.state().screen).toBe('playing');
 });
 it('对照组同日同盘且无风车入口，普通版仍使用常规精选',()=>{
  const day=()=> '2026-11-23',craft=boot(undefined,false,{},day,'craft'),control=boot(undefined,false,{},day,'control'),regular=boot(undefined,false,{},day);
  craft.app.activate('windmill-open');
  for(const t of [control,regular]){
   expect(t.app.state().controls.some(c=>c.id==='windmill-open')).toBe(false);
   t.app.activate('daily-ticket');t.app.activate('featured');t.app.activate('featured-start');
  }
  expect(craft.app.state().ribbons).toEqual(control.app.state().ribbons);
  expect(craft.app.state().timeLimitMs).toBe(control.app.state().timeLimitMs);
  expect(regular.app.state().daily?.question.listVersion).toBe('featured-tray-list-v3');
 });
});
describe('统一主线收纳',()=>{
 it('旧百关档在进行中的第 31 关继续单收，重来后进入回形针规则',()=>{
  const old=trayMainLevels.map(beforeClipLevel),basis=parseMainTray(undefined,old);
  const base={...parseProgress(undefined,{},'off',100),currentLevel:31,unlockedLevel:31};
  const [a,b]=trayMainLevels[30].clip!;
  const t=boot({...base,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...basis,current:{level:31,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id:a}],elapsedMs:3600},
  }});
  t.app.activate('start');
  expect(t.app.state().removed).toEqual([a]);
  t.tap(b);
  expect(t.app.state().removed).toEqual([a,b]);
  t.app.pause();t.app.activate('restart');
  const fresh=campaignRounds(31)[0];
  expect(t.app.state().ribbons).toEqual(fresh.ribbons);
  expect(clipPairs(fresh).length).toBeGreaterThan(0);
 });
 const level18=()=>({...parseProgress(undefined,{},'off',20),currentLevel:18,unlockedLevel:18,tutorialDone:true});
 function screenshotRun18():Progress {
  const base=level18();
  return {...base,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,beforeOpeningTrayMainLevels),
   current:{level:18,challengeId:'challenge-1',initialCapacity:7,events:[],elapsedMs:0},
  }};
 }
 it('第 40 关结算接到第 41 关，选关定位到 41–60',()=>{
  const progress={...parseProgress(undefined,{},'off',trayMainLevels.length),currentLevel:40,unlockedLevel:40};
  const t=boot(progress);
  t.app.activate('start');t.clear();
  expect(t.app.state()).toMatchObject({level:40,screen:'win',progress:{unlockedLevel:41}});
  t.app.activate('next');
  expect(t.app.state()).toMatchObject({level:41,screen:'playing',remainingMs:campaignTimeLimitMs(41)});
  t.app.activate('pause');t.app.activate('home');t.app.activate('levels');
  expect(t.app.state().controls.some(c=>c.id==='level-41'&&!c.disabled)).toBe(true);
 });
 it('难度更新前已按下的第15关续用原盘和计时，重来切换到新盘',()=>{
  const level=15,old=beforeDifficultyTrayMainLevels[level-1],fresh=campaignRounds(level)[0];
  const id=createStorageSolver(old).solve()![0],base=level18();
  const t=boot({...base,currentLevel:level,unlockedLevel:level,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,beforeDifficultyTrayMainLevels),
   current:{level,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs:4000},
  }});
  t.app.activate('start');
  expect(t.app.state()).toMatchObject({removed:[id],ribbons:old.ribbons,remainingMs:106000});
  t.app.pause();
  const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({ribbons:old.ribbons,removed:[id]});
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({ribbons:fresh.ribbons,removed:[],remainingMs:campaignTimeLimitMs(level)});
 });
 it('难度加倍前留下的挑战沿用旧配色和时限，重开才切换',()=>{
  const level=23,old=beforeHardeningTrayMainLevels[level-1],fresh=campaignRounds(level)[0];
  const id=createStorageSolver(old).solve()![0],elapsedMs=4200,base=level18();
  const t=boot({...base,currentLevel:level,unlockedLevel:level,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,beforeHardeningTrayMainLevels),
   current:{level,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs},
  }});
  t.app.activate('start');
  expect(t.app.state()).toMatchObject({removed:[id],ribbons:old.ribbons,remainingMs:mainTimeLimitMs(level,false,false,true)-elapsedMs});
  t.app.pause();const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({removed:[id],ribbons:old.ribbons});
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({removed:[],ribbons:fresh.ribbons,remainingMs:campaignTimeLimitMs(level)});
 });
 it('第 6 关改盘后保留已开始的一局，重开使用十五卷',()=>{
  const level=6,id='m6-11',base=level18();
  const t=boot({...base,currentLevel:level,unlockedLevel:level,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,beforeSixthRetuneTrayMainLevels),
   current:{level,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs:3000},
  }});
  t.app.activate('start');
  expect(t.app.state()).toMatchObject({removed:[id],ribbons:beforeSixthRetuneTrayMainLevels[5].ribbons,remainingMs:72000});
  t.app.pause();const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state().removed).toEqual([id]);
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({removed:[],ribbons:campaignRounds(6)[0].ribbons,remainingMs:campaignTimeLimitMs(6)});
 });
 it('第 6 关旧版空盘打开即使用新盘，保留首通与个人纪录',()=>{
  const base=level18(),level=6,bests={5:12000};
  const t=boot({...base,currentLevel:level,unlockedLevel:level,bests,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,beforeSixthRetuneTrayMainLevels),bestTimes:{5:19000},
   current:{level,challengeId:'challenge-1',initialCapacity:7,events:[],elapsedMs:10000},
  }});
  t.app.activate('start');t.app.pause();
  expect(t.app.state()).toMatchObject({level,removed:[],ribbons:trayMainLevels[5].ribbons,remainingMs:75000,progress:{bests,unlockedLevel:level}});
  expect(t.durable().mainTray).toMatchObject({bestTimes:{5:19000},current:{elapsedMs:0}});
 });
 it.each([
  {level:8,deck:beforeCurveRetuneTrayMainLevels,oldLimit:90000},
  {level:81,deck:beforeSixthRetuneTrayMainLevels,oldLimit:60000},
  {level:42,deck:beforeChapterTrayMainLevels,oldLimit:45000},
  {level:81,deck:beforeChapterTrayMainLevels,oldLimit:60000},
 ])('百关调难前第 $level 关保留已卷纸与旧时限，重开启用新设定',({level,deck,oldLimit})=>{
  const original=deck[level-1],id=createStorageSolver(original).solve()![0],base=level18();
  const t=boot({...base,currentLevel:level,unlockedLevel:level,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...parseMainTray(undefined,deck),
   current:{level,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs:2000},
  }});
  t.app.activate('start');t.app.pause();
  const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({level,ribbons:original.ribbons,removed:[id],remainingMs:oldLimit-2000});
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({level,ribbons:campaignRounds(level)[0].ribbons,removed:[],remainingMs:campaignTimeLimitMs(level)});
 });
 it.each([[21,2],[41,3],[61,4],[81,5]])('首次进入第 %i 关只搬家一次，手动回窗台后冷恢复保留', (level,scene)=>{
  const recruitment=emptyRecruitmentData(CAT_COLLECTION_V2);
  recruitment.collection.highestMainLevelCleared=level-1;
  const progress={...parseProgress(undefined,{},'off',100),recruitmentData:recruitment,currentLevel:level,unlockedLevel:level};
  const t=boot(progress);
  t.app.activate('start');t.tick(16);
  expect(t.app.state().sceneDisplay).toMatchObject({selectedSceneId:scene,enteredChapter:scene});
  const toast=sceneCopy.movedIn(SCENES[scene-1].name);
  expect(t.texts).toContain(toast);
  t.tick(2550);expect(t.texts).not.toContain(toast);
  t.app.activate('exit');t.app.activate('cats');t.app.activate('memorial');
  for(let i=scene;i>1;i--)t.app.activate('scene-prev');
  t.app.activate('scene-use');
  const cold=boot(t.durable());cold.app.activate('start');cold.tick(16);
  expect(cold.app.state().sceneDisplay).toMatchObject({selectedSceneId:1,enteredChapter:scene});
  expect(cold.texts).not.toContain(toast);
  cold.app.pause();cold.app.activate('restart');cold.tick(16);
  expect(cold.app.state().sceneDisplay!.selectedSceneId).toBe(1);
  expect(cold.texts).not.toContain(toast);
 });
 it.each([false,true])('第 7 关只在能收也能再攒时询问，三对到齐后不再单指一色，动态 %s',motion=>{
  const t=boot({...level18(),currentLevel:7},motion);t.app.activate('start');
  const take=(n:number)=>{t.tap('sb7-'+n);t.tick(1000);};
  [9,20,19,23].forEach(take);
  expect(t.texts).not.toContain(playWords.holdPair);
  t.tap('sb7-21');t.tick(1);
  if(motion)expect(t.texts).not.toContain(playWords.holdPair);
  t.tick(4800);
  expect(t.texts).toContain(playWords.holdPair);
  expect(t.texts).not.toContain(playWords.lessonMatch);
  take(24);t.tick(4800);
  expect(t.texts).toContain(playWords.threePairs);
  expect(t.texts).not.toContain(playWords.lessonMatch);
  expect(t.app.state().hint.used).toBe(false);
  [8,22,11].forEach(take);
  expect(t.app.state().mainTray).toMatchObject({packed:3,tray:[]});
  expect(t.texts).not.toContain(playWords.threePairs);
 });
 it('第 7 关从一对米白起手就能看见选择，直接成包也能正常继续',()=>{
  const t=boot({...level18(),currentLevel:7});t.app.activate('start');
  t.tap('sb7-20');t.tap('sb7-21');t.tick(1500);
  expect(t.texts).toContain(playWords.holdPair);
  t.tap('sb7-22');t.tick(1500);
  expect(t.app.state().mainTray).toMatchObject({packed:1,tray:[]});
  expect(t.texts).not.toContain(playWords.holdPair);
 });
 it('第 15 关等玩家停手后才提醒第三卷被压着',()=>{
  const t=boot({...level18(),currentLevel:15});t.app.activate('start');
  for(const z of [17,23,26,25,27]){t.tap('sb15-'+z);t.tick(600);}
  expect(t.texts).not.toContain(playWords.lessonTwoColors);
  t.tick(4100);expect(t.texts).toContain(playWords.lessonTwoColors);
  expect(t.app.state().hint.used).toBe(false);
 });
 it('第 15 关单盘可正常操作且问猫提示不消耗额外次数',()=>{
  const t=boot({...level18(),currentLevel:15});t.app.activate('start');
  const first=t.app.state().available[0];
  t.tap(first);t.tick(16);
  expect(t.app.state().removed).toContain(first);
  expect(t.app.state().hint.used).toBe(false);
 });
 it.each([
  {n:40,deck:firstFortyTrayMainLevels},{n:60,deck:firstSixtyTrayMainLevels},{n:80,deck:firstEightyTrayMainLevelsWithEarlyKraft},
 ])('旧版末关第 $n 关保留进行中的盘面，已通关的继续到下一关',({n,deck})=>{
  const id=createStorageSolver(deck[n-1]).solve()![0],prefix=parseMainTray(undefined,deck);
  const base={...parseProgress(undefined,{},'off',trayMainLevels.length),currentLevel:n,unlockedLevel:n};
  const inProgress=boot({...base,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...prefix,current:{level:n,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs:8400},
  }});
  inProgress.app.activate('start');
  expect(inProgress.app.state()).toMatchObject({level:n,removed:[id],remainingMs:111600,screen:'playing',snapshotDiagnostic:{restored:true}});
  const cleared=boot(parseProgress({...base,bests:{[n]:17100},mainTray:{...prefix,bestTimes:{[n]:80000}}},undefined,'off',trayMainLevels.length));
  cleared.app.activate('start');
  expect(cleared.app.state()).toMatchObject({level:n+1,screen:'playing'});
 });
 it('补单盲盒后，旧八十关版本的进行中第 19 关仍可续玩',()=>{
  const old=firstEightyTrayMainLevels[18],id=createStorageSolver(old).solve()![0];
  const stored=parseMainTray(undefined,firstEightyTrayMainLevels);
  const base=parseProgress(undefined,{},'off',trayMainLevels.length);
  const t=boot({...base,currentLevel:19,unlockedLevel:19,continueData:{...base.continueData,challengeSequence:1},mainTray:{
   ...stored,current:{level:19,challengeId:'challenge-1',initialCapacity:7,events:[{kind:'take',id}],elapsedMs:7100},
  }});
  t.app.activate('start');
  expect(t.app.state()).toMatchObject({level:19,removed:[id],elapsedMs:7100,screen:'playing',snapshotDiagnostic:{restored:true}});
  expect(t.app.state().ribbons.filter(r=>r.kraft).map(r=>r.id)).toEqual(['m19-10']);
 });
 it('第 6–23 关间隔补单盲盒，双盲盒留到第 27 关',()=>{
  expect(trayMainLevels.slice(5,23).flatMap(level=>level.ribbons.filter(r=>r.kraft).map(()=>level.id))).toEqual([7,10,13,16,19,23]);
  expect(trayMainLevels.find(level=>level.ribbons.filter(r=>r.kraft).length>1)?.id).toBe(27);
 });
 it.each([[7,1],[10,1],[13,2],[16,3],[19,3],[23,3]])('第 %i 关单盲盒的盖纸与七格、八格最短路线', (n,coverCount)=>{
  const level=trayMainLevels[n-1];
  const visible={...level,ribbons:level.ribbons.map(r=>({...r,kraft:undefined}))};
  const sealed=level.ribbons.find(r=>r.kraft)!;
  const covers=kraftCovers(level,sealed);
  expect(covers).toHaveLength(coverCount);
  expect(storageAvailable(level,[])).not.toContain(sealed);
  for(const capacity of [7,8] as const){
   const route=createStorageSolver(level).solve([],capacity)!;
   expect(route).toHaveLength(level.ribbons.length-clipPairs(level).length);
   expect(route).toEqual(createStorageSolver(visible).solve([],capacity));
   for(const cover of covers)expect(route.indexOf(cover.id)).toBeLessThan(route.indexOf(sealed.id));
   const cleared=replayStorage(level,route.map(id=>({kind:'take',id})),capacity);
   expect(storageClear(level,cleared)).toBe(true);
  }
 });
 it('纸艺小橘伸爪等待实际送达，随后接住、后坐和抱稳',()=>{
  const orangePaperCatch={width:768,height:768};
  const t=boot(undefined,true,{catsPaperCut:{width:1536,height:768},orangePaperCatch});
  const frames:number[]=[];
  t.ctx.drawImage=(image,sx,sy)=>{
   if(image!==orangePaperCatch)return;
   const frame=sx/384+2*sy/384;
   const s=t.app.state();
   expect(s.mainTray!.packed).toBe(1);
   if(frame===0)expect(s.catPerformance.moment).not.toBe('catch');
   else expect(s.catPerformance.moment).toBe('catch');
   if(frames.at(-1)!==frame)frames.push(frame);
  };
  t.app.activate('start');t.tick(0);
  t.takeFirstPack(0);
  for(let i=0;i<120&&frames.length===0;i++)t.tick(16);
  expect(frames).toEqual([0]);
  t.app.pause();t.tick(5000);
  expect(frames).toEqual([0]);
  t.app.activate('resume');
  for(let i=0;i<120&&t.app.state().screen==='playing';i++)t.tick(16);
  expect(frames).toEqual([0,1,2,3]);
  expect(t.app.state().screen).toBe('playing');
 });
 it('首页点猫会回应，首关可摸猫但不消耗提示，结束后回到教学',()=>{
  const t=boot();t.tick(0);
  const homePet=t.app.state().controls.find(c=>c.id==='pet-cat')!;
  const unit=t.app.state().viewport.unit,x=(homePet.x+homePet.w/2)*unit,y=(homePet.y+homePet.h/2)*unit;
  t.app.pointerDown(1,x,y);t.app.pointerUp(1,x,y);t.tick(0);
  const homeLine=t.app.state().catPerformance.line;
  expect(homeLine).toBeTruthy();expect(t.texts).toContain(homeLine);
  t.app.activate('start');t.tick(0);
  t.app.activate('pet-cat');t.tick(0);
  expect(t.texts).toContain(t.app.state().catPerformance.line);
  expect(t.app.state()).toMatchObject({hint:{used:false},removed:[]});
  t.tick(1500);expect(t.texts).toContain(playWords.firstRoll);
 });
 it('冷启动逐包还原真实图集颜色，重来清空猫旁的两摞纸包',()=>{
  const progress={...parseProgress(undefined,{},'off',100),currentLevel:83,unlockedLevel:83,tutorialDone:true};
  const atlas={width:1698,height:213},t=boot(progress,false,{packedBundles:atlas});
  t.app.activate('start');
  const level=campaignRounds(83)[0],route=createStorageSolver(level).solve()!;
  const colors:number[]=[],counts=[0,0,0,0,0,0];
  for(const id of route){
   const before=new Set(t.app.state().removed);
   t.tap(id);
   for(const added of t.app.state().removed){
    if(before.has(added))continue;
    const color=level.ribbons.find(r=>r.id===added)!.color;
    if(++counts[color]===3){colors.push(color);counts[color]=0;}
   }
   if(colors.length>=5)break;
  }
  const cold=boot(t.durable(),false,{packedBundles:atlas}),rendered:number[]=[];
  cold.ctx.drawImage=(image,sx,_sy,_sw,_sh,dx)=>{
   if(image===atlas&&dx!==undefined&&dx<65)rendered.push(sx/283);
  };
  cold.app.activate('start');cold.tick(0);
  expect(rendered).toEqual(colors);
  cold.app.pause();cold.app.activate('restart');rendered.length=0;cold.tick(0);
  expect(rendered).toEqual([]);
 });
 it('重玩在显示精度下刷新最快用时，首次通关和更慢的重玩不打纪录标签',()=>{
  const t=boot();t.app.activate('start');t.tick(4000);t.clear();t.tick(0);
  expect(t.texts).not.toContain(playWords.fastestTime);
  t.app.activate('replay');t.clear();t.tick(0);
  expect(t.texts).toContain(playWords.fastestTime);
  expect(t.app.state().mainTray?.bestTime).toBeGreaterThan(4000);
  t.app.activate('replay');t.tick(5000);t.clear();t.tick(0);
  expect(t.texts).not.toContain(playWords.fastestTime);
 });
 it('第一次卷纸按已取卷数给提示，保留辅助入口和结算分数',()=>{
  const t=boot();t.app.activate('start');t.tick(0);
  expect(t.texts).toContain(playWords.firstRoll);
  expect(t.texts).not.toContain(playWords.pack(0));
  expect(t.app.state().controls.some(c=>c.id==='expand'&&!c.disabled)).toBe(true);
  for(const line of [playWords.secondRoll,playWords.thirdRoll]){
   t.tap(t.app.state().available[0]);t.tick(0);expect(t.texts).toContain(line);
  }
  expect(t.texts).toContain('+1');
  expect(t.texts).not.toContain(playWords.firstPackDone);
  t.tap(t.app.state().available[0]);t.tick(1200);
  expect(t.texts).not.toContain('+1');
  expect(t.app.state().screen).toBe('playing');
  t.clear();expect(t.app.state().screen).toBe('win');
  expect(t.app.state().controls.find(c=>c.id==='next')?.label).toBe(clearCopy.nextNumber(2));
  t.tick(0);expect(t.texts).toContain(firstCraftCopy.steps[0]);
 });
 it('后四章每件手作都有四段不同的工序，双卡片下不挤占招募券',()=>{
  for(let scene=2;scene<=5;scene++)for(let slot=0;slot<4;slot++){
   const lines=[1,2,3,4].map(step=>paperWorkNote(scene,slot,step));
   expect(new Set(lines).size).toBe(4);
   for(const note of lines)expect(note.length).toBeLessThanOrEqual(8);
  }
 });
 it('后续手作随最高首通展示工序，完成时盖章，结算复用最后一包的色格',()=>{
  const recruitment=emptyRecruitmentData(CAT_COLLECTION_V2);
  recruitment.collection.highestMainLevelCleared=23;
  const p={...parseProgress(undefined,{},'off',100),currentLevel:24,unlockedLevel:24,tutorialDone:true,recruitmentData:recruitment};
  const bundles={width:1698,height:213},stamp={width:240,height:72};
  const t=boot(p,false,{packedBundles:bundles,uiStampCraft:stamp});
  const rendered:number[]=[];
  t.ctx.drawImage=(image,...args)=>{if(image===bundles)rendered.push(args[0]/283);};
  t.app.activate('start');t.clear();rendered.length=0;t.tick(0);
  const first=t.app.state();
  expect(t.texts).toEqual(expect.arrayContaining(['卡纸笔筒','围合厚卡纸','4 / 5']));
  expect(t.texts).not.toContain(clearCopy.craftStamp);
  expect(rendered).toEqual([first.ribbons.find(r=>r.id===first.removed.at(-1))!.color]);
  t.app.activate('next');t.clear();t.tick(0);
  expect(t.texts).toEqual(expect.arrayContaining(['卡纸笔筒','5 / 5',clearCopy.craftStamp]));
  t.app.activate('next');t.clear();t.tick(0);
  expect(t.texts).toEqual(expect.arrayContaining(['纸卷托盘','折四边，压底','1 / 5']));
  t.app.activate('next');t.clear();t.tick(0);
  expect(t.texts).toEqual(expect.arrayContaining(['纸卷托盘','卷两根短纸条','2 / 5']));
 });
 it('第 9 关末格退出续玩仍能正常打包并通关',()=>{
  const t=boot({...level18(),currentLevel:9,unlockedLevel:9});t.app.activate('start');
  t.takeFirstPack(0);
  t.app.activate('exit');const cold=boot(t.durable());cold.app.activate('start');cold.tick(0);
  expect(cold.app.state()).toMatchObject({screen:'playing',mainTray:{packed:1}});
  cold.clear();expect(cold.app.state().screen).toBe('win');
 });
 it.each(['undo','expand','shuffle'] as const)('%s 恢复后正常操作、退出冷恢复与通关的字段一致',kind=>{
  const number=kind==='undo'?25:12;
  const t=boot({...level18(),currentLevel:number,unlockedLevel:number});t.app.activate('start');
  if(kind==='undo'){t.app.activate('expand');t.app.activate('assist-confirm');}
  const picked=t.driveToDeadlock();
  const before=t.app.state();expect(before.screen).toBe('deadlock');
  expect(before.controls.find(c=>c.id===kind)).toMatchObject({label:playWords[kind]});
  expect(['undo','expand','shuffle']).toContain(before.controls.find(c=>c.primary)!.id);
  t.app.activate(kind);t.tick(0);
  t.app.activate('assist-cancel');
  expect(t.app.state().removed).toEqual(before.removed);
  t.app.activate(kind);t.allow(false);t.app.activate('assist-confirm');
  expect(t.app.state().mainTray!.tray).toEqual(before.mainTray!.tray);
  expect(t.app.state().removed).toEqual(before.removed);
  t.allow(true);t.app.activate('assist-confirm');
  const recovered=t.app.state();
  expect(recovered).toMatchObject({screen:'playing',challengeId:before.challengeId,elapsedMs:before.elapsedMs,remainingMs:before.remainingMs});
  const savedAfterConfirm=structuredClone(t.durable().mainTray);
  t.app.activate('assist-confirm');expect(t.durable().mainTray).toEqual(savedAfterConfirm);
  if(kind==='expand')expect(recovered.mainTray).toMatchObject({capacity:8,tray:before.mainTray!.tray,packed:before.mainTray!.packed});
  if(kind==='shuffle')expect(recovered).toMatchObject({score:before.score,combo:before.combo,maxCombo:before.maxCombo,mainTray:{tray:before.mainTray!.tray,packed:before.mainTray!.packed,shuffled:true,fullMatch:true,canUndo:false}});
  if(kind==='undo')expect(new Set(recovered.removed)).toEqual(new Set(before.removed.filter(id=>id!==picked.at(-1))));
  const baseBoard=campaignRounds(number)[0];
  const solution=createStorageSolver({...baseBoard,ribbons:recovered.ribbons}).solve(recovered.removed,recovered.mainTray!.capacity,recovered.mainTray!.fullMatch);
  if(solution){t.tap(solution[0]);t.tick(640);}
  const normal=t.app.state();expect(normal.mainTray!.tray.length).toBeLessThanOrEqual(normal.mainTray!.capacity);
  const fields=(s:ReturnType<typeof t.app.state>)=>({
   challengeId:s.challengeId,
   removed:[...s.removed].sort(),
   ribbons:s.ribbons,
   score:s.score,combo:s.combo,maxCombo:s.maxCombo,
   elapsedMs:s.elapsedMs,remainingMs:s.remainingMs,
   capacity:s.mainTray!.capacity,tray:s.mainTray!.tray,packed:s.mainTray!.packed,
   canUndo:s.mainTray!.canUndo,shuffled:s.mainTray!.shuffled,fullMatch:s.mainTray!.fullMatch,
  });
  t.app.activate('exit');expect(t.app.state().screen).toBe('home');
  const durable=parseMainTray(t.durable().mainTray,trayMainLevels),run=durable.current!;
  const board=replayStorage(baseBoard,run.events,run.initialCapacity);
  expect(new Set(board.removed)).toEqual(new Set(normal.removed));
  expect(board).toMatchObject({tray:normal.mainTray!.tray,capacity:normal.mainTray!.capacity,packed:normal.mainTray!.packed,score:normal.score,combo:normal.combo,maxCombo:normal.maxCombo});
  const cold=boot(t.durable());cold.app.activate('start');
  expect(fields(cold.app.state())).toEqual(fields(normal));
  cold.app.pause();
  const coldRun=parseMainTray(cold.durable().mainTray,trayMainLevels).current!;
  expect(replayStorage(baseBoard,coldRun.events,coldRun.initialCapacity)).toEqual(board);
 });
 it('旧档第 18 关截图的 7/8 盘面仍可用深蓝卷凑三',()=>{
  const t=boot(screenshotRun18());t.app.activate('start');t.app.activate('expand');t.app.activate('assist-confirm');
  for(const n of [15,18,16,17,7,9,14,10,13,12])t.tap(`m18-${n}`);
  expect(t.app.state()).toMatchObject({screen:'playing',timerRunning:true,mainTray:{capacity:8,packed:1}});
  expect(t.app.state().mainTray!.tray).toHaveLength(7);
  t.tap('m18-3');expect(t.app.state()).toMatchObject({screen:'playing',mainTray:{packed:2}});
  t.clear();expect(t.app.state().screen).toBe('win');
 });
 it('旧档第 18 关即使已无解，7/8 仍能卷，满架后才停表并可撤回',()=>{
  const t=boot(screenshotRun18(),true);t.app.activate('start');t.app.activate('expand');t.app.activate('assist-confirm');
  for(const n of [15,18,16,17,7,13,12,3,6]){t.tap(`m18-${n}`);t.tick(1500);expect(t.app.state().screen).toBe('playing');}
  t.tap('m18-9');
  const withSpace=t.app.state();
  expect(withSpace).toMatchObject({screen:'playing',timerRunning:true,mainTray:{capacity:8,packed:1,full:false}});
  expect(withSpace.mainTray!.tray).toHaveLength(7);
  t.tick(1500);
  expect(t.texts).not.toContain(playWords.deadlock);
  t.tap(withSpace.available[0]);
  const stuck=t.app.state();
  expect(stuck).toMatchObject({screen:'deadlock',timerRunning:false,mainTray:{capacity:8,packed:1,full:true,motion:{busy:true}}});
  expect(stuck.controls.map(c=>c.id)).toEqual(['undo','shuffle','restart','home']);
  t.tick(3000);expect(t.app.state().remainingMs).toBe(stuck.remainingMs);
  expect(t.app.state().mainTray!.motion.busy).toBe(false);
  expect(t.texts).toContain(playWords.deadlock);
  t.app.activate('home');const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({screen:'deadlock',remainingMs:stuck.remainingMs});
  cold.app.activate('undo');cold.app.activate('assist-cancel');expect(cold.app.state().screen).toBe('deadlock');
  cold.app.activate('undo');cold.allow(false);cold.app.activate('assist-confirm');expect(new Set(cold.app.state().removed)).toEqual(new Set(stuck.removed));
  cold.allow(true);cold.app.activate('assist-confirm');
  expect(cold.app.state()).toMatchObject({screen:'playing',timerRunning:true,remainingMs:stuck.remainingMs,mainTray:{packed:1}});
  cold.app.activate('shuffle');cold.app.activate('assist-confirm');
  cold.clear();expect(cold.app.state().screen).toBe('win');
 });
 it('七格满架时，失败卡提供扩格且原地续玩',()=>{
  const t=boot({...level18(),currentLevel:12,unlockedLevel:12});t.app.activate('start');
  t.driveToDeadlock();
  expect(t.app.state()).toMatchObject({screen:'deadlock',mainTray:{capacity:7,full:true}});
  expect(t.app.state().controls.some(c=>c.id==='expand')).toBe(true);
  const before=t.app.state();t.app.activate('expand');t.app.activate('assist-confirm');
  const resumed=t.app.state();
  expect(resumed).toMatchObject({screen:'playing',remainingMs:before.remainingMs,mainTray:{capacity:8,tray:before.mainTray!.tray}});
  expect(new Set(resumed.removed)).toEqual(new Set(before.removed));
 });
 it('满架死局打乱仅开放可即时打包的卷，冷恢复后可以清关',()=>{
  const t=boot({...level18(),currentLevel:12,unlockedLevel:12});t.app.activate('start');
  t.driveToDeadlock();
  const stuck=t.app.state();
  expect(stuck).toMatchObject({screen:'deadlock',mainTray:{capacity:7,full:true,shuffled:false}});
  t.app.activate('shuffle');expect(t.app.state().controls[0].label).toBe(playWords.confirmShuffle);
  t.app.activate('assist-cancel');expect(t.app.state().mainTray!.shuffled).toBe(false);
  t.app.activate('shuffle');t.allow(false);t.app.activate('assist-confirm');expect(t.app.state().mainTray!.shuffled).toBe(false);
  t.allow(true);t.app.activate('assist-confirm');
  const shuffled=t.app.state();
  expect(shuffled).toMatchObject({screen:'playing',elapsedMs:stuck.elapsedMs,score:stuck.score,mainTray:{capacity:7,tray:stuck.mainTray!.tray,shuffled:true,fullMatch:true,canUndo:false}});
  expect(new Set(shuffled.removed)).toEqual(new Set(stuck.removed));
  expect(shuffled.ribbons.some((r,i)=>r.x!==stuck.ribbons[i].x)).toBe(true);
  expect(shuffled.controls.find(c=>c.id==='shuffle')?.disabled).toBe(true);
  const cold=boot(t.durable());cold.app.activate('start');expect(cold.app.state().ribbons).toEqual(shuffled.ribbons);
  expect(cold.app.state().available.length).toBeGreaterThan(0);
  for(const id of cold.app.state().available){
   const color=shuffled.ribbons.find(r=>r.id===id)!.color;
   expect(shuffled.mainTray!.tray.filter(id=>shuffled.ribbons.find(r=>r.id===id)!.color===color)).toHaveLength(2);
  }
  cold.clear();expect(cold.app.state().screen).toBe('win');
 });
 it('退出保留两种辅助，重来后能再次扩格和打乱',()=>{
  const t=boot({...level18(),currentLevel:8,unlockedLevel:8});t.app.activate('start');t.tick(800);
  for(const id of ['shuffle','expand']){t.app.activate(id);t.app.activate('assist-confirm');}
  t.app.activate('exit');const cold=boot(t.durable());cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({elapsedMs:800,mainTray:{capacity:8,shuffled:true}});
  cold.app.activate('pause');cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({elapsedMs:0,ribbons:campaignRounds(8)[0].ribbons,mainTray:{capacity:7,shuffled:false}});
  for(const id of ['expand','shuffle']){cold.app.activate(id);cold.app.activate('assist-confirm');}
  expect(cold.app.state().mainTray).toMatchObject({capacity:8,shuffled:true});
 });
 it('打乱后的真实几何均有效，保留纸色总数，双卷只点一次',()=>{
  for(const level of trayMainLevels){
   const first=createStorageSolver(level).solve()![0],taken=storageStep(level,emptyStorageBoard(),{kind:'take',id:first});
   const shuffled=storageStep(level,taken,{kind:'shuffle'}),active=shuffled.shuffledLevel!;
   expect(validateLevel(active)).toEqual([]);
   expect(active.ribbons.map(r=>r.color).sort()).toEqual(level.ribbons.map(r=>r.color).sort());
   expect(active.ribbons.find(r=>r.id===first)?.color).toBe(level.ribbons.find(r=>r.id===first)?.color);
   expect(()=>storageStep(level,shuffled,{kind:'shuffle'})).toThrow('invalid-shuffle');
   const route=createStorageSolver(active).solve(shuffled.removed,shuffled.capacity)!;
   expect(route).toHaveLength(level.ribbons.length-taken.removed.length-clipPairs(active).filter(pair=>!taken.removed.includes(pair[0])).length);
   const cleared=route.reduce((board,id)=>storageStep(level,board,{kind:'take',id}),shuffled);
   expect(storageClear(active,cleared)).toBe(true);
  }
 });
 it.each([
  {range:'第 1–60 关',deck:trayMainLevels.slice(0,60),expected:{deadlocks:4640,full:2124,minSteps:4,maxSteps:18}},
  {range:'第 61–80 关',deck:trayMainLevels.slice(60,80),expected:{deadlocks:3632,full:1822,minSteps:4,maxSteps:18}},
  {range:'第 81–100 关',deck:trayMainLevels.slice(80),expected:{deadlocks:4848,full:2187,minSteps:4,maxSteps:19}},
 ])('$range 七格与八格的首个死局打乱后都能在余卷步数内清关',async ({deck,expected})=>{
  const metrics={deadlocks:0,full:0,minSteps:Infinity,maxSteps:0};
  for(const level of deck)for(const capacity of [7,8] as const){
   // 每关之间允许 Vitest 回传进度，避免整组穷举连续占用事件循环。
   if(capacity===7)await new Promise(resolve=>setTimeout(resolve,0));
   const solver=createStorageSolver(level),visited=new Set<string>();
   function visit(board:StorageBoard){
    const key=board.removed.slice().sort().join(',');
    if(visited.has(key))return;
    visited.add(key);
    if(storageClear(level,board))return;
    if(!solver.solve(board.removed,capacity)){
     metrics.deadlocks++;
     if(storageFull(board))metrics.full++;
     const witness=`第 ${level.id} 关 ${capacity} 格，已收 ${board.removed.join('、')}`;
     let shuffled:StorageBoard;
     try {shuffled=storageStep(level,board,{kind:'shuffle'});}
     catch(error){throw new Error(`${witness}：打乱失败`,{cause:error});}
     const active=shuffled.shuffledLevel!;
     expect(validateLevel(active)).toEqual([]);
     const route=createStorageSolver(active).solve(board.removed,capacity,shuffled.fullMatch)!;
     expect(route,witness).toHaveLength(level.ribbons.length-board.removed.length-clipPairs(active).filter(pair=>!board.removed.includes(pair[0])).length);
     const cleared=route.reduce((next,id)=>storageStep(level,next,{kind:'take',id}),shuffled);
     expect(storageClear(active,cleared),witness).toBe(true);
     metrics.minSteps=Math.min(metrics.minSteps,route.length);
     metrics.maxSteps=Math.max(metrics.maxSteps,route.length);
     return;
    }
    for(const r of storageAvailable(level,board.removed))
     if(storageTakeFits(level,board,r.id))visit(storageStep(level,board,{kind:'take',id:r.id}));
   }
   visit(emptyStorageBoard(capacity));
  }
  expect(metrics).toMatchObject(expected);
 },35_000);
 it('旧第 8 关保留原盘面与已用时间，下一次重来使用新配色',()=>{
  const progress={...level18(),currentLevel:8,unlockedLevel:8};
  const raw=parseMainTray(undefined,previousTrayMainLevels);
  expect(raw.content).toBe('storage-7-dual-undo-unpacked-v1:e2701e0a');
  raw.current={level:8,challengeId:'challenge-1',initialCapacity:7,events:[4,1,2,8,11,9].map(n=>({kind:'take',id:`m8-${n}`})),elapsedMs:25000};
  const t=boot({...progress,continueData:{...progress.continueData,challengeSequence:1},mainTray:raw});
  t.app.activate('start');expect(t.app.state()).toMatchObject({screen:'playing',timerRunning:true,elapsedMs:25000,mainTray:{capacity:7,full:false}});
  expect(t.app.state().ribbons.map(r=>r.color)).toEqual(previousTrayMainLevels[7].ribbons.map(r=>r.color));
  t.app.activate('expand');t.app.activate('assist-confirm');expect(t.app.state().screen).toBe('playing');
  const cold=boot(t.durable());cold.app.activate('start');expect(cold.app.state().ribbons).toEqual(previousTrayMainLevels[7].ribbons);
  cold.app.pause();cold.app.activate('restart');expect(cold.app.state()).toMatchObject({ribbons:campaignRounds(8)[0].ribbons,elapsedMs:0,mainTray:{capacity:7}});
 });
 it('局内退出保存当前操作、扩格和剩余时间，首页及冷启动均可续玩',()=>{
  const t=boot();t.app.activate('start');t.app.activate('expand');t.app.activate('assist-confirm');t.tap(t.app.state().available[0]);t.tick(1240);
  const before=t.app.state();expect(before.controls.find(c=>c.id==='exit')?.label).toBe(playWords.exit);t.app.activate('exit');expect(t.app.state().screen).toBe('home');t.tick(20000);
  for(const app of [t.app,boot(t.durable()).app]){app.activate('start');const after=app.state();expect(after.removed).toEqual(before.removed);expect(after.mainTray?.capacity).toBe(8);expect(after.remainingMs).toBe(before.remainingMs);}
 });
 it('退出写盘失败会保留现场，重试成功才回首页',()=>{
  const t=boot();t.app.activate('start');t.tap(t.app.state().available[0]);t.tick(300);const before=t.app.state();t.allow(false);t.app.activate('exit');expect(t.app.state().screen).toBe('save-error');t.tick(10000);expect(t.app.state().remainingMs).toBe(before.remainingMs);t.allow(true);t.app.activate('retry-save');expect(t.app.state().screen).toBe('home');const cold=boot(t.durable());cold.app.activate('start');expect(cold.app.state().removed).toEqual(before.removed);
 });
 it('点错后紧接着成功收卷，具体阻挡原因仍保留 1.6 秒',()=>{
  const p={...parseProgress(undefined,{},'off',20),currentLevel:4,unlockedLevel:4,tutorialDone:true},t=boot(p);t.app.activate('start');t.tick(0);
  const s=t.app.state(),map=createHitMap(s.ribbons,new Set());
  const blocked=s.blockers.find(b=>b.by.some(id=>s.available.includes(id))&&map.targets.find(r=>r.ribbon.id===b.id)!.exposed.length)!;
  const blocker=blocked.by.find(id=>s.available.includes(id))!;
  t.tap(blocked.id);
  const reason=t.app.state().feedback.blocked!.reason;
  expect(t.app.state().feedback.highlighted).toContain(blocker);
  t.tap(blocker);t.tick(16);
  expect(t.app.state().feedback.highlighted).not.toContain(blocker);
  expect(t.texts).toContain(blockedCopy[reason]);t.tick(1600);expect(t.texts).not.toContain(blockedCopy[reason]);
 });
 it.each([432,500,580,620])('结算底板高 %i 时，插画、奖励与成绩互不压叠',h=>{
  const r=clearLayout(h+24,0,0);expect(r.cat.y+r.cat.h).toBeLessThanOrEqual(r.statsY-12);expect(r.statsY+34).toBeLessThan(r.timeY);expect(r.timeY+8).toBeLessThan(r.reward.y);expect(r.reward.y+r.reward.h).toBeLessThan(r.primaryY);expect(r.primaryY+50).toBeLessThanOrEqual(r.secondaryY);
 });
 it('纸卷仍在飞行时，收纳数字立即算入已占格',()=>{
  const t=boot(undefined,true);t.app.activate('start');t.tap(t.app.state().available[0]);t.tick(16);
  expect(t.app.state().mainTray?.motion.phase).toBe('rolling');
  expect(t.texts).toContain('1 / 7');expect(t.texts).toContain(playWords.landing);
  t.tick(800);expect(t.texts).toContain('1 / 7');expect(t.texts).not.toContain(playWords.landing);
 });
 it('学会首包后收卷动作和已占格数仍可见，普通关不再反复播报入架或捆扎',()=>{
  const progress={...parseProgress(undefined,{},'off',100),currentLevel:12,unlockedLevel:12,tutorialDone:true};
  const t=boot(progress,true);t.app.activate('start');t.tap(t.app.state().available[0]);t.tick(16);
  expect(t.app.state().mainTray?.motion.phase).toBe('rolling');
  expect(t.texts).toContain('1 / 7');expect(t.texts).not.toContain(playWords.landing);
  expect(t.texts).not.toContain('点纸条，也可以点卷头。');
  expect(t.app.state().controls.find(c=>c.id==='hint')?.disabled).toBe(false);
 });
 it('纸卷在途时扩格，关窗后继续飞入，退出再开只恢复一次落位',()=>{
  const t=boot(undefined,true);t.app.activate('start');t.tap(t.app.state().available[0]);t.tick(320);
  expect(t.app.state().mainTray?.motion.phase).toBe('flying');
  t.app.activate('expand');t.tick(1500);
  expect(t.app.state().mainTray?.motion.phase).toBe('flying');
  t.app.activate('assist-confirm');
  expect(t.app.state()).toMatchObject({elapsedMs:320,mainTray:{capacity:8,motion:{phase:'flying'}}});
  t.tick(500);expect(t.app.state().mainTray?.motion.phase).toBe('idle');
  t.app.activate('exit');const cold=boot(t.durable(),true);cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({mainTray:{capacity:8,motion:{phase:'idle'}}});
  expect(cold.app.state().mainTray?.tray).toHaveLength(1);
 });
 it('第三卷先以同样大小落位，三卷收拢时才显示打包',()=>{
  const t=boot(undefined,true);t.app.activate('start');
  const board=campaignRounds(1)[0],route=createStorageSolver(board).solve()!;
  const counts=[0,0,0,0,0,0];
  let triggerId='',triggerColor=0;
  for(const id of route){
   const c=board.ribbons.find(r=>r.id===id)!.color;
   if(counts[c]===2){triggerId=id;triggerColor=c;break;}
   counts[c]++;t.tap(id);t.tick(800);
  }
  const mouths:{rx:number;ry:number}[]=[];
  t.ctx.ellipse=(_x,_y,rx,ry)=>{
   if(t.ctx.fillStyle===ribbonColors[triggerColor])mouths.push({rx,ry});
  };
  t.tap(triggerId);t.tick(16);
  expect(t.app.state().mainTray?.motion.pendingPack).toBe(true);
  expect(t.texts).toContain(`${t.app.state().mainTray!.tray.length} / 7`);
  expect(t.texts).toContain(playWords.landing);
  expect(t.texts).not.toContain(playWords.gathering);
  mouths.length=0;t.tick(385);
  expect(t.app.state().mainTray?.motion.phase).toBe('flying');
  const flightSize=mouths.at(-1);
  expect(flightSize).toBeDefined();
  mouths.length=0;t.tick(135);
  expect(t.app.state().mainTray?.motion.phase).toBe('landing');
  expect(t.texts).not.toContain(playWords.gathering);
  expect(mouths.filter(m=>m.rx===flightSize!.rx&&m.ry===flightSize!.ry)).toHaveLength(3);
  t.tick(110);expect(t.texts).toContain(playWords.gathering);
  t.tick(800);
  expect(t.texts).not.toContain(playWords.gathering);
 });
 it('每日精选预览与实际开局绘制相同的纸带',()=>{
  const t=boot();t.app.activate('daily-ticket');t.app.activate('featured');t.tick(0);
  const preview=t.paperFaces.slice();
  t.app.activate('featured-start');t.tick(0);
  const level=featuredTrayLevel(featuredTrayQuestion('2026-11-07'));
  expect(t.app.state().ribbons).toEqual(level.ribbons);
  expect(preview).toHaveLength(level.ribbons.filter(r=>!kraftCovers(level,r).length).length);
  expect(t.paperFaces).toEqual(preview);
 });
 it('从日券进入精选预览返回原页，开局可点击远离卷头的纸身',()=>{
  const t=boot();
  t.app.activate('daily-ticket');t.app.activate('featured');t.app.activate('daily-home');
  expect(t.app.state().screen).toBe('daily-ticket');
  t.app.activate('featured');t.app.activate('featured-start');
  const s=t.app.state(),ribbon=s.ribbons.find(r=>s.available.includes(r.id))!;
  const point=paperPoint(ribbon,ribbon.length*.75,ribbon.width/2);
  const x=s.layout.boardX+point.x*s.layout.boardScale,y=s.layout.boardY+point.y*s.layout.boardScale;
  t.app.pointerDown(1,x,y);t.app.pointerUp(1,x,y);
  expect(t.app.state().removed).toEqual([ribbon.id]);
 });
 it('精选七格单独保存，跨日换盘，精选结束后的设置不覆盖主线计时',()=>{
  let day='2026-11-21';const clock=()=>day;
  const t=boot(undefined,false,{},clock);t.app.activate('start');t.tick(3210);t.tap(t.app.state().available[0]);t.app.activate('exit');
  const original=structuredClone(t.durable().mainTray);
  t.app.activate('daily-ticket');t.app.activate('featured');t.app.activate('featured-start');
  const level=featuredTrayLevel(featuredTrayQuestion(day));
  expect(t.app.state()).toMatchObject({mainTray:{capacity:7},ribbons:level.ribbons});
  const first=createStorageSolver(level).solve()![0];t.tap(first);t.tick(250);t.app.activate('exit');
  t.app.activate('settings');t.app.activate('sound');t.app.activate('close');
  expect(t.durable().mainTray).toEqual(original);
  const cold=boot(t.durable(),false,{},clock);cold.app.activate('daily-ticket');cold.app.activate('featured');cold.app.activate('featured-start');
  expect(cold.app.state()).toMatchObject({removed:[first],ribbons:level.ribbons});
  cold.clear();expect(cold.app.state().screen).toBe('win');expect(cold.durable().mainTray).toEqual(original);
  cold.app.activate('daily-ticket');day='2026-11-22';cold.app.activate('featured');cold.app.activate('featured-start');
  expect(cold.app.state().ribbons).toEqual(featuredTrayLevel(featuredTrayQuestion(day)).ribbons);
 });
 it('招募的返回跟随入口，查看概率后也能回到首页或图鉴',()=>{
  const t=boot();
  for(const origin of ['home','cats']){
   if(origin==='cats')t.app.activate('cats');
   t.app.activate('recruitment');t.app.activate('recruitment-probability');t.app.activate('recruitment');t.app.activate('cats');
   expect(t.app.state().screen).toBe(origin);
  }
 });
 it('并行收三卷的视觉占用按到达提交，凑三后只交付一次',()=>{
  const level=trayMainLevels[0],motion=createTrayMotion(),board={x:0,y:0,w:344,h:400},layout=fitBoard(level.ribbons,344,400),ids=createStorageSolver(level).solve()!;
  let s=emptyStorageBoard();for(const [i,id] of ids.entries()){const before=s;s=storageStep(level,s,{kind:'take',id});motion.take(level,id,before,s,board,layout,i*20);}
  expect(s.packed).toBe(1);expect(motion.view(0,s)).toEqual({tray:[],packed:0});expect(motion.state(50).active).toBe(3);
  expect(motion.pendingPack(50)).toBe(true);expect(motion.cues(0)).toEqual({land:false,tie:undefined});
  let previous=0;for(let time=0;time<1600;time+=10){const view=motion.view(time,s);expect(view.tray.length).toBeLessThanOrEqual(2);expect(view.packed).toBeGreaterThanOrEqual(previous);previous=view.packed;}
  expect(motion.view(1600,s)).toEqual({tray:[],packed:1});
  const deliveries=motion.deliveries(1600);
  expect(deliveries).toMatchObject([{color:level.ribbons[0].color,packed:1,at:expect.any(Number),streak:1}]);
  expect(deliveries[0].at).toBeLessThan(1600);
  expect(motion.deliveries(2000)).toEqual([]);expect(motion.busy(2000)).toBe(false);
  expect(motion.cues(1600)).toEqual({land:true,tie:{streak:1,rescue:false}});expect(motion.cues(2000)).toEqual({land:false,tie:undefined});
 });
 it.each([[5,38,1],[8,31,4]])('第 %i 关的可达盘面与死局数锁定', (n,reachable,deadlocks)=>{
  const level=trayMainLevels[n-1],solver=createStorageSolver(level),seen=new Set<string>();let dead=0;
  function visit(s:StorageBoard){
   const key=s.removed.slice().sort().join(',');if(seen.has(key))return;seen.add(key);
   if(!solver.solve(s.removed,s.capacity))dead++;
   if(storageFull(s)||storageClear(level,s))return;
   for(const r of storageAvailable(level,s.removed))visit(storageStep(level,s,{kind:'take',id:r.id}));
  }
  visit(emptyStorageBoard());expect(seen.size).toBe(reachable);expect(dead).toBe(deadlocks);expect(solver.solve()).toHaveLength(15);
 });
 it('新手提示在叠压局面出现，普通提示次数仍可用',()=>{
  const t=boot({...level18(),currentLevel:2,unlockedLevel:2});t.app.activate('start');
  t.tick(0);
  expect(t.texts).not.toContain(playWords.lessonLayer);
  t.tick(2400);
  expect(t.texts).toContain(playWords.lessonLayer);
  expect(t.app.state().hint.used).toBe(false);
 });
 it('第 2 关主动卷出第一条后不会再补首步提示',()=>{
  const t=boot({...level18(),currentLevel:2,unlockedLevel:2});t.app.activate('start');
  t.tap(createStorageSolver(campaignRounds(2)[0]).solve()![0]);t.tick(2500);
  expect(t.app.state().removed).toHaveLength(1);
  expect(t.texts).not.toContain(playWords.lessonLayer);
 });
 it('第 4 关抬卷模式下无上层遮挡即可直接卷起',()=>{
  const t=boot({...level18(),currentLevel:4,unlockedLevel:4});
  t.app.activate('start');
  const first=t.app.state().available[0];
  t.tap(first);t.tick(100);
  expect(t.app.state().removed).toContain(first);
  expect(t.texts).not.toContain(playWords.lessonExitClear);
 });
 it('第 8 关首包后可继续打包且状态正确更新',()=>{
  const t=boot({...level18(),currentLevel:8,unlockedLevel:8});t.app.activate('start');
  t.takeFirstPack(400);
  expect(t.app.state().mainTray).toMatchObject({packed:1});
  t.takeFirstPack(400);
  expect(t.app.state().mainTray).toMatchObject({packed:2});
 });
 it.each(trayMainLevels.map(l=>[l.id,l] as const))('第 %i 关配平并能用七格通关',(_,level)=>{expect(validateLevel(level)).toEqual([]);for(let color=0;color<6;color++)expect(level.ribbons.filter(r=>r.color===color).length%3).toBe(0);const route=createStorageSolver(level).solve();expect(route).not.toBeNull();const end=route!.reduce((s,id)=>storageStep(level,s,{kind:'take',id}),emptyStorageBoard());expect(storageClear(level,end)).toBe(true);});
 it('主线第八关开招募、第二十关接花花，杯垫制成后结算继续展示花花进度',()=>{
  const t=boot();t.app.activate('start');
  for(let level=1;level<=20;level++){
   t.clear();const state=t.app.state();
   expect(state).toMatchObject({screen:'win',level,progress:{unlockedLevel:level+1}});
   expect(state.collection!.cats.find(c=>c.id==='calico')!.status).toBe(level===20?'owned':'locked');
   expect(state.collection!.unlocked).toEqual(level<8?[]:['black','british']);
   expect(state.collection!.draw_tickets).toBe(level<8?0:level===20?2:1);
   expect(t.texts).toContain(firstCraftCopy.step((level-1)%5+1));
   if(level>5&&level<20)expect(t.texts).toContain(`第 ${level} 关 · 花花 ${level} / 20`);
   if(level>=11&&level<=14)expect(t.texts).toContain(windowPaperSteps[0][level-11]);
   if(level>=16&&level<=19)expect(t.texts).toContain(windowPaperSteps[1][level-16]);
   if(level===15){
    expect(state.controls.find(c=>c.id==='reward-place')?.primary).toBe(true);
    t.app.activate('reward-place');
    expect(t.app.state()).toMatchObject({screen:'memorial',sceneDisplay:{enabledDecorIds:['decor_c1_3']}});
    expect(t.app.state().controls.find(c=>c.id==='next')?.label).toBe('继续第 16 关');
   }
   if(level===20){
    expect(state.controls.find(c=>c.id==='next')?.label).toBe('和花花一起卷');
    expect(state.displayedCats).toEqual(['calico']);
    const cards=state.controls.filter(c=>c.id==='reward-place'||c.id==='reward-recruit');
    expect(cards.map(c=>c.id)).toEqual(['reward-place','reward-recruit']);
    expect(cards[0].x+cards[0].w).toBeLessThan(cards[1].x);
    t.allow(false);t.app.activate('next');
    expect(t.app.state()).toMatchObject({screen:'win',level:20,companionCat:'orange'});
    t.allow(true);
    t.app.activate('reward-place');
    expect(t.app.state()).toMatchObject({screen:'memorial',sceneDisplay:{enabledDecorIds:['decor_c1_3','decor_c1_4']}});
    expect(t.app.state().controls.find(c=>c.id==='next')?.label).toBe('和花花一起卷');
   }
   t.app.activate('next');
  }
  expect(t.app.state()).toMatchObject({screen:'playing',level:21,companionCat:'calico'});
  const resumed=boot(t.durable());
  resumed.app.activate('start');
  expect(resumed.app.state()).toMatchObject({screen:'playing',level:21,companionCat:'calico'});
  resumed.clear();
  resumed.app.activate('levels');
  expect(resumed.app.state().controls.some(c=>c.id==='level-22'&&!c.disabled)).toBe(true);
  resumed.app.activate('paper-page-prev');
  expect(resumed.app.state().controls.some(c=>c.id==='level-20'&&!c.disabled)).toBe(true);
  expect(t.app.state().permanent!.firstClears).toHaveLength(20);
  expect(Object.keys(parseMainTray(t.durable().mainTray,trayMainLevels).bestTimes)).toHaveLength(20);
 },15000);
 it('七格纪录从实际走法结算，冷启动后仍能重玩原关',()=>{
  const t=boot({...parseProgress(undefined,undefined,'off',trayMainLevels.length),currentLevel:6,unlockedLevel:6});
  t.app.activate('start');t.clear();
  const best=parseMainTray(t.durable().mainTray,trayMainLevels).bestSevenSlots?.[6];
  expect(best).toBeGreaterThanOrEqual(3);expect(best).toBeLessThanOrEqual(7);
  expect(t.app.state().controls.find(c=>c.id==='replay')?.label).toBe(best!>campaignSlotTarget(6)?`试试 ${best!-1} 格`:'再卷一遍');
  t.app.activate('replay');expect(t.app.state().level).toBe(6);
  const resumed=boot(t.durable());resumed.app.activate('start');resumed.clear();
  expect(parseMainTray(resumed.durable().mainTray,trayMainLevels).bestSevenSlots?.[6]).toBe(best);
 });
 it.each([24,30])('第 %i 关旧盘六格挑战能续玩，重来后不带入新盘无法达到的六格目标',level=>{
  const t=boot({...parseProgress(undefined,undefined,'off',100),currentLevel:level,unlockedLevel:level,tutorialDone:true});
  t.app.activate('start');
  const saved=t.durable(),run=(saved.mainTray as MainTrayData).current!;
  const old=campaignRounds(level,8,true,2)[0];
  run.campaignPalette=2;
  run.slotTarget=6;
  run.events=createStorageSolver(old).solve()!.slice(0,3).map(id=>({kind:'take',id}));
  const cold=boot(saved);
  cold.app.activate('start');cold.tick();
  expect(cold.app.state().ribbons).toEqual(old.ribbons);
  expect(cold.texts).toContain('目标 · 最多 6 格');
  cold.app.pause();cold.app.activate('restart');cold.tick();
  expect(cold.app.state().ribbons).toEqual(campaignRounds(level)[0].ribbons);
  expect(cold.app.state().removed).toHaveLength(0);
  expect((cold.durable().mainTray as MainTrayData).current!.slotTarget).toBeUndefined();
 });
 it('第六关用过扩格仍可正常通关，但没有七格纪录',()=>{
  const t=boot({...parseProgress(undefined,undefined,'off',trayMainLevels.length),currentLevel:6,unlockedLevel:6});
  t.app.activate('start');t.app.activate('expand');t.app.activate('assist-confirm');
  expect(t.app.state().mainTray?.capacity).toBe(8);t.clear();
  expect(t.app.state().screen).toBe('win');
  expect(parseMainTray(t.durable().mainTray,trayMainLevels).bestSevenSlots?.[6]).toBeUndefined();
  t.app.activate('replay');t.tick();expect(t.texts).toContain('目标 · 最多 7 格');
  const resumed=boot(t.durable());resumed.app.activate('start');resumed.tick();
  expect(resumed.texts).toContain('目标 · 最多 7 格');
  resumed.app.activate('expand');resumed.app.activate('assist-confirm');resumed.tick();
  expect(resumed.texts).not.toContain('目标 · 最多 7 格');
 });
 it.each([11,13,20])('第 %i 关的纸包全部交给当前陪伴猫',level=>{
  const t=boot({...parseProgress(undefined,undefined,'off',trayMainLevels.length),currentLevel:level,unlockedLevel:level});
  t.app.activate('start');
  const board=campaignRounds(level)[0],route=createStorageSolver(board).solve()!;
  let packed=0;
  for(const id of route){
   if(t.app.state().removed.includes(id))continue;
   t.tap(id);t.tick(16);
   const current=t.app.state();
   if(current.mainTray!.packed===packed)continue;
   packed=current.mainTray!.packed;
   expect(current.catPerformance).toMatchObject({cat:'orange',moment:'catch'});
  }
  expect(packed).toBe(board.ribbons.length/3);
 });
 it('花花在第 21 关亲手接住第一个纸包，后续盘面仍可点',()=>{
  const prepared=boot({...parseProgress(undefined,undefined,'off',trayMainLevels.length),currentLevel:20,unlockedLevel:20});
  prepared.app.activate('start');prepared.clear();prepared.app.activate('next');
  const calicoPaperCatchV2={width:768,height:768};
  const t=boot(prepared.durable(),true,{catsPaperCut:{width:1536,height:768},calicoPaperCatchV2});
  const frames:number[]=[];
  t.ctx.drawImage=(image,sx,sy)=>{if(image===calicoPaperCatchV2){const frame=sx/384+2*sy/384;if(frames.at(-1)!==frame)frames.push(frame);}};
  t.app.activate('start');t.tick(0);
  const taken=t.takeFirstPack(0);
  for(let i=0;i<120&&frames.at(-1)!==3;i++)t.tick(16);
  expect(frames).toEqual([0,1,2,3]);
  expect(t.texts).toContain(playWords.calicoFirstPack);
  expect(t.app.state()).toMatchObject({screen:'playing',level:21,companionCat:'calico',mainTray:{packed:1}});
  const beforeCount=t.app.state().removed.length;
  t.tap(t.app.state().available[0]);
  expect(t.app.state().removed.length).toBeGreaterThan(beforeCount);
  expect(taken.length).toBeGreaterThanOrEqual(3);
 });
 it('局内扩格与一步撤回共存，打包不可拆，失败保存不发权益',()=>{const t=boot();t.app.activate('start');t.app.activate('expand');t.app.activate('assist-cancel');expect(t.app.state().mainTray!.capacity).toBe(7);t.app.activate('expand');t.allow(false);t.app.activate('assist-confirm');expect(t.app.state().mainTray!.capacity).toBe(7);expect(t.app.state().mainTray!.assist).toBe('expand');t.allow(true);t.app.activate('assist-confirm');expect(t.app.state().mainTray!.capacity).toBe(8);t.tap(t.app.state().available[0]);t.tick();t.app.activate('undo');t.app.activate('assist-confirm');expect(t.app.state().removed).toEqual([]);t.clear();expect(t.app.state().mainTray!.canUndo).toBe(false);expect(parseMainTray(t.durable().mainTray,trayMainLevels).expandedLevels).toEqual([]);});
 it('计时在暂停和辅助弹窗停止，冷恢复保留，重来归零并重置扩格',()=>{const t=boot();t.app.activate('start');t.tick(4200);t.app.pause();const time=t.app.state().elapsedMs;t.tick(60000);expect(t.app.state().elapsedMs).toBe(time);t.app.activate('resume');t.tick(800);t.app.activate('expand');t.tick(10000);expect(t.app.state().elapsedMs).toBe(time+800);t.app.activate('assist-confirm');t.app.pause();const cold=boot(t.durable());cold.app.activate('start');expect(cold.app.state().elapsedMs).toBe(time+800);expect(cold.app.state().mainTray!.capacity).toBe(8);cold.app.pause();cold.app.activate('restart');expect(cold.app.state().elapsedMs).toBe(0);expect(cold.app.state().mainTray!.capacity).toBe(7);});
 it('连续取卷立即响应、并行飞入；暂停冻结全部在途纸卷',()=>{const t=boot(undefined,true);t.app.activate('start');t.tap(t.app.state().available[0]);expect(t.app.state().mainTray!.motion.phase).toBe('rolling');const n=t.app.state().removed.length;t.tap(t.app.state().available[0]);expect(t.app.state().removed.length).toBe(n+1);expect(t.app.state().mainTray!.motion.active).toBe(2);t.tick(330);expect(t.app.state().mainTray!.motion.phase).toBe('flying');t.app.pause();t.tick(5000);expect(t.app.state().mainTray!.motion.phase).toBe('flying');t.app.activate('resume');t.tick(1000);expect(t.app.state().mainTray!.motion.phase).toBe('idle');});
 it('字体只用同一字重，结算与暂停操作全部在底板和安全区内',()=>{expect(paperFont(16,700)).toBe(paperFont(16,400));for(const [w,h] of [[320,568],[390,600],[390,844],[460,600],[460,900]]){const t=boot();t.app.resize(w,h,8,8);t.app.activate('start');t.tick();t.app.pause();for(const screen of ['pause','win']){if(screen==='win'){t.app.activate('resume');t.clear();}const s=t.app.state(),panel=(screen==='win'?clearLayout:pauseLayout)(s.viewport.height,s.viewport.top,s.viewport.bottom).panel;for(const c of s.controls){expect(c.y).toBeGreaterThanOrEqual(panel.y);expect(c.y+c.h).toBeLessThanOrEqual(panel.y+panel.h);expect((c.y+c.h)*s.viewport.unit).toBeLessThanOrEqual(h-8);}expect((panel.y+panel.h)*s.viewport.unit).toBeLessThanOrEqual(h-8);}t.app.activate('levels');for(const c of t.app.state().controls){expect(c.y*w/360).toBeGreaterThanOrEqual(8);expect((c.y+c.h)*w/360).toBeLessThanOrEqual(h-8);}}});
 it('零尺寸与非有限尺寸不污染有效布局，恢复后继续计时和操作',()=>{const t=boot();t.app.resize(390,844,8,8);t.app.activate('start');const viewport=t.app.state().viewport;for(const [w,h] of [[0,0],[0,844],[390,0],[NaN,844],[390,Infinity]]){expect(t.app.resize(w,h)).toBe(false);t.tick(16);expect(t.app.state().viewport).toEqual(viewport);}expect(t.app.resize(320,568,8,8)).toBe(true);t.clear();expect(t.app.state().screen).toBe('win');});
 it('主线点击露出纸面可取卷；三卷快速点击只结算一包，动画后仍在游玩中',()=>{const t=boot(undefined,true);t.app.activate('start');const taken=t.takeFirstPack(0);expect(taken.length).toBeGreaterThanOrEqual(3);expect(t.app.state()).toMatchObject({screen:'playing',mainTray:{packed:1,canUndo:false}});t.tick(1100);expect(t.app.state().screen).toBe('playing');expect(t.app.state().collection!.cats.filter(c=>c.id==='calico'&&c.status==='owned')).toHaveLength(0);expect(t.app.state().longlineCats.packed).toBe(1);});
 it('第八关首券和第五关摆件可从结算操作，重玩不重复赠送',()=>{
  const t=boot();t.app.activate('start');
  for(let n=1;n<=8;n++){
   t.clear();
   if(n===5){
    t.allow(false);t.app.activate('reward-place');expect(t.app.state().screen).toBe('win');
    expect(t.app.state().sceneDisplay!.enabledDecorIds).not.toContain('decor_c1_1');
    t.allow(true);t.app.activate('reward-place');
    expect(t.app.state()).toMatchObject({screen:'memorial',sceneDisplay:{previewSceneId:1,enabledDecorIds:['decor_c1_1']}});
    expect(t.app.state().controls.find(c=>c.id==='next')).toMatchObject({label:'继续第 6 关',primary:true});
    t.app.activate('cats');expect(t.app.state().screen).toBe('win');
    const grants=t.app.state().permanent!.grants.length;t.app.activate('replay');t.clear();
    expect(t.app.state().permanent!.grants).toHaveLength(grants);
   }
   if(n<8)t.app.activate('next');
  }
  t.app.activate('reward-recruit');t.app.activate('ticket-draw');
  expect(t.app.state().controls.some(c=>c.id==='join-cat')).toBe(true);
  t.app.activate('join-cat');
  expect(t.app.state()).toMatchObject({level:9,screen:'playing',companionCat:'black'});
 },15000);
 it('升级主线保留旧进度和收藏，封存旧盘，不写旧存储',()=>{const old={...parseProgress(undefined,{1:600,2:2100},'off',20),challengeState:{version:1,current:{old:true},pending:{}},companionCat:'calico'};const previous={read:()=>old,write:vi.fn()},storage={read:()=>undefined,write:vi.fn()};const next=loadMainProgress(storage,previous,{read:()=>undefined,write:vi.fn()},()=>undefined,20);expect(next).toMatchObject({unlockedLevel:3,bests:old.bests,companionCat:'calico',legacyUnmappedFields:{paperV2Challenge:old.challengeState}});expect(next.challengeState).toBeUndefined();expect(previous.write).not.toHaveBeenCalled();});
 it('损坏计时与未来挑战拒绝，原档不覆盖',()=>{const t=boot();t.app.activate('start');const raw=t.durable();(raw.mainTray as any).current.elapsedMs=-1;const cold=boot(raw);expect(cold.app.state().snapshotDiagnostic.writeBlocked).toBe(true);cold.app.activate('start');expect(cold.durable()).toBeUndefined();expect(formatRunTime(65234)).toBe('01:05');});
});

describe('倒计时与全页比例回归',()=>{
 it('最后一毫秒仍显示一秒，归零输入被拒绝，不发通关奖励；冷恢复仍到时',()=>{
  const t=boot();t.app.activate('start');expect(t.app.state().remainingMs).toBe(campaignTimeLimitMs(1));t.tick(campaignTimeLimitMs(1)-1);
  expect(formatCountdown(t.app.state().remainingMs!)).toBe('00:01');t.jump(1);t.tap(t.app.state().available[0]);
  expect(t.app.state()).toMatchObject({screen:'timeout',remainingMs:0,removed:[],timerRunning:false,progress:{unlockedLevel:1}});
  t.app.activate('expand');expect(t.app.state().mainTray!.capacity).toBe(7);expect(t.app.state().collection!.cats.find(c=>c.id==='calico')!.status).not.toBe('owned');
  const cold=boot(t.durable());cold.app.activate('start');expect(cold.app.state().screen).toBe('timeout');cold.app.activate('restart');expect(cold.app.state().remainingMs).toBe(campaignTimeLimitMs(1));
 });
 it('截止前接受的最后一卷可以播完动画，不被倒计时抢走通关',()=>{
  const t=boot();t.app.activate('start');
  for(const board of campaignRounds(1)){
   const route=createStorageSolver(board).solve()!;
   for(const id of route){
    if(board===campaignRounds(1).at(-1)&&id===route.at(-1))t.tick(t.app.state().remainingMs!-1);
    t.tap(id);t.tick(1500);
   }
   t.tick(1600);
  }
  expect(t.app.state()).toMatchObject({screen:'win',remainingMs:1,elapsedMs:campaignTimeLimitMs(1)-1,progress:{unlockedLevel:2}});
 });
 it('撤回不返还时间；弹窗停表，重来重置倒计时和扩格',()=>{
  const t=boot();t.app.activate('start');t.tap(t.app.state().available[0]);t.tick(2800);t.app.activate('undo');t.tick(60000);expect(t.app.state().remainingMs).toBe(campaignTimeLimitMs(1)-2800);t.app.activate('assist-confirm');expect(t.app.state().remainingMs).toBe(campaignTimeLimitMs(1)-2800);
  t.app.activate('expand');t.app.activate('assist-confirm');t.app.pause();t.tick(99999);t.app.activate('restart');expect(t.app.state()).toMatchObject({remainingMs:campaignTimeLimitMs(1),mainTray:{capacity:7}});
 });
 it('百关时限仍至少 45 秒，新增时间只用于已定的章节缓坡',()=>{
  for(const l of trayMainLevels){const limit=mainTimeLimitMs(l.id);expect(limit).toBeGreaterThanOrEqual(45000);expect(limit).toBeLessThanOrEqual(90000);expect(limit).toBeGreaterThan(l.ribbons.length*1100);}
  for(const l of trayMainLevels.slice(20))expect(mainTimeLimitMs(l.id)).toBeLessThanOrEqual(mainTimeLimitMs(l.id,false,false,true)*.68+chapterBreathingMs(l.id));
 });
 it.each([[320,568],[390,844],[348,600],[460,900]])('%i×%i：图鉴、纪念、招募、概率、兑换、日券和到时页控件不相交且均在安全区', (w,h)=>{
  const p={...parseProgress(undefined,{},'off',20),unlockedLevel:20,currentLevel:12,tutorialDone:true},r=emptyRecruitmentData(CAT_COLLECTION_V2);Object.assign(r.collection,{highestMainLevelCleared:20,ownedCats:['orange','calico','black'],freeTickets:5,duplicateMarks:3});
  const t=boot({...p,recruitmentData:r});t.app.resize(w,h,8,8);
  const check=()=>{t.tick(0);const s=t.app.state();for(const c of s.controls){expect(c.x,c.id).toBeGreaterThanOrEqual(0);expect(c.x+c.w,c.id).toBeLessThanOrEqual(360);expect(c.y*s.viewport.unit,c.id).toBeGreaterThanOrEqual(8);expect((c.y+c.h)*s.viewport.unit,c.id).toBeLessThanOrEqual(h-8);}
   for(let i=0;i<s.controls.length;i++)for(let j=i+1;j<s.controls.length;j++){const a=s.controls[i],b=s.controls[j];expect(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1,`${s.screen}: ${a.id}/${b.id}`).toBe(false);}};
  for(const action of ['settings','close','cats','cats-next','memorial','scene-next','cats','recruitment','recruitment-probability','probability-pity','recruitment','exchange','exchange-cat-tabby','exchange-confirm','recruitment','ticket-draw','cats','collection-home','daily-ticket','featured','daily-home','daily-home','levels','level-12','pause','resume']){t.app.activate(action);check();}
  t.tick(campaignTimeLimitMs(12));expect(t.app.state().screen).toBe('timeout');check();
 });
 it('旧多盘版本在途存档缩盘后平滑回到本关第 1 盘且保留历史最优',()=>{
  const sample=boot();sample.app.activate('start');sample.clear();
  const durable=sample.durable(),baseTray=durable.mainTray as MainTrayData;
  const oldRun={level:1,challengeId:'challenge-1',roundIndex:4,completedPacks:16,completedScore:120,completedMaxCombo:3,completedPeakSlots:5,initialCapacity:7 as const,events:[],elapsedMs:42000};
  const migrated=parseMainTray({...baseTray,current:oldRun},trayMainLevels);
  expect(migrated.current?.level).toBe(1);
  expect(migrated.current?.roundIndex).toBe(0);
  expect(migrated.current?.completedPacks).toBeUndefined();
  const cold=boot({...durable,mainTray:{...baseTray,current:oldRun}});
  cold.app.activate('start');
  expect(cold.app.state()).toMatchObject({screen:'playing',level:1,progress:{bests:{1:durable.bests[1]}}});
 });
});
