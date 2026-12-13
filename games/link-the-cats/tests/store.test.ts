import {test} from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {freshProgress,loadProgress,saveProgress,validateRun,SAVE_KEY,CONTENT_SIGNATURE,localDay} from '../src/platform/store.ts';
import {beforePaceLevels,beforeCampaignBalancingLevels,beforeShapeRefinementLevels,getLevel,flatCampaignLevels,legacyBellLevel,legacyRhythmLevel,legacyPileCampaignLevels,legacyOffsetCampaignLevels,legacyBalancedCampaignLevels} from '../src/content/levels.ts';
import {legacyPilotCampaignLevels} from '../src/content/legacy-pilot-campaign.ts';
import {levelForRun} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {copyBoard} from '../src/core/board.ts';
const memory=(value:string|null=null)=>({value,read(){return this.value;},write(v:string){this.value=v;}});
test('new save is independent and has one owned companion',()=>{
 const port=memory(),result=loadProgress(port);assert.equal(SAVE_KEY,'link-the-cats:prototype:v1');assert.equal(result.ok,true);
 if(result.ok){assert.deepEqual(result.progress.owned,[0]);assert.equal(result.progress.contentSignature,CONTENT_SIGNATURE);}
});
test('read failure is not an empty save',()=>assert.deepEqual(loadProgress({read(){throw Error('denied');},write(){}}),{ok:false,reason:'read'}));
test('unknown version is preserved without writes',()=>{
 const raw=JSON.stringify({...freshProgress(),version:99}),port=memory(raw);assert.deepEqual(loadProgress(port),{ok:false,reason:'version'});assert.equal(port.value,raw);
});
test('different content does not overwrite the old save',()=>{
 const port=memory(JSON.stringify({...freshProgress(),contentSignature:'old'}));assert.deepEqual(loadProgress(port),{ok:false,reason:'version'});
});
test('invalid JSON is diagnosed',()=>assert.deepEqual(loadProgress(memory('{broken')),{ok:false,reason:'invalid'}));
test('unowned companion is rejected',()=>{
 const port=memory(JSON.stringify({...freshProgress(),companion:7}));assert.deepEqual(loadProgress(port),{ok:false,reason:'invalid'});
});
test('write failure leaves the last good storage entry',()=>{
 const port={value:'original',read(){return this.value;},write(){throw Error('full');}};assert.equal(saveProgress(port,freshProgress()),false);assert.equal(port.value,'original');
});
test('a paused current run round trips with original id and remaining time',()=>{
 const game=createGame(getLevel('20')!,'ltc-1');game.advance(2500);game.hint();game.pause();
 const value={...freshProgress(),sequence:1,active:game.snapshot()},port=memory();assert.equal(saveProgress(port,value),true);
 const loaded=loadProgress(port);assert.equal(loaded.ok,true);if(loaded.ok)assert.deepEqual(loaded.progress.active,game.snapshot());
});
test('the daily review marker survives a save only as true or absent',()=>{
 const active={...createGame(getLevel('20')!,'ltc-1').snapshot(),dailyReview:true as const};
 const saved={...freshProgress(),sequence:1,active};
 saved.growth.cleared=72;
 assert.deepEqual(loadProgress(memory(JSON.stringify(saved))),{ok:true,progress:saved});
 assert.deepEqual(loadProgress(memory(JSON.stringify({...saved,active:{...active,dailyReview:'yes'}}))),{ok:false,reason:'invalid'});
 assert.deepEqual(loadProgress(memory(JSON.stringify({...saved,active:{...active,dailyReview:false}}))),{ok:false,reason:'invalid'});
});
test('board tools stay used on save and resume, while older active saves still have their choice',()=>{
 const level=getLevel('25')!,game=createGame(level,'ltc-1');
 const before=game.snapshot();
 const progress={...freshProgress(),sequence:1,active:before};progress.growth.cleared=24;
 const loaded=loadProgress(memory(JSON.stringify(progress)));assert.ok(loaded.ok);
 const resumed=createGame(level,before.runId,loaded.progress.active);
 const index=before.board.cells.findIndex((_,i)=>resumed.toolTargets('cat-clear',i).length>0);
 assert.ok(index>=0);
 assert.equal(resumed.useTool('cat-clear',index).kind,'tool');
 resumed.pause();
 const after=resumed.snapshot();
 const port=memory();assert.equal(saveProgress(port,{...progress,active:after}),true);
 const saved=loadProgress(port);assert.ok(saved.ok);assert.deepEqual(saved.progress.active,after);
 const reopened=createGame(level,after.runId,saved.progress.active);reopened.resume();
 assert.equal(reopened.useTool('bomb',index).kind,'ignored');
 assert.throws(()=>validateRun({...after,toolUsed:false}));
 assert.throws(()=>validateRun({...before,toolUsed:true}));
 const bell=createGame(getLevel('12')!,'ltc-1');
 playFirstMatch(bell,getLevel('12')!.stages[0].witness);
 assert.throws(()=>validateRun({...bell.snapshot(),toolUsed:true}));
});
test('chapter goal progress survives reload and can be inferred from a pre-goal save',()=>{
 const level=getLevel('35')!,game=createGame(level,'ltc-1');
 for(const [a,b] of level.stages[0].witness.slice(0,9)){game.select(a);game.select(b);}
 const active=game.snapshot();assert.equal(active.goalMask,3);
 const progress={...freshProgress(),sequence:1,active};progress.growth.cleared=34;
 const port=memory();assert.ok(saveProgress(port,progress));
 assert.deepEqual(loadProgress(port),{ok:true,progress});
 const legacy={...active};delete legacy.goalMask;
 const restored=loadProgress(memory(JSON.stringify({...progress,active:legacy})));assert.ok(restored.ok);
 assert.equal(createGame(level,'ltc-1',restored.progress.active).state.goalMask,3);
 assert.throws(()=>validateRun({...active,goalMask:8}));
 const plain=createGame(getLevel('34')!,'ltc-1');
 assert.throws(()=>validateRun({...plain.snapshot(),goalMask:1}));
});
test('odd remaining multiset is rejected',()=>{
 const state=createGame(getLevel('8')!,'ltc-1').snapshot();const at=state.board.cells.findIndex(c=>c!==null);state.board.cells[at]=null;assert.throws(()=>validateRun(state));
});
test('invalid dimensions and negative time are rejected',()=>{
 const state=createGame(getLevel('8')!,'ltc-1').snapshot(),cols=state.board.cols;
 state.board.cols=cols+1;assert.throws(()=>validateRun(state));state.board.cols=cols;
 state.remainingMs=-1;assert.throws(()=>validateRun(state));
});
test('future run sequence is rejected',()=>{
 const value={...freshProgress(),sequence:1,active:createGame(getLevel('8')!,'ltc-2').snapshot()};
 assert.deepEqual(loadProgress(memory(JSON.stringify(value))),{ok:false,reason:'invalid'});
});
test('local free day uses Beijing midnight',()=>{
 assert.equal(localDay(Date.parse('2026-11-18T15:59:59Z')),'2026-11-18');
 assert.equal(localDay(Date.parse('2026-11-18T16:00:00Z')),'2026-11-19');
});
test('a validated v2 flat run restarts in the same level with the current single board',()=>{
 const flat=flatCampaignLevels.find(l=>l.id==='4')!,game=createGame(flat,'ltc-3');
 playFirstMatch(game,flat.stages[0].witness);
 game.advance(3200);game.pause();
 const old={...freshProgress(),version:2,contentSignature:'61929fb8',sequence:3,active:game.snapshot()};
 assertRestart(old,'4');
});
test('a validated v3 stack run upgrades without carrying its old board',()=>{
 const level=legacyPileCampaignLevels.find(l=>l.id==='4')!,game=createGame(level,'ltc-1');
 const initial=game.snapshot();
 playFirstMatch(game,level.stages[0].witness);game.pause();
 assertRestart({...freshProgress(),version:3,contentSignature:'5d832188',sequence:1,active:game.snapshot()},'4');
 initial.legacyPile=true;
 const damaged=structuredClone(initial);delete damaged.board.hidden;
 assert.throws(()=>validateRun(damaged));
 const occupied=initial.board.hidden!.findIndex(stack=>stack.length>0);
 initial.board.hidden![occupied].push(9 as never);
 assert.throws(()=>validateRun(initial));
});
test('staggered saves reject moved cards, a changed height or a covered selection',()=>{
 const game=createGame(getLevel('4')!,'ltc-1');
 const original=game.snapshot(),layout=original.board.layout!;
 const high=layout.find(p=>p.z>0)!;
 const low=layout.findIndex(p=>p.z<high.z && Math.abs(p.x-high.x)<1 && Math.abs(p.y-high.y)<1);
 assert.ok(low>=0);
 for(const coord of ['x','y','z'] as const){
   const saved=game.snapshot();saved.board.layout=layout.map(p=>({...p}));
   saved.board.layout[low][coord]+=.5;assert.throws(()=>validateRun(saved));
 }
 assert.throws(()=>validateRun({...original,selected:low}));
 const pair=getLevel('4')!.stages[0].witness[0];game.select(pair[0]);game.select(pair[1]);
 assert.deepEqual(validateRun(game.snapshot()).board,game.state.board);
});

