import {rooftopCraft,rooftopCrafts,type RooftopCraftId} from '../content/rooftop-crafts';
import {parseRooftopData,replayRooftopRun,rooftopRunBoard,type RooftopRun} from '../core/rooftop-crafts';
import {paperWorkNote,rooftopCopy as roofWords,windmillCopy as windmillWords} from '../copy';
import {nextWindmillPaper,parseWindmillData,WINDMILL_LEAVES,dailyCraftGoal,dailyCraftMeasure,completesDailyCraftGoal,windmillWeek,type WindmillData} from '../core/windmill';
import {drawWindmill} from './windmill';
import {campaignRounds,campaignSlotTarget,currentCampaignRevision} from '../content/campaign-rounds';
import sevenSlotTargets from '../content/seven-slot-targets.json';
import { levels as defaultLevels } from '../core/levels';
import {paperMainLevels} from '../content/paper-main';
import {trayMainLevels,before81TrayMainLevels,beforeOpeningTrayMainLevels,beforeVaseTrayMainLevels,beforeWindowTrayMainLevels,beforeDifficultyTrayMainLevels,beforeHardeningTrayMainLevels,beforeSixthRetuneTrayMainLevels,beforeCurveRetuneTrayMainLevels,beforeChapterTrayMainLevels,previousTrayMainLevels,baseTrayMainLevels,firstFortyTrayMainLevels,firstSixtyTrayMainLevels,firstEightyTrayMainLevels,firstEightyTrayMainLevelsWithEarlyKraft} from '../content/tray-main';
import {beforeClipLevel,roundsForRun,parseMainTray,formatRunTime,campaignTimeLimitMs,mainTimeLimitMs,formatCountdown,type MainTrayData,type MainTrayRun} from '../core/main-tray';
import {emptyStorageBoard,replayStorage,storageStep,storageFull,storageClear,storageAvailable,storageTakeSteps,storageTakeFits,storageShuffle,createStorageSolver,findRecovery,canPackInLastSlots,type StorageEvent,type StorageBoard} from '../core/storage-game';
import {createTrayMotion,lastSlotRescue,restingBundleSize,type PackCue} from './tray-motion';
import {catchLift,clearMoment,drawBundlePile,packedColors,pileRestBeforeClear,pileSettledAfter,type ClearMoment,type DeliveredBundle} from './bundle-pile';
import {clipFor,clipPairs,emptyColorCounts,kraftCovers,obstruction,type Level} from '../core/game';
import {paperPoint} from '../core/geometry';
import { createContinueLedger,type ContinueData,type ContinueSource,type ContinueResponse,type VideoAvailability } from '../core/continue-ledger';
import { inspectChallengeStore,contentVersion,withResolution,type ChallengeSnapshot,type ChallengeStore,type SnapshotIssue } from '../core/snapshot';
import { createWholeRun,parseWholeProgress,STAGE_TRANSITION_MS,type WholeProgress,type WholeEvent } from '../core/whole-run';
import { recordAddress,wholeRuleLevel,mainIdentity,sampleIdentity,canonicalContentIdentity,type WholeLevel } from '../core/content';
import { featuredPlaceholder } from '../core/content-catalog';
import {offerRelay,packedRelayTurn,relayBoard,replayRelay} from '../content/bundle-relay';
import {relayCopy as relayWords} from '../copy';
import {featuredTrayLevel,liftBoundary,replayFeaturedTray} from '../content/featured-tray';
import {emptyDailyData,parseDailyData,featuredQuestion,scheduledWindmillQuestion,tomorrowWindmillQuestion,scheduledFeaturedTrayQuestion,isFeaturedTrayQuestion,featuredRecordKey,queueCompletion,acceptCompletion,distinctCompleted,dailyTicketKey,settleDailyTickets,featuredDays,DAILY_TICKET_RULE,
 type DailyData,type FeaturedQuestion,type ServerAccept,type ServerAcceptance} from '../core/daily';
