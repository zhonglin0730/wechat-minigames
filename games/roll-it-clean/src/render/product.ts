import { levels as defaultLevels } from '../core/levels';
import {paperMainLevels} from '../content/paper-main';
import {trayMainLevels} from '../content/tray-main';
import {parseMainTray,formatRunTime,mainTimeLimitMs,formatCountdown,type MainTrayData} from '../core/main-tray';
import {emptyStorageBoard,replayStorage,storageStep,storageFull,storageClear,createStorageSolver,type StorageEvent} from '../core/storage-game';
import {createTrayMotion} from './tray-motion';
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
import {drawOrangeMotion} from './orange-motion';
import {refreshCopy as fresh,mainPlayCopy as playWords,pageCopy as pages,clearCopy} from '../copy';
import { paperPalette,paperRoom,paperPanel,paperButton,paperCat } from './paper';
import { createCatPerformance } from './cat-personality';
import {paperFont} from './typography';
import { catPersonalityCopy,paperCopy } from '../copy';
import { productLayout,trayPlayLayout,resultLayout,clearLayout,pauseLayout,bookLayout,recruitmentLayout,noticeLayout, type Rect } from './layout';
import type { ArtAssets, CanvasContext, GameAudio } from './types';
import {paperMount,paperPaw,paperTicket,paperInvitation,paperHourglass,paperSprig,paperSpeech} from './paper-ui';
import {paperBundle} from './storage-art';
import {paperKeepsake,createRoomLight} from './room-life';
export type Screen='timeout'|'recruitment-probability'|'home'|'levels'|'playing'|'pause'|'settings'|'win'|'end'|'failure'|'rule'|'save-error'|'storage-notice'|'stage-transition'|'cats'|'recruitment'|'recruitment-result'|'recruitment-pending'|'exchange'|'exchange-confirm'|'exchange-result'|'featured'|'daily-ticket'|'memorial';
export interface Control extends Rect {id:string;label:string;disabled?:boolean;primary?:boolean;fontSize?:number;}
export interface ProductHost {art:ArtAssets;progress:Progress;save(progress:Progress):boolean;now():number;serverDay():string;serverAccept?:ServerAccept;random?():number;sound:GameAudio;reducedMotion?:boolean;createSurface?(width:number,height:number):{image:unknown;ctx:CanvasContext};}
export interface WholeMode {definition:WholeLevel;index:number;count:number;progress:WholeProgress;definitions?:WholeLevel[];}
export function createProduct(ctx:CanvasContext,host:ProductHost,levels:Level[]=defaultLevels,mode?:WholeMode){
 const sampleMode=mode?.definition.progressSlot===sampleIdentity.progressSlot;
 const mainMode=mode?mode.definition.progressSlot===mainIdentity.progressSlot:levels===defaultLevels||levels===paperMainLevels||levels===trayMainLevels;
 const trayMode=levels===trayMainLevels&&!mode;
 const trayActive=()=>trayMode&&!activeFeatured;
 let trayData:MainTrayData=parseMainTray(undefined,levels),trayIssue:SnapshotIssue|undefined;
 if(trayMode)try{trayData=parseMainTray(host.progress.mainTray,levels);if(trayData.current&&Number(trayData.current.challengeId.slice(10))>host.progress.continueData.challengeSequence)throw Error('future-challenge');}catch{trayIssue='unsupported-save';}
 let trayBoard=emptyStorageBoard(),runElapsed=0,assist:{kind:'undo'|'expand';challengeId:string;events:number}|undefined,trayNotice='';
 const trayMotion=createTrayMotion(),traySolvers=new Map<number,ReturnType<typeof createStorageSolver>>();
 let runRewardsBefore:{cats:CatId[];tickets:number;decor:string[]}|undefined,lastBundleColor:number|undefined,bundleAt=-Infinity,clearedAt=0,brokenComboAt=-Infinity;
 let lastObstruction:{reason:keyof typeof blockedCopy;time:number}|undefined;
 let catPage=0;
 let progress=host.progress,screen:Screen='home',settingsReturn:Screen='home',levelReturn:Screen='home';
 let width=390,height=844,layout=productLayout(width,height),tutorial=false,saved=true;
 let matSurface:ReturnType<NonNullable<ProductHost['createSurface']>>|undefined,matMaterial=host.art.images.materials,roomImage=host.art.images.environments,roomDetails=host.art.images.roomDetails,roomScene=1;
 let packedSurface:ReturnType<NonNullable<ProductHost['createSurface']>>|undefined,packedImage=host.art.images.packedPaper;
 const companionPerformance=createCatPerformance();let performanceSession='',catTime=0,runHadCalico=true;
 const roomLight=createRoomLight(host.createSurface);let ambientTime=0;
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
 const loaded=inspectChallengeStore(progress.challengeState,levels,progress.continueData,definitions,wholeProgress),writeBlocked=!!(progress.loadIssue||trayIssue||wholeIssue||recruitmentIssue||dailyIssue||sceneIssue||loaded.issue);
 let store=loaded.store,snapshotIssue:SnapshotIssue|undefined=progress.loadIssue??trayIssue??wholeIssue??recruitmentIssue??dailyIssue??sceneIssue??loaded.issue,restored=false,exitTo:'home'|'levels'='home',exitReturn:Screen='pause';
 const versions=new Map(levels.map(l=>[l.id,contentVersion(l)]));
 const dailyIdentities=levels.map(level=>canonicalContentIdentity([{stageId:'stage-1',level}]));
 const previews=new Map<Level,ReturnType<typeof createGame>>();
 saved=!writeBlocked;
 const failureReason='soft-failure' as const;
 host.sound.enabled=progress.soundEnabled;
 function persist(){if(trayActive()&&trayData.current)trayData={...trayData,current:{...trayData.current,elapsedMs:runElapsed}};return !activeFeatured&&wholeRun?.state().dirty?wholeRun.flush():ledger.flush();}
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
 function finishMain(bests:Progress['bests']){
  const level=game.state().level,firstComplete=progress.bests[level]===undefined;
  if(trayActive())trayData={...trayData,current:null,expandedLevels:trayData.expandedLevels.filter(n=>n!==level),bestTimes:{...trayData.bestTimes,[level]:Math.min(trayData.bestTimes[level]??Infinity,runElapsed)}};
  progress={...progress,bests,currentLevel:Math.min(level+1,levels.length),unlockedLevel:Math.max(progress.unlockedLevel,Math.min(level+1,levels.length))};
  if(tutorial){tutorial=false;game.setTutorial(false);}
  return saveCompletion({type:'level_completed',firstComplete},level);
 }
 function trayRoute(capacity=trayBoard.capacity):string[]|null{const level=game.state().level;if(!traySolvers.has(level))traySolvers.set(level,createStorageSolver(levels[level-1]));return traySolvers.get(level)!.solve(trayBoard.removed,capacity);}
 function trayEvent(event:StorageEvent){
  const run=trayData.current;if(!run)return false;
  let next;try{next=storageStep(levels[run.level-1],trayBoard,event);}catch{return false;}
  const before=trayData,board=trayBoard;
  trayData={...trayData,current:{...run,events:[...run.events,event],elapsedMs:runElapsed},expandedLevels:event.kind==='expand'?[...trayData.expandedLevels,run.level]:trayData.expandedLevels};trayBoard=next;
  if(!persist()){trayData=before;trayBoard=board;trayNotice=playWords.saveError;return false;}
  trayNotice='';return true;
 }
 function restoreTrayBoard(){const r=trayData.current!;const b=trayBoard;game.start(r.level-1,{remaining:levels[r.level-1].ribbons.filter(p=>!b.removed.includes(p.id)).map(p=>p.id),opportunities:null,totalErrors:b.errors,continue:{used:false},hint:{used:!!r.hint,target:r.hint},score:b.score,combo:b.combo,maxCombo:b.maxCombo});game.setTutorial(false);trayMotion.clear();lastObstruction=undefined;}
 function restoreTray(){const r=trayData.current!;runRewardsBefore=rewardFacts();lastBundleColor=undefined;bundleAt=-Infinity;brokenComboAt=-Infinity;lastObstruction=undefined;challengeId=r.challengeId;runElapsed=r.elapsedMs;gameTime=0;trayBoard=replayStorage(levels[r.level-1],r.events,r.initialCapacity);restoreTrayBoard();screen='playing';lastFrame=host.now();restored=true;runHadCalico=ownedCats().includes('calico');performanceSession='';
  if(storageClear(levels[r.level-1],trayBoard)){finishMain({...progress.bests,[r.level]:Math.max(progress.bests[r.level]??0,trayBoard.score)});screen='win';}else if(runElapsed>=mainTimeLimitMs(r.level)){runElapsed=mainTimeLimitMs(r.level);screen='timeout';}
 }
 function createActiveGame():ReturnType<typeof createGame>{return createGame(ctx,{paperTap:trayActive(),boardPadding:trayActive()?10:undefined,ruleLevel:trayActive()?1:undefined,canInput:()=>!trayActive()||!assist&&!storageFull(trayBoard),chooseHint:trayActive()?()=>trayRoute()?.[0]:undefined,
 onMove:trayActive()?(id,legal,reason)=>{const before=trayBoard;if(!trayEvent({kind:legal?'take':'blocked',id}))return false;if(legal){tutorial=false;game.setTutorial(false);if(!host.reducedMotion)trayMotion.take(levels[game.state().level-1],id,before,trayBoard,layout.board,game.state().layout,gameTime);else if(trayBoard.packed>before.packed){lastBundleColor=levels[game.state().level-1].ribbons.find(r=>r.id===id)!.color;bundleAt=catTime;companionPerformance.react(companionCat,'catch',catTime);}}else{if(reason)lastObstruction={reason,time:gameTime};if(before.combo)brokenComboAt=gameTime;}return true;}:undefined,art:host.art,records:activeFeatured?{1:daily.featuredRecords[featuredRecordKey(activeFeatured)]??0}:progress.bests,now:()=>gameTime,sound:host.sound,reducedMotion:host.reducedMotion,update(){},staged:!activeFeatured&&wholeRun?{ruleLevel:wholeRuleLevel(mode!.definition),onStageComplete(index){
  const s=game.state(),m=s.mistakes;
  if(wholeRun.completeStage(challengeId!,index,{score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:m.errors,opportunities:m.remaining,continueUsed:m.continueUsed})&&wholeRun.state().phase==='transition'){gestures.cancelAll();screen='stage-transition';transitionAt=gameTime+STAGE_TRANSITION_MS;}
 } }:undefined,onComplete:bests=>{
  if(activeFeatured){const key=featuredRecordKey(activeFeatured);daily={...daily,featuredRecords:{...daily.featuredRecords,[key]:bests[1]},active:daily.active?{...daily.active,snapshot:null}:null};enqueueCompletion();const result=persist();if(result)syncDaily();return result;}
  return finishMain(bests);
 }},activeFeatured?featuredPlaceholder.stages.map(s=>s.level):levels);}
 let game=createActiveGame();
 function liveSnapshot(data:ContinueData):ChallengeSnapshot|null {
  if(trayActive())return null;
  if(!challengeId)return store.current?withResolution(store.current,data):null;
  const s=game.state();if(s.mistakes.completed&&(activeFeatured||!wholeRun))return null;
  const snapshot:ChallengeSnapshot={version:1,challengeId,levelId:levels[s.level-1].id,contentVersion:versions.get(levels[s.level-1].id)!,rulesVersion:1,stageIndex:0,status:'playing',remaining:s.ribbons.filter(r=>!s.removed.includes(r.id)).map(r=>r.id),opportunities:s.mistakes.remaining,totalErrors:s.mistakes.errors,score:s.score,combo:s.combo,maxCombo:s.maxCombo,hint:s.hint,continue:{used:s.mistakes.continueUsed,target:s.continueHint},failureResolution:null,pendingReward:null};
  if(activeFeatured){snapshot.levelId=featuredPlaceholder.stages[0].level.id;snapshot.contentVersion=contentVersion(featuredPlaceholder.stages[0].level);}
  else if(wholeRun){const w=wholeRun.state();Object.assign(snapshot,{version:2,levelId:mode!.index+1,contentVersion:mode!.definition.contentVersion,rulesVersion:mode!.definition.rulesVersion,stageIndex:w.stageIndex,whole:{recordKey:w.address.key,stageId:mode!.definition.stages[w.stageIndex].stageId,phase:w.phase,events:w.events,delta:w.delta,firstComplete:w.firstComplete}});}
  return withResolution(snapshot,data);
 }
 function projectStore(data:ContinueData):ChallengeStore {
  const current=trayActive()?null:activeFeatured?(store.current?withResolution(store.current,data):null):liveSnapshot(data),pending:ChallengeStore['pending']={};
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
  const challengeState=projectStore(continueData),next={...progress,challengeState,continueData,...(trayMode?{mainTray:trayData}:{}),...(wholeRun?{wholeProgress:wholeRun.state().progress}:{}),...(recruitmentData?{recruitmentData,companionCat:selected,dailyData:nextDaily,permanentData:permanentForSave,sceneDisplayData:nextScene}:{}),freeContinueUsed:progress.freeContinueUsed||continueData.tutorial.claimed,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}};
  try{saved=host.save(next);}catch{saved=false;}snapshotIssue=saved?undefined:'write-failed';if(saved){progress=next;store=challengeState;companionCat=selected;daily=nextDaily;sceneDisplay=nextScene;if(permanentForSave)permanent=permanentForSave;}return saved;
 }
 const ledger=createContinueLedger(progress.continueData,{serverDay:host.serverDay,
  save(continueData){if(!recruitment)return commitProgress(continueData);continueForSave=continueData;try{return recruitment.flush();}finally{continueForSave=undefined;}},
  canApply:id=>id===challengeId&&screen==='failure'&&game.state().mistakes.canContinue&&originalStage(id),
  apply(id){if(id!==challengeId||screen!=='failure'||!game.continueRun())return false;screen='playing';lastFrame=host.now();return true;},
 });
 function originalStage(id:string){const original=store.pending[id]??(store.current?.challengeId===id?store.current:undefined);return !wholeRun||!!original&&original.stageIndex===game.state().stageIndex&&original.whole?.recordKey===wholeRun.state().address.key;}
 const gestures=createGestures(targetAt,({x,y})=>input(x,y));
 function resize(w:number,h:number,top=0,bottom=0){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return false;
  gestures.cancelAll();width=w;height=h;layout=productLayout(w,h,top,bottom);if(trayActive())layout.board=trayPlayLayout(layout.height,layout.top,layout.bottom).board;matSurface=undefined;game.resize(layout.board.w,layout.board.h,layout.unit);return true;
 }
 function openFeatured(){if(writeBlocked){screen='storage-notice';return;}featuredPreview=daily.active?.snapshot?daily.active.question:featuredQuestion(host.serverDay());screen='featured';}
 function startFeatured(retry=false){
  if(writeBlocked)return;
  const resume=!retry&&daily.active?.snapshot,id=resume?daily.active!.challengeId:ledger.newChallenge();
  activeFeatured=resume?daily.active!.question:featuredQuestion(host.serverDay());featuredPreview=activeFeatured;
  game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);tutorial=false;gameTime=0;transitionAt=Infinity;
  if(resume){restore(resume);return;}
  challengeId=id;daily={...daily,active:{question:activeFeatured,challengeId,snapshot:null}};
  game.start(0);screen='playing';restored=false;lastFrame=host.now();persist();
 }
 function leaveFeatured(){activeFeatured=undefined;featuredPreview=undefined;challengeId=undefined;game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);screen='home';}
 function start(n:number){runHadCalico=ownedCats().includes('calico');runRewardsBefore=rewardFacts();lastBundleColor=undefined;bundleAt=-Infinity;brokenComboAt=-Infinity;lastObstruction=undefined;if(activeFeatured){startFeatured(true);return;}if(wholeRun){if(writeBlocked){screen='storage-notice';return;}challengeId=ledger.newChallenge();wholeRun.start(challengeId);game.start(0);tutorial=mode!.definition.rulesPolicy==='tutorial-protected'&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};game.setTutorial(tutorial);screen='playing';restored=false;gameTime=0;transitionAt=Infinity;lastFrame=host.now();persist();return;}if(n<1||n>progress.unlockedLevel||n>levels.length)return;progress={...progress,currentLevel:n};tutorial=n===1&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};const rule=!trayActive()&&n>=4&&!progress.mistakeRuleSeen;
  if(trayActive()){if(writeBlocked){screen='storage-notice';return;}challengeId=ledger.newChallenge();runElapsed=0;gameTime=0;trayBoard=emptyStorageBoard(trayData.expandedLevels.includes(n)?8:7);trayData={...trayData,current:{level:n,challengeId,initialCapacity:trayBoard.capacity,events:[],elapsedMs:0}};assist=undefined;trayMotion.clear();trayNotice='';game.start(n-1);game.setTutorial(tutorial);screen='playing';restored=false;lastFrame=host.now();persist();return;}
  if(writeBlocked){screen='storage-notice';return;}
  if(rule)progress={...progress,mistakeRuleSeen:true};
  challengeId=ledger.newChallenge();game.start(n-1);game.setTutorial(tutorial);screen=rule?'rule':'playing';restored=false;lastFrame=host.now();persist();}
 function restore(s:ChallengeSnapshot){
  if(writeBlocked){screen='storage-notice';return false;}
  if(s.whole&&s.whole.recordKey!==wholeRun?.state().address.key)return false;
  challengeId=s.challengeId;gameTime=0;tutorial=false;runHadCalico=ownedCats().includes('calico');
  // 继续原挑战也会重置游戏时钟；陪伴招呼不能沿用换猫前的时间戳。
  performanceSession='';
  if(s.whole){wholeRun!.restore(s.challengeId,s.stageIndex,s.whole);game.start(s.stageIndex,s);}else game.start(activeFeatured?0:levels.findIndex(l=>l.id===s.levelId),s);
  game.setTutorial(false);screen=s.status==='transition'?'stage-transition':s.status==='completed'?'win':s.status==='playing'?'playing':'failure';transitionAt=screen==='stage-transition'?STAGE_TRANSITION_MS:Infinity;restored=true;lastFrame=host.now();return true;
 }
 function openLevel(n:number){if(trayActive()){if(writeBlocked){screen='storage-notice';return;}if(trayData.current?.level===n)restoreTray();else start(n);return;}if(wholeRun){if(store.current?.whole?.recordKey===wholeRun.state().address.key)restore(store.current);else start(1);return;}if(writeBlocked){screen='storage-notice';return;}if(store.current?.levelId===levels[n-1]?.id)restore(store.current);else start(n);}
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

 function pause(){advanceClock(host.now());gestures.cancelAll();assist=undefined;if(screen==='playing'||screen==='stage-transition'){pauseReturn=screen;screen='pause';lastFrame=host.now();}if(challengeId)persist();}
 function ownedCats(){return recruitment?.state().data.collection.ownedCats??['orange'] as CatId[];}
 function rewardFacts(){return {cats:[...ownedCats()],tickets:recruitment?.state().data.collection.freeTickets??0,decor:permanent?ownedDecorIds(permanent):[]};}
 function clearRewards(){
  const current=rewardFacts(),before=runRewardsBefore??current,highest=highestMainLevel();
  const cat=current.cats.find(id=>!before.cats.includes(id)),decor=DECORATIONS.find(d=>current.decor.includes(d.id)&&!before.decor.includes(d.id)),tickets=Math.max(0,current.tickets-before.tickets);
  const goals=[{level:3,name:clearCopy.ticketGoal,kind:'ticket' as const,index:0},...DECORATIONS.filter(d=>d.mainLevel<=levels.length).map(d=>({level:d.mainLevel,name:d.name,kind:'decor' as const,index:d.slotIndex-1}))];
  const goal=goals.find(g=>g.level>highest);
  return {cat,decor,tickets,goal,remaining:goal?goal.level-highest:0,placed:!!decor&&sceneDisplay.enabledDecorIds.includes(decor.id)};
 }
 function rewardRects(card:Rect,split:boolean){
  if(!split)return {decor:card,ticket:card};
  const w=(card.w-8)/2;
  return {decor:{...card,w},ticket:{...card,x:card.x+w+8,w}};
 }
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
 let recruitmentFromClear=false;
 function fromFinalClear(){return recruitmentFromClear&&game.state().level===levels.length;}
 function openRecruitment(fromClear=false){
  if(!screen.startsWith('recruitment')&&!screen.startsWith('exchange'))recruitmentFromClear=fromClear;
  probabilityMode=recruitment!.pool().pity?'pity':'normal';collectionNotice='';screen='recruitment';}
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
     enabled:sceneDisplay.enabledDecorIds.includes(d.id),placeholder:!host.art.images.keepsakes||d.chapterId!==1}))}))};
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
  const completed=new Set(daily.accepted.filter(row=>row.completionDay===day).map(row=>row.event.canonicalIdentity));
  const doneLevels=levels.flatMap((_,i)=>completed.has(dailyIdentities[i])?[i+1]:[]);
  const candidates=[progress.currentLevel,...levels.map((_,i)=>i+1).reverse()].filter((n,i,a)=>n<=progress.unlockedLevel&&!doneLevels.includes(n)&&a.indexOf(n)===i);
  const taskLevels=[...doneLevels.slice(-2),...candidates].slice(0,2),nextMainLevel=candidates[0]??progress.currentLevel;
  return {day,unlocked,count:Math.min(2,count),claimed,taskLevels,doneLevels,nextMainLevel,pending:daily.pending.length,waitingForDraw:unlocked&&count>=2&&!claimed,
   duplicate:!!last&&daily.accepted.slice(0,-1).some(row=>row.completionDay===last.completionDay&&row.event.canonicalIdentity===last.event.canonicalIdentity),
   lastCompletionDay:last?.completionDay,lastQuestionDate:last?.event.questionDate,question,completed:daily.featuredRecords[featuredRecordKey(question)]!==undefined,
   canResume:!!daily.active?.snapshot,localSimulation:true};
 }
 function book(){return bookLayout(layout.height,layout.top,layout.bottom);}
 function recruitLayout(){return recruitmentLayout(layout.height,layout.top,layout.bottom);}
 function notice(){return noticeLayout(layout.height,layout.top,layout.bottom);}
 function catCard(i:number){const b=book(),top=b.y+25,row=(b.end-top-118)/2;return {x:18+i%2*166,y:top+Math.floor((i%4)/2)*row,w:158,h:row-10};}
 function exchangeCard(i:number){const b=book(),rows=Math.max(1,Math.ceil(collectionView()!.exchangeCandidates.length/2)),h=Math.min(230,(b.h-72)/rows),offset=Math.max(0,(b.h-72-rows*h)/2);return {x:18+i%2*166,y:b.y+44+offset+Math.floor(i/2)*h,w:158,h:h-10};}
 function memorialLayout(){const b=book(),hero={x:28,y:b.y+46,w:304,h:Math.max(128,b.h-349)};return {hero,sceneY:hero.y+hero.h+10,itemY:hero.y+hero.h+118};}
 function dailyLayout(){const b=book(),actionY=b.end-128;return {compact:b.compact,heroY:b.y+45,heroH:Math.max(105,Math.min(180,b.h-408)),actionY,taskY:actionY-(b.compact?116:152),taskH:b.compact?80:110};}
 function controls():Control[]{
  const y=layout.header.y;
  const button=(id:string,label:string,x:number,y:number,w:number,h=48,primary=false):Control=>({id,label,x,y,w,h,primary});
  const result=(screen==='win'&&trayActive()?clearLayout:resultLayout)(layout.height,layout.top,layout.bottom),paused=pauseLayout(layout.height,layout.top,layout.bottom),n=notice(),b=book(),r=recruitLayout();
  if(assist)return [button('assist-confirm',assist.kind==='undo'?playWords.confirmUndo:playWords.confirmExpand,66,paused.resumeY,228,50,true),button('assist-cancel',playWords.cancel,66,paused.optionsY,228,44)];
  const collectionEntries=mainMode?[button('cats',catsCopy.atlas,12,y,112),button('recruitment',catsCopy.recruitment,134,y,100)]:[];
  const dailyEntries=mainMode?[button('featured',dailyWords.featured,18,layout.home.dailyY,158,44),button('daily-ticket',dailyWords.ticket,184,layout.home.dailyY,158,44)]:[];
  if(screen==='featured')return [button('daily-home',words.back,12,y,68),button('featured-start',dailyView()!.canResume?words.continue:dailyView()!.completed?copy.replay:words.start,64,b.end-126,232,52,true),...(dailyView()!.canResume?[button('featured-retry',diff.restart,64,b.end-64,232,44)]:[])];
  if(screen==='daily-ticket')return [button('daily-home',words.back,12,y,68),button('daily-action',dailyView()!.claimed||dailyView()!.waitingForDraw?fresh.goRecruit:fresh.continue,64,dailyLayout().actionY,232,54,true),button('featured',dailyWords.featured,64,dailyLayout().actionY+68,232,44),...dailyView()!.taskLevels.flatMap((n,i)=>dailyView()!.doneLevels.includes(n)?[]:[button(`daily-level-${n}`,fresh.nextLevel(n),40+i*150,dailyLayout().taskY,130,dailyLayout().taskH)])];
  if(activeFeatured&&screen==='win')return [button('replay',copy.replay,64,result.primaryY,232,52,true),button('daily-ticket',dailyWords.ticket,64,result.secondaryY,232,42),button('daily-home',words.home,12,y,96)];
  if(wholeRun&&screen==='home')return [{...layout.home.start,id:'start',label:store.current?.whole?.recordKey===wholeRun.state().address.key?words.continue:words.start,primary:true},button('settings',words.settings,266,y,82),...collectionEntries,...dailyEntries,{...layout.home.portrait,id:'pet-cat',label:paperCopy.pet(catName())}];
  if(wholeRun&&screen==='win')return [button('replay',copy.replay,64,result.primaryY,232,52,true),button('home',words.home,64,result.secondaryY,232,42)];
  if(screen==='stage-transition')return [button('pause',words.pause,288,y,60,50)];
  if(screen==='home')return [{...layout.home.start,id:'start',label:store.current||trayData.current||Object.keys(progress.bests).length?words.continue:words.start,primary:true},{...layout.home.select,id:'levels',label:copy.choose},button('settings',words.settings,266,y,82),...collectionEntries,...dailyEntries,{...layout.home.portrait,id:'pet-cat',label:paperCopy.pet(catName())}];
  if(screen==='cats')return [button('collection-home',words.back,12,y,68),button('recruitment',fresh.recruit,90,layout.height-layout.bottom-62,180,48,true),
   button('memorial',sceneWords.memorial,246,y,102),button('cats-prev',fresh.previous,20,layout.height-layout.bottom-116,88,44),button('cats-next',fresh.next,252,layout.height-layout.bottom-116,88,44),
   ...catRules.cats.slice(catPage*4,catPage*4+4).flatMap((cat,j)=>{const r=catCard(j);return ownedCats().includes(cat.id)?[{...button(`companion-${cat.id}`,companionCat===cat.id?fresh.selected:fresh.select,r.x+13,r.y+r.h-43,132,36),fontSize:14,disabled:companionCat===cat.id}]:[];})];
  if(screen==='memorial'){
   const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!,m=memorialLayout(),first=Math.min(3,Math.max(0,previewSceneId-2));
   return [button('cats',words.back,12,y,68),button('scene-prev','‹',18,y+52,44,44),button('scene-next','›',298,y+52,44,44),
    ...v.scenes.slice(first,first+3).map((s,i)=>({...button(`scene-preview-${s.id}`,s.name,18+i*110,m.sceneY,104,68),fontSize:12})),
    ...scene.slots.flatMap((slot,i)=>slot.owned?[{...button(`decor-${slot.id}`,slot.enabled?sceneWords.remove:fresh.place,20+i*82,m.itemY+64,74,36),fontSize:12,disabled:!scene.open}]:[]),
    {...button('scene-use',scene.open?(v.activeSceneId===scene.id?sceneWords.using:fresh.useScene):fresh.unlock(scene.opensAfter),64,layout.height-layout.bottom-73,232,44,true),fontSize:16,disabled:!scene.open||v.activeSceneId===scene.id}];
  }
  if(screen==='recruitment'){
   const v=collectionView()!;
   return [button('cats',words.back,12,y,68),
    {...button('ticket-draw',v.pending?.source==='ticket'?catsCopy.retry:catsCopy.draw,64,r.primaryY,232,52,true),fontSize:18,disabled:writeBlocked||(!v.canDraw||v.draw_tickets<1)&&v.pending?.source!=='ticket'},
    {...button('recruitment-video',catsCopy.videoPending,80,r.primaryY+56,200,36),fontSize:12,disabled:true},
    {...button('exchange',catsCopy.exchange(catRules.exchangeCost),26,r.exchangeY,190,44),fontSize:14,disabled:!v.canExchange||writeBlocked},
    {...button('recruitment-probability',pages.probabilities,230,r.linksY,104,44),fontSize:13}];
  }
  if(screen==='recruitment-probability')return [button('recruitment',words.back,12,y,68),button('probability-normal',catsCopy.normal,26,y+55,148,40),button('probability-pity',catsCopy.pityProbability,186,y+55,148,40)];
  if(screen==='exchange')return [button('recruitment',words.back,12,y,68),...collectionView()!.exchangeCandidates.map((id,i)=>{const r=exchangeCard(i);return {...button(`exchange-cat-${id}`,catRules.cats.find(cat=>cat.id===id)!.name,r.x+12,r.y+r.h-42,r.w-24,36),fontSize:16};})];
  if(screen==='exchange-confirm')return [{...button('exchange-confirm',catsCopy.confirm,64,result.primaryY,232,52,true),disabled:writeBlocked},button('exchange',catsCopy.cancel,64,result.secondaryY,232,42)];
  if(screen==='recruitment-pending')return [button('draw-retry',catsCopy.retry,64,n.primaryY,232,52,true),button('recruitment',catsCopy.backRecruit,64,n.secondaryY,232,44)];
  if(screen==='recruitment-result'||screen==='exchange-result'){const id=screen==='exchange-result'?exchangeCat:drawReply?.request?.reward==='new-cat'?drawReply.request.catId:undefined;return [button(id?'join-cat':'recruitment',id?(fromFinalClear()?clearCopy.joinHome:clearCopy.join)(catRules.cats.find(c=>c.id===id)!.name):catsCopy.backRecruit,64,result.primaryY,232,52,true),button('cats',catsCopy.atlas,64,result.secondaryY,232,42)];}
  if(screen==='save-error')return [button('retry-save',words.retrySave,64,n.primaryY,232,52,true),button('cancel-save',words.back,64,n.secondaryY,232,44)];
  if(screen==='storage-notice')return [button('notice-home',words.back,64,n.secondaryY,232,44)];
  if(screen==='timeout')return [button('restart',playWords.retry,64,n.primaryY,232,52,true),button('home',words.home,64,n.secondaryY,232,44)];
  if(screen==='levels'){const columns=levels.length>10?4:2,w=columns===4?76:154,gap=columns===4?8:12,rows=Math.ceil(levels.length/columns),cellH=Math.min(80,(layout.height-layout.bottom-y-100)/rows-10);
   return [button('back',words.back,12,y,76),...levels.map((_,i)=>({...button(`level-${i+1}`,words.levelAccess(i+1,progress.bests[i+1],i+1>progress.unlockedLevel),18+(i%columns)*(w+gap),y+80+Math.floor(i/columns)*(cellH+10),w,cellH),disabled:i+1>progress.unlockedLevel}))];}
  if(screen==='failure')return [...(continueOffer()?[button('free-continue',saved?diff.freeContinue:diff.retryContinue,64,result.primaryY-62,232,52,true)]:[]),button('restart',diff.restart,64,result.primaryY,232,52,!continueOffer()),button(wholeRun||activeFeatured?'home':'levels',wholeRun||activeFeatured?words.home:diff.select,64,result.secondaryY,232,42)];
  if(screen==='rule')return [button('understood',diff.understood,64,n.secondaryY,232,44,true)];
  if(screen==='playing'&&trayActive()){const r=trayPlayLayout(layout.height,layout.top,layout.bottom);return [button('exit',playWords.exit,12,y,64,44),button('pause',words.pause,284,y,64,44),{...companionRect(),id:'pet-cat',label:paperCopy.pet(catName())},
   {...r.speech,id:'hint',label:storageFull(trayBoard)?playWords.hintUnavailable:game.state().hint.used?words.hintUsed:paperCopy.ask(catName()),disabled:game.state().hint.used||storageFull(trayBoard)},
   {...button('undo',playWords.undo,148,r.actions,92,42),fontSize:14,disabled:!trayBoard.undo},
   {...button('expand',trayBoard.capacity===8?playWords.expanded:playWords.expand,248,r.actions,92,42),fontSize:14,disabled:trayBoard.capacity===8||!trayData.current},
   ...(trayBoard.capacity===7?[{...r.rack,x:r.rack.x+r.rack.w*7/8,w:r.rack.w/8,id:'rack-expand',label:playWords.expand,disabled:!trayData.current}]:[])];}
  if(screen==='playing')return [{...button('hint',game.state().hint.used?words.hintUsed:paperCopy.ask(catName()),218,y,68,44),disabled:game.state().hint.used},button('pause',words.pause,288,y,60,44),{...companionRect(),id:'pet-cat',label:paperCopy.pet(catName())},...(tutorial?[button('skip',words.skip,204,layout.decoration.y+30,136,44)]:[])];
  if(screen==='pause')return [button('resume',words.resume,66,paused.resumeY,228,50,true),button('sound',progress.soundEnabled?copy.soundOn:copy.soundOff,66,paused.optionsY,108,44),button('restart',copy.restart,186,paused.optionsY,108,44),button('home',words.saveExit,66,paused.homeY,228,40)];
  if(screen==='settings')return [button('sound',progress.soundEnabled?copy.soundOn:copy.soundOff,64,n.primaryY,232,50,true),button('close',words.back,64,n.secondaryY,232,44)];
  if(screen==='win'&&trayActive()){
   const reward=clearRewards(),cards=rewardRects(clearLayout(layout.height,layout.top,layout.bottom).reward,!!reward.decor&&reward.tickets>0);
   const resultControls:Control[]=[button('next',friendJoined()?paperCopy.bringCalico:game.state().level===levels.length?words.finish:copy.next,64,result.primaryY,232,50,true),button('home',words.home,36,result.secondaryY,88,38),button('levels',words.select,136,result.secondaryY,88,38),button('replay',copy.replay,236,result.secondaryY,88,38)];
   if(saved&&reward.decor)resultControls.push({...cards.decor,id:'reward-place',label:reward.placed?clearCopy.placed:clearCopy.place,disabled:reward.placed});
   if(saved&&reward.tickets)resultControls.push({...cards.ticket,id:'reward-recruit',label:clearCopy.recruit});
   return resultControls;
  }
  if(screen==='win')return [button('next',friendJoined()?paperCopy.bringCalico:game.state().level===levels.length?words.finish:copy.next,64,result.primaryY,232,52,true),button('levels',words.select,36,result.secondaryY,138,42),button('replay',copy.replay,186,result.secondaryY,138,42)];
  return [button('levels',words.endAction,64,result.primaryY,232,52,true),button('home',words.homeAction,64,result.secondaryY,232,42)];
 }
 function activate(id:string){
  advanceClock(host.now());
  if(!controls().some(c=>c.id===id&&!c.disabled))return;
  gestures.cancelAll();
  host.sound.unlock();
  if(id==='reward-recruit'){openRecruitment(true);return;}
  if(id==='reward-place'){const decor=clearRewards().decor;if(decor){const next=toggleDecor(sceneDisplay,decor.id,ownedDecorIds(permanent!),highestMainLevel());if(next)saveScene({...next,selectedSceneId:decor.chapterId});}return;}
  if(id==='join-cat'){const cat=screen==='exchange-result'?exchangeCat:drawReply?.request?.catId;if(cat&&selectCompanion(cat)){
   if(fromFinalClear())screen='end';
   else openLevel(progress.currentLevel);
   recruitmentFromClear=false;
  }return;}
  if(id==='undo'||id==='expand'||id==='rack-expand'){
   const kind=id==='undo'?'undo':'expand';
   if(kind==='expand'&&storageFull(trayBoard)&&!trayRoute(8)){trayNotice=playWords.noExpansion;return;}
   assist={kind,challengeId:challengeId!,events:trayData.current!.events.length};lastFrame=host.now();return;
  }
  if(id==='assist-cancel'){assist=undefined;lastFrame=host.now();return;}
  if(id==='assist-confirm'&&assist){const undone=assist.kind==='undo'?trayBoard.undo?.id:undefined;if(assist.challengeId===challengeId&&assist.events===trayData.current?.events.length&&trayEvent({kind:assist.kind})){assist=undefined;restoreTrayBoard();game.highlightHint(undone);lastFrame=host.now();}return;}
    if(id==='cats-prev'||id==='cats-next'){catPage=1-catPage;return;}
  if(id==='scene-prev'||id==='scene-next'){previewSceneId=(previewSceneId+(id==='scene-next'?0:4))%6+1;sceneNotice='';return;}
  if(id.startsWith('daily-level-')){openLevel(Number(id.slice(12)));return;}
  if(id==='daily-action'){if(dailyView()!.claimed||dailyView()!.waitingForDraw)openRecruitment();else openLevel(dailyView()!.nextMainLevel);return;}
  if(id==='pet-cat'){companionPerformance.react(companionCat,'pet',catTime);return;}
  if(id==='memorial'){if(writeBlocked){screen='storage-notice';return;}previewSceneId=sceneDisplay.selectedSceneId;sceneNotice='';screen='memorial';return;}
  if(id.startsWith('scene-preview-')){previewSceneId=Number(id.slice(14));sceneNotice='';return;}
  if(id==='scene-use'){saveScene(selectScene(sceneDisplay,previewSceneId,highestMainLevel()));return;}
  if(id.startsWith('decor-')){saveScene(toggleDecor(sceneDisplay,id.slice(6),ownedDecorIds(permanent!),highestMainLevel()));return;}
  if(id==='featured'){openFeatured();return;}
  if(id==='featured-start'||id==='featured-retry'){startFeatured(id==='featured-retry');return;}
  if(id==='daily-ticket'){screen='daily-ticket';syncDaily();return;}
  if(id==='daily-home'){if(activeFeatured)saveExit('home');else screen='home';return;}
  if(id==='cats'||id==='recruitment'){if(writeBlocked){screen='storage-notice';return;}if(id==='cats'){
   screen=screen==='recruitment'&&recruitmentFromClear?'win':'cats';recruitmentFromClear=false;collectionNotice='';
  }else openRecruitment();return;}
  if(id==='collection-home'){screen='home';return;}
  if(id==='recruitment-probability'){screen='recruitment-probability';return;}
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
  if(id==='start'){openLevel(trayActive()&&trayData.current?trayData.current.level:store.current?levels.findIndex(l=>l.id===store.current!.levelId)+1:progress.currentLevel);return;}
  if(id.startsWith('level-')){openLevel(Number(id.slice(6)));return;}
  if(id==='pause'){pause();return;}
  if(id==='settings'){settingsReturn=screen;screen='settings';return;}
  if(id==='levels'){if(screen==='failure'){saveExit('levels');return;}levelReturn=screen;screen='levels';return;}
  if(id==='back'){screen=levelReturn;return;}
  if(id==='close'){screen=settingsReturn;return;}
  if(id==='resume'){screen=pauseReturn;lastFrame=host.now();return;}
  if(id==='skip'){tutorial=false;game.setTutorial(false);return;}
  if(id==='sound'){progress={...progress,soundEnabled:!progress.soundEnabled};host.sound.enabled=progress.soundEnabled;persist();return;}
  if(id==='home'||id==='exit'){if(challengeId)saveExit('home');else screen='home';return;}
  if(id==='restart'||id==='replay'){start(game.state().level);return;}
  if(id==='next'){if(friendJoined()&&!selectCompanion('calico'))return;if(game.state().level===levels.length)screen='end';else start(game.state().level+1);}
 }
 function targetAt(x:number,y:number){
  const px=x/layout.unit,py=y/layout.unit;
  const c=controls().find(c=>!c.disabled&&px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);
  if(c)return `control:${screen}:${c.id}`;
  const b=layout.board;
  if(screen==='playing'&&!assist&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){const r=game.targetAt(px-b.x,py-b.y);if(r)return `ribbon:${game.state().level}:${r.id}`;}
 }
 function input(x:number,y:number){
  advanceClock(host.now());
  const px=x/layout.unit,py=y/layout.unit;
  const c=controls().find(c=>!c.disabled&&px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);
  if(c){activate(c.id);return;}
  const b=layout.board;
  if(screen==='playing'&&!assist&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){host.sound.unlock();if(game.input(px-b.x,py-b.y)){const after=game.state();if(after.feedback.blocked)companionPerformance.react(companionCat,'blocked',catTime);else if(after.combo>0&&after.combo%5===0)companionPerformance.react(companionCat,'combo',catTime);if(mode?.definition.rulesPolicy==='tutorial-protected'&&tutorial&&after.removed.length){tutorial=false;game.setTutorial(false);}if(after.mistakes.failed)fail();else if(!after.mistakes.completed&&!trayActive())persist();}}
 }
 function text(label:string,x:number,y:number,size=16,color=paperPalette.ink,align='center',bold=false){ctx.fillStyle=color;ctx.font=paperFont(size,bold?700:500);ctx.textAlign=align;ctx.fillText(label,x,y);}
 function title(label:string,x:number,y:number,size=32){text(label,x,y,size,paperPalette.ink,'center',true);}
 function round(r:Rect,radius=20,c:CanvasContext=ctx){const {x,y,w,h}=r;c.beginPath();c.moveTo(x+radius,y);c.lineTo(x+w-radius,y);c.quadraticCurveTo(x+w,y,x+w,y+radius);c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);c.lineTo(x+radius,y+h);c.quadraticCurveTo(x,y+h,x,y+h-radius);c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);c.closePath();}
 function backdrop(){
  if(!host.createSurface){ctx.fillStyle=paperPalette.background;ctx.fillRect(0,0,360,layout.height);return;}
  const activeScene=screen==='memorial'?previewSceneId:sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1;
  if(!matSurface||matMaterial!==host.art.images.materials||roomImage!==host.art.images.environments||roomDetails!==host.art.images.roomDetails||roomScene!==activeScene){matMaterial=host.art.images.materials;roomImage=host.art.images.environments;roomDetails=host.art.images.roomDetails;roomScene=activeScene;matSurface=host.createSurface(width,height);const c=matSurface.ctx;c.save();c.scale(layout.unit,layout.unit);paperRoom(c,{x:0,y:0,w:360,h:layout.height},host.art,activeScene,host.createSurface);c.restore();}
  ctx.drawImage(matSurface.image,0,0,360,layout.height);
  if(activeScene!==6)roomLight.draw(ctx,layout.height,ambientTime,host.reducedMotion);
 }
 function clearBundle(r:Rect){
  const image=host.art.images.packedPaper;
  if(!image||!host.createSurface){paperBundle(ctx,host.art,lastBundleColor??2,r);return;}
  if(!packedSurface||packedImage!==image){
   packedImage=image;packedSurface=host.createSurface(image.width,image.height);const c=packedSurface.ctx;
   c.drawImage(image,0,0,image.width,image.height);c.globalCompositeOperation='destination-in';
   for(const [dx,dy] of [[image.width,0],[0,image.height]]){const fade=c.createLinearGradient(0,0,dx,dy);fade.addColorStop(0,'#0000');fade.addColorStop(.08,'#000');fade.addColorStop(.92,'#000');fade.addColorStop(1,'#0000');c.fillStyle=fade;c.fillRect(0,0,image.width,image.height);}
   c.globalCompositeOperation='source-over';
  }
  const h=r.w*image.height/image.width;ctx.drawImage(packedSurface.image,r.x,r.y+r.h-h,r.w,h);
 }
 function heading(label:string){title(label,180,layout.header.y+32,24);}
 function sceneArt(id:number,r:Rect){
  ctx.save();round(r,6);ctx.clip();ctx.fillStyle='#eee4d0';ctx.fillRect(r.x,r.y,r.w,r.h);
  const image=host.art.images.environments;
  if(image){const sw=image.width/3,sh=image.height/2,scale=Math.max(r.w/sw,r.h/sh),w=sw*scale,h=sh*scale;ctx.drawImage(image,(id-1)%3*sw,Math.floor((id-1)/3)*sh,sw,sh,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);}
  ctx.restore();
 }
 function keepsake(index:number,r:Rect){paperKeepsake(ctx,host.art,index,r);}
 function roomDecor(cat:Rect,scene:number,large=false){
  if(scene!==1)return;
  const enabled=(n:number)=>sceneDisplay.enabledDecorIds.includes(`decor_c1_${n}`),size=large?1.45:1;
  const foot=cat.y+cat.h;
  // 软毯铺在猫脚下，抱枕靠在身后；杯垫在前景，花瓶放窗边。
  if(enabled(4))keepsake(3,{x:cat.x-10,y:foot-88*size,w:cat.w+26,h:104*size});
  if(enabled(3))keepsake(2,{x:cat.x+cat.w*.55,y:foot-82*size,w:72*size,h:72*size});
  if(enabled(1))keepsake(0,{x:cat.x+cat.w*.63,y:foot-40*size,w:48*size,h:48*size});
  if(enabled(2)){
   const vase=large?{x:cat.x-48,y:foot-132,w:78,h:92}:{x:-2,y:layout.top+168,w:52,h:62};
   ctx.save();ctx.fillStyle='#b78d5940';ctx.fillRect(vase.x+3,vase.y+(vase.h-vase.w)/2+vase.w*.9,vase.w+5,3);ctx.restore();keepsake(1,vase);
  }
 }
 function drawMemorial(){
  const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!,y=layout.header.y,m=memorialLayout();
  heading(sceneWords.memorial);text(scene.name,180,y+80,22,paperPalette.ink,'center',true);
  const cat={x:75,y:m.hero.y+8,w:210,h:m.hero.h-32};
  ctx.save();ctx.fillStyle='#ad8e6429';ctx.beginPath();ctx.ellipse(181,cat.y+cat.h+4,113,13,0,0,Math.PI*2);ctx.fill();ctx.restore();
  roomDecor(cat,scene.id,true);catPortrait(companionCat,cat);
  if(!host.art.images.environments||scene.slots.some(s=>s.owned&&s.placeholder))text(fresh.artUnavailable,180,m.hero.y+m.hero.h-2,11,paperPalette.muted);
  else if(!scene.open)text(sceneWords.future,180,m.hero.y+m.hero.h-2,12,paperPalette.muted);
  const first=Math.min(3,Math.max(0,previewSceneId-2));
  v.scenes.slice(first,first+3).forEach((item,i)=>{const x=18+i*110;ctx.save();if(item.id!==scene.id)ctx.globalAlpha=.64;sceneArt(item.id,{x:x+5,y:m.sceneY+3,w:94,h:42});ctx.restore();if(item.id===scene.id){ctx.strokeStyle=paperPalette.teal;ctx.lineWidth=1.4;round({x,y:m.sceneY-2,w:104,h:71},8);ctx.stroke();}if(!item.open)text(fresh.unlock(item.opensAfter),x+52,m.sceneY+29,10,'#fffaf0');});
  text(fresh.decorCount(scene.slots.filter(s=>s.owned).length),338,m.itemY-12,13,paperPalette.muted,'right');
  scene.slots.forEach((slot,i)=>{
   const r={x:18+i*82,y:m.itemY,w:78,h:100};ctx.save();if(!slot.owned)ctx.globalAlpha=.55;
   if(scene.id===1)keepsake(i,{x:r.x+4,y:r.y-6,w:70,h:64});
   else {ctx.strokeStyle='#aa947566';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(r.x+22,r.y+25);ctx.lineTo(r.x+56,r.y+25);ctx.stroke();}
   ctx.restore();text(slot.name,r.x+39,r.y+61,11);
   if(slot.enabled){ctx.fillStyle=paperPalette.teal;ctx.beginPath();ctx.ellipse(r.x+66,r.y+5,3,3,0,0,Math.PI*2);ctx.fill();}
   if(!slot.owned)text(fresh.unlock(slot.mainLevel),r.x+39,r.y+86,11,paperPalette.muted);
  });
  text(sceneNotice|| (scene.id===1?'':sceneWords.futureDecor),180,layout.height-layout.bottom-13,11,sceneNotice===sceneWords.saveFailed?paperPalette.red:paperPalette.muted);
 }
 function stat(label:string,value:string,x:number,y:number,pulse=0){text(label,x,y,12,paperPalette.muted);ctx.save();ctx.translate(x,y+27);ctx.scale(1+pulse,1+pulse);text(value,0,0,26);ctx.restore();}
 function catName(){return catRules.cats.find(cat=>cat.id===companionCat)!.name;}
 function friendJoined(){return screen==='win'&&mainMode&&!activeFeatured&&!runHadCalico&&ownedCats().includes('calico');}
 function companionRect(){if(trayActive())return trayPlayLayout(layout.height,layout.top,layout.bottom).companion;return {x:19,y:layout.decoration.y,w:86,h:78};}
 function interactiveCat(r:Rect){
  const p=companionPerformance.view(catTime,host.reducedMotion);
  const animated=companionCat==='orange'&&drawOrangeMotion(ctx,host.art,r,catTime,p.moment,p.age,host.reducedMotion);
  if(!animated){ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h-p.lift);ctx.rotate(p.lean);ctx.scale(1+p.squash,1-p.squash);
  catPortrait(companionCat,{x:-r.w/2,y:-r.h,w:r.w,h:r.h});ctx.restore();}
  if(p.affection){ctx.save();ctx.globalAlpha=p.affection;ctx.translate(r.x+r.w*.72,r.y+r.h*.22-(1-p.affection)*22);ctx.fillStyle=paperPalette.red;
   ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(-16,-2,-6,-14,0,-5);ctx.bezierCurveTo(6,-14,16,-2,0,8);ctx.fill();ctx.restore();}
 }
 function catPortrait(id:CatId,r:Rect){
  const p=companionPerformance.view(catTime,host.reducedMotion);if(id==='orange'&&drawOrangeMotion(ctx,host.art,r,catTime,screen==='win'?p.moment:'greeting',p.age,host.reducedMotion))return;
  if(paperCat(ctx,host.art,id,r))return;
  text(catRules.cats.find(cat=>cat.id===id)!.name,r.x+r.w/2,r.y+r.h/2,Math.min(16,r.h*.25));
  if(r.w>100)text(paperCopy.loadingCat,r.x+r.w/2,r.y+r.h/2+20,12,paperPalette.muted);
 }
 function drawClear(){
  const r=clearLayout(layout.height,layout.top,layout.bottom),s=gameView(),reward=clearRewards(),card=r.reward;
  text(copy.level(s.level),180,r.noteY,14,paperPalette.muted);
  // 印章、猫咪和收好的纸包直接落在场景里，不再套一张全屏白底板。
  ctx.save();ctx.translate(180,r.titleY-12);ctx.rotate(-.055);ctx.strokeStyle=paperPalette.red;ctx.lineWidth=1.8;round({x:-81,y:-27,w:162,h:54},7);ctx.stroke();ctx.lineWidth=.6;round({x:-77,y:-23,w:154,h:46},4);ctx.stroke();
  text(friendJoined()?paperCopy.calicoArrived:clearCopy.stamp,0,11,friendJoined()?27:34,paperPalette.red);ctx.restore();
  ctx.save();ctx.fillStyle='#a38c6320';ctx.beginPath();ctx.ellipse(181,r.hero.y+r.hero.h-2,91,8,0,0,Math.PI*2);ctx.fill();ctx.restore();
  roomDecor(r.cat,sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1);
  const bundleWidth=Math.min(86,r.hero.h*1.28);clearBundle({x:218,y:r.hero.y+r.hero.h-bundleWidth*.75,w:bundleWidth,h:bundleWidth*.75});
  ctx.save();const reveal=host.reducedMotion?1:Math.min(1,(catTime-clearedAt)/320);ctx.translate((1-reveal)*16,0);ctx.globalAlpha=.5+.5*reveal;
  if(friendJoined())catPortrait('calico',r.cat);else interactiveCat(r.cat);ctx.restore();
  const split=!!reward.decor&&reward.tickets>0;
  const cards=rewardRects(card,split);
  function rewardCard(box:Rect,kind:'decor'|'ticket'|'cat'|'goal',name:string,note:string){
   if(kind==='goal'){ctx.save();ctx.fillStyle='#dec9a133';round(box,12);ctx.fill();ctx.restore();}
   else paperButton(ctx,box,false,host.art);
   const icon=split?{x:box.x+7,y:box.y+14,w:32,h:32}:{x:box.x+9,y:box.y+7,w:54,h:52};
   if(kind==='decor')keepsake(reward.decor!.slotIndex-1,icon);
   else if(kind==='cat')paperPaw(ctx,icon.x+28,icon.y+27,36,paperPalette.ochre);
   else if(kind==='goal'&&reward.goal?.kind==='decor'){ctx.save();ctx.globalAlpha=.65;keepsake(reward.goal.index,icon);ctx.restore();}
   else paperTicket(ctx,host.art,{...icon,y:icon.y+7,w:split?34:64,h:split?22:38});
   const labelX=box.x+(split?45:82);
   text(name,labelX,box.y+27,split?13:16,paperPalette.ink,'left');
   text(note,labelX,box.y+48,split?11:12,kind==='goal'?paperPalette.muted:paperPalette.teal,'left');
  }
  if(!saved)rewardCard(card,'goal',playWords.saveError,words.retrySave);
  else if(reward.decor)rewardCard(cards.decor,'decor',reward.decor.name,reward.placed?clearCopy.placed:clearCopy.place+' ›');
  if(saved&&reward.tickets)rewardCard(cards.ticket,'ticket',clearCopy.tickets(reward.tickets),clearCopy.recruit+' ›');
  if(saved&&!reward.decor&&!reward.tickets){
   if(reward.cat)rewardCard(card,'cat',clearCopy.catGift,clearCopy.catNote);
   else if(reward.goal)rewardCard(card,'goal',reward.goal.name,clearCopy.distance(reward.remaining));
   else {paperPaw(ctx,180,card.y+15,20,'#ad9a75');text(catPersonalityCopy[companionCat].win[0],180,card.y+49,14,paperPalette.muted);}
  }
  text(copy.scoreLabel,84,r.statsY,12,paperPalette.muted);text(String(s.score),84,r.statsY+31,32);
  text(copy.bestComboLabel,180,r.statsY,12,paperPalette.muted);text(`×${s.maxCombo}`,180,r.statsY+29,23);
  text(clearCopy.time,276,r.statsY,12,paperPalette.muted);text(formatRunTime(runElapsed),276,r.statsY+29,23);
  text(copy.total(s.total),180,r.timeY,13,paperPalette.muted);
 }
 function drawCollection(){
  const v=collectionView()!,y=layout.header.y,b=book();
  if(screen==='cats'){
   heading(catsCopy.atlas);text(pages.collectionCount(ownedCats().length),180,y+67,13,paperPalette.muted);
   v.cats.slice(catPage*4,catPage*4+4).forEach((cat,i)=>{
    const r=catCard(i),selected=companionCat===cat.id,p=catPersonalityCopy[cat.id];
    paperMount(ctx,host.art,r,selected?paperPalette.teal:cat.status==='owned'?'#be9d65':'#d4c9b0');
    ctx.fillStyle='#d9c9a942';ctx.beginPath();ctx.ellipse(r.x+r.w/2,r.y+r.h-97,r.w*.34,7,0,0,Math.PI*2);ctx.fill();
    ctx.save();if(cat.status!=='owned')ctx.globalAlpha=.74;catPortrait(cat.id,{x:r.x+7,y:r.y+8,w:r.w-14,h:r.h-116});ctx.restore();
    text(cat.name,r.x+r.w/2,r.y+r.h-78,21);text(p.trait.split(' · ')[1],r.x+r.w/2,r.y+r.h-57,12,paperPalette.muted);
    if(cat.acquisition==='initial_owned')text(catsCopy.initial,r.x+10,r.y+17,9,paperPalette.muted,'left');
    if(cat.status!=='owned')text(cat.acquisition==='first_clear_direct_grant'?catsCopy.gift:catsCopy.unlock(cat.unlockMainLevel),r.x+r.w/2,r.y+r.h-24,11,paperPalette.muted);
   });
   text(fresh.page(catPage+1),180,layout.height-layout.bottom-86,14);return;
  }
  if(screen==='recruitment'){
   const r=recruitLayout();heading(pages.invite);
   paperTicket(ctx,host.art,{x:48,y:r.walletY-10,w:32,h:23});text(`${pages.ticketWallet}  ${v.draw_tickets}`,90,r.walletY+7,14,paperPalette.ink,'left');
   paperPaw(ctx,236,r.walletY,16,'#a47e49');text(`${pages.markWallet}  ${v.duplicateMarks}`,255,r.walletY+7,14,paperPalette.ink,'left');
   const h=Math.min(337,r.hero.h-18),art={x:45,y:r.hero.y,w:270,h};paperInvitation(ctx,host.art,art);
   catPortrait(companionCat,{x:24,y:art.y+art.h-67,w:101,h:95});
   if(!v.exchangeCandidates.length&&v.unlocked.length)text(v.nextAchievement?catsCopy.nextGoal(v.nextAchievement.name,v.nextAchievement.unlockMainLevel):catsCopy.allCollected,180,r.noteY-25,11,paperPalette.muted);
   const pity=v.unlocked.length&&!v.exchangeCandidates.length?catsCopy.pityRetained(v.consecutiveDuplicates,catRules.duplicateThreshold):catsCopy.pity(v.pityRemaining);
   text(pity,180,r.noteY-4,13,paperPalette.teal);
   const reason=v.pending?(v.pending.source==='video'?catsCopy.videoUnresolved:catsCopy.pending):!v.unlocked.length?catsCopy.poolLocked:!v.exchangeCandidates.length?catsCopy.allOwned:v.draw_tickets<1?catsCopy.noTicket:catsCopy.ticketSource;
   text(reason,180,r.noteY+16,11,paperPalette.muted);
   text(catsCopy.localRandom,180,b.end+2,10,paperPalette.muted);return;
  }
  if(screen==='recruitment-probability'){
   heading(pages.probabilityTitle);const pity=probabilityMode==='pity',poolCats=v.cats.filter(cat=>cat.acquisition==='achievement_unlocked_recruitment_pool');
   ctx.fillStyle=paperPalette.teal;ctx.fillRect(pity?202:42,y+98,116,2);
   text(pity?catsCopy.pityDetail:catsCopy.normalDetail,180,y+119,12,paperPalette.muted);
   const top=y+133,row=Math.min(76,(b.end-top-66)/6);
   poolCats.forEach((cat,i)=>{const r={x:26,y:top+i*row,w:308,h:row-6};paperMount(ctx,host.art,r,cat.status==='locked'?'#cec4ad':paperPalette.ochre);
    ctx.save();if(cat.status==='locked')ctx.globalAlpha=.52;catPortrait(cat.id,{x:31,y:r.y+2,w:55,h:r.h-4});ctx.restore();
    text(cat.name,99,r.y+r.h*.43,16,paperPalette.ink,'left');text(cat.status==='locked'?fresh.unlock(cat.unlockMainLevel):catsCopy[cat.status],99,r.y+r.h*.8,10,paperPalette.muted,'left');
    text(catsCopy.probability(pity?cat.pityPercent:cat.normalPercent),311,r.y+r.h*.6,18,paperPalette.teal,'right');
   });
   const total=poolCats.reduce((sum,cat)=>sum+(pity?cat.pityPercent:cat.normalPercent),0);
   text(total?`${pity?catsCopy.pityTotal:catsCopy.normalTotal} ${catsCopy.probability(total)}`:catsCopy.probabilityEmpty,180,b.end-40,12);
   text(catsCopy.localRandom,180,b.end-17,11,paperPalette.muted);return;
  }
  if(screen==='exchange'){
   heading(pages.exchange);text(`${catsCopy.marks(v.duplicateMarks)} · ${catsCopy.exchange(catRules.exchangeCost)}`,180,b.y+20,14,paperPalette.muted);
   v.exchangeCandidates.forEach((id,i)=>{const r=exchangeCard(i);paperMount(ctx,host.art,r,paperPalette.ochre);catPortrait(id,{x:r.x+8,y:r.y+9,w:r.w-16,h:r.h-59});});
   if(!v.exchangeCandidates.length){paperInvitation(ctx,host.art,{x:105,y:b.y+90,w:150,h:150});text(pages.emptyExchange,180,b.y+285,16);}
   text(catsCopy.exchangeKept,180,b.end-5,12,paperPalette.muted);return;
  }
  if(screen==='recruitment-pending'){
   const r=notice();paperMount(ctx,host.art,r.panel,paperPalette.ochre);text(catsCopy.pending,180,r.titleY,21);paperInvitation(ctx,host.art,{x:124,y:r.art.y+5,w:112,h:Math.min(105,r.art.h-18)});text(catsCopy.pendingDetail,180,r.noteY,12,paperPalette.muted);return;
  }
  const result=screen==='recruitment-result'&&drawReply?.request?.phase==='granted'?drawReply.request:undefined;
  const id=result?.catId??exchangeCat!,r=resultLayout(layout.height,layout.top,layout.bottom);
  paperMount(ctx,host.art,r.panel,paperPalette.ochre);paperSprig(ctx,r.panel.x+37,r.cat.y+r.cat.h,1.1);paperSprig(ctx,r.panel.x+r.panel.w-36,r.cat.y+r.cat.h,-1.1);
  text(screen==='exchange-confirm'?catsCopy.exchangeConfirm:screen==='exchange-result'?catsCopy.exchangeDone:result?.reward==='new-cat'?catsCopy.newCat:catsCopy.duplicate,180,r.titleY,28);
  catPortrait(id,{...r.cat,x:92,w:176});text(catRules.cats.find(cat=>cat.id===id)!.name,180,r.statsY+4,25);
  text(screen==='exchange-confirm'?catsCopy.exchangeQuestion(catRules.cats.find(cat=>cat.id===id)!.name,catRules.exchangeCost):result?.reward==='duplicate-mark'?catsCopy.duplicateReward(catRules.marksPerDuplicate):catsCopy.owned,180,r.statsY+32,16);
  text(collectionNotice||(screen==='recruitment-result'?catsCopy.localRandom:catsCopy.exchangeKept),180,r.timeY,12,paperPalette.muted);
 }
 function levelPreview(level:Level,r:Rect,scale=4){
  let preview=previews.get(level);
  if(!preview){
   preview=createGame(ctx,{art:host.art,sound:host.sound,now:()=>0,update(){}},[level]);
   preview.start(0);
   previews.set(level,preview);
  }
  preview.resize(r.w*scale,r.h*scale);
  ctx.save();ctx.translate(r.x,r.y);ctx.scale(1/scale,1/scale);preview.draw(0);ctx.restore();
 }
 function drawDaily(){
  const v=dailyView()!,y=layout.header.y;
  heading(screen==='featured'?dailyWords.featured:fresh.dailyTitle);
  if(screen==='featured'){
   const b=book(),hero={x:42,y:b.y+82,w:276,h:Math.max(100,b.h-284)};
   paperMount(ctx,host.art,b.panel,paperPalette.ochre);text(pages.featuredDate(v.question.questionDate),180,b.y+35,20);text(v.completed?dailyWords.completed:pages.featuredNote,180,b.y+61,13,paperPalette.muted);
   paperPanel(ctx,hero);levelPreview(featuredPlaceholder.stages[0].level,{x:hero.x+14,y:hero.y+10,w:hero.w-28,h:hero.h-20},2);paperPaw(ctx,294,hero.y+18,22,'#ba9656');
   text(pages.featuredPreview,180,b.end-166,13,paperPalette.muted);text(dailyWords.onePerDay,180,b.end-145,12,paperPalette.muted);
  }else{
   const d=dailyLayout();text(fresh.dailyLead,180,y+77,17,paperPalette.ink,'center',true);
   paperMount(ctx,host.art,{x:28,y:d.heroY,w:304,h:d.heroH},paperPalette.ochre);
   catPortrait('orange',{x:28,y:d.heroY+12,w:100,h:d.heroH-20});
   const ticket={x:133,y:d.heroY+d.heroH*.2,w:176,h:d.heroH*.56};paperTicket(ctx,host.art,ticket);
   text(fresh.ticket,ticket.x+ticket.w*.61,ticket.y+ticket.h/2+7,18,paperPalette.ink,'center',true);
   if(v.claimed){ctx.save();ctx.translate(278,d.heroY+22);ctx.rotate(.12);text(fresh.stamp,0,0,17,paperPalette.red,'center',true);ctx.restore();}
   const py=d.heroY+d.heroH+32;
   for(let i=0;i<2;i++){const x=146+i*68;ctx.save();ctx.fillStyle=i<v.count?paperPalette.teal:'#dfd8c8';ctx.beginPath();ctx.ellipse(x,py,13,10,-.1,0,Math.PI*2);ctx.fill();for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(x-12+j*11,py-16,5,7,(j-1)*.3,0,Math.PI*2);ctx.fill();}ctx.restore();}
   text(fresh.dailyCount(v.count),180,py+44,26,paperPalette.ink,'center',true);
   text(!v.unlocked?dailyWords.unlock:v.claimed?fresh.credited:dailyWords.twoDistinct,180,py+71,14);
   v.taskLevels.forEach((n,i)=>{const r={x:40+i*150,y:d.taskY,w:130,h:d.taskH};paperMount(ctx,host.art,r,v.doneLevels.includes(n)?paperPalette.teal:paperPalette.ochre);levelPreview(levels[n-1],{x:r.x+5,y:r.y+4,w:120,h:r.h-31});text(v.doneLevels.includes(n)?fresh.done:fresh.nextLevel(n),r.x+65,r.y+r.h-12,12,v.doneLevels.includes(n)?paperPalette.teal:paperPalette.ink);});
   text(v.pending?fresh.pending:v.waitingForDraw?fresh.waiting:fresh.dailyRule,180,d.actionY-18,12,v.pending?paperPalette.red:paperPalette.muted);
  }
 }
 function remainingTime(){return trayActive()?Math.max(0,mainTimeLimitMs(game.state().level)-runElapsed):0;}
 function advanceClock(now:number){
  const elapsed=Math.max(0,now-lastFrame);lastFrame=now;
  if((screen==='playing'||screen==='stage-transition')&&!assist){
   gameTime+=elapsed;
   if(!game.state().mistakes.completed&&(!trayActive()||!storageClear(levels[game.state().level-1],trayBoard))){
    runElapsed+=elapsed;
    if(trayActive()&&remainingTime()===0){runElapsed=mainTimeLimitMs(game.state().level);screen='timeout';gestures.cancelAll();persist();}
   }
  }
  if(!assist&&['home','playing','stage-transition','win','end','cats'].includes(screen))catTime+=elapsed;
  if(!assist&&!['pause','settings','save-error','storage-notice','timeout','failure','rule'].includes(screen))ambientTime+=elapsed;
 }
 function draw(now:number){
  advanceClock(now);
  if(screen==='stage-transition'&&gameTime>=transitionAt&&game.advanceStage()){wholeRun!.advance();gestures.cancelAll();screen='playing';transitionAt=Infinity;persist();}
  ctx.clearRect(0,0,width,height);ctx.save();ctx.scale(layout.unit,layout.unit);
  backdrop();
  const activeScene=mainMode?(sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1):undefined;
  const session=`${challengeId??'home'}:${companionCat}`;if(session!==performanceSession){performanceSession=session;companionPerformance.reset(companionCat,catTime);}
  const center=(layout.top+layout.height-layout.bottom)/2;
  if(['playing','pause','timeout','failure','rule','stage-transition'].includes(screen)){
   const b=layout.board;
   roomDecor(companionRect(),activeScene??1);
   ctx.save();round(b);ctx.clip();ctx.translate(b.x,b.y);game.draw(gameTime);ctx.restore();
   const s=gameView();
   if(trayActive()){
    const r=trayPlayLayout(layout.height,layout.top,layout.bottom),display=trayMotion.view(gameTime,trayBoard);
    const occupied=trayBoard.tray.length,full=storageFull(trayBoard),lastSlot=occupied===trayBoard.capacity-1;
    const cat=r.companion;
    if(screen==='playing'&&!assist)for(const delivery of trayMotion.deliveries(gameTime)){lastBundleColor=delivery.color;bundleAt=catTime;companionPerformance.react(companionCat,'catch',catTime);}
    text(formatCountdown(remainingTime()),180,layout.header.y+29,22,remainingTime()<=10000?paperPalette.red:paperPalette.teal);
    const left=remainingTime()/mainTimeLimitMs(s.level);ctx.fillStyle='#d9cfb7';ctx.fillRect(144,layout.header.y+36,72,3);ctx.fillStyle=left<=.15?paperPalette.red:paperPalette.teal;ctx.fillRect(144,layout.header.y+36,72*left,3);
    text(levelLabel(),24,layout.top+65,14,paperPalette.ink,'left');text(copy.points(s.score),180,layout.top+65,13,paperPalette.muted);text(copy.combo(s.combo),336,layout.top+65,14,paperPalette.ink,'right');
    ctx.strokeStyle='#b9aa8c77';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(24,layout.top+74);ctx.lineTo(336,layout.top+74);ctx.stroke();
    text(full?playWords.full:playWords.tray(occupied,trayBoard.capacity),180,r.rack.y-10,17,full||lastSlot?paperPalette.red:paperPalette.ink);
    ctx.strokeStyle='#b9aa8c88';ctx.beginPath();ctx.moveTo(r.rack.x,r.rack.y-15);ctx.lineTo(145,r.rack.y-15);ctx.moveTo(215,r.rack.y-15);ctx.lineTo(r.rack.x+r.rack.w,r.rack.y-15);ctx.stroke();
    const catchPoint={x:cat.x+cat.w*.77,y:cat.y+cat.h*.84};
    trayMotion.draw(ctx,host.art,levels[s.level-1],trayBoard,r.rack,catchPoint,gameTime,host.reducedMotion);
    interactiveCat(cat);
    if(lastBundleColor!==undefined&&(host.reducedMotion||catTime-bundleAt>=50))paperBundle(ctx,host.art,lastBundleColor,{x:catchPoint.x-30,y:catchPoint.y-24,w:60,h:48});
    const reaction=companionPerformance.view(catTime,host.reducedMotion);
    const blocked=lastObstruction&&gameTime-lastObstruction.time<1600?lastObstruction:undefined;
    const recovery=trayBoard.capacity===8?playWords.fullExpanded:playWords.fullTip;
    const line=trayNotice||(full?recovery:blocked?blockedCopy[blocked.reason]:lastSlot?playWords.lastSlot:tutorial?playWords.firstPack:reaction.line||clearCopy.ready);
    paperSpeech(ctx,host.art,r.speech);
    text(line,r.speech.x+r.speech.w/2,r.speech.y+24,12,trayNotice||full||blocked||lastSlot?paperPalette.red:paperPalette.ink);
    if(!full)text(gameTime-brokenComboAt<1600?clearCopy.comboLost:s.hint.used?clearCopy.hintUsed:paperCopy.ask(catName())+' ›',r.speech.x+r.speech.w/2,r.speech.y+47,12,gameTime-brokenComboAt<1600?paperPalette.red:paperPalette.teal);
    if(display.tray.length!==occupied)text(playWords.landing,r.rack.x,r.rack.y+r.rack.h+17,11,paperPalette.muted,'left');
    text(playWords.pack(display.packed),r.rack.x+r.rack.w,r.rack.y+r.rack.h+17,11,paperPalette.muted,'right');
   }else{
   text(levelLabel(),20,layout.header.y+31,20,paperPalette.ink,'left');
   if(s.mistakes.limit!==null)text(diff.remaining(s.mistakes.remaining!),170,layout.header.y+30,14,'#59351f');
   const feedbackAge=gameTime-(s.effects.label?.time??-Infinity),comboPulse=!host.reducedMotion&&feedbackAge>=0&&feedbackAge<360?Math.sin(feedbackAge/360*Math.PI)*(s.combo%5===0?.28:.16):0;
   stat(copy.scoreLabel,String(s.score),67,layout.hud.y+10);stat(copy.comboLabel,`×${s.combo}`,180,layout.hud.y+10,comboPulse);stat(copy.totalLabel,String(s.total),293,layout.hud.y+10);
   const d=layout.decoration;
   const catReaction=companionPerformance.view(catTime,host.reducedMotion);
   if(!s.won)interactiveCat(companionRect());
   if(tutorial)text(mode?.definition.rulesPolicy==='tutorial-protected'?sampleCopy.tutorial:words.tutorial,180,b.y+32,14,'#59351f');
   const feedback=s.effects.label;
   if(s.feedback.blocked&&gameTime-s.feedback.blocked.time<850)text(blockedCopy[s.feedback.blocked.reason],230,d.y+24,13,paperPalette.red);
   else if(!tutorial&&feedback&&gameTime-feedback.time<850)text(`${copy.combo(feedback.combo)}   ${copy.float(feedback.combo*100)}`,230,d.y+24,14,paperPalette.red);
   else text(words.remaining(s.removed.length,s.ribbons.length),230,d.y+24,13,paperPalette.muted);
   if(!tutorial)text(catReaction.line||paperCopy.pet(catName()),230,d.y+49,14,catReaction.line?paperPalette.ink:paperPalette.muted);
   }
   if(screen==='playing'&&s.won&&(!trayActive()||!trayMotion.busy(gameTime)&&(host.reducedMotion||catTime-bundleAt>=750))){screen='win';clearedAt=catTime;companionPerformance.react(companionCat,'win',catTime);}
  }
  if(screen==='home'){
   const h=layout.home,reaction=companionPerformance.view(catTime,host.reducedMotion);
   title(copy.title,180,h.titleY,h.titleSize);
   text(reaction.line||catPersonalityCopy[companionCat].greeting[0],180,h.subtitleY,15,paperPalette.muted);
   ctx.fillStyle='#bdad8c25';ctx.beginPath();ctx.ellipse(180,h.portrait.y+h.portrait.h-3,74,10,0,0,Math.PI*2);ctx.fill();roomDecor(h.portrait,activeScene??1,true);interactiveCat(h.portrait);text(paperCopy.pet(catName()),180,h.petY,13,paperPalette.muted);
   text(wholeRun?(sampleMode?mode!.definition.name:wholeCopy.fixture(wholeRun.state().stageCount)):copy.total(totalScore(progress.bests)),180,h.scoreY,18);
   if(mainMode){const v=dailyView()!;text(dailyWords.homeStatus(v.question.questionDate,v.completed),180,h.statusY,12);}
  }
  if(screen==='levels'){
   heading(copy.choose);text(pages.levelNote,180,layout.header.y+61,12,paperPalette.muted);
   for(const c of controls().filter(c=>c.id.startsWith('level-'))){
    const n=Number(c.id.slice(6)),best=progress.bests[n];
    ctx.save();ctx.globalAlpha=c.disabled?.65:1;paperMount(ctx,host.art,c,c.disabled?'#d5cbb6':paperPalette.ochre);if(n===progress.currentLevel&&!c.disabled)paperButton(ctx,c,true,host.art);
    const current=n===progress.currentLevel&&!c.disabled;
    text(String(n).padStart(2,'0'),c.x+c.w/2,c.y+c.h*.45,24,current?'#fffaf0':paperPalette.ink);
    text(c.disabled?words.locked:best!==undefined?(levels.length>10?copy.points(best):words.best(best)):words.start,c.x+c.w/2,c.y+c.h*.76,11,current?'#e8eddf':paperPalette.muted, 'center',false);
    if(best!==undefined)paperPaw(ctx,c.x+c.w-11,c.y+12,12,current?'#e4dbb8':'#8b794e');
    ctx.restore();
   }
  }
  if(screen==='win'&&trayActive())drawClear();
  if(screen==='end'||screen==='win'&&!trayActive()){
   const ending=screen==='end',s=gameView(),r=resultLayout(layout.height,layout.top,layout.bottom);
   paperMount(ctx,host.art,r.panel);ctx.fillStyle=paperPalette.teal;ctx.fillRect(r.panel.x+24,r.panel.y,272,3);
   title(friendJoined()?paperCopy.calicoArrived:ending?copy.allClear:copy.clear,180,r.titleY,30);
   text(friendJoined()?saved?paperCopy.calicoWelcome:catsCopy.saveFailed:catPersonalityCopy[companionCat].win[0],180,r.noteY,13,paperPalette.muted);
   catPortrait(friendJoined()?'calico':companionCat,r.cat);
   if(ending){text(words.end(levels.length),180,r.statsY,22);text(copy.total(totalScore(progress.bests)),180,r.statsY+34,20);}
   else {stat(copy.scoreLabel,String(s.score),84,r.statsY);stat(copy.bestComboLabel,`×${s.maxCombo}`,180,r.statsY);stat(copy.totalLabel,String(s.total),276,r.statsY);text(playWords.clearTime(formatRunTime(runElapsed)),180,r.timeY,15);}
  }
  if(screen==='stage-transition'){ctx.fillStyle='#f7eedac9';ctx.fillRect(0,0,360,layout.height);paperMount(ctx,host.art,{x:58,y:center-75,w:244,h:150});paperBundle(ctx,host.art,2,{x:151,y:center-52,w:58,h:50});text(wholeCopy.nextStage(game.state().level+1,wholeRun!.state().stageCount),180,center+42,23);}
  if(screen==='failure'||screen==='rule'){
   ctx.fillStyle='#422d207d';ctx.fillRect(0,0,360,layout.height);
   const failure=screen==='failure',r=failure?resultLayout(layout.height,layout.top,layout.bottom):undefined,n=notice();
   paperMount(ctx,host.art,r?.panel??n.panel,paperPalette.ochre);
   catPortrait(companionCat,r?.cat??n.art);
   text(failure?diff.failed:diff.ruleTitle,180,r?.titleY??n.titleY,24);
   text(failure?diff.failedDetail:diff.rule,180,r?r.statsY-22:n.noteY,13);
   const pending=failure?liveSnapshot(ledger.state().data)?.pendingReward:null;
   if(failure&&(continueOffer()||pending))text(!saved?diff.continueSaveFailed:pending?(pending.phase==='requested'?words.pendingContinue:diff.recoverDetail):continueOffer()==='emergency'?diff.emergencyDetail:diff.freeDetail,180,r!.statsY,12);
   if(screen==='rule')text(diff.ruleDetail,180,n.noteY+26,12);
  }
  if(screen==='pause'||assist){
   const r=pauseLayout(layout.height,layout.top,layout.bottom);ctx.fillStyle='#2f3c3270';ctx.fillRect(0,0,360,layout.height);paperMount(ctx,host.art,r.panel);
   ctx.fillStyle='#c89955';ctx.fillRect(r.panel.x+27,r.panel.y,28,7);ctx.fillRect(r.panel.x+r.panel.w-55,r.panel.y,28,7);
   text(assist?(assist.kind==='undo'?playWords.undoTitle:playWords.expandTitle):playWords.pauseTitle,180,r.titleY,26);
   catPortrait(companionCat,r.cat);
   if(assist){text(assist.kind==='undo'?playWords.undoDetail:playWords.expandDetail,180,r.timeY,13);if(assist.kind==='undo')text(playWords.undoLimit,180,r.timeY+23,12,paperPalette.muted);text(playWords.adPreview,180,r.timeY+45,11,paperPalette.muted);}
   else{text(trayActive()?formatCountdown(remainingTime()):formatRunTime(runElapsed),180,r.timeY+4,30);text(trayActive()?playWords.paused:playWords.time,180,r.timeY+30,12,paperPalette.muted);}
  }
  if(screen==='settings'||screen==='save-error'||screen==='storage-notice'||screen==='timeout'){
   const r=notice();ctx.fillStyle='#2f3c3270';ctx.fillRect(0,0,360,layout.height);paperMount(ctx,host.art,r.panel,screen==='timeout'?paperPalette.red:paperPalette.ochre);
   const label=screen==='timeout'?playWords.timeUp:screen==='settings'?words.settings:screen==='save-error'?words.saveFailed:words.storageUnsupported;
   text(label,180,r.titleY,26);
   if(screen==='timeout'){paperHourglass(ctx,{...r.art,h:r.art.h-40},0);text('00:00',180,r.noteY-26,26,paperPalette.red);text(playWords.timeUpNote,180,r.noteY+1,14);}
   else {catPortrait(companionCat,r.art);text(screen==='settings'?pages.soundNote:screen==='save-error'?words.saveRetryDetail:words.storagePreserved,180,r.noteY+3,12,paperPalette.muted);}
  }
  if(['cats','recruitment','recruitment-probability','recruitment-result','recruitment-pending','exchange','exchange-confirm','exchange-result'].includes(screen))drawCollection();
  if(screen==='featured'||screen==='daily-ticket')drawDaily();
  if(screen==='memorial')drawMemorial();
  for(const c of controls()){
   if(c.id.startsWith('level-')||c.id.startsWith('daily-level-')||c.id.startsWith('reward-')||c.id==='pet-cat'||c.id==='rack-expand'||c.id==='hint'&&trayActive()&&screen==='playing')continue;
   ctx.save();
   const clearLink=screen==='win'&&trayActive()&&['home','levels','replay'].includes(c.id),quiet=c.y===layout.header.y||clearLink||['scene-prev','scene-next'].includes(c.id)||screen==='recruitment'&&['exchange','recruitment-video','recruitment-probability'].includes(c.id)||c.id==='scene-use'&&c.disabled;
   if(!quiet&&!c.id.startsWith('scene-preview-'))paperButton(ctx,c,!!c.primary&&!c.disabled,host.art);
   text(c.label,c.x+c.w/2,c.id.startsWith('scene-preview-')?c.y+c.h-7:c.y+c.h/2+(c.primary?6:5),c.fontSize??(clearLink?14:c.primary?19:16),c.disabled?paperPalette.muted:c.primary?'#fffaf0':clearLink?paperPalette.muted:paperPalette.ink);ctx.restore();
  }
  ctx.restore();
 }
 function gameView(){const raw=game.state(),s=trayActive()?{...raw,score:trayBoard.score,combo:trayBoard.combo,maxCombo:trayBoard.maxCombo}:raw,w=!activeFeatured?wholeRun?.state():undefined;return {...s,...(w?{total:w.total,delta:w.delta,newRecord:w.delta>0}:{})};}
 function levelLabel(){if(activeFeatured)return dailyWords.inGame(activeFeatured.questionDate);if(mode?.definition.rulesPolicy==='tutorial-protected')return sampleCopy.label(mode.definition.id);const n=game.state().level+(wholeRun?.state().phase==='transition'?1:0);return wholeRun?(sampleMode?sampleCopy.stage(mode!.definition.id,n,wholeRun.state().stageCount):wholeCopy.stage(n,wholeRun.state().stageCount)):copy.level(n);}
 function state(){const s=gameView(),b=layout.board,data=ledger.state().data,{recruitmentData,companionCat:storedCompanion,dailyData:storedDaily,permanentData:storedPermanent,sceneDisplayData:storedScene,legacyUnmappedFields,...publicProgress}=progress;return {...s,elapsedMs:runElapsed,remainingMs:trayActive()?remainingTime():undefined,timeLimitMs:trayActive()?mainTimeLimitMs(s.level):undefined,timerRunning:screen==='playing'&&!assist&&!s.mistakes.completed,mainTray:trayActive()?{capacity:trayBoard.capacity,tray:trayBoard.tray,packed:trayBoard.packed,full:storageFull(trayBoard),canUndo:!!trayBoard.undo,assist:assist?.kind,notice:trayNotice,motion:trayMotion.state(gameTime),bestTime:trayData.bestTimes[s.level]}:undefined,whole:!activeFeatured?wholeRun?.state():undefined,recruitment:recruitment?.state(),permanent:permanent?JSON.parse(JSON.stringify({firstClears:permanent.firstClears,grants:permanent.grants})):undefined,collection:collectionView(),companionCat,daily:dailyView(),sceneDisplay:sceneView(),
  displayedCats:['home','playing','pause','timeout','failure','rule','stage-transition'].includes(screen)?[companionCat]:friendJoined()?['calico']:['win','end'].includes(screen)?[companionCat]:[],catPerformance:companionPerformance.view(catTime,host.reducedMotion),
  recruitmentResult:drawReply?{...drawReply,...(drawReply.request?{request:{...drawReply.request}}:{})}:undefined,levelLabel:levelLabel(),challengeId,snapshot:liveSnapshot(data),snapshotDiagnostic:{issue:snapshotIssue,writeBlocked,restored},gestures:gestures.state(),screen,tutorial,failure:{reason:failureReason,freeContinueAvailable:continueOffer()==='tutorial',continueSource:continueOffer(),resolution:challengeId?data.failures[challengeId]:undefined},progress:{...publicProgress,continueData:data,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}},storageSaved:saved&&(wholeRun?.state().saved??true),soundEnabled:progress.soundEnabled,viewport:{width,canvasHeight:height,...layout},layout:{boardX:(b.x+s.layout.boardX)*layout.unit,boardY:(b.y+s.layout.boardY)*layout.unit,boardScale:s.layout.boardScale*layout.unit},controls:controls()};}
 function useHint(){if(screen!=='playing'||!game.useHint()){if(trayActive())trayNotice=playWords.noHint;return false;}if(trayActive()&&trayData.current)trayData={...trayData,current:{...trayData.current,hint:game.state().hint.target}};companionPerformance.react(companionCat,'hint',catTime);persist();return true;}
 function resumePending(requestId:string){const s=store.pending[ledger.state().data.requests[requestId]?.challengeId];if(!s||s.pendingReward?.requestId!==requestId||writeBlocked)return false;if(activeFeatured){if(!persist())return false;leaveFeatured();}if(!restore(s))return false;persist();return saved;}
 resize(width,height);syncDaily();return {state,resize,pointerDown:gestures.down,pointerMove:gestures.move,pointerUp:gestures.up,pointerCancel:gestures.cancel,cancelGestures:gestures.cancelAll,activate,draw,pause,requestContinue,resolveContinue,useHint,resumePending,recruitment,selectCompanion,syncDaily};
}