function playFirstMatch(game:ReturnType<typeof createGame>,witness:[number,number][]){
 const [a,b]=witness[0];
 assert.equal(game.select(a).kind,'selected');
 assert.equal(game.select(b).kind,'matched');
}
type OldProgress=Omit<ReturnType<typeof freshProgress>,'version'>&{version:number};
function assertRestart(old:OldProgress,id:string){
 const port=memory(JSON.stringify(old));
 const raw=port.value;
 const loaded=loadProgress(port);assert.ok(loaded.ok,id);
 const next=getLevel(id)!;
 assert.equal(loaded.progress.contentSignature,CONTENT_SIGNATURE);
 const expected=createGame(next,'ltc-'+(old.sequence+1)).snapshot();
 if(old.active?.dailyReview)expected.dailyReview=true;
 assert.deepEqual(loaded.progress.active,expected);
 assert.strictEqual(levelForRun(loaded.progress.active!),next);
 assert.equal(loaded.progress.lastSampleId,id);
 assert.deepEqual(loaded.progress.growth,old.growth);
 assert.deepEqual(loaded.progress.owned,old.owned);
 assert.equal(loaded.progress.companion,old.companion);
 assert.equal(loaded.progress.sound,old.sound);
 assert.equal(loaded.progress.reducedMotion,old.reducedMotion);
 assert.deepEqual(loaded.progress.records,old.records);
 assert.equal(port.value,raw);
 assert.equal(saveProgress(port,loaded.progress),true);
 assert.deepEqual(loadProgress(port),loaded);
}