import { createRecruitmentLedger,emptyRecruitmentData,type RecruitmentData,type DrawReply } from '../core/recruitment';
import {DECORATIONS,preparePermanentData,queueMainClear,settlePermanentRewards,silverCatBackfillClear,legacyMainId,type PermanentData} from '../core/permanent-rewards';
import {SCENES,enterChapter,parseSceneDisplay,ownedDecorIds,sceneIsOpen,selectScene,toggleDecor,type SceneDisplayData} from '../core/scene-display';
import {paperChapterAt,paperChapterSize} from '../content/paper-chapters';
import { CAT_COLLECTION_V2 as catRules,PERMANENT_FIRST_RECRUITMENT_GRANT,disclosedPercentages,parseCompanionCat,type CatId } from '../core/cat-collection';
import {parseLonglineCats,recordLonglineAction,settleLonglineCats} from '../core/longline-cats';
import { createRecruitmentVideo,disabledRecruitmentVideo,type RecruitmentVideoHost } from '../core/recruitment-video';
import type { RewardedResult } from '../core/continue';
import type { Progress } from '../core/progress';
import { createGestures } from '../core/gestures';
import { totalScore } from '../core/records';
import { copy, productCopy as words, difficultyCopy as diff,wholeCopy,sampleCopy,blockedCopy,clipLesson,collectionCopy as catsCopy,dailyCopy as dailyWords,sceneCopy as sceneWords } from '../copy';
import { createGame,type BoardGuide } from './game';
import {drawOrangeMotion} from './orange-motion';
import {drawPaperCatCatch,paperCatContact,paperCatGrip,paperCatchAsset,paperCatchPoseEnd} from './orange-paper-catch';
import {drawPaperCutHome,homeOrangeGesture,homeCatTouchRect,homeRack,homeStartPaper} from './paper-cut-home';
import {drawHomeCompanionFrame,homeCompanionGesture} from './home-companions';
import {createRoomCatActions,drawRoomCatFrame,roomCatAtlas,type RoomCatTouch} from './room-cat-actions';
import {refreshCopy as fresh,mainPlayCopy as playWords,pageCopy as pages,clearCopy,longlineCopy,firstCraftCopy,roomPaperCopy,roomCatCopy,vaseCraftCopy} from '../copy';
import { paperPalette,paperRoom,paperRoomTile,paperPanel,paperButton,paperCat,paperTexture,paperCutPath,paperMaterial } from './paper';
import { createCatPerformance,catCatch,catCatchClips,catCatchSprite,catBundlePose,drawCatCatch,type CatMoment } from './cat-personality';
import {paperFont} from './typography';
import { catPersonalityCopy,paperCopy } from '../copy';
import { productLayout,trayPlayLayout,trayHomeLayout,resultLayout,clearLayout,pauseLayout,settingsLayout,assistLayout,bookLayout,recruitmentLayout,noticeLayout, type Rect } from './layout';
import type { ArtAssets, CanvasContext, GameAudio, MusicPlayback, MusicTrack } from './types';
import {paperMount,paperPaw,paperTicket,paperCraftStamp,paperInvitation,paperSprig,paperSpeech,paperSlip,paperModalCard,paperNavIcon,type PaperNavIcon} from './paper-ui';
import {paperBundle,storageRack,rackCellWidth} from './storage-art';
import {drawRelayTable,relayFooter,relayPickRect} from './relay-table';
import {paperKeepsake,hasKeepsakeArt,createRoomLight,drawRoomKeepsakes,drawRoomPropEffect,roomInteractions,roomPropCooldown,roomPropDuration} from './room-life';
import {drawRoomBackdrop,drawRoomThumb,drawRoomTint,roomBackdropImage,roomTone} from './room-backdrop';
import {drawCoasterWork,drawVaseWork,drawWindowPaperWork,windowPaperSteps} from './first-craft';
import {drawFirstCraftCat,drawMoonCat} from './craft-moments';
import {keepsakeCraft} from '../content/paper-keepsakes';
import {createRoomPaperLife,roomPaperTouch} from './room-paper-life';
const WINDOW_VASE=DECORATIONS.find(decor=>decor.id==='decor_c1_2')!;
const windowVaseCraft=keepsakeCraft(1,1);
const chapterMusic:readonly MusicTrack[]=['lazy','afternoon','living','balcony','tea'];
export type Screen='timeout'|'deadlock'|'recruitment-probability'|'home'|'levels'|'playing'|'pause'|'settings'|'win'|'end'|'failure'|'rule'|'save-error'|'storage-notice'|'stage-transition'|'cats'|'recruitment'|'recruitment-result'|'recruitment-pending'|'exchange'|'exchange-confirm'|'exchange-result'|'featured'|'daily-ticket'|'memorial'|'workbench'|'windmill';
export interface Control extends Rect {id:string;label:string;disabled?:boolean;primary?:boolean;fontSize?:number;pressed?:boolean;}
export interface ProductAssistAd {mode:'preview'|'rewarded';fallbackFreeOnUnavailable?:boolean;show(kind:'undo'|'expand'|'shuffle'):Promise<RewardedResult>;}
export interface ProductHost {art:ArtAssets;progress:Progress;save(progress:Progress):boolean;now():number;serverDay():string;serverAccept?:ServerAccept;random?():number;sound:GameAudio;music?:MusicPlayback;reducedMotion?:boolean;windmillTrial?:'craft'|'control';shareWithFriend?():void;assistAd?:ProductAssistAd;recruitmentVideo?:RecruitmentVideoHost;hideUnintegratedVideo?:boolean;showHealthAdvice?:boolean;createSurface?(width:number,height:number,sharp?:boolean):{image:unknown;ctx:CanvasContext;dpr?:number};}
export interface WholeMode {definition:WholeLevel;index:number;count:number;progress:WholeProgress;definitions?:WholeLevel[];}
export function createProduct(ctx:CanvasContext,host:ProductHost,levels:Level[]=defaultLevels,mode?:WholeMode){
 const sampleMode=mode?.definition.progressSlot===sampleIdentity.progressSlot;
 const mainMode=mode?mode.definition.progressSlot===mainIdentity.progressSlot:levels===defaultLevels||levels===paperMainLevels||levels===trayMainLevels;
 const trayMode=levels===trayMainLevels&&!mode;
 const windmillEnabled=trayMode&&host.windmillTrial==='craft';
 let relayPlaying:ReturnType<typeof relayBoard>|undefined;
 let relayChoice:0|1=0;
 let relayEntryTap:{x:number;y:number;at:number}|undefined;
 const relayUnlocked=()=>windmillEnabled&&!!recruitment?.relayUnlocked();
 const featuredTray=()=>!!relayPlaying||!!activeFeatured&&isFeaturedTrayQuestion(activeFeatured);
 const sideGame=()=>!!activeFeatured||!!relayPlaying;
 const trayActive=()=>trayMode||featuredTray();
 let trayData:MainTrayData=parseMainTray(undefined,levels),trayIssue:SnapshotIssue|undefined;
 const priorDecks=[firstFortyTrayMainLevels,firstSixtyTrayMainLevels,firstEightyTrayMainLevels,firstEightyTrayMainLevelsWithEarlyKraft];
 if(trayMode)try{trayData=parseMainTray(host.progress.mainTray,levels,previousTrayMainLevels,baseTrayMainLevels,...priorDecks);if(trayData.current&&Number(trayData.current.challengeId.slice(10))>host.progress.continueData.challengeSequence)throw Error('future-challenge');}catch{trayIssue='unsupported-save';}
 let trayGameLevels=levels;
 let clearedCampaign:MainTrayRun|undefined,clearDelta=0,campaignTotal=0;
 let highlight:ClearMoment|undefined;
 function campaignRun(){
  if(!trayMode||roofPlaying||sideGame())return;
  const run=trayData.current??clearedCampaign;
  return run?.roundIndex!==undefined?run:undefined;
 }
 function hasNextRound(run:MainTrayRun){
  return run.roundIndex!==undefined&&run.roundIndex+1<campaignRounds(run.level).length;
 }
 function advanceRound(run:MainTrayRun){
  const done=(run.roundIndex??0)+1,total=campaignRounds(run.level).length;
  roundToastText=playWords.nextRoundToast(done,total);roundToastAt=gameTime;host.sound.play('flip');
  const colors=packedColors(activeTrayLevel(run.level),trayBoard.removed);
  const next:MainTrayRun={...run,completedBundleColors:[...(run.completedBundleColors??[]),...colors].slice(-8),roundIndex:run.roundIndex!+1,completedScore:(run.completedScore??0)+trayBoard.score,
   completedPacks:(run.completedPacks??0)+trayBoard.packed,completedMaxCombo:Math.max(run.completedMaxCombo??0,trayBoard.maxCombo),
   completedPeakSlots:Math.max(run.completedPeakSlots??0,trayBoard.peakSlots??0),initialCapacity:trayBoard.capacity,
   events:[],hint:undefined,elapsedMs:runElapsed};
  setTrayRun(next);
  trayBoard=emptyStorageBoard(next.initialCapacity);
  restoreTrayBoard();firstOrangeRun=firstCalicoRun=false;firstGuideAfter=gameTime;
  companionPerformance.reset(companionCat,catTime);queuedPet=false;
  gestures.cancelAll();assist=undefined;lastFrame=host.now();persist();
 }

 let legacyClipRun:number|undefined;
 const dailyMainLevels=trayMode?[...previousTrayMainLevels,...levels.slice(previousTrayMainLevels.length)].map(beforeClipLevel):levels;
 let trayBoard=emptyStorageBoard(),runElapsed=0,assist:{kind:'undo'|'expand'|'shuffle';challengeId:string;events:number;steps:number}|undefined,trayNotice='';
 let shuffleCache:{board:StorageBoard;canShuffle:boolean}|undefined,shuffledAt=-Infinity;
 let deadlockExpansion=false;
 let inspecting:'past'|'present'|undefined,lastCanPack=false;
 let recovery:ReturnType<typeof describeRecovery>,review:ReturnType<typeof createReview>|undefined,resumedBoard:StorageBoard|undefined;
 const trayMotion=createTrayMotion(),traySolvers=new WeakMap<Level,ReturnType<typeof createStorageSolver>>();
 type Lesson={guide:BoardGuide;line?:string;match?:number;sealed?:string};
 let firstGuideAfter=0;
 let lessonCache:{board:StorageBoard;lesson?:Lesson}|undefined;
 let runRewardsBefore:{cats:CatId[];tickets:number;decor:string[]}|undefined,lastBundleColor:number|undefined,bundleAt=-Infinity,clearedAt=0,brokenComboAt=-Infinity;
 let previousClearTime:number|undefined,bundleNumber=0;
 let deliveredBundles:DeliveredBundle[]=[];
 const levelPageSize=paperChapterSize;
 let catPage=0,levelPage=0;
 let progress=host.progress,screen:Screen='home',settingsReturn:Screen='home',levelReturn:Screen='home';
 let rooftop=parseRooftopData(progress.rooftopData,progress.continueData.challengeSequence);
 let roofPlaying:RooftopRun|undefined;
 const currentLevel=progress.currentLevel;
 function roofOpen(){return trayMode&&highestMainLevel()>=100;}
 function roofCraftsOnDisplay(){
  return rooftopCrafts.every(craft=>rooftop.parts[craft.id]===3&&sceneDisplay.enabledDecorIds.includes(craft.decorId));
 }
 function roomOwned(){return [...(permanent?ownedDecorIds(permanent):[]),...rooftopCrafts.filter(craft=>rooftop.parts[craft.id]===3).map(craft=>craft.decorId)];}
 if(trayMode&&!trayIssue&&!trayData.current&&priorDecks.some(deck=>deck.length===currentLevel)&&progress.bests[currentLevel]!==undefined&&progress.unlockedLevel>currentLevel)
  progress={...progress,currentLevel:currentLevel+1};
 let featuredReturn:'home'|'daily-ticket'='home';
 let width=390,height=844,layout=productLayout(width,height),tutorial=false,saved=true;
 let lastMusicTrack:MusicTrack='lazy';
 let matSurface:ReturnType<NonNullable<ProductHost['createSurface']>>|undefined,matMaterial=host.art.images.materials,roomImage=host.art.images.environments,roomDetails=host.art.images.roomDetails,roomScene=1;
 let dioramaImage=roomBackdropImage(host.art,1),dioramaMode='';
 const companionPerformance=createCatPerformance();let performanceSession='',catTime=0,firstOrangeRun=false,firstCalicoRun=false,queuedPet=false;
 function syncCatPerformance(){
  const session=`${challengeId??'home'}:${companionCat}`;
  if(session===performanceSession)return;
  performanceSession=session;queuedPet=false;companionPerformance.reset(companionCat,catTime);
 }
 function holdingPaper(){
  const parcel=deliveredBundles.at(-1);
  return !host.reducedMotion&&(trayMotion.reach(gameTime)>0||!!parcel&&catTime-parcel.at<Math.max(paperCatchPoseEnd,parcel.hold));
 }
 function finishingPaper(){
  return storageClear(activeTrayLevel(game.state().level),trayBoard);
 }
 function petControl(r:Rect,id=companionCat):Control{
  return {...r,id:'pet-cat',label:paperCopy.pet(catRules.cats.find(cat=>cat.id===id)!.name)};
 }
 const roomLight=createRoomLight(host.createSurface),roomPaperLife=createRoomPaperLife(host.art,host.createSurface);
 let ambientTime=0,homeRackAt:number|undefined,lastDrawScreen='';
 let roomPropAt=-Infinity,roomPropScene=0,roomPropId='',roomFromHome=false,roomFromWin:typeof DECORATIONS[number]|undefined;
 const roomCatActions=createRoomCatActions();
 const roomPropLastUse=new Map<string,number>();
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
 let chapterArrival:SceneDisplayData|undefined,chapterToastAt=-Infinity,roundToastAt=-Infinity,roundToastText='',assistBusy=false;
 function assistNeedsAd(kind:'undo'|'expand'|'shuffle'){const run=trayRun();return host.assistAd?.mode==='rewarded'&&!(kind==='undo'&&!run?.usedUndo&&!run?.events.some(e=>e.kind==='undo'));}
 let daily=emptyDailyData(),dailyForSave:DailyData|undefined,dailyIssue:SnapshotIssue|undefined,activeFeatured:FeaturedQuestion|undefined,featuredPreview:FeaturedQuestion|undefined;
 let longline=parseLonglineCats(undefined),longlineIssue:SnapshotIssue|undefined;
 if(mainMode)try{longline=parseLonglineCats(progress.longlineCats);}catch{longlineIssue='unsupported-save';}
 let firstClearCalicoProgress=0;
 const calicoLevel=catRules.cats.find(cat=>cat.id==='calico')!.unlockMainLevel;
 function placedDecorCount(scene=sceneForSave??sceneDisplay){
  return Math.max(0,...SCENES.map(room=>DECORATIONS.filter(d=>d.chapterId===room.id&&scene.enabledDecorIds.includes(d.id)).length));
 }
 const acceptanceIntents=new Map<string,{reply:ServerAcceptance;taskUnlocked:boolean}>();
 if(mainMode){try{
  if(progress.dailyData!==undefined)daily=parseDailyData(progress.dailyData);
  if([...daily.pending.map(e=>e.challengeId),...daily.accepted.map(r=>r.event.challengeId),...(daily.active?[daily.active.challengeId]:[])].some(id=>Number(id.slice(10))>progress.continueData.challengeSequence))throw Error('invalid-daily-challenge');
  if(daily.relay?.run){
   const id=daily.relay.run.challengeId;
   if(Number(id.slice(10))>progress.continueData.challengeSequence||id===daily.active?.challengeId||id===trayData.current?.challengeId)throw Error('invalid-relay-challenge');
   replayRelay(daily.relay);
  }
  if(daily.active?.snapshot){const checked=inspectChallengeStore({version:1,current:daily.active.snapshot,pending:{}},featuredPlaceholder.stages.map(s=>s.level),progress.continueData);if(checked.issue)throw Error(checked.issue);}
  if(daily.active?.tray&&isFeaturedTrayQuestion(daily.active.question)){
   const level=featuredTrayLevel(daily.active.question);
   if(daily.active.tray.hint&&!level.ribbons.some(r=>r.id===daily.active!.tray!.hint))throw Error('invalid-featured-hint');
   replayFeaturedTray(daily.active.question,daily.active.tray);
  }
 }catch{dailyIssue='unsupported-save';}}
 let windmill=parseWindmillData(undefined,{}),windmillForSave:WindmillData|undefined,windmillIssue:SnapshotIssue|undefined;
 let windmillNotice='',windmillSpinAt=-Infinity;
 let weekCache:{data:DailyData;day:string;days:ReturnType<typeof windmillWeek>}|undefined;
 let featuredSchedule:{data:DailyData;day:string;question:FeaturedQuestion;preview?:string}|undefined;
 let featuredGoalResult:'won'|'missed'|'assisted'|undefined;
 let featuredGoalImproved=false;
 const craftGoalLabel=(goal:NonNullable<ReturnType<typeof dailyCraftGoal>>)=>goal.kind==='slots'?windmillWords.slotGoal(goal.limit):goal.kind==='firstPack'?windmillWords.firstPackGoal(goal.limit):windmillWords.secondPackGoal(goal.limit);
 const featuredGoal=()=>windmillEnabled&&activeFeatured?dailyCraftGoal(activeFeatured):undefined;
 let committedFeaturedRecords=daily.featuredRecords;
 let paperCache:{records:DailyData['featuredRecords'];craft:WindmillData;paper:ReturnType<typeof nextWindmillPaper>}|undefined;
 if(windmillEnabled)try{windmill=parseWindmillData(progress.windmillData,committedFeaturedRecords);}catch{windmillIssue='unsupported-save';}
 function windmillPaper(){
  if(!paperCache||paperCache.records!==committedFeaturedRecords||paperCache.craft!==windmill){
   paperCache={records:committedFeaturedRecords,craft:windmill,paper:nextWindmillPaper(windmill,committedFeaturedRecords)};
  }
  return paperCache.paper;
 }
 let companionCat:CatId='orange',companionForSave:CatId|undefined,collectionNotice='',probabilityMode:'normal'|'pity'='normal',drawReply:DrawReply|undefined,exchangeCat:CatId|undefined,exchangeRequestId:string|undefined,requestSerial=0;
 if(mainMode){try{recruitment=createRecruitmentLedger(progress.recruitmentData===undefined?emptyRecruitmentData(catRules):progress.recruitmentData,{
  random(){if(!host.random)throw Error('missing-recruitment-random');return host.random();},
  settle(data){
   const rewards=settlePermanentRewards(permanent!,data);permanentForSave=rewards.permanent;
   const next=settleDailyTickets(dailyForSave??daily,rewards.recruitment);dailyForSave=next.daily;
   return settleLonglineCats(next.recruitment,longline,featuredDays(next.daily),placedDecorCount());
  },
  save(data){try{return commitProgress(continueForSave??ledger.state().data,data);}finally{dailyForSave=undefined;permanentForSave=undefined;}},
 },catRules);companionCat=parseCompanionCat(progress.companionCat,recruitment.state().data.collection.ownedCats);
 permanent=preparePermanentData(progress,recruitment.state().data,definitions.map(d=>({permanentId:d.definition.id,mainLevel:d.levelId,recordKey:d.recordKey})));}catch{recruitmentIssue='unsupported-save';}}
 if(mainMode&&!recruitmentIssue){try{sceneDisplay=parseSceneDisplay(progress.sceneDisplayData,roomOwned());previewSceneId=sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1;}catch{sceneIssue='unsupported-save';}}
 const recruitmentVideo=recruitment?createRecruitmentVideo(recruitment,host.recruitmentVideo??disabledRecruitmentVideo):undefined;
 const loaded=inspectChallengeStore(progress.challengeState,levels,progress.continueData,definitions,wholeProgress),writeBlocked=!!(progress.loadIssue||trayIssue||wholeIssue||recruitmentIssue||dailyIssue||sceneIssue||longlineIssue||windmillIssue||loaded.issue);
 let store=loaded.store,snapshotIssue:SnapshotIssue|undefined=progress.loadIssue??trayIssue??wholeIssue??recruitmentIssue??dailyIssue??sceneIssue??longlineIssue??windmillIssue??loaded.issue,restored=false,exitTo:'home'|'levels'='home',exitReturn:Screen='pause';
 const versions=new Map(levels.map(l=>[l.id,contentVersion(l)]));
 const dailyIdentities=dailyMainLevels.map(level=>canonicalContentIdentity([{stageId:'stage-1',level}]));
 const previews=new WeakMap<Level,ReturnType<typeof createGame>>();
 saved=!writeBlocked;
 const failureReason='soft-failure' as const;
 const musicEnabled=()=>progress.musicEnabled??progress.soundEnabled;
 const volumeFor=(kind:'music'|'sound')=>progress[kind==='music'?'musicVolume':'soundVolume']??100;
 function applyAudioSettings(){
  host.sound.volume=volumeFor('sound')/100;
  host.sound.enabled=progress.soundEnabled;
  if(host.music){
   host.music.volume=volumeFor('music')/100;
   host.music.enabled=musicEnabled();
  }
 }
 applyAudioSettings();
 function trayRun():MainTrayRun|undefined{
  if(roofPlaying)return rooftop.run?{...rooftop.run,level:1,initialCapacity:7}:undefined;
  if(!featuredTray())return trayData.current??undefined;
  if(relayPlaying){
   const run=daily.relay?.run;
   return run?{level:1,initialCapacity:7,challengeId:run.challengeId,...run.tray}:undefined;
  }
  const active=daily.active;
  if(active?.tray)return {level:1,initialCapacity:7,challengeId:active.challengeId,...active.tray};
 }
 function setTrayRun(run:MainTrayRun,event?:StorageEvent){
  if(roofPlaying){
   const {events,elapsedMs,hint}=run;
   rooftop={...rooftop,run:{...roofPlaying,events,elapsedMs,hint}};
  }else if(featuredTray()){
   const {events,elapsedMs,hint}=run;
   if(relayPlaying){
    const relay=daily.relay!;
    daily={...daily,relay:{...relay,run:{...relay.run!,tray:{events,elapsedMs,hint}}}};
   }else daily={...daily,active:{...daily.active!,tray:{...daily.active!.tray,events,elapsedMs,hint}}};
  }else trayData={...trayData,current:run,expandedLevels:event?.kind==='expand'?[...trayData.expandedLevels,run.level]:trayData.expandedLevels};
 }
 function persist(){const run=trayRun();if(trayActive()&&run&&run.challengeId===challengeId)setTrayRun({...run,elapsedMs:runElapsed});return !activeFeatured&&wholeRun?.state().dirty?wholeRun.flush():ledger.flush();}
 function syncDaily(){
  if(writeBlocked||!recruitment||!host.serverAccept)return;
  for(const event of [...daily.pending]){
   let reply:ServerAcceptance;
   try{const intent=acceptanceIntents.get(event.eventId);reply=intent?.reply??host.serverAccept({...event});
    const threshold=DAILY_TICKET_RULE.unlocksAfterMainLevel;
    const taskUnlocked=intent?.taskUnlocked??(recruitment.state().data.firstRecruitmentTicketGranted||recruitment.state().pendingMainLevels.includes(threshold)
     ||permanent!.firstClears.some(c=>c.mainLevel===threshold&&permanent!.pendingClearKeys.includes(c.key)));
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
  const s=game.state();
  const mainLevel=activeFeatured&&isFeaturedTrayQuestion(activeFeatured)?featuredTrayLevel(activeFeatured).id:s.level;
  const stages=activeFeatured&&!featuredTray()?featuredPlaceholder.stages:mode&&!activeFeatured?mode.definition.stages:[{stageId:'stage-1',level:dailyMainLevels[mainLevel-1]??levels[mainLevel-1]}];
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
  highlight=undefined;
  const level=game.state().level,firstComplete=progress.bests[level]===undefined;
  if(trayActive()&&relayUnlocked())keepBundles();
  previousClearTime=trayActive()?trayData.bestTimes[level]:undefined;
  const run=trayData.current;
  if(run?.roundIndex!==undefined){
   const score=(run.completedScore??0)+trayBoard.score;
   clearDelta=Math.max(0,score-(progress.bests[level]??0));
   bests={...progress.bests,[level]:Math.max(score,progress.bests[level]??0)};
   clearedCampaign=run;campaignTotal=totalScore(bests);
  }
  if(trayActive()&&level>=6&&run&&run.initialCapacity===7&&!run.assisted&&(run.roundIndex!==undefined||activeTrayLevel(level)===levels[level-1])&&trayBoard.peakSlots&&run.events.every(e=>e.kind==='take'||e.kind==='blocked')){
   const previous=trayData.bestSevenSlots?.[level]??7;
   if(levels===trayMainLevels&&run.roundIndex===0)highlight=clearMoment(activeTrayLevel(level),trayBoard,run.events,campaignSlotTarget(level));
   trayData={...trayData,bestSevenSlots:{...trayData.bestSevenSlots,[level]:Math.min(previous,Math.max(run.completedPeakSlots??0,trayBoard.peakSlots))}};
  }
  if(trayActive())trayData={...trayData,current:null,expandedLevels:trayData.expandedLevels.filter(n=>n!==level),bestTimes:{...trayData.bestTimes,[level]:Math.min(trayData.bestTimes[level]??Infinity,runElapsed)}};
  progress={...progress,bests,currentLevel:Math.min(level+1,levels.length),unlockedLevel:Math.max(progress.unlockedLevel,Math.min(level+1,levels.length))};
  firstClearCalicoProgress=firstComplete&&level<calicoLevel&&!ownedCats().includes('calico')?Object.keys(bests).filter(n=>Number(n)<calicoLevel).length:0;
  if(tutorial){tutorial=false;game.setTutorial(false);}
  return saveCompletion({type:'level_completed',firstComplete},level);
 }
 function traySolver(level:Level){
  let solver=traySolvers.get(level);if(!solver){solver=createStorageSolver(level);traySolvers.set(level,solver);}
  return solver;
 }
 function baseTrayLevel(n:number){
  if(relayPlaying)return relayPlaying.level;
  if(roofPlaying)return rooftopRunBoard(roofPlaying);
  if(activeFeatured&&isFeaturedTrayQuestion(activeFeatured))return featuredTrayLevel(activeFeatured);
  const run=campaignRun();
  if(run?.level===n)return roundsForRun(run)[run.roundIndex!];
  const level=trayGameLevels[n-1];return legacyClipRun===n?beforeClipLevel(level):level;
 }
 function activeTrayLevel(n:number){return trayBoard.shuffledLevel??baseTrayLevel(n);}
 function canShuffle(){
  const run=trayRun();
  if(!run||run.usedShuffle||trayBoard.shuffledLevel)return false;
  if(screen==='playing')return activeTrayLevel(run.level).ribbons.length-trayBoard.removed.length>1;
  if(shuffleCache?.board!==trayBoard)shuffleCache={board:trayBoard,canShuffle:!!storageShuffle(activeTrayLevel(run.level),trayBoard)};
  return shuffleCache.canShuffle;
 }
 function fitsFullRack(id:string){
  const level=activeTrayLevel(game.state().level);
  return (!trayBoard.fullMatch&&!clipFor(level,id))||storageTakeFits(level,trayBoard,id);
 }
 function nextRollColor(level:Level,id:string|undefined){
  if(!id)return;
  const first=clipFor(level,id)?storageTakeSteps(level,trayBoard,id)[0].id:id;
  return level.ribbons.find(r=>r.id===first)?.color;
 }
 function trayRoute(capacity=trayBoard.capacity):string[]|null{
  return traySolver(activeTrayLevel(game.state().level)).solve(trayBoard.removed,capacity,!!trayBoard.fullMatch&&capacity===trayBoard.capacity);
 }
 function selectTrayPalette(run?:MainTrayData['current']){
  const next=run?.previousPalette?previousTrayMainLevels:run?.beforeOpening?beforeOpeningTrayMainLevels:
   run?.before81?before81TrayMainLevels:run?.beforeVase?beforeVaseTrayMainLevels:run?.beforeWindow?beforeWindowTrayMainLevels:
   run?.beforeDifficulty?beforeDifficultyTrayMainLevels:run?.beforeHardening?beforeHardeningTrayMainLevels:
   run?.beforeSixthRetune?beforeSixthRetuneTrayMainLevels:run?.beforeCurveRetune?beforeCurveRetuneTrayMainLevels:
   run?.beforeChapter?beforeChapterTrayMainLevels:levels;
  if(next===trayGameLevels)return;
  trayGameLevels=next;game=createActiveGame();game.resize(layout.board.w,layout.board.h,layout.unit);
 }
 function takenPaper(level:Level,before:StorageBoard,id:string){
  const r=level.ribbons.find(r=>r.id===id)!;
  const same=storageAvailable(level,before.removed).filter(p=>p.color===r.color&&p.id!==id&&!clipFor(level,p.id));
  const name=windmillWords.colors[r.color];
  if(same.length!==1)return playWords.chosenPaper(name);
  const other=same[0],a=paperPoint(r,r.length/2,r.width/2),b=paperPoint(other,other.length/2,other.width/2);
  const dx=a.x-b.x,dy=a.y-b.y;
  const side=Math.abs(dy)>=Math.abs(dx)?dy<0?playWords.above:playWords.below:dx<0?playWords.leftPaper:playWords.rightPaper;
  return playWords.chosenPaper(name,side);
 }
 function describeRecovery(level:Level){
  const solver=traySolver(level),undoable=findRecovery(level,trayBoard,solver);
  const point=undoable??(relayPlaying&&daily.relay&&trayBoard.packed?packedRelayTurn(daily.relay,solver):undefined);
  if(!point)return;
  const {steps,before,after}=point,taken=after.removed.slice(before.removed.length);
  const choice=taken.length===2?playWords.chosenClip:takenPaper(level,before,taken[0]);
  const free=after.capacity-after.tray.length;
  const reason=!undoable?relayWords.pastPack:!free?playWords.noRoom:canPackInLastSlots(level,after)===false?playWords.short(free):
   playWords.usedSlots(trayBoard.tray.length-after.tray.length);
  return {steps,before,taken,choice,reason,undoable:!!undoable};
 }
 function createReview(point:NonNullable<typeof recovery>){
  const level=activeTrayLevel(game.state().level);
  // 回看借用原盘的绘制和排版，不能重启在玩的盘或挪动它的入架队列。
  const view=createGame(ctx,{art:host.art,paperTap:true,boardPadding:10,sound:host.sound,now:()=>0,update(){}},[level]);
  view.start(0,traySnapshot(level,point.before));
  view.resize(layout.board.w,layout.board.h,layout.unit);
  const bundles=point.undoable?deliveredBundles:restingBundles(level,point.before);
  return {...point,view,rack:createTrayMotion(),bundles};
 }
 function checkTrayOutcome(){
  if(!trayRun())return;
  inspecting=undefined;review=undefined;recovery=undefined;
  const free=trayBoard.capacity-trayBoard.tray.length;
  if(free>1){screen='playing';return;}
  const level=activeTrayLevel(game.state().level),ready=storageAvailable(level,trayBoard.removed);
  if(free===1){
   const rack=trayBoard.tray.map(id=>level.ribbons.find(r=>r.id===id)!.color);
   lastCanPack=ready.some(r=>rack.filter(color=>color===r.color).length===2);
  }
  if(ready.some(ribbon=>storageTakeFits(level,trayBoard,ribbon.id))||free>0&&!ready.length){
   screen='playing';return;
  }
  deadlockExpansion=trayBoard.capacity===7&&trayRoute(8)!==null;
  if(campaignRun()||featuredTray())recovery=describeRecovery(level);
  gestures.cancelAll();screen='deadlock';
 }
 function trayLesson():Lesson|undefined{
  const run=trayData.current;if(roofPlaying||sideGame()||!run||(run.roundIndex??0)>0||progress.bests[run.level]!==undefined)return;
  const level=activeTrayLevel(run.level),clips=clipPairs(level);
  if(clips.length&&!trayBoard.removed.length&&gameTime<6000){
   const ready=game.state().available.includes(clips[0][0]);
   return {guide:{},line:clips.length>1?clipLesson.separate:ready?clipLesson.ready:clipLesson.locked};
  }
  if(run.level===15&&trayBoard.tray.length>=2&&trayBoard.tray.length<6){
   if(gameTime<firstGuideAfter+2200)return;
   if(lessonCache?.board===trayBoard)return lessonCache.lesson;
   lessonCache={board:trayBoard};
   const next=trayRoute()?.[0],opener=level.ribbons.find(r=>r.id===next);
   if(!opener)return;
   const removed=new Set(trayBoard.removed);
   const inRack=trayBoard.tray.map(id=>level.ribbons.find(r=>r.id===id)!.color);
   const third=level.ribbons.find(r=>{
    if(removed.has(r.id)||r.color===opener.color||inRack.filter(color=>color===r.color).length!==2)return false;
    const blocks=obstruction(level,r.id,removed);
    const blockers=new Set([...blocks.covered,...blocks.path]);
    return blockers.size===1&&blockers.has(opener);
   });
   if(third)lessonCache.lesson={guide:{},line:playWords.lessonTwoColors,match:third.color};
   return lessonCache.lesson;
  }
  if(run.level>9)return;
  if(run.level===1){
   if(trayBoard.packed)return;
   const ribbons=activeTrayLevel(1).ribbons;
   const match=ribbons.find(r=>r.id===trayBoard.tray[0])?.color;
   const landedPair=trayBoard.tray.length===2&&trayMotion.view(gameTime,trayBoard).tray.length===2;
   const target=landedPair||gameTime>=firstGuideAfter?trayRoute()?.[0]:undefined;
   return {guide:landedPair?{ring:target}:{head:target},match};
  }
  if(run.level===2&&gameTime<2400)return;
  if(run.level===7&&(trayBoard.packed||trayBoard.tray.length<2||trayMotion.view(gameTime,trayBoard).tray.length!==trayBoard.tray.length))return;
  if(lessonCache?.board===trayBoard)return lessonCache.lesson;
  lessonCache={board:trayBoard};
  const n=run.level,count=trayBoard.removed.length;
  const layer=n===2&&count===0,exit=n===4&&!level.liftAfterRoll,occupied=trayBoard.tray.length;
  if(n===7){
   // 只问桌上眼下能做的选择，既不读解法，也不指卷头。攒完还得留一格打包。
   const held=emptyColorCounts(),free=trayBoard.capacity-occupied;
   for(const id of trayBoard.tray)held[level.ribbons.find(r=>r.id===id)!.color]++;
   const ready=emptyColorCounts();
   for(const r of storageAvailable(level,trayBoard.removed))ready[r.color]++;
   if(!held.some((count,i)=>count===2&&ready[i]>0))return;
   if(held.filter(count=>count===2).length===3)lessonCache.lesson={guide:{},line:playWords.threePairs};
   else if(held.some((count,i)=>count<2&&2-count<free&&count+ready[i]>=2))lessonCache.lesson={guide:{},line:playWords.holdPair};
   return lessonCache.lesson;
  }
  if(n===5){
   const level=activeTrayLevel(n),ribbon=level.ribbons.find(r=>r.kraft);
   const covering=ribbon?kraftCovers(level,ribbon):[];
   const covers=covering.filter(r=>!trayBoard.removed.includes(r.id));
   if(covers?.length){
    const available=storageAvailable(level,trayBoard.removed);
    const safeCover=covers.find(r=>available.includes(r)&&traySolver(level).solve([...trayBoard.removed,r.id],trayBoard.capacity));
    const head=safeCover?.id??trayRoute()?.[0];
    lessonCache.lesson={guide:{head},line:playWords.kraftCovered,sealed:safeCover&&covers.length===covering.length?ribbon?.id:undefined};
    return lessonCache.lesson;
   }
  }
  const beforeFirstPack=trayBoard.packed===0;
  const match=n===9?occupied===trayBoard.capacity-1:n===8?occupied===trayBoard.capacity-1||(beforeFirstPack&&occupied>=5):
   beforeFirstPack&&(n===3||n===5&&occupied>=4);
  if(!layer&&!exit&&!match)return;
  const solver=traySolver(level);
  if(exit){
   const removed=new Set(trayBoard.removed),available=new Set(storageAvailable(level,trayBoard.removed).map(r=>r.id));
   for(const ribbon of level.ribbons){
    if(removed.has(ribbon.id))continue;
    const {covered,path}=obstruction(level,ribbon.id,removed);
    if(covered.length)continue;
    const opener=path.find(b=>available.has(b.id)&&solver.solve([...trayBoard.removed,b.id],trayBoard.capacity));
    if(!opener)continue;
    const guide={head:opener.id,path:ribbon.id};
    if(path.length===1){
     lessonCache.lesson={guide,line:playWords.lessonExitClear};
     break;
    }
    lessonCache.lesson??={guide,line:playWords.lessonExit};
   }
   return lessonCache.lesson;
  }
  const head=trayRoute()?.[0];if(!head)return;
  if(layer)lessonCache.lesson={guide:{head},line:playWords.lessonLayer};
  if(match){
   const color=level.ribbons.find(r=>r.id===head)!.color;
   if(trayBoard.tray.filter(id=>level.ribbons.find(r=>r.id===id)!.color===color).length===2)lessonCache.lesson={guide:{head:n>=8?undefined:head},line:playWords.lessonMatch,match:color};
  }
  return lessonCache.lesson;
 }
 function trayEvent(event:StorageEvent,steps?:ReturnType<typeof storageTakeSteps>,undoCount=1){
  const run=trayRun();if(!run)return false;
  if(event.kind==='shuffle'&&run.usedShuffle)return false;
  // 多步退回只落盘一次，沿用逐步事件重放，写失败时整次回滚。
  const events=[...run.events];
  let next=trayBoard;
  try{
   const base=baseTrayLevel(run.level);
   for(let i=0;i<(event.kind==='undo'?undoCount:1);i++){
    next=steps?.at(-1)?.board??storageStep(base,next,event);
    events.push(event);
   }
  }catch{return false;}
  const before=trayData,beforeDaily=daily,beforeRoof=rooftop,board=trayBoard,previousLongline=longline;
  setTrayRun({...run,...(['undo','expand','shuffle'].includes(event.kind)?{slotTarget:undefined,...(run.roundIndex!==undefined?{assisted:true as const}:{})}:{}),...(run.roundIndex!==undefined&&event.kind==='shuffle'?{usedShuffle:true as const}:{}),...(run.roundIndex!==undefined&&event.kind==='undo'?{usedUndo:true as const}:{}),events,elapsedMs:runElapsed},event);trayBoard=next;
  let prior=board;
  for(const after of steps?.map(step=>step.board)??[next]){
   if(after.packed>prior.packed)longline=recordLonglineAction(longline,lastSlotRescue(prior)?'last-slot-save':'pack');
   prior=after;
  }
  if(!persist()){trayData=before;daily=beforeDaily;rooftop=beforeRoof;trayBoard=board;longline=previousLongline;trayNotice=playWords.saveError;return false;}
  if(event.kind==='take'){
   firstGuideAfter=gameTime+1800;
   if(next.tray.length===next.capacity-1&&board.tray.length<next.capacity-1)host.sound.play('tension');
  }else trayMotion.breakStreak();
  trayNotice='';return true;
 }
 function soundPack(cue:PackCue){
  // 扎带单独走 E5、G5、C6。普通连击到顶后，连收仍听得出层次。
  host.sound.play('tie',cue.streak===1?3:cue.streak===2?4:6);
  if(cue.rescue)host.sound.play('rescue');
 }
 function acceptBundle(color:number,at:number,streak:number){
  bundleNumber++;lastBundleColor=color;bundleAt=at;
  const hold=bundleNumber===1&&(firstOrangeRun||firstCalicoRun)?540:300;
  deliveredBundles.push({color,at,hold,streak});
  if(deliveredBundles.length>8)deliveredBundles.shift();
  companionPerformance.react(companionCat,'catch',at);
 }
 function traySnapshot(level:Level,b:StorageBoard){
  return {remaining:level.ribbons.filter(p=>!b.removed.includes(p.id)).map(p=>p.id),opportunities:null,totalErrors:b.errors,
   continue:{used:false},hint:{used:false},score:b.score,combo:b.combo,maxCombo:b.maxCombo};
 }
 function restoreTrayBoard(){const r=trayRun()!;const b=trayBoard;const level=activeTrayLevel(r.level);if(!game.usesBoard(r.level-1,level)){game=createActiveGame();game.resize(layout.board.w,layout.board.h,layout.unit);}game.start(r.level-1,{...traySnapshot(level,b),hint:{used:!!r.hint||!!r.usedHint,target:r.hint}});tutorial=!roofPlaying&&!sideGame()&&r.level===1&&!(r.roundIndex??0)&&progress.bests[1]===undefined&&!b.removed.length;game.setTutorial(tutorial);trayMotion.clear();
  deliveredBundles=restingBundles(level,b);
  bundleNumber=(r.completedPacks??0)+b.packed;lastBundleColor=deliveredBundles.at(-1)?.color;bundleAt=-Infinity;
 }
 function restingBundles(level:Level,board:StorageBoard):DeliveredBundle[]{
  const colors=packedColors(level,board.removed);
  return [...(trayRun()?.completedBundleColors??[]),...colors].slice(-8).map(color=>({color,at:-Infinity,hold:0}));
 }
 function restoreTray(){campaignTotal=totalScore(progress.bests);clearDelta=0;const r=trayData.current!;selectTrayPalette(r);runRewardsBefore=rewardFacts();lastBundleColor=undefined;bundleAt=-Infinity;brokenComboAt=-Infinity;chapterToastAt=-Infinity;roundToastAt=-Infinity;roundToastText='';challengeId=r.challengeId;runElapsed=r.elapsedMs;gameTime=0;firstGuideAfter=0;legacyClipRun=r.beforeClip?r.level:undefined;const level=baseTrayLevel(r.level);trayBoard=replayStorage(level,r.events,r.initialCapacity);restoreTrayBoard();screen='playing';lastFrame=host.now();restored=true;firstOrangeRun=!(r.roundIndex??0)&&r.level===1&&companionCat==='orange'&&progress.bests[1]===undefined;performanceSession='';
  firstCalicoRun=!(r.roundIndex??0)&&r.level===calicoLevel+1&&companionCat==='calico'&&progress.bests[r.level]===undefined;
  if(storageClear(level,trayBoard)&&hasNextRound(r)){advanceRound(r);}else if(storageClear(level,trayBoard)){finishMain({...progress.bests,[r.level]:Math.max(progress.bests[r.level]??0,trayBoard.score)});screen='win';}else if(runElapsed>=trayTimeLimit(r.level)){runElapsed=trayTimeLimit(r.level);screen='timeout';}else checkTrayOutcome();
 }
 function createPaperLayer(){
  // 屏幕和纸面共用像素密度。向外对齐到整像素，切换实时绘制时卷口不会左右跳动。
  const b=layout.board,u=layout.unit,w=b.w*u+1,h=b.h*u+1;
  if(!host.createSurface||Math.ceil(w*2)*Math.ceil(h*2)>1024*1024)return; // 两端 DPR 均不超过 2，超出 4 MiB 直接绘制。
  const {image,ctx:pen,dpr=1}=host.createSurface(w,h,true);
  const dot=u*dpr,x=Math.floor(b.x*dot)/dot-b.x,y=Math.floor(b.y*dot)/dot-b.y;
  pen.scale(u,u);pen.translate(-x,-y);
  return {image,ctx:pen,x,y,w:Math.ceil(w*dpr)/dot,h:Math.ceil(h*dpr)/dot};
 }
 function createActiveGame():ReturnType<typeof createGame>{return createGame(ctx,{createPaperLayer:trayActive()&&host.createSurface?createPaperLayer:undefined,paperTap:trayActive()||!!activeFeatured,boardPadding:trayActive()?10:undefined,ruleLevel:trayActive()?1:undefined,canInput:()=>!trayActive()||!assist&&(!storageFull(trayBoard)||!!trayBoard.fullMatch),chooseHint:trayActive()?()=>trayRoute()?.[0]:undefined,
 rollRhythm:trayActive()?trayMotion:undefined,
 canFit:trayActive()?fitsFullRack:undefined,
 onMove:trayActive()?(id,legal)=>{
  const before=trayBoard,s=game.state(),level=activeTrayLevel(s.level);
  if(!legal){if(!trayEvent({kind:'blocked',id}))return false;if(before.combo)brokenComboAt=gameTime;return true;}
  const steps=storageTakeSteps(level,before,id);
  if(!trayEvent({kind:'take',id},steps))return false;
  trayMotion.tap(gameTime);
  tutorial=false;game.setTutorial(false);
  let prior=before,instant:PackCue|undefined;
  for(const step of steps){
   if(host.reducedMotion){
    const cue=trayMotion.instantTake(level,step.id,prior,step.board,gameTime);
    if(cue){
     instant=instant?.rescue?{...cue,rescue:true}:cue;
     acceptBundle(level.ribbons.find(r=>r.id===step.id)!.color,catTime,cue.streak);
    }
   }else trayMotion.take(level,step.id,prior,step.board,layout.board,s.layout,gameTime);
   prior=step.board;
  }
  // 整夹同时入架时只响一次，避免两段扎带音叠加。
  if(instant)soundPack(instant);
  else if(host.reducedMotion)host.sound.play('landing');
  return true;
 }:undefined,art:host.art,records:activeFeatured?{1:daily.featuredRecords[featuredRecordKey(activeFeatured)]??0}:progress.bests,now:()=>gameTime,sound:host.sound,reducedMotion:host.reducedMotion,update(){},staged:!activeFeatured&&wholeRun?{ruleLevel:wholeRuleLevel(mode!.definition),onStageComplete(index){
  const s=game.state(),m=s.mistakes;
  if(wholeRun.completeStage(challengeId!,index,{score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:m.errors,opportunities:m.remaining,continueUsed:m.continueUsed})&&wholeRun.state().phase==='transition'){gestures.cancelAll();screen='stage-transition';transitionAt=gameTime+STAGE_TRANSITION_MS;}
 } }:undefined,onComplete:bests=>{
  if(relayPlaying)return finishRelay();
  if(roofPlaying)return finishRoofPart();
  if(activeFeatured)return finishFeatured(featuredTray()?trayBoard.score:bests[1]);
  if(trayMode&&trayData.current&&hasNextRound(trayData.current))return true;
  return finishMain(bests);
 }},roofPlaying||relayPlaying?[activeTrayLevel(1)]:activeFeatured?isFeaturedTrayQuestion(activeFeatured)?[activeTrayLevel(1)]:featuredPlaceholder.stages.map(s=>s.level):trayGameLevels.map((level,i)=>trayActive()&&trayData.current?.level===i+1?activeTrayLevel(i+1):level));}
 function keepBundles(won=false){
  const colors=packedColors(activeTrayLevel(game.state().level),trayBoard.removed);
  daily={...daily,relay:offerRelay(daily.relay,colors,won)};
 }
 function finishRelay(){
  if(daily.relay?.run){keepBundles(true);relayChoice=0;}
  return persist();
 }
 function finishFeatured(score:number){
  if(relayUnlocked())keepBundles();
  const key=featuredRecordKey(activeFeatured!);
  const goal=featuredGoal(),events=daily.active?.tray?.events;
  let bests=daily.featuredCraftBests;
  if(goal&&events){
   featuredGoalResult=completesDailyCraftGoal(goal,trayBoard,events)?'won':events.some(event=>event.kind!=='take'&&event.kind!=='blocked')?'assisted':'missed';
   const measure=dailyCraftMeasure(goal,trayBoard),before=bests?.[key];
   if(featuredGoalResult!=='assisted'&&measure!==undefined&&measure<(before??Infinity)){
    bests={...bests,[key]:measure};
    featuredGoalImproved=before!==undefined;
   }
  }
  const goals=featuredGoalResult==='won'?{...daily.featuredCraftGoals,[key]:true as const}:daily.featuredCraftGoals;
  daily={...daily,...(goals?{featuredCraftGoals:goals}:{}),...(bests?{featuredCraftBests:bests}:{}),featuredRecords:{...daily.featuredRecords,[key]:Math.max(daily.featuredRecords[key]??0,score)},active:null};
  enqueueCompletion();const result=persist();if(result)syncDaily();return result;
 }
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
  if(activeFeatured&&!featuredTray()&&nextDaily.active)nextDaily={...nextDaily,active:{...nextDaily.active,snapshot:liveSnapshot(continueData)}};
  const arrival=activeFeatured?undefined:chapterArrival;
  const nextScene=sceneForSave??arrival??sceneDisplay;
  const challengeState=projectStore(continueData),next={...progress,challengeState,continueData,...(trayMode?{mainTray:trayData,...(rooftop.selected?{rooftopData:rooftop}:{})}:{}),...(windmillForSave?{windmillData:windmillForSave}:{}),...(wholeRun?{wholeProgress:wholeRun.state().progress}:{}),...(recruitmentData?{recruitmentData,companionCat:selected,dailyData:nextDaily,permanentData:permanentForSave,sceneDisplayData:nextScene,longlineCats:longline}:{}),freeContinueUsed:progress.freeContinueUsed||continueData.tutorial.claimed,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}};
  try{saved=host.save(next);}catch{saved=false;}snapshotIssue=saved?undefined:'write-failed';
  if(saved){
   if(arrival&&nextScene===arrival&&nextScene.selectedSceneId!==sceneDisplay.selectedSceneId)chapterToastAt=gameTime;
   if(arrival)chapterArrival=undefined;
   progress=next;store=challengeState;companionCat=selected;daily=nextDaily;committedFeaturedRecords=nextDaily.featuredRecords;sceneDisplay=nextScene;if(permanentForSave)permanent=permanentForSave;
  }
  return saved;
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
  gestures.cancelAll();width=w;height=h;layout=productLayout(w,h,top,bottom);if(trayActive())layout.board=trayPlayLayout(layout.height,layout.top,layout.bottom).board;matSurface=undefined;game.resize(layout.board.w,layout.board.h,layout.unit);
  review?.view.resize(layout.board.w,layout.board.h,layout.unit);return true;
 }
 function todaysFeatured(day=host.serverDay()){
  if(!featuredSchedule||featuredSchedule.data!==daily||featuredSchedule.day!==day){
   const question=!trayMode?featuredQuestion(day):host.windmillTrial?scheduledWindmillQuestion(daily,day):scheduledFeaturedTrayQuestion(daily,day);
   featuredSchedule={data:daily,day,question};
  }
  return featuredSchedule.question;
 }
 function windmillTodayDone(){return committedFeaturedRecords[featuredRecordKey(todaysFeatured())]!==undefined;}
 function nextCraftPreview(){
  // 跨夜补完旧盘时先接今天的题。预告只读题表，不提前开盘或创建存档。
  const today=todaysFeatured(),schedule=featuredSchedule!;
  if(schedule.preview!==undefined)return schedule.preview;
  const tomorrow=committedFeaturedRecords[featuredRecordKey(today)]!==undefined;
  const question=tomorrow?tomorrowWindmillQuestion(daily,schedule.day):today;
  if(!question||!isFeaturedTrayQuestion(question))return;
  const goal=dailyCraftGoal(question);
  if(!goal)return;
  const level=featuredTrayLevel(question),opening=new Map<number,number>();
  for(const {color} of storageAvailable(level,[]))opening.set(color,(opening.get(color)??0)+1);
  schedule.preview=windmillWords.preview(tomorrow,clipPairs(level).length>0,[...opening.values()],craftGoalLabel(goal));
  return schedule.preview;
 }
 function windmillGoalDone(){return windmill.placed&&daily.featuredCraftGoals?.[featuredRecordKey(todaysFeatured())]===true;}
 function allLeavesPasted(){return windmill.leaves.length===WINDMILL_LEAVES;}
 // 题日清盘就已拿到叶片，未选色时也不能再许诺一次。
 function leafEarned({questionDate}:FeaturedQuestion){
  return windmillPaper()?.day===questionDate||windmill.leaves.some(leaf=>leaf.day===questionDate);
 }
 function dailyRoundLabel(question:FeaturedQuestion){
  if(!windmillEnabled)return dailyWords.featured;
  if(allLeavesPasted())return windmillWords.dailyChallenge;
  if(leafEarned(question))return windmillWords.replayTitle;
  return windmillWords.leaf(windmill.leaves.length+1);
 }
 function dailyEntryLabel(){
  if(windmillPaper())return windmillWords.paperReady;
  if(allLeavesPasted()&&!windmill.placed)return windmillWords.place;
  if(resumableFeatured())return windmillWords.resume;
  if(windmillGoalDone())return windmillWords.todayDone;
  if(windmill.placed)return windmillTodayDone()?windmillWords.tryGoal:windmillWords.dailyChallenge;
  if(windmillTodayDone())return windmillWords.replay;
  return windmill.leaves.length?windmillWords.entryProgress(windmill.leaves.length):windmillWords.entry;
 }
 function saveWindmill(candidate:WindmillData){
  windmillForSave=candidate;
  try{
   if(!persist()){windmillNotice=windmillWords.saveError;return false;}
   windmill=candidate;windmillNotice='';return true;
  }finally{windmillForSave=undefined;}
 }
 function resumableFeatured(){
  const active=daily.active;
  if(!active)return;
  if(!trayMode)return active.snapshot?active:undefined;
  if(active.tray&&isFeaturedTrayQuestion(active.question)&&active.question.questionDate===host.serverDay())return active;
 }
 function openFeatured(){if(writeBlocked){screen='storage-notice';return;}featuredReturn=screen==='daily-ticket'?'daily-ticket':'home';featuredPreview=resumableFeatured()?.question??todaysFeatured();screen='featured';}
 function enterSideTray(id:string,elapsedMs:number,board:StorageBoard,resume:boolean){
  challengeId=id;gameTime=0;runElapsed=elapsedMs;firstGuideAfter=0;shuffledAt=bundleAt=brokenComboAt=-Infinity;
  assist=undefined;trayNotice='';deliveredBundles=[];lastBundleColor=undefined;bundleNumber=0;performanceSession='';
  firstOrangeRun=firstCalicoRun=false;runRewardsBefore=undefined;previousClearTime=undefined;
  trayBoard=board;
  game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);
  restoreTrayBoard();screen='playing';lastFrame=host.now();restored=resume;
  if(storageClear(activeTrayLevel(1),board)){
   if(relayPlaying)finishRelay();else finishFeatured(board.score);
   screen='win';
  }else if(runElapsed>=trayTimeLimit(1))screen='timeout';
  else checkTrayOutcome();
 }
 function startRelay(retry=false){
  const offer=daily.relay;
  if(!offer||writeBlocked||!relayUnlocked())return;
  if(!offer.run){
   if(retry||!recruitment!.state().data.collection.freeTickets)return;
   const id=ledger.newChallenge();
   if(!saved){collectionNotice=playWords.saveError;return;}
   // 扣券和开局凭据必须在同一份存档中写成，写失败仍留在选包页。
   dailyForSave={...daily,relay:{...offer,run:{choice:relayChoice,challengeId:id,tray:{events:[],elapsedMs:0}}}};
   try{
    if(!recruitment!.startRelay()){collectionNotice=playWords.saveError;return;}
   }finally{dailyForSave=undefined;}
  }else if(retry){
   dailyForSave={...daily,relay:{...offer,run:{...offer.run,tray:{events:[],elapsedMs:0}}}};
   if(!ledger.flush()){trayNotice=playWords.saveError;return;}
  }
  const run=daily.relay!.run!;
  const replay=replayRelay(daily.relay!);
  relayPlaying=replay;featuredGoalResult=undefined;featuredGoalImproved=false;
  enterSideTray(run.challengeId,run.tray.elapsedMs,replay.board,!!offer.run&&!retry);
 }
 function startFeatured(retry=false){
  if(writeBlocked)return;
  featuredGoalResult=undefined;
  featuredGoalImproved=false;
  const resume=retry?undefined:resumableFeatured(),id=resume?.challengeId??ledger.newChallenge();
  activeFeatured=resume?.question??todaysFeatured();featuredPreview=activeFeatured;
  if(isFeaturedTrayQuestion(activeFeatured)){
   const previous=resume?.tray??{events:[],elapsedMs:0};
   const tray={...previous,liftFromEvent:liftBoundary(activeFeatured,previous)};
   daily={...daily,active:{question:activeFeatured,challengeId:id,snapshot:null,tray}};
   enterSideTray(id,tray.elapsedMs,replayFeaturedTray(activeFeatured,tray),!!resume);
   persist();return;
  }
  firstOrangeRun=firstCalicoRun=false;runRewardsBefore=undefined;previousClearTime=undefined;
  game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);tutorial=false;gameTime=0;transitionAt=Infinity;
  if(resume?.snapshot){restore(resume.snapshot);return;}
  challengeId=id;daily={...daily,active:{question:activeFeatured,challengeId,snapshot:null}};
  game.start(0);screen='playing';restored=false;lastFrame=host.now();persist();
 }
 function finishRoofPart(){
  const run=roofPlaying!;
  if(!rooftop.run||rooftop.run.challengeId!==run.challengeId)return saved;
  const before=rooftop;
  rooftop={...rooftop,parts:{...rooftop.parts,[run.craft]:run.step+1},run:undefined};
  if(!persist()){rooftop=before;return false;}
  return true;
 }
 function startRoofPart(craft:RooftopCraftId,retry=false){
  if(writeBlocked||!roofOpen()||rooftop.parts[craft]>=3)return;
  const resume=!retry&&rooftop.run?.craft===craft?rooftop.run:undefined;
  const run=resume??{craft,step:rooftop.parts[craft],challengeId:ledger.newChallenge(),events:[],elapsedMs:0,liftFromEvent:0,colorVersion:2 as const};
  const before=rooftop;
  rooftop={...rooftop,selected:craft,run};roofPlaying=run;
  challengeId=run.challengeId;runElapsed=run.elapsedMs;gameTime=0;firstGuideAfter=0;
  firstOrangeRun=firstCalicoRun=false;runRewardsBefore=undefined;previousClearTime=undefined;queuedPet=false;
  shuffledAt=brokenComboAt=-Infinity;assist=undefined;trayNotice='';
  const level=baseTrayLevel(1);
  trayBoard=replayRooftopRun(run);
  restoreTrayBoard();screen='playing';lastFrame=host.now();restored=!!resume;
  if(!persist()){rooftop=before;leaveRoof('workbench');return;}
  if(storageClear(level,trayBoard)){finishRoofPart();screen='win';clearedAt=catTime;}
  else if(runElapsed>=trayTimeLimit(1))screen='timeout';
  else checkTrayOutcome();
 }
 function leaveRoof(destination:'home'|'workbench'|'memorial'){
  roofPlaying=undefined;challengeId=undefined;roundToastAt=-Infinity;roundToastText='';trayBoard=emptyStorageBoard();trayMotion.clear();assist=undefined;
  game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);
  if(destination==='memorial'){previewSceneId=6;roomFromWin=undefined;roomFromHome=true;roomCatActions.reset(ambientTime);}
  screen=destination;
 }
 function placeRooftop(craft:RooftopCraftId){
  const id=rooftopCraft(craft).decorId;
  if(!sceneDisplay.enabledDecorIds.includes(id)&&!saveScene(toggleDecor(sceneDisplay,id,roomOwned(),highestMainLevel())))return;
  leaveRoof('memorial');
 }
 function leaveFeatured(){
  relayPlaying=undefined;
  activeFeatured=undefined;featuredPreview=undefined;challengeId=undefined;roundToastAt=-Infinity;roundToastText='';trayBoard=emptyStorageBoard();trayMotion.clear();assist=undefined;
  game=createActiveGame();resize(width,height,layout.top*layout.unit,layout.bottom*layout.unit);screen='home';
 }
 function start(n:number,slotTarget?:number){firstOrangeRun=n===1&&companionCat==='orange'&&progress.bests[1]===undefined;runRewardsBefore=rewardFacts();lastBundleColor=undefined;bundleAt=-Infinity;brokenComboAt=-Infinity;if(activeFeatured){startFeatured(true);return;}if(wholeRun){if(writeBlocked){screen='storage-notice';return;}challengeId=ledger.newChallenge();wholeRun.start(challengeId);game.start(0);tutorial=mode!.definition.rulesPolicy==='tutorial-protected'&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};game.setTutorial(tutorial);screen='playing';restored=false;gameTime=0;transitionAt=Infinity;lastFrame=host.now();persist();return;}if(n<1||n>progress.unlockedLevel||n>levels.length)return;progress={...progress,currentLevel:n};tutorial=n===1&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};const rule=!trayActive()&&n>=4&&!progress.mistakeRuleSeen;
  if(trayActive()){
   if(writeBlocked){screen='storage-notice';return;}
   chapterToastAt=-Infinity;roundToastAt=-Infinity;roundToastText='';
   const arrival=trayData.current?.level===n?chapterArrival:
    progress.bests[n]===undefined?enterChapter(sceneDisplay,n,highestMainLevel()):undefined;
   chapterArrival=undefined;
   firstCalicoRun=n===calicoLevel+1&&companionCat==='calico'&&progress.bests[n]===undefined;
   clearedCampaign=undefined;clearDelta=0;campaignTotal=totalScore(progress.bests);legacyClipRun=undefined;
   trayBoard=emptyStorageBoard();deliveredBundles=[];bundleNumber=0;selectTrayPalette();challengeId=ledger.newChallenge();runElapsed=0;gameTime=0;firstGuideAfter=0;shuffledAt=-Infinity;
   if(!trayData.multiRoundRecords)trayData={...trayData,multiRoundRecords:true,bestTimes:{},bestSevenSlots:{}};
   trayData={...trayData,expandedLevels:trayData.expandedLevels.filter(level=>level!==n),current:{level:n,challengeId,roundIndex:0,campaignPalette:currentCampaignRevision(n),initialCapacity:7,...(slotTarget?{slotTarget}:{}),events:[],elapsedMs:0}};
   game=createActiveGame();game.resize(layout.board.w,layout.board.h,layout.unit);
   assist=undefined;trayMotion.clear();trayNotice='';game.start(n-1);game.setTutorial(tutorial);screen='playing';restored=false;lastFrame=host.now();
   chapterArrival=arrival;persist();return;
  }
  if(writeBlocked){screen='storage-notice';return;}
  if(rule)progress={...progress,mistakeRuleSeen:true};
  challengeId=ledger.newChallenge();game.start(n-1);game.setTutorial(tutorial);screen=rule?'rule':'playing';restored=false;lastFrame=host.now();persist();}
 function restore(s:ChallengeSnapshot){
  if(writeBlocked){screen='storage-notice';return false;}
  if(s.whole&&s.whole.recordKey!==wholeRun?.state().address.key)return false;
  challengeId=s.challengeId;gameTime=0;tutorial=false;
  // 继续原挑战也会重置游戏时钟；陪伴招呼不能沿用换猫前的时间戳。
  performanceSession='';
  if(s.whole){wholeRun!.restore(s.challengeId,s.stageIndex,s.whole);game.start(s.stageIndex,s);}else game.start(activeFeatured?0:levels.findIndex(l=>l.id===s.levelId),s);
  game.setTutorial(false);screen=s.status==='transition'?'stage-transition':s.status==='completed'?'win':s.status==='playing'?'playing':'failure';transitionAt=screen==='stage-transition'?STAGE_TRANSITION_MS:Infinity;restored=true;lastFrame=host.now();return true;
 }
 function openLevel(n:number){if(trayActive()){if(writeBlocked){screen='storage-notice';return;}if(trayData.current?.level===n)restoreTray();else start(n);return;}if(wholeRun){if(store.current?.whole?.recordKey===wholeRun.state().address.key)restore(store.current);else start(1);return;}if(writeBlocked){screen='storage-notice';return;}if(store.current?.levelId===levels[n-1]?.id)restore(store.current);else start(n);}
 function saveExit(destination:'home'|'levels'){exitTo=destination;const from=screen==='save-error'?exitReturn:screen;persist();if(!saved){exitReturn=from;screen='save-error';return;}if(roofPlaying){leaveRoof('workbench');return;}if(sideGame()){leaveFeatured();return;}if(destination==='levels')levelReturn=from;screen=destination;}
 function fail(){
  gestures.cancelAll();
  screen='failure';ledger.fail(challengeId!);
 }
 function continueOffer(){return challengeId&&game.state().mistakes.canContinue?ledger.offer(challengeId):undefined;}
 function requestContinue(source:ContinueSource,checkVideo?:()=>VideoAvailability){if(screen!=='failure'||!challengeId||!game.state().mistakes.canContinue)return;return ledger.begin(challengeId,source,checkVideo);}
 function resumeFailure(){const source=continueOffer();if(!source)return;const receipt=ledger.state().data.failures[challengeId!]?.redemptionRequestId;if(receipt){ledger.retry(receipt);return;}const attempt=requestContinue(source);if(attempt?.saved)ledger.resolve({...attempt.request,result:'rewarded'});}
 // 回调必须携带原请求/挑战身份；真实广告仍不可用，界面不提供视频入口。
 function resolveContinue(response:ContinueResponse){return ledger.resolve(response);}

 function pause(){trayMotion.rest();advanceClock(host.now());gestures.cancelAll();assist=undefined;if(screen==='playing'||screen==='stage-transition'){pauseReturn=screen;screen='pause';lastFrame=host.now();}if(challengeId)persist();}
 function ownedCats(){return recruitment?.state().data.collection.ownedCats??['orange'] as CatId[];}
 function rewardFacts(){return {cats:[...ownedCats()],tickets:recruitment?.state().data.collection.freeTickets??0,decor:permanent?ownedDecorIds(permanent):[]};}
 function clearRewards(){
  const current=rewardFacts(),before=runRewardsBefore??current,highest=highestMainLevel();
  const cat=current.cats.find(id=>!before.cats.includes(id)),level=game.state().level,decor=DECORATIONS.find(d=>d.mainLevel===level&&current.decor.includes(d.id)&&!before.decor.includes(d.id))??DECORATIONS.find(d=>current.decor.includes(d.id)&&!before.decor.includes(d.id)&&d.chapterId===paperChapterAt(level));
  const earnedTickets=Math.max(0,current.tickets-before.tickets);
  const tickets=earnedTickets&&(relayUnlocked()||recruitment?.pool().canDraw)?earnedTickets:0;
  const goals=[...DECORATIONS.filter(d=>d.mainLevel<=levels.length).map(d=>({level:d.mainLevel,name:keepsakeCraft(d.chapterId,d.slotIndex-1).name,kind:'decor' as const,index:d.slotIndex-1,scene:d.chapterId})),
   ...(!recruitment?.state().data.firstRecruitmentTicketGranted?[{level:PERMANENT_FIRST_RECRUITMENT_GRANT.onMainFirstClear,name:clearCopy.ticketGoal,kind:'ticket' as const,index:0}]:[])].sort((a,b)=>a.level-b.level);
  const goal=goals.find(g=>g.level>highest);
  const coasterWork=goal?.kind==='decor'&&goal.scene===1&&goal.index===0&&highest>0?highest:0;
  const vaseWork=highest>=5&&highest<WINDOW_VASE.mainLevel?highest:0;
  const remaining=goal?goal.level-highest:0;
  const lateWork=goal?.kind==='decor'&&goal.scene>1&&remaining>=1&&remaining<=4?
   {step:5-remaining,scene:goal.scene,slot:goal.index,...keepsakeCraft(goal.scene,goal.index)}:undefined;
  const windowWork=!decor&&highest===game.state().level&&goal?.kind==='decor'&&goal.scene===1&&goal.index>=2&&remaining<=4?
   {name:goal.name,slot:goal.index,step:5-remaining}:undefined;
  const windowCraft=decor?.chapterId===1?decor:undefined;
  return {cat,decor,tickets,goal,coasterWork,vaseWork,windowWork,windowCraft,lateWork,remaining,placed:!!decor&&sceneDisplay.enabledDecorIds.includes(decor.id)};
 }
 function rewardPlaceLabel(reward:ReturnType<typeof clearRewards>){
  if(!reward.placed)return clearCopy.place;
  if(reward.windowCraft?.id===WINDOW_VASE.id)return vaseCraftCopy.visit;
  if(reward.windowCraft?.slotIndex===1)return sceneWords.visitCoaster(catName());
  return clearCopy.placed;
 }
 function rewardRects(card:Rect,reward:ReturnType<typeof clearRewards>){
  const focus=saved&&!!(reward.decor||previousClearTime===undefined&&(reward.vaseWork||reward.windowWork||reward.lateWork));
  const area=focus?{...card,y:card.y-84,h:94}:card;
  const split=!!(reward.decor||reward.vaseWork||focus)&&reward.tickets>0;
  if(!split)return {focus,split,decor:area,ticket:area};
  const w=focus?190:(area.w-8)/2;
  return {focus,split,decor:{...area,w},ticket:{...area,x:area.x+w+8,w:area.w-w-8}};
 }
 function collectionView(){
  if(!recruitment)return;
  const data=recruitment.state().data,pool=recruitment.pool(),collection=data.collection,normal=disclosedPercentages(pool.normalProbabilities),pity=disclosedPercentages(pool.pityProbabilities);
  const pending=Object.values(data.draws).find(draw=>draw.phase==='prepared');
  return {rulesVersion:data.rulesVersion,poolVersion:pool.poolVersion,draw_tickets:collection.freeTickets,duplicateMarks:collection.duplicateMarks,
   consecutiveDuplicates:collection.consecutiveDuplicates,pityRemaining:Math.max(0,catRules.duplicateThreshold-collection.consecutiveDuplicates),pity:pool.pity,
   canDraw:pool.canDraw&&!pending,canExchange:pool.unowned.length>0&&collection.duplicateMarks>=catRules.exchangeCost&&!pending,
   pending,featuredDays:featuredDays(daily),video:recruitmentVideo!.availability(),nextAchievement:pool.nextAchievement,unlocked:pool.unlocked.map(cat=>cat.id),exchangeCandidates:pool.unowned.map(cat=>cat.id),
   cats:catRules.cats.map((cat,i)=>({...cat,status:collection.ownedCats.includes(cat.id)?'owned' as const:pool.unowned.some(row=>row.id===cat.id)?'unowned' as const:'locked' as const,
    normalPercent:normal[i],pityPercent:pity[i]}))};
 }
 function nextRequestId(kind:'draw'|'exchange'){
  const data=recruitment!.state().data;
  let id:string;do{id=`p2b:${kind}:${++requestSerial}`;}while(Object.prototype.hasOwnProperty.call(data.draws,id)||Object.prototype.hasOwnProperty.call(data.exchanges,id));return id;
 }
 let recruitmentReturn:'home'|'cats'|'daily-ticket'|'win'='home';
 function fromFinalClear(){return recruitmentReturn==='win'&&game.state().level===levels.length;}
 function relayLabel(){return daily.relay?.run?relayWords.resume:relayWords.title;}
 function openRecruitment(){
  if(screen==='home'||screen==='cats'||screen==='daily-ticket'||screen==='win')recruitmentReturn=screen;
  probabilityMode=recruitment!.pool().pity?'pity':'normal';collectionNotice='';screen='recruitment';}
 function ticketDraw(){
  const pending=Object.values(recruitment!.state().data.draws).find(draw=>draw.phase==='prepared');
  if(pending&&pending.source!=='ticket')return;
  const id=pending?.draw_request_id??nextRequestId('draw');
  drawReply=recruitment!.beginDraw(id,'ticket');
  if(drawReply.status==='ok')drawReply=recruitment!.resolveDraw(id);
  screen=drawReply.request?.phase==='granted'?'recruitment-result':'recruitment-pending';
  if(screen==='recruitment-result')host.sound.play('flip');
 }
 function videoDraw(){
  if(!recruitmentVideo||recruitmentVideo.availability()!=='available')return;
  const id=nextRequestId('draw');
  collectionNotice=playWords.adLoading;
  drawReply=recruitmentVideo.begin(id,reply=>{
   drawReply=reply;
   if(reply.request?.phase==='granted'){collectionNotice='';screen='recruitment-result';host.sound.play('flip');}
   else if(reply.status==='write-failed'){collectionNotice='';screen='recruitment-pending';}
   else collectionNotice=reply.request?.phase==='dismissed'?playWords.adDismissed:'';
  });
  if(drawReply.status!=='ok')collectionNotice='';
 }
 function selectCompanion(id:CatId){
  if(writeBlocked||!ownedCats().includes(id))return false;
  companionForSave=id;let result:boolean;try{result=persist();}finally{companionForSave=undefined;}
  collectionNotice=result?catsCopy.selected(catRules.cats.find(cat=>cat.id===id)!.name):catsCopy.saveFailed;return result;
 }
 function highestMainLevel(){return recruitment?.state().data.collection.highestMainLevelCleared??0;}
 function activeRoomId(){return sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1;}
 function openRoomIds(){const highest=highestMainLevel();return SCENES.filter(scene=>highest>=scene.opensAfter).map(scene=>scene.id);}
 function sceneView(){
  if(!mainMode||!permanent)return;
  const owned=roomOwned(),highest=highestMainLevel();
  return {...sceneDisplay,enabledDecorIds:[...sceneDisplay.enabledDecorIds],
   activeSceneId:activeRoomId(),previewSceneId,
   scenes:SCENES.map(scene=>({...scene,open:sceneIsOpen(scene.id,highest),
    slots:DECORATIONS.filter(d=>d.chapterId===scene.id).map(d=>({...d,...keepsakeCraft(d.chapterId,d.slotIndex-1),scene:scene.name,owned:owned.includes(d.id),
     enabled:sceneDisplay.enabledDecorIds.includes(d.id),placeholder:!hasKeepsakeArt(host.art,d.chapterId)}))}))};
 }
 function saveScene(candidate:SceneDisplayData|undefined){
  if(writeBlocked||!candidate)return false;
  sceneForSave=candidate;let result:boolean;try{result=persist();}finally{sceneForSave=undefined;}
  sceneNotice=result?sceneWords.saved:sceneWords.saveFailed;return result;
 }
 function confirmExchange(){
  if(!exchangeCat||!exchangeRequestId)return;
  const reply=recruitment!.exchange(exchangeRequestId,exchangeCat);
  if(reply.status==='ok'){collectionNotice='';screen='exchange-result';host.sound.play('flip');}else collectionNotice=catsCopy.saveFailed;
 }
 function dailyView(){
  if(!mainMode)return;
  const day=host.serverDay(),last=daily.accepted[daily.accepted.length-1],question=activeFeatured??(trayMode?todaysFeatured(day):featuredPreview??todaysFeatured(day));
  const unlocked=recruitment?.state().data.firstRecruitmentTicketGranted??false,count=distinctCompleted(daily,day),claimed=daily.ticketGrants.includes(dailyTicketKey(daily.accountId,day));
  const completed=new Set(daily.accepted.filter(row=>row.completionDay===day).map(row=>row.event.canonicalIdentity));
  const nextMainLevel=[progress.currentLevel,...levels.map((_,i)=>i+1).reverse()].find(n=>n<=progress.unlockedLevel&&!completed.has(dailyIdentities[n-1]))??progress.currentLevel;
  return {day,unlocked,count:Math.min(2,count),claimed,nextMainLevel,pending:daily.pending.length,waitingForDraw:unlocked&&count>=2&&!claimed,
   duplicate:!!last&&daily.accepted.slice(0,-1).some(row=>row.completionDay===last.completionDay&&row.event.canonicalIdentity===last.event.canonicalIdentity),
   lastCompletionDay:last?.completionDay,lastQuestionDate:last?.event.questionDate,question,completed:daily.featuredRecords[featuredRecordKey(question)]!==undefined,
   featuredDays:featuredDays(daily),canResume:!!resumableFeatured(),localSimulation:true};
 }
 function book(){return bookLayout(layout.height,layout.top,layout.bottom);}
 function recruitLayout(){return recruitmentLayout(layout.height,layout.top,layout.bottom);}
 function notice(){return noticeLayout(layout.height,layout.top,layout.bottom);}
 function deadlockPanel(){
  const h=210,{rack}=trayPlayLayout(layout.height,layout.top,layout.bottom);
  const y=Math.max(layout.top+12,Math.min((layout.top+layout.height-layout.bottom-h)/2,rack.y-h-29));
  return {x:25,y,w:310,h};
 }
 function catCard(i:number){const b=book(),top=b.y+25,row=(b.end-top-118)/2;return {x:18+i%2*166,y:top+Math.floor((i%4)/2)*row,w:158,h:row-10};}
 function exchangeCard(i:number){const count=collectionView()!.exchangeCandidates.length,b=book(),rows=Math.max(1,Math.ceil(count/2)),h=Math.min(230,(b.h-72)/rows),offset=Math.max(0,(b.h-72-rows*h)/2),oddLast=count%2===1&&i===count-1;return {x:oddLast?101:18+i%2*166,y:b.y+44+offset+Math.floor(i/2)*h,w:158,h:h-10};}
 function memorialLayout(){
  const b=book(),hero={x:28,y:b.y+46,w:304,h:Math.max(128,b.h-349)};
  const crowded=(companionCat==='orange'||companionCat==='tabby')&&
   sceneDisplay.enabledDecorIds.filter(id=>id.startsWith(`decor_c${previewSceneId}_`)).length>=3;
  const broad=companionCat==='ragdoll'||companionCat==='black'||crowded,fullHeight=hero.h-32;
  const width=previewSceneId===1?210:178,w=broad?Math.round(width*.86):width;
  const h=broad?Math.min(fullHeight,width)*.86:fullHeight;
  const stageCat={x:(360-width)/2,y:hero.y+8,w:width,h:fullHeight};
  const cat={x:(360-w)/2,y:hero.y+8+fullHeight-h-(broad?4:0),w,h};
  return {hero,cat,stageCat,sceneY:hero.y+hero.h+10,itemY:hero.y+hero.h+118};
 }
 function roomWindmill(){return {x:287,y:memorialLayout().hero.y+9,w:53,h:56};}
 function dailyLayout(claimed:boolean){
  const b=book(),h=claimed?187:238,y=b.y+Math.max(0,(b.h-h-132)/2);
  return {card:{x:29,y,w:302,h},actionY:y+h+22};
 }
 function controls():Control[]{
  const y=layout.header.y;
  const button=(id:string,label:string,x:number,y:number,w:number,h=48,primary=false):Control=>({id,label,x,y,w,h,primary});
  const topButton=(id:string,label:string,x:number,w:number):Control=>button(id,label,x,y,w,layout.header.h);
  const result=(screen==='win'&&trayActive()&&!sideGame()&&!roofPlaying?clearLayout:resultLayout)(layout.height,layout.top,layout.bottom),n=notice(),b=book(),r=recruitLayout();
  if(assist){const a=assistLayout(layout.height,layout.top,layout.bottom);return [{...button('assist-confirm',assist.steps>1?playWords.rewind(assist.steps):assist.kind==='undo'?playWords.confirmUndo:assist.kind==='shuffle'?playWords.confirmShuffle:playWords.confirmExpand,66,a.resumeY,228,50,true),disabled:assistBusy},{...button('assist-cancel',playWords.cancel,66,a.optionsY,228,44),disabled:assistBusy}];}
  if(screen==='workbench'){
   const bottom=layout.height-layout.bottom;
   if(roofCraftsOnDisplay()&&windmillEnabled)return [topButton('roof-home',words.back,12,72),
    button('windmill-open',dailyEntryLabel(),69,bottom-106,222,46,true),
    button('roof-room',roofWords.visit,69,bottom-52,222,42)];
   return [topButton('roof-home',words.back,12,72),
    ...rooftopCrafts.map((craft,i)=>{
     const step=rooftop.parts[craft.id],resume=rooftop.run?.craft===craft.id;
     const blocked=!!rooftop.run&&!resume&&step<3;
     const label=step===3?roofWords.place:resume?roofWords.resume:roofWords.make(craft.parts[step].name);
     return {...button('roof-craft-'+craft.id,label,28+i*156,bottom-106,148,46,!blocked&&step<3),disabled:blocked,fontSize:14};
    }),button('roof-room',roofWords.visit,69,bottom-52,222,42)];
  }
  if(screen==='win'&&roofPlaying){
   const complete=rooftop.parts[roofPlaying.craft]===3;
   return [button('roof-finish',!saved?words.retrySave:complete?roofWords.place:roofWords.next,64,result.primaryY,232,50,true),
    button('roof-table',roofWords.table,64,result.secondaryY,232,42)];
  }
  if(screen==='windmill'){
   const paper=windmillPaper(),finished=allLeavesPasted();
   const back=topButton('windmill-home',words.back,12,72);
   if(paper)return [back,...paper.colors.map((color,i)=>button(`windmill-color-${color}`,windmillWords.colors[color],36+i%3*98,result.primaryY-35+Math.floor(i/3)*54,92,50))];
   if(windmill.placed)return [back,button('windmill-start',windmillTodayDone()?windmillWords.again:windmillWords.dailyChallenge,64,result.primaryY,232,50,true),
    button('windmill-room',windmillWords.visit,64,result.secondaryY,232,44)];
   if(finished)return [back,button('windmill-place',windmillWords.place,64,result.primaryY,232,50,true)];
   if(windmillTodayDone())return [button('windmill-home',words.home,64,result.primaryY,232,50,true),button('windmill-start',windmillWords.again,64,result.secondaryY,232,44)];
   return [back,button('windmill-start',resumableFeatured()?words.continue:windmillWords.next,64,result.primaryY,232,50,true)];
  }
  const collectionEntries=mainMode?[topButton('cats',catsCopy.atlas,12,124),topButton('recruitment',relayUnlocked()?relayLabel():catsCopy.recruitment,136,108)]:[];
  const dailyEntries=mainMode?[button('featured',dailyWords.featured,18,layout.home.dailyY,158,44),button('daily-ticket',dailyWords.ticket,184,layout.home.dailyY,158,44)]:[];
  if(screen==='featured')return [topButton('daily-home',words.back,12,72),button('featured-start',dailyView()!.canResume?words.continue:dailyView()!.completed?copy.replay:words.start,64,b.end-126,232,52,true),...(dailyView()!.canResume?[button('featured-retry',diff.restart,64,b.end-64,232,44)]:[])];
  if(screen==='daily-ticket'){
   const v=dailyView()!,d=dailyLayout(v.claimed),dailyButton=dailyRoundLabel(v.question);
   if(trayMode&&!v.unlocked)return [topButton('daily-home',words.back,12,72),button('featured',dailyButton,64,d.actionY,232,50,true)];
   return [topButton('daily-home',words.back,12,72),button('daily-action',v.claimed||v.waitingForDraw?relayUnlocked()?relayLabel():fresh.goRecruit:fresh.nextLevel(v.nextMainLevel),64,d.actionY,232,50,true),button('featured',dailyButton,64,d.actionY+60,232,50)];
  }
  if(screen==='home'&&trayMode){
   const h=trayHomeLayout(layout.height,layout.top,layout.bottom,host.showHealthAdvice?22:0);
   const art=host.art.images;
   const pet=(companionCat==='orange'?art.homeHero:art.homeHeroBackdrop)?homeCatTouchRect(h.hero,companionCat):{...h.portrait,x:0,w:h.portrait.x+h.portrait.w};
   const dailyPrimary=windmillEnabled&&!trayData.current&&roofCraftsOnDisplay()&&roofOpen();
   const dailyLabel=windmillEnabled?dailyEntryLabel():dailyWords.hub;
   const linkId=dailyPrimary?'roof-table':windmillEnabled?'windmill-open':'daily-ticket';
   const linkLabel=dailyPrimary?roofWords.table:dailyLabel;
   const links=sceneDisplay.homeShortcut||windmill.placed||dailyPrimary?
    [button('levels',copy.choose,15,h.linksY,99,44),button('memorial',sceneWords.memorial,119,h.linksY,104,44),button(linkId,linkLabel,228,h.linksY,117,44)]:
    [button('levels',copy.choose,21,h.linksY,150,44),button(linkId,linkLabel,189,h.linksY,150,44)];
   const mainLabel=dailyPrimary?dailyLabel:trayData.current?words.continue:roofOpen()?roofWords.table:Object.keys(progress.bests).length?words.continue:words.start;
   return [{...h.start,id:dailyPrimary?'windmill-open':'start',label:mainLabel,primary:true},
    ...links,topButton('settings',words.settings,254,94),...collectionEntries,{...pet,id:'pet-cat',label:paperCopy.pet(catName())}];
  }
  if(relayPlaying&&screen==='win')return [
   button('relay-next',saved?relayWords.next:words.retrySave,64,result.primaryY,232,52,true),
   button('home',words.home,64,result.secondaryY,232,42)];
  if(activeFeatured&&screen==='win'){
   const craft=windmillEnabled&&(!saved||windmillPaper());
   const ticketUseful=!windmillEnabled||recruitment?.pool().canDraw;
   const relay=saved&&relayUnlocked()&&daily.relay?relayLabel():undefined;
   if(!craft&&windmillEnabled&&windmill.placed&&daily.featuredCraftGoals?.[featuredRecordKey(activeFeatured)])return [
    button('windmill-week',windmillWords.weekTitle,64,result.primaryY,232,52,true),
    button('replay',windmillWords.again,64,result.secondaryY,232,42),topButton('daily-home',words.home,12,112),
    ...(ticketUseful?[topButton('daily-ticket',dailyWords.ticket,244,104)]:relay?[topButton('relay-next',relay,244,104)]:[]),
   ];
   return [button(craft?'windmill-finish':'replay',craft?(saved?windmillWords.paperReady:words.retrySave):copy.replay,64,result.primaryY,232,52,true),
    ...(ticketUseful?[button('daily-ticket',dailyWords.ticket,64,result.secondaryY,232,42)]:relay?[button('relay-next',relay,64,result.secondaryY,232,42)]:[]),topButton('daily-home',words.home,12,112),
    ...(windmillEnabled&&windmill.placed&&saved?[topButton('windmill-week',windmillWords.weekTitle,244,104)]:[])];
  }
  if(wholeRun&&screen==='home')return [{...layout.home.start,id:'start',label:store.current?.whole?.recordKey===wholeRun.state().address.key?words.continue:words.start,primary:true},topButton('settings',words.settings,254,94),...collectionEntries,...dailyEntries,{...layout.home.portrait,id:'pet-cat',label:paperCopy.pet(catName())}];
  if(wholeRun&&screen==='win')return [button('replay',copy.replay,64,result.primaryY,232,52,true),button('home',words.home,64,result.secondaryY,232,42)];
  if(screen==='stage-transition')return [topButton('pause',words.pause,278,70)];
  if(screen==='home')return [{...layout.home.start,id:'start',label:store.current||trayData.current||Object.keys(progress.bests).length?words.continue:words.start,primary:true},{...layout.home.select,id:'levels',label:copy.choose},topButton('settings',words.settings,254,94),...collectionEntries,...dailyEntries,{...layout.home.portrait,id:'pet-cat',label:paperCopy.pet(catName())}];
  if(screen==='cats')return [topButton('collection-home',words.back,12,72),button('recruitment',relayUnlocked()?relayLabel():fresh.recruit,90,layout.height-layout.bottom-62,180,48,true),
   topButton('memorial',sceneWords.memorial,246,102),{...button('cats-prev',fresh.previous,20,layout.height-layout.bottom-116,88,44),disabled:catPage===0},{...button('cats-next',fresh.next,252,layout.height-layout.bottom-116,88,44),disabled:catPage===1},
   ...catRules.cats.slice(catPage*4,catPage*4+4).flatMap((cat,j)=>{const r=catCard(j);return ownedCats().includes(cat.id)?[{...button(`companion-${cat.id}`,companionCat===cat.id?fresh.selected:fresh.select,r.x+13,r.y+r.h-43,132,36),fontSize:14,disabled:companionCat===cat.id}]:[];})];
  if(screen==='memorial'){
   const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!,m=memorialLayout(),first=Math.min(3,Math.max(0,previewSceneId-2));
   const props=roomInteractions(host.art,sceneDisplay.enabledDecorIds,scene.id,m.stageCat,layout.height);
   const roomCatLabels=roomCatCopy.labels(catName());
   const catBands=[0,.4,.72,1];
   const catTouches=roomCatAtlas(host.art,companionCat)?roomCatLabels.map((label,index)=>{
    const {x,y,w,h}=m.stageCat;
    const top=y+h*catBands[index],bottom=y+h*catBands[index+1];
    let left=x,right=x+w;
    for(const {rect} of props){
     if(rect.y>=bottom||rect.y+rect.h<=top)continue;
     if(rect.x+rect.w/2<180)left=Math.max(left,rect.x+rect.w);
     else right=Math.min(right,rect.x);
    }
    return button(`room-cat-${index}`,label,left,top,right-left,bottom-top);
   }):[];
   const actionY=layout.height-layout.bottom-73;
   const placedWindowCraft=scene.id===1&&scene.slots.some(slot=>slot.id===roomFromWin?.id&&slot.enabled);
   const roomAction=placedWindowCraft?button('next',joinedMainCat()?clearNextLabel():clearCopy.nextNumber(game.state().level+1),64,actionY-3,232,50,true):
    {...button('scene-use',v.activeSceneId===scene.id?sceneWords.using:fresh.useScene,64,actionY,232,44,true),fontSize:16,disabled:v.activeSceneId===scene.id};
   const canBrowse=openRoomIds().length>1;
   return [topButton('cats',words.back,12,72),
    {...button('scene-prev',fresh.prevScene,18,y+52,50,44),disabled:!canBrowse},
    {...button('scene-next',fresh.nextScene,292,y+52,50,44),disabled:!canBrowse},
    ...props.map(prop=>({...prop.rect,id:prop.id,label:prop.label})),...catTouches,
    ...(windmill.placed&&scene.id===1?[{...roomWindmill(),id:'room-windmill',label:windmillWords.spin}]:[]),
    ...(roomBackdropImage(host.art,scene.id)?[{...roomPaperTouch(scene.id,layout.height),id:'room-paper',label:roomPaperCopy[scene.id-1]}]:[]),
    ...v.scenes.slice(first,first+3).map((s,i)=>({...button(`scene-preview-${s.id}`,s.name,18+i*110,m.sceneY,104,68),fontSize:12,disabled:!s.open})),
    ...scene.slots.flatMap((slot,i)=>slot.owned?[{...button(`decor-${slot.id}`,slot.enabled?sceneWords.remove:fresh.place,18+i*82,m.itemY,78,100),fontSize:12}]:[]),
    ...(scene.id===6&&roofOpen()?[{...roomAction,x:18,w:157,fontSize:14},button('roof-table',roofWords.table,185,actionY,157,44,true)]:[roomAction])];
  }
  if(screen==='recruitment'){
   const v=collectionView()!;
   if(relayUnlocked()){
    const offer=daily.relay,run=offer?.run,choice=run?.choice??relayChoice;
    const earn=offer&&!v.draw_tickets&&!run&&!dailyView()!.claimed;
    const {compact,base}=relayFooter(b.end,b.h);
    const action=run?relayWords.resume:earn?relayWords.earn:offer&&v.draw_tickets?relayWords.cost(windmillWords.colors[offer.colors[choice]]):relayWords.free;
    return [topButton('cats',words.back,12,72),
     ...(offer&&!run?offer.colors.map((color,i)=>({id:'relay-pick-'+i,label:windmillWords.colors[color],...relayPickRect(base,i),pressed:choice===i})):[]),
     button(run||offer&&v.draw_tickets?'relay-start':earn?'daily-ticket':'windmill-start',action,compact?24:53,base-122,compact?218:254,52,true),
     {...button('recruitment-probability',pages.probabilities,compact?251:123,b.end-54,compact?85:114,compact?52:44),fontSize:13}];
   }
   return [topButton('cats',words.back,12,72),
    {...button('ticket-draw',v.pending?.source==='ticket'?catsCopy.retry:catsCopy.draw,64,r.primaryY,232,52,true),fontSize:18,disabled:writeBlocked||(!v.canDraw||v.draw_tickets<1)&&v.pending?.source!=='ticket'},
    ...(!host.hideUnintegratedVideo||v.video==='available'?[{...button('recruitment-video',v.video==='available'?catsCopy.video:catsCopy.videoPending,80,r.primaryY+56,200,36),fontSize:12,disabled:writeBlocked||v.video!=='available'}]:[]),
    {...button('exchange',catsCopy.exchange(catRules.exchangeCost),26,r.exchangeY,190,44),fontSize:14,disabled:!v.canExchange||writeBlocked},
    {...button('recruitment-probability',pages.probabilities,230,r.linksY,104,44),fontSize:13}];
  }
  if(screen==='recruitment-probability')return [topButton('recruitment',words.back,12,72),
   {...button('probability-normal',catsCopy.normal,26,y+57,148,50),pressed:probabilityMode==='normal'},
   {...button('probability-pity',catsCopy.pityProbability,186,y+57,148,50),pressed:probabilityMode==='pity'}];
  if(screen==='exchange')return [topButton('recruitment',words.back,12,72),...collectionView()!.exchangeCandidates.map((id,i)=>{const r=exchangeCard(i);return {...button(`exchange-cat-${id}`,catRules.cats.find(cat=>cat.id===id)!.name,r.x+12,r.y+r.h-42,r.w-24,36),fontSize:16};})];
  if(screen==='exchange-confirm')return [{...button('exchange-confirm',catsCopy.confirm,64,result.primaryY,232,52,true),disabled:writeBlocked},button('exchange',catsCopy.cancel,64,result.secondaryY,232,42)];
  if(screen==='recruitment-pending')return [button('draw-retry',catsCopy.retry,64,n.primaryY,232,52,true),button('recruitment',catsCopy.backRecruit,64,n.secondaryY,232,44)];
  if(screen==='recruitment-result'||screen==='exchange-result'){const id=screen==='exchange-result'?exchangeCat:drawReply?.request?.reward==='new-cat'?drawReply.request.catId:undefined;return [button(id?'join-cat':'recruitment',id?(fromFinalClear()?clearCopy.joinHome:clearCopy.join)(catRules.cats.find(c=>c.id===id)!.name):catsCopy.backRecruit,64,result.primaryY,232,52,true),button('cats',catsCopy.atlas,64,result.secondaryY,232,42)];}
  if(screen==='save-error')return [button('retry-save',words.retrySave,64,n.primaryY,232,52,true),button('cancel-save',words.back,64,n.secondaryY,232,44)];
  if(screen==='storage-notice')return [button('notice-home',words.back,64,n.secondaryY,232,44)];
  if(screen==='end'&&roofOpen())return [button('roof-table',roofWords.go,64,result.primaryY,232,52,true),button('home',words.homeAction,64,result.secondaryY,232,42)];
  if(screen==='timeout')return [button('restart',playWords.retry,64,n.primaryY,232,52,true),button('home',words.home,64,n.secondaryY,232,44)];
  if(screen==='deadlock'){
   const {y}=deadlockPanel(),main=!!campaignRun(),restorableSteps=recovery?.undoable?recovery.steps:0;
   if(inspecting){
    const {speech,actions}=trayPlayLayout(layout.height,layout.top,layout.bottom);
    if(recovery){
     const w=(speech.w-8)/2;
     return [button('compare',inspecting==='past'?playWords.present:playWords.review,speech.x,actions,w,50),
      button('close-inspect',playWords.closeInspect,speech.x+w+8,actions,w,50,true)];
    }
    return [button('close-inspect',playWords.closeInspect,speech.x,actions,speech.w,50,true)];
   }
   const undo=trayBoard.undo&&(!main||restorableSteps)?[['undo',main&&restorableSteps>1?playWords.rewind(restorableSteps):playWords.undo]]:[];
   const rescues=[...(deadlockExpansion?[['expand',playWords.expand]]:[]),...(canShuffle()?[['shuffle',playWords.shuffle]]:[])];
   const preferRescue=windmillEnabled&&sideGame()&&restorableSteps!==1;
   const actions=[...(preferRescue?[...rescues,...undo]:[...undo,...rescues]),['restart',copy.restart]],primary=actions.shift()!;
   actions.push(['home',words.home]);
   const w=(266-7*(actions.length-1))/actions.length;
   const choices=[button(primary[0],primary[1],47,y+90,266,50,true),...actions.map(([id,label],i)=>({...button(id,label,47+i*(w+7),y+148,w,50),fontSize:actions.length>3?12:14}))];
   if(main||relayPlaying)choices.push(button('inspect',recovery?playWords.review:playWords.inspect,253,y+4,72,50));
   return choices;
  }
  if(screen==='levels'){
   const grid=levels.length>10;
   const columns=grid?4:2,w=grid?64:154,gapX=grid?14:12,gapY=grid?14:10,startX=grid?31:18;
   const offset=levelPage*levelPageSize,visible=levels.slice(offset,offset+levelPageSize);
   const paged=levels.length>levelPageSize,gridY=y+(paged?99:82);
   const rows=Math.ceil(visible.length/columns),cellH=Math.min(grid?72:80,(layout.height-layout.bottom-gridY-22)/rows-gapY);
   const pages=paged?[
    {...button('paper-page-prev',clearCopy.previousPage,22,y+50,52,44),disabled:levelPage===0},
    {...button('paper-page-next',clearCopy.nextPage,286,y+50,52,44),disabled:offset+visible.length>=levels.length}]:[];
   return [topButton('back',words.back,12,72),...pages,...visible.map((_,i)=>{
    const n=offset+i+1,row=Math.floor(i/columns),rawCol=i%columns,col=grid&&row%2===1?columns-1-rawCol:rawCol;
    return {...button(`level-${n}`,words.levelAccess(n,progress.bests[n],n>progress.unlockedLevel),startX+col*(w+gapX),gridY+row*(cellH+gapY),w,cellH),disabled:n>progress.unlockedLevel};
   })];
  }
  if(screen==='failure')return [...(continueOffer()?[button('free-continue',saved?diff.freeContinue:diff.retryContinue,64,result.primaryY-62,232,52,true)]:[]),button('restart',diff.restart,64,result.primaryY,232,52,!continueOffer()),button(wholeRun||activeFeatured?'home':'levels',wholeRun||activeFeatured?words.home:diff.select,64,result.secondaryY,232,42)];
  if(screen==='rule')return [button('understood',diff.understood,64,n.secondaryY,232,44,true)];
  if(screen==='playing'&&trayActive()){const r=trayPlayLayout(layout.height,layout.top,layout.bottom);return [topButton('exit',playWords.exit,12,78),topButton('pause',words.pause,270,78),{...companionRect(),id:'pet-cat',label:paperCopy.pet(catName())},
   {...r.speech,id:'hint',label:game.state().hint.used?words.hintUsed:paperCopy.ask(catName()),disabled:game.state().hint.used},
   {...button('undo',playWords.undo,136,r.actions,74,50),fontSize:12,disabled:!trayBoard.undo},
   {...button('expand',trayBoard.capacity===8?playWords.expanded:playWords.expand,215,r.actions,66,50),fontSize:12,disabled:trayBoard.capacity===8||!trayRun()},
   {...button('shuffle',trayBoard.shuffledLevel||trayRun()?.usedShuffle?playWords.shuffled:playWords.shuffle,286,r.actions,58,50),fontSize:12,disabled:!canShuffle()}];}
  if(screen==='playing')return [{...topButton('hint',game.state().hint.used?words.hintUsed:paperCopy.ask(catName()),208,70),disabled:game.state().hint.used},topButton('pause',words.pause,278,70),{...companionRect(),id:'pet-cat',label:paperCopy.pet(catName())},...(tutorial?[button('skip',words.skip,204,layout.decoration.y+30,136,44)]:[])];
  if(screen==='pause'){
   const r=pauseLayout(layout.height,layout.top,layout.bottom);
   return [button('resume',words.resume,47,r.resumeY,266,50,true),{...button('sound',progress.soundEnabled?copy.soundOn:copy.soundOff,46,r.optionsY,84,50),pressed:progress.soundEnabled},button('restart',copy.restart,138,r.optionsY,84,50),button('home',words.saveExit,230,r.optionsY,84,50)];
  }
  if(screen==='settings'){
   const r=settingsLayout(layout.height,layout.top,layout.bottom);
   return (['music','sound'] as const).flatMap(kind=>{
    const row=r[kind],label=kind==='music'?pages.musicSwitch:pages.soundSwitch,value=volumeFor(kind);
    return [
     {...row.toggle,id:kind,label,pressed:kind==='music'?musicEnabled():progress.soundEnabled},
     {...row.lower,id:kind+'-lower',label:pages.volumeDecrease(label,value),disabled:value===0},
     {...row.higher,id:kind+'-higher',label:pages.volumeIncrease(label,value),disabled:value===100},
    ] as Control[];
   }).concat({...r.back,id:'close',label:words.back});
  }
  if(screen==='win'&&trayActive()){
   const r=clearLayout(layout.height,layout.top,layout.bottom),reward=clearRewards(),cards=rewardRects(r.reward,reward);
   const joined=joinedMainCat(),stage=coasterStage(reward),placeWindow=!!reward.windowCraft&&!reward.placed&&!joined;
   const primary=(id:string,label:string)=>button(id,label,host.shareWithFriend?36:64,r.primaryY,host.shareWithFriend?166:232,50,true);
   const resultControls:Control[]=[
    game.state().level===100&&roofOpen()?primary('roof-table',joined?roofWords.goWith(joined.name):roofWords.go):placeWindow?primary('reward-place',rewardPlaceLabel(reward)):primary('next',clearNextLabel()),
    button('home',words.home,36,r.secondaryY,88,38),button('levels',words.select,136,r.secondaryY,88,38),
    placeWindow?button('next',clearNextLabel(),232,r.secondaryY,94,38):button('replay',sevenReplayLabel(),236,r.secondaryY,88,38),
    petControl(stage?coasterCatRect(r,stage):r.cat,joined?.id),
   ];
   if(host.shareWithFriend)resultControls.push(button('share-friend',clearCopy.share,214,r.primaryY,110,50));
   if(saved&&reward.decor&&stage!==5&&!placeWindow){
    resultControls.push({...cards.decor,id:'reward-place',label:rewardPlaceLabel(reward),disabled:reward.placed&&!reward.windowCraft});
   }
   if(saved&&reward.tickets)resultControls.push({...cards.ticket,id:'reward-recruit',label:relayUnlocked()?relayLabel():clearCopy.recruit});
   return resultControls;
  }
  if(screen==='win')return [button('next',clearNextLabel(),64,result.primaryY,232,52,true),button('levels',words.select,36,result.secondaryY,138,42),button('replay',copy.replay,186,result.secondaryY,138,42)];
  return [button('levels',words.endAction,64,result.primaryY,232,52,true),button('home',words.homeAction,64,result.secondaryY,232,42)];
 }
 function activate(id:string){
  advanceClock(host.now());
  if(!controls().some(c=>c.id===id&&!c.disabled))return;
  gestures.cancelAll();
  host.sound.unlock();
  if(id==='share-friend'){host.shareWithFriend?.();return;}
  if(id==='relay-pick-0'||id==='relay-pick-1'){
   relayChoice=id==='relay-pick-0'?0:1;relayPickedAt=ambientTime;collectionNotice='';host.sound.play('flip');return;
  }
  if(id==='relay-start'){startRelay();return;}
  if(id==='relay-next'){
   if(!saved&&!persist())return;
   leaveFeatured();openRecruitment();return;
  }
  if(id==='windmill-open'){
   if(writeBlocked){screen='storage-notice';return;}
   windmillNotice='';
   if(windmillPaper()||allLeavesPasted()&&!windmill.placed||!resumableFeatured()&&windmillGoalDone())screen='windmill';
   else startFeatured();
   return;
  }
  if(id==='windmill-week'){leaveFeatured();windmillSpinAt=ambientTime;screen='windmill';return;}
  if(id==='windmill-finish'){
   if(!saved&&!finishFeatured(trayBoard.score))return;
   leaveFeatured();windmillNotice='';screen='windmill';return;
  }
  if(id==='windmill-home'){screen='home';return;}
  if(id==='windmill-start'){startFeatured();return;}
  if(id.startsWith('windmill-color-')){
   const paper=windmillPaper()!,color=Number(id.slice('windmill-color-'.length));
   if(saveWindmill({...windmill,leaves:[...windmill.leaves,{day:paper.day,color}]}))host.sound.play('tie');
   return;
  }
  if(id==='windmill-place'||id==='windmill-room'){
   if(!windmill.placed&&!saveWindmill({...windmill,placed:true}))return;
   roomFromWin=undefined;roomFromHome=true;previewSceneId=1;sceneNotice='';roomPropId='';roomCatActions.reset(ambientTime);
   screen='memorial';host.sound.play('chime');return;
  }
  if(id==='room-windmill'){
   windmillSpinAt=ambientTime;roomPropId='';roomCatActions.prop(2,ambientTime);host.sound.play('flip');return;
  }
  if(id==='roof-table'){
   if(!saved&&(roofPlaying?!finishRoofPart():!persist()))return;
   const joined=screen==='win'&&joinedMainCat();if(joined&&companionCat!==joined.id&&!selectCompanion(joined.id))return;
   leaveRoof('workbench');return;
  }
  if(id==='roof-home'){leaveRoof('home');return;}
  if(id==='roof-room'){leaveRoof('memorial');return;}
  if(id==='roof-finish'&&roofPlaying){
   if(!saved&&!finishRoofPart())return;
   const craft=roofPlaying.craft;
   if(rooftop.parts[craft]===3)placeRooftop(craft);
   else startRoofPart(craft);
   return;
  }
  if(id.startsWith('roof-craft-')){
   const craft=id.slice(11) as RooftopCraftId;
   if(rooftop.parts[craft]===3)placeRooftop(craft);
   else startRoofPart(craft);
   return;
  }
  if(id.startsWith('room-cat-')){
   roomPropId='';
   roomCatActions.tap(Number(id.at(-1)) as RoomCatTouch,ambientTime);
   host.sound.play('pet');return;
  }
  if(id==='room-paper'){roomCatActions.reset(ambientTime);roomPaperLife.touch(previewSceneId,ambientTime);host.sound.play('flip');return;}
  if(id==='room-vase'||id==='room-prop'||id==='room-roof-lamp'||id==='room-coaster'){playRoomProp(id);return;}
  if(screen==='memorial'){
   roomPropId='';roomCatActions.reset(ambientTime);
   if(id==='cats'&&roomFromWin){roomFromWin=undefined;screen='win';host.sound.play('flip');return;}
   if(id==='cats'&&roomFromHome){roomFromHome=false;screen='home';host.sound.play('flip');return;}
  }
  if(['cats-prev','cats-next','scene-prev','scene-next','daily-ticket','featured','cats','memorial','levels','back','collection-home','daily-home','recruitment'].includes(id)||id.startsWith('scene-preview-'))host.sound.play('flip');
  if(id==='reward-recruit'){openRecruitment();return;}
  if(id==='reward-place'){
   const reward=clearRewards(),decor=reward.decor;
   if(!decor)return;
   if(!reward.placed){
    const next=toggleDecor(sceneDisplay,decor.id,ownedDecorIds(permanent!),highestMainLevel());
    if(!next)return;
    if(!saveScene(next)){
     // The clear was already saved. Keep the reward action available to retry placing it.
     saved=true;
     return;
    }
   }
   if(reward.windowCraft){
    roomFromWin=reward.windowCraft;roomFromHome=false;previewSceneId=1;sceneNotice='';roomCatActions.reset(ambientTime);screen='memorial';host.sound.play('flip');
   }
   return;
  }
  if(id==='join-cat'){const cat=screen==='exchange-result'?exchangeCat:drawReply?.request?.catId;if(cat&&selectCompanion(cat)){
   if(fromFinalClear())screen='end';
   else openLevel(progress.currentLevel);
   recruitmentReturn='home';
  }return;}
  if(id==='inspect'){
   review=recovery&&createReview(recovery);
   inspecting=review?'past':'present';return;
  }
  if(id==='compare'){inspecting=inspecting==='past'?'present':'past';return;}
  if(id==='close-inspect'){inspecting=undefined;review=undefined;return;}
  if(id==='undo'||id==='expand'||id==='shuffle'){
   const kind=id;
   trayNotice='';
   const steps=kind==='undo'&&screen==='deadlock'&&campaignRun()&&recovery?recovery.steps:1;
   assist={kind,challengeId:challengeId!,events:trayRun()!.events.length,steps};lastFrame=host.now();return;
  }
  if(id==='assist-cancel'){if(assistBusy)return;assist=undefined;trayNotice='';lastFrame=host.now();return;}
  if(id==='assist-confirm'&&assist){
   if(assistBusy)return;
   const target=assist;
   function applyAssist(item:NonNullable<typeof assist>){
    // 满架时不要再高亮刚把纸架塞满的那一步。
    const {kind}=item,undone=kind==='undo'&&screen==='playing'?trayBoard.undo?.id:undefined;
    if(item.challengeId===challengeId&&item.events===trayRun()?.events.length&&trayEvent({kind},undefined,item.steps)){
     assist=undefined;
     // Opening an extra compartment changes capacity only. The in-flight rolls still land.
     if(kind!=='expand')restoreTrayBoard();
     if(kind==='undo'&&screen==='deadlock'&&campaignRun())resumedBoard=trayBoard;
     checkTrayOutcome();game.highlightHint(undone);
     if(kind==='shuffle')shuffledAt=gameTime;
     lastFrame=host.now();
    }
   }
   if(!assistNeedsAd(target.kind)){applyAssist(target);return;}
   assistBusy=true;trayNotice=playWords.adLoading;
   host.assistAd!.show(target.kind).then(res=>{
    assistBusy=false;
    if(!assist||assist.challengeId!==target.challengeId||assist.events!==target.events)return;
    if(res==='rewarded'){trayNotice='';applyAssist(target);}
    else if(res==='unavailable'&&host.assistAd?.fallbackFreeOnUnavailable!==false){trayNotice=playWords.adFallbackFree;applyAssist(target);}
    else trayNotice=playWords.adDismissed;
   },()=>{
    assistBusy=false;
    if(!assist||assist.challengeId!==target.challengeId||assist.events!==target.events)return;
    if(host.assistAd?.fallbackFreeOnUnavailable!==false){trayNotice=playWords.adFallbackFree;applyAssist(target);}
    else trayNotice=playWords.adDismissed;
   });
   return;
  }
  if(id==='cats-prev'||id==='cats-next'){catPage=id==='cats-prev'?0:1;return;}
  if(id==='scene-prev'||id==='scene-next'){
   const ids=openRoomIds(),index=ids.indexOf(previewSceneId),step=id==='scene-next'?1:-1;
   previewSceneId=ids[(index+step+ids.length)%ids.length];sceneNotice='';return;
  }
  if(id==='daily-action'){if(dailyView()!.claimed||dailyView()!.waitingForDraw)openRecruitment();else openLevel(dailyView()!.nextMainLevel);return;}
  if(id==='pet-cat'){
   syncCatPerformance();
   if(screen==='playing'&&trayActive()&&(holdingPaper()||finishingPaper())){
    if(!queuedPet)host.sound.play('pet');
    queuedPet=true;
   }else if(companionPerformance.react(joinedMainCat()?.id??companionCat,'pet',catTime))host.sound.play('pet');
   if(mainMode&&!writeBlocked){const before=longline;longline=recordLonglineAction(longline,'pet');if(longline!==before&&!persist())longline=before;}
   return;
  }
  if(id==='memorial'){if(writeBlocked){screen='storage-notice';return;}roomFromWin=undefined;roomFromHome=screen==='home';previewSceneId=activeRoomId();sceneNotice='';roomCatActions.reset(ambientTime);screen='memorial';return;}
  if(id.startsWith('scene-preview-')){previewSceneId=Number(id.slice(14));sceneNotice='';return;}
  if(id==='scene-use'){saveScene(selectScene(sceneDisplay,previewSceneId,highestMainLevel()));return;}
  if(id.startsWith('decor-')){
   if(saveScene(toggleDecor(sceneDisplay,id.slice(6),roomOwned(),highestMainLevel()))&&id==='decor-decor_c1_1')playRoomProp('room-coaster');
   return;
  }
  if(id==='featured'){openFeatured();return;}
  if(id==='featured-start'||id==='featured-retry'){startFeatured(id==='featured-retry');return;}
  if(id==='daily-ticket'){
   if(activeFeatured){saveExit('home');if(screen==='save-error')return;}
   screen='daily-ticket';syncDaily();return;
  }
  if(id==='daily-home'){if(screen==='featured')screen=featuredReturn;else if(activeFeatured)saveExit('home');else screen='home';return;}
  if(id==='cats'||id==='recruitment'){if(writeBlocked){screen='storage-notice';return;}if(id==='cats'){
   screen=screen==='recruitment'?recruitmentReturn:'cats';recruitmentReturn='home';collectionNotice='';
  }else openRecruitment();return;}
  if(id==='collection-home'){screen='home';return;}
  if(id==='recruitment-probability'){screen='recruitment-probability';return;}
  if(id==='probability-normal'||id==='probability-pity'){probabilityMode=id==='probability-normal'?'normal':'pity';return;}
  if(id==='ticket-draw'||id==='draw-retry'){ticketDraw();return;}
  if(id==='recruitment-video'){videoDraw();return;}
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
  if(id==='start'){if(roofOpen()&&!trayData.current){leaveRoof('workbench');return;}openLevel(trayActive()&&trayData.current?trayData.current.level:store.current?levels.findIndex(l=>l.id===store.current!.levelId)+1:progress.currentLevel);return;}
  if(id.startsWith('level-')){openLevel(Number(id.slice(6)));return;}
  if(id==='pause'){pause();return;}
  if(id==='settings'){settingsReturn=screen;screen='settings';return;}
  if(id==='levels'){levelPage=Math.floor((progress.currentLevel-1)/levelPageSize);if(screen==='failure'){saveExit('levels');return;}levelReturn=screen;screen='levels';return;}
  if(id==='paper-page-prev'||id==='paper-page-next'){levelPage+=id==='paper-page-prev'?-1:1;host.sound.play('flip');return;}
  if(id==='back'){screen=levelReturn;return;}
  if(id==='close'){screen=settingsReturn;return;}
  if(id==='resume'){screen=pauseReturn;lastFrame=host.now();return;}
  if(id==='skip'){tutorial=false;game.setTutorial(false);return;}
  if(id==='sound'||id==='music'){
   const before=progress,music=musicEnabled();
   progress={...before,musicEnabled:id==='music'?!music:music,soundEnabled:id==='sound'?!before.soundEnabled:before.soundEnabled};
   if(!persist())progress=before;
   applyAudioSettings();
   return;
  }
  if(screen==='settings'&&(id==='music-lower'||id==='music-higher'||id==='sound-lower'||id==='sound-higher')){
   const kind=id.startsWith('music')?'music':'sound';
   const field=kind==='music'?'musicVolume':'soundVolume';
   const value=Math.max(0,Math.min(100,volumeFor(kind)+(id.endsWith('higher')?10:-10)));
   const before=progress;
   progress={...before,[field]:value};
   if(!persist()){progress=before;return;}
   applyAudioSettings();
   if(kind==='sound'&&progress.soundEnabled)host.sound.play('flip');
   return;
  }
  if(id==='home'||id==='exit'){if(challengeId)saveExit('home');else screen='home';return;}
  if(id==='restart'||id==='replay'){
   if(relayPlaying){startRelay(true);return;}
   if(roofPlaying){startRoofPart(roofPlaying.craft,true);return;}
   const n=game.state().level;
   const target=id==='restart'?trayData.current?.slotTarget:replaySlotTarget(n);
   // 旧盘的留格挑战可以续玩，重开换盘时不保留新盘无法达到的目标。
   start(n,target!==undefined&&target<campaignSlotTarget(n)?undefined:target);return;
  }
  if(id==='next'){if(trayActive()&&!saved&&!persist())return;const joined=joinedMainCat();if(joined&&companionCat!==joined.id&&!selectCompanion(joined.id))return;roomFromWin=undefined;if(game.state().level===levels.length)screen='end';else start(game.state().level+1);}
 }
 function controlAt(px:number,py:number){
  const buttons=controls();
  const direct=buttons.find(c=>!c.disabled&&px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);
  if(direct||screen!=='playing'||assist||!trayActive())return direct;
  const {rack}=trayPlayLayout(layout.height,layout.top,layout.bottom);
  if(px>=rack.x+rack.w-6-rackCellWidth(rack)&&px<=rack.x+rack.w&&py>=rack.y&&py<=rack.y+rack.h)
   return buttons.find(c=>c.id==='expand'&&!c.disabled);
 }
 function targetAt(x:number,y:number){
  const px=x/layout.unit,py=y/layout.unit;
  const c=controlAt(px,py);
  if(c)return `control:${screen}:${c.id}`;
  const b=layout.board;
  if(screen==='playing'&&!assist&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){const r=game.targetAt(px-b.x,py-b.y);if(r&&(!trayActive()||clipFor(activeTrayLevel(game.state().level),r.id)||fitsFullRack(r.id)))return `ribbon:${game.state().level}:${r.id}`;}
 }
 function input(x:number,y:number){
  advanceClock(host.now());
  const px=x/layout.unit,py=y/layout.unit;
  const c=controlAt(px,py);
  if(c){
   // 短屏上结算入口与用券按钮可能同位。只挡跨页原地连点，选包和免费续局不受限。
   if(c.id==='relay-start'&&relayEntryTap&&host.now()-relayEntryTap.at<350&&
     Math.hypot(x-relayEntryTap.x,y-relayEntryTap.y)<24)return;
   const from=screen;
   activate(c.id);
   relayEntryTap=from!=='recruitment'&&screen==='recruitment'&&daily.relay&&!daily.relay.run
    ?{x,y,at:host.now()}:undefined;
   return;
  }
  const b=layout.board;
  if(screen==='playing'&&!assist&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){host.sound.unlock();if(game.input(px-b.x,py-b.y)){const after=game.state();if(after.feedback.blocked)companionPerformance.react(companionCat,'blocked',catTime);else if(after.combo>0&&after.combo%5===0)companionPerformance.react(companionCat,'combo',catTime);if(mode?.definition.rulesPolicy==='tutorial-protected'&&tutorial&&after.removed.length){tutorial=false;game.setTutorial(false);}if(trayActive()){if(!after.feedback.blocked)checkTrayOutcome();}else if(after.mistakes.failed)fail();else if(!after.mistakes.completed)persist();}}
 }
 function text(label:string,x:number,y:number,size=16,color=paperPalette.ink,align='center',bold=false){ctx.fillStyle=color;ctx.font=paperFont(size,bold?700:500);ctx.textAlign=align;ctx.fillText(label,x,y);}
 function measureTextWidth(label:string,size=16,bold=false){ctx.font=paperFont(size,bold?700:500);const m=(ctx as {measureText?:(t:string)=>{width:number}}).measureText;return m?m.call(ctx,label).width:[...label].reduce((w,ch)=>w+(/[\x00-\xff]/.test(ch)?.56:1)*size,0);}
 function title(label:string,x:number,y:number,size=32){text(label,x,y,size,paperPalette.ink,'center',true);}
 function round(r:Rect,radius=20,c:CanvasContext=ctx){const {x,y,w,h}=r;c.beginPath();c.moveTo(x+radius,y);c.lineTo(x+w-radius,y);c.quadraticCurveTo(x+w,y,x+w,y+radius);c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);c.lineTo(x+radius,y+h);c.quadraticCurveTo(x,y+h,x,y+h-radius);c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);c.closePath();}
 function backdrop(){
  if(!host.createSurface){ctx.fillStyle=paperPalette.background;ctx.fillRect(0,0,360,layout.height);return;}
  const activeScene=screen==='home'&&trayMode?-1:screen==='workbench'||roofPlaying?6:screen==='memorial'?previewSceneId:sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1;
  const diorama=roomBackdropImage(host.art,activeScene);
  const mode=screen==='memorial'?'display':['playing','pause','deadlock','failure','timeout'].includes(screen)?'board':'standard';
  if(!matSurface||matMaterial!==host.art.images.materials||roomImage!==host.art.images.environments||roomDetails!==host.art.images.roomDetails||roomScene!==activeScene||diorama!==dioramaImage||diorama&&mode!==dioramaMode){
   matMaterial=host.art.images.materials;roomImage=host.art.images.environments;roomDetails=host.art.images.roomDetails;roomScene=activeScene;
   dioramaImage=diorama;dioramaMode=mode;matSurface=host.createSurface(width,height);
   const c=matSurface.ctx,rect={x:0,y:0,w:360,h:layout.height};
   c.save();c.scale(layout.unit,layout.unit);
   if(diorama){
    const cat=mode==='display'?memorialLayout().stageCat:undefined;
    drawRoomBackdrop(c,diorama,rect,mode==='board',cat&&cat.y+cat.h-8,cat&&activeScene===5?.78:undefined);
   }else if(activeScene===-1)paperTexture(c,rect,host.art);
   else paperRoom(c,rect,host.art,activeScene,host.createSurface);
   drawRoomTint(c,activeScene,rect);
   c.restore();
  }
  ctx.drawImage(matSurface.image,0,0,360,layout.height);
  if(activeScene!==6&&activeScene!==-1&&(!diorama||activeScene===1||activeScene===4))roomLight.draw(ctx,layout.height,ambientTime,host.reducedMotion,diorama?.38:1);
  if(diorama&&mode!=='standard')roomPaperLife.draw(ctx,activeScene,layout.height,ambientTime,mode==='board',host.reducedMotion);
  if(['levels','cats','recruitment','recruitment-probability','exchange','daily-ticket','featured'].includes(screen)){
   ctx.fillStyle='#f5f2e944';ctx.fillRect(0,0,360,layout.height);
  }
 }
 function drawHeader(...dividers:number[]){
  const {x,y,w}=layout.header;
  paperSlip(ctx,host.art,{x,y:y+3,w,h:44});
  ctx.fillStyle='#bba27c67';
  for(const divider of dividers)ctx.fillRect(divider,y+15,1,20);
 }
 function heading(label:string){
  drawHeader();
  const edge=layout.header.x+layout.header.w;
  ctx.fillStyle='#a45031';
  ctx.beginPath();ctx.moveTo(edge-10,layout.header.y+3);ctx.lineTo(edge-5,layout.header.y+3);ctx.lineTo(edge,layout.header.y+8);ctx.lineTo(edge,layout.header.y+13);ctx.closePath();ctx.fill();
  title(label,180,layout.header.y+32,22);
 }
 function drawHeaderControl(c:Control){
  let icon:PaperNavIcon|undefined;
  if(c.label===words.back||c.id==='exit'||c.id==='daily-home')icon='left';
  else if(c.id==='pause')icon='pause';
  else if(c.id==='settings')icon='settings';
  else if(c.id==='memorial')icon='room';
  else if(screen==='home'&&c.id==='cats')icon='book';
  else if(screen==='home'&&c.id==='recruitment')icon='letter';
  const size=c.fontSize??14,x=c.x+c.w/2+(icon?9:0),y=c.y+c.h/2;
  if(screen==='win'||screen==='windmill')paperSlip(ctx,host.art,{x:c.x,y:c.y+3,w:c.w,h:44});
  if(icon)paperNavIcon(ctx,icon,x-c.label.length*size/2-12,y);
  text(c.label,x,y+5,size,c.disabled?paperPalette.muted:paperPalette.ink);
 }
 function sceneArt(id:number,r:Rect){
  ctx.save();round(r,6);ctx.clip();ctx.fillStyle='#eee4d0';ctx.fillRect(r.x,r.y,r.w,r.h);
  const diorama=roomBackdropImage(host.art,id),image=host.art.images.environments;
  if(diorama)drawRoomThumb(ctx,diorama,r);
  else if(image){const {x,y,w:sw,h:sh}=paperRoomTile(image,id),scale=Math.max(r.w/sw,r.h/sh),w=sw*scale,h=sh*scale;ctx.drawImage(image,x,y,sw,sh,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);}
  ctx.restore();
 }
 function keepsake(scene:number,index:number,r:Rect){return paperKeepsake(ctx,host.art,scene,index,r);}
 function playRoomProp(id:string){
  const prop=roomInteractions(host.art,sceneDisplay.enabledDecorIds,previewSceneId,memorialLayout().stageCat,layout.height).find(p=>p.id===id);
  if(!prop)return;
  const key=`${previewSceneId}:${prop.slot}`;
  if(ambientTime-(roomPropLastUse.get(key)??-Infinity)<roomPropCooldown)return;
  roomPropLastUse.set(key,ambientTime);roomPropAt=ambientTime;roomPropScene=previewSceneId;roomPropId=id;roomCatActions.prop(previewSceneId===5?3:2,ambientTime);host.sound.play(prop.sound);
 }
 function roomDecor(cat:Rect,scene:number,large=false,age=Infinity,coaster=false){
  const view=screen==='memorial'?'memorial':screen==='home'?'home':large||screen==='win'?'display':'play';
  const rack=view==='play'&&trayActive()?trayPlayLayout(layout.height,layout.top,layout.bottom).rack:undefined;
  return drawRoomKeepsakes(ctx,host.art,sceneDisplay.enabledDecorIds,scene,cat,view,layout.height,age,!!host.reducedMotion,coaster,rack);
 }
 function drawMemorial(){
  const v=sceneView()!,scene=v.scenes.find(s=>s.id===previewSceneId)!,y=layout.header.y,m=memorialLayout();
  const diorama=roomBackdropImage(host.art,scene.id),night=scene.id===6&&diorama;
  heading(sceneWords.memorial);
  if(diorama&&!night)paperSlip(ctx,host.art,{x:111,y:y+54,w:138,h:35},'light');
  text(scene.name,180,y+80,22,night?'#fff3d9':paperPalette.ink,'center',true);
  const {cat,stageCat}=m;
  const workLevel=highestMainLevel();
  if(scene.id===1&&workLevel>=1&&workLevel<=9){
   const bench={x:32,y:cat.y+cat.h-35,w:54,h:34};
   paperSlip(ctx,host.art,bench,'recessed');
   const work={x:bench.x+6,y:bench.y+3,w:42,h:26};
   if(workLevel<5)drawCoasterWork(ctx,host.art,work,workLevel);
   else drawVaseWork(ctx,work,workLevel);
  }
  ctx.save();ctx.fillStyle='#ad8e6429';ctx.beginPath();ctx.ellipse(181,cat.y+cat.h+4,cat.w*.54,13,0,0,Math.PI*2);ctx.fill();ctx.restore();
  const prop=roomPropId&&scene.id===roomPropScene?roomInteractions(host.art,sceneDisplay.enabledDecorIds,scene.id,stageCat,layout.height).find(p=>p.id===roomPropId):undefined;
  const age=prop?ambientTime-roomPropAt:Infinity,moving=!host.reducedMotion;
  const coaster=prop?.id==='room-coaster';
  const action=roomCatActions.view(companionCat,ambientTime);
  const hasAction=!!action&&!!roomCatAtlas(host.art,companionCat);
  roomDecor(stageCat,scene.id,true,age,coaster);
  const windmillAge=ambientTime-windmillSpinAt;
  if(windmill.placed&&scene.id===1){
   const r=roomWindmill(),turn=Math.min(1,Math.max(0,windmillAge/1400));
   const x=r.x+r.w/2,y=r.y+25;
   paperSlip(ctx,host.art,{x:x-24,y:y+29,w:48,h:9},'recessed');
   drawWindmill(ctx,x,y,51,windmill.leaves.map(leaf=>leaf.color),host.reducedMotion?0:Math.PI*6*(1-(1-turn)**3));
  }
  ctx.save();
  const turnStart=coaster?0:scene.id===3?200:220,turnEnd=coaster?410:scene.id===5?1200:1150;
  if(!hasAction&&moving&&age>=turnStart&&age<turnEnd){
   const x=cat.x+cat.w/2,ground=cat.y+cat.h;
   const look=Math.sin(Math.PI*(age-turnStart)/(turnEnd-turnStart));
   const facesRight=['orange','calico','british','siamese'].includes(companionCat);
   ctx.translate(x+(coaster?9:scene.id===5?-8:0)*look,ground);
   ctx.rotate((coaster ? .075 : scene.id===4?-.07:scene.id===3?.05:-.045)*look);
   if(facesRight!==coaster)ctx.scale(-1,1);
   ctx.translate(-x,-ground);
  }
  if(!action||!drawRoomCatFrame(ctx,host.art,companionCat,cat,action.frame,action.age,!!host.reducedMotion))catPortrait(companionCat,cat);
  ctx.restore();
  if(windmill.placed&&scene.id===1&&windmillAge>=0&&windmillAge<1700){
   const y=roomWindmill().y+66;
   paperSlip(ctx,host.art,{x:211,y,w:125,h:24},'light');
   text(windmillWords.catLine(catName()),273.5,y+16,10);
  }
  if(hasAction&&action.touched&&action.age>=0&&action.age<950)
   drawPetBurst(cat.x+cat.w*.66,cat.y+cat.h*.22,action.age,companionCat,!!action.combo);
  if(hasAction&&action.touched&&action.frame!==3){
   const label=roomCatCopy.lines[companionCat][action.frame];
   const tag={x:108,y:stageCat.y+(stageCat.h>180?18:-15),w:144,h:25};
   drawPopTag(tag,action.age,label,11,'light');
  }
  if(prop&&!coaster)drawRoomPropEffect(ctx,scene.id,prop.prop,age,!!host.reducedMotion);
  const bubbleEnd=moving?roomPropDuration:scene.id===1?roomPropDuration:1200;
  if(prop&&age>=(moving?turnStart:0)&&age<bubbleEnd){
   const tag={x:202,y:Math.max(layout.header.y+106,m.hero.y+8),w:122,h:25};
   ctx.save();ctx.globalAlpha=Math.min(1,(bubbleEnd-age)/220);paperSlip(ctx,host.art,tag,'light');
   text(prop.line,tag.x+tag.w/2,tag.y+17,11);ctx.restore();
  }
  else if(roomFromWin&&scene.id===1){
   const line=roomFromWin.id===WINDOW_VASE.id?vaseCraftCopy.placed:roomFromWin.slotIndex===1?firstCraftCopy.placed:
    `${keepsakeCraft(1,roomFromWin.slotIndex-1).name}摆好了。`;
   const size=11;
   const width=line===firstCraftCopy.placed?Math.max(128,Math.ceil(measureTextWidth(line,size))+24):128;
   const tag={x:180-width/2,y:Math.max(layout.header.y+101,m.hero.y+4),w:width,h:23};
   paperSlip(ctx,host.art,tag,'light');text(line,180,tag.y+16,size);
  }
  if(!host.art.images.environments||scene.slots.some(s=>s.owned&&s.placeholder))text(fresh.artUnavailable,180,m.hero.y+m.hero.h-2,11,paperPalette.muted);
  const first=Math.min(3,Math.max(0,previewSceneId-2));
  v.scenes.slice(first,first+3).forEach((item,i)=>{
   const x=18+i*110,thumb={x:x+5,y:m.sceneY+3,w:94,h:42};
   if(item.open)sceneArt(item.id,thumb);
   else{
    paperSlip(ctx,host.art,thumb,'recessed');
    paperNavIcon(ctx,'lock',x+52,m.sceneY+16,paperPalette.muted);
    text(fresh.unlock(item.opensAfter),x+52,m.sceneY+37,10,paperPalette.muted);
   }
   if(item.id===scene.id){ctx.strokeStyle=paperPalette.teal;ctx.lineWidth=1.4;round({x,y:m.sceneY-2,w:104,h:71},8);ctx.stroke();}
  });
  const allFuture=scene.slots.every(slot=>!slot.owned&&slot.mainLevel>levels.length),rooftopScene=scene.id===6;
  const roomHeading=rooftopScene?sceneWords.nightDecor:allFuture?fresh.futureChapter:sceneWords.roomCrafts;
  paperSlip(ctx,host.art,{x:18,y:m.itemY-28,w:Math.max(72,Math.ceil(measureTextWidth(roomHeading,12)+18)),h:20},'light');
  text(roomHeading,26,m.itemY-14,12,paperPalette.muted,'left');
  paperSlip(ctx,host.art,{x:286,y:m.itemY-28,w:54,h:20},'light');
  text(fresh.decorCount(scene.slots.filter(s=>s.owned).length),313,m.itemY-14,12,paperPalette.teal,'center',true);
  scene.slots.forEach((slot,i)=>{
   const r={x:18+i*82,y:m.itemY,w:78,h:100};
   paperSlip(ctx,host.art,r,slot.enabled?'active-soft':'light');
   ctx.save();if(!slot.owned)ctx.globalAlpha=.62;
   if(!keepsake(scene.id,i,{x:r.x+6,y:r.y+3,w:66,h:54})){
    ctx.strokeStyle='#baa68288';ctx.lineWidth=.9;ctx.setLineDash([3,3]);
    round({x:r.x+15,y:r.y+12,w:48,h:38},6);ctx.stroke();ctx.setLineDash([]);
    paperPaw(ctx,r.x+39,r.y+31,14,'#c2ae8988');
   }
   ctx.restore();
   text(slot.name,r.x+39,r.y+70,11.5,paperPalette.ink);
   if(slot.enabled){ctx.fillStyle=paperPalette.teal;ctx.beginPath();ctx.ellipse(r.x+67,r.y+10,3.8,3.8,0,0,Math.PI*2);ctx.fill();}
   if(slot.owned){
    paperSlip(ctx,host.art,{x:r.x+12,y:r.y+78,w:54,h:17},slot.enabled?'selected':'recessed');
    text(slot.enabled?fresh.placed:fresh.place,r.x+39,r.y+90,10,slot.enabled?'#fffaf0':paperPalette.ink);
   }else if(rooftopScene){
    const craft=rooftopCrafts.find(c=>c.decorId===slot.id);
    if(craft)text(roofOpen()?sceneWords.rooftopStep(rooftop.parts[craft.id]):sceneWords.rooftopLocked,r.x+39,r.y+89,10,'#7b6c54');
   }else if(!allFuture)text(slot.mainLevel>levels.length?fresh.futureChapter:fresh.unlock(slot.mainLevel),r.x+39,r.y+89,10,'#7b6c54');
  });
  const bottomNote=sceneNotice||(scene.id>1&&!hasKeepsakeArt(host.art,scene.id)?sceneWords.futureDecor:'');
  if(bottomNote){
   const nw=Math.min(324,Math.max(96,Math.ceil(measureTextWidth(bottomNote,11)+22)));
   const ny=layout.height-layout.bottom-26;
   paperSlip(ctx,host.art,{x:180-nw/2,y:ny,w:nw,h:19},'light');
   text(bottomNote,180,ny+13,11,sceneNotice===sceneWords.saveFailed?paperPalette.red:paperPalette.muted);
  }
 }
 function stat(label:string,value:string,x:number,y:number,pulse=0){text(label,x,y,12,paperPalette.muted);ctx.save();ctx.translate(x,y+27);ctx.scale(1+pulse,1+pulse);text(value,0,0,26);ctx.restore();}
 function catName(){return catRules.cats.find(cat=>cat.id===companionCat)!.name;}
 function joinedMainCat(){
  if((screen!=='win'&&(screen!=='memorial'||!roomFromWin))||!mainMode||sideGame()||!saved)return;
  const before=runRewardsBefore?.cats,level=game.state().level;
  return before&&catRules.cats.find(c=>c.acquisition==='first_clear_direct_grant'&&c.unlockMainLevel===level&&!before.includes(c.id)&&ownedCats().includes(c.id));
 }
 function clearNextLabel(){
  const cat=joinedMainCat(),level=game.state().level,final=level===levels.length;
  return cat?(final?clearCopy.joinHome(cat.name):cat.id==='calico'?paperCopy.bringCalico:clearCopy.join(cat.name)):final?(trayActive()?clearCopy.journey:words.finish):trayActive()&&level<=5?clearCopy.nextNumber(level+1):copy.next;
 }
 function companionRect(){if(trayActive())return trayPlayLayout(layout.height,layout.top,layout.bottom).companion;return {x:19,y:layout.decoration.y,w:86,h:78};}
 function drawPopTag(tag:Rect,age:number,label:string,size=11,tone:'light'|'default'='default',color=paperPalette.ink){
  const s=host.reducedMotion||age<0||age>=180?1:.86+.14*Math.sin(Math.min(1,age/180)*Math.PI*.65)/.89;
  ctx.save();
  ctx.translate(tag.x+tag.w/2,tag.y+tag.h/2);
  ctx.scale(s,s);
  const local={x:-tag.w/2,y:-tag.h/2,w:tag.w,h:tag.h};
  if(tone==='light')paperSlip(ctx,host.art,local,'light');
  else paperSlip(ctx,host.art,local);
  text(label,0,local.y+tag.h*.67,size,color);
  ctx.restore();
 }
 function petSpring(age:number,win=false){
  if(host.reducedMotion||age<0||age>=480)return {lift:0,squash:0,tilt:0};
  const t=age/480;
  const hop=Math.sin(Math.PI*Math.min(1,age/280))*(1-t*.35);
  const squash=Math.sin(Math.PI*2.2*t)*Math.exp(-t*2.6)*(win?.11:.09);
  const tilt=Math.sin(Math.PI*2*t)*Math.exp(-t*2.2)*.075;
  return {lift:hop*(win?12:8),squash,tilt};
 }
 function drawCatActionPose(id:CatId,r:Rect,moment:CatMoment,age:number,serial:number,win:boolean){
  if(host.reducedMotion||age<0)return false;
  if(moment==='pet'&&age<1150){
   const roomImg=roomCatAtlas(host.art,id);
   if(roomImg){
    const frame=(Math.max(0,serial-1)%3) as RoomCatTouch;
    return drawRoomCatFrame(ctx,host.art,id,r,frame,age,false);
   }
   const catchImg=paperCatchAsset(host.art,id);
   if(catchImg){
    const frame=age<240?0:2;
    const size=Math.min(r.w,r.h);
    const x=r.x+(r.w-size)/2,y=r.y+r.h-size+(id==='orange'?0:18/384*size);
    ctx.drawImage(catchImg,frame%2*384,Math.floor(frame/2)*384,384,384,x,y,size,size);
    return true;
   }
  }
  if(win&&moment==='win'&&age<1100){
   const catchImg=paperCatchAsset(host.art,id);
   if(catchImg){
    const frame=age<360?0:2;
    const size=Math.min(r.w,r.h);
    const x=r.x+(r.w-size)/2,y=r.y+r.h-size+(id==='orange'?0:18/384*size);
    ctx.drawImage(catchImg,frame%2*384,Math.floor(frame/2)*384,384,384,x,y,size,size);
    return true;
   }
   if(roomCatAtlas(host.art,id))return drawRoomCatFrame(ctx,host.art,id,r,2,age,false);
  }
  return false;
 }
 function interactiveCat(r:Rect,reach=0,id=companionCat){
  const p=companionPerformance.view(catTime,host.reducedMotion,screen==='win');
  const win=screen==='win';
  const actionPose=!host.reducedMotion&&(p.moment==='pet'&&p.age>=0&&p.age<1150||win&&p.moment==='win'&&p.age>=0&&p.age<1100)&&(!!roomCatAtlas(host.art,id)||!!paperCatchAsset(host.art,id));
  if(actionPose){
   const drawn=drawCatActionPose(id,r,p.moment,p.age,p.serial,win);
   if(drawn){
    if(p.moment==='pet'&&p.age>=0&&p.age<950)
     drawPetBurst(r.x+r.w*.72,r.y+r.h*.22,p.age,id,win);
    return;
   }
  }
  const brace=host.reducedMotion?0:Math.max(reach,p.moment==='catch'?Math.max(0,1-p.age/200):0);
  const spring=p.moment==='pet'?petSpring(p.age,win):{lift:0,squash:0,tilt:0};
  const pose=catCatch[id];
  ctx.save();ctx.translate(r.x+r.w/2+p.shift+brace*(pose?.shift??4),r.y+r.h-p.lift-spring.lift+brace*(pose?.bow??2));
  ctx.rotate(p.lean+spring.tilt+brace*.055);ctx.scale(1+p.squash+spring.squash+brace*.026,1-p.squash-spring.squash-brace*.035);
  const local={x:-r.w/2,y:-r.h,w:r.w,h:r.h};
  if(id!=='orange'||!drawOrangeMotion(ctx,host.art,local,catTime,p.moment,p.age,host.reducedMotion))catPortrait(id,local);
  ctx.restore();
  if(host.reducedMotion&&p.line&&(p.moment==='pet'||p.moment==='hint'))
   paperPaw(ctx,r.x+r.w*.77,r.y+r.h*.20,Math.min(16,r.h*.19),'#9d663d');
  if(p.moment==='pet'&&p.age>=0&&p.age<950)
   drawPetBurst(r.x+r.w*.72,r.y+r.h*.22,p.age,id,win);
  else drawAffection(r.x+r.w*.72,r.y+r.h*.22,p.affection,id);
 }
 function drawPetSymbol(id:CatId){
  if(id==='orange'||id==='ragdoll'){
   ctx.fillStyle=id==='orange'?paperPalette.red:'#c97a72';
   ctx.strokeStyle='#fffaf0cc';ctx.lineWidth=1.4;
   ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(-15,-2,-6,-14,0,-5);ctx.bezierCurveTo(6,-14,15,-2,0,8);ctx.fill();ctx.stroke();
  }else if(id==='calico'||id==='tabby'){
   paperPaw(ctx,0,1,id==='calico'?13:15,id==='calico'?'#b87e52':paperPalette.red);
  }else if(id==='american'||id==='black'){
   ctx.fillStyle=id==='american'?paperPalette.ochre:paperPalette.teal;
   ctx.strokeStyle='#fffaf0cc';ctx.lineWidth=1.1;
   ctx.beginPath();ctx.moveTo(0,-9);ctx.quadraticCurveTo(2,-2,8,0);ctx.quadraticCurveTo(2,2,0,9);
   ctx.quadraticCurveTo(-2,2,-8,0);ctx.quadraticCurveTo(-2,-2,0,-9);ctx.fill();ctx.stroke();
  }else{
   ctx.fillStyle=id==='siamese'?paperPalette.red:'#c49263';
   ctx.strokeStyle='#fffaf0cc';ctx.lineWidth=1.2;
   ctx.beginPath();ctx.moveTo(0,6);ctx.bezierCurveTo(-11,-1,-4,-10,0,-3);ctx.bezierCurveTo(4,-10,11,-1,0,6);ctx.fill();ctx.stroke();
  }
 }
 function drawPetBurst(x:number,y:number,age:number,id:CatId,intense=false){
  if(host.reducedMotion||age<0||age>=950)return;
  if(age<340){
   const rt=age/340,ease=1-(1-rt)**2;
   ctx.save();
   ctx.globalAlpha*=(1-rt)*.48;
   ctx.strokeStyle=id==='black'||id==='american'?paperPalette.teal:paperPalette.ochre;
   ctx.lineWidth=2.2-rt*1.2;
   ctx.beginPath();ctx.ellipse(x,y+4,7+ease*26,7+ease*26,0,0,Math.PI*2);ctx.stroke();
   ctx.restore();
  }
  const specks=intense
   ?[{dx:0,dy:0,delay:0,scale:.95,rise:34,sway:5},{dx:-18,dy:8,delay:55,scale:.66,rise:28,sway:-6},{dx:18,dy:6,delay:90,scale:.72,rise:31,sway:6},{dx:-10,dy:-8,delay:130,scale:.56,rise:38,sway:4},{dx:12,dy:-6,delay:165,scale:.58,rise:36,sway:-5}]
   :[{dx:0,dy:0,delay:0,scale:.9,rise:30,sway:5},{dx:-16,dy:8,delay:65,scale:.62,rise:25,sway:-5},{dx:16,dy:6,delay:115,scale:.66,rise:27,sway:5}];
  for(const s of specks){
   const local=age-s.delay;
   if(local<0||local>=780)continue;
   const t=local/780;
   const alpha=t<.18?t/.18:1-(t-.18)/.82;
   const pop=t<.22?.55+.55*Math.sin(t/.22*Math.PI*.65):1-.12*(t-.22);
   ctx.save();
   ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));
   ctx.translate(x+s.dx+Math.sin(t*Math.PI*2)*s.sway,y+s.dy-t*s.rise);
   ctx.scale(s.scale*pop,s.scale*pop);
   drawPetSymbol(id);
   ctx.restore();
  }
 }
 function drawAffection(x:number,y:number,alpha:number,id:CatId){
  if(alpha<=0)return;
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y-(1-alpha)*12);ctx.scale(.78,.78);
  drawPetSymbol(id);
  ctx.restore();
 }
 function catPortrait(id:CatId,r:Rect){
  const p=companionPerformance.view(catTime,host.reducedMotion);if(id==='orange'&&drawOrangeMotion(ctx,host.art,r,catTime,screen==='win'?p.moment:'greeting',p.age,host.reducedMotion))return;
  if(paperCat(ctx,host.art,id,r))return;
  if(host.art.status==='loading'&&(screen==='home'||screen==='playing')){
   paperPaw(ctx,r.x+r.w*.5,r.y+r.h*.76,Math.min(r.w,r.h)*.46,'#b28a59');
   return;
  }
  text(catRules.cats.find(cat=>cat.id===id)!.name,r.x+r.w/2,r.y+r.h/2,Math.min(16,r.h*.25));
  if(r.w>100)text(paperCopy.loadingCat,r.x+r.w/2,r.y+r.h/2+20,12,paperPalette.muted);
 }
 function completionStamp(label:string,y:number,size:number,scale=1){
  ctx.save();ctx.translate(180,y);ctx.rotate(-.055);ctx.scale(scale,scale);
  // 印在明信纸上，新场景的窗棂或灯影不会穿过红字。
  paperSlip(ctx,host.art,{x:-88,y:-32,w:176,h:64});
  ctx.strokeStyle=paperPalette.red;ctx.lineWidth=1.8;round({x:-81,y:-27,w:162,h:54},7);ctx.stroke();ctx.lineWidth=.6;round({x:-77,y:-23,w:154,h:46},4);ctx.stroke();
  text(label,0,size*.32,size,paperPalette.red);ctx.restore();
 }
 function warmPaperLight(x:number,y:number,w:number,h:number,strength:number){
  if(strength<=0)return;
  ctx.save();ctx.globalAlpha=strength;
  const tint=ctx.createLinearGradient(x,y-h,x,y+h);
  tint.addColorStop(0,'#fff3cc00');tint.addColorStop(.55,'#ffe1a8a8');tint.addColorStop(1,'#fff3cc00');
  ctx.fillStyle=tint;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 function drawLastBundle(level:number,x:number,foot:number,w:number){
  const color=deliveredBundles.at(-1)?.color??packedColors(activeTrayLevel(level),trayBoard.removed).at(-1);
  const h=w*213/283;
  if(color!==undefined)paperBundle(ctx,host.art,color,{x,y:foot-h,w,h});
 }
 function rooftopPiece(slot:number,box:Rect,step:number){
  if(step===3&&paperKeepsake(ctx,host.art,6,slot,box))return;
  if(step===0){
   ctx.save();ctx.globalAlpha=.31;
   const hasPattern=paperKeepsake(ctx,host.art,6,slot,box);ctx.restore();
   if(hasPattern)return;
  }
  const size=Math.min(box.w,box.h),unit=size/100;
  ctx.save();ctx.translate(box.x+(box.w-size)/2,box.y+(box.h-size)/2);ctx.scale(unit,unit);
  const tent=slot===3;
  const piece=(points:readonly (readonly [number,number])[],color:string)=>{
   ctx.beginPath();ctx.moveTo(...points[0]);
   for(const point of points.slice(1))ctx.lineTo(...point);
   ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#836b4d80';ctx.lineWidth=.7;ctx.stroke();
  };
  if(step===0)ctx.globalAlpha=.26;
  if(tent){
   piece([[10,89],[50,15],[90,89]],'#d5c5a2');
   piece([[18,89],[48,24],[55,27],[39,89]],'#31545c');
   piece([[65,89],[56,29],[81,89]],'#496570');
   if(step>=2)piece([[35,89],[50,50],[67,89]],'#fff0cc');
   if(step>=3)piece([[50,45],[52,51],[58,52],[53,55],[54,61],[50,58],[45,61],[46,55],[42,52],[48,51]],'#d3a755');
  }else{
   piece([[24,80],[74,80],[78,88],[69,94],[30,94],[22,89]],'#97897a');
   if(step>=2){
    ctx.fillStyle='#f3deac';ctx.strokeStyle='#b89a71';
    ctx.beginPath();ctx.ellipse(51,49,31,31,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    piece([[20,78],[20,64],[34,57],[52,68],[62,62],[81,71],[78,82],[25,82]],'#fbf1da');
   }
   if(step>=3)piece([[66,23],[68,30],[75,32],[68,34],[66,41],[64,34],[57,32],[64,30]],'#d4a650');
  }
  ctx.restore();
 }
 function drawRooftop(){
  const r=resultLayout(layout.height,layout.top,layout.bottom);
  if(roofPlaying){
   const craft=rooftopCraft(roofPlaying.craft),step=rooftop.parts[craft.id],part=craft.parts[roofPlaying.step];
   paperMount(ctx,host.art,r.panel);
   title(saved?roofWords.made(part.name):words.saveFailed,180,r.titleY,29);
   text(craft.name,180,r.noteY,15,paperPalette.muted);
   const size=Math.min(148,r.cat.h*.82);
   // 存档在末卷点下时完成；等接包结束、结算真正出现才开始手作演出。
   const age=catTime-clearedAt;
   const moon=saved&&craft.id==='lamp'&&step===3&&ownedCats().includes('american');
   const ground=r.cat.y+r.cat.h;
   const box={x:191,y:moon?ground-size*.91:r.cat.y+(r.cat.h-size)/2,w:size,h:size};
   const cat={...r.cat,x:moon?47:31,w:151};
   if(moon){
    const light=host.reducedMotion?1:Math.min(1,Math.max(0,(age-370)/275));
    warmPaperLight(box.x+size*.39,box.y+size*.49,size*.60,size*.58,.78*light);
    ctx.save();ctx.fillStyle='#925d3026';ctx.beginPath();
    ctx.ellipse(cat.x+cat.w/2,ground-2,size*.39,size*.042,0,0,Math.PI*2);
    ctx.fill();ctx.beginPath();ctx.ellipse(box.x+size*.5,ground-1,size*.32,size*.037,0,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   if(!moon||!drawMoonCat(ctx,host.art,cat,age,!!host.reducedMotion))catPortrait(moon?'american':companionCat,cat);
   if(age>=0&&age<650&&!host.reducedMotion){
    const reveal=Math.max(0,(age-230)/420);
    if(reveal<.5)rooftopPiece(craft.slot,box,Math.max(0,step-1));
    else{
     ctx.save();
     const scale=1-.055*(1-reveal)*2;
     ctx.translate((box.x+size/2)*(1-scale),(box.y+size*.91)*(1-scale));ctx.scale(scale,scale);
     rooftopPiece(craft.slot,box,step);ctx.restore();
    }
   }else rooftopPiece(craft.slot,box,step);
   if(age>=0&&age<650&&!host.reducedMotion){
    const t=Math.min(1,age/650);
    ctx.save();ctx.globalAlpha=1-t;
    const w=54*(1-.3*t);
    paperBundle(ctx,host.art,part.color,{x:moon?153+t*56:119+t*82,y:box.y+box.h*(.79-t*.33),w,h:w*213/283});
    ctx.restore();
   }
   text(roofWords.progress(step),180,r.statsY+26,15,paperPalette.teal);
   if(step<3)text(roofWords.left(craft.parts.slice(step).map(rest=>rest.name)),180,r.statsY+45,12,paperPalette.muted);
   return;
  }
  heading(roofWords.table);
  const bottom=layout.height-layout.bottom,cardY=Math.max(layout.header.y+95,bottom*.27);
  rooftopCrafts.forEach((craft,i)=>{
   const step=rooftop.parts[craft.id],x=21+i*159,w=152,h=Math.min(260,bottom-119-cardY);
   paperMount(ctx,host.art,{x,y:cardY,w,h});
   const size=Math.min(125,h*.51);
   rooftopPiece(craft.slot,{x:x+(w-size)/2,y:cardY+8,w:size,h:size},step);
   const center=x+w/2,labelY=cardY+size+25;
   text(craft.name,center,labelY,17,paperPalette.ink);
   text(roofWords.progress(step),center,labelY+25,12,paperPalette.teal);
   if(step<3){
    const part=craft.parts[step];
    text(part.plan,center,labelY+48,10,paperPalette.muted);
    paperBundle(ctx,host.art,part.color,{x:center-13,y:labelY+57,w:26,h:19.6});
   }
  });
  const catY=cardY+Math.min(260,bottom-119-cardY)+5;
  const catSize=Math.min(113,bottom-111-catY);
  if(catSize>=55)catPortrait(companionCat,{x:180-catSize/2,y:catY,w:catSize,h:catSize});
 }
 function drawEnding(scene:number){
  const r=resultLayout(layout.height,layout.top,layout.bottom),heroY=r.panel.y+86,foot=r.statsY-22;
  const cat={x:74,y:heroY,w:164,h:foot-heroY};
  completionStamp(clearCopy.stacked,r.titleY-11,29);
  text(clearCopy.clearedCount(Object.keys(progress.bests).length),180,r.noteY+10,14,paperPalette.muted);
  ctx.fillStyle='#ae91652a';ctx.beginPath();ctx.ellipse(178,foot+1,114,10,0,0,Math.PI*2);ctx.fill();
  roomDecor(cat,scene,true);catPortrait(companionCat,cat);
  drawLastBundle(game.state().level,212,foot,73);
  paperSlip(ctx,host.art,{x:64,y:r.statsY,w:232,h:61});
  text(copy.totalLabel,85,r.statsY+35,14,paperPalette.muted,'left');
  text(String(totalScore(progress.bests)),274,r.statsY+41,32,paperPalette.ink,'right');
 }
 function coasterStage(reward:ReturnType<typeof clearRewards>){return saved&&game.state().level<=5?(reward.windowCraft?.slotIndex===1?5:reward.coasterWork):0;}
 function coasterCatRect(r:ReturnType<typeof clearLayout>,stage:number):Rect{
  const pressing=stage===5&&companionCat==='orange'&&host.art.images.keepsakes&&roomCatAtlas(host.art,'orange');
  return {...r.cat,x:pressing?61:38,w:177};
 }
 function craftProgress(x:number,y:number,step:number,compact=false){
  const pitch=compact?13:16;
  for(let i=0;i<5;i++){
   ctx.fillStyle=i<step?roomTone(paperChapterAt(game.state().level)).ink:'#d9c8a8';
   paperCutPath(ctx,{x:x+i*pitch,y,w:pitch-4,h:5},1);ctx.fill();
  }
  text(firstCraftCopy.step(step),x+5*pitch+6,y+6,10,paperPalette.muted,'left');
 }
 function replaySlotTarget(level:number){
  if(sideGame()||level<6||levels!==trayMainLevels||highlight?.kind==='streak')return;
  const best=trayData.multiRoundRecords?trayData.bestSevenSlots?.[level]:undefined;
  if(best===undefined)return 7;
  if(best>campaignSlotTarget(level))return best-1;
 }
 function sevenReplayLabel(){
  const goal=replaySlotTarget(game.state().level);
  if(goal===7)return clearCopy.replaySeven;
  return goal?clearCopy.trySlots(goal):copy.replay;
 }
 function drawClear(){
  const r=clearLayout(layout.height,layout.top,layout.bottom),s=gameView(),reward=clearRewards(),card=r.reward;
  const stage=coasterStage(reward),cat=stage?coasterCatRect(r,stage):r.cat;
  const improved=saved&&previousClearTime!==undefined&&runElapsed<previousClearTime&&formatRunTime(runElapsed)!==formatRunTime(previousClearTime);
  const joined=joinedMainCat(),pendingCalico=!stage&&saved&&firstClearCalicoProgress&&!ownedCats().includes('calico');
  const note=joined?`${copy.level(s.level)} · ${catPersonalityCopy[joined.id].trait}`:pendingCalico?`${copy.level(s.level)} · ${clearCopy.calicoProgress(firstClearCalicoProgress,calicoLevel)}`:copy.level(s.level);
  const compact=r.panel.h<500,noteY=r.noteY-8,noteWidth=Math.min(256,Math.max(76,Math.ceil(measureTextWidth(note,14)+22)));
  paperSlip(ctx,host.art,{x:180-noteWidth/2,y:noteY-15,w:noteWidth,h:20});
  text(note,180,noteY,14,paperPalette.muted);
  const moment=saved&&!joined&&!stage?highlight:undefined;
  const stamp=joined?clearCopy.catArrived(joined.name):moment?clearCopy.moments[moment.kind]:clearCopy.stamp;
  completionStamp(stamp,r.titleY-(compact?5:10),joined?27:moment?30:34,compact?.82:1);
  if(joined)warmPaperLight(180,r.hero.y+r.hero.h*.55,77,r.hero.h*.42,.44);
  const bundleWidth=Math.min(86,r.hero.h*1.28),foot=r.hero.y+r.hero.h;
  const craftCat=stage===5&&companionCat==='orange'?'orange':joined?.id==='calico'&&reward.windowCraft?.slotIndex===4?'calico':undefined;
  const showCraft=craftCat&&host.art.images.keepsakes&&roomCatAtlas(host.art,craftCat);
  if(stage&&!showCraft){
   paperSlip(ctx,host.art,{x:50,y:foot-14,w:258,h:21},'light');
   const work={x:213,y:foot-(stage===5?63:77),w:87,h:72};
   const reveal=host.reducedMotion?1:Math.min(1,Math.max(0,(catTime-clearedAt-135)/310));
   ctx.save();ctx.globalAlpha=reveal;ctx.translate(0,(1-reveal)*8);
   if(stage===5){if(!keepsake(1,0,work))paperPaw(ctx,256,foot-26,42,paperPalette.ochre);}
   else drawCoasterWork(ctx,host.art,work,stage);
   ctx.restore();
  }else if(!stage){
   ctx.save();ctx.fillStyle='#a38c6320';ctx.beginPath();ctx.ellipse(181,foot-2,91,8,0,0,Math.PI*2);ctx.fill();ctx.restore();
   roomDecor(cat,sceneIsOpen(sceneDisplay.selectedSceneId,highestMainLevel())?sceneDisplay.selectedSceneId:1);
  }
  if(moment?.kind==='streak'){
   const width=Math.min(57,r.hero.h*.68),height=width*213/283;
   for(const [i,color] of moment.colors.entries()){
    const t=host.reducedMotion?1:Math.max(0,Math.min(1,(catTime-clearedAt-180-i*105)/180));
    if(t<=0)continue;
    ctx.save();ctx.globalAlpha=t;
    paperBundle(ctx,host.art,color,{x:240+(i===1?width*.57:i===2?width*.26:0),y:foot-height-(i===2?height*.55:0)-10*(1-t)**2,w:width,h:height});
    ctx.restore();
   }
  }else if(!reward.windowCraft&&!reward.coasterWork&&!reward.vaseWork&&!reward.windowWork)drawLastBundle(s.level,218,foot,bundleWidth);
  ctx.save();const reveal=host.reducedMotion?1:1-(1-Math.max(0,Math.min(1,(catTime-clearedAt)/440)))**3;
  ctx.translate(joined?0:(1-reveal)*16,joined?(1-reveal)*12:0);ctx.globalAlpha=.5+.5*reveal;
  const response=companionPerformance.view(catTime,host.reducedMotion,true);
  if(!craftCat||!drawFirstCraftCat(ctx,host.art,craftCat,cat,catTime-clearedAt,!!host.reducedMotion,response.moment==='pet'))interactiveCat(cat,0,joined?.id);
  ctx.restore();
  if(response.moment==='pet'&&response.line){
   const tailOnRight=response.cat==='black'||response.cat==='tabby';
   const tag={x:tailOnRight?35:219,y:r.hero.y+4,w:106,h:22};
   drawPopTag(tag,response.age,response.line,10.5);
  }else if(catTime-clearedAt>460){
   const targetCat=joined?.name??catName();
   const hint=moment&&catTime-clearedAt<3400?(moment.kind==='tidy'?clearCopy.tidyLine(moment.slots):clearCopy.catchLines[moment.kind]):paperCopy.pet(targetCat);
   const w=Math.min(127,Math.max(66,Math.ceil(measureTextWidth(hint,10)+18)));
   const tailOnRight=(joined?.id??companionCat)==='black'||(joined?.id??companionCat)==='tabby';
   const tag={x:tailOnRight?38:220,y:r.hero.y+6,w,h:20};
   ctx.save();ctx.globalAlpha*=.82;paperSlip(ctx,host.art,tag,'light');text(hint,tag.x+tag.w/2,tag.y+14,10,paperPalette.muted);ctx.restore();
  }
  if(stage){
   const y=r.statsY+15;
   text(stage===5?firstCraftCopy.finished:DECORATIONS[0].name,180,y,19,paperPalette.ink,'center',true);
   if(stage<5)text(firstCraftCopy.steps[stage-1],180,y+26,13,paperPalette.muted);
   const progressY=y+(stage===5?24:39);
   craftProgress(127,progressY,stage);
   paperSlip(ctx,host.art,{x:38,y:r.reward.y+35,w:284,h:23},'light');
   text(firstCraftCopy.stats(s.score,s.maxCombo,formatRunTime(runElapsed),s.total),improved?153:180,r.reward.y+50,11,paperPalette.muted);
   if(improved)text(playWords.fastestTime,280,r.reward.y+50,10,paperPalette.teal);
   if(sceneNotice===sceneWords.saveFailed)text(sceneNotice,180,r.primaryY-6,11,paperPalette.red);
   return;
  }
  const cards=rewardRects(card,reward),{split,focus}=cards;
  function rewardCard(box:Rect,kind:'decor'|'ticket'|'cat'|'goal'|'work',name:string,note:string){
   if(focus&&kind==='ticket'){
    paperButton(ctx,box,false,host.art);
    const cx=box.x+box.w/2;
    paperTicket(ctx,host.art,{x:cx-23,y:box.y+12,w:46,h:28});
    text(name,cx,box.y+57,13,paperPalette.ink);
    text(note,cx,box.y+77,13,paperPalette.teal);
    return;
   }
   if(focus&&(kind!=='decor'||reward.placed||reward.windowCraft&&!joined))paperSlip(ctx,host.art,box,'light');
   else if(kind==='goal'){ctx.save();ctx.fillStyle='#dec9a133';round(box,12);ctx.fill();ctx.restore();}
   else if(kind==='work')paperSlip(ctx,host.art,box,'light');
   else paperButton(ctx,box,false,host.art);
   const size=focus?(split?60:80):split?32:52;
   const icon={x:box.x+(split?8:12),y:box.y+(box.h-size)/2,w:size,h:size};
   const step=kind==='work'?reward.lateWork!.step:kind==='decor'?5:
    kind==='goal'&&saved?reward.windowWork?.step??(reward.vaseWork?reward.vaseWork-5:0):0;
   if(kind==='decor'){
    const d=reward.decor!,blend=reward.windowCraft?.id===WINDOW_VASE.id&&!host.reducedMotion?Math.min(1,Math.max(0,(catTime-clearedAt-140)/280)):1;
    if(blend<1){
     ctx.save();ctx.globalAlpha=1-blend;
     drawVaseWork(ctx,icon,9);
     ctx.restore();
    }
    ctx.save();ctx.globalAlpha=blend;
    if(!keepsake(d.chapterId,d.slotIndex-1,icon))paperPaw(ctx,icon.x+icon.w/2,icon.y+icon.h/2,24,paperPalette.ochre);
    ctx.restore();
   }
   else if(kind==='work'){
    const {scene,slot}=reward.lateWork!;
    const source=host.art.images[`keepsakesC${scene as 2|3|4|5|6}`];
    paperSlip(ctx,host.art,icon,'recessed');
    const composition={x:icon.x+3,y:icon.y+3,w:icon.w-6,h:icon.h-6};
    ctx.save();ctx.globalAlpha=.57+step*.065;
    if(drawSilhouette('work-'+scene+'-'+slot,source,composition,(c,r)=>paperKeepsake(c,host.art,scene,slot,r))){
     // 每次首通只给这一道工序上色，剩下的仍是牛皮纸底稿。
     const reveal=host.reducedMotion||!focus?1:Math.min(1,Math.max(0,(catTime-clearedAt-100)/390));
     const filled=composition.h*(step-1+reveal)/5;
     paperCutPath(ctx,{...composition,y:composition.y+composition.h-filled,h:filled},0);ctx.clip();
     keepsake(scene,slot,composition);
    }else paperPaw(ctx,icon.x+icon.w/2,icon.y+icon.h/2,20,paperPalette.ochre);
    ctx.restore();
   }
   else if(kind==='cat')paperPaw(ctx,icon.x+28,icon.y+27,36,paperPalette.ochre);
   else if(kind==='goal'&&reward.vaseWork)drawVaseWork(ctx,icon,reward.vaseWork);
   else if(kind==='goal'&&reward.windowWork)drawWindowPaperWork(ctx,icon,reward.windowWork.slot,reward.windowWork.step);
   else if(kind==='goal'&&reward.goal?.kind==='decor'){ctx.save();ctx.globalAlpha=.65;if(!keepsake(reward.goal.scene,reward.goal.index,icon))paperPaw(ctx,icon.x+icon.w/2,icon.y+icon.h/2,24,paperPalette.ochre);ctx.restore();}
   else paperTicket(ctx,host.art,{...icon,y:icon.y+7,w:split?34:64,h:split?22:38});
   const labelX=box.x+(focus?(split?74:108):split?45:82);
   text(name,labelX,box.y+(focus?32:step?23:27),focus?(split?15:19):split?13:16,paperPalette.ink,'left',focus);
   text(note,labelX,box.y+(focus?54:step?39:48),split?12:focus?14:12,kind==='goal'||kind==='work'||(kind==='decor'&&reward.placed)?paperPalette.muted:paperPalette.teal,'left');
   if(step)craftProgress(!focus&&split?box.x+10:labelX,box.y+(focus?69:51),step,split);
   if(kind==='decor'){
    const width=split?52:60;
    const stampY=box.y+(split?-5:4);
    paperCraftStamp(ctx,host.art,{x:box.x+box.w-width-8,y:stampY,w:width,h:width*.3},clearCopy.craftStamp);
   }
  }
  if(!saved)rewardCard(card,'goal',playWords.saveError,words.retrySave);
  else if(reward.decor){
   const craft=keepsakeCraft(reward.decor.chapterId,reward.decor.slotIndex-1);
   const action=rewardPlaceLabel(reward);
   const note=!reward.placed&&!split?(reward.windowCraft&&!joined?craft.method:`${craft.method} · ${action}`):action;
   rewardCard(cards.decor,'decor',craft.name,sceneNotice===sceneWords.saveFailed?sceneNotice:note);
  }
  else if(reward.vaseWork)rewardCard(cards.decor,'goal',windowVaseCraft.name,vaseCraftCopy.steps[reward.vaseWork-5]);
  else if(reward.windowWork){
   const {name,slot,step}=reward.windowWork;
   rewardCard(cards.decor,'goal',name,windowPaperSteps[slot-2][step-1]);
  }
  else if(reward.lateWork&&focus){
   const {scene,slot,step,name,method}=reward.lateWork;
   rewardCard(cards.decor,'work',name,paperWorkNote(scene,slot,step)??method);
  }
  if(saved&&reward.tickets)rewardCard(cards.ticket,'ticket',clearCopy.tickets(reward.tickets),(relayUnlocked()?relayLabel():clearCopy.recruit)+' ›');
  if(saved&&!focus&&!reward.decor&&!reward.vaseWork&&!reward.windowWork&&!reward.tickets){
   if(reward.cat)rewardCard(card,'cat',clearCopy.catArrived(catRules.cats.find(c=>c.id===reward.cat)!.name),clearCopy.catNote);
   else if(reward.lateWork)rewardCard(card,'work',reward.lateWork.name,reward.lateWork.method);
   else if(reward.goal)rewardCard(card,'goal',reward.goal.name,clearCopy.distance(reward.remaining));
   else {paperPaw(ctx,180,card.y+15,20,'#ad9a75');text(catPersonalityCopy[companionCat].win[0],180,card.y+49,14,paperPalette.muted);}
  }
  const best=trayData.bestSevenSlots?.[s.level];
  const record=s.level>=6&&saved?(best?(levels===trayMainLevels&&best===(trayData.multiRoundRecords?campaignSlotTarget(s.level):sevenSlotTargets[s.level-1])?clearCopy.optimalSlots(best):clearCopy.bestSeven(best)):clearCopy.trySeven):'';
  const summary=record?copy.total(s.total)+' · '+record:copy.total(s.total);
  if(focus){
   const stats=`${copy.scoreLabel} ${s.score}    ${copy.bestComboLabel} ×${s.maxCombo}    ${improved?playWords.fastestTime:clearCopy.time} ${formatRunTime(runElapsed)}`;
   text(stats,180,card.y+39,12,paperPalette.ink);
   text(summary,180,card.y+61,12,paperPalette.muted);
   return;
  }
  text(copy.scoreLabel,84,r.statsY,12,paperPalette.muted);text(String(s.score),84,r.statsY+31,32);
  text(copy.bestComboLabel,180,r.statsY,12,paperPalette.muted);text(`×${s.maxCombo}`,180,r.statsY+29,23);
  text(improved?playWords.fastestTime:clearCopy.time,276,r.statsY,12,improved?paperPalette.teal:paperPalette.muted);
  text(formatRunTime(runElapsed),276,r.statsY+29,23);
  text(summary,180,r.timeY,13,paperPalette.muted);
 }
 const silhouettes=new Map<string,{source:unknown;image:unknown}>();
 function drawSilhouette(key:string,source:unknown,r:Rect,paint:(c:CanvasContext,box:Rect)=>void){
  if(!host.createSurface||!source)return false;
  let cached=silhouettes.get(key);
  if(!cached||cached.source!==source){
   const size=key==='hidden-ragdoll'?96:key.startsWith('work-')?80:36,surface=host.createSurface(size,size),c=surface.ctx;
   const box=key.startsWith('work-')?{x:0,y:0,w:size,h:size}:{x:2,y:2,w:size-4,h:size-4};
   paint(c,box);
   c.globalCompositeOperation='source-in';
   const tint=c.createLinearGradient(0,0,0,size);
   tint.addColorStop(0,'#9d7147');tint.addColorStop(.15,'#b0885e');tint.addColorStop(1,'#d7b887');
   c.fillStyle=tint;c.fillRect(0,0,size,size);
   c.globalCompositeOperation='source-over';
   if(key==='hidden-ragdoll'){
    const edge=host.createSurface(size,size),pen=edge.ctx;
    paint(pen,box);pen.globalCompositeOperation='destination-out';
    paint(pen,{...box,y:box.y+1.5});pen.globalCompositeOperation='source-in';
    pen.fillStyle='#795031';pen.fillRect(0,0,size,size);
    c.drawImage(edge.image,0,0,size,size);
   }
   cached={source,image:surface.image};silhouettes.set(key,cached);
  }
  ctx.save();ctx.shadowColor='#fff7de';ctx.shadowOffsetY=1;ctx.shadowBlur=1;
  ctx.drawImage(cached.image,r.x,r.y,r.w,r.h);ctx.restore();
  return true;
 }
 let relayPickedAt=0;
 let relayPreview:{offer:NonNullable<DailyData['relay']>;choice:0|1;level:Level;board:StorageBoard;rack:number[]}|undefined;
 function drawRelay(tickets:number){
  const b=book(),offer=daily.relay;
  const {base}=relayFooter(b.end,b.h);
  if(!offer){
   const size=Math.min(250,base-b.y-287);
   catPortrait(companionCat,{x:180-size/2,y:b.y+50+(base-b.y-278-size)/2,w:size,h:size});
   text(relayWords.ready,180,base-205,20);
   text(relayWords.intro,180,base-169,14,paperPalette.teal);
   return;
  }
  const run=offer.run,choice=run?.choice??relayChoice;
  if(offer!==relayPreview?.offer||choice!==relayPreview.choice){
   const {level,board}=run?replayRelay(offer):relayBoard(offer,choice);
   const shown=board.shuffledLevel??level;
   relayPreview={offer,choice,level:shown,board,rack:board.tray.map(id=>shown.ribbons.find(r=>r.id===id)!.color)};
  }
  const panel={x:26,y:b.y+47,w:308,h:base-b.y-(run?214:305)};
  const rack={x:34,y:panel.y+panel.h-55,w:292,h:47};
  paperPanel(ctx,panel);
  levelPreview(relayPreview.level,{x:panel.x+8,y:panel.y+5,w:panel.w-16,h:panel.h-86},2,relayPreview.board);
  text(run?relayWords.retry:relayWords.pick,180,rack.y-9,13,paperPalette.teal);
  if(run)storageRack(ctx,host.art,rack,relayPreview.rack,relayPreview.board.capacity);
  else drawRelayTable(ctx,host.art,base,rack,offer.colors,choice,host.reducedMotion?Infinity:ambientTime-relayPickedAt);
  const note=run?'':tickets?relayWords.retry:dailyView()!.claimed?relayWords.earned:relayWords.need;
  text(collectionNotice||note,180,base-137,12,collectionNotice?paperPalette.red:paperPalette.muted);
 }
 function drawCollection(){
  const v=collectionView()!,y=layout.header.y,b=book();
  if(screen==='cats'){
   heading(catsCopy.atlas);
   if(activeRoomId()===6)paperSlip(ctx,host.art,{x:119,y:y+49,w:122,h:24},'light');
   text(pages.collectionCount(ownedCats().length),180,y+67,13,paperPalette.muted);
   v.cats.slice(catPage*4,catPage*4+4).forEach((cat,i)=>{
    const r=catCard(i),selected=companionCat===cat.id,p=catPersonalityCopy[cat.id],owned=cat.status==='owned';
    const hidden=!owned&&cat.acquisition==='hidden_easter_egg';
    ctx.save();round(r,12);ctx.shadowColor=selected?'#17463333':'#6e522f22';ctx.shadowBlur=selected?10:5;ctx.shadowOffsetY=3;
    ctx.fillStyle=owned?'#fcf5e6':'#f4ebda';ctx.fill();ctx.shadowColor='transparent';
    ctx.strokeStyle=selected?'#174633':'#d2bc9699';ctx.lineWidth=selected?1.8:.9;ctx.stroke();ctx.restore();
    if(hidden){
     const peek=host.art.images.homeCompanions;
     const size=Math.min(78,r.h-98),portrait={x:r.x+(r.w-size)/2,y:r.y+Math.max(4,(r.h-84-size)/2),w:size,h:size};
     drawSilhouette('hidden-ragdoll',peek??host.art.images.catsPaperCut,portrait,(c,box)=>{
      if(peek)drawHomeCompanionFrame(c,peek,'ragdoll',box);
      else paperCat(c,host.art,'ragdoll',box);
     });
     const mid=r.x+r.w/2;
     text(longlineCopy.hidden,mid,r.y+r.h-63,15,paperPalette.ink);
     paperSlip(ctx,host.art,{x:r.x+6,y:r.y+r.h-55,w:r.w-12,h:49},'recessed');
     text(longlineCopy.bundle(longline.packed),mid,r.y+r.h-42,11,paperPalette.muted);
     text(longlineCopy.decor(placedDecorCount()),mid,r.y+r.h-28,11,paperPalette.muted);
     text(longlineCopy.rescueOrPet(longline.lastSlotSaves,longline.pets),mid,r.y+r.h-14,10,paperPalette.muted);
     return;
    }
    ctx.fillStyle='#d9c9a948';ctx.beginPath();ctx.ellipse(r.x+r.w/2,r.y+r.h-97,r.w*.34,7,0,0,Math.PI*2);ctx.fill();
    ctx.save();if(!owned)ctx.globalAlpha=.62;catPortrait(cat.id,{x:r.x+7,y:r.y+8,w:r.w-14,h:r.h-116});ctx.restore();
    if(selected){ctx.fillStyle='#174633';ctx.beginPath();ctx.ellipse(r.x+r.w-14,r.y+15,4.2,4.2,0,0,Math.PI*2);ctx.fill();}
    text(cat.name,r.x+r.w/2,r.y+r.h-78,20,owned?paperPalette.ink:paperPalette.muted,'center',true);text(p.trait.split(' · ')[1],r.x+r.w/2,r.y+r.h-57,12,paperPalette.muted);
    if(!owned){
     if(cat.status==='locked'){
      paperSlip(ctx,host.art,{x:r.x+9,y:r.y+9,w:22,h:22},'recessed');
      paperNavIcon(ctx,'lock',r.x+20,r.y+20,'#7e7058');
     }
     paperSlip(ctx,host.art,{x:r.x+14,y:r.y+r.h-39,w:r.w-28,h:24},'recessed');
     const label=cat.status==='unowned'?catsCopy.unowned:cat.acquisition==='daily_task_grant'?longlineCopy.featuredCount(Math.min(v.featuredDays,14)):
      cat.acquisition==='achievement_unlocked_recruitment_pool'?catsCopy.recruitmentUnlock(cat.unlockMainLevel):
      cat.unlockMainLevel>levels.length?fresh.futureMilestone(cat.unlockMainLevel):catsCopy.unlock(cat.unlockMainLevel);
     text(label,r.x+r.w/2,r.y+r.h-23,11,'#6d5f47');
    }
   });
   text(fresh.page(catPage+1),180,layout.height-layout.bottom-86,14);return;
  }
  if(screen==='recruitment'){
   const r=recruitLayout();heading(relayUnlocked()?relayWords.title:pages.invite);
   paperSlip(ctx,host.art,{x:26,y:r.walletY-18,w:308,h:36});
   paperTicket(ctx,host.art,{x:48,y:r.walletY-10,w:32,h:23});text(`${pages.ticketWallet}  ${v.draw_tickets}`,90,r.walletY+7,14,paperPalette.ink,'left');
   paperPaw(ctx,236,r.walletY,16,'#a47e49');text(`${pages.markWallet}  ${v.duplicateMarks}`,255,r.walletY+7,14,paperPalette.ink,'left');
   if(relayUnlocked()){drawRelay(v.draw_tickets);return;}
   const h=Math.min(337,r.hero.h-18),art={x:45,y:r.hero.y,w:270,h};paperInvitation(ctx,host.art,art);
   catPortrait(companionCat,{x:24,y:art.y+art.h-67,w:101,h:95});
   const locked=!v.unlocked.length,complete=!locked&&!v.exchangeCandidates.length;
   if(complete)text(v.nextAchievement?catsCopy.nextGoal(v.nextAchievement.name,v.nextAchievement.unlockMainLevel):catsCopy.allCollected,180,r.noteY-25,11,paperPalette.muted);
   const status=locked?catsCopy.poolOpens(PERMANENT_FIRST_RECRUITMENT_GRANT.onMainFirstClear,PERMANENT_FIRST_RECRUITMENT_GRANT.tickets):
    complete?catsCopy.pityRetained(v.consecutiveDuplicates,catRules.duplicateThreshold):catsCopy.pity(v.pityRemaining);
   text(status,180,r.noteY-4,13,paperPalette.teal);
   if(v.pending)text(v.pending.source==='video'?catsCopy.videoUnresolved:catsCopy.pending,180,r.noteY+16,11,paperPalette.muted);
   else if(!locked&&!complete)text(v.draw_tickets<1?catsCopy.noTicket:catsCopy.ticketSource,180,r.noteY+16,11,paperPalette.muted);
   text(catsCopy.localRandom,180,b.end+2,10,paperPalette.muted);return;
  }
  if(screen==='recruitment-probability'){
   heading(pages.probabilityTitle);const pity=probabilityMode==='pity',poolCats=v.cats.filter(cat=>cat.acquisition==='achievement_unlocked_recruitment_pool');
   paperSlip(ctx,host.art,{x:26,y:y+111,w:308,h:21});
   text(pity?catsCopy.pityDetail:catsCopy.normalDetail,180,y+125,11,paperPalette.ink);
   const top=y+139,row=Math.min(76,(b.end-top-66)/6);
   poolCats.forEach((cat,i)=>{const r={x:26,y:top+i*row,w:308,h:row-6};paperMount(ctx,host.art,r,cat.status==='locked'?'#cec4ad':paperPalette.ochre);
    ctx.save();if(cat.status==='locked')ctx.globalAlpha=.52;catPortrait(cat.id,{x:31,y:r.y+2,w:55,h:r.h-4});ctx.restore();
    text(cat.name,99,r.y+r.h*.43,16,paperPalette.ink,'left');text(cat.status==='locked'?fresh.unlock(cat.unlockMainLevel):catsCopy[cat.status],99,r.y+r.h*.8,10,paperPalette.muted,'left');
    const chance=pity?cat.pityPercent:cat.normalPercent;
    text(catsCopy.probability(chance),311,r.y+r.h*.6,chance?18:15,chance?paperPalette.teal:paperPalette.muted,'right');
   });
   const total=poolCats.reduce((sum,cat)=>sum+(pity?cat.pityPercent:cat.normalPercent),0);
   const noteY=top+poolCats.length*row+8;
   paperSlip(ctx,host.art,{x:26,y:noteY,w:308,h:43});
   text(total?`${pity?catsCopy.pityTotal:catsCopy.normalTotal} ${catsCopy.probability(total)}`:catsCopy.probabilityEmpty,180,noteY+16,12);
   text(catsCopy.localRandom,180,noteY+33,11,paperPalette.muted);return;
  }
  if(screen==='exchange'){
   heading(pages.exchange);
   const markLine=`${catsCopy.marks(v.duplicateMarks)} · ${catsCopy.exchange(catRules.exchangeCost)}`;
   const mw=Math.min(280,Math.max(176,Math.ceil(measureTextWidth(markLine,14)+22)));
   paperSlip(ctx,host.art,{x:180-mw/2,y:b.y+3,w:mw,h:23},'light');
   text(markLine,180,b.y+20,14,paperPalette.muted);
   v.exchangeCandidates.forEach((id,i)=>{const r=exchangeCard(i);paperMount(ctx,host.art,r,paperPalette.ochre);catPortrait(id,{x:r.x+8,y:r.y+9,w:r.w-16,h:r.h-59});});
   if(!v.exchangeCandidates.length){paperInvitation(ctx,host.art,{x:105,y:b.y+90,w:150,h:150});text(pages.emptyExchange,180,b.y+285,16);}
   const kw=Math.min(260,Math.max(150,Math.ceil(measureTextWidth(catsCopy.exchangeKept,12)+22)));
   paperSlip(ctx,host.art,{x:180-kw/2,y:b.end-20,w:kw,h:20},'light');
   text(catsCopy.exchangeKept,180,b.end-6,12,paperPalette.muted);return;
  }
  if(screen==='recruitment-pending'){
   const r=notice();paperMount(ctx,host.art,r.panel,paperPalette.ochre);text(catsCopy.pending,180,r.titleY,21);paperInvitation(ctx,host.art,{x:124,y:r.art.y+5,w:112,h:Math.min(105,r.art.h-18)});text(catsCopy.pendingDetail,180,r.noteY,12,paperPalette.muted);return;
  }
  const result=screen==='recruitment-result'&&drawReply?.request?.phase==='granted'?drawReply.request:undefined;
  const id=result?.catId??exchangeCat!,r=resultLayout(layout.height,layout.top,layout.bottom);
  paperMount(ctx,host.art,r.panel,paperPalette.ochre);paperSprig(ctx,r.panel.x+37,r.cat.y+r.cat.h,1.1);paperSprig(ctx,r.panel.x+r.panel.w-36,r.cat.y+r.cat.h,-1.1);
  text(screen==='exchange-confirm'?catsCopy.exchangeConfirm:screen==='exchange-result'?catsCopy.exchangeDone:result?.reward==='new-cat'?catsCopy.newCat:catsCopy.duplicate,180,r.titleY,28);
  catPortrait(id,{...r.cat,x:92,w:176});text(catRules.cats.find(cat=>cat.id===id)!.name,180,r.statsY+4,25);
  text(screen==='exchange-confirm'?catsCopy.exchangeQuestion(catRules.cats.find(cat=>cat.id===id)!.name,catRules.exchangeCost):result?.reward==='duplicate-mark'?catsCopy.duplicateReward(catRules.marksPerDuplicate):catPersonalityCopy[id].trait,180,r.statsY+32,result?.reward==='new-cat'||screen==='exchange-result'?13:16,result?.reward==='new-cat'||screen==='exchange-result'?paperPalette.muted:paperPalette.ink);
  text(collectionNotice||(screen==='recruitment-result'?catsCopy.localRandom:catsCopy.exchangeKept),180,r.timeY,12,paperPalette.muted);
 }
 function levelPreview(level:Level,r:Rect,scale=4,board?:StorageBoard){
  let preview=previews.get(level);
  if(!preview){
   preview=createGame(ctx,{art:host.art,paperTap:true,boardPadding:board?10:undefined,sound:host.sound,now:()=>0,update(){}},[level]);
   preview.start(0,board?traySnapshot(level,board):undefined);
   previews.set(level,preview);
  }
  preview.resize(r.w*scale,r.h*scale);
  ctx.save();ctx.translate(r.x,r.y);ctx.scale(1/scale,1/scale);preview.draw(0);ctx.restore();
 }
 function drawDaily(){
  const v=dailyView()!;
  heading(screen==='featured'?dailyRoundLabel(v.question):dailyWords.ticket);
  if(screen==='featured'){
   const b=book(),hero={x:42,y:b.y+66,w:276,h:Math.max(100,b.h-268)};
   paperMount(ctx,host.art,b.panel,paperPalette.ochre);text(windmillEnabled?(allLeavesPasted()?windmillWords.goalOnly:v.completed?windmillWords.replayNote:windmillWords.dailyRule):pages.featuredDate(v.question.questionDate),180,b.y+35,windmillEnabled?14:20);
   if(v.completed)text(dailyWords.completed,180,b.y+56,13,paperPalette.muted);
   const level=isFeaturedTrayQuestion(v.question)?featuredTrayLevel(v.question):featuredPlaceholder.stages[0].level;
   paperPanel(ctx,hero);levelPreview(level,{x:hero.x+14,y:hero.y+10,w:hero.w-28,h:hero.h-20},2);paperPaw(ctx,294,hero.y+18,22,'#ba9656');
   text(longlineCopy.featured(Math.min(v.featuredDays,14)),180,b.end-166,13,paperPalette.teal);
   const rule=!windmillEnabled||allLeavesPasted()?dailyWords.onePerDay:windmillPaper()?.day===v.question.questionDate?windmillWords.pendingLeaf:v.completed?windmillWords.goalOnly:windmillWords.extra;
   text(rule,180,b.end-145,12,paperPalette.muted);
   return;
  }
  const {card}=dailyLayout(v.claimed),y=card.y;
  paperModalCard(ctx,host.art,card);
  text(pages.featuredDate(v.day),49,y+30,12,paperPalette.muted,'left');
  catPortrait(companionCat,{x:45,y:y+39,w:104,h:103});
  const ticket={x:151,y:y+68,w:61,h:38};paperTicket(ctx,host.art,ticket);
  text(fresh.ticket,218,y+94,16,paperPalette.ink,'left');
  if(v.claimed){
   ctx.save();ctx.translate(264,y+138);ctx.rotate(-.12);ctx.strokeStyle=paperPalette.red;ctx.lineWidth=1.1;round({x:-40,y:-16,w:80,h:32},4);ctx.stroke();text(fresh.stamp,0,6,16,paperPalette.red);ctx.restore();
   return;
  }
  ctx.fillStyle='#beab8670';ctx.fillRect(50,y+158,260,1);
  text(!v.unlocked?dailyWords.unlock:v.waitingForDraw?fresh.waiting:fresh.distinct,50,y+189,13,paperPalette.ink,'left');
  if(trayMode&&!v.unlocked){text(dailyWords.featuredOpenNow,50,y+211,12,paperPalette.teal,'left');return;}
  text(fresh.dailyCount(v.count),310,y+189,16,paperPalette.teal,'right');
  for(let i=0;i<2;i++){ctx.fillStyle=i<v.count?paperPalette.teal:'#e2d2b5';round({x:50+i*133,y:y+202,w:127,h:8},4);ctx.fill();}
  if(!v.waitingForDraw)text(v.pending?fresh.pending:fresh.once,50,y+225,11,v.pending?paperPalette.red:paperPalette.muted,'left');
 }
 function drawWindmillTable(){
  const r=resultLayout(layout.height,layout.top,layout.bottom),paper=windmillPaper(),count=windmill.leaves.length;
  paperMount(ctx,host.art,r.panel,paperPalette.ochre);
  text(windmill.placed?windmillWords.weekTitle:windmillWords.title(catName()),180,r.titleY,26,paperPalette.ink,'center',true);
  text(windmill.placed?nextCraftPreview()??pages.featuredDate(host.serverDay()):windmillWords.count(count),180,r.noteY,13,paperPalette.teal);
  const artH=Math.max(78,r.primaryY-r.noteY-(windmill.placed?170:106)),center=r.noteY+22+artH*.49;
  const size=Math.min(156,artH*.96),tabletop=center+size*.59;
  paperSlip(ctx,host.art,{x:56,y:tabletop,w:247,h:16},'recessed');
  catPortrait(companionCat,{x:55,y:tabletop-artH*.84+4,w:Math.min(126,artH*.85),h:artH*.84});
  const turn=Math.min(1,(ambientTime-windmillSpinAt)/1100);
  drawWindmill(ctx,225,center,size,windmill.leaves.map(leaf=>leaf.color),host.reducedMotion||turn>=1?0:Math.PI*2*(1-(1-turn)**3));
  if(windmill.placed){
   const question=todaysFeatured(),goal=dailyCraftGoal(question),best=daily.featuredCraftBests?.[featuredRecordKey(question)];
   if(goal&&best!==undefined){
    const actual=goal.kind==='slots'?windmillWords.slotResult(best):goal.kind==='firstPack'?windmillWords.firstPackResult(best):windmillWords.secondPackResult(best);
    text(windmillWords.personalBest(actual),180,r.primaryY-101,13,paperPalette.teal);
   }
   drawWindmillWeek(r.primaryY-89);return;
  }
  const caption=paper?windmillWords.pick:count===WINDMILL_LEAVES?windmillWords.ready:count?windmillWords.left(count):windmillWords.first;
  text(windmillNotice||caption,180,r.primaryY-(paper?50:21),14,windmillNotice?paperPalette.red:paperPalette.ink);
 }
 function drawWindmillWeek(y:number){
  const day=host.serverDay();
  if(!weekCache||weekCache.day!==day||weekCache.data!==daily)weekCache={day,data:daily,days:windmillWeek(daily,day)};
  const {days}=weekCache;
  text(windmillWords.weekCount(days.filter(item=>item.achieved).length),180,y+11,12,paperPalette.teal);
  days.forEach((item,index)=>{
   const x=40+index*40,today=item.day===day;
   paperSlip(ctx,host.art,{x,y:y+20,w:38,h:44},item.achieved?'active-soft':today?'light':'recessed');
   const date=today?windmillWords.weekToday:String(Number(item.day.slice(-2)));
   text(date,x+19,y+35,12,paperPalette.ink);
   const mark=item.achieved?windmillWords.weekAchieved:item.cleared?windmillWords.weekClear:'·';
   text(mark,x+19,y+54,11,item.achieved?paperPalette.teal:paperPalette.muted);
  });
 }
 function drawPause(){
  const r=pauseLayout(layout.height,layout.top,layout.bottom),y=r.panel.y;
  paperModalCard(ctx,host.art,r.panel);
  paperSlip(ctx,host.art,{x:47,y:y+18,w:28,h:26},'selected');
  paperNavIcon(ctx,'pause',61,y+31,'#fff4df');
  text(playWords.pauseTitle,85,y+38,21,paperPalette.ink,'left');
  ctx.fillStyle='#bba57e73';ctx.fillRect(47,y+54,266,1);
  ctx.fillStyle='#9a7c5528';ctx.beginPath();ctx.ellipse(100,y+151,43,5,0,0,Math.PI*2);ctx.fill();
  catPortrait(companionCat,r.cat);
  paperSlip(ctx,host.art,{x:161,y:y+70,w:152,h:82},'recessed');
  text(trayActive()?formatCountdown(remainingTime()):formatRunTime(runElapsed),237,y+112,34,paperPalette.teal);
  text(trayActive()?playWords.paused:clearCopy.time,237,y+136,12,paperPalette.muted);
 }
 function drawSettings(){
  const r=settingsLayout(layout.height,layout.top,layout.bottom),y=r.panel.y;
  paperModalCard(ctx,host.art,r.panel);
  paperNavIcon(ctx,'settings',75,y+35);
  text(words.settings,96,y+42,23,paperPalette.ink,'left');
  ctx.fillStyle='#bba57e73';ctx.fillRect(59,y+57,242,1);
  for(const kind of ['music','sound'] as const){
   const row=r[kind],on=kind==='music'?musicEnabled():progress.soundEnabled;
   paperSlip(ctx,host.art,row.card,'recessed');
   ctx.fillStyle='#bba57e63';ctx.fillRect(row.card.x+13,row.lower.y,220,1);
   text(pages.volumePercent(volumeFor(kind)),180,row.lower.y+31,20,on?paperPalette.ink:paperPalette.muted);
  }
 }
 function drawSoundSwitch(c:Control){
  text(c.label,c.x+12,c.y+c.h/2+6,16,paperPalette.ink,'left');
  const on=c.pressed,x=c.x+c.w-68,y=c.y+(c.h-26)/2,slot={x,y,w:55,h:26};
  ctx.save();round(slot,12);ctx.fillStyle=on?'#2d6153':'#cbbba0';ctx.fill();ctx.clip();
  ctx.globalAlpha=on?.14:.32;paperMaterial(ctx,host.art,6,slot);ctx.restore();
  round(slot,12);ctx.lineWidth=1.2;ctx.strokeStyle=on?'#1f493e':'#805a39';ctx.stroke();
  const knob=x+(on?41:14),mid=y+13;
  text(on?'✓':'–',on?x+14:x+41,mid+4,13,on?'#e4f0ea':'#583b25');
  ctx.save();ctx.shadowColor='#52331c66';ctx.shadowBlur=2;ctx.shadowOffsetY=2;
  ctx.beginPath();ctx.ellipse(knob,mid,10,10,0,0,Math.PI*2);ctx.fillStyle=on?'#f6e4bf':'#e7cfaa';ctx.fill();
  ctx.shadowColor='transparent';ctx.lineWidth=.9;ctx.strokeStyle='#936f48';ctx.stroke();
  ctx.beginPath();ctx.ellipse(knob,mid-.8,7.7,7.7,0,0,Math.PI*2);ctx.strokeStyle='#fffae5aa';ctx.stroke();ctx.restore();
 }
 function trayTimeLimit(n:number){
  if(roofPlaying)return mainTimeLimitMs(baseTrayLevel(1).id);
  if(relayPlaying)return mainTimeLimitMs(relayPlaying.level.id,false,false,true);
  if(activeFeatured&&isFeaturedTrayQuestion(activeFeatured))return mainTimeLimitMs(featuredTrayLevel(activeFeatured).id,false,false,true);
  if(campaignRun())return campaignTimeLimitMs(n);
  const beforeHardening=trayGameLevels===beforeHardeningTrayMainLevels;
  const beforeCurveRetune=trayGameLevels===beforeCurveRetuneTrayMainLevels;
  const beforeChapter=trayGameLevels===beforeChapterTrayMainLevels;
  const legacyBoard=trayGameLevels!==trayMainLevels&&!beforeHardening&&!beforeCurveRetune&&!beforeChapter;
  return mainTimeLimitMs(n,trayGameLevels===previousTrayMainLevels,legacyBoard,beforeHardening,beforeCurveRetune,beforeChapter);
 }
 function remainingTime(){return trayActive()?Math.max(0,trayTimeLimit(game.state().level)-runElapsed):0;}
 function advanceClock(now:number){
  const elapsed=Math.max(0,now-lastFrame);lastFrame=now;
  if(screen==='deadlock'&&!assist&&trayMotion.busy(gameTime)){gameTime+=elapsed;catTime+=elapsed;}
  if((screen==='playing'||screen==='stage-transition')&&!assist){
   gameTime+=elapsed;
   if(!game.state().mistakes.completed&&(!trayActive()||!storageClear(activeTrayLevel(game.state().level),trayBoard))){
    runElapsed+=elapsed;
    if(trayActive()&&remainingTime()===0){runElapsed=trayTimeLimit(game.state().level);screen='timeout';gestures.cancelAll();persist();}
   }
  }
  if(!assist&&['home','playing','stage-transition','win','end','cats'].includes(screen))catTime+=elapsed;
  if(!assist&&!['pause','settings','save-error','storage-notice','timeout','failure','deadlock','rule'].includes(screen))ambientTime+=elapsed;
 }
 function drawTrayHome(highest:number){
  const h=trayHomeLayout(layout.height,layout.top,layout.bottom,host.showHealthAdvice?22:0);
  const pet=companionPerformance.view(catTime,host.reducedMotion);
  const orange=companionCat==='orange';
  const gesture=homeOrangeGesture(orange&&pet.moment==='pet'?pet.age:-1,host.reducedMotion);
  const peekPose=homeCompanionGesture(pet.moment==='pet'?pet.age:-1,host.reducedMotion);
  drawPaperCutHome(ctx,host.art,h.hero,h.portrait,interactiveCat,companionCat,gesture.blink,peekPose);
  const rackReady=host.art.status!=='loading'||!!host.art.images.homeHero&&!!host.art.images.homePaperRack;
  if(rackReady)homeRackAt??=ambientTime;
  const rackAge=homeRackAt===undefined?0:ambientTime-homeRackAt;
  homeRack(ctx,host.art,h.rack,rackAge,!!host.reducedMotion,gesture.roll);
  const {x,y,w,h:logoH}=h.wordmark;
  const assembledPeek=!orange&&host.art.images.homeHeroBackdrop;
  const split=assembledPeek?Math.min(1,(homeCatTouchRect(h.hero,'siamese').y-y-6)/logoH):1;
  const logoScale=Math.max(.65,split);
  const wordmark=host.art.images.homeWordmark;
  if(wordmark)ctx.drawImage(wordmark,x,y,w*logoScale,logoH*logoScale);
  else{
   const size=w*.44*logoScale;
   text(copy.title.slice(0,2),x,y+size,size,'#c63c19','left');
   text(copy.title.slice(2),x,y+size*2.05,size,'#c63c19','left');
  }
  const preview=windmillEnabled&&windmill.placed&&!trayData.current&&roofCraftsOnDisplay()&&windmillGoalDone()&&!resumableFeatured()?nextCraftPreview():undefined;
  if(Object.keys(progress.bests).length&&(!roofCraftsOnDisplay()||trayData.current||preview)){
   const cur=progress.currentLevel;
   const next=DECORATIONS.find(item=>item.mainLevel>highest&&item.mainLevel<=levels.length);
   const selected=rooftop.selected?rooftopCraft(rooftop.selected):undefined;
   const remaining=selected?.parts.slice(rooftop.parts[selected.id]).map(part=>part.name);
   const roofLabel=remaining?.length?`${selected!.name} · ${roofWords.left(remaining)}`:
    rooftopCrafts.every(craft=>rooftop.parts[craft.id]===3)?roofWords.done:roofWords.table;
   const label=preview??(roofOpen()?(trayData.current?copy.level(trayData.current.level):roofLabel):next?paperCopy.homeNextCraft(keepsakeCraft(next.chapterId,next.slotIndex-1).name,next.mainLevel,cur):paperCopy.homeLevelScore(cur,totalScore(progress.bests)));
   const width=roofOpen()?232:Math.min(324,Math.max(120,Math.ceil(measureTextWidth(label,11)+24)));
   paperSlip(ctx,host.art,{x:180-width/2,y:h.statusY-19,w:width,h:20},'recessed');
   text(label,180,h.statusY-5,11,paperPalette.muted);
  }
  if(pet.moment==='pet'&&pet.age>=0&&pet.age<950){
   const petRect=(orange?host.art.images.homeHero:host.art.images.homeHeroBackdrop)?homeCatTouchRect(h.hero,companionCat):h.portrait;
   drawPetBurst(petRect.x+petRect.w*.64,petRect.y+petRect.h*.24,pet.age,companionCat);
  }
  if(pet.moment==='pet'&&pet.line&&(orange||host.reducedMotion||rackAge>=1110)){
   const tag={x:12,y:h.rack.y-38,w:138,h:27};
   drawPopTag(tag,pet.age,pet.line,11);
  }
  ctx.fillStyle='#16452f44';ctx.fillRect(132,layout.header.y+16,1,16);ctx.fillRect(251,layout.header.y+16,1,16);
  for(const divider of sceneDisplay.homeShortcut||windmill.placed||roofCraftsOnDisplay()?[115,225]:[180])ctx.fillRect(divider,h.linksY+16,1,14);
  if(host.showHealthAdvice){
   text(words.healthAdvice[0],180,layout.height-layout.bottom-14,8.5,'#7f6f57');
   text(words.healthAdvice[1],180,layout.height-layout.bottom-4,8.5,'#7f6f57');
  }
 }
 function draw(now:number){
  advanceClock(now);
  if(screen!==lastDrawScreen){
   if(screen==='home')homeRackAt=undefined;
   if(screen==='recruitment')relayPickedAt=ambientTime;
   lastDrawScreen=screen;
  }
  if(screen==='stage-transition'&&gameTime>=transitionAt&&game.advanceStage()){wholeRun!.advance();gestures.cancelAll();screen='playing';transitionAt=Infinity;persist();}
  ctx.clearRect(0,0,width,height);ctx.save();ctx.scale(layout.unit,layout.unit);
  backdrop();
  const highest=mainMode?highestMainLevel():0;
  const activeScene=mainMode?(sceneIsOpen(sceneDisplay.selectedSceneId,highest)?sceneDisplay.selectedSceneId:1):undefined;
  if(host.music){
   const inPlay=['playing','pause','rule','stage-transition','deadlock','failure','timeout'].includes(screen);
   const room=roofPlaying||screen==='workbench'?6:inPlay&&trayMode?paperChapterAt(game.state().level):screen==='memorial'?previewSceneId:activeScene??1;
   const track=sideGame()||screen==='featured'?'afternoon':screen==='home'?'lazy':chapterMusic[Math.min(chapterMusic.length,room)-1];
   const duck=screen==='win'||screen==='end'||screen==='exchange-result'||screen==='recruitment-result'&&drawReply?.request?.reward==='new-cat';
   host.music.update(duck?lastMusicTrack:track,inPlay,duck);
   if(!duck)lastMusicTrack=track;
  }
  syncCatPerformance();
  const center=(layout.top+layout.height-layout.bottom)/2;
  if(['playing','pause','timeout','failure','deadlock','rule','stage-transition'].includes(screen)){
   const b=layout.board,playing=screen==='playing'&&!assist;
   const showingLessonError=[1,2,4].includes(trayData.current?.level??0)&&game.visibleBlockedTag(gameTime);
   const rescueId=playing&&trayActive()&&trayBoard.fullMatch?trayRoute()?.[0]:undefined;
   const lesson=rescueId?{guide:{head:rescueId},line:playWords.shuffleFull,match:nextRollColor(activeTrayLevel(game.state().level),rescueId)}:
    playing&&trayActive()&&trayBoard!==resumedBoard&&!showingLessonError?trayLesson():undefined;
   const pointer=playing&&trayActive()?gestures.state().active.find(g=>g.distance<=8&&g.target?.startsWith('ribbon:')):undefined;
   const guide=lesson||pointer?{...lesson?.guide,pressed:pointer?.target?.split(':').at(-1)}:undefined;
   // 连续取卷时留给玩家选颜色；停手四秒才用手势指出可行的一步。
   if(guide&&lesson&&[playWords.lessonMatch,playWords.lessonExit,playWords.lessonExitClear].some(line=>line===lesson.line)
    &&gameTime<firstGuideAfter+2200){guide.head=undefined;guide.path=undefined;}
   if(guide&&lesson?.line===playWords.kraftCovered){
    const opacity=gameTime>=200?Math.max(0,Math.min(1,(3720-gameTime)/220)):0;
    if(lesson.sealed&&opacity>0)guide.kraft={id:lesson.sealed,opacity};
    else guide.head=undefined;
   }
   const shelfKeep=roomDecor(companionRect(),activeScene??1);
   if(trayActive()&&(playing||screen==='deadlock'&&!assist)&&!host.reducedMotion){
    const cues=trayMotion.cues(gameTime);
    if(cues.tie)soundPack(cues.tie);
    else if(cues.land)host.sound.play('landing');
    for(const delivery of trayMotion.deliveries(gameTime))acceptBundle(delivery.color,catTime-(gameTime-delivery.at),delivery.streak);
   }
   ctx.save();round(b);ctx.clip();ctx.translate(b.x,b.y);
   const shuffleAge=gameTime-shuffledAt;
   if(!host.reducedMotion&&shuffleAge<340)ctx.globalAlpha=.35+.65*Math.min(1,shuffleAge/340);
   const nightSky=activeScene===6&&roomBackdropImage(host.art,6)?{fadeFrom:layout.height*.18-b.y,fadeTo:layout.height*.28-b.y}:undefined;
   const past=screen==='deadlock'&&inspecting==='past'?review:undefined;
   if(past)past.view.draw(0,false,{pastTake:past.taken},false,nightSky);
   else game.draw(gameTime,playing,guide,playing,nightSky);
   ctx.restore();
   const s=gameView();
   if(trayActive()){
    const board=past?.before??trayBoard,motion=past?.rack??trayMotion;
    const r=trayPlayLayout(layout.height,layout.top,layout.bottom),display=motion.view(gameTime,board);
    const occupied=board.tray.length,full=storageFull(board),lastSlot=screen==='playing'&&occupied===board.capacity-1;
    const relief=playing&&!full&&!lastSlot?trayMotion.relief(gameTime):undefined;
    const streak=relief?.streak??0;
    const matchColor=lesson?.match;
    const orangeReach=firstOrangeRun&&!host.reducedMotion?trayMotion.reach(gameTime,1,true):0;
    const catchAge=lastBundleColor===undefined?Infinity:catTime-bundleAt;
    const craftReceived=firstOrangeRun&&bundleNumber===1&&catchAge<1200;
    const craftFocus=!!orangeReach||craftReceived;
    const craftSize=Math.min(166,r.board.h*.52);
    const jump=playing&&!craftFocus&&!host.reducedMotion?trayMotion.pounce(gameTime):0;
    const restingCat=craftFocus?{x:180-craftSize*.57,y:r.rack.y-craftSize-42,w:craftSize,h:craftSize}:r.companion;
    const cat=jump?{...restingCat,x:restingCat.x-12*jump,y:restingCat.y-15*jump}:restingCat;
    drawHeader(...(screen==='playing'&&!assist?[90,270]:[]));
    const time=remainingTime(),timerInk=time<=10000?paperPalette.red:paperPalette.teal,headerY=layout.header.y;
    text(levelLabel(),180,headerY+16,11,paperPalette.muted);
    text(formatCountdown(time),180,headerY+36,22,timerInk);
    ctx.fillStyle='#d9cfb7';ctx.fillRect(135,headerY+41,90,2);
    ctx.fillStyle=timerInk;ctx.fillRect(135,headerY+41,90*time/trayTimeLimit(s.level),2);
    const hudY=layout.top+49;
    const firstClear=runIsFirstLesson()||firstOrangeRun;
    if(!firstClear){
     if(dioramaImage){
      paperSlip(ctx,host.art,{x:14,y:hudY+2,w:68,h:19});
      paperSlip(ctx,host.art,{x:267,y:hudY+2,w:79,h:19});
     }
     const score=past?(campaignRun()?.completedScore??0)+board.score:s.score;
     text(copy.points(score),22,hudY+17,13,paperPalette.ink,'left');text(copy.combo(past?board.combo:s.combo),338,hudY+17,13,paperPalette.ink,'right');
     if(inspecting){
      paperSlip(ctx,host.art,{x:130,y:hudY+2,w:100,h:19});
      text(past?playWords.earlier(past.steps):playWords.now,180,hudY+16,12,paperPalette.teal);
     }
     ctx.fillStyle='#c9b69355';ctx.fillRect(16,hudY+24,328,.8);
    }
    const arrivalAge=gameTime-chapterToastAt,roundAge=gameTime-roundToastAt;
    if(playing&&!sideGame()&&arrivalAge>=0&&arrivalAge<2500){
     ctx.save();
     if(!host.reducedMotion)ctx.globalAlpha=Math.min(1,(2500-arrivalAge)/300);
     paperSlip(ctx,host.art,{x:102,y:hudY+2,w:156,h:20});
     text(sceneWords.movedIn(SCENES[(activeScene??1)-1].name),180,hudY+16,11,roomTone(activeScene??1).ink);
     ctx.restore();
    }else if(playing&&!sideGame()&&roundToastText&&roundAge>=0&&roundAge<2000){
     ctx.save();
     if(!host.reducedMotion)ctx.globalAlpha=Math.min(1,(2000-roundAge)/320);
     const tw=Math.min(248,Math.max(140,Math.ceil(measureTextWidth(roundToastText,11)+24)));
     paperSlip(ctx,host.art,{x:180-tw/2,y:hudY+2,w:tw,h:20});
     text(roundToastText,180,hudY+16,11,roomTone(activeScene??1).ink);
     ctx.restore();
    }
    const pose=catCatch[companionCat],clip=catCatchClips[companionCat];
    const clipReady=!host.art.images.catsPaperCut&&!!host.art.images[clip.asset],lapCatch=clipReady&&clip.lap;
    const paperCutCat=!!host.art.images.catsPaperCut;
    const paperOrange=paperCutCat&&companionCat==='orange';
    const paperCatch=paperCutCat&&!host.reducedMotion?paperCatchAsset(host.art,companionCat):undefined;
    const [catchX,catchY]=paperCutCat?[.86,.97]:(clipReady?clip.point:undefined)??[pose?.x??.77,pose?.y??.84];
    const catchPoint=paperCatch?paperCatContact(cat,companionCat):{x:cat.x+cat.w*catchX,y:cat.y+cat.h*catchY};
    const reach=host.reducedMotion?0:orangeReach||trayMotion.reach(gameTime);
    const firstCalicoPack=firstCalicoRun;
    const firstDelivery=firstOrangeRun||firstCalicoPack;
    if(firstDelivery&&(paperOrange||firstCalicoPack)&&!host.reducedMotion){
     const firstReach=orangeReach||trayMotion.reach(gameTime,1);
     const focus=firstReach>0?firstReach*.24:bundleNumber===1?Math.max(0,1-catchAge/640)*.65:0;
     warmPaperLight(cat.x+cat.w*.60,cat.y+cat.h*.62,cat.w*.65,cat.h*.48,focus);
    }
    if(craftFocus){
     const tabletop={x:58,y:cat.y+cat.h-12,w:244,h:23};
     paperSlip(ctx,host.art,tabletop,'light');
     const tag={x:69,y:cat.y-30,w:222,h:25};
     paperSlip(ctx,host.art,tag);
     text(craftReceived?firstCraftCopy.received:playWords.firstCatchReady,180,tag.y+17,13,paperPalette.ink);
    }
    if(playing&&queuedPet&&!finishingPaper()&&!holdingPaper()){
     companionPerformance.react(companionCat,'pet',catTime);queuedPet=false;
    }
    const reaction=companionPerformance.view(catTime,host.reducedMotion);
    const smallBundle=!!paperCatch&&companionCat!=='orange';
    const bundleScale=Math.min(cat.w,cat.h)/384;
    const bundleSize=craftFocus?{w:cat.w*.43,h:cat.w*.31}:smallBundle?{w:110*bundleScale,h:79*bundleScale}:restingBundleSize(host.art);
    const bundles=past?.bundles??deliveredBundles,latest=bundles.at(-1);
    const hold=latest?.hold??0,placingAge=catchAge-hold;
    const lift=host.reducedMotion?0:catchLift(catchAge,latest?.streak);
    const tidyLean=host.reducedMotion||reach||placingAge<0||placingAge>=390?0:Math.sin(Math.PI*placingAge/390);
    const catchSprite=catCatchSprite(host.art,companionCat,reach,reaction.moment==='catch'?reaction.age:Infinity,host.reducedMotion);
    const portraitInFront=!!latest&&companionCat==='black'&&clipReady;
    const petOnBoard=(!!paperCatch||!!catchSprite&&lapCatch)&&reaction.moment==='pet'&&!host.reducedMotion;
    const boardSpring=petOnBoard?petSpring(reaction.age,false):{lift:0,squash:0,tilt:0};
    ctx.save();
    ctx.translate(cat.x+cat.w/2+(petOnBoard?reaction.shift:0),cat.y+cat.h-lift-(petOnBoard?reaction.lift+boardSpring.lift:0));
    ctx.rotate(-tidyLean*(companionCat==='tabby'?.075:.045)+(petOnBoard?reaction.lean+boardSpring.tilt:0));
    if(petOnBoard)ctx.scale(1+reaction.squash+boardSpring.squash,1-reaction.squash-boardSpring.squash);
    ctx.translate(-cat.x-cat.w/2,-cat.y-cat.h);
    const paperCatchDrawn=paperCatch&&drawPaperCatCatch(ctx,paperCatch,cat,reach,catchAge,companionCat,catchAge<hold);
    if(catchSprite&&lapCatch)drawCatCatch(ctx,catchSprite,cat);
    else if(!catchSprite&&!portraitInFront&&!paperCatchDrawn)interactiveCat(cat,reach);
    ctx.restore();
    if((paperCatchDrawn||catchSprite)&&reaction.moment==='pet'&&reaction.age>=0&&reaction.age<950)
     drawPetBurst(cat.x+cat.w*.72,cat.y+cat.h*.22,reaction.age,companionCat);
    drawBundlePile(ctx,host.art,restingCat,companionCat,bundles,catTime,age=>{
     const p=paperCatch?paperCatGrip(cat,age,companionCat):
      paperCutCat?{x:0,y:0,angle:0}:catBundlePose(host.art,companionCat,age,host.reducedMotion);
     return {x:catchPoint.x+p.x,y:catchPoint.y+p.y,angle:p.angle};
    },bundleSize,!!host.reducedMotion);
    motion.draw(ctx,host.art,activeTrayLevel(s.level),board,r.rack,catchPoint,gameTime,host.reducedMotion,matchColor,firstClear,bundleSize);
    // 接包帧的前爪在纸包前方，避免低伏时纸包挡住墨墨的脸。
    if(catchSprite&&!lapCatch)drawCatCatch(ctx,catchSprite,cat);
    else if(portraitInFront)interactiveCat(cat,reach);
    if(!assist&&screen!=='pause'&&screen!=='timeout'){
     ctx.strokeStyle='#b9aa8c77';ctx.beginPath();ctx.moveTo(r.rack.x+(shelfKeep?39:0),r.rack.y-15);ctx.lineTo(143,r.rack.y-15);ctx.moveTo(217,r.rack.y-15);ctx.lineTo(266,r.rack.y-15);ctx.stroke();
     paperSlip(ctx,host.art,{x:146,y:r.rack.y-29,w:68,h:25},'light');
     const shown=motion.occupied(gameTime,board);
     text(full?playWords.full:playWords.tray(shown,board.capacity),180,r.rack.y-11,16,full||lastSlot?paperPalette.red:paperPalette.ink,'center',true);
     const target=sideGame()||roofPlaying?undefined:trayData.current?.slotTarget,goal=featuredGoal();
     if(target||goal){
      const peak=Math.max(campaignRun()?.completedPeakSlots??0,trayBoard.peakSlots??0);
      const measure=goal&&dailyCraftMeasure(goal,trayBoard);
      const reached=goal&&goal.kind!=='slots'&&measure!==undefined&&display.packed>=(goal.kind==='firstPack'?1:2);
      const label=goal?reached?(goal.kind==='firstPack'?windmillWords.firstPackResult(measure):windmillWords.secondPackResult(measure)):craftGoalLabel(goal):
       peak>target!?clearCopy.overSlots(peak):clearCopy.aimSlots(target!);
      const x=shelfKeep?r.rack.x+39:24;
      paperSlip(ctx,host.art,{x,y:r.rack.y-26,w:99,h:21},'light');
      const missed=goal?(measure===undefined?trayBoard.removed.length>=goal.limit:measure>goal.limit):peak>target!;
      text(label,x+49,r.rack.y-11,Math.min(11,90*11/measureTextWidth(label,11)),missed?paperPalette.muted:paperPalette.teal);
     }
     if(relief){
      const label=streak>1?playWords.streakTag(streak):relief.opened?playWords.openedTag:playWords.savedTag;
      drawPopTag({x:266,y:r.rack.y-27,w:76,h:23},gameTime-relief.at,label,12,'light',streak>=3?paperPalette.red:paperPalette.teal);
     }else if(display.packed>0||!firstClear){
      const received=firstDelivery&&bundleNumber===1&&catchAge<600;
      const tag={x:received?228:268,y:r.rack.y-26,w:received?114:74,h:21};
      paperSlip(ctx,host.art,tag,received?'active-soft':'light');
      text(received?(firstCalicoPack?playWords.calicoFirstPack:playWords.firstPackDone):playWords.pack((campaignRun()?.completedPacks??0)+display.packed),tag.x+tag.w/2,r.rack.y-11,11,received?paperPalette.teal:paperPalette.muted);
     }
    }
    const firstPack=firstClear&&!trayBoard.packed;
    const firstStep=[playWords.firstRoll,playWords.secondRoll,playWords.thirdRoll][Math.min(2,trayBoard.removed.length)];
    const playerAsked=(reaction.moment==='pet'||reaction.moment==='hint')&&reaction.line;
    const stackingLine=placingAge>=200&&placingAge<950&&reaction.moment==='catch'?
     (companionCat==='orange'?playWords.orangeStraighten:companionCat==='tabby'?playWords.tabbyAlign:undefined):undefined;
    const vaseReceived=s.level===6&&highestMainLevel()===5&&bundleNumber===1&&catchAge<1200;
    const defaultLine=vaseReceived?vaseCraftCopy.prompt:firstPack?firstStep:stackingLine||reaction.line;
    const openingLine=playing&&firstCalicoRun&&gameTime<4200&&!trayBoard.packed?playWords.calicoReady:undefined;
    const windmillOpening=playing&&windmillEnabled&&activeFeatured&&!trayBoard.packed?
     allLeavesPasted()?windmillWords.challengeRule:leafEarned(activeFeatured)?windmillWords.replayNote:
     !windmill.leaves.length&&!trayBoard.removed.length?windmillWords.firstPackRule:windmillWords.extra:undefined;
    const relayOpening=relayPlaying&&board.removed.length===2?relayWords.carry(windmillWords.colors[relayPlaying.color]):undefined;
    const pairLine=lesson?.line===playWords.lessonMatch||lesson?.line===playWords.threePairs?lesson.line:undefined;
    const lessonLine=lastSlot?(!lastCanPack?playWords.lastNoMatch:pairLine??playWords.lastSlot):relayOpening||openingLine||lesson?.line||windmillOpening;
    const reliefLine=relief&&(streak>=3?playWords.tripleCatch:streak===2?playWords.doubleCatch:relief.opened?playWords.openedPack:playWords.savedPack);
    const back=playing&&board===resumedBoard&&!lastSlot?playWords.keepSlot(board.capacity-occupied):undefined;
    const relayRetry=relayPlaying&&screen==='timeout'?relayWords.retry:undefined;
    const line=past?(past.taken.length===2?playWords.reviewedClip:playWords.reviewedPaper):
     inspecting?playWords.inspectLine:trayNotice||relayRetry||playerAsked||back||lessonLine||reliefLine||(shuffleAge<1400?playWords.shuffleDone:defaultLine);
    if(!craftFocus){
     paperSpeech(ctx,host.art,r.speech);
     if(line)text(line,r.speech.x+r.speech.w/2,r.speech.y+24,12,trayNotice||full||lastSlot?paperPalette.red:paperPalette.ink);
     if(past)text(playWords.afterTake(past.reason),r.speech.x+r.speech.w/2,r.speech.y+46,12,paperPalette.red);
     if(playing&&!full)text(gameTime-brokenComboAt<1600?clearCopy.comboLost:s.hint.used?clearCopy.hintUsed:paperCopy.ask(catName())+' ›',r.speech.x+r.speech.w/2,r.speech.y+(line?47:35),12,paperPalette.teal);
    }
    if(firstClear&&display.packed===0){
     const movement=trayMotion.packing(gameTime)?playWords.gathering:
      trayMotion.pendingPack(gameTime)||display.tray.length!==occupied?playWords.landing:'';
     if(movement)text(movement,r.rack.x,r.rack.y+r.rack.h+17,11,paperPalette.muted,'left');
    }
   }else{
   drawHeader();
   text(levelLabel(),23,layout.header.y+31,18,paperPalette.ink,'left');
   if(s.mistakes.limit!==null)text(diff.remaining(s.mistakes.remaining!),170,layout.header.y+30,14,'#59351f');
   const feedbackAge=gameTime-(s.effects.label?.time??-Infinity),comboPulse=!host.reducedMotion&&feedbackAge>=0&&feedbackAge<360?Math.sin(feedbackAge/360*Math.PI)*(s.combo%5===0?.28:.16):0;
   const scoreY=layout.header.y+66,hudY=layout.header.y+49;
   paperSlip(ctx,host.art,{x:12,y:hudY,w:336,h:24},'recessed');
   text(copy.points(s.score),24,scoreY,13,paperPalette.ink,'left');
   ctx.save();ctx.translate(180,scoreY);ctx.scale(1+comboPulse,1+comboPulse);text(copy.combo(s.combo),0,0,13);ctx.restore();
   text(copy.total(s.total),336,scoreY,13,paperPalette.ink,'right');
   const d=layout.decoration;
   const catReaction=companionPerformance.view(catTime,host.reducedMotion);
   if(!s.won)interactiveCat(companionRect());
   if(tutorial)text(mode?.definition.rulesPolicy==='tutorial-protected'?sampleCopy.tutorial:words.tutorial,180,b.y+32,14,'#59351f');
   const feedback=s.effects.label;
   if(!sideGame()&&s.feedback.blocked&&gameTime-s.feedback.blocked.time<850)text(blockedCopy[s.feedback.blocked.reason],230,d.y+24,13,paperPalette.red);
   else if(!tutorial&&feedback&&gameTime-feedback.time<850)text(`${copy.combo(feedback.combo)}   ${copy.float(feedback.combo*100)}`,230,d.y+24,14,paperPalette.red);
   else text(words.remaining(s.removed.length,s.ribbons.length),230,d.y+24,13,paperPalette.muted);
   if(!tutorial)text(catReaction.line||paperCopy.pet(catName()),230,d.y+49,14,catReaction.line?paperPalette.ink:paperPalette.muted);
   }
   const finalParcel=deliveredBundles.at(-1);
   const catchHold=pileRestBeforeClear+(host.reducedMotion||!finalParcel?0:pileSettledAfter(finalParcel.hold));
   if(screen==='playing'&&s.won&&(!trayActive()||!trayMotion.busy(gameTime)&&catTime-bundleAt>=catchHold)){
    if(trayMode&&!sideGame()&&!roofPlaying&&trayData.current&&hasNextRound(trayData.current)){
     advanceRound(trayData.current);
    }else{
     screen='win';clearedAt=catTime;
     companionPerformance.react(joinedMainCat()?.id??companionCat,queuedPet?'pet':'win',catTime);
     queuedPet=false;
     if(trayActive())host.sound.play('clear');
    }
   }
  }
  if(screen==='home'&&trayMode)drawTrayHome(highest);
  else if(screen==='home'){
   const h=layout.home,reaction=companionPerformance.view(catTime,host.reducedMotion);
   if(mainMode)drawHeader(136,249);else paperSlip(ctx,host.art,{x:254,y:layout.header.y+3,w:94,h:44});
   title(copy.title,180,h.titleY,h.titleSize);
   text(reaction.line||catPersonalityCopy[companionCat].greeting[0],180,h.subtitleY,15,paperPalette.muted);
   ctx.fillStyle='#bdad8c25';ctx.beginPath();ctx.ellipse(180,h.portrait.y+h.portrait.h-3,74,10,0,0,Math.PI*2);ctx.fill();roomDecor(h.portrait,activeScene??1,true);interactiveCat(h.portrait);text(paperCopy.pet(catName()),180,h.petY,13,paperPalette.muted);
   text(wholeRun?(sampleMode?mode!.definition.name:wholeCopy.fixture(wholeRun.state().stageCount)):copy.total(totalScore(progress.bests)),180,h.scoreY,18);
   if(mainMode){const v=dailyView()!;text(dailyWords.homeStatus(v.question.questionDate,v.completed),180,h.statusY,12);}
  }
  if(screen==='levels'){
   heading(copy.choose);
   const pageStart=levelPage*levelPageSize;
   const ch=paperChapterAt(pageStart+1),tone=roomTone(ch);
   const listLabel=levels.length>levelPageSize?`${clearCopy.levelRange(pageStart+1,Math.min(pageStart+levelPageSize,levels.length))} · ${SCENES[ch-1].name}`:pages.levelsCleared(Object.keys(progress.bests).length,levels.length);
   const chapterY=layout.header.y+(levels.length>levelPageSize?77:67),slipW=levels.length>levelPageSize?184:124;
   paperSlip(ctx,host.art,{x:180-slipW/2,y:chapterY-16,w:slipW,h:24});
   text(listLabel,180,chapterY,12,tone.ink);
   const levelCards=controls().filter(c=>c.id.startsWith('level-'));
   if(levelCards.length>4){
    const pts=levelCards.map(c=>({x:c.x+c.w/2,y:c.y+c.h/2}));
    const traceSnake=(endIndex:number,tail?:{x:number;y:number})=>{
     ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
     for(let i=0;i<endIndex;i++){
      const a=pts[i],b=pts[i+1];
      if(Math.abs(a.y-b.y)<4)ctx.lineTo(b.x,b.y);
      else {const ctrlX=a.x>180?346:14;ctx.bezierCurveTo(ctrlX,a.y,ctrlX,b.y,b.x,b.y);}
     }
     if(tail){
      const a=pts[endIndex],b=pts[endIndex+1];
      if(Math.abs(a.y-tail.y)<4)ctx.lineTo(tail.x,tail.y);
      else if(b){const ctrlX=a.x>180?346:14;ctx.bezierCurveTo((a.x+ctrlX)/2,a.y,(a.x+3*ctrlX)/4,(3*a.y+b.y)/4,tail.x,tail.y);}
     }
    };
    const frontier=Math.min(pts.length-1,progress.unlockedLevel-1-pageStart);
    let curl:{x:number;y:number;vertical:boolean}|undefined;
    if(frontier>=0&&frontier<pts.length-1){
     const a=pts[frontier],b=pts[frontier+1];
     if(Math.abs(a.y-b.y)<4)curl={x:(a.x+b.x)/2,y:a.y,vertical:true};
     else {const ctrlX=a.x>180?346:14;curl={x:.25*a.x+.75*ctrlX,y:(a.y+b.y)/2,vertical:false};}
    }
    // 底层全路线羊皮纸压槽带 + 缝线
    ctx.save();
    ctx.translate(0,2);traceSnake(pts.length-1);ctx.strokeStyle='#7a5c3720';ctx.lineWidth=18;ctx.stroke();
    ctx.translate(0,-2);traceSnake(pts.length-1);ctx.strokeStyle='#cfc0a1';ctx.lineWidth=16;ctx.stroke();
    traceSnake(pts.length-1);ctx.strokeStyle='#ede2cc';ctx.lineWidth=13;ctx.stroke();
    ctx.setLineDash([4,4]);traceSnake(pts.length-1);ctx.strokeStyle='#baa68290';ctx.lineWidth=1.4;ctx.stroke();
    ctx.restore();
    // 已展开的陶红卷纸带直达当前前沿节点 + 迷你卷芯
    if(frontier>0||curl){
     ctx.save();
     traceSnake(frontier,curl);ctx.strokeStyle='#9b4225';ctx.lineWidth=15;ctx.stroke();
     traceSnake(frontier,curl);ctx.strokeStyle='#d96843';ctx.lineWidth=12;ctx.stroke();
     ctx.translate(0,-2);traceSnake(frontier,curl);ctx.strokeStyle='#f2a88875';ctx.lineWidth=2;ctx.stroke();
     ctx.restore();
    }
    if(curl){
     ctx.save();ctx.translate(curl.x,curl.y);if(!curl.vertical)ctx.rotate(Math.PI/2);
     ctx.scale(.65,.76);
     ctx.fillStyle='#5c291944';ctx.beginPath();ctx.ellipse(1,2,8,10,0,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#db6a44';round({x:-6,y:-9,w:12,h:18},5);ctx.fill();
     ctx.strokeStyle='#9b4225';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle='#6b2e1b';ctx.beginPath();ctx.ellipse(0,-7.5,5,2.6,0,0,Math.PI*2);ctx.fill();
     ctx.strokeStyle='#f7e4cd';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(0,-7.5,3.2,1.6,0,0,Math.PI*1.6);ctx.stroke();
     ctx.restore();
    }
   }
   const highest=highestMainLevel(),frontier=Math.min(levels.length,Math.max(progress.unlockedLevel,highest+1));
   for(const c of levelCards){
    const n=Number(c.id.slice(6)),best=progress.bests[n];
    const cleared=best!==undefined||trayMode&&(n<=highest||n<frontier);
    const current=n===(trayMode?frontier:progress.currentLevel)&&!c.disabled&&(!trayMode||!cleared);
    if(c.disabled){
     ctx.save();round(c,8);ctx.fillStyle='#f3ead7de';ctx.fill();ctx.strokeStyle='#cab79599';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.stroke();ctx.restore();
    }else{
     paperSlip(ctx,host.art,c,current?'selected':'light');
     if(current){ctx.save();round(c,8);ctx.clip();ctx.fillStyle=tone.accent;ctx.fillRect(c.x,c.y,c.w,5);ctx.restore();}
     if(current){ctx.save();ctx.strokeStyle=tone.border;ctx.lineWidth=1.8;round({x:c.x-2,y:c.y-2,w:c.w+4,h:c.h+4},10);ctx.stroke();ctx.restore();}
    }
    const reward=DECORATIONS.find(decor=>decor.mainLevel===n);
    const rewardCat=n===20?'calico':n===80?'tabby':n===100?'american':undefined;
    const badge={x:c.x+3,y:c.y+3,w:rewardCat?17:20,h:rewardCat?17:20};
    if(reward){
     const source=reward.chapterId===1?host.art.images.keepsakes:host.art.images[`keepsakesC${reward.chapterId as 2|3|4|5|6}`];
     if(!drawSilhouette('reward-'+n,source,badge,(pen,box)=>paperKeepsake(pen,host.art,reward.chapterId,reward.slotIndex-1,box)))paperPaw(ctx,c.x+11,c.y+12,10,current?'#e4dbb8':'#9a744a');
    }else if(n===8){paperTicket(ctx,host.art,{x:c.x+4,y:c.y+5,w:18,h:12});}
    if(rewardCat)drawSilhouette('reward-cat-'+n,host.art.images.catsPaperCut,{...badge,x:reward?badge.x+17:badge.x},(pen,box)=>paperCat(pen,host.art,rewardCat,box));
    const cardNote=best!==undefined?(levels.length>10?copy.points(best):words.best(best)):current&&!cleared?words.start:undefined;
    text(String(n).padStart(2,'0'),c.x+c.w/2,c.y+c.h*(cardNote?.49:.62),22,current?'#fffaf0':c.disabled?paperPalette.muted:paperPalette.ink);
    if(!c.disabled&&cardNote)text(cardNote,c.x+c.w/2,c.y+c.h*.79,10,current?'#e8eddf':paperPalette.muted,'center',false);
    if(cleared&&!c.disabled)paperPaw(ctx,c.x+c.w-11,c.y+15,11,current?'#e4dbb8':'#8b794e');
    else if(c.disabled)paperNavIcon(ctx,'lock',c.x+c.w-11,c.y+12,'#9a8c73');
   }
   const lastCard=levelCards[levelCards.length-1];
   const footerSpace=lastCard?layout.height-layout.bottom-(lastCard.y+lastCard.h):0;
   if(levelCards.length>4&&footerSpace>=86){
    const fy=lastCard.y+lastCard.h+Math.min(28,(footerSpace-74)/2);
    ctx.save();ctx.fillStyle='#b89e7426';ctx.beginPath();ctx.ellipse(92,fy+67,38,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
    catPortrait(companionCat,{x:54,y:fy,w:74,h:70});
    paperSlip(ctx,host.art,{x:138,y:fy+14,w:184,h:44});
    text(paperCopy.levelPath(catName()),230,fy+34,12,paperPalette.ink);
    text(paperCopy.milestoneNote,230,fy+50,10,paperPalette.muted);
   }
  }
  if(screen==='win'&&trayActive()&&!sideGame()&&!roofPlaying)drawClear();
  if(screen==='workbench'||screen==='win'&&roofPlaying)drawRooftop();
  if(screen==='end'&&trayActive())drawEnding(activeScene??1);
  if((!trayActive()||sideGame()&&screen==='win')&&(screen==='end'||screen==='win')){
   const ending=screen==='end',s=gameView(),r=resultLayout(layout.height,layout.top,layout.bottom);
   paperMount(ctx,host.art,r.panel);ctx.fillStyle=paperPalette.teal;ctx.fillRect(r.panel.x+24,r.panel.y,272,3);
   const joined=joinedMainCat();
   const target=featuredGoal(),actual=target&&dailyCraftMeasure(target,trayBoard);
   const compact=!!target&&r.titleY-27<layout.header.y+44;
   const paper=activeFeatured&&windmillEnabled&&saved?windmillPaper():undefined;
   const dailyTitle=paper?windmillWords.leafReady(windmill.leaves.length+1):activeFeatured?dailyRoundLabel(activeFeatured):copy.clear;
   title(joined?clearCopy.catArrived(joined.name):ending?copy.allClear:relayPlaying?relayWords.win:dailyTitle,180,r.titleY+(compact?8:0),compact?24:30);
   const feedback=featuredGoalImproved&&saved?windmillWords.goalNewBest:
    target&&actual!==undefined&&featuredGoalResult==='missed'?windmillWords.goalShortfall(actual-target.limit,target.kind==='slots'?windmillWords.slotsUnit:windmillWords.rollsUnit):
    paper?windmillWords.dailyRule:activeFeatured&&windmillEnabled&&!allLeavesPasted()&&saved&&leafEarned(activeFeatured)?windmillWords.replayNote:
    target&&windmill.placed&&saved&&featuredGoalResult==='won'?nextCraftPreview():undefined;
   text(relayPlaying&&saved?relayWords.saved:joined?clearCopy.catNote:feedback??catPersonalityCopy[companionCat].win[0],180,r.noteY+(compact?7:0),13,feedback?paperPalette.teal:paperPalette.muted);
   catPortrait(joined?.id??companionCat,r.cat);
   if(ending){text(words.end(levels.length),180,r.statsY,22);text(copy.total(totalScore(progress.bests)),180,r.statsY+34,20);}
   else {
    stat(copy.scoreLabel,String(s.score),84,r.statsY);stat(copy.bestComboLabel,`×${s.maxCombo}`,180,r.statsY);
    if(featuredTray()){
     stat(clearCopy.time,formatRunTime(runElapsed),276,r.statsY);
     const goal=featuredGoal(),measure=goal&&dailyCraftMeasure(goal,trayBoard);
     if(goal&&measure!==undefined&&featuredGoalResult){
      const outcome=featuredGoalResult==='assisted'?windmillWords.goalAssist:featuredGoalResult==='won'?windmillWords.goalDone:windmillWords.goalMiss;
      const actual=goal.kind==='slots'?windmillWords.slotResult(measure):goal.kind==='firstPack'?windmillWords.firstPackResult(measure):windmillWords.secondPackResult(measure);
      text(`${outcome} · ${actual}`,180,r.timeY,13,paperPalette.teal);
     }else if(relayPlaying){
      const colors=daily.relay!.colors;
      colors.forEach((color,i)=>paperBundle(ctx,host.art,color,{x:54+i*202,y:r.cat.y+r.cat.h-54,w:50,h:38}));
      text(saved?relayWords.left(recruitment!.state().data.collection.freeTickets):playWords.saveError,180,r.timeY,13,saved?paperPalette.teal:paperPalette.red);
     }else text(longlineCopy.featured(Math.min(featuredDays(daily),14)),180,r.timeY,13,paperPalette.teal);
    }
    else {stat(copy.totalLabel,String(s.total),276,r.statsY);text(playWords.clearTime(formatRunTime(runElapsed)),180,r.timeY,15);}
   }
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
  if(screen==='pause'||screen==='settings'||screen==='deadlock'&&!inspecting||assist){ctx.fillStyle='#2f3c3260';ctx.fillRect(0,0,360,layout.height);}
  if(assist){
   const r=assistLayout(layout.height,layout.top,layout.bottom);paperModalCard(ctx,host.art,r.panel);
   const undoTitle=assist.steps>1?playWords.rewindTitle(assist.steps):trayBoard.undo?.count===2?playWords.undoClipTitle:playWords.undoTitle;
   text(assist.kind==='undo'?undoTitle:assist.kind==='shuffle'?playWords.shuffleTitle:playWords.expandTitle,180,r.titleY,24,paperPalette.ink,'center',true);
   ctx.fillStyle='#cbb38c66';ctx.fillRect(r.panel.x+28,r.titleY+14,r.panel.w-56,1);
   catPortrait(companionCat,r.cat);
   const undoLine=screen==='deadlock'&&campaignRun()&&recovery?playWords.returnSlots(trayBoard.capacity-recovery.before.tray.length):
    trayBoard.undo?.count===2?playWords.undoClip:playWords.undoDetail;
   text(assist.kind==='undo'?undoLine:assist.kind==='shuffle'?playWords.shuffleDetail:playWords.expandDetail,180,r.timeY,13);
   if(assist.kind!=='expand')text(assist.steps>1?playWords.rewindLimit:assist.kind==='undo'?playWords.undoLimit:playWords.shuffleLimit,180,r.timeY+23,12,paperPalette.muted);
   const adHint=assistNeedsAd(assist.kind)?playWords.adWatch:host.assistAd?.mode==='rewarded'&&assist.kind==='undo'?playWords.adFirstUndoFree:playWords.adPreview;
   if(trayNotice||adHint)text(trayNotice||adHint,180,r.timeY+45,11,trayNotice?paperPalette.red:paperPalette.muted);
  }else if(screen==='pause')drawPause();
  else if(screen==='settings')drawSettings();
  else if(screen==='deadlock'&&!inspecting){
   const panel=deadlockPanel(),{y}=panel;paperModalCard(ctx,host.art,panel);
   text(playWords.deadlock,180,y+43,25,paperPalette.red);
   const free=trayBoard.capacity-trayBoard.tray.length;
   if(free===1&&!trayMotion.busy(gameTime)){
    const rack=trayPlayLayout(layout.height,layout.top,layout.bottom).rack;
    const cell=(rack.w-12)/8,x=rack.x+6+trayBoard.tray.length*cell;
    ctx.save();ctx.strokeStyle='#a84329';ctx.lineWidth=2;
    ctx.strokeRect(x+1,rack.y+6,cell-4,rack.h-12);ctx.restore();
   }
   const reason=free===1?playWords.deadlockPair:relayPlaying?relayWords.retry:campaignRun()&&recovery?playWords.reviewCause(recovery.choice,recovery.reason):
    campaignRun()&&trayBoard.packed&&!trayBoard.shuffledLevel?playWords.pastPack:playWords.deadlockFull;
   text(reason,180,y+82,12,paperPalette.ink);
   text(playWords.stoppedAt(formatCountdown(remainingTime())),180,y+68,13,paperPalette.muted);
  }
  if(screen==='save-error'||screen==='storage-notice'||screen==='timeout'){
   const r=notice();ctx.fillStyle='#2f3c3270';ctx.fillRect(0,0,360,layout.height);paperModalCard(ctx,host.art,r.panel);
   const label=screen==='timeout'?playWords.timeUp:screen==='save-error'?words.saveFailed:words.storageUnsupported;
   if(screen==='timeout'){
    ctx.save();ctx.translate(180,r.titleY+2);ctx.rotate(-.04);
    round({x:-66,y:-22,w:132,h:44},8);ctx.fillStyle='#f8e6dc';ctx.fill();
    ctx.strokeStyle=paperPalette.red;ctx.lineWidth=1.8;ctx.stroke();
    ctx.lineWidth=.7;round({x:-62,y:-18,w:124,h:36},5);ctx.stroke();
    text(label,0,8,22,paperPalette.red,'center',true);ctx.restore();
    catPortrait(companionCat,{...r.art,y:r.art.y+12,h:Math.max(54,r.art.h-32)});
    paperSlip(ctx,host.art,{x:124,y:r.noteY-48,w:112,h:30},'recessed');
    text('00:00',180,r.noteY-26,20,paperPalette.red,'center',true);
    text(playWords.timeUpNote,180,r.noteY+1,13,paperPalette.muted);
   }else {
    text(label,180,r.titleY,24,paperPalette.ink,'center',true);
    catPortrait(companionCat,r.art);text(screen==='save-error'?words.saveRetryDetail:words.storagePreserved,180,r.noteY+3,12,paperPalette.muted);
   }
  }
  if(['cats','recruitment','recruitment-probability','recruitment-result','recruitment-pending','exchange','exchange-confirm','exchange-result'].includes(screen))drawCollection();
  if(screen==='featured'||screen==='daily-ticket')drawDaily();
  if(screen==='windmill')drawWindmillTable();
  if(screen==='memorial')drawMemorial();
  for(const c of controls()){
   if(c.id.startsWith('level-')||c.id.startsWith('reward-')&&!c.primary||c.id.startsWith('decor-')||c.id==='room-vase'||c.id==='room-prop'||c.id==='room-roof-lamp'||c.id==='room-coaster'||c.id==='room-paper'||c.id==='room-windmill'||c.id.startsWith('room-cat-')||c.id==='pet-cat'||c.id==='hint'&&trayActive()&&screen==='playing')continue;
   if(c.id.startsWith('relay-pick-')){
    const x=c.x+(c.id==='relay-pick-0'?104:49),y=c.y+c.h-23;
    paperSlip(ctx,host.art,{x:x-39,y,w:78,h:23},c.pressed?'selected':'light');
    text(c.label,x,y+16,14,c.pressed?'#fffaf0':paperPalette.ink);
    continue;
   }
   if(c.id.startsWith('windmill-color-')){
    const color=Number(c.id.slice('windmill-color-'.length));
    paperSlip(ctx,host.art,c,'light');paperBundle(ctx,host.art,color,{x:c.x+8,y:c.y+12,w:24,h:22});
    text(c.label,c.x+57,c.y+28,14);continue;
   }
   if(screen==='home'&&trayMode){
    if(c.id==='windmill-open'){
     const goal=windmill.placed&&c.label!==windmillWords.todayDone?dailyCraftGoal(todaysFeatured()):undefined;
     if(c.primary)paperButton(ctx,c,true,host.art);
     else paperSlip(ctx,host.art,{x:c.x+4,y:c.y+4,w:c.w-8,h:c.h-8},'recessed');
     const cx=c.x+c.w/2,cy=c.y+c.h/2;
     const labelX=windmill.leaves.length?cx+9:cx;
     if(windmill.leaves.length)drawWindmill(ctx,cx-(c.primary?82:42),cy-1,c.primary?30:18,windmill.leaves.map(leaf=>leaf.color));
     text(c.label,labelX,cy+(goal?-2:c.primary?8:5),c.primary?24:14,c.primary?'#fff0cf':paperPalette.teal);
     if(goal)text(craftGoalLabel(goal),labelX,cy+(c.primary?20:12),11,c.primary?'#fff0cf':paperPalette.muted);
     continue;
    }
    if(c.primary&&c.label!==roofWords.table&&homeStartPaper(ctx,host.art,c,c.label===words.start))continue;
    if(c.primary&&c.label===roofWords.table){paperSlip(ctx,host.art,c,'selected');}
    text(c.label,c.x+c.w/2,c.y+c.h/2+(c.primary?13:6),c.primary?c.label===roofWords.table?25:42:c.y===layout.header.y?18:15,c.primary?'#fff0cf':'#163e2c');
    continue;
   }
   if(c.y===layout.header.y){drawHeaderControl(c);continue;}
   if(c.id==='paper-page-prev'||c.id==='paper-page-next'){
    const x=c.x+c.w/2,y=c.y+c.h/2;
    paperSlip(ctx,host.art,{x:x-18,y:y-14,w:36,h:28},c.disabled?'recessed':'light');
    paperNavIcon(ctx,c.id==='paper-page-prev'?'left':'right',x,y,c.disabled?paperPalette.muted:paperPalette.teal);
    continue;
   }
   if(screen==='playing'&&runIsFirstLesson()&&['undo','expand','shuffle'].includes(c.id)){
    text(c.label,c.x+c.w/2,c.y+c.h/2+5,12,c.disabled?paperPalette.muted:paperPalette.teal);
    continue;
   }
   if(c.id==='scene-prev'||c.id==='scene-next'){
    const x=c.x+c.w/2,y=c.y+c.h/2;
    paperSlip(ctx,host.art,{x:x-16,y:y-15,w:32,h:30},c.disabled?'recessed':'light');
    paperNavIcon(ctx,c.id==='scene-prev'?'left':'right',x,y,c.disabled?paperPalette.muted:paperPalette.ink);
    continue;
   }
   if(c.id==='inspect'){text(c.label+' ›',c.x+c.w/2,c.y+30,13,paperPalette.teal);continue;}
   if(screen==='pause'||screen==='deadlock'&&!assist){
    if(c.primary){paperButton(ctx,c,true,host.art);if(screen==='pause')paperNavIcon(ctx,'right',220,c.y+c.h/2,'#fff4df');}
    else paperButton(ctx,c,false,host.art,!!c.disabled);
    text(c.label,c.x+c.w/2,c.y+c.h/2+(c.primary?6:5),c.primary?17:c.fontSize??14,c.primary?'#fff4df':paperPalette.ink);
    continue;
   }
   if(screen==='settings'){
    if(c.id==='sound'||c.id==='music')drawSoundSwitch(c);
    else if(c.id!=='close'){
     paperSlip(ctx,host.art,{x:c.x+5,y:c.y+5,w:c.w-10,h:c.h-10},c.disabled?'recessed':'light');
     text(c.id.endsWith('higher')?'+':'−',c.x+c.w/2,c.y+c.h/2+7,23,c.disabled?paperPalette.muted:paperPalette.ink);
    }
    else {paperButton(ctx,{x:c.x+23,y:c.y+3,w:c.w-46,h:c.h-6},false,host.art);paperNavIcon(ctx,'left',152,c.y+c.h/2);text(c.label,184,c.y+c.h/2+5,15);}
    continue;
   }
   if(c.pressed!==undefined){
    const box={x:c.x,y:c.y+4,w:c.w,h:c.h-8};
    if(screen==='recruitment-probability')paperButton(ctx,box,c.pressed,host.art);
    else paperSlip(ctx,host.art,box,c.pressed?'selected':'light');
    text(c.label,c.x+c.w/2,c.y+c.h/2+5,15,c.pressed?'#fffaf0':paperPalette.ink);
    continue;
   }
   ctx.save();
   const clearLink=trayActive()&&(screen==='win'&&['home','levels','replay','next'].includes(c.id)&&!c.primary||screen==='end'&&c.id==='home'),quiet=c.id==='recruitment-video';
   if(c.id===`companion-${companionCat}`){
    paperSlip(ctx,host.art,{x:c.x+2,y:c.y+2,w:c.w-4,h:c.h-4},'selected');
    text(c.label,c.x+c.w/2,c.y+c.h/2+5,14,'#fff4de');ctx.restore();continue;
   }
   if(screen==='recruitment'&&['exchange','recruitment-probability'].includes(c.id)){
    paperSlip(ctx,host.art,{x:c.x,y:c.y+4,w:c.w,h:c.h-8},'light');
    text(c.label,c.x+c.w/2,c.y+c.h/2+5,c.fontSize??14,c.disabled?paperPalette.muted:paperPalette.ink);ctx.restore();continue;
   }
   if(c.id==='scene-use'&&c.disabled){
    const active=c.label===sceneWords.using;
    const box={x:c.x,y:c.y+3,w:c.w,h:c.h-6};
    if(active)paperButton(ctx,box,false,host.art);
    else paperSlip(ctx,host.art,box,'recessed');
    text(active?`✓  ${c.label}`:c.label,c.x+c.w/2,c.y+c.h/2+5,14,active?paperPalette.teal:paperPalette.muted,'center',active);ctx.restore();continue;
   }
   if(clearLink)paperSlip(ctx,host.art,{x:c.x+2,y:c.y+4,w:c.w-4,h:c.h-8},'light');
   else if(!quiet&&!c.id.startsWith('scene-preview-'))paperButton(ctx,c,!!c.primary&&!c.disabled,host.art,!!c.disabled);
   if(c.id==='next'&&screen==='win'&&trayActive()&&game.state().level<=5&&!host.reducedMotion){
    const t=(catTime-clearedAt-1100)/550;
    if(t>=0&&t<1){
     const x=c.x-35+(c.w+70)*t;
     ctx.save();round({x:c.x+8,y:c.y+5,w:c.w-16,h:c.h-11},10);ctx.clip();
     const shine=ctx.createLinearGradient(x-27,c.y+c.h,x+27,c.y);
     shine.addColorStop(0,'#ffe6a400');shine.addColorStop(.5,'#ffe6a43b');shine.addColorStop(1,'#ffe6a400');
     ctx.fillStyle=shine;ctx.fillRect(c.x,c.y,c.w,c.h);ctx.restore();
    }
   }
   text(c.label,c.x+c.w/2,c.id.startsWith('scene-preview-')?c.y+c.h-7:c.y+c.h/2+(c.primary?6:5),c.fontSize??(clearLink?14:c.primary?19:16),c.disabled?paperPalette.muted:c.primary?'#fffaf0':paperPalette.ink);ctx.restore();
  }
  ctx.restore();
 }
 function runIsFirstLesson(){return trayData.current?.level===1&&!trayData.current.roundIndex&&!roofPlaying&&!sideGame()&&progress.bests[1]===undefined;}
 function gameView(){
  const raw=game.state(),run=campaignRun(),whole=!activeFeatured?wholeRun?.state():undefined;
  const board=trayActive()?{...raw,
   available:trayBoard.fullMatch||clipPairs(activeTrayLevel(raw.level)).length?raw.available.filter(fitsFullRack):raw.available,
   score:(run?.completedScore??0)+trayBoard.score,combo:trayBoard.combo,
   maxCombo:Math.max(run?.completedMaxCombo??0,trayBoard.maxCombo),
  }:raw;
  if(whole)return {...board,total:whole.total,delta:whole.delta,newRecord:whole.delta>0};
  return run?{...board,bests:progress.bests,total:campaignTotal,delta:clearDelta,newRecord:clearDelta>0}:board;
 }
 function levelLabel(){if(relayPlaying)return relayWords.title;if(roofPlaying)return rooftopCraft(roofPlaying.craft).parts[roofPlaying.step].name;if(activeFeatured)return windmillEnabled?dailyRoundLabel(activeFeatured):dailyWords.inGame(activeFeatured.questionDate);if(mode?.definition.rulesPolicy==='tutorial-protected')return sampleCopy.label(mode.definition.id);const round=campaignRun();if(round){const total=campaignRounds(round.level).length;return total>1?copy.round(round.level,round.roundIndex!+1,total):copy.level(round.level);}const n=game.state().level+(wholeRun?.state().phase==='transition'?1:0);return wholeRun?(sampleMode?sampleCopy.stage(mode!.definition.id,n,wholeRun.state().stageCount):wholeCopy.stage(n,wholeRun.state().stageCount)):copy.level(n);}
 function state(){const s=gameView(),b=layout.board,data=ledger.state().data,{recruitmentData,companionCat:storedCompanion,dailyData:storedDaily,permanentData:storedPermanent,sceneDisplayData:storedScene,legacyUnmappedFields,...publicProgress}=progress;return {...s,elapsedMs:runElapsed,remainingMs:trayActive()?remainingTime():undefined,timeLimitMs:trayActive()?trayTimeLimit(s.level):undefined,timerRunning:screen==='playing'&&!assist&&!s.mistakes.completed,mainTray:trayActive()?{capacity:trayBoard.capacity,tray:trayBoard.tray,packed:(campaignRun()?.completedPacks??0)+trayBoard.packed,roundIndex:campaignRun()?.roundIndex,roundCount:campaignRun()?campaignRounds(s.level).length:undefined,full:storageFull(trayBoard),canUndo:!!trayBoard.undo,shuffled:!!trayBoard.shuffledLevel||!!trayRun()?.usedShuffle,fullMatch:!!trayBoard.fullMatch,assist:assist?.kind,notice:trayNotice,motion:trayMotion.state(gameTime),bestTime:trayData.bestTimes[s.level]}:undefined,whole:!activeFeatured?wholeRun?.state():undefined,recruitment:recruitment?.state(),permanent:permanent?JSON.parse(JSON.stringify({firstClears:permanent.firstClears,grants:permanent.grants})):undefined,collection:collectionView(),companionCat,daily:dailyView(),sceneDisplay:sceneView(),rooftop:{parts:{...rooftop.parts},inPlay:roofPlaying?.craft},
  displayedCats:['home','playing','pause','timeout','failure','deadlock','rule','stage-transition','win','end'].includes(screen)?[joinedMainCat()?.id??companionCat]:[],longlineCats:{...longline,placedDecorCount:placedDecorCount(),calicoProgress:firstClearCalicoProgress},catPerformance:companionPerformance.view(catTime,host.reducedMotion,screen==='win'),
  recruitmentResult:drawReply?{...drawReply,...(drawReply.request?{request:{...drawReply.request}}:{})}:undefined,levelLabel:levelLabel(),challengeId,snapshot:liveSnapshot(data),snapshotDiagnostic:{issue:snapshotIssue,writeBlocked,restored},gestures:gestures.state(),screen,tutorial,failure:{reason:failureReason,freeContinueAvailable:continueOffer()==='tutorial',continueSource:continueOffer(),resolution:challengeId?data.failures[challengeId]:undefined},progress:{...publicProgress,continueData:data,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}},storageSaved:saved&&(wholeRun?.state().saved??true),soundEnabled:progress.soundEnabled,viewport:{width,canvasHeight:height,...layout},layout:{boardX:(b.x+s.layout.boardX)*layout.unit,boardY:(b.y+s.layout.boardY)*layout.unit,boardScale:s.layout.boardScale*layout.unit},controls:controls()};}
 function useHint(){if(screen!=='playing'||!game.useHint()){if(trayActive())trayNotice=playWords.noHint;return false;}const run=trayRun();if(trayActive()&&run)setTrayRun({...run,hint:game.state().hint.target,...(run.roundIndex!==undefined?{usedHint:true as const}:{})});syncCatPerformance();companionPerformance.react(companionCat,'hint',catTime);host.sound.play('hint');persist();return true;}
 function resumePending(requestId:string){const s=store.pending[ledger.state().data.requests[requestId]?.challengeId];if(!s||s.pendingReward?.requestId!==requestId||writeBlocked)return false;if(sideGame()){if(!persist())return false;leaveFeatured();}if(!restore(s))return false;persist();return saved;}
 resize(width,height);
 if(!writeBlocked&&permanent&&silverCatBackfillClear(permanent))recruitment?.flush();
 syncDaily();return {state,resize,pointerDown:gestures.down,pointerMove:gestures.move,pointerUp:gestures.up,pointerCancel:gestures.cancel,cancelGestures:gestures.cancelAll,activate,draw,pause,requestContinue,resolveContinue,useHint,resumePending,recruitment,selectCompanion,syncDaily};
}
