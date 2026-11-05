import { levels as defaultLevels } from '../core/levels';
import type { Level } from '../core/game';
import { createContinueLedger,type ContinueData,type ContinueSource,type ContinueResponse,type VideoAvailability } from '../core/continue-ledger';
import { inspectChallengeStore,contentVersion,withResolution,type ChallengeSnapshot,type ChallengeStore,type SnapshotIssue } from '../core/snapshot';
import { createWholeRun,parseWholeProgress,STAGE_TRANSITION_MS,type WholeProgress,type WholeEvent } from '../core/whole-run';
import { recordAddress,wholeRuleLevel,mainIdentity,sampleIdentity,canonicalContentIdentity,type WholeLevel } from '../core/content';
import { featuredPlaceholder } from '../core/content-catalog';
import {emptyDailyData,parseDailyData,featuredQuestion,featuredRecordKey,queueCompletion,acceptCompletion,distinctCompleted,dailyTicketKey,settleDailyTickets,
 type DailyData,type FeaturedQuestion,type ServerAccept,type ServerAcceptance} from '../core/daily';
import { createRecruitmentLedger,emptyRecruitmentData,type RecruitmentData,type DrawReply } from '../core/recruitment';
import {DECORATIONS,preparePermanentData,queueMainClear,settlePermanentRewards,legacyMainId,type PermanentData} from '../core/permanent-rewards';
import {SCENES,parseSceneDisplay,ownedDecorIds,sceneIsOpen,selectScene,toggleDecor,type SceneDisplayData} from '../core/scene-display';
import { CAT_COLLECTION_PLAYTEST_V1_1 as catRules,disclosedPercentages,parseCompanionCat,type CatId } from '../core/cat-collection';
import { createRecruitmentVideo,disabledRecruitmentVideo } from '../core/recruitment-video';
import type { Progress } from '../core/progress';
import { createGestures } from '../core/gestures';
import { totalScore } from '../core/records';
import { copy, productCopy as words, difficultyCopy as diff,wholeCopy,sampleCopy,blockedCopy,collectionCopy as catsCopy,dailyCopy as dailyWords,sceneCopy as sceneWords } from '../copy';
import { createGame } from './game';
import { plaque, sprite } from './clay';
import { productLayout, type Rect } from './layout';
import type { ArtAssets,ArtKey, CanvasContext, GameAudio } from './types';
export type Screen='home'|'levels'|'playing'|'pause'|'settings'|'win'|'end'|'failure'|'rule'|'save-error'|'storage-notice'|'stage-transition'|'cats'|'recruitment'|'recruitment-result'|'recruitment-pending'|'exchange'|'exchange-confirm'|'exchange-result'|'featured'|'daily-ticket'|'memorial';
export interface Control extends Rect {id:string;label:string;disabled?:boolean;primary?:boolean;fontSize?:number;}
export interface ProductHost {art:ArtAssets;progress:Progress;save(progress:Progress):boolean;now():number;serverDay():string;serverAccept?:ServerAccept;random?():number;sound:GameAudio;createSurface?(width:number,height:number):{image:unknown;ctx:CanvasContext};}
export interface WholeMode {definition:WholeLevel;index:number;count:number;progress:WholeProgress;definitions?:WholeLevel[];}
export function createProduct(ctx:CanvasContext,host:ProductHost,levels:Level[]=defaultLevels,mode?:WholeMode){
 const sampleMode=mode?.definition.progressSlot===sampleIdentity.progressSlot;
 const mainMode=mode?mode.definition.progressSlot===mainIdentity.progressSlot:levels===defaultLevels;
 let progress=host.progress,screen:Screen='home',settingsReturn:Screen='home',levelReturn:Screen='home';
 let width=390,height=844,layout=productLayout(width,height),tutorial=false,saved=true;
 let matSurface:ReturnType<NonNullable<ProductHost['createSurface']>>|undefined,matBackground=host.art.images.background;
 let gameTime=0,lastFrame=host.now(),challengeId:string|undefined,transitionAt=Infinity,pauseReturn:'playing'|'stage-transition'='playing';
 let wholeProgress=mode?.progress,wholeIssue:SnapshotIssue|undefined;
 if(progress.wholeProgress!==undefined){try{wholeProgress=parseWholeProgress(progress.wholeProgress);}catch{wholeIssue='unsupported-save';}}
 const wholeRun=mode?createWholeRun(mode.definition,mode.index,mode.count,wholeProgress!,():boolean=>{
  const events=wholeRun!.state().events;return saveCompletion(events[events.length-1],mode.index+1);
 }):undefined;
 const definitions=mode?(mode.definitions??[mode.definition]).map((definition,i)=>({definition,recordKey:recordAddress(definition).key,levelId:mode.definitions?i+1:mode.index+1})):[];
 let recruitment:ReturnType<typeof createRecruitmentLedger>|undefined,recruitmentIssue:SnapshotIssue|undefined,continueForSave:ContinueData|undefined;
 let permanent:PermanentData|undefined,permanentForSave:PermanentData|undefined;
 let sceneDisplay=parseSceneDisplay(undefined,[]),sceneForSave:SceneDisplayData|undefined,sceneIssue:SnapshotIssue|undefined,previewSceneId=1,sceneNotice='';
 let daily=emptyDailyData(),dailyForSave:DailyData|undefined,dailyIssue:SnapshotIssue|undefined,activeFeatured:FeaturedQuestion|undefined,featuredPreview:FeaturedQuestion|undefined;
 const acceptanceIntents=new Map<string,{reply:ServerAcceptance;taskUnlocked:boolean}>();
 if(mainMode){try{
  if(progress.dailyData!==undefined)daily=parseDailyData(progress.dailyData);
  if([...daily.pending.map(e=>e.challengeId),...daily.accepted.map(r=>r.event.challengeId),...(daily.active?[daily.active.challengeId]:[])].some(id=>Number(id.slice(10))>progress.continueData.challengeSequence))throw Error('invalid-daily-challenge');
  if(daily.active?.snapshot){const checked=inspectChallengeStore({version:1,current:daily.active.snapshot,pending:{}},featuredPlaceholder.stages.map(s=>s.level),progress.continueData);if(checked.issue)throw Error(checked.issue);}
 }catch{dailyIssue='unsupported-save';}}
 let companionCat:CatId='orange',companionForSave:CatId|undefined,collectionNotice='',probabilityMode:'normal'|'pity'='normal',drawReply:DrawReply|undefined,exchangeCat:CatId|undefined,exchangeRequestId:string|undefined,requestSerial=0;
 if(mainMode){try{recruitment=createRecruitmentLedger(progress.recruitmentData===undefined?emptyRecruitmentData():progress.recruitmentData,{
  random(){if(!host.random)throw Error('missing-recruitment-random');return host.random();},
  settle(data){const rewards=settlePermanentRewards(permanent!,data);permanentForSave=rewards.permanent;const next=settleDailyTickets(dailyForSave??daily,rewards.recruitment);dailyForSave=next.daily;return next.recruitment;},
  save(data){try{return commitProgress(continueForSave??ledger.state().data,data);}finally{dailyForSave=undefined;permanentForSave=undefined;}},
 });companionCat=parseCompanionCat(progress.companionCat,recruitment.state().data.collection.ownedCats);
 permanent=preparePermanentData(progress,recruitment.state().data,definitions.map(d=>({permanentId:d.definition.id,mainLevel:d.levelId,recordKey:d.recordKey})));}catch{recruitmentIssue='unsupported-save';}}
 if(mainMode&&!recruitmentIssue){try{sceneDisplay=parseSceneDisplay(progress.sceneDisplayData,ownedDecorIds(permanent!));previewSceneId=sceneDisplay.selectedSceneId;}catch{sceneIssue='unsupported-save';}}
 const recruitmentVideo=recruitment?createRecruitmentVideo(recruitment,disabledRecruitmentVideo):undefined;
 const loaded=inspectChallengeStore(progress.challengeState,levels,progress.continueData,definitions,wholeProgress),writeBlocked=!!(progress.loadIssue||wholeIssue||recruitmentIssue||dailyIssue||sceneIssue||loaded.issue);
 let store=loaded.store,snapshotIssue:SnapshotIssue|undefined=progress.loadIssue??wholeIssue??recruitmentIssue??dailyIssue??sceneIssue??loaded.issue,restored=false,exitTo:'home'|'levels'='home',exitReturn:Screen='pause';
 const versions=new Map(levels.map(l=>[l.id,contentVersion(l)]));
 saved=!writeBlocked;
 const failureReason='soft-failure' as const;
 host.sound.enabled=progress.soundEnabled;
 function persist(){return !activeFeatured&&wholeRun?.state().dirty?wholeRun.flush():ledger.flush();}
 function syncDaily(){
  if(writeBlocked||!recruitment||!host.serverAccept)return;
  for(const event of [...daily.pending]){
   let reply:ServerAcceptance;
   try{const intent=acceptanceIntents.get(event.eventId);reply=intent?.reply??host.serverAccept({...event});
    const taskUnlocked=intent?.taskUnlocked??(recruitment.state().data.firstRecruitmentTicketGranted||recruitment.state().pendingMainLevels.includes(3)
     ||permanent!.firstClears.some(c=>c.mainLevel===3&&permanent!.pendingClearKeys.includes(c.key)));
    const next=acceptCompletion(daily,event.eventId,reply,taskUnlocked);
    if(next===daily)continue;
    acceptanceIntents.set(event.eventId,{reply,taskUnlocked});dailyForSave=next;
   }catch{continue;}
   if(!recruitment.flush())break;
   acceptanceIntents.delete(event.eventId);
  }
 }
 function enqueueCompletion(firstComplete=false){
  if(!mainMode)return;
  const s=game.state(),stages=activeFeatured?featuredPlaceholder.stages:mode?mode.definition.stages:[{stageId:'stage-1',level:levels[s.level-1]}];
  daily=queueCompletion(daily,{type:'level_completed',eventId:`${challengeId}:level_completed`,challengeId:challengeId!,canonicalIdentity:canonicalContentIdentity(stages),
   entryMode:activeFeatured?'daily_featured':firstComplete?'main':'replay',questionDate:activeFeatured?.questionDate??null});
 }
 function saveCompletion(event:Pick<WholeEvent,'type'|'firstComplete'>|undefined,mainLevel:number):boolean{
  if(event?.type==='level_completed')enqueueCompletion(event.firstComplete);
  if(mainMode&&event?.type==='level_completed')permanent=queueMainClear(permanent!,{permanentId:mode?mode.definition.id:legacyMainId(levels[mainLevel-1].id),mainLevel,recordKey:mode?recordAddress(mode.definition).key:`legacy-single-v1:${mainLevel}`},'whole-completion');
  if(mainMode&&event?.type==='level_completed'&&event.firstComplete){
   const before=progress;if(recruitment!.completeMainLevel(mainLevel)==='write-failed')return false;
   if(progress!==before){syncDaily();return saved;}
  }
  const result=ledger.flush();if(result)syncDaily();return result&&saved;
 }
 function createActiveGame(){return createGame(ctx,{art:host.art,records:activeFeatured?{1:daily.featuredRecords[featuredRecordKey(activeFeatured)]??0}:progress.bests,now:()=>gameTime,sound:host.sound,update(){},staged:!activeFeatured&&wholeRun?{ruleLevel:wholeRuleLevel(mode!.definition),onStageComplete(index){
  const s=game.state(),m=s.mistakes;
  if(wholeRun.completeStage(challengeId!,index,{score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:m.errors,opportunities:m.remaining,continueUsed:m.continueUsed})&&wholeRun.state().phase==='transition'){gestures.cancelAll();screen='stage-transition';transitionAt=gameTime+STAGE_TRANSITION_MS;}
 } }:undefined,onComplete:bests=>{
  if(activeFeatured){const key=featuredRecordKey(activeFeatured);daily={...daily,featuredRecords:{...daily.featuredRecords,[key]:bests[1]},active:daily.active?{...daily.active,snapshot:null}:null};enqueueCompletion();const result=persist();if(result)syncDaily();return result;}
  const level=game.state().level,firstComplete=progress.bests[level]===undefined;progress={...progress,bests,currentLevel:Math.min(level+1,levels.length),unlockedLevel:Math.max(progress.unlockedLevel,Math.min(level+1,levels.length))};
  if(tutorial){tutorial=false;game.setTutorial(false);}
  return saveCompletion({type:'level_completed',firstComplete},level);
 }},activeFeatured?featuredPlaceholder.stages.map(s=>s.level):levels);}
 let game=createActiveGame();
 function liveSnapshot(data:ContinueData):ChallengeSnapshot|null {
  if(!challengeId)return store.current?withResolution(store.current,data):null;
  const s=game.state();if(s.mistakes.completed&&(activeFeatured||!wholeRun))return null;
  const snapshot:ChallengeSnapshot={version:1,challengeId,levelId:levels[s.level-1].id,contentVersion:versions.get(levels[s.level-1].id)!,rulesVersion:1,stageIndex:0,status:'playing',remaining:s.ribbons.filter(r=>!s.removed.includes(r.id)).map(r=>r.id),opportunities:s.mistakes.remaining,totalErrors:s.mistakes.errors,score:s.score,combo:s.combo,maxCombo:s.maxCombo,hint:s.hint,continue:{used:s.mistakes.continueUsed,target:s.continueHint},failureResolution:null,pendingReward:null};
  if(activeFeatured){snapshot.levelId=featuredPlaceholder.stages[0].level.id;snapshot.contentVersion=contentVersion(featuredPlaceholder.stages[0].level);}
  else if(wholeRun){const w=wholeRun.state();Object.assign(snapshot,{version:2,levelId:mode!.index+1,contentVersion:mode!.definition.contentVersion,rulesVersion:mode!.definition.rulesVersion,stageIndex:w.stageIndex,whole:{recordKey:w.address.key,stageId:mode!.definition.stages[w.stageIndex].stageId,phase:w.phase,events:w.events,delta:w.delta,firstComplete:w.firstComplete}});}
  return withResolution(snapshot,data);
 }
 function projectStore(data:ContinueData):ChallengeStore {
  const current=activeFeatured?(store.current?withResolution(store.current,data):null):liveSnapshot(data),pending:ChallengeStore['pending']={};
  for(const [id,s] of Object.entries(store.pending)){const next=withResolution(s,data);if(next.pendingReward)pending[id]=next;}
  if(current){if(current.pendingReward)pending[current.challengeId]=current;else delete pending[current.challengeId];}
  return {version:1,current,pending};
 }
 function commitProgress(continueData:ContinueData,recruitmentData?:RecruitmentData){
  const selected=companionForSave??companionCat;
  if(writeBlocked||mainMode&&!recruitmentData?.collection.ownedCats.includes(selected)){saved=false;return false;}
  let nextDaily=dailyForSave??daily;
  if(activeFeatured&&nextDaily.active)nextDaily={...nextDaily,active:{...nextDaily.active,snapshot:liveSnapshot(continueData)}};
  const nextScene=sceneForSave??sceneDisplay;
  const challengeState=projectStore(continueData),next={...progress,challengeState,continueData,...(wholeRun?{wholeProgress:wholeRun.state().progress}:{}),...(recruitmentData?{recruitmentData,companionCat:selected,dailyData:nextDaily,permanentData:permanentForSave,sceneDisplayData:nextScene}:{}),freeContinueUsed:progress.freeContinueUsed||continueData.tutorial.claimed,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}};
  try{saved=host.save(next);}catch{saved=false;}snapshotIssue=saved?undefined:'write-failed';if(saved){progress=next;store=challengeState;companionCat=selected;daily=nextDaily;sceneDisplay=nextScene;if(permanentForSave)permanent=permanentForSave;}return saved;
 }
 const ledger=createContinueLedger(progress.continueData,{serverDay:host.serverDay,
  save(continueData){if(!recruitment)return commitProgress(continueData);continueForSave=continueData;try{return recruitment.flush();}finally{continueForSave=undefined;}},
  canApply:id=>id===challengeId&&screen==='failure'&&game.state().mistakes.canContinue&&originalStage(id),
  apply(id){if(id!==challengeId||screen!=='failure'||!game.continueRun())return false;screen='playing';lastFrame=host.now();return true;},
 });
 function originalStage(id:string){const original=store.pending[id]??(store.current?.challengeId===id?store.current:undefined);return !wholeRun||!!original&&original.stageIndex===game.state().stageIndex&&original.whole?.recordKey===wholeRun.state().address.key;}
 const gestures=createGestures(targetAt,({x,y})=>input(x,y));
 function resize(w:number,h:number,top=0,bottom=0){gestures.cancelAll();width=w;height=h;layout=productLayout(w,h,top,bottom);matSurface=undefined;game.resize(layout.board.w,layout.board.h,layout.unit);}
 function openFeatured(){if(writeBlocked){screen='storage-notice';return;}featuredPreview=daily.active?.snapshot?daily.active.question:featuredQuestion(host.serverDay());screen='featured';}
 function startFeatured(retry=false){
  if(writeBlocked)return;
  const resume=!retry&&daily.active?.snapshot,id=resume?daily.active!.challengeId:ledger.newChallenge();
  activeFeatured=resume?daily.active!.question:featuredQuestion(host.serverDay());featuredPreview=activeFeatured;
  game=createActiveGame();game.resize(layout.board.w,layout.board.h,layout.unit);tutorial=false;gameTime=0;transitionAt=Infinity;
  if(resume){restore(resume);return;}
  challengeId=id;daily={...daily,active:{question:activeFeatured,challengeId,snapshot:null}};
  game.start(0);screen='playing';restored=false;lastFrame=host.now();persist();
 }
 function leaveFeatured(){activeFeatured=undefined;featuredPreview=undefined;challengeId=undefined;game=createActiveGame();game.resize(layout.board.w,layout.board.h,layout.unit);screen='home';}
 function start(n:number){if(activeFeatured){startFeatured(true);return;}if(wholeRun){if(writeBlocked){screen='storage-notice';return;}challengeId=ledger.newChallenge();wholeRun.start(challengeId);game.start(0);tutorial=mode!.definition.rulesPolicy==='tutorial-protected'&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};game.setTutorial(tutorial);screen='playing';restored=false;gameTime=0;transitionAt=Infinity;lastFrame=host.now();persist();return;}if(n<1||n>progress.unlockedLevel||n>levels.length)return;progress={...progress,currentLevel:n};tutorial=n===1&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};const rule=n>=4&&!progress.mistakeRuleSeen;
  if(writeBlocked){screen='storage-notice';return;}
  if(rule)progress={...progress,mistakeRuleSeen:true};
  challengeId=ledger.newChallenge();game.start(n-1);game.setTutorial(tutorial);screen=rule?'rule':'playing';restored=false;lastFrame=host.now();persist();}
 function restore(s:ChallengeSnapshot){
  if(writeBlocked){screen='storage-notice';return false;}
  if(s.whole&&s.whole.recordKey!==wholeRun?.state().address.key)return false;
  challengeId=s.challengeId;gameTime=0;tutorial=false;
  if(s.whole){wholeRun!.restore(s.challengeId,s.stageIndex,s.whole);game.start(s.stageIndex,s);}else game.start(activeFeatured?0:levels.findIndex(l=>l.id===s.levelId),s);
  game.setTutorial(false);screen=s.status==='transition'?'stage-transition':s.status==='completed'?'win':s.status==='playing'?'playing':'failure';transitionAt=screen==='stage-transition'?STAGE_TRANSITION_MS:Infinity;restored=true;lastFrame=host.now();return true;
 }
 function openLevel(n:number){if(wholeRun){if(store.current?.whole?.recordKey===wholeRun.state().address.key)restore(store.current);else start(1);return;}if(writeBlocked){screen='storage-notice';return;}if(store.current?.levelId===levels[n-1]?.id)restore(store.current);else start(n);}
 function saveExit(destination:'home'|'levels'){exitTo=destination;const from=screen==='save-error'?exitReturn:screen;persist();if(!saved){exitReturn=from;screen='save-error';return;}if(activeFeatured){leaveFeatured();return;}if(destination==='levels')levelReturn=from;screen=destination;}
 function fail(){
  gestures.cancelAll();
  screen='failure';ledger.fail(challengeId!);
 }
 function continueOffer(){return challengeId&&game.state().mistakes.canContinue?ledger.offer(challengeId):undefined;}
 function requestContinue(source:ContinueSource,checkVideo?:()=>VideoAvailability){if(screen!=='failure'||!challengeId||!game.state().mistakes.canContinue)return;return ledger.begin(challengeId,source,checkVideo);}
 function resumeFailure(){const source=continueOffer();if(!source)return;const receipt=ledger.state().data.failures[challengeId!]?.redemptionRequestId;if(receipt){ledger.retry(receipt);return;}const attempt=requestContinue(source);if(attempt?.saved)ledger.resolve({...attempt.request,result:'rewarded'});}
 // 回调必须携带原请求/挑战身份；真实广告仍不可用，界面不提供视频入口。
 function resolveContinue(response:ContinueResponse){return ledger.resolve(response);}

 function pause(){gestures.cancelAll();if(screen==='playing'||screen==='stage-transition'){pauseReturn=screen;screen='pause';lastFrame=host.now();}if(challengeId)persist();}
 function ownedCats(){return recruitment?.state().data.collection.ownedCats??['orange'] as CatId[];}
 function collectionView(){
  if(!recruitment)return;
  const data=recruitment.state().data,pool=recruitment.pool(),collection=data.collection,normal=disclosedPercentages(pool.normalProbabilities),pity=disclosedPercentages(pool.pityProbabilities);
  const pending=Object.values(data.draws).find(draw=>draw.phase==='prepared');
  return {rulesVersion:data.rulesVersion,poolVersion:pool.poolVersion,draw_tickets:collection.freeTickets,duplicateMarks:collection.duplicateMarks,
   consecutiveDuplicates:collection.consecutiveDuplicates,pityRemaining:Math.max(0,catRules.duplicateThreshold-collection.consecutiveDuplicates),pity:pool.pity,
   canDraw:pool.canDraw&&!pending,canExchange:pool.unowned.length>0&&collection.duplicateMarks>=catRules.exchangeCost&&!pending,
   pending,video:recruitmentVideo!.availability(),nextAchievement:pool.nextAchievement,unlocked:pool.unlocked.map(cat=>cat.id),exchangeCandidates:pool.unowned.map(cat=>cat.id),
   cats:catRules.cats.map((cat,i)=>({...cat,status:collection.ownedCats.includes(cat.id)?'owned' as const:cat.unlockMainLevel<=collection.highestMainLevelCleared?'unowned' as const:'locked' as const,
    normalPercent:normal[i],pityPercent:pity[i]}))};
 }
 function nextRequestId(kind:'draw'|'exchange'){
  const data=recruitment!.state().data;
  let id:string;do{id=`p2b:${kind}:${++requestSerial}`;}while(Object.prototype.hasOwnProperty.call(data.draws,id)||Object.prototype.hasOwnProperty.call(data.exchanges,id));return id;
 }
 function openRecruitment(){probabilityMode=recruitment!.pool().pity?'pity':'normal';collectionNotice='';screen='recruitment';}
 function ticketDraw(){
  const pending=Object.values(recruitment!.state().data.draws).find(draw=>draw.phase==='prepared');
  if(pending&&pending.source!=='ticket')return;
  const id=pending?.draw_request_id??nextRequestId('draw');
  drawReply=recruitment!.beginDraw(id,'ticket');
  if(drawReply.status==='ok')drawReply=recruitment!.resolveDraw(id);
  screen=drawReply.request?.phase==='granted'?'recruitment-result':'recruitment-pending';
 }
 function selectCompanion(id:CatId){
  if(writeBlocked||!ownedCats().includes(id))return false;
  companionForSave=id;let result:boolean;try{result=persist();}finally{companionForSave=undefined;}
  collectionNotice=result?catsCopy.selected(catRules.cats.find(cat=>cat.id===id)!.name):catsCopy.saveFailed;return result;
 }
 function highestMainLevel(){return recruitment?.state().data.collection.highestMainLevelCleared??0;}
 function sceneView(){
  if(!mainMode||!permanent)return;
  const owned=ownedDecorIds(permanent),highest=highestMainLevel();
  return {...sceneDisplay,enabledDecorIds:[...sceneDisplay.enabledDecorIds],
   activeSceneId:sceneIsOpen(sceneDisplay.selectedSceneId,highest)?sceneDisplay.selectedSceneId:1,previewSceneId,
   scenes:SCENES.map(scene=>({...scene,open:sceneIsOpen(scene.id,highest),
    slots:DECORATIONS.filter(d=>d.chapterId===scene.id).map(d=>({...d,scene:scene.name,owned:owned.includes(d.id),
     enabled:sceneDisplay.enabledDecorIds.includes(d.id),placeholder:true}))}))};
 }
 function saveScene(candidate:SceneDisplayData|undefined){
  if(writeBlocked||!candidate)return false;
  sceneForSave=candidate;let result:boolean;try{result=persist();}finally{sceneForSave=undefined;}
  sceneNotice=result?sceneWords.saved:sceneWords.saveFailed;return result;
 }
 function confirmExchange(){
  if(!exchangeCat||!exchangeRequestId)return;
  const reply=recruitment!.exchange(exchangeRequestId,exchangeCat);
  if(reply.status==='ok'){collectionNotice='';screen='exchange-result';}else collectionNotice=catsCopy.saveFailed;
 }
 function dailyView(){
  if(!mainMode)return;
  const day=host.serverDay(),last=daily.accepted[daily.accepted.length-1],question=activeFeatured??featuredPreview??featuredQuestion(day);
  const unlocked=recruitment?.state().data.firstRecruitmentTicketGranted??false,count=distinctCompleted(daily,day),claimed=daily.ticketGrants.includes(dailyTicketKey(daily.accountId,day));
  return {day,unlocked,count:Math.min(2,count),claimed,pending:daily.pending.length,waitingForDraw:unlocked&&count>=2&&!claimed,
   duplicate:!!last&&daily.accepted.slice(0,-1).some(row=>row.completionDay===last.completionDay&&row.event.canonicalIdentity===last.event.canonicalIdentity),
   lastCompletionDay:last?.completionDay,lastQuestionDate:last?.event.questionDate,question,completed:daily.featuredRecords[featuredRecordKey(question)]!==undefined,
   canResume:!!daily.active?.snapshot,localSimulation:true};
 }
 function controls():Control[]{
  const y=layout.header.y,center=(layout.top+layout.height-layout.bottom)/2,homeCenter=layout.homeCenter-(mainMode?40.5:0);
  const button=(id:string,label:string,x:number,y:number,w:number,h=48,primary=false):Control=>({id,label,x,y,w,h,primary});
  const collectionEntries=mainMode?[button('cats',catsCopy.atlas,12,y,112),button('recruitment',catsCopy.recruitment,134,y,100)]:[];
  const dailyEntries=mainMode?[button('featured',dailyWords.featured,18,homeCenter+244,158),button('daily-ticket',dailyWords.ticket,184,homeCenter+244,158)]:[];
  if(screen==='featured')return [button('daily-home',words.back,12,y,68),button('featured-start',dailyView()!.canResume?words.continue:dailyView()!.completed?copy.replay:words.start,64,y+376,232,56,true),...(dailyView()!.canResume?[button('featured-retry',diff.restart,64,y+446,232)]:[])];
  if(screen==='daily-ticket')return [button('daily-home',words.back,12,y,68),{...button('daily-sync',dailyWords.sync,64,y+424,232,52,true),disabled:!daily.pending.length||writeBlocked},button('featured',dailyWords.featured,64,y+490,232)];
  if(activeFeatured&&screen==='win')return [button('replay',copy.replay,64,center+177,232,60,true),button('daily-ticket',dailyWords.ticket,64,center+249,232),button('daily-home',words.home,12,y,96)];
  if(wholeRun&&screen==='home')return [button('start',store.current?.whole?.recordKey===wholeRun.state().address.key?words.continue:words.start,64,homeCenter+110,232,64,true),button('settings',words.settings,266,y,82),...collectionEntries,...dailyEntries];
  if(wholeRun&&screen==='win')return [button('replay',copy.replay,64,center+177,232,60,true),button('home',words.home,64,center+249,232)];
  if(screen==='stage-transition')return [button('pause',words.pause,288,y,60,50)];
  if(screen==='home')return [button('start',store.current||Object.keys(progress.bests).length?words.continue:words.start,64,homeCenter+110,232,64,true),button('levels',copy.choose,64,homeCenter+186,232),button('settings',words.settings,266,y,82),...collectionEntries,...dailyEntries];
  if(screen==='cats')return [button('collection-home',words.back,12,y,68),button('recruitment',catsCopy.recruitment,90,layout.height-layout.bottom-62,180,48,true),
   button('memorial',sceneWords.memorial,246,y,102),
   ...catRules.cats.flatMap((cat,i)=>ownedCats().includes(cat.id)?[{...button(`companion-${cat.id}`,companionCat===cat.id?catsCopy.companion(cat.name):catsCopy.select(cat.name),26+i%2*166,y+140+Math.floor(i/2)*134,140,44),disabled:companionCat===cat.id}]:[])];
  if(screen==='memorial'){
   const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!;
   return [button('cats',words.back,12,y,68),
    ...v.scenes.map((s,i)=>({...button(`scene-preview-${s.id}`,sceneWords.scene(s.name,s.open),18+i%2*166,y+54+Math.floor(i/2)*50,158,44),fontSize:14})),
    ...scene.slots.flatMap((slot,i)=>slot.owned?[{...button(`decor-${slot.id}`,slot.enabled?sceneWords.disable:sceneWords.enable,27+i%2*166,y+403+Math.floor(i/2)*98,140,42),disabled:!scene.open}]:[]),
    {...button('scene-use',scene.open?(v.activeSceneId===scene.id?sceneWords.using:sceneWords.use):sceneWords.locked,64,y+568,232,48,true),fontSize:20,disabled:!scene.open||v.activeSceneId===scene.id}];
  }
  if(screen==='recruitment'){
   const v=collectionView()!;
   return [button('cats',catsCopy.atlas,12,y,100),
    {...button('ticket-draw',v.pending?.source==='ticket'?catsCopy.retry:catsCopy.draw,18,y+150,156,48,true),fontSize:18,disabled:writeBlocked||(!v.canDraw||v.draw_tickets<1)&&v.pending?.source!=='ticket'},
    {...button('recruitment-video',catsCopy.video,184,y+150,158,48),fontSize:14,disabled:true},
    {...button('exchange',catsCopy.exchange(catRules.exchangeCost),18,y+230,324,44),disabled:!v.canExchange||writeBlocked},
    button('probability-normal',catsCopy.normal,18,y+302,156,44),button('probability-pity',catsCopy.pityProbability,186,y+302,156,44)];
  }
  if(screen==='exchange')return [button('recruitment',words.back,12,y,68),...collectionView()!.exchangeCandidates.map((id,i)=>button(`exchange-cat-${id}`,catRules.cats.find(cat=>cat.id===id)!.name,26+i%2*166,y+192+Math.floor(i/2)*134,140,44))];
  if(screen==='exchange-confirm')return [{...button('exchange-confirm',catsCopy.confirm,64,center+76,232,52,true),disabled:writeBlocked},button('exchange',catsCopy.cancel,64,center+142,232)];
  if(screen==='recruitment-pending')return [button('draw-retry',catsCopy.retry,64,center+76,232,52,true),button('recruitment',catsCopy.backRecruit,64,center+142,232)];
  if(screen==='recruitment-result'||screen==='exchange-result')return [button('recruitment',catsCopy.backRecruit,64,center+104,232,52,true),button('cats',catsCopy.atlas,64,center+170,232)];
  if(screen==='save-error')return [button('retry-save',words.retrySave,72,center+36,216,52,true),button('cancel-save',words.back,72,center+106,216)];
  if(screen==='storage-notice')return [button('notice-home',words.back,72,center+66,216)];
  if(screen==='levels'){const columns=levels.length>10?4:2,w=columns===4?76:154,gap=columns===4?8:12;
   return [button('back',words.back,12,y,76),...levels.map((_,i)=>({...button(`level-${i+1}`,words.levelAccess(i+1,progress.bests[i+1],i+1>progress.unlockedLevel),18+(i%columns)*(w+gap),center-238+Math.floor(i/columns)*92,w,80),disabled:i+1>progress.unlockedLevel}))];}
  if(screen==='failure')return [...(continueOffer()?[button('free-continue',saved?diff.freeContinue:diff.retryContinue,64,center+20,232,56,true)]:[]),button('restart',diff.restart,64,center+92,232),button(wholeRun||activeFeatured?'home':'levels',wholeRun||activeFeatured?words.home:diff.select,64,center+154,232)];
  if(screen==='rule')return [button('understood',diff.understood,72,center+50,216,52,true)];
  if(screen==='playing')return [{...button('hint',game.state().hint.used?words.hintUsed:words.hint,224,y,56,50),disabled:game.state().hint.used},button('pause',words.pause,288,y,60,50),...(tutorial?[button('skip',words.skip,120,layout.decoration.y,120,44)]:[])];
  if(screen==='pause'||screen==='settings'){
   const list=[button('sound',progress.soundEnabled?copy.soundOn:copy.soundOff,72,center-28,216)];
   if(screen==='pause')list.unshift(button('resume',words.resume,72,center-92,216,52,true));
   if(screen==='pause')list.push(button('restart',copy.restart,72,center+34,216));
   list.push(button(screen==='pause'?'home':'close',screen==='pause'?words.saveExit:words.back,72,center+(screen==='pause'?96:34),216));
   return list;
  }
  if(screen==='win')return [button('next',game.state().level===levels.length?words.finish:copy.next,64,center+177,232,60,true),button('levels',words.select,36,center+249,138),button('replay',copy.replay,186,center+249,138)];
  return [button('levels',words.endAction,64,center+158,232,60,true),button('home',words.homeAction,64,center+232,232)];
 }
 function activate(id:string){
  if(!controls().some(c=>c.id===id&&!c.disabled))return;
  gestures.cancelAll();
  host.sound.unlock();
  if(id==='memorial'){if(writeBlocked){screen='storage-notice';return;}previewSceneId=sceneDisplay.selectedSceneId;sceneNotice='';screen='memorial';return;}
  if(id.startsWith('scene-preview-')){previewSceneId=Number(id.slice(14));sceneNotice='';return;}
  if(id==='scene-use'){saveScene(selectScene(sceneDisplay,previewSceneId,highestMainLevel()));return;}
  if(id.startsWith('decor-')){saveScene(toggleDecor(sceneDisplay,id.slice(6),ownedDecorIds(permanent!),highestMainLevel()));return;}
  if(id==='featured'){openFeatured();return;}
  if(id==='featured-start'||id==='featured-retry'){startFeatured(id==='featured-retry');return;}
  if(id==='daily-ticket'){screen='daily-ticket';syncDaily();return;}
  if(id==='daily-sync'){syncDaily();return;}
  if(id==='daily-home'){if(activeFeatured)saveExit('home');else screen='home';return;}
  if(id==='cats'||id==='recruitment'){if(writeBlocked){screen='storage-notice';return;}if(id==='cats'){screen='cats';collectionNotice='';}else openRecruitment();return;}
  if(id==='collection-home'){screen='home';return;}
  if(id==='probability-normal'||id==='probability-pity'){probabilityMode=id==='probability-normal'?'normal':'pity';return;}
  if(id==='ticket-draw'||id==='draw-retry'){ticketDraw();return;}
  if(id==='exchange'){screen='exchange';collectionNotice='';return;}
  if(id.startsWith('exchange-cat-')){exchangeCat=id.slice(13) as CatId;exchangeRequestId=nextRequestId('exchange');screen='exchange-confirm';return;}
  if(id==='exchange-confirm'){confirmExchange();return;}
  if(id.startsWith('companion-')){selectCompanion(id.slice(10) as CatId);return;}
  if(id==='retry-save'){saveExit(exitTo);return;}
  if(id==='cancel-save'){screen=exitReturn;return;}
  if(id==='notice-home'){screen='home';return;}
  if(id==='free-continue'){resumeFailure();return;}
  if(id==='hint'){useHint();return;}
  if(id==='understood'){screen='playing';lastFrame=host.now();return;}
  if(id==='start'){openLevel(store.current?levels.findIndex(l=>l.id===store.current!.levelId)+1:progress.currentLevel);return;}
  if(id.startsWith('level-')){openLevel(Number(id.slice(6)));return;}
  if(id==='pause'){pause();return;}
  if(id==='settings'){settingsReturn=screen;screen='settings';return;}
  if(id==='levels'){if(screen==='failure'){saveExit('levels');return;}levelReturn=screen;screen='levels';return;}
  if(id==='back'){screen=levelReturn;return;}
  if(id==='close'){screen=settingsReturn;return;}
  if(id==='resume'){screen=pauseReturn;lastFrame=host.now();return;}
  if(id==='skip'){tutorial=false;game.setTutorial(false);return;}
  if(id==='sound'){progress={...progress,soundEnabled:!progress.soundEnabled};host.sound.enabled=progress.soundEnabled;persist();return;}
  if(id==='home'){if(challengeId)saveExit('home');else screen='home';return;}
  if(id==='restart'||id==='replay'){start(game.state().level);return;}
  if(id==='next'){if(game.state().level===levels.length)screen='end';else start(game.state().level+1);}
 }
 function targetAt(x:number,y:number){
  const px=x/layout.unit,py=y/layout.unit;
  const c=controls().find(c=>!c.disabled&&px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);
  if(c)return `control:${screen}:${c.id}`;
  const b=layout.board;
  if(screen==='playing'&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){const r=game.targetAt(px-b.x,py-b.y);if(r)return `ribbon:${game.state().level}:${r.id}`;}
 }
 function input(x:number,y:number){
  const px=x/layout.unit,py=y/layout.unit;
  const c=controls().find(c=>!c.disabled&&px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);
  if(c){activate(c.id);return;}
  const b=layout.board;
  if(screen==='playing'&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){host.sound.unlock();if(game.input(px-b.x,py-b.y)){if(mode?.definition.rulesPolicy==='tutorial-protected'&&tutorial&&game.state().removed.length){tutorial=false;game.setTutorial(false);}if(game.state().mistakes.failed)fail();else if(!game.state().mistakes.completed)persist();}}
 }
 function text(label:string,x:number,y:number,size=16,color='#683d26',align='center',bold=true){ctx.fillStyle=color;ctx.font=`${bold?'bold ':''}${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;ctx.textAlign=align;ctx.fillText(label,x,y);}
 function round(r:Rect,radius=20,c:CanvasContext=ctx){const {x,y,w,h}=r;c.beginPath();c.moveTo(x+radius,y);c.lineTo(x+w-radius,y);c.quadraticCurveTo(x+w,y,x+w,y+radius);c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);c.lineTo(x+radius,y+h);c.quadraticCurveTo(x,y+h,x,y+h-radius);c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);c.closePath();}
 function paintMat(r:Rect,c:CanvasContext){
  c.save();round(r,20,c);c.shadowColor='#633e2c30';c.shadowBlur=6;c.shadowOffsetY=3;c.fillStyle='#f5d4ab';c.fill();c.shadowColor='transparent';
  c.save();round(r,20,c);c.clip();const img=host.art.images.background;
  // 取毛毡中心，避开原图椭圆边缘；不拉伸整个椭圆来限定游戏空间。
  if(img)c.drawImage(img,img.width*.22,img.height*.32,img.width*.56,img.height*.44,r.x,r.y,r.w,r.h);
  c.restore();round(r,20,c);c.strokeStyle='#fff3d9a0';c.lineWidth=2;c.stroke();c.restore();
 }
 function mat(r:Rect){
  if(r!==layout.board||!host.createSurface){paintMat(r,ctx);return;}
  if(!matSurface||matBackground!==host.art.images.background){
   matBackground=host.art.images.background;matSurface=host.createSurface((r.w+20)*layout.unit,(r.h+20)*layout.unit);
   const c=matSurface.ctx;c.save();c.scale(layout.unit,layout.unit);paintMat({...r,x:10,y:10},c);c.restore();
  }
  ctx.drawImage(matSurface.image,r.x-10,r.y-10,r.w+20,r.h+20);
 }
 function heading(label:string){text(label,180,layout.header.y+31,24);}
 const sceneColors=['#f9e2b5','#e7c9a5','#edcfbc','#d4dfbe','#ecd4ad','#c6cbd2'];
 function sceneBackdrop(id:number,r:Rect){
  ctx.save();round(r,12);ctx.clip();ctx.fillStyle=sceneColors[id-1];ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.fillStyle='#fff7e080';ctx.strokeStyle='#927456';ctx.lineWidth=2;
  const x=r.x+r.w*.18,y=r.y+12,w=r.w*.64,h=r.h*.42;
  if(id===1||id===6){ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w/2,y+h);ctx.stroke();}
  else if(id===2){ctx.fillRect(x,y+8,w*.6,h);ctx.strokeRect(x,y+8,w*.6,h);ctx.fillRect(x+w*.75,y,w*.2,h+8);}
  else if(id===3){round({x,y:y+8,w,h:h*.8},14);ctx.fill();ctx.stroke();}
  else if(id===4){for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x+w*(i+.5)/3,y+h*.5,w*.12,h*.45,i*.3,0,Math.PI*2);ctx.fill();ctx.stroke();}}
  else{ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w*.8,y+h);ctx.lineTo(x+w*.2,y+h);ctx.closePath();ctx.fill();ctx.stroke();}
  ctx.fillStyle='#ac886240';ctx.fillRect(r.x,r.y+r.h*.6,r.w,r.h*.4);ctx.restore();
 }
 function drawMemorial(){
  const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!,y=layout.header.y;
  ctx.fillStyle='#fff0d6';ctx.fillRect(0,0,360,layout.height);heading(sceneWords.memorial);
  sceneBackdrop(scene.id,{x:18,y:y+232,w:324,h:114});
  text(sceneWords.background,180,y+229,12);
  scene.slots.forEach((slot,i)=>{
   const x=27+i*80;
   round({x,y:y+262,w:66,h:58},8);ctx.fillStyle=scene.open&&slot.owned&&slot.enabled?'#fbe7c8':'#eee3d3';ctx.fill();
   ctx.strokeStyle='#b79b7b';ctx.lineWidth=1;ctx.setLineDash(slot.owned&&slot.enabled?[]:[3,3]);ctx.stroke();ctx.setLineDash([]);
   text(sceneWords.slot(slot.slotIndex,slot.enabled?sceneWords.displayed:sceneWords.empty),x+33,y+282,10);
   if(slot.owned&&slot.enabled){text(slot.name,x+33,y+298,11);text(sceneWords.placeholder,x+33,y+312,10);}
   else text(slot.owned?sceneWords.stored:sceneWords.unowned,x+33,y+305,11);
  });
  text(scene.open?scene.name:sceneWords.unlock(scene.opensAfter),180,y+339,12);
  scene.slots.forEach((slot,i)=>{
   const x=18+i%2*166,cy=y+356+Math.floor(i/2)*98;
   text(sceneWords.slot(slot.slotIndex,slot.name),x+79,cy+18,14);
   text(slot.owned?`${sceneWords.owned} · ${slot.enabled?sceneWords.displayed:sceneWords.stored}`:sceneWords.grant(slot.mainLevel),x+79,cy+38,11,'#74543b');
   if(!slot.owned)text(sceneWords.unowned,x+79,cy+71,15,'#89755f');
  });
  text(sceneNotice||sceneWords.appearance,180,y+646,13,sceneNotice===sceneWords.saveFailed?'#9b3824':'#74543b');
 }
 function stat(label:string,value:string,x:number,y:number){text(label,x,y,14,'#59351f');text(value,x,y+27,26);}
 function catPortrait(id:CatId,r:Rect){
  if(sprite(ctx,host.art,id as ArtKey,r.x,r.y,r.w,r.h))return;
  round(r,8);ctx.fillStyle='#f7e4c9';ctx.fill();ctx.strokeStyle='#a88464';ctx.lineWidth=1;ctx.stroke();
  text(catRules.cats.find(cat=>cat.id===id)!.name,r.x+r.w/2,r.y+r.h/2-3,Math.min(16,r.h*.27));
  text(catsCopy.placeholder,r.x+r.w/2,r.y+r.h/2+12,Math.min(12,r.w/4.5),'#74543b');
 }
 function ownedPortraits(r:Rect){
  const ids=ownedCats(),columns=Math.min(ids.length,4),rows=Math.ceil(ids.length/columns),w=Math.min(r.w/columns,120),h=r.h/rows;
  ids.forEach((id,i)=>{const count=Math.min(columns,ids.length-Math.floor(i/columns)*columns),x=r.x+r.w/2-count*w/2+i%columns*w,y=r.y+Math.floor(i/columns)*h;
   const portraitHeight=Math.min(h-24,(w-8)*1.15);
   catPortrait(id,{x:x+4,y:y+h-24-portraitHeight,w:w-8,h:portraitHeight});text(catRules.cats.find(cat=>cat.id===id)!.name,x+w/2,y+h-7,13);
  });
 }
 function drawCollection(){
  const v=collectionView()!,y=layout.header.y,center=(layout.top+layout.height-layout.bottom)/2;
  ctx.fillStyle='#fff0d6';ctx.fillRect(0,0,360,layout.height);
  if(screen==='cats'){
   heading(catsCopy.atlas);
   v.cats.forEach((cat,i)=>{
    const x=18+i%2*166,cy=y+60+Math.floor(i/2)*134;
    round({x,y:cy,w:158,h:130},12);ctx.fillStyle=cat.status==='owned'?'#ffe1ba':'#f2e4d2';ctx.fill();
    ctx.save();if(cat.status!=='owned')ctx.globalAlpha=.62;catPortrait(cat.id,{x:x+7,y:cy+5,w:52,h:48});ctx.restore();
    text(cat.name,x+108,cy+25,18);text(catsCopy[cat.status],x+108,cy+44,11,'#74543b');
    text(cat.acquisition==='initial_owned'?catsCopy.initial:cat.acquisition==='first_clear_direct_grant'?catsCopy.gift:catsCopy.unlock(cat.unlockMainLevel),x+79,cy+65,11);
    if(cat.acquisition!=='achievement_unlocked_recruitment_pool')text(catsCopy.excluded,x+79,cy+79,10,'#74543b');
   });
   text(collectionNotice||catsCopy.appearance,180,layout.height-layout.bottom-77,13,'#74543b');return;
  }
  if(screen==='recruitment'){
   heading(catsCopy.recruitment);text(catsCopy.tickets(v.draw_tickets),96,y+81,20);text(catsCopy.marks(v.duplicateMarks),258,y+81,18);
   text(v.unlocked.length&&!v.exchangeCandidates.length?catsCopy.pityRetained(v.consecutiveDuplicates,catRules.duplicateThreshold):catsCopy.pity(v.pityRemaining),180,y+111,14);
   const reason=v.pending?(v.pending.source==='video'?catsCopy.videoUnresolved:catsCopy.pending):!v.unlocked.length?catsCopy.poolLocked:!v.exchangeCandidates.length?catsCopy.allOwned:v.draw_tickets<1?catsCopy.noTicket:catsCopy.ticketSource;
   text(reason,180,y+136,12,'#74543b');text(catsCopy.videoPending,180,y+217,12,'#74543b');
   if(!v.canExchange)text(v.exchangeCandidates.length?catsCopy.exchangeShort(catRules.exchangeCost):v.unlocked.length?(v.nextAchievement?catsCopy.nextGoal(v.nextAchievement.name,v.nextAchievement.unlockMainLevel):catsCopy.allCollected):catsCopy.exchangeNone,180,y+293,12,'#74543b');
   const pity=probabilityMode==='pity';
   ctx.fillStyle='#9b603e';ctx.fillRect(pity?202:34,y+349,124,2);
   text(pity?catsCopy.pityDetail:catsCopy.normalDetail,180,y+369,12,'#74543b');
   const poolCats=v.cats.filter(cat=>cat.acquisition==='achievement_unlocked_recruitment_pool');
   poolCats.forEach((cat,i)=>{
    const cy=y+391+i*22,color=cat.status==='locked'?'#86735e':'#59351f';
    text(cat.name,26,cy,14,color,'left');text(catsCopy[cat.status],172,cy,12,color);
    text(catsCopy.probability(pity?cat.pityPercent:cat.normalPercent),330,cy,14,color,'right');
   });
   const percentages=poolCats.map(cat=>pity?cat.pityPercent:cat.normalPercent),total=percentages.reduce((sum,n)=>sum+n,0);
   text(total?`${pity?catsCopy.pityTotal:catsCopy.normalTotal} ${catsCopy.probability(total)}`:catsCopy.probabilityEmpty,180,y+527,12);
   text(catsCopy.rulesVersion,18,y+547,10,'#74543b','left');text(v.rulesVersion,18,y+560,10,'#59351f','left',false);
   text(catsCopy.poolVersion,18,y+576,10,'#74543b','left');
   (v.poolVersion.match(/.{1,48}/g)??[]).forEach((line,i)=>text(line,18,y+589+i*12,9.5,'#59351f','left',false));
   text(catsCopy.localRandom,180,y+643,12);text(catsCopy.formalRandom,180,y+660,11,'#74543b');text(catsCopy.formalOwner,180,y+675,11,'#74543b');return;
  }
  if(screen==='exchange'){
   heading(catsCopy.exchangeTitle);text(`${catsCopy.marks(v.duplicateMarks)} · ${catsCopy.exchange(catRules.exchangeCost)}`,180,y+86,16);
   v.exchangeCandidates.forEach((id,i)=>{const x=18+i%2*166,cy=y+112+Math.floor(i/2)*134;
    round({x,y:cy,w:158,h:130},12);ctx.fillStyle='#ffe1ba';ctx.fill();catPortrait(id,{x:x+48,y:cy+8,w:62,h:64});
   });
   if(!v.exchangeCandidates.length)text(catsCopy.exchangeNone,180,center,16);
   text(catsCopy.exchangeKept,180,layout.height-layout.bottom-30,14,'#74543b');return;
  }
  if(screen==='recruitment-pending'){
   text(catsCopy.pending,180,center-80,24);text(catsCopy.pendingDetail,180,center-34,14);return;
  }
  const result=screen==='recruitment-result'&&drawReply?.request?.phase==='granted'?drawReply.request:undefined;
  const id=result?.catId??exchangeCat!;
  text(screen==='exchange-confirm'?catsCopy.exchangeConfirm:screen==='exchange-result'?catsCopy.exchangeDone:result?.reward==='new-cat'?catsCopy.newCat:catsCopy.duplicate,180,center-190,24);
  catPortrait(id,{x:125,y:center-166,w:110,h:118});text(catRules.cats.find(cat=>cat.id===id)!.name,180,center-20,24);
  text(screen==='exchange-confirm'?catsCopy.exchangeQuestion(catRules.cats.find(cat=>cat.id===id)!.name,catRules.exchangeCost):result?.reward==='duplicate-mark'?catsCopy.duplicateReward(catRules.marksPerDuplicate):catsCopy.owned,180,center+20,16);
  text(collectionNotice||(screen==='recruitment-result'?catsCopy.localRandom:catsCopy.exchangeKept),180,center+51,13,'#74543b');
 }
 function drawDaily(){
  const v=dailyView()!,y=layout.header.y;
  ctx.fillStyle='#fff0d6';ctx.fillRect(0,0,360,layout.height);
  heading(screen==='featured'?dailyWords.featured:dailyWords.ticket);
  if(screen==='featured'){
   text(dailyWords.questionDate(v.question.questionDate),180,y+96,22);
   text(v.completed?dailyWords.completed:dailyWords.notCompleted,180,y+137,18);
   text(dailyWords.placeholder,180,y+189,16);text(dailyWords.notLibrary,180,y+215,14,'#74543b');
   text(dailyWords.onePerDay,180,y+260,15);text(dailyWords.noExtra,180,y+288,14,'#74543b');
   text(dailyWords.confirmFirst,180,y+329,16);text(v.question.listVersion,180,y+351,11,'#74543b');
  }else{
   text(dailyWords.ticketDay(v.day),180,y+96,20);
   text(!v.unlocked?dailyWords.locked:v.claimed?dailyWords.claimed:dailyWords.count(v.count),180,y+146,24);
   text(!v.unlocked?dailyWords.unlock:v.claimed?dailyWords.count(v.count):dailyWords.twoDistinct,180,y+183,15);
   text(dailyWords.pending(v.pending),180,y+235,20);text(dailyWords.confirmFirst,180,y+265,16);
   text(v.duplicate?dailyWords.duplicate:dailyWords.sameContent,180,y+305,15,'#74543b');
   if(v.waitingForDraw)text(dailyWords.waitingForDraw,180,y+335,14);
   if(v.lastQuestionDate){text(dailyWords.questionDate(v.lastQuestionDate),180,y+366,15);text(dailyWords.acceptedDay(v.lastCompletionDay!),180,y+393,15);}
  }
  text(dailyWords.local,180,layout.height-layout.bottom-24,12,'#74543b');
 }
 function draw(now:number){
  const elapsed=Math.max(0,now-lastFrame);lastFrame=now;if(screen==='playing'||screen==='stage-transition')gameTime+=elapsed;
  if(screen==='stage-transition'&&gameTime>=transitionAt&&game.advanceStage()){wholeRun!.advance();gestures.cancelAll();screen='playing';transitionAt=Infinity;persist();}
  ctx.clearRect(0,0,width,height);ctx.save();ctx.scale(layout.unit,layout.unit);
  const bg=host.art.images.background;
  if(bg){const ratio=Math.max(360/bg.width,layout.height/bg.height),dw=bg.width*ratio,dh=bg.height*ratio;ctx.drawImage(bg,(360-dw)/2,(layout.height-dh)/2,dw,dh);}
  else{ctx.fillStyle='#c59b76';ctx.fillRect(0,0,360,layout.height);}
  const activeScene=mainMode?(sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1):undefined;
  if(activeScene)sceneBackdrop(activeScene,{x:0,y:0,w:360,h:layout.height});
  const center=(layout.top+layout.height-layout.bottom)/2;
  if(['playing','pause','failure','rule','stage-transition'].includes(screen)){
   const b=layout.board;ctx.fillStyle='#fff0d6';ctx.fillRect(0,0,360,b.y-5);ctx.fillRect(0,b.y+b.h+4,360,layout.height-b.y-b.h-4);mat(b);
   ctx.save();round(b);ctx.clip();ctx.translate(b.x,b.y);game.draw(gameTime);ctx.restore();
   const s=gameView();
   text(levelLabel(),20,layout.header.y+31,20,'#53301d','left');
   if(s.mistakes.limit!==null)text(diff.remaining(s.mistakes.remaining!),170,layout.header.y+30,14,'#59351f');
   stat(copy.scoreLabel,String(s.score),67,layout.hud.y+10);stat(copy.comboLabel,`×${s.combo}`,180,layout.hud.y+10);stat(copy.totalLabel,String(s.total),293,layout.hud.y+10);
   const d=layout.decoration;
   const age=s.effects.label?gameTime-s.effects.label.time:Infinity,pulse=age>=0&&age<360?Math.sin(age/360*Math.PI)*4:0;
   if(!s.won)catPortrait(companionCat,{x:12,y:d.y+4-pulse,w:50,h:40});
   if(activeScene){
    text(sceneWords.placeholder,314,d.y+12,10,'#74543b');
    const slots=DECORATIONS.filter(slot=>slot.chapterId===activeScene);
    slots.forEach((slot,i)=>{const x=281+i*17;ctx.fillStyle=sceneDisplay.enabledDecorIds.includes(slot.id)?'#c89560':'#ebddc8';ctx.fillRect(x,d.y+20,14,19);text(String(slot.slotIndex),x+7,d.y+34,10);});
   }
   if(tutorial)text(mode?.definition.rulesPolicy==='tutorial-protected'?sampleCopy.tutorial:words.tutorial,180,b.y+32,14,'#59351f');
   const feedback=s.effects.label;
   if(s.feedback.blocked&&gameTime-s.feedback.blocked.time<850)text(blockedCopy[s.feedback.blocked.reason],180,d.y+29,14,'#8d351e');
   else if(!tutorial&&feedback&&gameTime-feedback.time<850)text(`${copy.combo(feedback.combo)}   ${copy.float(feedback.combo*100)}`,180,d.y+29,16,'#8d351e');
   else if(!tutorial)text(words.remaining(s.removed.length,s.ribbons.length),180,d.y+29,16,'#59351f');
   if(screen==='playing'&&s.won)screen='win';
  }
  if(screen==='home'){
   mat(layout.homePanel);const homeCenter=layout.homeCenter-(mainMode?40.5:0);
   plaque(ctx,host.art,'title',42,homeCenter-281,276,126);text(copy.title,180,homeCenter-202,34);
   ownedPortraits({x:35,y:homeCenter-138,w:290,h:206});
   text(wholeRun?(sampleMode?mode!.definition.name:wholeCopy.fixture(wholeRun.state().stageCount)):copy.total(totalScore(progress.bests)),180,homeCenter+88,18);
   if(mainMode){const v=dailyView()!;text(dailyWords.homeStatus(v.question.questionDate,v.completed),180,homeCenter+312,12);}
  }
  if(screen==='levels'){
   mat({x:8,y:layout.top+60,w:344,h:layout.height-layout.top-layout.bottom-76});heading(copy.choose);
   for(const c of controls().filter(c=>c.id.startsWith('level-'))){
    const n=Number(c.id.slice(6)),best=progress.bests[n];
    ctx.save();ctx.globalAlpha=c.disabled?.53:1;plaque(ctx,host.art,'score',c.x,c.y,c.w,c.h);
    text(copy.level(n),c.x+c.w/2,c.y+31,levels.length>10?16:20,c.disabled?'#997e66':'#683d26');
    text(c.disabled?words.locked:best!==undefined?(levels.length>10?copy.points(best):words.best(best)):words.start,c.x+c.w/2,c.y+58,12,'#8a6041', 'center',false);
    if(best!==undefined){ctx.strokeStyle='#9a653e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(c.x+c.w-26,c.y+15);ctx.lineTo(c.x+c.w-22,c.y+19);ctx.lineTo(c.x+c.w-15,c.y+10);ctx.stroke();}
    ctx.restore();
   }
  }
  if(screen==='win'||screen==='end'){
   mat({x:12,y:layout.top+16,w:336,h:layout.height-layout.top-layout.bottom-32});
   const ending=screen==='end',s=gameView();
   plaque(ctx,host.art,'banner',30,center-292,300,104);text(ending?copy.allClear:copy.clear,180,center-222,38);
   ownedPortraits({x:26,y:center-184,w:308,h:218});
   if(ending){text(words.end(levels.length),180,center+78,24);text(words.thanks,180,center+110,14,'#8a6041','center',false);text(copy.total(totalScore(progress.bests)),180,center+141,20);}
   else{
    const record=activeFeatured?dailyWords.questionDate(activeFeatured.questionDate):s.newRecord?`${copy.newRecordLabel} ${copy.float(s.delta)}`:mode?(sampleMode?mode.definition.name:wholeCopy.fixture(mode.definition.stages.length)):copy.level(s.level);
    text(diff.stars(s.mistakes.stars!),180,center+42,16);
    text(record,180,center+70,16,s.newRecord?'#ad4a2d':'#8a6041');
    stat(copy.scoreLabel,String(s.score),78,center+106);stat(copy.bestComboLabel,`×${s.maxCombo}`,180,center+106);stat(copy.totalLabel,String(s.total),282,center+106);
    if(activeFeatured)text(dailyWords.confirmFirst,180,center+158,13);
   }
  }
  if(screen==='stage-transition'){ctx.save();round(layout.board);ctx.clip();ctx.fillStyle='#fff0d6c9';ctx.fillRect(layout.board.x,layout.board.y,layout.board.w,layout.board.h);ctx.restore();text(wholeCopy.nextStage(game.state().level+1,wholeRun!.state().stageCount),180,center,24);}
  if(screen==='failure'||screen==='rule'){
   ctx.fillStyle='#422d207d';ctx.fillRect(0,0,360,layout.height);
   mat({x:28,y:center-170,w:304,h:screen==='failure'?396:302});
   const failure=screen==='failure';
   sprite(ctx,host.art,'orange',142,center-151,76,72);
   text(failure?diff.failed:diff.ruleTitle,180,center-49,24);
   text(failure?diff.failedDetail:diff.rule,180,center-15,14);
   const pending=failure?liveSnapshot(ledger.state().data)?.pendingReward:null;
   if(failure&&(continueOffer()||pending))text(!saved?diff.continueSaveFailed:pending?(pending.phase==='requested'?words.pendingContinue:diff.recoverDetail):continueOffer()==='emergency'?diff.emergencyDetail:diff.freeDetail,180,center+7,14);
   if(screen==='rule')text(diff.ruleDetail,180,center+12,13);
  }
  if(screen==='pause'||screen==='settings'){
   ctx.fillStyle='#422d2066';ctx.fillRect(0,0,360,layout.height);
   mat({x:40,y:center-181,w:280,h:screen==='pause'?364:262});
   text(screen==='pause'?words.pause:words.settings,180,center-128,26);
  }
  if(screen==='save-error'||screen==='storage-notice'){
   ctx.fillStyle='#422d207d';ctx.fillRect(0,0,360,layout.height);mat({x:28,y:center-150,w:304,h:330});
   text(screen==='save-error'?words.saveFailed:words.storageUnsupported,180,center-84,24);
   text(screen==='save-error'?words.saveRetryDetail:words.storagePreserved,180,center-40,14);
  }
  if(['cats','recruitment','recruitment-result','recruitment-pending','exchange','exchange-confirm','exchange-result'].includes(screen))drawCollection();
  if(screen==='featured'||screen==='daily-ticket')drawDaily();
  if(screen==='memorial')drawMemorial();
  for(const c of controls()){
   if(c.id.startsWith('level-'))continue;
   ctx.save();if(c.disabled)ctx.globalAlpha=.5;
   plaque(ctx,host.art,c.primary?'button':'pill',c.x,c.y,c.w,c.h);
   text(c.label,c.x+c.w/2,c.y+c.h/2+(c.primary?8:6),c.fontSize??(c.primary?24:16));ctx.restore();
  }
  ctx.restore();
 }
 function gameView(){const s=game.state(),w=!activeFeatured?wholeRun?.state():undefined;return {...s,...(w?{total:w.total,delta:w.delta,newRecord:w.delta>0}:{})};}
 function levelLabel(){if(activeFeatured)return dailyWords.inGame(activeFeatured.questionDate);if(mode?.definition.rulesPolicy==='tutorial-protected')return sampleCopy.label(mode.definition.id);const n=game.state().level+(wholeRun?.state().phase==='transition'?1:0);return wholeRun?(sampleMode?sampleCopy.stage(mode!.definition.id,n,wholeRun.state().stageCount):wholeCopy.stage(n,wholeRun.state().stageCount)):copy.level(n);}
 function state(){const s=gameView(),b=layout.board,data=ledger.state().data,{recruitmentData,companionCat:storedCompanion,dailyData:storedDaily,permanentData:storedPermanent,sceneDisplayData:storedScene,legacyUnmappedFields,...publicProgress}=progress;return {...s,whole:!activeFeatured?wholeRun?.state():undefined,recruitment:recruitment?.state(),permanent:permanent?JSON.parse(JSON.stringify({firstClears:permanent.firstClears,grants:permanent.grants})):undefined,collection:collectionView(),companionCat,daily:dailyView(),sceneDisplay:sceneView(),
  displayedCats:['playing','pause','failure','rule','stage-transition'].includes(screen)?[companionCat]:['home','win','end'].includes(screen)?ownedCats():[],
  recruitmentResult:drawReply?{...drawReply,...(drawReply.request?{request:{...drawReply.request}}:{})}:undefined,levelLabel:levelLabel(),challengeId,snapshot:liveSnapshot(data),snapshotDiagnostic:{issue:snapshotIssue,writeBlocked,restored},gestures:gestures.state(),screen,tutorial,failure:{reason:failureReason,freeContinueAvailable:continueOffer()==='tutorial',continueSource:continueOffer(),resolution:challengeId?data.failures[challengeId]:undefined},progress:{...publicProgress,continueData:data,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}},storageSaved:saved&&(wholeRun?.state().saved??true),soundEnabled:progress.soundEnabled,viewport:{width,canvasHeight:height,...layout},layout:{boardX:(b.x+s.layout.boardX)*layout.unit,boardY:(b.y+s.layout.boardY)*layout.unit,boardScale:s.layout.boardScale*layout.unit},controls:controls()};}
 function useHint(){if(screen!=='playing'||!game.useHint())return false;persist();return true;}
 function resumePending(requestId:string){const s=store.pending[ledger.state().data.requests[requestId]?.challengeId];if(!s||s.pendingReward?.requestId!==requestId||writeBlocked)return false;if(activeFeatured){if(!persist())return false;leaveFeatured();}if(!restore(s))return false;persist();return saved;}
 resize(width,height);syncDaily();return {state,resize,pointerDown:gestures.down,pointerMove:gestures.move,pointerUp:gestures.up,pointerCancel:gestures.cancel,cancelGestures:gestures.cancelAll,activate,draw,pause,requestContinue,resolveContinue,useHint,resumePending,recruitment,selectCompanion,syncDaily};
}