test('pre-bell and early level 8 saves from later stages open the equivalent current level',()=>{
 for(const [level,contentSignature] of [
   [legacyBellLevel,'4ef4d8b3'],[legacyRhythmLevel,'4ef4d8b3'],[legacyRhythmLevel,'99ddeb73'],
 ] as const){
   const game=createGame(level,'ltc-1');
   for(const [a,b] of level.stages[0].witness){game.select(a);game.select(b);}
   game.advance(800);game.advance(2100);game.pause();
   const progress=freshProgress();progress.growth.cleared=level.number-1;
   assertRestart({...progress,sequence:1,active:game.snapshot(),contentSignature},level.id);
 }
});

test('historical catalogs retain their exact stage definitions for validating old saves',()=>{
 const fingerprint=(levels:typeof legacyPilotCampaignLevels)=>
   createHash('sha256').update(JSON.stringify(levels)).digest('hex');
 assert.equal(fingerprint(legacyOffsetCampaignLevels),'4131d22ada8afb8ecf50697230b4aaa26a27862501c34e468b1ef97465736dc9');
 assert.equal(fingerprint(legacyBalancedCampaignLevels),'e629a6afe54b0fb087207681938e6a4f8c7a909968c7b2f7608e48e58fe3d497');
 assert.equal(fingerprint(legacyPilotCampaignLevels),'4f3c2aa015097ea00c1373598162d9dcfe46ec5b05ffc23623b6724a67453c72');
 assert.equal(fingerprint(beforeShapeRefinementLevels),'a6592f8218c8cf43bddbd9c98f209f91fd31d812d5deb0ef10eb19311f0fed48');
 assert.equal(fingerprint(beforeCampaignBalancingLevels),'670ca26b546523fc97ed6cab322d7cfda4aaafeeea7aaa7a3e06c655f9456e1b');
});

for(const [levels,contentSignature] of [
 [beforeShapeRefinementLevels,'a7655296'],[beforeCampaignBalancingLevels,'d0d4ee98'],
] as const)test(`single-board release ${contentSignature} only restarts active levels whose board or clock changed`,()=>{
 let retained=0,restarted=0;
 for(const level of levels){
   const game=createGame(level,'ltc-3');
   playFirstMatch(game,level.stages[0].witness);game.hint();game.advance(1200);game.pause();
   const active={...game.snapshot(),dailyReview:true as const};
   const progress=freshProgress();progress.growth.cleared=72;progress.growth.tickets=5;
   progress.records[level.id]={score:800,stars:3,clears:1,lastRunId:'ltc-1'};
   const old={...progress,sequence:3,active,contentSignature};
   const current=beforePaceLevels[level.number-1];
   if(level.timeLimitMs!==current.timeLimitMs || level.stages[0].bellCat!==current.stages[0].bellCat ||
      JSON.stringify(level.stages[0].board)!==JSON.stringify(current.stages[0].board)){
     assertRestart(old,level.id);restarted++;
   }else{
     const port=memory(JSON.stringify(old)),loaded=loadProgress(port);
     assert.ok(loaded.ok,level.id);
     if(current.timeLimitMs!==getLevel(level.id)!.timeLimitMs)active.originalClock=true;
     assert.deepEqual(loaded.progress,{...old,contentSignature:CONTENT_SIGNATURE},level.id);
     assert.equal(saveProgress(port,loaded.progress),true);
     assert.deepEqual(loadProgress(port),loaded);
     retained++;
   }
 }
 assert.ok(retained>0 && restarted>0);
});

test('a recent public save on any board or stage opens the new single-board campaign',()=>{
 for(const level of legacyPilotCampaignLevels){
   let matchCount=0;
   for(const [stageIndex,stage] of level.stages.entries()){
     const initial=createGame(level,'ltc-1').snapshot();
     const game=createGame(level,initial.runId,{...initial,stageIndex,matchCount,board:copyBoard(stage.board)});
     playFirstMatch(game,stage.witness);
     game.hint();game.advance(1600);game.pause();
     const state=game.snapshot();
     const progress=freshProgress();progress.growth.cleared=level.number-1;
     const old={...progress,sequence:1,active:state,contentSignature:'d34a565d'};
     if([4,8,12].includes(level.number)){
       const loaded=loadProgress(memory(JSON.stringify(old)));assert.ok(loaded.ok,stage.id);
       assert.equal(loaded.progress.contentSignature,CONTENT_SIGNATURE);
       assert.deepEqual(loaded.progress.active,{...state,originalClock:true},stage.id);
       assert.equal(levelForRun(loaded.progress.active!)!.timeLimitMs,level.timeLimitMs);
     }else{
       assertRestart(old,level.id);
     }
     matchCount+=stage.witness.length;
   }
 }
});

test('an already-upgraded legacy multi-stage replay restarts in the same unlocked level',()=>{
 const level=legacyOffsetCampaignLevels.find(l=>l.id==='4')!;
 const old={...freshProgress(),sequence:1,contentSignature:'d34a565d'};
 old.growth.cleared=11;
 old.owned=[0,1];old.companion=1;old.sound=false;old.reducedMotion=true;
 old.records['4']={score:800,stars:3,clears:1,lastRunId:'ltc-1'};
 old.lastSampleId='12';
 const active={...createGame(level,'ltc-1').snapshot(),legacyOffset:true as const};
 assertRestart({...old,active},'4');
 assertRestart({...old,active,contentSignature:CONTENT_SIGNATURE},'4');
});

test('an old challenge saved during a stage change does not restore the next old stage',()=>{
 for(const [levels,contentSignature] of [
   [legacyBalancedCampaignLevels,'abf2e4ae'],[legacyPilotCampaignLevels,'d34a565d'],
 ] as const){
   const level=levels.find(l=>l.id==='20')!, game=createGame(level,'ltc-1');
   for(const [a,b] of level.stages[0].witness){game.select(a);game.select(b);}
   assert.equal(game.state.phase,'transition');
   const progress=freshProgress();progress.growth.cleared=19;
   assertRestart({...progress,sequence:1,active:game.snapshot(),contentSignature},'20');
 }
});

test('upgrading a settled old win retains records and rewards without a second active result',()=>{
 const level=legacyPilotCampaignLevels.find(l=>l.id==='20')!,game=createGame(level,'ltc-4');
 for(const [index,stage] of level.stages.entries()){
   for(const [a,b] of stage.witness){game.select(a);game.select(b);}
   if(index<level.stages.length-1)game.advance(800);
 }
 const progress=freshProgress();progress.growth.cleared=20;progress.growth.tickets=2;
 progress.records['20']={score:game.state.score,stars:3,clears:1,lastRunId:'ltc-4'};
 progress.lastSampleId='21';
 const old={...progress,sequence:4,active:game.snapshot(),contentSignature:'d34a565d'};
 const loaded=loadProgress(memory(JSON.stringify(old)));assert.ok(loaded.ok);
 assert.equal(loaded.progress.active,undefined);
 assert.equal(loaded.progress.lastSampleId,'21');
 assert.equal(loaded.progress.sequence,4);
 assert.deepEqual(loaded.progress.growth,old.growth);
 assert.deepEqual(loaded.progress.records,old.records);
});

test('a recent save with moved tiles fails source validation before upgrading',()=>{
 const level=legacyPilotCampaignLevels.find(l=>l.id==='20')!;
 const active=createGame(level,'ltc-1').snapshot();
 active.board.layout![0].x+=.5;
 const old={...freshProgress(),sequence:1,active,contentSignature:'d34a565d'};
 const port=memory(JSON.stringify(old)),raw=port.value;
 assert.deepEqual(loadProgress(port),{ok:false,reason:'invalid'});
 assert.equal(port.value,raw);
});
