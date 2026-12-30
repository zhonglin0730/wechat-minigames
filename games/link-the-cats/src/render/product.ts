import {arrange,bond,cloth,corners,leave,ready,relationNames,thresholds,seasonsAt} from '../core/yard.ts';
import {patioScreen,type Patio} from './patio.ts';
import type {RetentionEvent} from '../platform/retention.ts';
import {suggest,canWarmUp,missesYou,recordPlay} from '../core/suggestions.ts';
import {chapter as dayChapter} from '../core/chapters.ts';
import {eveningAt,eveningTitle,eveningLimit} from '../core/evenings.ts';
import {openingBadges,fitsPair,flairValue,flairTarget,streakTarget,skilled} from '../core/flair.ts';
import {eveningBackdrop,eveningHint,eveningMeter,eveningWin,maple} from './evenings.ts';
import {games,keepsakes,finisherName,ways,playRooms,playSteps,playPrompt,playEnd,type Traits} from '../core/friends.ts';
import {collected,dressed,fit,pieces,price} from '../core/studio.ts';
import {brooch,flourish,printCard,traces} from './studio.ts';
import {paintMoment,shareIcon,welcomeMoment,winMoment} from './share.ts';
import {latestKeepsake} from '../core/landmark.ts';
import {emblem,hangingSeal} from './friend-art.ts';
import {friendPage} from './friend-page.ts';
import {catchMs,playWithCat,type Play} from './friend-room.ts';
import {bringHome,fitting,groupPrint,playTogether,revealVisit,seed,temper,titles,duet,collections} from '../core/daybook.ts';
import {butterfly} from './courtyard.ts';
import {windowsill,planter} from './daybook.ts';
import {surprise,rememberTouch,touchLine} from '../core/yard.ts';
import {sealed,sealTarget,sealMiss,sealStep} from '../core/precision.ts';
import {waking,following} from './reunion.ts';
import {beginSky,nextSky,stitchTitle,stitchHint,nextStroke,skyStop,stargazing,complete as woven,skyMotif,scenes as scrollNames} from '../core/scroll.ts';
import {background as folioRoom,folioName,lastLeaf,storyPage,threadLights,paintedAir,constellation,skyCaption,type Folio} from './scroll.ts';
import {storyLine,leaves,vistaRoom,painted,volumeCount} from '../core/letters.ts';
import {cutStar,cutTarget} from '../core/flair.ts';
import {waypointAt,waypointDone} from '../core/waypoint.ts';
import {waypointHint,waypointRim,waypointFinal,waypointResult} from './waypoint.ts';
import {newWishes,fulfilled,gifts} from '../core/wishes.ts';
import {blink} from './eyelids.ts';
import {travelId,lastStop,destination,firstStop,stampCount,stationIndex,stationCount,stationSize} from '../core/itinerary.ts';
import {journal,history,sealMark,pendant,shelfDisplay,voyageMedal,treasures,journalTitles,travelMap} from './journal.ts';
import {profile,markPartner,signature,trials,quests,talents,type Partner,bestBond} from '../core/orange.ts';
import type {Cast} from './types.ts';
import {skills,shortMoves} from './rush.ts';
import {finishName,handCount,milestone,relayBonus,relaySummary} from '../core/tempo.ts';
import {paperFeel as feel} from './paper-feel.ts';
import {runner,starLand,sealAt} from './match-feel.ts';
import {coverArrow} from './reveal.ts';
import {drawDash,rushLight,hits,returnAt} from './dash.ts';
import {scenes} from './scenes.ts';
import {milestoneAt,milestoneIcon,nextMilestone} from './milestone.ts';

import {catActs,companionCues} from './cat-acting.ts';
import {badge,releaseBadge,describePuzzle,hideInBag,puzzleNames,type Badge} from './board-puzzles.ts';
import {pawHint,pawTask,pawRetry} from '../core/paw.ts';
import {completed,craftFor} from '../core/craft.ts';
import {atOrigin,postalRoute} from '../core/post.ts';
import {divider,letter,letterScene,letterText,postHint,postMeter} from './post.ts';
import {landmarkAt,landmarkAction,keepsakes as travelPins,keepsakeLevel} from '../core/landmark.ts';
import {landmarkHint,keepsake as drawKeepsake} from './landmark.ts';
import {sighting,glimpse} from './encounters.ts';
import {paintPrint,doorAt,gardenScene,gardenNote,gardenPhoto,createGardenLife} from './garden.ts';
import {createRoomLife} from './room-visits.ts';
import {outingAt,outingTitles} from '../core/outings.ts';
import {outingStep,outingHint,paintOuting,outingResult} from './outings.ts';
import {propVerbs,watchLight,mote} from './room-life.ts';
import {roomKeys,sceneTier} from '../platform/assets.ts';
import type {VideoControl,VideoOutcome} from '../platform/wechat-ads.ts';
import {lanternLevel,charms,photoLevels,frameGoals,frames,goldCount,photoPair,switchCat} from '../core/collection.ts';

import { coverButton, coverText, coverWordmark, sceneArt, courtyardBackdrop, courtyardButton, courtyardCat, courtyardInk, courtyardPanel, courtyardSwitch, courtyardTitle, stageFrame } from './courtyard.ts';
import type { CourtyardScene } from './courtyard.ts';

import { COMBO_WINDOW_MS, RELAY_GRACE_MS, relayHeld, createGame, toolsInRun, stars, teachesRoute, RUSH_START_MS, RUSH_ROUNDS, rushRules, lastChargeClue, lastChance, EXTRA_POUNCE_MS, GUARD_SCORE } from '../core/game.ts';
import { chapterMastery, personalBest, starTarget } from '../core/mastery.ts';
import { lightLevel, routesFor, readyBits, roomPropActions, earnMemory, saveMemory, countMemories, type MemoryAction } from '../core/memories.ts';
import { coveredTiles, exposedCovers, findPath, hasLegalPair, hasLinkFrom, isExposed, isUncovered, legalPairs, previewPair, tileCount } from '../core/board.ts';
import { campaignLevels, getLevel, journeyLevels,rescues } from '../content/levels.ts';
import type { ActionResult, Board, CatId, LegalPair, LevelDefinition, LinkGame, RunState, StageGoal, ToolKind } from '../core/types.ts';
import { loadProgress, saveProgress, localDay, levelForRun, type Progress, type StoragePort } from '../platform/store.ts';
import { catNames, sceneNames, words } from '../copy.ts';
import { color, text, tile, pile, catFace, star, createLayerFaces } from './paint.ts';
import type { Art, Control, Rect, MakeSurface, SceneImage, SoundName, Surface } from './types.ts';
import {availableCats, videoWait, canShow, completeTrip, reached, winStreak, streakTitle, completeJourney, completeLevel, decorations, flowerGiftLevel, markShown, recruitMilestones, recruit, redeem, todayGrowth, totalCleared, type Placement} from '../core/growth.ts';
type Screen = 'folio'|'patio'|'garden'|'studio'|'mail'|'friend'|'journal'|'trip'|'souvenir'|'wishes'|'orange'|'album'|'finale'|'memories'|'room'|'recruit'| 'home'|'game'|'pause'|'result'|'levels'|'cats'|'settings'|'confirm'|'save-error'|'read-error';
const matchThreadMs=175;
const maxMatchThreads=4;
const memoryActionLabels:Partial<Record<MemoryAction,string>>={
  'room-curtain':'拉开窗帘','room-plant':'闻一闻花盆','room-basket':'窝进睡篮',
  'room-chime':'拨响风铃','room-pencil':'拨一拨铅笔','room-lamp':'点亮台灯',
};
function memoryLabel(action:MemoryAction){
  const slot=roomPropActions.flat().indexOf(action);
  return memoryActionLabels[action]??decorations[slot]+' · '+propVerbs[slot];
}
function lightingAt(n:number){
  const i=(n-lightLevel(0))/12;
  return Number.isInteger(i)&&i>=0&&i<6?i:-1;
}
const goalCopy={
  reveal:{title:'找纽扣',marker:'纽扣',instruction:'纽扣露出来就算找到',done:'纽扣找齐了'},
  collect:{title:'收茶笺',marker:'茶笺',instruction:'揭开笺印猫牌，配对后才收下',done:'茶笺收齐了'},
  dismantle:{title:'拆星垛',marker:'星牌',instruction:'先拆盖牌，露出星牌',done:'星垛拆开了'},
};
const lampCopy={title:'拼好台灯',marker:'部件',instruction:'拆开三处盖牌，找灯罩、灯杆和灯座',done:'台灯拼好了'};
const napCopy={title:'午睡醒来',marker:'月牙猫',instruction:'拆开金边牌，找两只月牙猫',done:'两只猫都醒啦'};
const rescueCopy={title:'营救小猫',marker:'红结',instruction:'拆开盖牌，配对所有红结牌就获救',done:'小猫得救啦'};
function copyForGoal(goal:StageGoal){return goal.theme==='rescue'?rescueCopy:goal.theme==='lamp'?lampCopy:goal.theme==='nap'?napCopy:goalCopy[goal.kind];}
function sunnyWindow(s:RunState){return s.levelId==='7'&&!!s.board.layout&&(s.peakReveal??0)>=4;}
function goalStatus(goal:StageGoal,state:RunState,bomb:boolean){
  const {board,goalMask:mask=0}=state;
  const copy=copyForGoal(goal),total=goal.tiles.length;
  const found=goal.tiles.reduce((n,_,i)=>n+Number(!!(mask&(1<<i))),0);
  const parts=goal.theme==='lamp'&&found?['灯罩','灯杆','灯座'].filter((_,i)=>mask&(1<<i)).join('、'):'';
  const onPick=new Map<number,string>();
  let instruction=found===total?(goal.theme==='nap'?'':copy.done+'，继续清盘'):
    parts?'已找到'+parts+'，继续拆盖牌':copy.instruction;
  if(found<total&&goal.kind!=='reveal'){
    const free=goal.tiles.filter((tile,i)=>!(mask&(1<<i))&&isExposed(board,tile));
    if(free.length){
      const wait='先清几对，给'+copy.marker+'让路';
      const collect=goal.theme==='nap'?'再点同款，叫它起床':'再点同款，收下'+copy.marker;
      let ready=false;
      for(const i of free){
        onPick.set(i,wait);
        board.cells.forEach((cat,j)=>{
          if(cat!==board.cells[i]||!findPath(board,i,j))return;
          ready=true;
          onPick.set(i,collect);
          if(!free.includes(j))onPick.set(j,'这只猫能连到'+copy.marker);
        });
      }
      if(goal.theme==='rescue'&&!state.matchCount)instruction=copy.instruction;
      else if(!ready)instruction=wait;
      else if(goal.kind==='dismantle')instruction=bomb?'给带星的猫配对，也能用炸弹':'先给带星的猫配对';
      else instruction=goal.theme==='rescue'?'连走红结牌就能解开绳子':goal.theme==='nap'?'给月牙猫配一对，叫它起床':'给带茶笺的猫配对';
    }
  }
  return {copy,count:(goal.theme==='nap'?'叫醒':copy.marker)+' '+found+' / '+total,instruction,onPick};
}
export interface Host {
  track?(event:RetentionEvent):void;
  photo?:{label:string;send(image:CanvasImageSource,title:string):void;share?(image:CanvasImageSource,title:string):Promise<void>};
  scenery?:{missing:ReadonlySet<keyof Art>;retry():void};
  music?(tier:number):void;
  haptic?():void;
  rewardedVideo?(placement:Placement,onShown:()=>void,control:VideoControl):Promise<VideoOutcome>;
  art: Art; storage: StoragePort; makeSurface: MakeSurface;
  sound(name: SoundName, combo: number): void; wallTime(): number;
}
export function createProduct(ctx: CanvasRenderingContext2D, host: Host) {
  const {
    levelPaper,portrait,settingsMark,
    glint,teaNote,teaNoteBounds,laterMessage,motion,trellisPose,petPose,petDetail,afterProps,catLines,halo,yarnX,
    makeGameTable, threadColor, trayMargin, lacquer,foil, toolButton,
    bellSeal, tileFocus, goalSeal, paperEdge, revealDuration, sealCorner,
    contact,roomAir,coverCompanion,rushRail,pawStrike,actionCat,sunbeam,sunMeter,
    craftNames,craftHint,craftTip,craftToast,craftMeter,dewDrop,
    craftDuration,craftTrail,craftProp,craftDuet,
    burstRing,confetti,hop,paw,pawLift,revealLift,ribbon,streak,
    paintPrize,paintLevelProp,propRect,
    basketPosition,basketTravelMs,curtainMs,paintWindowCompanion,paintWindowSunlight,plantSniffPose,sniffMs,windChimeMs,windChimePose,
    flowerpotBounds,paintRoomDecor,paintSleepBasketBack,paintSleepBasketFront,paintWindChime,paintWindowCurtain,paintWindowFlowerpot,sleepBasketBounds,windowLayout,
    paintDeskCompanion,paintDeskLight,pencilContactMs,pencilTapMs,pencilTapPose,
    deskLampBounds,pencilPotBounds,
    charm,festival,postcard,roofStep,
    alternateLight,atmosphere,cushion,memoryPrint,
  }=scenes;
  let progress: Progress, load = loadProgress(host.storage);
  let updatedElsewhere=false;
  let screen: Screen = load.ok ? 'home' : 'read-error';
  if(load.ok) progress=load.progress;
  else progress=undefined as unknown as Progress;
  const cast:Cast=Object.create(host.art??null);
  let studioReturn:'room'|'recruit'='room',model:CatId=0,look=0,place=0,poseAt=0;
  let latestPin:number|undefined,printError=false;
  let partners:Partner[]=[],stats:ReturnType<typeof history>;
  let orange=profile({records:{}},0);
  let folio:Folio={kind:0,index:0},folioBack:Screen='journal',leafAt=0;
  function openPage(kind:number){
    folio={kind,index:lastLeaf(kind,partners[bookCat],reached(progress.growth),progress.sky)};
    leafAt=clock;screen='folio';
  }
  let bookReturn:Screen='home',bookTab=0,bookRoom=0,bookCat:CatId=0,tripPage=0,bookAt=0;
  let letters:number[]=[],mailIndex=0,mailReturn:'trip'|'result'='trip',postAt=-Infinity;
  let tripPin=false;
  let souvenirCat:CatId|undefined,graduation=false,firstWin=false,comboRecord=false;
  let friendReturn:'home'|'journal'|'result'='home',play:Play|undefined;
  let greeted:CatId|undefined;
  let reunion:{cat:CatId;day:string;at:number;followed:boolean}|undefined;
  let followedAt=-Infinity;
  function gardenMessage(){
    if(clock-followedAt<2700&&reunion)return catNames[reunion.cat]+(yardCat!==undefined?waking:following)[reunion.cat];
    return clock-yardTouch<2500?yardNotice:'';
  }
  function returnTouch(cat:CatId,where:'home'|'garden',done:()=>void){
    const day=localDay(host.wallTime()),wake=missesYou(progress,day);
    if(!wake&&where==='garden'){done();return;}
    const yard=rememberTouch(progress.yard??{},cat,6,day);
    if(yard===progress.yard){done();return;}
    commit({...progress,yard},where,()=>{
      if(wake){
        reunion={cat,day,at:clock,followed:where==='garden'};
        if(where==='garden')followedAt=clock;
      }
      done();
    });
  }
  function changeFriend(note:Traits,done:()=>void){
    const cat=screen==='room'?roomCat:bookCat;
    const friends={...progress.friends,[cat]:{...progress.friends?.[cat],...note}};
    commit({...progress,friends},screen,done);
  }
  function preference(id:CatId){
    return partners[id].tier>=4?progress.friends?.[id]?.way:undefined;
  }
  let memoryReturn:'journal'|'cats'='cats';
  cast.master=id=>partners[id]?.tier>=5;
  cast.pin=(c,id,x,y,r)=>{
    if(id&&partners[id]?.tier>=3&&!progress.friends?.[id]?.pinOff)emblem(c,id,x,y,r);
  };
  cast.graduate=id=>partners[id]?.tier===10;
  const drawPendant=(c:CanvasRenderingContext2D,id:CatId,x:number,y:number,r:number,item=dressed(progress.wardrobe,id))=>{
    if(item){brooch(c,item,x,y,r*1.24);return;}
    if(partners[id]?.tier>=6&&!((progress.hiddenCharms??0)&1<<id))pendant(c,id,x,y,r,partners[id].tier===10);
  };
  cast.charm=drawPendant;
  let orangeReturn:'cats'|'home'|'result'|'journal'='home',pawAt=-Infinity,helloAt=-Infinity;
  let wishReturn:'home'|'room'|'result'='home',wishAt=-Infinity,wishAction=-1,older=0,wishGain:number|undefined,wishPage=0;
  let lineFX:{at:number;result:ActionResult}|undefined;
  function refreshBond(){
    latestPin=latestKeepsake(progress.records);
    const records=Object.values(progress.records);
    partners=catNames.map((_,i)=>profile(progress,i as CatId,records));
    stats=history(progress,records);
    orange=partners[0];
    cast.tier=orange.tier;
    cast.scarf=progress.wishes?.worn?scenes.scarf:undefined;
    cast.collar=orange.tier>=3&&!progress.hideBell?scenes.collar:undefined;
  }
  if(load.ok)refreshBond();
  let earned=orange,prior=orange;
  function albumSkill(id:CatId){
    return partners[id].tier>=5?finisherName(partners[id]):skills[id];
  }
  let retryLayers=false;
  let chapter=0, roomChapter=0, notice='', rewardText='',failedAdRun='',paperGift=false;
  let busy:VideoControl|undefined,offer:Placement|undefined;
  // 本次运行的汇总，用于本地核对展示、完播与实际到账，不进存档。
  const counts=()=>({offered:0,requested:0,shown:0,aborted:0,cancelled:0,completed:0,unavailable:0,granted:0});
  const videos={continue:counts(),recruit:counts()};
  let journeyPage=false;
  let roomReturn:'friend'|'home'|'result'|'memories'|'recruit'|'orange'|'journal'='home';
  let memoryCat:CatId=0,roomCat:CatId=0;
  let albumReturn:'cats'|'result'|'recruit'='cats',page=0,albumGoal:LevelDefinition|undefined;
  let finaleAt=-Infinity,skyTap:{x:number;y:number;at:number}|undefined,skinReward='';
  let memoryMessage='',memoryMessageUntil=0;
  let recruitReturn:'cats'|'result'='cats';
  let arrival:CatId|undefined,portraitCat:CatId=0;
  let flowerAt=-Infinity,arrivalAt=-Infinity,encoreAt=-Infinity,ticketReadyAt=0;
  let petAt=-Infinity,lights=false;
  let basketAt:number|undefined;
  let curtain:{from:number;to:0|1;at:number}|undefined;
  let sniffAt:number|undefined;
  let pencilAt:number|undefined;
  let chimeAt:number|undefined;
  let lamp:{from:number;to:0|1;at:number}|undefined;
  let rewardRoomVisited=false;
  let bestMessage='';
  let roomCue:{id:MemoryAction|'room-note';at:number}|undefined;
  const life=createRoomLife();
  const yard=createGardenLife();
  let yardAt=0,yardNight=false,group=false,yardCat:CatId|undefined,yardTouch=-Infinity,yardNotice='';
  let roomEnteredAt=0,treasureAt=-Infinity;
  let game: LinkGame | undefined;
  if(load.ok && progress.active) { game=createGame(levelForRun(progress.active)!,progress.active.runId,progress.active); game.pause(); }
  let lessonSeen=(game?.state.matchCount??0)>0;
  let width=390,height=844,top=12,bottom=12;
  let controls:Control[]=[],focused='',clock=0,lastFrame:number|undefined,lastSave=0;
  let queuedReview=false,queuedCat:CatId=0;
  let confirmOrigin:Screen='home',returnScreen:Screen='home',queuedLevel='',gift=false,guideSuppressed=false;
  let effect:{result:ActionResult;until:number;tool?:ToolKind;redirected?:boolean}|undefined;
  let toolAim:{kind:ToolKind;pivot?:number;tiles:number[];reveals?:number;shuffles?:boolean}|undefined;
  const matchThreads:{result:ActionResult;until:number;combo:number}[]=[];
  type Catch=NonNullable<ActionResult['assist']>;
  let strike:{at:number;pair:Catch;next:Catch[]}|undefined;
  function strikePair(pair:Catch){
    if(strike&&clock-strike.at<returnAt&&!progress.reducedMotion)strike.next.push(pair);
    else strike={at:clock,pair,next:[]};
  }
  let pressedAt=-Infinity;
  let celebration:{at:number;index:number;stamp:boolean;blast?:'late'|'small'|'full';batch?:Catch[]}|undefined;
  const cues=companionCues();
  let finishAt=-Infinity,finalCat:CatId|undefined;
  let finalPair:number[]|undefined,resultStars=0;
  const goalHoldMs=1050;
  let goalUntil=0,paintUntil=0;
  let sunAt=-Infinity;
  let craftAt=-Infinity,guardAt=-Infinity;
  let relayHit=0,bloomAt=-Infinity,lastPulse=-Infinity;
  let skillSource='',newHalf=false;
  let relayExpiredAt=-Infinity;
  // Keep the result legible without prolonging the 600 ms strike.
  let strikeCaption:{text:string;until:number}|undefined;
  let talentAt=-Infinity,sceneStepAt=-Infinity;
  let habitCaption='',habitUntil=0;
  let craftPair:[number,number]|undefined;
  const revealedAt=new Map<number,{at:number;count:number;release?:boolean}>();
  let reveal:{count:number;at:number}|undefined;
  let coverNoticeUntil=0,lockedSlot=-1;
  let blockers:ReadonlySet<number>|undefined;
  // 画面、读屏和暂停图鉴共用本盘的静态结果。换盘或消牌时一起失效。
  // 时间、选中状态和动画仍在每帧读取。
  type BoardView={
    board:Board;matches:number;coveredCount:number;
    faces?:{id:string;label:string;exposed:boolean;corner?:{x:number;y:number};coversGoal:boolean;mark?:Badge}[];
    pairs?:LegalPair[];reveals?:Map<LegalPair,number>;
    goal?:ReturnType<typeof goalStatus>;puzzle?:ReturnType<typeof describePuzzle>;
    bell?:string;craft?:string;outingStep?:number;
    opening?:{owners:CatId[];badges:ReturnType<typeof openingBadges>};
  };
  let boardView:BoardView|undefined;
  function viewFor({board,matchCount}:RunState){
    if(boardView?.board!==board||boardView.matches!==matchCount)
      boardView={board,matches:matchCount,coveredCount:0};
    return boardView;
  }
  function currentPairs(s:RunState){
    return viewFor(s).pairs??=legalPairs(s.board);
  }
  function puzzleInfo(){
    const s=game?.state;
    if(s?.board.puzzle)return viewFor(s).puzzle??=describePuzzle(s.board,s.board.puzzle);
  }
  function objectiveFor(goal:StageGoal,level:LevelDefinition,s:RunState){
    return viewFor(s).goal??=goalStatus(goal,s,toolsInRun(level,s)&&!s.toolUsed);
  }
  function chapterCue(kind:number,s:RunState){
    return kind?(viewFor(s).craft??=craftHint(kind,s,catNames)):'';
  }
  function bellFeedback(cat:CatId,board:Board){
    const a=board.cells.indexOf(cat),b=board.cells.lastIndexOf(cat);
    if(a<0)return '风铃找回来了，收好剩余猫片';
    const exposed=Number(isExposed(board,a))+Number(isExposed(board,b));
    return !exposed?'先拆金边牌，找两张铃印猫片':
      exposed===1?'再揭开另一张铃印猫片':
      findPath(board,a,b)?'连起两张铃印猫片':'先清几对，给铃印猫让路';
  }
  let faceSize=0, drawFace:ReturnType<typeof createLayerFaces>|undefined;
  let table:Surface|undefined,tableKey='';
  let pending:{value:Progress;after:Screen;done?:()=>void}|undefined;
  const pointers=new Map<number,{x:number;y:number;distance:number;id:string;context:string}>();
  let awaitingDraw=false;
  const clone = <T>(value:T):T => JSON.parse(JSON.stringify(value)) as T;
  const playSound=(name:SoundName,combo=1)=>{if(progress?.sound)host.sound(name,combo);};
  function context(){
    const offer=game?.state.phase==='timeout'?controls.find(c=>c.id==='continue')?.label:undefined;
    return [screen,game?.state.runId,game?.state.stageIndex,game?.state.phase,toolAim?.kind,toolAim?.pivot,offer].join(':');
  }
  function clearBoardFeedback(){
    finalPair=undefined;resultStars=0;postAt=-Infinity;
    talentAt=sceneStepAt=-Infinity;lineFX=undefined;strikeCaption=undefined;strike=undefined;habitUntil=0;effect=undefined;toolAim=undefined;
    reveal=undefined;celebration=undefined;craftPair=undefined;
    relayExpiredAt=pressedAt=finishAt=craftAt=guardAt=sunAt=bloomAt=-Infinity;
    coverNoticeUntil=goalUntil=paintUntil=relayHit=0;
    skillSource='';newHalf=false;
    cues.reset();matchThreads.length=0;revealedAt.clear();
  }
  function pulse(){
    if(progress.reducedMotion||clock-lastPulse<350)return;
    lastPulse=clock;
    try{host.haptic?.()}catch{/* Some webviews disable haptic feedback. */}
  }
  function showRevealed(tiles?:number[]){
    if(!tiles?.length)return;
    if(tiles.length>=4&&sunnyWindow(game!.state))sunAt=clock;
    reveal={count:tiles.length,at:clock};
    const count=tiles.length;
    if(count>=5)pulse();
    const puzzle=game!.state.board.puzzle;
    const layout=game!.state.board.layout;
    const wave=layout&&count>=3?tiles.slice().sort((a,b)=>layout[a].x+layout[a].y-layout[b].x-layout[b].y):tiles;
    wave.forEach((tile,order)=>revealedAt.set(tile,{count,release:puzzle&&puzzle.kind!=='bag'&&puzzle.groups.some(([id])=>id===tile),at:clock+(progress.reducedMotion?0:Math.min(210,order*34))}));
  }
  function commit(value:Progress,after:Screen,done?:()=>void):boolean {
    if(screen==='read-error')return false;
    // A timed-out day still counts as a visit. Use the existing board write.
    if(after==='game'&&value.active){
      const day=localDay(host.wallTime());
      if(!value.lastBoardDay||day>value.lastBoardDay)value.lastBoardDay=day;
    }
    if(!saveProgress(host.storage,value)){pending={value,after,done};game?.pause();screen='save-error';toolAim=undefined;pointers.clear();return false;}
    const changed=value.wishes?.worn!==progress.wishes?.worn||value.records!==progress.records||value.memories!==progress.memories||value.hideBell!==progress.hideBell;
    progress=value;if(changed)refreshBond();pending=undefined;done?.();
    screen=after==='game'&&game?.state.phase==='paused'?'pause':after;
    lastSave=clock;return true;
  }
  function persist(after:Screen=screen){return commit({...progress,active:game?.snapshot()},after);}
  function begin(id:string,confirmed=false,dailyReview=false,cat=progress.companion) {
    const level=getLevel(id);if(!level || level.stages[0].goal?.theme==='rescue'&&progress.growth.cleared<level.number || (level.number>72?
      progress.growth.cleared<72||level.number>reached(progress.growth)+1:
      level.number>progress.growth.cleared+1))return;
    if(!confirmed&&game&&game.state.phase!=='won'){
      if(id===game.state.levelId&&(screen!=='journal'||game.state.companionAtStart===cat)){resume(cat);return;}
      const run=game.state;
      if(run.matchCount>0 || run.hintsUsed.some(Boolean) || run.continued || run.phase==='timeout'){
        queuedLevel=id;queuedReview=dailyReview;queuedCat=cat;game.pause();confirmOrigin=screen;screen='confirm';return;
      }
    }
    const sequence=progress.sequence+1,newGame=createGame(level,'ltc-'+sequence);
    newGame.state.companionAtStart=cat;
    if(dailyReview){
      newGame.state.dailyReview=true;
      if(reached(progress.growth)===lastStop)beginSky(newGame.state,level.number,progress.sky);
    }
    // Only giving up a timed-out frontier board ends a streak. Returning
    // home, reloading, watching a video and practicing older levels are safe.
    const g=progress.growth;
    const abandoned=g.streak?.current&&game?.state.phase==='timeout'&&
      levelForRun(game.state)!.number===reached(g)+1;
    const growth=abandoned?{...g,streak:{current:0,best:g.streak!.best}}:g;
    // Fold in an abandoned board or the last board retained by an older save.
    // While playing, the active snapshot already stores the live peak.
    const comboBest=Math.max(progress.comboBest??0,progress.active?.peakCombo??0)||undefined;
    commit({...progress,growth,comboBest,companion:cat,sequence,lastSampleId:id.startsWith('rescue-')?progress.lastSampleId:id,active:newGame.snapshot()},'game',()=>{
      host.track?.({type:'start',level:id.startsWith('rescue-')?0:level.number});
      comboRecord=false;
      retryLayers=game?.state.phase==='timeout'&&game.state.levelId===id&&newGame.state.cuts!==undefined;
      game=newGame;gift=false;firstWin=graduation=false;rewardText='';bestMessage='';notice='';failedAdRun='';rewardRoomVisited=false;clearBoardFeedback();guideSuppressed=false;lessonSeen=false;pointers.clear();
    });
  }
  function resume(companion=progress.companion){
    if(!game)return;
    game.resume();screen='game';clearBoardFeedback();pointers.clear();
    commit({...progress,companion,active:game.snapshot()},'game');
  }
  function isFestival(state:RunState,n=levelForRun(state)!.number){
    return graduation||n===140&&!state.dailyReview||n>140&&n%20===0;
  }
  function finish(last?:ActionResult){
    if(!game||game.state.phase!=='won')return;
    const state=game.state,level=levelForRun(state)!;
    const best=progress.comboBest??0,peak=state.peakCombo??0;
    const comboBest=Math.max(best,peak)||undefined;
    if(level.stages[0].goal?.theme==='rescue'){
      const w=progress.wishes??newWishes();
      commit({...progress,comboBest,active:game.snapshot(),wishes:{...w,rescued:(w.rescued??0)|(1<<(level.chapter-1))}},'result',()=>{
        host.track?.('win');
        comboRecord=best>0&&peak>best;
        finishAt=clock;playSound('win');pulse();
      });
      return;
    }
    const next=clone(progress),old=next.records[level.id],rating=stars(level,state),player=state.companionAtStart,before=partners[player??0];
    const fresh=level.number===reached(next.growth)+1;
    wishGain=undefined;
    let daily:ReturnType<typeof bringHome>|undefined;
    if(old?.lastRunId!==state.runId){
      bestMessage=personalBest(level,state,old).message;
      skinReward='';
      next.records[level.id]={...old,...(state.paw||old?.paw?{paw:true as const}:{}),score:state.continued?(old?.score??0):Math.max(old?.score??0,state.score),stars:Math.max(old?.stars??0,rating),clears:(old?.clears??0)+1,lastRunId:state.runId};
      const crafted=completed(craftFor(level,state),state.craft?.marks??0);
      if(level.number>140&&crafted)next.records[level.id].stamp=true;
      if(level.number>140&&level.number%stationSize===0&&state.landmark===4)next.records[level.id].keepsake=true;
      if(state.post&&state.post===postalRoute(level.number)?.steps)
        next.records[level.id].letter??=player??progress.companion;
      const points=bestBond(old?.orange,state,crafted);
      if(points)next.records[level.id].orange=points;
      if(state.paw&&!old?.paw)skinReward=frames[frameGoals.indexOf(goldCount(next.records))]??'';
      if(player!==undefined){
        markPartner(next.records[level.id],state,before);
        if(level.number<=140)next.memories=earnMemory(next.memories,player,level.id);
      }
      const day=localDay(host.wallTime());
      next.suggestions=recordPlay(next.suggestions,level.number,state,day);
      const completion=level.number>140?completeTrip(next.growth,level.number,day):
        level.number>72?completeJourney(next.growth,level.number-72,day):completeLevel(next.growth,level.number,day);
      if(fresh)winStreak(completion.growth);
      // Daily and chapter tickets can arrive on the same clear. Show the actual grant once.
      const tickets=completion.growth.tickets-next.growth.tickets;
      next.growth=completion.growth;
      if(tickets){
        const chapter=completion.rewards.includes('章券 ×1');
        completion.rewards=completion.rewards.filter(item=>!item.includes('券'));
        const locked=next.growth.cleared<recruitMilestones[0]&&(chapter||!completion.rewards.length);
        completion.rewards.push('招募券 +'+tickets+(next.owned.length===8?' · 猫屋换胸针':locked?'，过第 '+recruitMilestones[0]+' 关可用':''));
      }
      if(fresh&&level.number===9&&!next.owned.includes(1)){
        completion.rewards.push('第 '+flowerGiftLevel+' 关花花来作伴');
      }
      if(fresh&&level.number===lanternLevel&&next.lantern===undefined)completion.rewards.push('花灯相纸');
      const light=lightingAt(level.number);
      if(fresh&&light>=0)completion.rewards.unshift(sceneNames[light]+' · '+alternateLight[light]);
      const recruitIndex=recruitMilestones.indexOf(level.number);
      if(fresh&&recruitIndex>=0&&!next.owned.includes((recruitIndex+2) as CatId)){
        completion.rewards.unshift(catNames[recruitIndex+2]+'可以寻访了');
      }
      rewardText=completion.rewards.join(' · ');
      gift=level.number===flowerGiftLevel&&next.growth.cleared>=flowerGiftLevel&&!next.owned.includes(1);
      if(gift)next.owned.push(1);
      daily=bringHome(next,level.number,player??progress.companion);
      wishGain=daily.gain;
      if(sealed(state,level.number,rating))next.records[level.id].flawless=true;
      if(woven(state)&&level.number%100===0)next.records[level.id].bloom=true;
      if(reached(progress.growth)===lastStop&&state.dailyReview)
        next.sky=nextSky(progress.sky,level.number,state);
      if(waypointAt(level.number)<4&&waypointDone(level.number,state))next.records[level.id].waypoint=true;
    }
    next.comboBest=comboBest;
    next.active=game.snapshot();
    next.lastSampleId=travelId(Math.min(lastStop,reached(next.growth)+1));
    commit(next,'result',()=>{
      if(old?.lastRunId!==state.runId){
        host.track?.('win');
        if(fresh&&level.number===1)host.track?.('firstWin');
        if(gift)host.track?.('flower');
        if(daily?.returned)host.track?.('giftReturn');
        if(daily?.story)host.track?.('giftStory');
        if(daily?.planted)host.track?.('giftLeave');
        if(wishGain!==undefined&&next.wishes&&fulfilled(next.wishes,wishGain))host.track?.(daily?.automatic?'giftWish':'wish');
      }
      comboRecord=best>0&&peak>best;
      prior=before;earned=partners[player??0];
      firstWin=fresh;graduation=prior.tier<10&&earned.tier===10;
      finishAt=clock;flowerAt=encoreAt=-Infinity;finalCat=last?.cat;
      finalPair=last?.a!==undefined&&last.b!==undefined?[last.a,last.b]:undefined;
      resultStars=isFestival(state,level.number)||progress.reducedMotion?0:rating;
      playSound('win',resultStars?0:1);
      if(level.number===140&&!state.dailyReview){finaleAt=clock;skyTap=undefined;}
    });
  }
  let cachedFor:Progress|undefined,cacheDate='';
  const recommendations=new Map<string,ReturnType<typeof suggest>>();
  function pick(mode:NonNullable<Parameters<typeof suggest>[2]>,cat=progress.companion){
    const day=localDay(host.wallTime());
    if(progress!==cachedFor||day!==cacheDate){cachedFor=progress;cacheDate=day;recommendations.clear();}
    if((mode==='main'||mode==='review')&&reached(progress.growth)===lastStop)mode='sky';
    const key=mode+cat;
    if(!recommendations.has(key))recommendations.set(key,suggest(progress,day,mode,cat));
    return recommendations.get(key)!;
  }
  function alternateReview(){
    if(!game?.state.dailyReview||game.state.phase!=='timeout'||reached(progress.growth)<3)return;
    const n=levelForRun(game.state)!.number;
    if(n>reached(progress.growth))return;
    const pass=pick('review');
    if(pass.n!==n&&!growthToday().dailyLevels.includes(pass.n))return pass.id;
    const recent=new Set(progress.suggestions?.recent);
    for(const skipRecent of [true,false]){
      for(let step=1;step<=reached(progress.growth);step++){
        const next=1+(n+step+16)%reached(progress.growth);
        if(reached(progress.growth)===lastStop&&!skyStop(next,progress.sky))continue;
        if(n!==next&&(!skipRecent||!recent.has(next))&&!growthToday().dailyLevels.includes(next))return travelId(next);
      }
    }
  }
  function suggestedLevel(review=false,cat=progress.companion){return pick(review?'review':'main',cat).id;}
  function growthToday(){return todayGrowth(progress.growth,localDay(host.wallTime()));}
  function adReady(placement: Placement) {
    return !!host.rewardedVideo && canShow(growthToday(),placement,host.wallTime());
  }
  function continueMode() {
    if(!game || game.state.phase!=='timeout' || game.state.continued) return 'none';
    if(!progress.firstContinueUsed) return 'first';
    if(failedAdRun!==game.state.runId && adReady('continue')) return 'video';
    if(progress.growth.cancelledRun!==game.state.runId && progress.emergencyDay!==localDay(host.wallTime())) return 'emergency';
    return 'none';
  }
  function grantContinue(mode:'first'|'emergency'|'video') {
    if(!game || game.state.phase!=='timeout')return;
    const candidate=createGame(levelForRun(game.state)!,game.state.runId,game.snapshot());
    if(!candidate.continueOnce())return;
    commit({...progress,firstContinueUsed:true,emergencyDay:mode==='emergency'?localDay(host.wallTime()):progress.emergencyDay,
      active:candidate.snapshot()},'game',()=>{
        host.track?.(mode==='video'?'videoContinue':'giftContinue');
        if(mode==='video')videos.continue.granted++;
        game=candidate;clearBoardFeedback();notice='';
      });
  }
  function newFamily(owned:CatId[]){
    return owned.length===8?{yard:groupPrint(progress.yard??{},growthToday().day,progress.companion)}:{};
  }
  function drawRecruit(source:'ticket'|'video'){
    const draw=recruit(growthToday(),progress.owned,source);
    if(!draw)return;
    const gift=source==='video'&&progress.lantern===undefined&&totalCleared(draw.growth)<lanternLevel;
    commit({...progress,growth:draw.growth,owned:draw.owned,...newFamily(draw.owned),...(gift?{lantern:true}:{})},'recruit',()=>{
      if(draw.owned.length===8)host.track?.('allCats');
      if(source==='video')videos.recruit.granted++;
      // 抽到老朋友时按钮留在原地，短屏上新猫的进屋按钮也可能落在同一处。
      ticketReadyAt=source==='ticket'?clock+360:0;
      paperGift=gift;
      arrival=draw.duplicate?undefined:draw.cat;
      arrivalAt=clock;
      notice=draw.duplicate?catNames[draw.cat]+(draw.growth.repeats===2?' 送来爪印，下次一定遇到新猫':' 留下了一枚爪印'):catNames[draw.cat]+' 来啦';
    });
  }
  async function watch(placement:Placement){
    if(busy || !host.rewardedVideo || !adReady(placement))return;
    host.track?.('ad');
    const stats=videos[placement];stats.requested++;
    busy={};offer=undefined;pointers.clear();host.music?.(-1);
    const target=placement==='continue'?'game':'recruit';
    let shown=false;
    const onShown=()=>{
      if(shown)return;
      shown=true;stats.shown++;host.track?.('shown');
      // Record the impression even if the player closes the video early.
      progress={...progress,growth:markShown(growthToday(),placement,host.wallTime())};
      saveProgress(host.storage,progress);
    };
    let outcome:VideoOutcome;
    try { outcome=await host.rewardedVideo(placement,onShown,busy); }
    catch { outcome='unavailable'; }
    busy=undefined;stats[outcome]++;
    if(outcome==='aborted')return;
    if(outcome==='completed'){
      host.track?.('reward');onShown();
      if(placement==='continue')grantContinue('video');else drawRecruit('video');
      return;
    }
    if(outcome==='cancelled'){
      notice=placement==='continue'?'已关闭视频，本次没有加时':'已关闭视频，未使用招募券';
      if(placement==='continue' && game)progress={...progress,growth:{...progress.growth,cancelledRun:game.state.runId}};
    }else{
      notice='视频暂时不可用';
      if(placement==='continue')failedAdRun=game?.state.runId??'';
    }
    commit(progress,target);
  }
  let sharing=false,shareAt=-Infinity,shareErrorUntil=0;
  function photoCanvas(){
    const out=host.makeSurface(1000,800);
    out.ctx.scale(2.5,2.5);
    return out;
  }
  async function shareMoment(){
    const photo=host.photo;
    if(!photo||sharing||clock-shareAt<650)return;
    const m=screen==='recruit'?welcomeMoment(arrival,progress.owned.length):
      screen==='result'&&game?.state.phase==='won'?winMoment(game.state,levelForRun(game.state)!,progress.companion,
        {gift,graduation,comboRecord,owned:progress.owned}):undefined;
    if(!m)return;
    sharing=true;shareAt=clock;shareErrorUntil=0;
    try{
      const out=photoCanvas();
      paintMoment(out.ctx,cast,m,new Date(host.wallTime()).getHours());
      if(photo.share)await photo.share(out.image,m.title);
      else photo.send(out.image,m.title);
    }catch{shareErrorUntil=clock+2000;shareAt=-Infinity;}
    finally{sharing=false;}
  }
  let patio:Patio,patioBack:Screen='garden',patioLabel='';
  const hour=()=>new Date(host.wallTime()+28800000).getUTCHours();
  function welcome(lead:CatId,other:CatId|undefined,slot:number){
    const task=progress.yard?.task;
    const style=task?.slot===slot&&task.style!==undefined?task.style:Math.max(0,cloth(progress.yard,slot));
    patio={slot,mode:0,style,lead,other,at:clock,line:'',confirm:false,found:false};
  }
  function seeResult(){
    const day=growthToday().day,auto=!progress.yard?.task,next=progress.yard&&revealVisit(progress.yard,day);
    if(!next)return;
    commit({...progress,yard:next},'patio',()=>{
      const {cat,mate,slot}=next.last!;
      welcome(cat,mate??progress.owned.find(i=>i!==cat),slot);patio.found=true;patio.style=next.last!.style??patio.style;
      host.track?.(auto?'giftReturn':'return');playSound(slot===2?'bell':'reveal');pulse();
    });
  }
  function openPatio(spot?:number){
    patioBack=screen;
    const {task,pair,last}=progress.yard??{},lead=pair?.[0]??(screen==='garden'?roomCat:progress.companion);
    const i=thresholds.findIndex(n=>n>reached(progress.growth));
    const goal=Math.max(0,(i===-1?6:i)-1),reward=screen==='result';
    welcome(lead,pair?.[1]??progress.owned.find(c=>c!==lead),spot??(reward?goal:task?.slot??last?.slot??goal));
    if(spot===undefined&&!task&&(reward||!last)&&i!==0&&cloth(progress.yard,goal)<0)patio.style=1;
    if(screen!=='garden')host.track?.('garden');
    screen='patio';
    if(spot===undefined||(task??progress.yard?.seed)?.slot===spot)seeResult();
  }
  function patioAction(id:string){
    const y=progress.yard??{},day=growthToday().day,all=progress.owned;
    const v=patio,{slot,style,lead,other}=v;
    const select=(i:number)=>welcome(lead,other,i);
    const react=(line='',bell=false)=>{v.at=clock;v.line=line;v.confirm=false;playSound(bell?'bell':'reveal');};
    const pairUp=()=>{
      v.mode=1;v.found=false;
      v.other??=all.find(c=>c!==lead);
      v.pair=v.other===undefined?undefined:bond(v.lead,v.other,progress);
      react();
    };
    if(id==='patio-back'){screen=patioBack;return;}
    if(id==='patio-link'){
      if(v.mode===3&&all.length===8){v.mode=4;v.index=y.theme??0;react();}
      else if(v.mode===4||v.mode===3){select(slot);}
      else if(v.mode===2&&all.length===8){v.mode=4;v.index=y.theme??0;react();}
      else if(!v.mode&&ready(y,day))seeResult();
      else select(v.mode===1?3:v.mode===2?slot:y.task&&y.task.slot!==slot?y.task.slot:(slot+1)%6);
    }else if(/^patio-page:[0-3]$/.test(id)){
      v.mode=Number(id.slice(-1));v.confirm=false;
      if(v.mode===3)v.index=Math.max(0,(y.prints?.length??0)-1);
      if(v.mode===1)pairUp();else react();
    }else if(v.mode===3||v.mode===4){
      const idx=v.index??0,photo=v.mode===3,limit=photo?y.prints?.length??0:collections.length;
      if(id==='patio-prev'||id==='patio-next'){
        if(limit){v.index=(idx+(id==='patio-prev'?limit-1:1))%limit;react();}
      }else if(id==='print-life'&&photo&&host.photo&&y.prints?.[idx]&&cast.garden){
        const entry=y.prints[idx];
        try{
          const out=photoCanvas();
          paintPrint(out.ctx,cast,entry,all,y);
          host.photo.send(out.image,titles[entry.kind]+' · 连个喵喵');
        }catch{react('没能导出照片，再试一次吧');}
      }else if(id==='patio-fit'&&!photo){
        const t=fitting(y,idx,progress.growth.tickets,all);
        if(!t?.canBuy)return;
        if(t.cost&&!v.confirm){react('再点一次确认，永久保留');v.confirm=true;return;}
        commit({...progress,yard:t.next,growth:{...progress.growth,tickets:t.tickets}},'patio',
          ()=>react(t.equipped?'收回了，随时可以换回来':collections[idx]+'已布置好'));
      }
    }else if(v.mode===0){
      if(id==='patio-next'||id==='patio-prev')select((slot+(id==='patio-next'?1:5))%6);
      else if(/^patio-style:[0-2]$/.test(id)){
        v.style=Number(id.slice(-1));v.found=false;react();
      }else if(id==='patio-place'){
        const s=cloth(y,slot)===style?-1:style,t=arrange(progress.growth,all,y,slot,s);
        if(t.blocked)return;
        if(t.cost&&!v.confirm){react('用 4 张招募券精制，确认后扣除');v.confirm=true;return;}
        const planted=slot===0&&s>=0&&!y.task&&(!y.seed||y.seed.when===day)&&(!y.last||y.last.when<day);
        const updated=t.next;
        if(planted)updated.seed=seed(updated,day,slot,lead,undefined,s);
        else if(s>=0&&y.task?.when===day&&y.task.slot===slot)updated.task={...y.task,style:s};
        else if(s>=0&&y.seed?.when===day&&y.seed.slot===slot)updated.seed={...y.seed,style:s};
        commit({...progress,yard:updated,growth:t.growth},'patio',()=>{
          v.found=false;
          if(planted&&!y.seed)host.track?.('giftLeave');
          react(s<0?'收好了，随时能放回来':planted?'花种埋好了，明天来看看':corners[slot][0]+'布置好了');
        });
      }else if(id==='patio-task'){
        if(ready(y,day)||surprise(y,day)){seeResult();return;}
        if(y.task){select(y.task.slot);return;}
        const next=leave(y,day,slot,lead,other);
        if(!next)return;
        const chosen=cloth(y,slot)>=0?cloth(y,slot):style===1&&reached(progress.growth)>=thresholds[slot]?1:0;
        next.task!.style=chosen;
        commit({...progress,yard:rememberTouch(next,lead,slot,day)},'patio',()=>{
          host.track?.('leave');v.found=false;v.style=chosen;react(corners[slot][2]+'，明天再来看看',slot===2);pulse();
        });
      }else if(id==='patio-pet'){
        const cat=y.task?.slot===slot?y.task.cat:lead;
        const next=rememberTouch(y,cat,slot,day);
        const play=()=>react(touchLine(next,cat,slot)||catNames[cat]+temper[cat],slot===2);
        if(next===y)play();else commit({...progress,yard:next},'patio',play);
      }
    }else if(v.mode===1&&other!==undefined){
      const next=(a:CatId,b:CatId)=>{
        const list=all.filter(c=>c!==b);
        return list[(list.indexOf(a)+1)%list.length];
      };
      if(id==='patio-left'||id==='patio-right'){
        if(all.length===2){v.lead=other;v.other=lead;}
        else if(id==='patio-left')v.lead=next(lead,other);else v.other=next(other,lead);
        pairUp();
      }else if(id==='patio-play'||id==='patio-pet'){
        const visits=playTogether(y,day,lead,other,v.pair!.tier),pair:[CatId,CatId]=[lead,other];
        const old=v.pair!.tier;
        const play=()=>{
          pairUp();
          react(v.pair!.tier>old?'它们成了'+relationNames[v.pair!.tier]:(old===1||old===2?duet(lead,other):undefined)??(visits===y?'今天一起玩过啦，明天再记一天':'它们在一起又多了一天'));
        };
        if(visits===y&&y.pair?.[0]===lead&&y.pair?.[1]===other)play();
        else commit({...progress,yard:rememberTouch(rememberTouch({...visits,pair},lead,1,day),other,1,day)},'patio',play);
      }else if(id==='patio-photo'&&v.pair!.tier>=2&&host.photo&&cast.garden){
        try{
          const out=photoCanvas(),name=catNames[lead]+'和'+catNames[other];
          gardenPhoto(out.ctx,cast,reached(progress.growth),[lead,other],hour()>=18||hour()<6,name,relationNames[v.pair!.tier]);
          host.photo.send(out.image,name+'在庭院里合影啦');
        }catch{react('没能导出照片，再试一次吧');}
      }
    }else if(v.mode===2&&/^season:[0-4]$/.test(id)){
      const season=Number(id.slice(-1))-1;
      if(season>=0&&reached(progress.growth)<seasonsAt[season])return;
      commit({...progress,yard:{...y,season:season<0?undefined:season}},'patio',()=>react(season<0?'跟着时节换景':'庭院也换上了新景色'));
    }else if(v.mode===2&&(id==='patio-review'||id==='patio-season')){
      const choice=pick(id==='patio-review'?'review':'season');
      begin(choice.id,false,reached(progress.growth)>1);
    }
  }
  function activate(id:string,point?:{x:number;y:number}) {
    if(!id.startsWith('tile-') && id!=='board-blank')pointers.clear();
    if(busy){if(id==='video-cancel')busy.cancel?.();return;}
    if(id==='share'){void shareMoment();return;}
    shareErrorUntil=0;
    coverNoticeUntil=0;
    if(screen==='room'){
      if(id==='room-guest'){if(life.greet(clock))playSound('reveal');return;}
      life.interrupt();
    }
    if(screen==='folio'){
      if(id==='folio-back'){screen=folioBack;return;}
      if(/^folio-tab-[012]$/.test(id)){
        const kind=Number(id.slice(-1));
        if(kind!==2||reached(progress.growth)===lastStop)openPage(kind);
      }else if(id==='folio-prev'||id==='folio-next'){
        const index=folio.index+(id==='folio-prev'?-1:1);
        if(index>=0&&index<=lastLeaf(folio.kind,partners[bookCat],reached(progress.growth),progress.sky)){
          folio.index=index;leafAt=clock;playSound('reveal');
        }
      }
      return;
    }
    if((screen==='journal'||screen==='result')&&(id==='book-story'||id==='book-scroll'||id==='book-sky')){
      folioBack=screen;
      if(screen==='result')bookCat=game?.state.companionAtStart??progress.companion;
      openPage(id==='book-story'?0:id==='book-scroll'?1:2);return;
    }
    if(screen==='patio'){patioAction(id);return;}
    if(id==='patio'&&(screen==='garden'||screen==='home'||screen==='wishes'||screen==='result')){openPatio();return;}
    if(id==='warmup'&&screen==='home'&&canWarmUp(progress,localDay(host.wallTime()))){begin(pick('warmup').id,false,true);return;}
    if(screen==='room'&&id==='garden'){
      host.track?.('garden');
      yard.enter(reached(progress.growth),progress.records,host.wallTime(),progress.memories);
      yardAt=clock;yardTouch=followedAt=-Infinity;yardCat=undefined;group=false;yardNotice='';
      if(reunion&&!reunion.followed&&reunion.cat===roomCat&&reunion.day===localDay(host.wallTime())){
        reunion.followed=true;followedAt=clock;
      }
      yardNight=reached(progress.growth)>=500&&(hour()>=18||hour()<6);
      screen='garden';playSound('tap');return;
    }
    if(screen==='garden'){
      const n=reached(progress.growth);
      yardNotice='';followedAt=-Infinity;
      if(/^yard-spot:[0-5]$/.test(id)){openPatio(Number(id.slice(-1)));return;}
      if(yard.press(id,clock-yardAt)){yardCat=undefined;yardTouch=clock;playSound('reveal');return;}
      if(id==='yard-back'){screen='room';return;}
      if(id==='yard-retry'){host.scenery?.retry();return;}
      if(/^yard-door:[0-5]$/.test(id)){
        const i=Number(id.slice(-1));
        if(n>=doorAt(i)){enterRoom(i,roomReturn,undefined,yard.guide(i,roomCat,progress.owned,group,yardCat,clock-yardTouch));playSound('tap');return;}
        yardNotice='过第 '+doorAt(i)+' 关 · 打开'+sceneNames[i];
      }else if(id==='yard-light'&&n>=500)yardNight=!yardNight;
      else if(id==='yard-pose'&&n>=140)group=!group;
      else if(/^yard-cat:[0-7]$/.test(id)){
        const cat=Number(id.slice(-1)) as CatId;
        if(progress.owned.includes(cat)){
          returnTouch(cat,'garden',()=>{yardCat=cat;yardTouch=clock;playSound('tap');});return;
        }
      }else if(id==='yard-print'&&group&&n>=140&&host.photo&&cast.garden){
        try{
          const out=photoCanvas();
          gardenPhoto(out.ctx,cast,n,progress.owned,yardNight);
          host.photo.send(out.image,'《连个喵喵》我们一起走过了 '+n+' 关');
        }catch{yardNotice='照片没导出，点一下重试';}
      }
      yardCat=undefined;yardTouch=clock;
      playSound('reveal');return;
    }
    if(id==='retry-art'&&screen==='room'){host.scenery?.retry();return;}
    if(id==='retry-read'){
      updatedElsewhere=false;
      load=loadProgress(host.storage);
      if(load.ok){
        progress=load.progress;refreshBond();
        game=progress.active?createGame(levelForRun(progress.active)!,progress.active.runId,progress.active):undefined;
        game?.pause();
        lessonSeen=(game?.state.matchCount??0)>0;
        guideSuppressed=false;
        screen='home';
      }
      return;
    }
    if(id==='retry-save'){if(pending)commit(pending.value,pending.after,pending.done);return;}
    if(!progress)return;
    if(id==='take-photo'&&(screen==='room'||screen==='recruit'&&progress.owned.length===8)){
      studioReturn=screen;place=screen==='room'?roomChapter:5;
      model=screen==='room'?roomCat:progress.companion;
      look=dressed(progress.wardrobe,model);printError=false;poseAt=clock;
      screen='studio';playSound('tap');return;
    }
    if(screen==='studio'){
      if(id==='studio-back'){screen=studioReturn;return;}
      if(id==='model-next'||id==='model-prev'){
        const cats=progress.owned;
        model=cats[(cats.indexOf(model)+(id==='model-next'?1:cats.length-1))%cats.length];
        look=dressed(progress.wardrobe,model);
      }else if(/^look-[0-3]$/.test(id)&&progress.owned.length===8)look=Number(id.slice(-1));
      else if(id==='wear'){
        const fitted=fit(progress.wardrobe,model,look,progress.growth.tickets,progress.owned.length===8);
        if(!fitted)return;
        commit({...progress,wardrobe:fitted.wardrobe,growth:{...progress.growth,tickets:fitted.tickets}},'studio',()=>{
          poseAt=clock;playSound('seal');
        });
        return;
      }else if(id==='print'&&host.photo&&look===dressed(progress.wardrobe,model)){
        try{
          const out=photoCanvas();
          paintCard(out.ctx,790);
          host.photo.send(out.image,'《连个喵喵》我和'+catNames[model]+'的'+sceneNames[place]+'纪念照');
          printError=false;
        }catch{printError=true}
        return;
      }else if(id!=='pose')return;
      printError=false;poseAt=clock;playSound('reveal');return;
    }
    if(id==='read-mail'&&(screen==='result'||screen==='trip')){
      const n=screen==='trip'?firstStop(tripPage)+3:levelForRun(game!.state)!.number;
      letters=[];
      for(let i=firstStop(0)+3;i<=lastStop;i+=10)if(progress.records[travelId(i)]?.letter!==undefined)letters.push(i);
      const index=letters.findIndex(i=>i>=n&&stationIndex(n)===stationIndex(i));
      if(index>=0){
        mailIndex=index;mailReturn=screen;screen='mail';playSound('reveal');
      }
      return;
    }
    if(screen==='mail'){
      if(id==='mail-back')screen=mailReturn;
      else if(id==='mail-prev'&&mailIndex>0)mailIndex--;
      else if(id==='mail-next'&&mailIndex+1<letters.length)mailIndex++;
      else return;
      playSound('tap');return;
    }
    if(id==='friend'&&(screen==='home'||screen==='result')){
      bookCat=screen==='result'?earned.id:progress.companion;
      if(bookCat){friendReturn=screen;screen='friend';petAt=-Infinity;}
      return;
    }
    if(screen==='friend'){
      const b=partners[bookCat],note=progress.friends?.[bookCat];
      if(id==='pal-back')screen=friendReturn;
      else if(id==='pal-book'){
        bookReturn=friendReturn;bookTab=0;bookAt=clock;
        bookRoom=playRooms[bookCat];screen='journal';
      }else if(id==='pal-pet'){petAt=clock;playSound('reveal');}
      else if(id==='pal-pin'&&b.tier>=3)changeFriend({pinOff:note?.pinOff?undefined:true},()=>playSound('bell'));
      else if((id==='pal-way-1'||id==='pal-way-2')&&b.tier>=4){
        const way=id==='pal-way-1'?1:2;
        changeFriend({way:note?.way===way?undefined:way},()=>playSound('tap'));
      }else if(id==='pal-room'&&b.tier>=7){
        enterRoom(playRooms[bookCat],'friend',undefined,bookCat);
        play={step:0,at:clock};
      }
      return;
    }
    if(screen==='room'&&play&&id==='pal-touch-'+play.step&&play.step<playSteps[roomCat]){
      const step=play.step+1,done=step===playSteps[roomCat];
      const won=done&&!progress.friends?.[roomCat]?.seal;
      const react=()=>{
        play={step,at:clock,won};petAt=clock;roomCue=undefined;
        playSound(done?'bell':'reveal');if(done)pulse();
      };
      if(won)changeFriend({seal:true},react);else react();
      return;
    }
    if(id==='book-rare'&&screen==='result'||id==='book'&&(screen==='orange'||screen==='cats'||screen==='home'||screen==='result'||screen==='trip')){
      bookReturn=screen;
      const n=screen==='result'?getLevel(game!.state.levelId)!.number:0;
      bookTab=id==='book-rare'?1:screen==='trip'||n>140&&n%20===0?2:0;
      bookCat=screen==='orange'?0:screen==='result'?earned.id:progress.companion;
      bookRoom=bookTab===1?n/20-1:Math.min(5,Math.max(0,Math.floor(reached(progress.growth)/20)-1));
      bookAt=clock;screen='journal';return;
    }
    if(screen==='souvenir'&&id==='souvenir-back'){screen='journal';return;}
    if(screen==='journal'){
      if(id==='book-back'){screen=bookReturn;return;}
      if(/^book-tab-[012]$/.test(id))bookTab=Number(id.slice(-1));
      else if(id==='book-prev'||id==='book-next'){
        const step=id==='book-prev'?-1:1;
        if(bookTab===0){
          const cats=progress.owned;
          bookCat=cats[(cats.indexOf(bookCat)+cats.length+step)%cats.length];
        }
      }
      else if(/^book-room-[0-5]$/.test(id))bookRoom=Number(id.slice(-1));
      else if(id==='book-place'&&reached(progress.growth)>=(bookRoom+1)*20)
        commit({...progress,display:(progress.display??0)^(1<<bookRoom)},'journal',()=>playSound('reveal'));
      else if(id==='book-wear'&&partners[bookCat].tier>=6)
        commit({...progress,hiddenCharms:(progress.hiddenCharms??0)^(1<<bookCat)},'journal',()=>playSound('bell'));
      else if(id==='book-thousand'&&reached(progress.growth)===lastStop||id==='book-poster'&&partners[bookCat].tier>=7){
        souvenirCat=id==='book-thousand'?undefined:bookCat;screen='souvenir';
      }
      else if(id==='book-memory'){
        memoryReturn='journal';memoryCat=bookCat;petAt=-Infinity;screen='memories';
      }
      else if(id==='book-trial'){
        const b=partners[bookCat],trial=b.ready&&b.tier<10;
        const target=trial?travelId(trials[bookCat]):suggestedLevel(false,bookCat);
        begin(target,false,!trial&&reached(progress.growth)===lastStop,bookCat);
      }
      else if(id==='book-precision'&&stats.unsealed)begin(travelId(stats.unsealed));
      else if(id==='book-missing'&&stats.missing)begin(travelId(stats.missing));
      else if(id==='book-habit'){
        if(bookCat){friendReturn='journal';screen='friend';}
        else{orangeReturn='journal';screen='orange';}
        petAt=-Infinity;
      }
      else if(id==='book-levels'){screen=bookReturn;activate('levels');}
      else if(id==='book-visit'&&reached(progress.growth)>=(bookRoom+1)*20)
        enterRoom(bookRoom,'journal',undefined,bookCat);
      bookAt=clock;return;
    }
    if(id==='levels-trip'&&reached(progress.growth)>=140){
      tripPage=stationIndex(Math.min(lastStop,reached(progress.growth)+1));
      tripPin=false;
      screen='trip';return;
    }
    if(screen==='trip'&&id.startsWith('trip-')){
      if(id==='trip-pin'){tripPin=!tripPin;playSound('reveal');return;}
      if(id==='trip-review'){begin(suggestedLevel(true),false,true);return;}
      if(id==='trip-return'){journeyPage=true;chapter=5;screen='levels';return;}
      const step=id==='trip-prev'?-1:id==='trip-next'?1:id==='trip-earlier'?-5:5;
      tripPage=Math.max(0,Math.min(stationCount-1,tripPage+step));return;
    }
    if((id==='wishes'||id==='wish-day')&&(screen==='home'||screen==='room'||screen==='result')){
      older=0;
      wishReturn=screen==='result'&&game?.state.levelId.startsWith('rescue-')?'home':screen;
      const rescued=screen==='result'&&game?.state.levelId.startsWith('rescue-')?Number(game.state.levelId.slice(-1)):0;
      wishPage=id==='wish-day'?2:rescued?Number(rescued>3):Number((progress.wishes?.target??(screen==='result'?wishGain:0)??0)>2);
      screen='wishes';wishAt=-Infinity;wishAction=-1;return;
    }
    if(screen==='wishes'){
      if(id==='wish-back')screen=wishReturn;
      else if(id==='wish-first'||id==='wish-more'||id==='wish-day'){
        older=0;wishPage=id==='wish-day'?2:id==='wish-more'?1:0;
        wishAt=-Infinity;wishAction=-1;
      }
      else if((id==='day-older'||id==='day-newer')&&wishPage===2){
        const today=growthToday().day;
        const max=(progress.yard?.chapters??0)-Number(progress.yard?.pageDay===today||progress.wishes?.played===today);
        older=Math.max(0,Math.min(69,max,older+(id==='day-older'?1:-1)));wishAt=-Infinity;playSound('tap');
      }
      else if(id==='day-start'&&wishPage===2&&!older){
        if(game&&game.state.phase!=='won')resume();
        else begin(suggestedLevel(),true,reached(progress.growth)===lastStop);
      }
      else if((id==='day-play'||id==='day-toy')&&wishPage===2){
        const today=growthToday(),w=progress.wishes??newWishes();
        if(older){wishAt=clock;playSound('reveal');pulse();return;}
        if(!today.dailyLevels.length)return;
        const chapters=progress.yard?.chapters??0;
        const current=progress.yard?.pageDay===today.day;
        const page=dayChapter(chapters,current||w.played===today.day);
        const act=()=>{wishAt=clock;wishAction=page.toy;playSound('reveal');pulse();};
        if(w.played===today.day)act();
        else commit({...progress,wishes:{...w,played:today.day},yard:{...progress.yard,pageDay:today.day,chapters:chapters+Number(!current)}},'wishes',()=>{host.track?.('story');act();});
      }
      else if(id.startsWith('rescue-'))begin(id);
      else if(/^wish-[0-5]$/.test(id)||id==='wish-toy'&&wishPage===1&&wishAction>=3){
        const i=id==='wish-toy'?wishAction:Number(id.slice(-1)),w=progress.wishes??newWishes();
        const done=fulfilled(w,i);
        const act=()=>{wishAt=clock;wishAction=done?i:-1;playSound(done?'reveal':'tap');if(done)pulse();};
        if(done&&i!==0)act();
        else commit({...progress,wishes:done?{...w,worn:!w.worn}:{...w,target:i}},'wishes',act);
      }
      return;
    }
    if(id==='orange'&&(screen==='home'||screen==='cats'||screen==='result')){
      orangeReturn=screen;screen='orange';petAt=-Infinity;return;
    }
    if(screen==='orange'){
      if(id==='orange-back')screen=orangeReturn;
      if(id==='orange-room'&&orange.tier>=2)enterRoom(0,'orange',undefined,0);
      if(id==='orange-bell'&&orange.tier>=3)
        commit({...progress,hideBell:!progress.hideBell},'orange',()=>{petAt=clock;playSound(cast.collar?'bell':'tap');});
      if((id==='orange-peel'||id==='orange-relay')&&orange.tier>=4){
        const way=id==='orange-peel'?'peel':'relay';
        commit({...progress,orangeWay:progress.orangeWay===way?undefined:way},'orange',()=>playSound('tap'));
      }
      return;
    }
    if(id==='high-five'&&fiveReady()){
      const clap=()=>{pawAt=clock;petAt=clock;playSound(cast.collar?'bell':'reveal');pulse();};
      if(orange.tier>=5&&!progress.pawPrint)commit({...progress,pawPrint:true},'room',clap);
      else clap();
      return;
    }
    // Changing the light keeps the toy and the cat's current pose.
    if(screen==='room'&&id==='room-light'){
      if(totalCleared(progress.growth)>=lightLevel(roomChapter))
        commit({...progress,roomLight:(progress.roomLight??0)^(1<<roomChapter)},'room',()=>playSound('bell'));
      return;
    }
    if(!id.startsWith('tile-'))petAt=-Infinity;
    if(id==='sky'&&!progress.reducedMotion&&(screen==='finale'||screen==='result'&&game?.state.levelId==='journey-68')){
      if(!skyTap||clock-skyTap.at>380)playSound('bell');
      skyTap={x:point?.x??width/2,y:point?.y??height*.32,at:clock};return;
    }
    if(id==='album'&&(screen==='cats'||screen==='result'||screen==='recruit'&&paperGift)){
      const n=totalCleared(progress.growth);
      albumReturn=screen;
      const current=screen==='result'&&game?levelForRun(game.state):undefined;
      page=pageFor(current?.number??n)??Math.max(0,n>72?photoLevels.filter(v=>v<=n).length-1:Math.floor(n/12)-1);
      const missing=(l:LevelDefinition)=>l.number<=n+1&&pawTask(l)&&!progress.records[l.id]?.paw;
      albumGoal=current&&missing(current)?current:[...campaignLevels,...journeyLevels].find(missing);
      screen='album';return;
    }
    if(screen==='album'){
      const n=totalCleared(progress.growth);
      if(id==='album-back')screen=albumReturn;
      else if(id==='lantern'&&(progress.lantern!==undefined||n>=lanternLevel)&&n>=12*(page+1))
        commit({...progress,lantern:!progress.lantern},'album',()=>playSound('bell'));
      else if(id==='album-finale'&&n===140){screen='finale';finaleAt=clock;skyTap=undefined;playSound('win');}
      else if(id==='album-goal'&&albumGoal)begin(albumGoal.id);
      else if(/^page:[0-5]$/.test(id)){page=Number(id.slice(5));playSound('tap');}
      else if(/^style:[0-3]$/.test(id)){
        const skin=Number(id.slice(6));
        if(skin!==(progress.skin??0)&&goldCount(progress.records)>=frameGoals[skin])
          commit({...progress,skin},'album',()=>playSound('bell'));
      }else if(/^swap:[01]$/.test(id)&&n>=photoLevels[page]&&progress.owned.length>=2){
        const pair=photoPair(progress.owned,progress.photos,page);
        const photos={...progress.photos,[page]:switchCat(progress.owned,pair,Number(id.slice(5)))};
        commit({...progress,photos},'album',()=>playSound('reveal'));
      }
      return;
    }
    if(screen==='finale'){
      if(id==='finale-back')screen='album';
      return;
    }
    if(screen==='room'&&id.startsWith('room-')){
      play=undefined;
      if(id==='room-keepsake'&&((progress.display??0)&1<<roomChapter)){
        treasureAt=clock;playSound(roomChapter===1?'bell':'reveal');return;
      }
      treasureAt=-Infinity;memoryMessageUntil=0;
    }
    if(id.startsWith('room-item-'))id='room-'+id.slice('room-item-'.length);
    if(id.startsWith('tool-')){
      if(screen!=='game'||!game||game.state.phase!=='playing')return;
      if(id==='tool-cancel'){toolAim=undefined;playSound('tap');return;}
      if(id==='tool-confirm'&&toolAim?.pivot!==undefined&&toolAim.tiles.length){
        const tool=toolAim.kind,result=game.useTool(tool,toolAim.pivot);
        clearBoardFeedback();
        if(result.kind==='tool'){
          cues.signal(progress.companion,game.state,result);
          playSound('reveal',1);
          if(!result.shuffled)showRevealed(result.revealed);
          effect={result,until:clock+1100,tool};
          if(tileCount(game.state.board)===0)finish();else persist('game');
        }
      }else if((id==='tool-bomb'||id==='tool-cat-clear')&&!game.state.toolUsed&&toolsInRun(levelForRun(game.state)!,game.state)){
        game.cancelAim();
        toolAim={kind:id==='tool-bomb'?'bomb':'cat-clear',tiles:[]};
        effect=undefined;playSound('tap');
      }
      return;
    }
    if(id==='board-blank'&&screen==='game'&&game){
      if(!toolAim){game.select(-1);effect=undefined;relayExpiredAt=-Infinity;persist('game');}
      return;
    }
    if(id.startsWith('tile-')){
      if(screen!=='game'||!game)return;
      const index=Number(id.slice(5)),state=game.state;
      if(state.phase==='playing' && state.board.layout && state.board.cells[index]!=null && !isExposed(state.board,index)){
        if(toolAim)toolAim={kind:toolAim.kind,tiles:[]};
        lockedSlot=isUncovered(state.board,index)?index:-1;
        blockers=lockedSlot<0?exposedCovers(state.board,index):undefined;
        coverNoticeUntil=clock+1500;return;
      }
      if(toolAim){
        if(state.phase!=='playing'||state.board.cells[index]==null)return;
        const kind=toolAim.kind,tiles=game.toolTargets(kind,index),board=state.board;
        const preview={...board,cells:[...board.cells]};
        for(const tile of tiles)preview.cells[tile]=null;
        const reveals=coveredTiles(board).filter(tile=>isExposed(preview,tile)).length;
        const shuffles=tiles.length>0&&tileCount(preview)>0&&!hasLegalPair(preview);
        toolAim={kind,pivot:index,tiles,reveals,shuffles};
        playSound('tap');return;
      }
      const priorTalent=state.talent,priorScene=state.evening,drawn=woven(state);
      const previousSkill=game.rush?.skill??0,previousPetals=game.rush?.petals??0,previousPost=state.post??0;
      const result=game.select(index,true,progress.companion,partners[progress.companion].tier>=5,true,
        partners[progress.companion].evolved,preference(progress.companion));
      if(!drawn&&woven(state))paintUntil=clock+2200;
      if(!priorTalent&&state.talent)talentAt=clock;
      if(state.evening&&priorScene!==state.evening)sceneStepAt=clock;
      cues.signal(progress.companion,state,result);
      if(result.kind==='matched'){
        // A fast follow-up can't erase the result while the paws still land.
        habitUntil=0;
        if(!celebration?.blast)strikeCaption=undefined;
        if(result.frenzy&&game.rush?.rounds===1)host.track?.(state.levelId==='1'?'giftRush':'rush');
        if(result.frenzy||result.revealed?.length)relayExpiredAt=-Infinity;
        if(!lessonSeen&&result.path)lessonSeen=teachesRoute(result.path,state.board,levelForRun(state)?.tutorial);
        const combo=game.state.combo;
        // Discard the old geometry before recording rewards from this hand.
        if(result.shuffled)clearBoardFeedback();
        const sealed=state.post!==undefined&&state.post>previousPost&&state.post===postalRoute(levelForRun(state)!.number)?.steps;
        if((state.post??0)>previousPost)postAt=clock;
        if(result.lit||result.burst){
          lineFX={at:clock,result};
          if(!sealed&&!result.blast&&!result.frenzy&&!result.goalAdvanced&&!result.bellFound&&
            state.phase!=='won'&&state.evening===priorScene)playSound(result.burst?'reveal':'relay');
        }
        relayHit=result.relay??0;
        skillSource=(game.rush?.skill??0)>previousSkill?
          (game.rush?.petals??0)>previousPetals?'拆层':result.starCharge?'拆星':result.relay?'接力':result.path?.turns===2?'绕弯':(result.revealed?.length??0)>=3?'揭牌':combo+'连':'';
        newHalf=(game.rush?.petals??0)>previousPetals&&!skillSource;
        if(milestone(combo)){bloomAt=clock;pulse();}
        if(result.bellFound)playSound('bell');
        else if(game.state.phase!=='won'){
          if(result.blast){
            const count=result.finishes?.length??0;
            playSound(count?'finisher':'snap',count?result.full?game.rush?.rounds===2?3:2:1:combo);
          }else if((sealed||state.evening&&state.evening!==priorScene)&&!result.frenzy){
            playSound('seal');pulse();
          }else if(game.rush){
            playSound(result.frenzy?'rush':result.assist&&progress.reducedMotion?'assist':'snap',combo);
            if(!result.frenzy&&!result.lit&&!result.burst&&!result.goalAdvanced){
              if((result.revealed?.length??0)>=5)playSound('unfold',result.revealed!.length);
              else if(relayHit)playSound('relay',relayHit);
              else if((result.revealed?.length??0)>=3)playSound('unfold',result.revealed!.length);
            }
          }else playSound('match',combo);
          if(result.goalAdvanced||(!game.rush&&(result.revealed?.length??0)>=5)||
            state.board.puzzle?.groups.some(([i])=>state.board.puzzle!.kind!=='bag'&&result.revealed?.includes(i)))playSound('reveal');
        }
        effect=undefined;guideSuppressed=true;
        if(!result.shuffled){
          if(matchThreads.length===maxMatchThreads)matchThreads.shift();
          if(game.rush&&matchThreads.length)matchThreads.splice(0,matchThreads.length-1);
          matchThreads.push({result,until:clock+(game.rush?210:matchThreadMs),combo});
          if(result.assist)strikePair(result.assist);
          if(result.blast||!celebration?.blast&&(combo%6===0||combo%10===0||(result.revealed?.length??0)>=8)){
            const burst=game.rush;
            const blast=!result.blast||!burst?undefined:
              state.elapsedMs>=burst.until?'late':result.full?'full':'small';
            celebration={at:clock,index,stamp:combo%10===0||!!blast||(result.revealed?.length??0)>=8,blast,batch:result.finishes};
            if(blast){
              const n=result.finishes?.length??0;
              const name=blast==='late'?catNames[progress.companion]+'补扑':
                blast==='small'?shortMoves[progress.companion]:finisherName(partners[progress.companion]);
              strikeCaption={text:(n?name+(result.full&&burst?.rounds===2?' · 再扑 ':' · 消掉 ')+n+' 对':'留牌给你 · 连击奖励')+'  +'+(500+100*n),until:clock+1150};
              if(n)pulse();
            }
          }
          showRevealed(result.revealed);
          if(result.bellFound)reveal=undefined;
        }
        if(result.goalAdvanced||result.bellFound)goalUntil=clock+goalHoldMs;
        if(result.craftStep)craftAt=clock;
        if(result.crafted)craftPair=[result.a!,result.b!];
        if(result.guarded)guardAt=clock;
      }
      else if(result.kind==='blocked'){
        playSound('invalid');
        effect={result,until:clock+1500};
      }else if(result.kind==='selected'||result.kind==='deselected'){
        relayExpiredAt=-Infinity;
        if(result.kind==='selected'){pressedAt=clock;playSound('tap');}
        if(effect?.result.kind!=='hint' || (result.a!==effect.result.a && result.a!==effect.result.b))effect=undefined;
      }
      if(game.state.phase==='won')finish(result);else if(result.kind!=='ignored')persist('game');
      return;
    }
    if(id==='meet-flower'&&gift&&screen==='result'){
      commit({...progress,companion:1,memories:saveMemory(progress.memories,1,'room-chime',totalCleared(progress.growth))},'room',()=>{
        enterRoom(0,'result');chimeAt=clock;playSound('bell');
        memoryMessage='花花竖起耳朵，追着铃声看 · 回忆已留下';memoryMessageUntil=clock+4000;
      });
      return;
    }
    if(id.startsWith('portrait:')&&screen==='recruit'&&progress.owned.length===8){
      const idNumber=Number(id.slice(9)) as CatId;
      if(progress.owned.includes(idNumber)){portraitCat=idNumber;petAt=clock;playSound('bell');}
      return;
    }
    if(id==='pet'&&(screen==='home'||screen==='room')){
      if(screen==='room'&&roomCat&&partners[roomCat].tier>=7&&playRooms[roomCat]===roomChapter&&
        (!play||play.step===playSteps[roomCat])){
        play={step:0,at:clock};
      }
      const pet=()=>{petAt=clock;pawAt=-Infinity;roomCue=undefined;playSound('reveal');};
      if(screen==='home')returnTouch(progress.companion,'home',pet);
      else pet();
      return;
    }
    if(id==='visit-light'&&screen==='result'&&game){
      const i=lightingAt(levelForRun(game.state)!.number);
      if(i>=0&&totalCleared(progress.growth)>=lightLevel(i))
        commit({...progress,roomLight:(progress.roomLight??0)|(1<<i)},'room',()=>enterRoom(i,'result'));
      return;
    }
    if(screen==='room'&&id==='room-story'){
      const route=waitingRoute(roomCat);
      if(route)enterRoom(route.chapter,roomReturn,route.action);
      return;
    }
    if(screen==='room'&&id==='room-note'&&hasTeaNote()){
      petAt=-Infinity;roomCue={id,at:clock};playSound('reveal');return;
    }
    if(screen==='room'&&roomChapter>0&&id.startsWith('room-')&&!['room-pencil','room-lamp'].includes(id)){
      const slot=roomPropActions[roomChapter].findIndex(action=>action===id);
      if(slot>=0&&slot<placedDecor(roomChapter+1)){
        if(id==='room-star'&&placedDecor(6)===4)lights=true;
        if(id==='room-lights'||id==='room-glow')lights=!lights;
        petAt=-Infinity;roomCue={id:roomPropActions[roomChapter][slot],at:clock};
        playSound(id==='room-star'||id==='room-lights'||id==='room-tea'?'bell':'reveal');
        if(lights||!['room-lights','room-glow'].includes(id))remember(roomPropActions[roomChapter][slot]);
        return;
      }
    }
    if(id==='room-curtain'||id==='room-plant'){
      if(screen!=='room'||roomChapter!==0)return;
      if(id==='room-curtain'&&placedDecor(1)>=1){
        curtain={from:curtainProgress(),to:curtain?.to===1?0:1,at:clock};
        roomCue={id,at:clock};
        playSound('tap');
        if(curtain.to===1)remember('room-curtain');
      }else if(id==='room-plant'&&placedDecor(1)>=2&&!isSniffing()){
        petAt=-Infinity;sniffAt=clock;roomCue={id,at:clock};playSound('tap');
        remember('room-plant');
      }
      return;
    }
    if(id==='room-lamp'){
      if(screen==='room'&&roomChapter===1&&placedDecor(2)===4){
        lamp={from:lampProgress(),to:lamp?.to===1?0:1,at:clock};
        roomCue={id,at:clock};playSound('tap');
        if(lamp.to===1)remember('room-lamp');
      }
      return;
    }
    if(id==='room-pencil'){
      if(screen==='room'&&roomChapter===1&&placedDecor(2)>=1&&(pencilAt===undefined||clock-pencilAt>=pencilTapMs)){
        pencilAt=clock;roomCue={id,at:clock};playSound('tap');
        remember('room-pencil');
      }
      return;
    }
    if(id==='room-chime'){
      if(screen==='room'&&roomChapter===0&&placedDecor(1)===4&&(chimeAt===undefined||clock-chimeAt>=430)){
        petAt=-Infinity;chimeAt=clock;roomCue={id,at:clock};playSound('bell');
        remember('room-chime');
      }
      return;
    }
    if(id==='room-basket'){
      if(screen==='room'&&roomChapter===0&&placedDecor(1)>=3&&basketAt===undefined){
        petAt=-Infinity;sniffAt=undefined;basketAt=clock-life.basket()*basketTravelMs;roomCue={id,at:clock};playSound('tap');
        remember('room-basket');
      }
      return;
    }
    playSound('tap');
    if(id==='memories'){memoryReturn='cats';memoryCat=progress.companion;petAt=-Infinity;screen='memories';}
    else if(id==='memory-pet'&&screen==='memories')petAt=clock;
    else if(id==='memories-back'){if(memoryReturn==='journal')bookCat=memoryCat;screen=memoryReturn;}
    else if(id==='memory-prev'||id==='memory-next'){
      const owned=progress.owned.slice().sort((a,b)=>a-b),i=owned.indexOf(memoryCat);
      petAt=-Infinity;
      memoryCat=owned[(i+(id==='memory-next'?1:owned.length-1))%owned.length];
    }
    else if(id.startsWith('memory:')&&screen==='memories'){
      const i=Number(id.slice(7)),route=routesFor(progress.memories,memoryCat)[i];
      if(!route||!progress.owned.includes(memoryCat))return;
      const level=getLevel(route.levelId)!;
      if(level.number>totalCleared(progress.growth)+(route.home?0:1))return;
      if(readyBits(progress.memories,memoryCat,totalCleared(progress.growth))&(1<<i)){
        enterRoom(route.chapter,'memories',route.action,memoryCat);
        const saved=!!((progress.memories?.[memoryCat]?.savedMask??0)&(1<<i));
        if(saved){guidedAction=undefined;activate(route.action);}
        memoryMessage=saved?route.caption:memoryLabel(route.action)+'，留下这段回忆';memoryMessageUntil=clock+6000;
      }else if(game&&game.state.phase!=='won'&&game.state.levelId===route.levelId&&game.state.companionAtStart!==memoryCat){
        queuedLevel=route.levelId;queuedReview=false;queuedCat=memoryCat;game.pause();confirmOrigin='memories';screen='confirm';
      }else begin(route.levelId,false,false,memoryCat);
    }
    else if(id==='result-memory'&&game){
      const cat=game.state.companionAtStart;
      if(cat===undefined)return;
      const route=pendingMemory(cat);
      if(route)enterRoom(route.chapter,'result',route.action,cat);
    }
    else if(id==='start'){if(game&&game.state.phase!=='won')resume();else begin(String(suggestedLevel()),true,reached(progress.growth)===lastStop);}
    else if(id==='levels'){
      journeyPage=progress.growth.cleared===72;
      chapter=Math.min(5,Math.floor((journeyPage?(progress.growth.journeyCleared??0):progress.growth.cleared)/12));
      game?.pause();returnScreen=screen==='pause'?'pause':'home';screen='levels';
      if(reached(progress.growth)>=140)activate('levels-trip');
    }
    else if(id==='levels-main'){journeyPage=false;chapter=0;}
    else if(id==='levels-journey'&&progress.growth.cleared===72){journeyPage=true;chapter=Math.min(5,Math.floor((progress.growth.journeyCleared??0)/12));}
    else if(id==='chapter-prev')chapter=Math.max(0,chapter-1);
    else if(id==='chapter-next')chapter=Math.min(5,chapter+1);
    else if(id==='room'){
      const earned=Math.floor(progress.growth.cleared/3);
      enterRoom(Math.floor(Math.max(0,earned-1)/4));
    }
    else if(['bell-room','basket-room','curtain-room','plant-room','pencil-room','lamp-room'].includes(id)){
      const chapter=id==='pencil-room'||id==='lamp-room'?1:0;
      const cat=game?.state.companionAtStart;
      const route=pendingMemory(cat);
      if(route?.chapter===chapter)enterRoom(chapter,'result',route.action,cat);
      else enterRoom(chapter,'result');
    }
    else if(id==='result-prop'&&screen==='result'&&game){
      const level=levelForRun(game.state)!,n=level.number,slot=n/3-1;
      const {bellCat,goal}=level.stages[game.state.stageIndex];
      if(bellCat!==undefined)return activate('bell-room');
      if(goal?.theme==='lamp')return activate('lamp-room');
      if(goal?.theme==='nap')return activate('basket-room');
      if(goal)return activate('reward-play');
      if(n<=72&&n%3===0&&rewardText.includes(decorations[slot])){
        const room=Math.floor(slot/4);
        const route=pendingMemory(game.state.companionAtStart);
        if(route?.chapter===room&&route.action===roomPropActions[room][slot%4])activate('result-memory');
        else enterRoom(room,'result');
      }
    }
    else if(id==='room-prev')enterRoom(Math.max(0,roomChapter-1),roomReturn);
    else if(id==='room-next')enterRoom(Math.min(5,roomChapter+1),roomReturn);
    else if(id==='reward-play'&&screen==='result'&&game){
      const kind=levelForRun(game.state)!.stages[game.state.stageIndex].goal?.kind;
      const index=kind==='reveal'?2:kind==='collect'?4:5;
      enterRoom(index,'result');
      activate(index===2?'room-yarn':index===4?hasTeaNote()?'room-note':'room-mat':'room-star');
    }
    else if(id==='room-back')screen=roomReturn;
    else if(id==='recruit'||id==='reward-recruit'){
      arrival=undefined;ticketReadyAt=0;recruitReturn=id==='reward-recruit'?'result':'cats';notice='';paperGift=false;screen='recruit';
    }
    else if(id==='pet-arrival'&&screen==='recruit'&&arrival!==undefined){arrivalAt=clock;playSound('tap');}
    else if(id==='flower-hello'&&screen==='result'&&game){
      const k=sighting(levelForRun(game.state)!.number,progress.owned);
      if(k<0||clock-flowerAt<360)return;
      flowerAt=clock;
      playSound(k===2?'bell':k===1?'tap':'reveal');
    }
    else if(id==='pet-winner'&&screen==='result'){
      const y=progress.yard,task=y?.seed;
      if(firstWin&&progress.owned.length===1&&game?.state.levelId==='1'&&task?.slot===0&&task.when===growthToday().day){
        commit({...progress,yard:{...y,task,seed:undefined}},'result',()=>{
          host.track?.('leave');encoreAt=clock;playSound('reveal');pulse();
        });
      }else{encoreAt=clock;playSound('tap');}
    }
    else if(id==='greet'&&arrival!==undefined&&screen==='recruit'){
      const route=waitingRoute(arrival);
      commit({...progress,companion:arrival},'room',()=>{
        enterRoom(route?.chapter??Math.min(5,Math.max(0,Math.floor((progress.growth.cleared-1)/12))),'recruit',route?.action);
        if(!route)petAt=clock;
        playSound('reveal');
      });
    }
    else if(id==='recruit-back')screen=recruitReturn;
    else if(id==='use-ticket'&&screen==='recruit'&&arrival===undefined)drawRecruit('ticket');
    else if(id==='recruit-video' && screen==='recruit' && arrival===undefined && availableCats(progress.growth).some(cat=>!progress.owned.includes(cat)))void watch('recruit');
    else if(id.startsWith('redeem:')){
      const cat=Number(id.slice(7)) as CatId;
      const result=redeem(progress.growth,progress.owned,cat);
      if(result)commit({...progress,...result,...newFamily(result.owned)},'recruit',()=>{if(result.owned.length===8)host.track?.('allCats');arrival=cat;arrivalAt=clock;paperGift=false;notice=catNames[cat]+' 来啦';});
    }
    else if(id.startsWith('level:'))begin(id.slice(6));
    else if(id.startsWith('mastery:'))begin(id.slice(8));
    else if(id==='pause'){game?.pause();clearBoardFeedback();persist('pause');}
    else if(id==='resume')resume();
    else if(id==='home'){game?.pause();clearBoardFeedback();persist('home');}
    else if(id==='hint'&&game){
      toolAim=undefined;
      const picked=game.state.selected;
      const result=game.hint();
      if(result.kind==='hint'){
        effect={result,until:clock+1400,redirected:picked!==null&&game.state.selected===null};guideSuppressed=true;persist('game');
      }
    }
    else if(id==='continue'&&screen==='game'){
      const mode=continueMode();
      // 冷却恰好在按住期间结束时，不能把直接续玩的点击当作同意看视频。
      if(mode==='video'){
        if(controls.some(c=>c.id==='continue'&&c.label!==words.videoContinue))return;
        void watch('continue');
      }
      else if(mode==='first'||mode==='emergency')grantContinue(mode);
    }
    else if(id==='another-review'&&screen==='game'){
      const next=alternateReview();
      if(next)begin(next,false,true);
    }
    else if(id==='restart'&&game){queuedLevel=game.state.levelId;queuedReview=!!game.state.dailyReview;queuedCat=progress.companion;confirmOrigin=screen;game.pause();screen='confirm';}
    else if(id==='trial-retry'&&screen==='result'&&game&&trialTip(game.state))begin(game.state.levelId,true,false,game.state.companionAtStart);
    else if(id==='retry-stars'&&screen==='result'&&game)begin(game.state.levelId,true);
    else if(id==='confirm-restart')begin(queuedLevel,true,queuedReview,queuedCat);
    else if(id==='cancel'){screen=confirmOrigin;}
    else if(id==='cats'){
      pickingOpener=screen==='pause'&&Object.keys(openingFits()).length>0;
      game?.pause();clearBoardFeedback();returnScreen=screen==='game'||screen==='pause'?'pause':'home';screen='cats';persist('cats');
    }
    else if(id.startsWith('cat:')){
      const value=Number(id.slice(4)) as CatId;
      if(!progress.owned.includes(value))return;
      const s=game?.state;
      // Only the pause recommendation changes ownership. A quick swap keeps the original memory route.
      if(screen==='cats'&&pickingOpener&&game&&s&&Object.keys(openingFits()).length){
        const active=game.snapshot();
        active.companionAtStart=value;
        commit({...progress,companion:value,active},'cats',()=>{s.companionAtStart=value;});
      }else commit({...progress,companion:value},'cats');
    }
    else if(id==='settings'){game?.pause();returnScreen=screen==='pause'?'pause':'home';screen='settings';}
    else if(id==='back'){screen=returnScreen;}
    else if(id==='sound')commit({...progress,sound:!progress.sound},'settings');
    else if(id==='music')commit({...progress,music:progress.music===false},'settings');
    else if(id==='motion')commit({...progress,reducedMotion:!progress.reducedMotion},'settings');
    else if(id==='next'&&game){
      if(game.state.levelId.startsWith('rescue-')){begin(suggestedLevel(),true,reached(progress.growth)===lastStop);return;}
      if(gift)progress={...progress,companion:1};
      const current=getLevel(game.state.levelId)!.number;
      if(game.state.dailyReview){
        if(growthToday().dailyGranted)persist('home');
        else begin(String(suggestedLevel(true)),true,true);
      }
      else if(current>140){
        if(current<lastStop)begin(travelId(current+1),true);else persist('home');
      }
      else if(current===72 && !rewardRoomVisited)enterRoom(5,'result');
      else if(current===140)enterRoom(5,'result');
      else if(current>=72)begin('journey-'+Math.min(current-71,(progress.growth.journeyCleared??0)+1,68),true);
      else begin(String(Math.min(current+1,progress.growth.cleared+1,72)),true);
    }
  }
  function advance(now:number) {
    const previousClock=clock;
    // A queued animation frame can predate a pointer event already handled this turn.
    const delta=lastFrame===undefined?0:Math.max(0,now-lastFrame);
    lastFrame=Math.max(now,lastFrame??now);clock+=delta;
    if(resultStars){
      const age=clock-finishAt;
      // Never queue sounds across navigation, backgrounding or a stalled frame.
      if(screen!=='result'||age>sealAt+100||progress.reducedMotion)resultStars=0;
      else if(delta<=100){
        for(let i=0;i<resultStars;i++){
          if(age-delta<starLand(i)&&age>=starLand(i))playSound('star',i);
        }
        if(age-delta<sealAt&&age>=sealAt)playSound('seal');
      }
    }
    if((screen==='finale'||screen==='result'&&game?.state.levelId==='journey-68'&&!game.state.dailyReview)&&
      !progress.reducedMotion&&previousClock<finaleAt+1280&&clock>=finaleAt+1280&&clock-finaleAt<1680)playSound('bell');
    if(screen==='room'&&roomChapter===1&&pencilAt!==undefined){
      const contact=pencilAt+pencilContactMs;
      if(previousClock<contact&&clock>=contact&&clock-pencilAt<pencilTapMs)playSound('tap');
    }
    if(screen==='game'&&game&&!busy){
      const old=game.state.phase,stage=game.state.stageIndex;
      const relay=game.state.relay;
      game.advance(delta);
      const s=game.state,rush=s.rush;
      if(relay&&!s.relay&&s.selected!==null&&relay.tiles.includes(s.selected)&&!toolAim)
        relayExpiredAt=clock;
      // After the line fades, reserve the outlined kind just like a selection.
      // The cat is free to telegraph and strike another pair in the meantime.
      if(effect&&clock>effect.until+(effect.result.kind==='hint'?1600:0))effect=undefined;
      const hit=!toolAim&&!pointers.size&&(!effect||clock>effect.until)&&
        game.assist(progress.companion,effect?.result.a,progress.companion?preference(progress.companion):progress.orangeWay,
          partners[progress.companion].tier>=5,partners[progress.companion].evolved);
      if(hit&&hit.finishes?.length){
        const batch=hit.finishes,n=batch.length;
        coverNoticeUntil=0;
        celebration={at:clock,index:batch[0].a,stamp:true,blast:'full',batch};
        strikeCaption={text:finisherName(partners[progress.companion])+(rush?.rounds===2?' · 再扑 ':' · 消掉 ')+n+' 对  +'+(300+100*n),until:clock+1150};
        showRevealed(hit.revealed);
        playSound('finisher',rush?.rounds===2?3:2);pulse();
      }
      if(hit&&hit.assist){
        coverNoticeUntil=0;
        strikePair(hit.assist);
        showRevealed(hit.revealed);
        const fresh=hit.revealed??[];
        const way=preference(progress.companion);
        if(way){habitCaption=ways[progress.companion][way-1];habitUntil=clock+1100;}
        else if(!progress.companion&&fresh.length&&progress.orangeWay){
          habitCaption=progress.orangeWay==='peel'?'拆层揭开 '+fresh.length+' 张':
            hasLinkFrom(s.board,fresh)?'接力揭出可连牌':'';
          habitUntil=clock+1250;
        }
        if(progress.reducedMotion)playSound('assist');
      }
      if(rush?.cap&&s.phase==='playing'&&!toolAim&&!progress.reducedMotion){
        const age=s.elapsedMs-rush.cap+RUSH_START_MS;
        if(progress.music!==false&&age>0&&delta<180&&s.elapsedMs<rush.until&&
          Math.floor(age/290)!==Math.floor((age-delta)/290))playSound('beat',Math.floor(age/290)%4);
        if(strike&&delta<180)for(const h of hits){
          if(previousClock<strike.at+h&&clock>=strike.at+h)playSound('scratch',progress.companion*2+(h===hits[0]?1:2));
        }
      }
      if(s.phase==='playing'&&s.matchCount&&progress.music!==false&&progress.sound&&
        !(rush&&rush.until>s.elapsedMs)&&delta<140){
        const n=tileCount(s.board);
        if(n<=10){
          const beat=390+n*26;
          if(Math.floor(s.elapsedMs/beat)!==Math.floor((s.elapsedMs-delta)/beat))playSound('beat',Math.floor(s.elapsedMs/beat)%2);
        }
      }
      if(!progress.reducedMotion&&s.phase==='playing'&&!effect&&!toolAim&&!pointers.size&&s.selected===null&&!(rush&&rush.until>s.elapsedMs))cues.look(s,progress.companion);
      if(game.state.phase!=='playing')toolAim=undefined;
      if(game.state.stageIndex!==stage){clearBoardFeedback();guideSuppressed=false;pointers.clear();playSound('stage');}
      if(game.state.phase==='timeout'&&old!=='timeout'){
        if(!s.levelId.startsWith('rescue-'))host.track?.({type:'timeout',level:levelForRun(s)!.number});
        pointers.clear();clearBoardFeedback();playSound('timeout');}
      if(game.state.phase==='won')finish();
      else if(hit||old!==game.state.phase||clock-lastSave>5000)persist('game');
    }
    while(matchThreads.length&&clock>=matchThreads[0].until)matchThreads.shift();
    for(const [tile,{at}] of revealedAt)if(clock>=at+560)revealedAt.delete(tile);
    if(celebration&&clock>=celebration.at+600)celebration=undefined;
    if(strike?.next.length&&clock>=strike.at+returnAt){
      strike.at+=returnAt;strike.pair=strike.next.shift()!;
    }
    if(strike&&clock>=strike.at+returnAt+430)strike=undefined;
    if(strikeCaption&&clock>=strikeCaption.until)strikeCaption=undefined;
    if(reveal&&clock>=reveal.at+revealDuration)reveal=undefined;
  }
  function add(id:string,label:string,r:Rect,primary=false,disabled=false,size=18,tool=false){
    if((tool||id==='hint')&&host.art.elements)toolButton(ctx,host.art.elements,id,r,label,disabled);
    else if(primary)courtyardButton(ctx,r,label,size,disabled);
    else{
      courtyardPanel(ctx,r,disabled?'muted':tool?'tool':'normal');
      text(ctx,label,r.x+r.w/2,r.y+r.h/2,size,disabled?'#c5bba8':courtyardInk.cream);
    }
    controls.push({id,label,...r,disabled});
  }
  function link(id:string,label:string,r:Rect,disabled=false,accessibleLabel=label){
    text(ctx,label,r.x+r.w/2,r.y+r.h/2,15,disabled?'#b0a795':courtyardInk.cream);
    controls.push({id,label:accessibleLabel,...r,disabled});
  }
  function heading(title:string,sub?:string){
    courtyardTitle(ctx,title,width/2,top+35,Math.min(36,width*.091));
    if(sub)text(ctx,sub,width/2,top+72,13,courtyardInk.gold);
  }
  let backdrop:Surface|undefined,backdropKey='',backdropArt:SceneImage|undefined;
  let backdropWidth=0,backdropHeight=0;
  function drawCourtyard(scene:CourtyardScene,chapter:number){
    const alternate=scene==='room'&&screen==='room'&&!!((progress.roomLight??0)&(1<<(chapter-1)));
    const evening=(scene==='game'||scene==='result')&&game?eveningAt(levelForRun(game.state)!.number,game.state):-1;
    const key=[scene,chapter,width,height,alternate,evening].join(':');
    const image=evening>=0&&host.art.evenings||sceneArt(host.art,scene,chapter);
    if(!backdrop||backdropKey!==key||backdropArt!==image){
      if(!backdrop||backdropWidth!==width||backdropHeight!==height){
        backdrop=host.makeSurface(Math.ceil(width),Math.ceil(height));
        backdropWidth=width;backdropHeight=height;
      }
      const brush=backdrop.ctx;
      brush.clearRect(0,0,Math.ceil(width),Math.ceil(height));
      brush.save();
      if(evening>=0&&host.art.evenings)eveningBackdrop(brush,host.art.evenings,evening,width,height,scene==='result');
      else courtyardBackdrop(brush,host.art,width,height,scene,chapter);
      if(alternate)atmosphere(brush,width,height,chapter-1,image);
      brush.restore();
      backdropKey=key;backdropArt=image;
    }
    ctx.drawImage(backdrop.image,0,0,width,height);
  }
  function drawMenu(){
    const current=game&&levelForRun(game.state)?.chapter;
    const scene=screen==='levels'?chapter+1:
      current??Math.min(6,Math.floor((progress?.growth.cleared??0)/12)+1);
    drawCourtyard('menu',scene);
  }
  function hasTeaNote(){return roomChapter===4&&progress.growth.cleared===50;}
  function placedDecor(chapter:number){
    return Math.max(0,Math.min(4,Math.floor(progress.growth.cleared/3)-(chapter-1)*4));
  }
  function basketProgress(){
    return basketAt===undefined?0:progress.reducedMotion?1:Math.min(1,(clock-basketAt)/basketTravelMs);
  }
  function chimeAge(){return chimeAt===undefined?-1:clock-chimeAt;}
  function lampProgress(){
    if(!lamp)return 0;
    const t=progress.reducedMotion?1:Math.min(1,(clock-lamp.at)/680);
    return lamp.from+(lamp.to-lamp.from)*t*t*(3-2*t);
  }
  function pendingMemory(cat:CatId|undefined){
    if(cat===undefined)return;
    const entry=progress.memories?.[cat];
    if(!entry)return;
    const remaining=entry.readyMask&~entry.savedMask;
    const level=game&&levelForRun(game.state)?.number;
    return routesFor(progress.memories,cat).find((route,i)=>(entry.at?.[i]??route.level)===level&&(remaining&(1<<i)));
  }
  function waitingRoute(cat:CatId,chapter?:number){
    const bits=readyBits(progress.memories,cat,totalCleared(progress.growth))&~(progress.memories?.[cat]?.savedMask??0);
    if(bits)return routesFor(progress.memories,cat).find((r,i)=>(bits&(1<<i))&&(chapter===undefined||r.chapter===chapter));
  }
  function remember(action:MemoryAction){
    const cat=roomCat,memories=saveMemory(progress.memories,cat,action,totalCleared(progress.growth));
    if((memories[cat]?.savedMask??0)===(progress.memories?.[cat]?.savedMask??0))return;
    const before=partners[cat];
    commit({...progress,memories},'room',()=>{
      const count=countMemories(memories,cat);
      guidedAction=undefined;
      memoryMessage=count===3?catNames[cat]+'的回忆集齐了 · 专属窝垫已铺好':cat===1&&action==='room-chime'?'花花竖起耳朵，追着铃声看 · 回忆已留下':'和'+catNames[cat]+'留下了一段回忆 · '+count+'/3';
      const after=partners[cat];
      if(after.xp>before.xp&&count<3&&!(cat===1&&action==='room-chime'))memoryMessage+=after.tier>before.tier?' · 升至 Lv.'+after.tier:' · 亲密 +'+(after.xp-before.xp);
      memoryMessageUntil=clock+4500;
    });
  }
  let guidedAction:MemoryAction|undefined;
  // A memory invites its own cat for the whole room visit. Viewing the memory
  // must not replace the companion the player picked for subsequent levels.
  function enterRoom(index:number,returnTo:typeof roomReturn='home',guide?:MemoryAction,cat=screen==='room'?roomCat:progress.companion){
    host.track?.('room');
    roomCat=cat;play=undefined;
    guidedAction=guide;
    if(returnTo==='result')rewardRoomVisited=true;
    roomReturn=returnTo;
    roomChapter=index;roomEnteredAt=clock;treasureAt=-Infinity;petAt=-Infinity;lights=false;
    memoryMessage='';memoryMessageUntil=0;
    basketAt=chimeAt=sniffAt=pencilAt=undefined;
    roomCue=undefined;
    curtain=undefined;
    lamp=undefined;
    screen='room';
    pawAt=-Infinity;
    const {task,last,pair}=progress.yard??{};
    const recent=task??last,now=hour();
    const mate=pair?.find(c=>c!==roomCat);
    const hello=recent&&recent.cat===roomCat?catNames[roomCat]+['跑去看了看花圃','还叼着那根毛线','一听铃声就跑来了','给你留了半个窝','守在灯下等你','去门边找纸船了'][recent.slot]:
      now<6||now>=21?catNames[roomCat]+'困得眯起了眼睛':now<11?'早呀，'+catNames[roomCat]+'在窗边伸懒腰':catNames[roomCat]+'等到你啦';
    life.enter(roomCat,progress.owned,index,clock,progress.sequence,host.wallTime(),
      progress.yard&&returnTo!=='result'?{hour:now,hello,mate:pair?.includes(roomCat)?mate:undefined}:undefined);
    if(returnTo==='orange'&&index===0)petAt=clock;
  }
  function fiveReady(){
    return screen==='room'&&roomCat===0&&roomChapter===0&&orange.tier>=2&&petAt>pawAt&&clock-petAt<5500;
  }
  function curtainProgress(){
    if(!curtain)return 0;
    if(progress.reducedMotion)return curtain.to;
    const elapsed=Math.min(1,(clock-curtain.at)/curtainMs);
    return curtain.from+(curtain.to-curtain.from)*(1-(1-elapsed)**3);
  }
  function isSniffing(){return sniffAt!==undefined&&clock-sniffAt<sniffMs;}
  function roomReaction(){
    if(play){
      if(play.step<playSteps[roomCat])return playPrompt[roomCat][play.step];
      if(clock-play.at<2900)return play.won?'收下了'+keepsakes[roomCat]+' · '+playEnd[roomCat]:playEnd[roomCat];
      return '摸摸'+catNames[roomCat]+'，再玩一次';
    }
    const greeting=life.message(clock);
    if(greeting&&!guidedAction)return greeting;
    if(clock-treasureAt<1700)return ['暮光提灯把小爪印照亮了','嘀嗒，胡桃座钟转了一圈','云朵脚凳软软地弹起来','垂花木架上又开了几朵花','青瓷茶炉冒出一缕热气','一颗星星绕着星轨仪跑了一圈'][roomChapter];
    if(roomCat===0&&roomChapter===0&&orange.tier>=2){
      if(fiveReady())return '小橘伸出爪子，碰一下吧';
      if(pawAt===petAt&&clock-pawAt<1800)return orange.tier>=5?'金爪印盖好啦，去小橘的成长页看看':'啪！小橘和你碰了碰爪';
      if(!roomCue&&!guidedAction&&(roomReturn==='orange'||clock-roomEnteredAt<4000&&roomReturn!=='result'))return '摸摸小橘，和它碰爪';
    }
    if(clock<memoryMessageUntil)return memoryMessage;
    const name=catNames[roomCat];
    if(clock-petAt<2300)return name+catLines[roomCat];
    if(roomChapter&&roomCue&&clock-roomCue.at<2300){
      if(roomCue.id==='room-note')return name+'追着茶笺看';
      const slot=roomPropActions[roomChapter].findIndex(id=>id===roomCue!.id);
      const line=laterMessage(roomChapter+1,slot);
      if(line)return !lights&&['room-lights','room-glow'].includes(roomCue.id)?'灯熄了，晚安呀':name+line;
    }
    if(roomChapter===1&&pencilAt!==undefined&&clock-pencilAt<pencilTapMs)return name+'凑过去拨了拨笔';
    if(guidedAction&&!roomCue)return memoryLabel(guidedAction)+'，留下这段回忆';
    if(roomChapter===1&&lamp)return lamp.to===1?name+'凑到灯下，陪你坐一会儿':'灯关好了，'+name+'回到桌边';
    if(roomChapter!==0)return '';
    const curtainText=curtain?.to===1?((progress.roomLight??0)&1?'月光照进来了':'阳光照进来了'):'窗帘拉回来了';
    if(roomCue?.id==='room-curtain'&&clock-roomCue.at<1000)return curtainText;
    if(roomCue?.id==='room-plant'&&isSniffing())return name+'凑过去闻花盆';
    if(roomCue?.id==='room-basket'&&basketProgress()<1)return name+'过去啦';
    if(chimeAge()>=0&&chimeAge()<windChimeMs)return roomCat===1?'花花竖起耳朵，追着铃声看':name+'抬头听风铃';
    if(isSniffing())return name+'凑过去闻花盆';
    if(basketAt!==undefined)return basketProgress()===1?name+'窝进睡篮了':name+'过去啦';
    return curtain?curtainText:'';
  }
  function nextRecruitLevel(){
    const cleared=totalCleared(progress.growth);
    return recruitMilestones.find((n,i)=>n>cleared&&!progress.owned.includes((i+2) as CatId));
  }
  function retryHint(level:LevelDefinition){
    if(!game||progress.records[level.id]?.paw)return '';
    const goal=pawRetry(level,game.state);
    return goal?goal+(pageFor(level.number)===undefined?' · 去旅行册补章':' · 重玩可补章'):'';
  }
  function keepsakeHint(level:number){
    if(level===12)return rewardRoomVisited?'风铃已经挂在窗边':'挂到窗边，拨一下听听';
    if(level===24)return rewardRoomVisited?'台灯已经摆上书桌':'带回书桌，亲手点亮它';
    if(level===9&&!progress.owned.includes(1))return '回猫屋，试试新睡篮';
    if(gift)return '花花爱听铃声，带她回窗边试试';
    if(level!==totalCleared(progress.growth))return '';
    if(level===2)return '再过一关，给小橘拉开窗帘';
    if(level===5)return '下一关带回小花盆，看看谁来闻花';
    if(level===11)return '下一关，连起两张铃印牌找回风铃';
    if(level===23)return '再过一关，给书桌添一盏灯';
    if(level===72)return '再访篇开启，第 78 关去窗台看月色';
    if(level>72){
      const next=alternateLight.findIndex((_,i)=>lightLevel(i)>level&&lightLevel(i)-level<=2);
      if(next>=0)return '再过 '+(lightLevel(next)-level)+' 关，解锁'+alternateLight[next];
    }
    if(level===140)return '八只猫都已开放，随时回来作伴';
    const nextCat=nextRecruitLevel();
    return nextCat&&nextCat-level<=3?'再过 '+(nextCat-level)+' 关，可以寻访'+catNames[recruitMilestones.indexOf(nextCat)+2]:'';
  }
  function drawRoomProps(chapter:number,shelf:number){
    const placed=placedDecor(chapter);
    const scale=Math.max(.1,Math.min((width-16)/360,(shelf-top-57)/206));
    const x=(width-360*scale)/2,y=shelf-250*scale;
    const hangerTop=-y/scale;
    const atlas=host.art.roomProps,laterAtlas=host.art.laterRoomProps;
    const hasBasket=chapter===1&&placed>=3&&!!atlas;
    const firstRoom=chapter===1;
    const desk=chapter===2&&placed>=1&&!!laterAtlas;
    const quiet=clock-Math.max(roomEnteredAt,petAt,roomCue?.at??-Infinity,treasureAt,chimeAt??-Infinity,sniffAt??-Infinity,pencilAt??-Infinity);
    const idle=life.pose(quiet,clock,progress.reducedMotion,!!play||!!guidedAction||fiveReady()||basketAt!==undefined,placed);
    const pencil=pencilTapPose(idle.pencil>=0?idle.pencil:desk&&pencilAt!==undefined?clock-pencilAt:-1,progress.reducedMotion);
    const pose=windChimePose(idle.bell>=0?idle.bell:firstRoom?chimeAge():-1,progress.reducedMotion);
    if(roomCat===1)pose.gaze*=1.35;
    const open=firstRoom?curtainProgress():0;
    const frame=stageFrame(width,height);
    const beam=Math.max(top+108,frame.y+frame.h*.174);
    const layout=windowLayout(hangerTop,(beam-y)/scale,open);
    const sniff=plantSniffPose(firstRoom&&sniffAt!==undefined?clock-sniffAt:-1,progress.reducedMotion);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    if(atlas&&firstRoom){
      if(placed>=1)paintWindowSunlight(ctx,open,!!((progress.roomLight??0)&1));
      if(placed>=2)contact(ctx,308,245,36,9);
      if(placed>=3)contact(ctx,93,264,69,13);
    }
    if(laterAtlas&&!firstRoom)for(let j=0;j<placed;j++){
      const p=propRect(chapter,j);
      if(p.y+p.h>235)contact(ctx,p.x+p.w*.5,p.y+p.h-7,p.w*.39,9);
    }
    if(desk&&placed===4)paintDeskLight(ctx,lampProgress());
    const slot=roomCue?.id==='room-note'?0:roomCue?roomPropActions[roomChapter].findIndex(id=>id===roomCue!.id):-1;
    const m={slot,age:roomCue?clock-roomCue.at:-1,lights,reduced:progress.reducedMotion};
    if(!firstRoom&&laterAtlas)paintRoomDecor(ctx,laterAtlas,chapter,placed,false,hangerTop,pencil,m);
    if(atlas&&firstRoom&&placed===4)paintWindChime(ctx,atlas,layout.bell,pose.swing,pose.tailSwing,pose.glint);
    if(atlas&&hasBasket)paintSleepBasketBack(ctx,atlas);
    if(firstRoom&&!play&&!guidedAction&&(quiet>1000||chimeAt!==undefined)){
      const k=sighting(progress.growth.cleared,progress.owned,true);
      const peeking=k===2&&chimeAt!==undefined;
      if(k>=0&&(!roomCue||peeking))glimpse(ctx,cast,k,[354,73,319,270][k],[115,182,105,248][k],
        k===3?95:72,peeking?chimeAge():quiet-900,m.reduced);
    }
    const visitor=idle.draw(ctx,cast);
    const cat=roomCat,offering=fiveReady(),pet=petPose(cat,offering?Infinity:clock-petAt,m.reduced);
    const v=chapter>=3?motion(m.age,m.reduced):0;
    const hiding=chapter===4&&slot===3&&v>0?trellisPose(cat,m.age,v):undefined;
    const target=chapter===3?[124,198,162,135]:chapter===4?[120,181,207,hiding?.x??198]:chapter===5?[159,167,204,217]:[175,118,198,216];
    const dx=(target[slot]-198||0)*v;
    const rest=firstRoom?(basketProgress()||idle.basket):0;
    const center=hasBasket?basketPosition(rest):desk?198+39*lampProgress()*(1-pencil.approach)-64*pencil.approach:!placed?180:firstRoom?202:198;
    const lookAt=slot>=0&&slot<4?target[slot]:198;
    const poseX=center+dx;
    // Silver's action painting already carries a star. Show it only on contact.
    const catching=cat===6&&play?.step===playSteps[cat]&&!m.reduced;
    const petAge=clock-petAt-(catching?catchMs:0);
    const belly=cat===4&&play?.step===1;
    const asleep=cat===7&&play?.step===playSteps[cat];
    const playing=!!play?.step;
    const waiting=cat===6&&play&&play.step<playSteps[cat];
    const acting=!waiting&&!offering&&petAge>=0&&(belly||petAge<(asleep?540:1680))&&!!host.art.actions&&(!rest||rest===1);
    const size=rest?99:!placed?184:hasBasket||desk?128:142;
    if(countMemories(progress.memories,cat)===3)cushion(ctx,cat,hasBasket?218:desk||placed?198:180,252,hasBasket?.9:1);
    contact(ctx,poseX,248-rest*4,rest?39:54,11);
    if(acting){
      const t=belly?Math.min(.48,petAge/1040):petAge/1680;
      const reach=playing&&!m.reduced?Math.sin(Math.PI*t):0;
      const side=play?.step===2?-1:1;
      const shift=(cat===2?side*41:cat===3?-20*side:cat===1?12*side:0)*reach;
      const jump=playing&&cat===6?18*reach:0;
      actionCat(ctx,cast,cat,{x:center-size/2+shift,y:(rest?238:250)-size-jump,w:size,h:size},t,m.reduced,playing&&cat===2&&side<0?.1:.65);
      if(hasBasket&&atlas)paintSleepBasketFront(ctx,atlas);
    }else{
      const track=chapter===6&&[0,2,3].includes(slot)||chapter===4&&slot===2;
      const chasing=chapter===3&&slot===2;
      const leap=chasing?Math.sin(v*Math.PI)*22:0;
      const focus=watchLight(cat,quiet,m.reduced||idle.busy||playing||offering||rest>0||!!v||!!pose.gaze||!!sniff.reach||!!pencil.approach);
      const side=cat===4?-1:1;
      ctx.save();
      idle.move(ctx);
      ctx.translate(198+dx+pet.x,250+pet.y-leap);
      if(focus){
        ctx.rotate(-side*.077*focus.lean);
        ctx.scale(1+.026*focus.dip,1+.05*focus.lean-.06*focus.dip);
      }
      ctx.rotate(pet.angle+(track?-.14:.035)*v);
      // 探头时始终朝向藤架，团团的原画已朝左。
      const faceLeft=hiding?cat!==4:lookAt<173&&!(chapter===6&&slot===0);
      const turn=chasing?yarnX(chapter,v)<poseX:v>.18&&faceLeft;
      const scale=pet.size*(hiding?.scale??1);
      ctx.scale((turn?-1:1)*scale,scale*(hiding?.rise??(1+(track?.07:-.06)*v)));
      ctx.translate(-198,-250);
      const stillFor=clock-Math.max(petAt,basketAt??0,chimeAt??0,sniffAt??0,pencilAt??0);
      const lid=asleep?1:m.reduced||pose.gaze||sniff.reach||pencil.approach||v||rest>0&&rest<1?0:Math.max(idle.lid,blink(cat,stillFor,rest===1));
      if(desk)paintDeskCompanion(ctx,cast,cat,pencil.approach,pencil.reach,lampProgress(),lid);
      else paintWindowCompanion(ctx,cast,cat,hasBasket,rest,pose.gaze,sniff.reach,sniff.dip,firstRoom,!placed,hasBasket&&placed===4,lid);
      ctx.restore();
      if(focus)mote(ctx,center+side*(size*.46+19-17*focus.lift),234-size*(.28+.47*focus.lift)-26*focus.t,focus.lift);
    }
    if(!firstRoom&&laterAtlas){
      paintRoomDecor(ctx,laterAtlas,chapter,placed,true,hangerTop,pencil,m);
      afterProps(ctx,chapter,m);
    }
    if(hasTeaNote())teaNote(ctx,m);
    if(!play)petDetail(ctx,cat,petAge,poseX+45,rest?164:124,m.reduced);
    if(!play&&petAge>=0)flourish(ctx,dressed(progress.wardrobe,cat),poseX,248,139,petAge,m.reduced);
    if(atlas&&chapter===1&&placed>=2)paintWindowFlowerpot(ctx,atlas,sniff.lean-.18*sniff.reach,sniff.scent);
    if(atlas&&firstRoom&&placed>=1)paintWindowCurtain(ctx,atlas,host.art.windowPair,layout.curtain);
    idle.foreground(ctx);
    ctx.restore();
    return {x,y,scale,visitor,center:hiding?Math.max(162,poseX):center,...layout};
  }
  let homeProgress='';
  function home(){
    const active=!!game && game.state.phase!=='won';
    const level=active?levelForRun(game!.state)!:getLevel(String(suggestedLevel()))!;
    const margin=Math.round(width*.068);
    const primaryY=height-bottom-114, navY=height-bottom-48;
    const titleWidth=Math.min(width*.79,352,(height-top-bottom)*.49);
    const titleY=top+Math.max(40+titleWidth*.17,Math.min(99,height*.115)+Math.max(0,(350-width)*.28));
    drawCourtyard('home',level.chapter);
    coverWordmark(ctx,host.art,width/2,titleY,titleWidth);
    const span=width-margin*2,third=span/3;
    for(const [i,[id,label]] of [['cats',words.cats],['room','猫屋'],['levels',words.levels]].entries()){
      const x=margin+i*third;
      coverText(ctx,label,x+third/2,navY+22,16);
      controls.push({id,label,x,y:navY,w:third,h:44});
    }
    const settingsX=width-margin-48;
    coverText(ctx,words.settings,settingsX+24,top+12,15);
    controls.push({id:'settings',label:words.settings,x:settingsX,y:top,w:48,h:44});
    controls.push(scenes.wishTag(ctx,progress.wishes,settingsX-104,top-5));
    const rescue=level.stages[0].goal?.theme==='rescue';
    const reward=rescue?undefined:nextMilestone(level.number,totalCleared(progress.growth),progress.owned);
    const infoY=Math.min(primaryY-32,height*.787);
    const cardsEnd=infoY-(reward?15:0);
    const wordmark=host.art.courtyardWordmark;
    const titleBottom=titleY+titleWidth*(wordmark?wordmark.height/wordmark.width:267/700)/2;
    const sill=Math.min(height*.615,cardsEnd-width*.25);
    controls.push(scenes.bondTag(ctx,partners[progress.companion],margin-6,top-5,!progress.companion&&!!progress.pawPrint,settingsX-104-margin));
    const cat=progress.companion;
    if(greeted!==cat){helloAt=-Infinity;greeted=cat;}
    if(partners[cat].tier>=2&&helloAt<0&&(cat?host.art.courtyardCats:host.art.courtyardOrange))helloAt=clock;
    const today=growthToday(),day=today.day;
    const asleep=missesYou(progress,day);
    const wake=reunion?.cat===cat&&reunion.day===day&&reunion.at===petAt&&clock-petAt<2500;
    const mood=wake?catNames[cat]+waking[cat]:clock-petAt<2200?touchLine(progress.yard,cat,6):'';
    coverCompanion(ctx,cast,cat,width,titleBottom+6,sill,cardsEnd,clock-petAt,progress.reducedMotion,clock,clock-helloAt,asleep?Infinity:wake?clock-petAt:undefined);
    const visitor=windowsill(ctx,cast,progress.yard,cat,progress.owned,reached(progress.growth),day,
      width,titleBottom+5,sill,clock,clock-petAt,progress.reducedMotion);
    if(!wake&&!progress.companion)petDetail(ctx,0,clock-petAt,width*.73,height*.41,progress.reducedMotion);
    controls.push({id:'pet',label:(asleep?'轻轻叫醒':'摸摸')+catNames[cat]+(visitor!==undefined?'，'+catNames[visitor]+'来串门':''),x:width*.07,y:titleBottom+6,w:width*.88,h:sill-titleBottom});
    if(sill-titleBottom>70){
      const y=titleBottom+5;
      const invite=(id:string,cue:string,x:number)=>{
        const w=cue.length*13+33;
        courtyardPanel(ctx,{x,y:y+6,w,h:30},today.dailyLevels.length||id==='patio'?'selected':'tool');
        text(ctx,cue+' ›',x+w/2,y+21,13,courtyardInk.cream,'center',650);
        controls.push({id,label:id==='wish-day'?catNames[cat]+'，'+cue+'，猫咪的一天':cue,x,y,w,h:44});
      };
      const pending=ready(progress.yard,today.day)?progress.yard!.task:
        progress.wishes?.played===progress.yard?.pageDay&&!!progress.wishes?.played?undefined:surprise(progress.yard,today.day);
      if(pending)invite('patio',corners[pending.slot][3],margin);
      else if(progress.growth.cleared&&progress.wishes?.played!==today.day)
        invite('wish-day',dayChapter(progress.yard?.chapters??0,progress.yard?.pageDay===today.day).title,margin);
      if(!active&&canWarmUp(progress,today.day))invite('warmup','先热热手',width-margin-85);
    }
    const chapterX=reward?width*.31:width/2,caption=rescue?'营救小猫':'第 '+level.number+' 关';
    const chain=progress.growth.streak?.current??0;
    const winTag=chain>=3?chain+'连胜':'';
    const after=!active&&reached(progress.growth)===lastStop;
    const skyHint=after?'星河漫游 · '+scrollNames[skyMotif(progress.sky)]+' '+((progress.sky?.lights??0)%3)+'/3':'';
    homeProgress=[caption,after?skyHint:reward?.when,!after&&reward?.label,winTag,mood].filter(Boolean).join('，');
    if(mood){
      coverText(ctx,mood,width/2,infoY,Math.min(16,(width-44)/mood.length));
    }else{
      if(reward){
        const shade=ctx.createLinearGradient(0,infoY-29,0,infoY+32);
        shade.addColorStop(0,'#16121e00');shade.addColorStop(.5,'#16121ebd');shade.addColorStop(1,'#16121e00');
        ctx.fillStyle=shade;ctx.fillRect(0,infoY-29,width,61);
        const seam=width*.506;
        ctx.fillStyle='#f5ca7b88';ctx.fillRect(seam,infoY-14,1,28);
        glint(ctx,seam,infoY,3.2);
        milestoneIcon(ctx,host.art,reward,seam+26,infoY,30);
        const hint=after?'星河漫游  '+((progress.sky?.lights??0)%3)+'/3':reward.when+(winTag?'   '+winTag:'');
        text(ctx,hint,seam+49,infoY-9,width<350&&hint.length>10?10:12,courtyardInk.gold,'left',600);
        text(ctx,after?scrollNames[skyMotif(progress.sky)]:reward.label,seam+49,infoY+8,15,courtyardInk.cream,'left',700);
      }
      if(!reward&&level.number<=reached(progress.growth)&&!active)coverText(ctx,after?skyHint:pick('main').reason,width/2,infoY-29,13);
      if(!reward&&winTag)coverText(ctx,winTag,width*.82,infoY-3,14);
      coverText(ctx,caption,chapterX,infoY-3,23);
      const steps=rescue?level.stages[0].goal!.tiles.length:level.number>140?stationSize:level.number>132?8:12;
      const gap=reward?2:4,unit=reward?Math.min(9,(width*.32-gap*(steps-1))/steps):14,track=unit*steps+gap*(steps-1);
      const journeyIndex=level.number-73;
      const filled=rescue?level.stages[0].goal!.tiles.filter((_,i)=>(game!.state.goalMask??0)&1<<i).length:
        level.number>140?Math.max(0,Math.min(stationSize,reached(progress.growth)-firstStop(stationIndex(level.number))+1)):
        Math.max(0,Math.min(12,level.number>72?
        (progress.growth.journeyCleared??0)-Math.floor(journeyIndex/12)*12:
        progress.growth.cleared-(level.chapter-1)*12));
      for(let i=0;i<steps;i++){
        ctx.fillStyle=i<filled?courtyardInk.gold:i===(level.number-1)%(level.number>140?stationSize:12)?'#fcae74':'#f0d2a552';
        ctx.fillRect(chapterX-track/2+i*(unit+gap),infoY+14,unit,3);
      }
    }
    const startLabel=active?words.resume:reached(progress.growth)===lastStop?'今日重温':words.start;
    const startRect={x:margin,y:primaryY,w:span,h:54};
    coverButton(ctx,host.art.homeInk,startRect,startLabel,active?1:startLabel===words.start?0:2);
    controls.push({id:'start',label:startLabel,...startRect});
  }
  function boardLayout() {
    const state=game!.state,{rows,cols}=state.board;
    // 首盘四周各有一格空白。只收紧取景，外圈通路、存档牌位与消牌后的画幅不变。
    const first=state.levelId==='1'&&state.board.layout?.length===8;
    const insetX=first ? .75 : 0,insetY=first ? .5 : 0;
    const viewCols=cols-2*insetX,viewRows=rows-2*insetY;
    const cell=Math.max(44,Math.min(first?80:56,Math.floor((width-48)/viewCols),Math.floor((height-top-bottom-193)/viewRows)));
    const w=cell*viewCols,h=cell*viewRows;
    const minimumY=top+(height<650?94:105),maximumBottom=height-bottom-(height<650?72:107);
    const level=levelForRun(state)!;
    const caption=height<650&&(toolsInRun(level,state)||level.stages[state.stageIndex].goal||pawTask(level)||postalRoute(level.number)||landmarkAt(level.number)||outingAt(level.number)||eveningAt(level.number,state)>=0);
    // Reserve a full line between the tray and the buttons, even below a WeChat capsule.
    const latestY=height-bottom-(height<650?98:114)-h;
    const compact=minimumY>latestY;
    // 八排牌在 480 高的窗口里仍要各占 44，底排和道具行之间留出托盘边。
    const tight=height-top-bottom-h<61+46+14;
    const y=tight?top+44:compact?Math.max(top+61,latestY):
      Math.min(latestY,Math.max(minimumY,(minimumY+maximumBottom-h)/2-(caption?14:0)));
    // Tall insets or a short WebView can leave less than a line below an eight-row tray.
    const footer=height-bottom-(height<650?52:67);
    const insetLabel=footer-y-h<39;
    const x=(width-w)/2;
    return {x,y,w,h,cell,rows,cols,originX:x-insetX*cell,originY:y-insetY*cell,compact,tight,insetLabel,footer:insetLabel?height-bottom-46:footer};
  }
  function boardPoint(index:number,r:ReturnType<typeof boardLayout>){
    const p=game!.state.board.layout?.[index];
    return {x:r.originX+((p?.x??index%r.cols)+.5)*r.cell,y:r.originY+((p?.y??Math.floor(index/r.cols))+.5)*r.cell};
  }
  function path(result:ActionResult,r:ReturnType<typeof boardLayout>,hint=false,combo=0,t=0){
    if(!result.path)return;
    const points=result.path.points.map(p=>({
      x:Math.max(r.x-10,Math.min(r.x+r.w+10,r.originX+(p.col+.5)*r.cell)),
      y:Math.max(r.y-10,Math.min(r.y+r.h+10,r.originY+(p.row+.5)*r.cell)),
    }));
    if(hint&&points.length>1){
      const moveEndpoint=(end:typeof points[number],next:typeof points[number],limit:number)=>{
        const dx=next.x-end.x,dy=next.y-end.y,length=Math.hypot(dx,dy);
        if(!length)return;
        const shift=Math.min(r.cell*.48,Math.max(0,(length-4)*limit));
        end.x+=dx*shift/length;end.y+=dy*shift/length;
      };
      const last=points.length-1;
      const firstNeighbor={...points[1]},lastNeighbor={...points[last-1]};
      const limit=last===1?.5:1;
      moveEndpoint(points[0],firstNeighbor,limit);
      moveEndpoint(points[last],lastNeighbor,limit);
    }
    if(!hint)return feel.link(ctx,host.art,result.cat!,points,r,combo,t,progress.reducedMotion,game!.state.selected!==null||pointers.size>0);
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
    ctx.setLineDash([5,4]);
    ctx.strokeStyle='#291e17cc';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=threadColor;ctx.lineWidth=2;ctx.stroke();
    if(!progress.reducedMotion){
      if(game!.state.selected===result.b)points.reverse();
      let length=0;
      for(let i=1;i<points.length;i++)length+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);
      const phase=(clock-(game!.state.selected===null?0:pressedAt))%1300;
      if(length>16&&phase<1000)runner(ctx,points,phase/1000,0,length);
    }
    ctx.restore();
  }
  function lessonFor(level:LevelDefinition,state:RunState){
    if(!level.tutorial||state.phase!=='playing'||effect||coverNoticeUntil>clock)return;
    const {board,selected}=state;
    const closing=level.number===1&&(game!.rush?.until??0)>state.elapsedMs&&tileCount(board)<=4;
    if(lessonSeen&&!closing)return;
    // 第一次按牌就换到玩家的路线。只有盘面变动才重新寻路。
    const pairs=currentPairs(state);
    const touches=(p:LegalPair)=>selected===null||p.a===selected||p.b===selected;
    const pair=pairs.find(p=>touches(p)&&(closing||teachesRoute(p.path,board,level.tutorial)))??
      (selected!==null?pairs.find(touches):undefined);
    if(!pair)return selected===null?undefined:{label:'这张暂时连不上，换一张试试'};
    const label=selected!==null?'再点另一张金边牌':closing?'沿虚线连起两张猫牌':
      level.tutorial==='straight'?words.lessonStraight:level.tutorial==='bend'?words.lessonBend:words.lessonOutside;
    return {pair,label};
  }
  function showEvening(k:number,s:RunState){
    return !s.continued&&handCount(s)<=eveningLimit(k,s)+1&&
      (!skilled(levelForRun(s)!,s)||clock-sceneStepAt<2100);
  }
  function relayCountdown(s:RunState){
    if(!s.relay||s.lastMatchAt===null||toolAim||effect)return 0;
    if(relayHeld(s))return -1;
    const ms=COMBO_WINDOW_MS-(s.elapsedMs-s.lastMatchAt);
    return ms>2000?0:Math.max(1,Math.ceil(ms/1000));
  }
  function trialTip(s:RunState){
    const id=s.companionAtStart;
    if(id===undefined||!partners[id].ready||partners[id].tier===10||s.levelId!==travelId(trials[id]))return;
    if(s.toolUsed||s.continued)return '试炼需全程不用道具、不续玩';
    if(s.talent&&s.fullHit)return '试炼达成，清盘就能毕业';
    if(progress.companion!==id)return '换回'+catNames[id]+'继续试炼';
    if(s.talent)return '试炼还差一次完整必杀消牌';
    return (s.fullHit||s.phase==='won'?'试炼还差 · ':'试炼 · ')+quests[id]+(s.fullHit?'':'＋完整必杀');
  }
  function boardFeedback(bellCat:CatId|undefined,goal?:StageGoal) {
    if(game?.state.phase==='reshuffling')return words.shuffle;
    const puzzle=puzzleInfo();
    if(coverNoticeUntil>clock){
      if(lockedSlot>=0)return puzzle?.help;
      return blockers?.size?'这张被压着，箭头标出上层牌':'这张猫片还被压着';
    }
    if(toolAim){
      if(toolAim.pivot===undefined)return toolAim.kind==='bomb'?'点选中心，优先拆开盖牌':'点一张猫牌，清除所有层的同款';
      if(!toolAim.tiles.length)return '这片没有成对的猫牌，换个位置';
      const prefix=toolAim.kind==='bomb'?'':catNames[game!.state.board.cells[toolAim.pivot]!]+' · ';
      if(goal?.kind==='dismantle'){
        const stars=goal.tiles.filter((tile,i)=>!((game!.state.goalMask??0)&(1<<i))&&toolAim!.tiles.includes(tile)).length;
        return '清除 '+toolAim.tiles.length+' 张 · 含 '+stars+' 张星牌';
      }
      return prefix+'清除 '+toolAim.tiles.length+' 张 · '+(toolAim.shuffles?'随后重排':'揭开 '+toolAim.reveals+' 张');
    }
    if(effect?.result.kind==='blocked')return words.blocked;
    if(!effect&&strikeCaption)return strikeCaption.text;
    if(effect?.result.kind==='hint'&&game){
      const {a,b,hintCraft}=effect.result,{state}=game,layout=state.board.layout;
      if(state.selected===a||state.selected===b)return '再点另一张金边牌';
      if(clock<=effect.until){
        if(effect.redirected)return '先换一对，沿虚线连两张金边牌';
        if(hintCraft)return craftTip(craftFor(levelForRun(state)!,state),state.craft?.marks??0,hintCraft,catNames);
        if(layout&&(layout[a!].z>0||layout[b!].z>0))return '沿虚线连，高层能跨过低层的牌';
      }
      if((game.rush?.until??0)>state.elapsedMs)return '金边这对留给你';
    }
    if(goal&&game&&game.state.selected!==null){
      const cue=objectiveFor(goal,levelForRun(game.state)!,game.state).onPick.get(game.state.selected);
      if(cue)return cue;
    }
    if(goal&&(effect?.result.goalAdvanced||clock<goalUntil)){
      const mask=game!.state.goalMask??0;
      if(mask===(1<<goal.tiles.length)-1)return copyForGoal(goal).done+'，继续清盘';
      if(goal.theme==='rescue')return '解开红结啦，再帮它一把';
      if(goal.theme==='lamp')return '找到台灯部件了';
      if(goal.theme==='nap')return '醒了一只，再找一只月牙猫';
      return goal.kind==='reveal'?'找到纽扣了':goal.kind==='collect'?'收下茶笺了':'收下星牌了';
    }
    if(effect?.result.kind==='tool'){
      const {removed,revealed}=effect.result;
      return '已清除 '+removed?.length+' 张'+(revealed?.length?' · 揭开 '+revealed.length+' 张':'');
    }
    if(puzzle){
      if(reveal)for(const edge of revealedAt.values())if(edge.release)return puzzle.notice;
      if(goal?.theme==='rescue'&&!game!.state.matchCount){
        const kind=game!.state.board.puzzle!.kind;
        return (kind==='sleep'?'消音符叫醒猫':kind==='yarn'?'先消两个线头':'按顺序配钥匙')+'，配完红结救出小猫';
      }
      if(puzzle.help&&game!.state.board.puzzle?.kind==='bag'&&game!.state.selected!==null&&puzzle.marks.has(game!.state.selected))return '找到'+catNames[game!.state.board.cells[game!.state.selected]!]+ '了，连一张同款';
      if(puzzle.help)return puzzle.help;
    }
    if(game?.state.levelId==='7'&&game.state.board.layout){
      if(sunnyWindow(game.state)&&clock-sunAt<1650)return '阳光照进来啦，'+catNames[progress.companion]+'来晒爪子';
      if(!sunnyWindow(game.state)&&viewFor(game.state).coveredCount>=4&&!reveal)return game.state.selected!==null&&game.state.board.layout[game.state.selected].z>0?
        '连两张盖牌，试试一次揭开 4 张':'试试一次揭开 4 张，让阳光照进来';
    }
    const run=game?.state;
    if(run?.precision&&run.motif===undefined&&!progress.records[run.levelId]?.flawless&&!trialTip(run)&&
       run.phase==='playing'&&!effect&&run.selected===null&&
       (!run.matchCount||run.precision.row>=2&&run.precision.row<=sealTarget(levelForRun(run)!.number))){
      const step=sealStep(run,levelForRun(run)!.number);
      if(step)return step;
    }
    if(run?.motif!==undefined&&clock<paintUntil&&!effect)return stitchTitle(run)+' · 画成了，清盘收好';
    if(retryLayers&&run?.phase==='playing'&&run.matchCount<8&&!effect&&run.selected===null&&run.matchCount%3===0)
      return '先拆压住多张的牌，揭得越多越好找';
    if(run?.motif!==undefined&&!effect&&run.phase==='playing'&&!woven(run)&&
      (!run.matchCount||run.matchCount%3!==0||run.thread))return stitchTitle(run)+' · '+(run.matchCount||stargazing(run)?stitchHint(run):'连四手，先'+nextStroke(run));
    if(run&&run.phase==='playing'&&!effect&&(run.shortVisit||run.levelId.startsWith('trip-'))){
      const n=levelForRun(run)!.number,route=postalRoute(n);
      if(route&&(run.post!==route.steps||clock-postAt<1650))return postHint(route,run,currentPairs(run));
      const place=landmarkAt(n);
      if(place)return landmarkHint(place,run,currentPairs(run));
      if(n>140&&n%5===0){const cue=waypointHint(n,run,currentPairs(run));if(cue)return cue;}
      const k=eveningAt(n,run);
      if(k>=0&&showEvening(k,run))return eveningHint(k,run);
      const outing=outingAt(n);
      if(outing){
        const cue=outingHint(n,run,viewFor(run).outingStep??=outingStep(outing,run));
        if(cue)return cue;
      }
    }
    if(clock-relayExpiredAt<900&&!effect&&bellCat===undefined)return '接力时间到，继续配对';
    if(run?.relay&&bellCat===undefined&&!goal&&run.selected!==null&&run.relay.tiles.includes(run.selected))
      return relayHeld(run)?'接上仍加 '+relayBonus(run.relay.chain+1)+' 分':'找能连的绿角牌，接力 +'+relayBonus(run.relay.chain+1);
    if(reveal && game!.state.phase==='playing'){
      if(run?.relay&&!relayHit&&run.matchCount<=3&&!goal&&bellCat===undefined&&!progress.reducedMotion&&reveal.count<5)
        return '揭开 '+reveal.count+' 张 · 连上绿角牌加分';
      return (progress.reducedMotion?'揭开 ':reveal.count>=8?'一口气揭开 ':reveal.count>=5?'漂亮！揭开 ':'揭开 ')+reveal.count+' 张猫片';
    }
    // The first two lifts on level 4 can both fill the caption with a big reveal.
    if(run?.levelId==='4'&&run.relay&&!run.relayPoints&&run.selected===null&&!effect)
      return relayCountdown(run)?'下一对带上绿角牌，加 '+relayBonus(1)+' 分':
        '绿角牌限时 '+COMBO_WINDOW_MS/1000+' 秒，接上加 '+relayBonus(1)+' 分';
    if(bellCat!==undefined&&run)return viewFor(run).bell??=bellFeedback(bellCat,run.board);
    if(run)return trialTip(run);
  }

  function drawGame(){
    if(!game)return;const state=game.state,level=levelForRun(state)!;
    drawCourtyard('game',level.chapter);
    const blocked=effect?.result.kind==='blocked';
    const layout=state.board.layout,layered=!!(layout||state.board.hidden);
    const covered=state.selected===null?undefined:state.board.hidden?.[state.selected];
    const below=covered?.length?covered[covered.length-1]:undefined;
    const currentStage=level.stages[state.stageIndex],{bellCat,goal}=currentStage,goalMask=state.goalMask??0;
    const objective=goal&&objectiveFor(goal,level,state);
    const r=boardLayout(),statsY=top+(r.tight?20:r.insetLabel?26:r.compact?34:70),titleY=top+(r.tight?7:r.insetLabel?9:12);
    const puzzle=puzzleInfo(),focus=coverNoticeUntil>clock?puzzle?.marks.get(lockedSlot):undefined;
    const craft=craftFor(level,state),crafted=completed(craft,state.craft?.marks??0);
    const ringing=bellCat!==undefined&&clock<goalUntil;
    const titleInk=ringing?courtyardInk.gold:courtyardInk.cream;
    const mail=postalRoute(level.number),place=landmarkAt(level.number);
    const outing=outingAt(level.number),evening=eveningAt(level.number,state);
    const title=evening>=0?eveningTitle(evening,state):outing?outingTitles[outing]:place?.slot?place.name+' · '+landmarkAction(place,0):mail?(mail.steps===3?'猫咪送信':'带回信'):craft?craftNames[craft]:objective?.copy.title??puzzle?.title??(bellCat===undefined?(currentStage.label??level.label):
      ringing?'风铃找回来了':state.board.cells.includes(bellCat)?'找风铃':'收好猫片');
    const rescue=goal?.theme==='rescue';
    if(r.compact&&rescue)scenes.kitten(ctx,cast,level.chapter,93,titleY,23,goal,goalMask);
    if(r.compact)text(ctx,rescue?title:'第 '+level.number+' 关 · '+title,18,titleY,r.tight?14:15,titleInk,'left',750);
    else{
      text(ctx,rescue?level.label:(level.number>140?(title===level.label?'远行篇':level.label):sceneNames[level.chapter-1])+'  ·  第 '+level.number+' 关',20,top+15,12,courtyardInk.gold,'left',650);
      text(ctx,title,20,top+45,23,titleInk,'left',750);
      const sealX=26+title.length*23;
      if(sealX+17<width-124){
        if(ringing){
          const t=(goalUntil-clock)/goalHoldMs;
          ctx.save();ctx.translate(sealX+8,top+34);
          halo(ctx,0,11,20);
          if(!progress.reducedMotion)ctx.rotate(Math.sin((1-t)*Math.PI*5)*.55*t);
          bellSeal(ctx,-7.5,4);ctx.restore();
        }else if(bellCat!==undefined&&state.board.cells.includes(bellCat))bellSeal(ctx,sealX,top+38);
        else if(rescue)scenes.kitten(ctx,cast,level.chapter,sealX+17,top+39,39,goal,goalMask);
        else if(goal&&!puzzle&&goalMask!==(1<<goal.tiles.length)-1)
          goalSeal(ctx,sealX,top+38,goal.kind,false,goal.theme,goal.tiles.findIndex((_,i)=>!(goalMask&(1<<i))));
      }
    }
    // Keep the pause bars the same size across platform fonts.
    const pauseX=width-(r.compact?30:33),pauseY=r.compact?titleY:top+26;
    ctx.fillStyle=courtyardInk.cream;
    ctx.fillRect(pauseX-5,pauseY-7,3,14);
    ctx.fillRect(pauseX+2,pauseY-7,3,14);
    controls.push({id:'pause',label:'暂停游戏',x:pauseX-22,y:top+(r.compact?0:4),w:44,h:44});
    const remaining=state.remainingMs===null?null:Math.max(0,Math.ceil(state.remainingMs/1000));
    const time=remaining===null?words.slow:String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
    const hot=!!game.rush&&game.rush.until>state.elapsedMs;
    const timeColor=hot?'#86f4ee':remaining!==null&&remaining<30?courtyardInk.alert:courtyardInk.cream;
    text(ctx,time,width-93,r.compact?titleY:top+24,r.tight?14:r.compact?16:remaining===null?15:22,timeColor,'center',750);
    const ratio=state.remainingMs===null?1:Math.min(1,state.remainingMs/level.timeLimitMs!);
    if(remaining!==null&&!r.compact){
      ctx.fillStyle='#dec69750';ctx.fillRect(width-122,top+44,58,3);
      ctx.fillStyle=timeColor;ctx.fillRect(width-122,top+44,58*ratio,3);
    }
    const view=viewFor(state);
    if(layout&&!view.faces){
      // Only removals or a new deal can change these labels and cover relationships.
      const pendingGoals=goal?.tiles.filter((_,i)=>!(goalMask&(1<<i)))??[];
      const targets=bellCat===undefined?pendingGoals:state.board.cells.flatMap((c,i)=>c===bellCat?[i]:[]);
      view.faces=layout.map((position,i)=>{
        const value=state.board.cells[i],exposed=isExposed(state.board,i),isGoal=pendingGoals.includes(i);
        if(value!==null&&!exposed)view.coveredCount++;
        const coversGoal=exposed&&targets.some(id=>{
          const lower=layout[id];
          return position.z>lower.z&&Math.abs(position.x-lower.x)<1&&Math.abs(position.y-lower.y)<1;
        });
        const mark=puzzle?.marks.get(i);
        const label=value===null?'':(mark?.kind==='bag'?'纸袋':catNames[value]+(mark?'，'+mark.name:''))+(value===bellCat?'，有铃印':isGoal?'，目标'+objective!.copy.marker:'')+
          '，第'+(position.z+1)+'层，第'+(position.y+1)+'行第'+(position.x+1)+'列'+(exposed?'':mark?.locked?'，未解开':'，被压住');
        const corner=rescue&&isGoal&&mark?.locked?{x:0,y:0}:isGoal||value===bellCat?sealCorner(state.board,i):undefined;
        return {id:'tile-'+i,label,exposed,corner,coversGoal,mark};
      });
    }
    const {faces=[],coveredCount}=view;
    // 按住一张牌时，花花和必杀提示共用同一对牌的揭牌预览。
    function countReveals(pair:LegalPair){
      const memo=view.reveals??=new Map<LegalPair,number>();
      const known=memo.get(pair);
      if(known!==undefined)return known;
      const count=previewPair(view.board,pair).revealed.length;
      memo.set(pair,count);
      return count;
    }
    const lesson=lessonFor(level,state);
    const message=boardFeedback(bellCat,goal);
    const feedback=ringing&&message===view.bell?'清完这盘，去窗边挂风铃':message??(below!==undefined?'下面是'+catNames[below]:null);
    const remainingTiles=tileCount(state.board);
    const finalPairs=remainingTiles<=10&&state.matchCount>0&&level.stages.length===1;
    const remainingText=r.compact?'剩'+(finalPairs?remainingTiles/2+'对':remainingTiles+'张'):
      finalPairs?'还剩 '+remainingTiles/2+' 对':'剩 '+remainingTiles+' 张';
    text(ctx,remainingText,r.compact?12:18,statsY,12,finalPairs?courtyardInk.gold:courtyardInk.dim,'left',600);
    const chain=state.combo>=3&&state.lastMatchAt!==null?1-(state.elapsedMs-state.lastMatchAt)/COMBO_WINDOW_MS:0;
    const task=pawTask(level),hint=pawHint(level,state,remainingTiles);
    const roomForRibbon=r.y-trayMargin-statsY>=58;
    const rush=game.rush,rules=rushRules(level,rush?.rounds),guide=level.number===1;
    const spent=!!rush&&((rush.rounds??0)>=RUSH_ROUNDS||(rush.total??0)>=rules.limit);
    // Even the maximum possible charge may not cover the protected endgame.
    const handsLeft=Math.max(0,(remainingTiles-rules.finish)/2-1);
    const bonus=Math.min(handsLeft,Math.floor(coveredCount/3));
    const grace=lastChance(state)&&remainingTiles>=10&&(rush?.total??0)<rules.limit
      ?rush!.until+EXTRA_POUNCE_MS-state.elapsedMs:0;
    const closing=!hot&&!grace&&(spent||remainingTiles<=rules.finish||
      !!rush?.rounds&&rush.charge+handsLeft*rules.perMatch+bonus<rules.charge);
    const age=strike?clock-strike.at:Infinity;
    const born=rush?.cap?rush.cap-RUSH_START_MS:Infinity;
    const elapsed=state.elapsedMs-born;
    // A late catch happens after the freeze. Don't start another lap or relight the board.
    const late=celebration?.blast==='late';
    const end=rush?Math.max(rush.until-born,strike?elapsed-age+returnAt:0,
      celebration?.blast&&!late?elapsed+600-(clock-celebration.at):0):0;
    const dash=!!rush?.cap&&elapsed>=0&&elapsed<end+430&&!progress.reducedMotion&&!toolAim&&state.phase==='playing';
    const footer=r.footer,trayBottom=r.y+r.h+trayMargin;
    const craftAge=clock-craftAt;
    const show=crafted&&craftAge<craftDuration&&!progress.reducedMotion&&!toolAim&&state.phase==='playing'?craftPair:undefined;
    const duet=show&&!dash&&!effect&&coverNoticeUntil<=clock&&!grace&&rush?.guard!=='ready'&&clock-guardAt>=1250&&!celebration?.blast;
    // The cat's ears and raised tail need 65 px above the board on a turn.
    const narrow=r.y-statsY<114;
    const railY=roomForRibbon?r.y-(dash&&!narrow?84:44):0;
    if(dash){
      ctx.save();ctx.fillStyle='#100919';ctx.globalAlpha=(.17+.24*Math.max(0,1-elapsed/400))*Math.min(1,(end+430-elapsed)/430);
      ctx.fillRect(0,statsY+10,width,height-statsY);ctx.restore();
    }
    const sunny=sunnyWindow(state);
    const sunTask=level.number===7&&layout&&(sunny||coveredCount>=4);
    const inScore=chain>0&&!roomForRibbon&&(mail||outing||craft||sunTask||(task&&!(task==='combo'&&!state.paw))||objective||puzzle||level.stages.length>1);
    const score=inScore?state.combo+(r.compact?'连 ':'连 · ')+state.score:r.compact?state.score+' 分':words.score+' '+state.score;
    const mini=rush&&!roomForRibbon;
    const since=state.lastMatchAt===null?Infinity:state.elapsedMs-state.lastMatchAt;
    const relay=since<1150?relayHit:0,bloom=clock-bloomAt;
    const armed=!!rush?.skill&&rush.skill===rules.skill;
    const charging=!!rush&&rules.skill>0&&!closing&&!hot&&!grace&&rush.guard!=='ready';
    const split=charging&&roomForRibbon;
    const half=!!((rush?.petals??0)%2)&&!armed;
    const skillLabel=armed?'必杀已满':'必杀 '+((rush?.skill??0)+(half?.5:0))+'/'+rules.skill;
    const gain=charging&&skillSource&&since<1350?skillSource+' +1':'';
    const miniSkill=mini&&charging&&!relay&&rush.skill&&(since<3000||armed);
    const countdown=relayCountdown(state);
    const compactLabel=relay&&(mini||hot||finalPairs||split)?'接力 +'+relayBonus(relay):
      mini?rush.guard==='ready'?'护连爪':grace?'补扑 · 1 对':hot?'双倍 · '+Math.ceil((rush.until-state.elapsedMs)/1000)+'秒':
      closing?state.score+'分':miniSkill?gain?skillSource+'蓄力+1':skillLabel:'暴走 '+rush.charge+'/'+rules.charge:score;
    if(mini&&state.combo>=2)feel.compactCombo(ctx,statsY,state.combo,r.compact,r.tight,bloom<760);
    const statX=width-(r.compact?56:20);
    if(countdown)feel.relayClock(ctx,statX,statsY,countdown,r.tight);
    else text(ctx,compactLabel,statX,statsY,12,miniSkill?'#98ffe0':mini||inScore?courtyardInk.gold:courtyardInk.dim,'right',inScore?700:500);
    if(!rush&&chain>0&&roomForRibbon){
      const bounce=celebration&&!progress.reducedMotion?hop(clock-celebration.at,5):0;
      ribbon(ctx,host.art,progress.companion,width/2,r.y-trayMargin-28,state.combo,chain,progress.reducedMotion,bounce);
    }else if(!rush&&chain>0&&!inScore&&(!task||state.paw))streak(ctx,width/2-(r.compact?21:0),statsY,state.combo,chain,progress.reducedMotion);
    if(evening>=0)eveningMeter(ctx,cast,evening,state,width/2-(r.compact?16:0),statsY-(width<340?3:0),r.compact||width<340,progress.reducedMotion,clock-sceneStepAt);
    else if(mail)postMeter(ctx,mail,state.post??0,width/2+(r.compact?-7:7),statsY,progress.reducedMotion?Infinity:clock-postAt);
    else if(place?.slot)text(ctx,'练习 '+(state.landmark??0)+' / 3',width/2-(r.compact?12:0),statsY,12,courtyardInk.gold,'center',650);
    else if(craft)craftMeter(ctx,host.art,craft,state,width/2-(r.compact?12:0),statsY-(r.insetLabel?1:2),progress.reducedMotion?Infinity:clock-craftAt,r.insetLabel);
    else if(sunTask)sunMeter(ctx,width/2-(r.compact?21:0),statsY,state.peakReveal??0);
    else if(puzzle&&!rescue)text(ctx,puzzle.count,width/2-(r.compact?26:0),statsY,12,courtyardInk.gold,'center',650);
    else if(objective){
      const center=width/2-(r.compact?21:0);
      text(ctx,objective.count,center,statsY,12,courtyardInk.gold,'center',650);
      if(state.paw)paw(ctx,center+(r.compact?-39:40),statsY,6,true);
    }
    else if(!place&&!task&&!outing&&state.flair!==undefined&&!mini&&!chain&&!state.continued)
      text(ctx,skilled(level,state)?'妙手达成':'妙手 '+flairValue(state)+'/'+flairTarget(level.number),width/2,statsY,12,courtyardInk.gold);
    else if(!feedback && level.stages.length>1)
      text(ctx,'第 '+(state.stageIndex+1)+' / '+level.stages.length+' 幕',width/2,statsY,12,courtyardInk.dim);
    if(task&&!objective&&!craft)text(ctx,state.paw?'金爪章':task==='combo'?'连击 '+state.combo+'/6':task==='edge'?'绕行 '+(state.edges??0)+'/4':'揭牌 '+(state.bestReveal??0)+'/5',width/2-(r.compact?21:0),statsY,12,courtyardInk.gold,'center',650);
    const tools=toolsInRun(level,state);
    let instruction=feedback??objective?.instruction??(chapterCue(craft,state)||(tools?(state.toolUsed?'本局道具已用':'两种道具共用 1 次'):null));
    if(hint&&!feedback&&(!craft||crafted)&&(!goal||state.paw||state.matchCount>=2)){
      instruction=state.paw?hint+'，继续清盘':goal?hint:hint+'，得金爪章';
    }
    const newTableKey=r.w+':'+r.h+':'+level.chapter+':'+progress.skin;
    if(!table||tableKey!==newTableKey){
      table=makeGameTable(host.makeSurface,host.art,r.w,r.h,level.chapter,progress.skin);
      tableKey=newTableKey;
    }
    ctx.drawImage(table.image,r.x-trayMargin,r.y-trayMargin);
    if(outing)paintOuting(ctx,cast,outing,view.outingStep??=outingStep(outing,state),state,r,statsY,progress.owned,progress.reducedMotion,!!toolAim);
    if(mail&&state.post!==mail.steps&&!toolAim)divider(ctx,r,mail);
    if(level.number>140&&level.number%5===0&&!toolAim)waypointRim(ctx,level.number,state,r,progress.reducedMotion?Infinity:state.elapsedMs-(state.lastMatchAt??-10000));
    if(state.motif!==undefined&&!toolAim)threadLights(ctx,state,r);
    if(sunny||craft===1&&crafted)sunbeam(ctx,r,clock-(sunny?sunAt:craftAt),progress.reducedMotion);
    if(rush){
      if(dash)rushLight(ctx,r,elapsed,progress.companion,rush.rounds===2);
      if(show)craftTrail(ctx,craft,craftAge,r,show.map(i=>boardPoint(i,r)),dash||state.selected!==null||!!effect);
      if(!guide||state.matchCount)rushRail(ctx,cast,progress.companion,r,rush,state.elapsedMs,state.combo,
        {railY,still:progress.reducedMotion,closing,charge:rules.charge,finalPairs,running:dash,grace,relay,bloom,
          encore:rush.rounds===2&&celebration?.blast==='full'&&celebration.batch?.length?clock-celebration.at:Infinity,
          skill:charging?rules.skill:0,skillLabel:gain?'必杀 '+gain:skillLabel});
      if(!toolAim&&state.phase==='playing'){
        if(!hot&&!grace&&!rush.guard&&!r.insetLabel&&(state.relay||state.combo>=3))
          feel.fuse(ctx,r,countdown<0?1-(since-COMBO_WINDOW_MS)/RELAY_GRACE_MS:1-since/COMBO_WINDOW_MS,!!state.relay,progress.reducedMotion);
        if(!progress.reducedMotion&&bloom<760)
          feel.flare(ctx,r,state.combo,bloom,railY,split);
      }
      if(!blocked&&!effect&&!toolAim&&coverNoticeUntil<=clock&&state.phase==='playing'){
        if(strikeCaption)instruction=feedback;
        else if(grace)instruction='再连一对，猫咪补一扑';
        else if(rush.guard==='ready')instruction=state.combo?'下一对保连击，再加 '+GUARD_SCORE+' 分':'下一对加 '+GUARD_SCORE+' 分';
        else if(clock-guardAt<1250)instruction='护连爪 · 连击接上啦  +'+GUARD_SCORE;
        else if(crafted&&!dash&&craftAge<1550)instruction=craftToast(craft);
        else if(charging&&skillSource&&armed&&since<1650&&!feedback&&!objective&&!hint&&!craft&&state.selected===null)
          instruction='必杀已满 · 暴走时自动出招';
        else if(hot){
          const perk=remaining===null?'双倍保连':'停表保连';
          const need=(rush.need??5)-rush.steps;
          // The target can fall as time runs out. Only promise a specific
          // move when the next pair can actually release it.
          const finisher=finisherName(partners[progress.companion]);
          const prompt=need<=0||remainingTiles<2*(need+4)?state.combo+' 连击':
            rush.primed?(need===1?'再连一对提前放':'猫咪准备放')+finisher:
            need===1?'再连一对放'+((rush.need??5)===5?finisher:shortMoves[progress.companion]):
            (rush.need??5)===5?'快连冲必杀':'继续连，猫咪出招';
          const action=(goalUntil>clock||sunny&&clock-sunAt<1650||reveal&&reveal.count>=5)&&feedback?feedback:
            !rush.primed&&rush.rounds===2&&progress.companion>=6&&rush.assists&&need>0?
              (progress.companion===6?'彗星蓄力':'星阵蓄力'):
            need===0&&rush.total&&rush.guard!=='waiting'?'本关帮消 '+rush.total+' 对':
            habitCaption&&clock<habitUntil?habitCaption:rush.assists?'这轮帮消 '+rush.assists+' 对':perk;
          instruction=guide?(rush.assists?'猫咪帮消 1 对 · '+perk:remainingTiles>4?'猫咪出爪 · 你接着连':perk+' · 跟着猫咪连'):
            level.number<=5&&need>0&&remainingTiles>=2*(need+4)?'猫咪暴走 · '+prompt:action+' · '+prompt;
        }
      }
    }
    const fx=lineFX&&clock-lineFX.at<(lineFX.result.lit&&!craft?2850:1700)?lineFX:undefined;
    if(!toolAim&&state.phase==='playing'&&coverNoticeUntil<=clock&&!effect&&!(crafted&&craftAge<1550)&&!strikeCaption){
      if(fx?.result.burst)instruction=scenes.lineCaption(fx.result);
      else if(!instruction&&!hot&&state.spark)instruction='配对火花牌引爆 · 再连特殊线得双倍分';
      else if(!instruction&&!state.matchCount&&level.id==='8')instruction='直连跨三格、绕外圈两折或揭四张，点亮火花';
      else if(state.spark&&(state.selected===state.spark.tile||fx?.result.lit&&!hot&&(!mail||!state.post)))
        instruction=state.selected===state.spark.tile?'配对引爆，特殊连线得双倍分':scenes.lineCaption(fx!.result);
    }
    if(charging&&!effect&&!toolAim&&!blocked&&coverNoticeUntil<=clock&&!outing&&!mail&&!place&&!craft&&
      !puzzle&&!objective&&!hint&&bellCat===undefined&&state.phase==='playing'&&!state.spark){
      if(countdown>=0&&state.selected!==null&&(rush?.skill??0)+1===rules.skill){
        const clue=lastChargeClue(state,currentPairs(state),rules,countReveals);
        if(clue)instruction='还差一格 · '+clue+'能蓄满';
      }else if(half&&newHalf&&since<1550&&!state.relay&&!strikeCaption)instruction='拆层攒了半格 · 断连也保留';
    }
    if(!hot&&!strikeCaption&&!toolAim&&!blocked&&coverNoticeUntil<=clock&&!effect&&state.phase==='playing'&&state.flair!==undefined&&!state.continued){
      const id=state.companionAtStart;
      if(evening>=0){
        if(showEvening(evening,state))
          instruction=feedback??eveningHint(evening,state);
      }
      else if(id!==undefined&&clock-talentAt<1500)instruction=catNames[id]+' · '+talents[id]+'，妙手 +2';
      else if(!feedback&&!mail&&!outing&&!place&&!objective&&!puzzle&&!craft&&!hint&&!state.spark){
        if(id!==undefined&&id===progress.companion&&!state.talent&&state.selected!==null&&
          currentPairs(state).some(p=>(p.a===state.selected||p.b===state.selected)&&
            fitsPair(state.board,p,id,state.combo,state.relay,id===1?countReveals(p):undefined)))
          instruction=catNames[id]+' · '+quests[id]+'，妙手 +2';
        else if(!state.matchCount&&!tools)instruction='接绿角或一手揭三张，攒妙手拿三星';
      }
    }
    if(retryLayers&&state.matchCount<8&&state.selected!==null&&!effect&&!toolAim&&!hot&&state.phase==='playing'&&
      !objective?.onPick.has(state.selected)&&!puzzle?.help){
      const offered=currentPairs(state).filter(p=>p.a===state.selected||p.b===state.selected);
      const best=offered.reduce((m,p)=>Math.max(m,countReveals(p)),0);
      if(best>=2)instruction='这张'+(offered.length>1?'最多':'能')+'揭开 '+best+' 张，试着连出去';
    }
    if(state.phase==='transition'){
      const nextStage=level.stages[state.stageIndex+1]?.label;
      text(ctx,nextStage??words.transition,width/2,r.y+r.h/2,22,'#fff2d4','center',650);
    }else{
      if(state.phase==='playing'&&!toolAim&&state.selected!==null)controls.push({id:'board-blank',label:'取消选择',x:r.x-10,y:r.y-10,w:r.w+20,h:r.h+20});
      if(layout && (faceSize!==r.cell || !drawFace)){
        drawFace=createLayerFaces(host.makeSurface,host.art,r.cell);faceSize=r.cell;
      }
      // Draw residual outlines and paw prints under the newly exposed paper.
      const toolAge=effect?.tool&&!effect.result.shuffled?1-(effect.until-760-clock)/340:1;
      if(effect&&toolAge<1){
        ctx.save();ctx.beginPath();ctx.rect(r.x-11,r.y-11,r.w+22,r.h+22);ctx.clip();
        for(const index of effect.result.removed??[]){
          const point=boardPoint(index,r);
          paperEdge(ctx,{x:point.x-r.cell/2,y:point.y-r.cell/2,w:r.cell,h:r.cell},
            progress.reducedMotion ? .75 : Math.min(.85,(1-toolAge)*1.3));
          if(effect.tool==='cat-clear'&&!progress.reducedMotion)pawLift(ctx,point.x,point.y,r.cell*.23,toolAge);
        }
        ctx.restore();
      }
      if(celebration?.stamp&&!progress.reducedMotion&&!toolAim){
        const p=boardPoint(celebration.index,r);
        pawLift(ctx,p.x,p.y,r.cell*.33,(clock-celebration.at)/600);
      }
      // The departing cards are painted underneath live tiles and never receive input.
      if(celebration?.batch&&(dash||late&&!progress.reducedMotion&&!toolAim)){
        const t=clock-celebration.at;
        ctx.save();
        celebration.batch.forEach(({a,b,cat},j)=>{
          const u=Math.min(1,t/(185+j*72));
          if(late){
            ctx.globalAlpha=state.selected===null&&!pointers.size?1:.32;
            for(const i of [a,b]){
              const p=boardPoint(i,r);
              pawStrike(ctx,p.x,p.y,r.cell*.92,t/520);
            }
          }
          if(u>=1)return;
          const w=r.cell*(.9-.6*u*u);
          ctx.globalAlpha=(state.selected===null?.95:.3)*(1-u*u);
          for(const i of [a,b]){
            const p=boardPoint(i,r);
            tile(ctx,host.art,cat,{x:p.x-w/2,y:p.y-w/2,w,h:w},true);
          }
        });
        ctx.restore();
      }
      if(dash&&strike&&age<hits[1]){
        const pair=strike.pair;
        [pair.a,pair.b].forEach((id,i)=>{
          if(age>=hits[i])return;
          const {x,y}=boardPoint(id,r),w=r.cell*(.88-.25*age/hits[i]);
          ctx.save();ctx.globalAlpha=state.selected===null?.82:.32;
          tile(ctx,host.art,pair.cat,{x:x-w/2,y:y-w/2,w,h:w},true);
          ctx.restore();
        });
      }
      if(rescue&&layout){
        const freed=goal.tiles.find(i=>state.board.cells[i]===null);
        const center=boardPoint(freed??goal.tiles[goal.tiles.length-1],r);
        scenes.kitten(ctx,cast,level.chapter,center.x,center.y,r.cell,goal,goalMask);
      }
      if(fx?.result.burst)scenes.burstTrail(ctx,fx.result.burst,i=>boardPoint(i,r),r.cell,clock-fx.at,progress.reducedMotion);
      const selectedCover=level.number===4&&state.selected!==null&&!effect&&coverNoticeUntil<=clock?layout?.[state.selected]:undefined;
      const down=pointers.values().next().value?.id;
      const tip=effect?.result.kind==='hint'?effect.result:undefined;
      const tracing=tip&&clock<=effect!.until;
      const activeCovers=clock<coverNoticeUntil?blockers:undefined;
      const coverAge=1500+clock-coverNoticeUntil;
      const raise=activeCovers&&!progress.reducedMotion&&coverAge<440?3.5*Math.sin(coverAge/440*Math.PI):0;
      for(let i=0;i<state.board.cells.length;i++){
        const value=state.board.cells[i];if(value===null)continue;
        const position=layout?.[i],x=r.originX+(position?.x??i%r.cols)*r.cell,y=r.originY+(position?.y??Math.floor(i/r.cols))*r.cell;
        if(position){
          const selected=(toolAim?toolAim.pivot:state.selected)===i;
          const edge=revealedAt.get(i),age=edge?clock-edge.at:-1;
          const blocking=activeCovers?.has(i);
          const lift=blocking?raise:edge&&!selected&&!progress.reducedMotion?revealLift(age)*(edge.count>=8?2.8:edge.count>=5?2.2:edge.count>=3?1.5:.6):0;
          const holding=down==='tile-'+i&&!toolAim;
          const press=!progress.reducedMotion&&(holding||selected&&clock-pressedAt<150);
          if(press){
            const u=(clock-pressedAt)/150,k=holding?.78:Math.sin(u*2*Math.PI)*(1-u);
            const cx=x+r.cell/2,cy=y+r.cell/2;
            ctx.save();ctx.translate(cx,cy);ctx.scale(1+.05*k,1-.13*k);ctx.translate(-cx,-cy);
          }
          if(lift>0){
            ctx.save();ctx.translate(0,-lift);
            halo(ctx,x+r.cell/2,y+r.cell/2,r.cell*(blocking ? .78 : .72+age/440),'#ffd276');
          }
          const face=faces[i],mark=face.mark;
          const peek=mark?.kind==='bag'&&(selected||((tracing||blocked)&&
            (effect?.result.a===i||effect?.result.b===i)));
          if(mark?.kind==='bag'&&!peek)hideInBag(ctx,host.art,x,y,r.cell,!face.exposed);
          else{
            drawFace!(ctx,value,x,y,position.z,face.exposed,selected);
            if(edge&&!selected&&!progress.reducedMotion)feel.peel(ctx,x,y,r.cell,age,edge.count);
            if(mark&&mark.kind!=='bag')badge(ctx,mark,x,y,r.cell,face.exposed&&mark.group===focus?.group);
          }
          const card={x,y,w:r.cell,h:r.cell};
          if(face.corner){
            const sx=x+(face.corner.x?r.cell-19:5),sy=y+(face.corner.y?r.cell-20:3);
            if(value===bellCat)bellSeal(ctx,sx,sy);
            else if(goal)goalSeal(ctx,sx,sy,goal.kind,!face.exposed,goal.theme,goal.tiles.indexOf(i));
          }else if(face.coversGoal)paperEdge(ctx,card,goal?.theme==='nap'?1:.8,true);
          if(state.leaves?.includes(i)&&face.exposed)maple(ctx,x+r.cell-10,y+10,9);
          if(state.craft?.dew?.includes(i))dewDrop(ctx,x+r.cell-10,y+10);
          if(toolAim?.tiles.length)tileFocus(ctx,card,toolAim.tiles.includes(i),toolAim.kind==='cat-clear');
          else if(tip&&face.exposed&&!selected){
            const target=i===tip.a||i===tip.b;
            if(target||tracing)tileFocus(ctx,card,target,false);
          }
          if(selectedCover && selectedCover.z>position.z && Math.abs(selectedCover.x-position.x)<1 && Math.abs(selectedCover.y-position.y)<1)
            paperEdge(ctx,card,.9,true);
          if(edge&&!selected){
            const fade=progress.reducedMotion ? .85 : age<0 ? .42 : Math.max(.18,1-age/560);
            paperEdge(ctx,card,fade);
            if(edge.release&&!progress.reducedMotion)releaseBadge(ctx,state.board.puzzle!.kind,x,y,r.cell,age/530);
          }
          const fresh=!toolAim&&!tracing&&(countdown>=0||selected)&&state.relay?.tiles.includes(i);
          const spark=state.spark?.tile===i;
          if(spark)scenes.lineMark(ctx,x,y,r.cell,state.spark!.kind,progress.reducedMotion?0:clock);
          if(fresh)feel.freshCorner(ctx,x,y,r.cell,!!face.corner?.y&&!face.corner.x,countdown===1||countdown<0);
          if(blocking)coverArrow(ctx,card);
          if(lift>0)ctx.restore();
          if(press)ctx.restore();
          const label=mail?(atOrigin(mail,state.board,i)?mail.from:mail.to)+'半边，'+face.label:
            peek?catNames[value]+'，'+face.label:state.craft?.dew?.includes(i)?'水滴，'+face.label:face.label;
          controls.push({id:face.id,label:spark?label+'，配对引爆火花牌':fresh?label+'，接力新牌':label,pressed:selected,disabled:state.phase!=='playing'||!face.exposed,x,y,w:r.cell,h:r.cell});
          continue;
        }
        const cellRect={x:x+2,y:y+2,w:r.cell-4,h:r.cell-4};
        const hidden=state.board.hidden?.[i]??[];
        pile(ctx,host.art,value,cellRect,hidden.length,state.selected===i);
        const layers=hidden.length?'，共'+(hidden.length+1)+'层，下一张是'+catNames[hidden[hidden.length-1]]:'';
        controls.push({id:'tile-'+i,label:catNames[value]+'，第'+(Math.floor(i/r.cols)+1)+'行第'+(i%r.cols+1)+'列'+layers,pressed:state.selected===i,disabled:state.phase!=='playing',x:cellRect.x-2,y:cellRect.y-2,w:r.cell,h:r.cell});
      }
      if(toolAim?.kind==='bomb'&&toolAim.pivot!==undefined){
        const point=boardPoint(toolAim.pivot,r),radius=r.cell*1.5;
        const left=Math.max(r.x,point.x-radius),topEdge=Math.max(r.y,point.y-radius);
        const area=[left,topEdge,Math.min(r.x+r.w,point.x+radius)-left,Math.min(r.y+r.h,point.y+radius)-topEdge] as const;
        ctx.save();
        ctx.fillStyle='#ffd98e22';ctx.fillRect(...area);
        ctx.setLineDash([4,3]);
        ctx.strokeStyle='#33261c';ctx.lineWidth=3;ctx.strokeRect(...area);
        ctx.strokeStyle=courtyardInk.gold;ctx.lineWidth=1.5;ctx.strokeRect(...area);
        ctx.restore();
      }
      if(effect?.tool==='cat-clear'&&!progress.reducedMotion&&toolAge<1){
        const radius=r.cell*(.48-.2*toolAge);
        for(const tile of effect.result.removed??[]){
          const p=boardPoint(tile,r);
          glint(ctx,p.x+radius,p.y-radius,7*Math.sin(Math.PI*toolAge));
        }
      }
      if(effect?.tool==='bomb'&&!progress.reducedMotion&&toolAge<1){
        const pivot=boardPoint(effect.result.a!,r);
        ctx.save();ctx.beginPath();ctx.rect(r.x-11,r.y-11,r.w+22,r.h+22);ctx.clip();
        burstRing(ctx,pivot.x,pivot.y,r.cell,toolAge);
        confetti(ctx,pivot.x,pivot.y,r.cell*1.5,toolAge,18);
        ctx.restore();
      }
      for(const thread of matchThreads){
        ctx.save();
        const t=1-(thread.until-clock)/(rush?210:matchThreadMs);
        if(!progress.reducedMotion)ctx.globalAlpha=Math.min(1,(thread.until-clock)/95);
        const newest=thread===matchThreads[matchThreads.length-1];
        if(rush&&!newest)ctx.globalAlpha*=.20;
        path(thread.result,r,false,thread.combo,Math.max(0,t));
        if(!progress.reducedMotion){
          for(const id of [thread.result.a!,thread.result.b!]){
            const p=boardPoint(id,r);
            feel.paperLift(ctx,p.x,p.y,t,id===thread.result.a?-1:1,thread.combo);
            if(thread.result.goalAdvanced&&goal?.theme==='nap'&&goal.tiles.includes(id))
              releaseBadge(ctx,'sleep',p.x-r.cell/2,p.y-r.cell/2,r.cell,t);
          }
        }
        ctx.restore();
      }
      if(celebration&&!late&&!progress.reducedMotion&&!toolAim){
        const p=boardPoint(celebration.index,r);
        const t=(clock-celebration.at)/600;
        confetti(ctx,p.x,p.y,r.cell*1.35,t,14);
      }
      if(tracing)path(tip,r,true);
      if(effect && (tracing&&!layout||blocked)){
        ctx.save();ctx.lineWidth=2;ctx.strokeStyle=blocked?color.red:threadColor;
        if(blocked)ctx.setLineDash([5,3]);
        for(const index of [effect.result.a!,effect.result.b!]){
          const p=boardPoint(index,r);
          ctx.strokeRect(p.x-r.cell/2+2,p.y-r.cell/2+2,r.cell-4,r.cell-4);
        }
        ctx.restore();
      }
      if(layered && level.number===4 && level.stages.length>1 && !guideSuppressed && state.matchCount===0 && !effect){
        const [a,b]=level.stages[0].witness[0];
        const route=findPath(state.board,a,b);
        if(route)path({kind:'hint',path:route},r,true);
      }
      if(lesson){
        const {pair,label}=lesson;
        if(pair){
          path({kind:'hint',...pair},r,true);
          for(const index of [pair.a,pair.b])if(index!==state.selected){
            const p=boardPoint(index,r);
            tileFocus(ctx,{x:p.x-r.cell/2,y:p.y-r.cell/2,w:r.cell,h:r.cell},true,false);
          }
        }
        if(state.selected!==null||!instruction)instruction=label;
      }
      if(layout && level.number===4 && state.matchCount===0)
        instruction??='先连露出来的猫';
      const targets=strike?[strike.pair.a,strike.pair.b].map(i=>boardPoint(i,r)):[];
      if(hot&&game.aim&&!toolAim&&!tracing){
        // 金色整框留给玩家选牌、提示。猫打算扑的牌只盖一枚蓝底爪印。
        ctx.save();
        const radius=Math.min(11,r.cell*.19);
        ctx.fillStyle='#223955';ctx.strokeStyle='#aaeeff';ctx.lineWidth=1.4;
        for(const i of [game.aim.a,game.aim.b]){
          const p=boardPoint(i,r);
          const x=p.x+r.cell*.29,y=p.y-r.cell*.29;
          ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
          paw(ctx,x,y,radius*.84);
        }
        ctx.restore();
      }
      const showTail=remainingTiles<=6&&finalPairs&&rush&&!guide&&!toolAim&&state.phase==='playing'&&
        !(dash&&narrow)&&(state.tail?.length??0)+remainingTiles/2===3;
      const captionY=Math.min(r.y+r.h+(dash&&narrow||showTail?40:33),height-bottom-(height<650?63:82));
      if(dash){
        // 提示会随屏高移到棋盘上沿。给跑动留出盘外空间，但让花瓣、星环和分身避开文字。
        const ceiling=r.insetLabel?r.y-(r.tight?4:9):roomForRibbon?railY+19:statsY+10;
        const floor=instruction&&!r.insetLabel?captionY-9:footer;
        ctx.save();ctx.beginPath();ctx.rect(0,ceiling,width,floor-ceiling);ctx.clip();
        drawDash(ctx,cast,progress.companion,narrow?{...r,footer:floor}:r,elapsed,narrow,end,age,targets,
          !!down||!!tracing||state.selected!==null||!!strike&&age>75&&matchThreads.some(m=>m.until-210>strike!.at),
          celebration?.blast&&!late&&celebration.batch?.length?{...boardPoint(celebration.index,r),u:(clock-celebration.at)/600,
            small:celebration.blast==='small',again:rush?.rounds===2,
            faces:faces.flatMap((face,i)=>face.exposed?[boardPoint(i,r)]:[]),
            points:celebration.batch.flatMap(({a,b})=>[boardPoint(a,r),boardPoint(b,r)])}:undefined,show?{craft,craftAge}:undefined);
        ctx.restore();
      }else if(age<420&&!toolAim&&progress.reducedMotion){
        for(const p of targets)pawStrike(ctx,p.x,p.y,r.cell,.45);
      }
      if(showTail&&(r.insetLabel?footer:captionY)-r.y-r.h>=32)
        feel.closingRun(ctx,host.art,r,state,progress.reducedMotion);
      if(state.phase==='reshuffling'){
        ctx.fillStyle='#101827a6';ctx.fillRect(r.x,r.y,r.w,r.h);
        const message={x:r.x+12,y:r.y+r.h/2-23,w:r.w-24,h:46};
        courtyardPanel(ctx,message);
        text(ctx,words.shuffle,width/2,r.y+r.h/2,17,courtyardInk.cream,'center',650);
      }else if(r.insetLabel&&(duet||instruction)){
        const y=r.y-(r.tight?12:19);
        courtyardPanel(ctx,{x:r.x+1,y:y-(r.tight?6:8),w:r.w-2,h:r.tight?14:17});
        text(ctx,duet?craftToast(craft):instruction!,width/2,y+1,r.tight?12:13,duet?courtyardInk.gold:blocked||coverNoticeUntil>clock?courtyardInk.alert:courtyardInk.cream,'center',650);
      }else if(duet){
        text(ctx,craftToast(craft),width*.65,(trayBottom+footer)/2,14,courtyardInk.gold,'center',700);
      }else if(instruction){
        text(ctx,instruction,width/2,captionY,14,blocked||coverNoticeUntil>clock?courtyardInk.alert:courtyardInk.cream,'center',650);
      }
    }

    const used=state.hintsUsed[state.stageIndex],playing=state.phase==='playing';
    const id=progress.companion;
    const leap=playing&&celebration?.stamp&&!progress.reducedMotion?
      {t:(clock-celebration.at)/600,aim:boardPoint(celebration.index,r).x/width}:undefined;
    const stretch=sunny&&!progress.reducedMotion&&clock-sunAt<1100?{t:(clock-sunAt)/1100,aim:.75}:undefined;
    const cue=playing&&!dash?leap??stretch??cues.pose(id,state):undefined;
    function companion(w:number){
      const r={x:tools?9:18,y:footer,w,h:46};
      courtyardPanel(ctx,r);
      const size=Math.min(w,height<650?50:63);
      const bounce=!duet&&celebration&&!progress.reducedMotion?hop(clock-celebration.at,height<650?5:9):0;
      const spot={x:r.x+(tools?(w-size)/2:0),y:footer+44-size-bounce,w:size,h:size};
      if(!duet&&playing&&finalPairs&&remainingTiles<=6&&!dash&&!progress.reducedMotion){
        feel.ready(ctx,spot,remainingTiles/2,clock);
        const crouch=5+2*Math.sin(clock/170);
        spot.y+=crouch;spot.h-=crouch;
      }
      if(duet)craftDuet(ctx,cast,craft,id,craftAge,spot,trayBottom,footer);
      else if(!cue||!actionCat(ctx,cast,id,spot,cue.t,progress.reducedMotion,cue.aim,currentStage)){
        const ready=playing&&!hot&&!closing&&rush&&rules.charge-rush.charge===1;
        if(ready&&!progress.reducedMotion)spot.y+=3*Math.sin(clock/160);
        courtyardCat(ctx,cast,id,spot,progress.reducedMotion?0:blink(id,clock));
      }
      if(!tools)text(ctx,'猫咪',106,footer+23,15,courtyardInk.cream,'center',650);
      controls.push({id:'cats',label:'猫咪',...r,disabled:!playing});
    }
    if(toolAim){
      const w=(width-46)/2;
      add('tool-cancel','取消',{x:18,y:footer,w,h:46},false,false,16);
      add('tool-confirm','确认清除',{x:28+w,y:footer,w,h:46},true,!toolAim.tiles.length,16);
    }else if(tools){
      const catW=Math.min(72,width*.175),w=(width-36-catW)/3,disabled=!playing||!!state.toolUsed;
      companion(catW);
      const button=(i:number)=>({x:15+catW+(w+6)*i,y:footer,w,h:46});
      add('tool-bomb','炸弹',button(0),false,disabled,14,true);
      add('tool-cat-clear','同款清除',button(1),false,disabled,14,true);
      add('hint',used?'提示已用':words.hint,button(2),true,used||!playing,14);
    }else{
      companion(126);
      add('hint',used?'提示已用':words.hint,{x:width-137,y:footer,w:119,h:46},true,used||!playing,17);
    }
    if(state.phase==='timeout')timeout();
  }
  function card(title:string,sub:string,heightWanted=260,overBoard=false){
    controls=[];
    if(!overBoard)drawMenu();
    ctx.fillStyle='#101a28ad';ctx.fillRect(0,0,width,height);
    const h=Math.min(heightWanted,height-top-bottom-32),r={x:20,y:top+(height-top-bottom-h)/2,w:width-40,h};
    courtyardPanel(ctx,r);
    courtyardTitle(ctx,title,width/2,r.y+39,Math.min(28,(r.w-24)/title.length));
    if(sub)text(ctx,sub,width/2,r.y+74,13,courtyardInk.dim);
    return r;
  }
  function timeout(){
    const mode=continueMode(),eligible=mode!=='none';
    const message=game?.state.continued?words.noContinue:eligible?words.continueDetail:notice||words.unavailable;
    const detail=mode==='video'?'看完视频再继续，本局只限一次':mode==='emergency'?
      (failedAdRun===game?.state.runId?'视频没能加载，今天直接续玩一次':'今天再帮你一次'):'';
    const detailHeight=detail?28:0;
    const left=tileCount(game!.state.board)/2;
    const r=card(left<=5?'还剩 '+left+' 对':words.timeout,message,eligible?342+detailHeight:270,true);
    const other=alternateReview(),footer=r.y+(eligible?290+detailHeight:186),span=r.w-36;
    link('home',words.home,{x:r.x+18,y:footer,w:other?span*.5:span,h:44});
    if(other)link('another-review','换一盘',{x:r.x+18+span*.5,y:footer,w:span*.5,h:44});
    if(eligible){
      const id=progress.companion;
      courtyardCat(ctx,cast,id,{x:width/2-38,y:r.y+91,w:76,h:76},progress.reducedMotion?0:blink(id,clock));
      if(detail)text(ctx,detail,width/2,r.y+179,13,courtyardInk.gold);
      add('continue',mode==='video'?words.videoContinue:words.continueLabel,{x:r.x+18,y:r.y+176+detailHeight,w:r.w-36,h:50},true);
      add('restart',words.restart,{x:r.x+18,y:r.y+240+detailHeight,w:r.w-36,h:44});
    }else{
      add('restart',words.restart,{x:r.x+18,y:r.y+119,w:r.w-36,h:50},true);
    }
  }
  let pickingOpener=false;
  function openingFits(){
    const s=game?.state;
    if(!s||s.phase!=='paused'||s.flair===undefined||s.matchCount||s.continued||s.toolUsed||s.hintsUsed.some(Boolean)||eveningAt(levelForRun(s)!.number,s)>=0)return {};
    const view=viewFor(s);
    if(view.opening?.owners!==progress.owned)
      view.opening={owners:progress.owned,badges:openingBadges(s.board,currentPairs(s),progress.owned)};
    return view.opening.badges;
  }
  function pauseScreen(){
    const record=game&&progress.records[game.state.levelId];
    const trial=game&&trialTip(game.state);
    const s=game!.state,l=levelForRun(s)!,n=l.number,k=eveningAt(n,s);
    const show=s.flair!==undefined&&!s.continued&&height-top-bottom>=392;
    const aim=s.precision&&s.motif===undefined?sealTarget(n):0;
    const miss=aim?sealMiss(s):'';
    const rules=miss?'本局'+miss+'，仍可正常过关':aim?'无瑕印 · 三星，零错连，不用提示或道具':'';
    const panel=card(words.pause,trial??(rules||(record?'本关纪录 '+record.score+' 分 · 已获 '+record.stars+' 星':'连同款，最多拐两次弯，也能绕外圈')),show?406:335);
    const r={...panel,y:panel.y+(show?panel.h-335:0)};
    if(show){
      const need='余 '+Math.ceil(l.timeLimitMs!*.2/1000)+' 秒';
      const partner=s.companionAtStart??progress.companion;
      const lines=k>=0?['三星 · '+need+'，完成'+eveningTitle(k,s),eveningHint(k,s),'直接清盘也能过关']:
        ['三星 · '+need+'，妙手 '+flairValue(s)+'/'+flairTarget(n)+' 或 '+streakTarget(n)+' 连',
          s.cuts!==undefined&&!s.toolUsed?'或跨层揭两张 '+s.cuts+'/'+cutTarget(l)+' 次，不用道具不限余时':'一手揭三张或接上绿角，记一次妙手',
          miss?'重玩本关可再试无瑕印':aim?'连续 '+aim+' 手各揭两张以上 · 最佳 '+s.precision!.peak+' 手':
          s.motif!==undefined?stitchTitle(s)+' · '+(woven(s)?'画成了，清盘收好':stargazing(s)?'两手留半星，接着'+nextStroke(s):'连续四手，下一笔'+nextStroke(s)):
          s.talent?catNames[partner]+'已帮你多记两次妙手':partner!==progress.companion?'这局的专长算给'+catNames[partner]:
          catNames[partner]+' · '+quests[partner]+'，再记两次'];
      lines.forEach((v,i)=>text(ctx,v,width/2,panel.y+98+i*21,i?12:14,i?courtyardInk.cream:courtyardInk.gold));
    }
    add('resume',words.resume,{x:r.x+18,y:r.y+109,w:r.w-36,h:50},true);
    add('restart',words.restart,{x:r.x+18,y:r.y+172,w:r.w-36,h:44});
    link('settings',words.settings,{x:r.x+18,y:r.y+225,w:(r.w-36)/2,h:44});
    link('cats',Object.keys(openingFits()).length?'本关推荐猫咪':'换只猫陪你',{x:r.x+r.w/2,y:r.y+225,w:(r.w-36)/2,h:44});
    link('home',words.home,{x:r.x+18,y:r.y+279,w:r.w-36,h:44});
  }
  function pageFor(n:number){
    if(n>0&&n<=72&&n%12===0)return n/12-1;
    const i=photoLevels.indexOf(n);return i<0?undefined:i;
  }
  function albumScreen(){
    drawCourtyard('menu',page+1);
    // 旋转手机或拖动窗口时，先收起标题和统计，给照片与触区留足高度。
    const room=height-top-bottom,compact=room<510;
    const back=albumReturn==='cats'?'返回图鉴':albumReturn==='recruit'?'返回寻访':'返回结算';
    if(room<264||width<280){
      text(ctx,'放大窗口查看合影',width/2,height/2-22,14,courtyardInk.cream);
      link('album-back',back,{x:0,y:height/2,w:width,h:44});
      return;
    }
    const n=totalCleared(progress.growth),earned=goldCount(progress.records),skin=progress.skin??0;
    const collected=Math.min(6,Math.floor(n/12)),prints=photoLevels.filter(v=>v<=n).length;
    if(!compact)heading('旅行册','纪念牌 '+collected+' / 6    ·    合影 '+prints+' / 6');
    const footer=height-bottom-(compact?44:56),stylesY=footer-(compact?56:63);
    const span=Math.min(432,width-36),x=(width-span)/2,slot=span/6;
    const rowY=top+(compact?2:91),diam=Math.min(compact?42:59,slot-2);
    ctx.fillStyle='#d7a467';ctx.fillRect(x+slot/2,rowY+diam*.5,span-slot,1);
    charms.forEach((name,i)=>{
      charm(ctx,host.art,i,x+slot*(i+.5),rowY+diam*.5,diam,i<collected,i===page);
      controls.push({id:'page:'+i,label:sceneNames[i]+' · '+name+'纪念牌，'+(i<collected?'已收藏':'第 '+(i+1)*12+' 关获得'),
        x:x+slot*i,y:rowY-2,w:slot,h:diam+6,pressed:i===page});
    });
    const unlocked=collected>page,open=page<prints;
    const pair=photoPair(progress.owned,progress.photos,page),swappable=open&&pair.length>1;
    const paper=unlocked&&(progress.lantern!==undefined||n>=lanternLevel);
    const photoTop=rowY+diam+(compact?8:15),space=stylesY-(compact?10:paper?80:66)-photoTop;
    const h=Math.min(space,span*1.04);
    const photoWidth=compact?Math.min(span,Math.max(190,20+(h-47)*2.2)):span;
    const r={x:(width-photoWidth)/2,y:photoTop+(space-h)*.4,w:photoWidth,h};
    const title=sceneNames[page]+'  ·  '+(swappable?pair.map(c=>catNames[c]).join('和'):compact&&!unlocked?'第 '+(page+1)*12+' 关获得':charms[page]+'纪念牌');
    postcard(ctx,host.art,r,page,skin,swappable?pair:unlocked?[progress.companion]:[],title,paper&&progress.lantern);
    if(!unlocked)charm(ctx,host.art,page,width/2,r.y+h/2-10,Math.min(100,h*.6),false);
    if(swappable)pair.forEach((id,i)=>{
      controls.push({id:'swap:'+i,label:'换下'+catNames[id],x:r.x+i*r.w/2,y:r.y,w:r.w/2,h:r.h});
    });
    const caption=!unlocked?'第 '+(page+1)*12+' 关收下纪念牌':!open?'第 '+photoLevels[page]+' 关再来合影':
      swappable?'点猫咪换一只，自动保存':'再接一只猫回家就能合影';
    const lamp=progress.lantern?'收起花灯':'挂上花灯';
    if(!compact&&paper){
      const y=r.y+h+28,button={x:x+span-94,y:y-22,w:94,h:44};
      text(ctx,caption,x+1,y,13,courtyardInk.cream,'left');
      courtyardPanel(ctx,{...button,y:y-17,h:34},progress.lantern?'selected':'normal');
      link('lantern',lamp,button);
    }else if(!compact)text(ctx,caption,width/2,r.y+h+17,13,courtyardInk.cream);
    if(!compact){
      text(ctx,'棋盘与相框',x+2,stylesY-17,13,courtyardInk.cream,'left',650);
      text(ctx,'金爪章 '+earned+' 枚',width-x-2,stylesY-17,13,courtyardInk.gold,'right');
    }
    frames.forEach((name,i)=>{
      const w=span/4,available=earned>=frameGoals[i],picked=skin===i;
      const rect={x:x+i*w+2,y:stylesY,w:w-4,h:52};
      courtyardPanel(ctx,rect,picked?'selected':available?'normal':'muted');
      ctx.fillStyle=lacquer[i];ctx.fillRect(rect.x+7,stylesY+5,rect.w-14,5);
      ctx.fillStyle=foil[i];ctx.fillRect(rect.x+7,stylesY+5,rect.w-14,1);
      const tip=picked?'使用中':available?'换上':frameGoals[i]+' 枚';
      text(ctx,name,rect.x+rect.w/2,stylesY+23,14,courtyardInk.cream,'center',650);
      text(ctx,tip,rect.x+rect.w/2,stylesY+40,11,courtyardInk.gold);
      controls.push({id:'style:'+i,label:name+'，'+tip,disabled:!available,pressed:picked,...rect});
    });
    const cols=1+Number(!!albumGoal)+Number(n===140)+Number(compact&&paper),w=span/cols;
    link('album-back',back,{x,y:footer,w,h:44});
    if(albumGoal)link('album-goal',w<90?'补章':'挑战 '+albumGoal.number+' 关',{x:x+w,y:footer,w,h:44},false,'第 '+albumGoal.number+' 关，挑战金爪章');
    if(compact&&paper)link('lantern',lamp,{x:x+w*(albumGoal?2:1),y:footer,w,h:44});
    if(n===140)link('album-finale','重看烟花',{x:x+span-w,y:footer,w,h:44});
  }

  function finaleScreen(replay:boolean){
    const x=width/2,primary=height-bottom-124,base=primary-88,age=clock-finaleAt;
    const g=progress.growth,still=progress.reducedMotion;
    drawCourtyard('room',6);
    festival(ctx,host.art,progress.owned,width,top,base,age,still,replay?progress.companion:finalCat,
      skyTap&&{...skyTap,t:(clock-skyTap.at+130)/1450});
    if(!still)controls.push({id:'sky',label:'点亮一朵猫爪烟花',x:0,y:top+98,w:width,h:Math.max(44,base-top-114)});
    const shade=ctx.createLinearGradient(0,base+4,0,primary);
    shade.addColorStop(0,'#141c2b00');shade.addColorStop(.35,'#151829e8');shade.addColorStop(1,'#11182bad');
    ctx.fillStyle=shade;ctx.fillRect(0,base+4,width,height-base);
    const small=base-top<395;
    const size=Math.min(53,width*.128);
    const titleY=top+(small?57:83);
    const dusk=ctx.createLinearGradient(0,0,0,titleY+size*.94);
    dusk.addColorStop(0,'#121b31ec');dusk.addColorStop(.63,'#121b3180');dusk.addColorStop(1,'#121b3100');
    ctx.fillStyle=dusk;ctx.fillRect(0,0,width,titleY+size);
    const seal=replay?'':finishName(game!.state);
    text(ctx,'第 140 关   ·   再访篇完成'+(seal?'   ·   '+seal:''),x,titleY-size*.93,14,courtyardInk.gold,'center',650);
    courtyardTitle(ctx,'一路有你',x,titleY,size);
    const trail=base+28;
    if(replay){
      text(ctx,countMemories(progress.memories)?'一起走过 140 关，留下了 '+countMemories(progress.memories)+' 段回忆':'从第一扇窗，到今晚的屋顶',x,trail,15,courtyardInk.cream);
      text(ctx,still?'六间猫屋，六张合影':'点夜空，放一朵猫爪烟花',x,trail+27,13,courtyardInk.gold);
      add('finale-back','回到旅行册',{x:24,y:primary+20,w:width-48,h:52},true);
      return;
    }
    const run=game!.state,rating=stars(levelForRun(run)!,run);
    for(let i=0;i<3;i++)star(ctx,x-88+i*24,trail,9,i<rating);
    text(ctx,words.score+'  '+run.score,x+43,trail,17,courtyardInk.cream,'center',650);
    if(run.paw)paw(ctx,x+116,trail,8,true);
    text(ctx,graduation?catNames[earned.id]+'毕业啦 · '+signature[earned.id]:age>3600&&!still?'点夜空，放一朵猫爪烟花':rewardText||bestMessage||'六张合影已收进旅行册',x,trail+29,13,courtyardInk.gold);
    add('next','回猫屋看看',{x:22,y:primary,w:width-44,h:54},true);
    const w=(width-24)/3,y=height-bottom-59;
    link('home',words.home,{x:12,y,w,h:44});
    link('album',skinReward?'新外观':'看合影',{x:12+w,y,w,h:44});
    const missing=!progress.owned.includes(7)&&totalCleared(g)===140;
    link(missing?'reward-recruit':'levels',missing?'去寻访糯糯':'选择关卡',{x:12+2*w,y,w,h:44});
  }
  function celebrate(replay:boolean){
    const run=game?.state,n=replay?lastStop:levelForRun(run!)!.number;
    const milestone=!replay&&n>140&&n%20===0;
    const cat=replay?souvenirCat:graduation&&!milestone?earned.id:undefined;
    const portrait=cat!==undefined&&partners[cat].tier<10;
    const x=width/2,primary=height-bottom-123,base=primary-96,still=progress.reducedMotion;
    const age=clock-(replay?bookAt:finishAt),short=base-top<390,hero=cat??progress.companion;
    const volume=cat===undefined&&n%100===0?n/100-1:undefined;
    drawCourtyard('room',cat!==undefined?1:volume!==undefined?vistaRoom[volume]+1:1+Math.floor((n-141)/20)%6);
    if(volume!==undefined)paintedAir(ctx,volume,width,top,base,still?Infinity:age);
    festival(ctx,cast,progress.owned,width,top,base,age,still,hero);
    const gradient=ctx.createLinearGradient(0,base-8,0,base+39);
    gradient.addColorStop(0,'#11192800');gradient.addColorStop(1,'#111928ed');
    ctx.fillStyle=gradient;ctx.fillRect(0,base-8,width,height-base+8);
    const heading=cat!==undefined?catNames[cat]+(portrait?'的星夜':'毕业啦'):n===lastStop?'千关有你':n%100===0?n+' 关纪念':destination(n);
    const titleY=top+(short?58:90);
    text(ctx,cat!==undefined?(portrait?'星光合影   ·   Lv.'+partners[cat].tier:'最佳拍档   ·   Lv.10'):n===lastStop?'第 1,000 关   ·   远行篇完成':'远行篇   ·   第 '+n+' 关',x,titleY-36,14,courtyardInk.gold,'center',650);
    courtyardTitle(ctx,heading,x,titleY,Math.min(width*.105,42));
    const medalY=titleY+(base-titleY)*.435;
    const radius=Math.min(width*.136,(base-titleY)*.15);
    const beat=still?0:hop(age-100,1);
    if(volume!==undefined)constellation(ctx,volume,x,medalY,width*.89,radius*1.85,10,!!progress.records[travelId(n)]?.bloom,still?Infinity:age);
    halo(ctx,x,medalY,radius*1.65,'#ee9c32');
    if(cat!==undefined&&(progress.growth.streak?.best??0)>=20){
      for(const side of [-1,1]){
        glint(ctx,x+side*radius*1.63,medalY-radius*.42,7+beat*2);
        paw(ctx,x+side*radius*1.42,medalY+radius*.38,8,true);
      }
    }
    const hasPin=milestone&&progress.records[travelId(n)]?.keepsake;
    if(hasPin)waypointFinal(ctx,n,x,medalY,radius,still?Infinity:age);
    if(portrait){
      const side=radius*2.75;
      courtyardCat(ctx,cast,hero,{x:x-side/2,y:medalY-side*.6,w:side,h:side});
    }else if(hasPin)drawKeepsake(ctx,stationIndex(n),x,medalY,radius*(1+.15*beat));
    else if(cat===undefined)voyageMedal(ctx,n,x,medalY,radius*(1+.15*beat));
    else pendant(ctx,hero,x,medalY,radius*(1+.15*beat),true);
    const pinName=milestone?travelPins[stationIndex(n)]:'';
    if(milestone&&!short)text(ctx,(hasPin?'已收藏 · ':'按本站路线收集')+pinName,x,medalY+radius+16,13,courtyardInk.cream,'center',700);
    const seals=milestone?stampCount(progress.records,stationIndex(n)):0;
    const caption=cat!==undefined?(portrait?partners[cat].name:signature[cat])+'   ·   同行 '+partners[cat].boards+' 关':
      milestone&&graduation?catNames[earned.id]+'也毕业啦   ·   '+signature[earned.id]:
      n===lastStop?'共收集 '+stats.stars+' 颗星   ·   '+stats.paws+' 枚金爪章':
      short?(hasPin?'已收藏':'本站路线可得')+pinName+'   ·   印章 '+seals+'/4':'本站印章 '+seals+'/4    下一站 · '+destination(n+1);
    text(ctx,caption,x,base+32,Math.min(16,(width-34)/caption.length),courtyardInk.cream,'center',700);
    const chain=progress.growth.streak;
    const night=run?.motif!==undefined&&!replay?skyCaption(run,n,progress.sky):
      !replay&&milestone&&firstWin?scrollNames[volumeCount(n)-1]+' · 画卷 '+painted(n,volumeCount(n)-1)+'/10 笔':'';
    const line=replay?(chain?.best&&chain.best>=10?streakTitle(chain.best)+'   ·   最佳 '+chain.best+' 连胜':'已收进成长档案'):
      night?night+'  ·  '+stars(levelForRun(run!)!,run!)+' 星':(firstWin&&chain&&chain.current>=2?chain.current+'连胜 · ':'')+words.score+' '+run!.score+'  ·  '+stars(levelForRun(run!)!,run!)+' 星'+(rewardText?'  '+rewardText:'');
    text(ctx,line,x,base+64,line.length>24?11:14,courtyardInk.gold);
    if(replay)add('souvenir-back','回到成长档案',{x:22,y:primary+17,w:width-44,h:54},true);
    else {
      add('next',n===lastStop?words.home:words.next,{x:22,y:primary,w:width-44,h:54},true);
      const w=(width-28)/2,y=primary+62;
      link(n===lastStop?'levels':'home',n===lastStop?'选择关卡':words.home,{x:14,y,w,h:44});
      const sky=run?.dailyReview&&run.motif!==undefined&&n%100!==0;
      link(sky?'book-sky':volume!==undefined?'book-scroll':'book',sky?'星河漫游':volume!==undefined?'百关画卷':cat===undefined?'旅途勋章':'成长档案',{x:14+w,y,w,h:44});
    }
  }
  function resultScreen(){
    if(!game)return;const level=levelForRun(game.state)!,rating=stars(level,game.state);
    if(level.number===140&&!game.state.dailyReview){finaleScreen(false);return;}
    if(!game.state.levelId.startsWith('rescue-')&&isFestival(game.state,level.number)){celebrate(false);return;}
    drawCourtyard('result',level.chapter);
    if(level.stages[0].goal?.theme==='rescue'){
      scenes.rescueWin(ctx,cast,level.chapter,progress.companion,width,top,height-bottom,progress.reducedMotion?Infinity:clock-finishAt,tileCount(game.state.board),controls);
      return;
    }
    const {bellCat,goal}=level.stages[game.state.stageIndex],foundBell=bellCat!==undefined;
    const bestReveal=game.state.peakReveal??0;
    const cat=game.state.companionAtStart;
    const due=pendingMemory(cat),light=lightingAt(level.number);
    const memory=due?.level!==level.number && (light>=0||gift||foundBell||[6,9,15,24,35,50].includes(level.number)||goal?.kind==='dismantle'||recruitMilestones.includes(level.number))?undefined:due;
    const award=pageFor(level.number),age=clock-finishAt,still=progress.reducedMotion;
    if(award!==undefined&&!still&&host.art[roomKeys[award]])roomAir(ctx,award+1,width,height,age,false);
    const slot=level.number/3-1;
    const prize=level.number<=72&&level.number%3===0&&rewardText.includes(decorations[slot])?decorations[slot]:'';
    const peak=game.state.peakCombo??0;
    const craft=craftFor(level,game.state),crafted=completed(craft,game.state.craft?.marks??0);
    const evening=eveningAt(level.number,game.state);
    const perfect=sealed(game.state,level.number,rating);
    const takeaway=perfect?'无瑕印到手':evening>=0&&skilled(level,game.state)?eveningWin(evening,game.state):sunnyWindow(game.state)?'晒到太阳啦':game.state.paw?'金爪章到手':peak>=6?'一口气连了 '+peak+' 对':
      game.state.finalPairs?'默契一击':bestReveal>=6?'一下揭开 '+bestReveal+' 张':words.win;
    const headline=gift?words.gifted:foundBell?'风铃找回来了':goal?copyForGoal(goal).done:
      prize?prize+'到家啦':level.number===1?words.firstWin:level.number===2&&lessonSeen?'转弯也能连':takeaway;
    courtyardTitle(ctx,headline,width/2,top+43,Math.min(width*.094,39),host.photo?width-126:undefined);
    const wins=firstWin?progress.growth.streak?.current??0:0;
    feel.victory(ctx,width,top+82,level.number,game.state,still?999:age,award!==undefined||!!pawTask(level),wins);
    feel.finishSeal(ctx,host.art,game.state,width/2,top+116,age,still);
    for(let i=0;i<3;i++){
      const earned=i<rating,x=width/2+(i-1)*35;
      const dt=age-starLand(i),pop=still||!earned?0:hop(dt+30,3);
      const fall=still||!earned?0:Math.max(0,Math.min(1,-dt/145));
      if(!earned||fall>0)star(ctx,x,top+116,12,false,true);
      if(!earned||fall===1)continue;
      const sy=top+116-17*fall*fall;
      halo(ctx,x,sy,20+pop*2,'#eb8726');
      star(ctx,x,sy,(12+pop)*(1-fall),true,true);
      if(pop)glint(ctx,x+7,top+108,2*pop);
    }
    if(award!==undefined||pawTask(level)){
      const label=skinReward?'新外观':award===undefined?'旅行册':level.number>72?'看合影':'纪念牌';
      if(award===undefined)link('album',label+' ›',{x:width-85,y:top+63,w:80,h:44},false,label+'，打开旅行册');
      else{
        const x=width-78,y=top+84,pop=still?0:hop(age-500,4);
        courtyardPanel(ctx,{x:x-19,y:y-17,w:91,h:34},'tool');
        if(level.number<=72)charm(ctx,host.art,award,x,y,29+pop,true);
        else photoPair(progress.owned,progress.photos,award).forEach((id,i)=>
          catFace(ctx,host.art,id,{x:x-16+i*13,y:y-13+i*5-pop,w:21,h:21}));
        text(ctx,label+' ›',x+44,y,13,courtyardInk.cream,'center',650);
        controls.push({id:'album',label:label+'，打开旅行册',x:x-19,y:y-22,w:91,h:44});
      }
    }
    const primaryY=height-bottom-124;
    const sy=Math.min(height*.665,primaryY-75);
    const winner=gift?1:progress.companion;
    // Keep a full jump clear of both the stars and the score on short screens.
    const growth=cat!==undefined&&(earned.xp>prior.xp||earned.tier>prior.tier||earned.evolved&&!prior.evolved||earned.ready&&!prior.ready);
    const baseline=sy-(growth?38:0);
    const space=Math.max(36,baseline-top-164);
    const roomReward=foundBell||!!goal||!!prize;
    // Reserve separate space for the cat and the widest prop, even on tall phones.
    const reunion=evening===3&&!game.state.shortVisit&&skilled(level,game.state);
    const visit=sighting(level.number,progress.owned);
    const size=reunion?Math.min(width*.25,space*.55):Math.min(width*(visit===3?.56:roomReward?.55:.72),height*.34,space/(winner===7?1.18:1));
    const catY=baseline-size-27;
    const hero={x:(width-size)/2-(roomReward?size*.22:0),y:catY,w:size,h:size};
    const propX=width/2+size*.59;
    const glimpseSize=Math.min(size*(visit===2?.42:.62),width*(visit===2?.23:.32));
    // Leave the finish badge clear even at the tail's highest swing on short screens.
    const peekY=visit===0?Math.max(top+142+glimpseSize,catY+size*.45):Math.max(top+128+glimpseSize,catY+size*.1);
    const vx=visit===0?width-glimpseSize*.26:visit===1?propX:visit===2?width-glimpseSize*.49:width-glimpseSize*.57;
    const vy=visit===0||visit===2?peekY:catY+size*(visit===3?.98:.57);
    const helloAge=clock-flowerAt;
    const visitorLine=glimpse(ctx,cast,visit,vx,vy,glimpseSize,age,still,helloAge);
    // Keep both faces visible at the closest point of the calico's approach.
    if(visit===3)hero.x=Math.min(hero.x,vx-glimpseSize*.61-size);
    if(reunion){
      // Seven road companions join the active cat. The actual collection is unchanged.
      const castIds=catNames.map((_,id)=>id as CatId).filter(id=>id!==winner);
      castIds.splice(5,0,winner);
      castIds.forEach((id,i)=>{
        const x=width/2+size*((i%4)-2),y=catY-(i<4?size*.82:0);
        if(id===winner){hero.x=x;return;}
        const dy=still?0:hop(age-240-i*75,6);
        contact(ctx,x+size/2,y+size-3,size*.44,size*.06);
        courtyardCat(ctx,cast,id,{x,y:y-dy+(id?size*.076:0),w:size,h:size},still?0:blink(id,age));
      });
    }
    contact(ctx,hero.x+size/2,catY+size-3,size*.47,size*.058);
    if(!progress.reducedMotion&&age<820){
      feel.gather(ctx,table,hero,age);
    }
    const actAge=Math.min(age,clock-encoreAt);
    const bounds={...hero};
    // A first visit can plant a seed. Replaying level one with an established family remains a plain pet.
    const planting=firstWin&&level.number===1&&progress.owned.length===1&&progress.yard?.seed?.slot===0;
    controls.push({id:'pet-winner',label:planting?'碰一下小橘，一起埋花种':'摸摸'+catNames[winner],...bounds});
    if(visitorLine&&(still||age>550)){
      const w=Math.max(44,glimpseSize*(visit===0?.65:1)),h=visit===1?44:Math.max(44,glimpseSize*.87);
      controls.push({id:'flower-hello',label:visitorLine,x:Math.min(width-w,vx-w/2),
        y:visit===1?vy-glimpseSize*.11-h/2:vy-h,w,h});
    }
    const leap=winner===0||winner===5;
    const actSize=size*(leap?.87:winner===7?.94:.98);
    const pose={x:hero.x+(size-actSize)/2-(roomReward&&leap?size*.07:0),y:hero.y+size-actSize,w:actSize,h:actSize};
    ctx.save();
    if(wins>=3&&!reunion){
      const side=roomReward?-1:1,center=hero.x+size/2;
      for(let i=0;i<3;i++){
        const v=still?1:Math.min(1,Math.max(0,(age-240-i*135)/185));
        if(!v)continue;
        const x=center+side*size*(.38-.084*i),y=hero.y+size*(.26-.094*i);
        halo(ctx,x,y,17*v,'#feac54');
        paw(ctx,x,y,(6+2*Math.sin(v*Math.PI))*v,true);
      }
    }
    if(!still&&age<560&&finalCat!==undefined)feel.pounce(ctx,hero,age);
    if(still&&winner!==7||!actionCat(ctx,cast,winner,pose,actAge/(winner===7?1560:1160),still,.74)){
      if(!still)hero.y-=hop(actAge-(host.art.actions?1160:60),6);
      // The atlas leaves a strip of clear paper below the toes. The orange side pose does not.
      if(winner&&host.art.courtyardCats)hero.y+=size*.076;
      courtyardCat(ctx,cast,winner,hero,still?0:blink(winner,age));
    }
    ctx.restore();
    if(firstWin&&level.number===1&&progress.owned.length===1&&cast.roomProps){
      const k=still?1:Math.min(1,Math.max(0,((planting?age:clock-encoreAt)-130)/860));
      const pot=Math.min(70,size*.39),x=width/2+size*.47,y=catY+size-pot*.50;
      const u=planting?.15:k;
      const seedX=x-pot*(.52-u*.52),seedY=y+pot*(.09-.84*Math.sin(u*Math.PI));
      contact(ctx,x,y+pot*.5,pot*.38,pot*.075);
      planter(ctx,cast,x,y,pot,planting?0:Math.max(0,(k-.65)/.35));
      if(planting||k<1){halo(ctx,seedX,seedY,13);glint(ctx,seedX,seedY,4+Math.sin(k*6));}
      else if(clock-encoreAt<2300)butterfly(ctx,x+pot*.11,y-pot*.4,still?0:age/420);
    }
    if(!still&&crafted&&craftPair&&clock-craftAt<craftDuration){
      // A challenge finished on the very last pair follows the cat into the result.
      craftProp(ctx,host.art,craft,clock-craftAt,roomReward?width*.13:width*.86,catY+size*.35,Math.min(1.15,width/390));
    }
    if(!still&&encoreAt>=0)petDetail(ctx,winner,clock-encoreAt,width/2-size*.38,catY+size*.36,false);
    if(foundBell||goal&&goal.theme!=='nap'){
      const x=propX,y=catY+size;
      ctx.save();
      if(visit===2&&!still&&helloAge<1350){
        ctx.translate(x,catY);ctx.rotate(.17*Math.sin(helloAge/92)*(1-helloAge/1350));ctx.translate(-x,-catY);
      }
      paintPrize(ctx,host.art,x,y,size,foundBell,goal);
      ctx.restore();
      const h=Math.max(48,size*(foundBell?.9:goal?.kind==='dismantle'?.7:goal?.theme==='lamp'?.56:.35));
      const w=Math.max(50,size*.46);
      controls.push({id:'result-prop',label:'去猫屋看'+(foundBell?'风铃':copyForGoal(goal!).marker),x:x-w/2,y:y-h,w,h});
    }
    else if(prize||goal?.theme==='nap'){
      const place=goal?.theme==='nap'?2:slot;
      const room=Math.floor(place/4),item=place%4;
      const d=size*(room?.41:item===0?.72:.55);
      const basket=place===2;
      const x=propX,y=catY+size-d*(basket?.34:room?.45:.55);
      const w=Math.max(44,d*(room?1.4:item===0?.54:item===1?.68:1));
      const h=Math.max(44,d*(basket?.8:1.2));
      const lift=still?0:hop(age-460,8);
      if(basket)contact(ctx,x,catY+size-3,d*.41,d*.05);
      halo(ctx,x,y,d*.55);
      paintLevelProp(ctx,host.art,room,item,x,y-lift,d);
      controls.push({id:'result-prop',label:'去猫屋看'+decorations[place],x:x-w/2,y:y-h/2,w,h});
    }
    const r=!still&&finalPair&&age<360?boardLayout():undefined;
    const origins=r?finalPair!.map(i=>boardPoint(i,r)).sort((a,b)=>a.x-b.x):undefined;
    feel.scoreSlip(ctx,host.art,finalCat,width/2,sy,age,still,origins,r?.cell);
    if(growth)controls.push(scenes.bondGain(ctx,earned,prior,width/2,sy-37,still?900:age));
    text(ctx,words.score+'  '+game.state.score,width/2,sy,23,courtyardInk.cream,'center',650);
    const nextBasket=level.number===8&&progress.growth.cleared===8?'再过一关，给猫摆上'+decorations[2]:'';
    const placement=prize&&!foundBell&&!goal
      ?sceneNames[Math.floor(slot/4)]+(rewardText===prize?' · 已摆 '+(slot%4+1)+' / 4 件':' '+(slot%4+1)+'/4'):'';
    const retry=retryHint(level);
    const starTip=starTarget(level,rating,game.state);
    const resultLine=(evening>=0?starTip:'')||(placement?rewardText.replace(prize,placement):rewardText)
      || bestMessage || nextBasket || retry || (rating===2?starTip:'') || (bestReveal?'':game.state.continued?'这次有猫咪帮忙':'收得干干净净');
    const relayLine=relaySummary(game.state);
    const detail=visitorLine||resultLine||relayLine;
    if(detail){
      const pop=still?0:hop(age-sealAt,2);
      text(ctx,detail,width/2,sy+27-pop,13,pop||detail===visitorLine?courtyardInk.gold:resultLine?courtyardInk.dim:'#9ef3d9');
    }
    const rare=level.number<=120&&level.number%20===0?treasures[level.number/20-1]:undefined;
    const trial=trialTip(game.state);
    const route=postalRoute(level.number),sent=progress.records[level.id]?.letter!==undefined;
    const practice=landmarkAt(level.number);
    const stitch=game.state.motif===undefined?'':skyCaption(game.state,level.number,progress.sky);
    const newTale=leaves(earned.boards)>leaves(prior.boards)&&earned.boards>1;
    const brush=firstWin&&level.number>=10&&level.number%10===0;
    const volume=volumeCount(level.number)-1;
    if(brush){
      paintedAir(ctx,volume,width,top+120,catY+size,still?Infinity:age);
      if(level.number===100)constellation(ctx,volume,width/2,catY+size*.45,width*.86,size*.78,10,woven(game.state),still?Infinity:age);
    }
    const keepsake=trial||stitch||waypointResult(level.number,game.state)||outingResult(level.number,game.state)||(practice?(game.state.landmark===practice.steps?'练习完成':'再试一次')+' · 第 '+keepsakeLevel(practice.page)+' 关收集'+practice.name:route?(sent?level.label+' · 明信片已收好':'下次按顺序送信，收集明信片'):rare?'珍藏家具 · '+rare+'    在成长档案里摆放':
      level.number>140&&craft?level.label+' · '+(progress.records[level.id]?.stamp?'已盖上'+craftNames[craft]+'印章':'完成'+craftNames[craft]+'可盖章'):keepsakeHint(level.number));
    if(game.state.paw){
      const x=width/2+67,y=top+115;
      if(!finishName(game.state)){halo(ctx,x,y,18);paw(ctx,x,y,10,true);}
      petDetail(ctx,0,progress.reducedMotion?800:clock%2300,width/2+size*.4,catY+size*.24,progress.reducedMotion);
    }
    const freshSeed=!keepsake&&!trial&&progress.yard?.pageDay===growthToday().day&&progress.growth.dailyLevels[0]===level.number
      ?progress.yard?.printedDay===progress.growth.day&&progress.yard.lastPrint!==undefined?
        '庭院里 · '+titles[progress.yard.lastPrint]:progress.yard.seed?.slot===0?catNames[progress.yard.seed.cat]+'埋了颗花种，明天来看花':dayChapter(progress.yard.chapters!,true).line:'';
    const switched=cat!==undefined&&cat!==progress.companion;
    if(firstWin&&level.number===1&&progress.owned.length===1)text(ctx,planting?'碰一碰小橘，一起种花':'花种埋好了，明天来看花',width/2,sy+48,13,courtyardInk.gold);
    else if(perfect){
      sealMark(ctx,width/2-84,sy+48,still?8:8+3*Math.sin(Math.PI*Math.min(1,age/540)),true);
      text(ctx,'连揭 '+game.state.precision!.peak+' 手 · 无瑕印 '+stats.seals+'/99',width/2+9,sy+48,13,courtyardInk.gold);
    }
    else if(stitch&&!trial)text(ctx,stitch,width/2,sy+48,12,courtyardInk.gold);
    else if(visitorLine&&resultLine)text(ctx,resultLine,width/2,sy+48,12,courtyardInk.dim);
    else if(memory&&!trial){
      const line=switched?catNames[cat]+'陪你开局，回猫屋找'+decorations[roomPropActions.flat().indexOf(memory.action)]:
        prize?memoryLabel(memory.action)+'，留下「'+memory.title+'」':'和'+catNames[cat!]+'回猫屋 · '+memoryLabel(memory.action);
      text(ctx,line,width/2,sy+(detail?48:30),12,courtyardInk.gold);
    }
    else if(game.state.paw&&!keepsake&&headline!=='金爪章到手')text(ctx,'金爪章已收好',width/2,sy+48,13,courtyardInk.gold);
    else if(newTale&&!trial)text(ctx,storyLine(earned.id,earned.boards),width/2,sy+48,12,courtyardInk.gold);
    else if(keepsake)text(ctx,keepsake,width/2,sy+48,12,courtyardInk.gold);
    else if(brush)text(ctx,scrollNames[volume]+' · 画卷 '+painted(level.number,volume)+'/10 笔',width/2,sy+48,13,courtyardInk.gold);
    else if(crafted)text(ctx,craftToast(craft,true),width/2,sy+48,13,courtyardInk.gold);
    else if(bestMessage&&rewardText)text(ctx,bestMessage,width/2,sy+48,12,courtyardInk.gold);
    else if(retry&&resultLine!==retry)text(ctx,retry,width/2,sy+48,12,courtyardInk.gold);
    else if(starTip&&resultLine!==starTip)text(ctx,starTip,width/2,sy+48,12,courtyardInk.gold);
    else if(nextBasket&&rewardText)text(ctx,nextBasket,width/2,sy+48,12,courtyardInk.gold);
    else if(relayLine&&resultLine)text(ctx,relayLine,width/2,sy+48,12,'#9ef3d9');
    else if(cutStar(level,game.state))text(ctx,'巧拆 '+game.state.cuts+' 次 · 摘下第三颗星',width/2,sy+48,12,courtyardInk.gold);
    else if(freshSeed)text(ctx,freshSeed,width/2,sy+48,12,courtyardInk.gold);
    // Keep the statistics and the share target clear, even on short phones.
    if(rare&&space>=86){
      const y=baseline-51-(still?0:5*Math.sin(Math.min(age,1300)/1300*Math.PI));
      for(const x of [28,width-28])pendant(ctx,winner,x,y,14,true);
    }
    const nextLabel=game.state.dailyReview?(growthToday().dailyGranted?words.home:'再重温一关'):
      gift?'和花花一起连':level.number===72?!rewardRoomVisited?'去屋顶看星星':progress.growth.journeyCleared?'去第 73 关':'开启再访篇':
      level.number===140?'回猫屋看看':words.next;
    const roomFirst=!rewardRoomVisited&&!game.state.dailyReview&&(foundBell||level.number===24);
    add(roomFirst?(foundBell?'bell-room':'lamp-room'):'next',roomFirst?(foundBell?'把风铃挂到窗边':'把台灯带回书桌'):nextLabel,{x:22,y:primaryY,w:width-44,h:54},true);
    const footer=height-bottom-58;
    const roomLink=light>=0&&!memory?['visit-light','去看'+alternateLight[light]]:gift?['meet-flower','陪花花听风铃']:foundBell?['bell-room','去猫屋看风铃']:level.number===9?['basket-room','去猫屋看睡篮']:
      level.number===6?['plant-room','去猫屋看花盆']:level.number===3?['curtain-room','去猫屋拉窗帘']:
      level.number===15?['pencil-room','去书桌拨笔']:level.number===24?['lamp-room','去书桌点灯']:
      level.number===35&&!memory?['reward-play','去追毛线球']:level.number===50&&!memory?['reward-play',progress.growth.cleared===50?'和猫玩茶笺':'去茶室听一听']:
      goal?.kind==='dismantle'&&!memory?['reward-play','去屋顶追星光']:undefined;
    const recruitIndex=recruitMilestones.indexOf(level.number);
    const recruitCat=(recruitIndex+2) as CatId;
    const canMeet=recruitIndex>=0&&!progress.owned.includes(recruitCat)&&availableCats(progress.growth).includes(recruitCat);
    // Leave the headline, performance summary and album clear even at 320 px.
    const tagX=Math.round(width*.45)-48;
    const right={x:tagX+100,y:footer,w:width-tagX-106,h:44};
    controls.push(scenes.wishTag(ctx,progress.wishes,tagX,footer,wishGain));
    if(nextLabel!==words.home||roomFirst)link('home',words.home,{x:4,y:footer,w:tagX-8,h:44});
    if(roomFirst)link('next',words.next,right);
    else if(trial)link('trial-retry','再试一次',right);
    else if(rare&&!canMeet&&!roomLink)link('book-rare','摆放珍藏',right);
    else if(sent)link('read-mail','看明信片',right);
    else if(game.state.motif!==undefined&&level.number%100===0)link('book-scroll','百关画卷',right);
    else if(game.state.motif!==undefined&&game.state.dailyReview)link('book-sky','星河漫游',right);
    else if(newTale&&!canMeet&&!roomLink&&!memory)link('book-story',catNames[earned.id]+'小传',right);
    else if(brush&&level.number>140)link('book-scroll',scrollNames[volume]+' '+painted(level.number,volume)+'/10',right);
    else if(level.number>140)link('book','成长档案',right);
    else if(roomLink&&!canMeet)link(roomLink[0],roomLink[1],right);
    else if(firstWin&&thresholds.includes(level.number)&&!canMeet&&!memory)link('patio',level.number===1?'去看花圃':'布置新摆件',right);
    else if(progress.yard?.pageDay===growthToday().day&&progress.wishes?.played!==growthToday().day&&
      !memory&&!canMeet&&level.number!==1&&nextLabel!==words.home&&rating===3)
      link('wish-day',dayChapter(progress.yard.chapters!,true).button,right);
    else if(nextLabel!==words.home){
      const visit=switched?'陪'+catNames[cat]+'留回忆':'去留下回忆';
      link(canMeet?'reward-recruit':memory?'result-memory':rating<3?'retry-stars':'levels',canMeet?'去寻访'+catNames[recruitCat]:memory?visit:rating<3?'再试一次拿星':'选择关卡',right);
    }
  }
  function mailScreen(){
    const n=letters[mailIndex],place=letterScene(n);
    const id=progress.records[travelId(n)].letter!;
    drawCourtyard('menu',place+1);
    const x=width/2,foot=height-bottom-52,span=Math.min(width-34,404),h=Math.min(span*1.08,foot-top-180);
    const y=top+88+Math.max(0,(foot-top-180-h)*.34);
    courtyardTitle(ctx,destination(n),x,top+31,Math.min(32,width*.084));
    text(ctx,'第 '+n+' 关   ·   明信片 '+(mailIndex+1)+' / '+letters.length,x,top+66,13,courtyardInk.gold);
    postcard(ctx,cast,{x:x-span/2,y,w:span,h},place,progress.skin??0,[id],
      catNames[id]+(n%stationSize===14?'的回信':'的来信'),n%stationSize===14);
    letter(ctx,x+span/2-31,y+h-22,24,true);
    text(ctx,letterText(n),x,y+h+38,Math.min(17,(width-32)/19),courtyardInk.cream,'center',650);
    const w=(width-20)/3;
    link('mail-prev','上一张',{x:10,y:foot,w,h:44},mailIndex===0);
    link('mail-back',mailReturn==='trip'?'回地图':'回结算',{x:10+w,y:foot,w,h:44});
    link('mail-next','下一张',{x:10+2*w,y:foot,w,h:44},mailIndex===letters.length-1);
  }
  function levelsScreen(){
    drawMenu();
    const catalog=journeyPage?journeyLevels:campaignLevels;
    const chapterLevels=catalog.slice(chapter*12,chapter*12+12);
    const mastery=chapterMastery(chapterLevels,progress.records);
    const titles=host.art.roomTitles,tw=Math.min(185,width-164),th=tw*88/288;
    if(titles)ctx.drawImage(titles,chapter%2*288,Math.floor(chapter/2)*88,288,88,(width-tw)/2,top+31-th/2,tw,th);
    else courtyardTitle(ctx,sceneNames[chapter],width/2,top+31,Math.min(35,width*.088));
    const masteryLine='本章星星 '+mastery.earned+' / '+mastery.total;
    text(ctx,masteryLine,width/2,top+70,13,courtyardInk.gold,'center',650);
    for(const side of [-1,1])star(ctx,width/2+side*73,top+69,6.5,true,true);
    link('chapter-prev','上一章',{x:8,y:top+9,w:65,h:44},chapter===0);
    link('chapter-next','下一章',{x:width-73,y:top+9,w:65,h:44},chapter===5);
    if(reached(progress.growth)>=140){
      const third=(width-24)/3;
      for(const [i,tag] of ['main','journey','trip'].entries())link('levels-'+tag,['初遇篇','再访篇','远行篇'][i],{x:12+i*third,y:top+88,w:third,h:44});
      ctx.fillStyle=courtyardInk.gold;ctx.fillRect(21+(journeyPage?third:0),top+129,third-18,2);
    }else{
      link('levels-main','初遇篇 · 1—72',{x:22,y:top+88,w:width/2-22,h:44},false);
      link('levels-journey',progress.growth.cleared<72?'再访篇 · 72关后':'再访篇 · 73—140',{x:width/2,y:top+88,w:width/2-22,h:44},progress.growth.cleared<72);
      ctx.fillStyle=courtyardInk.gold;ctx.fillRect(journeyPage?width/2+12:34,top+129,width/2-46,2);
    }
    const gap=10,w=(width-54)/3,h=Math.min(108,(height-top-bottom-237)/4),start=top+144;
    const cleared=journeyPage?totalCleared(progress.growth):progress.growth.cleared;
    chapterLevels.forEach((level,i)=>{
      const r={x:17+i%3*(w+gap),y:start+Math.floor(i/3)*(h+10),w,h};
      const locked=level.number>cleared+1,current=level.number===cleared+1;
      const event=milestoneAt(level.number,progress.owned),reward=event?.label;
      const stage=level.stages[0],puzzle=stage.board.puzzle,record=progress.records[level.id];
      const special=eveningAt(level.number);
      const title=special>=0?eveningTitle(special,level.number):craftNames[craftFor(level)]||(puzzle?puzzleNames[puzzle.kind]:stage.goal?copyForGoal(stage.goal).title:stage.label??level.label);
      if(i%3){
        ctx.fillStyle=locked?'#af916174':'#f1c172';ctx.fillRect(r.x-gap,r.y+h/2-1,gap,2);
        if(!locked)glint(ctx,r.x-gap/2,r.y+h/2,3.5);
      }
      levelPaper(ctx,host.art,r,current,locked,!!event);
      if(event){
        milestoneIcon(ctx,host.art,event,r.x+w*.16,r.y+h*.25,Math.min(30,w*.24));
      }
      const numberSize=w<100&&level.number>99?22:26;
      text(ctx,String(level.number),r.x+w/2,r.y+h*.34,numberSize,locked?event?'#f0d9b5':'#adadad':current?'#893117':'#47312e','center',750);
      const seal=!locked&&sealTarget(level.number);
      if(seal)sealMark(ctx,r.x+(event?w-13:13),r.y+12,9,record?.flawless);
      if(!locked&&pawTask(level)){
        const x=r.x+w-13,y=r.y+13;
        ctx.fillStyle=record?.paw?'#994b25':'#554644';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();
        paw(ctx,x,y,7,!!record?.paw);
      }
      if(record)for(let s=0;s<3;s++)star(ctx,r.x+w/2+(s-1)*16,r.y+h-11,6.5,s<record.stars,'paper');
      const description=locked?reward:current&&!puzzle&&!stage.goal?'当前关':title;
      if(description)text(ctx,description,r.x+w/2,r.y+h*(record?.605:.69),12,locked?'#ffda9b':'#663e25','center',600);
      controls.push({id:'level:'+level.id,label:'第 '+level.number+' 关 '+title+(seal?record?.flawless?'，已有无瑕印':'，可挑战无瑕印':'')+(reward?'，'+reward:'')+(record?'，'+record.stars+' 星，最高 '+record.score+' 分':'')+(locked?'，待解锁':current?'，当前关':''),...r,disabled:locked});
    });
    if(mastery.next){
      link('back','返回',{x:22,y:height-bottom-53,w:width/2-22,h:44});
      add('mastery:'+mastery.next.id,'补星 · 第 '+mastery.next.number+' 关',{x:width/2,y:height-bottom-53,w:width/2-22,h:44},true,false,15);
    }else link('back','返回',{x:22,y:height-bottom-53,w:width-44,h:44});
  }
  function catsScreen(){
    drawMenu();
    const bound=game?.state.phase!=='won'?game?.state.companionAtStart:undefined;
    const skill=albumSkill(progress.companion),fit=pickingOpener?openingFits():{};
    heading(words.cats,Object.keys(fit).length?'本关推荐 · 打出伙伴专长，妙手 +2':bound!==undefined&&bound!==progress.companion?skill+' · 本局回忆记给'+catNames[bound]:skill+' · '+catActs[progress.companion]);
    link('book','成长档案',{x:6,y:top+11,w:86,h:44});
    link('album','旅行册 ›',{x:width-91,y:top+11,w:83,h:44});
    const gap=10,w=(width-54)/2,h=Math.min(163,(height-top-bottom-184)/4),start=top+92;
    const upcoming=catNames.findIndex((_,i)=>!progress.owned.includes(i as CatId));
    catNames.forEach((name,index)=>{
      const id=index as CatId,owned=progress.owned.includes(id),r={x:22+index%2*(w+gap),y:start+Math.floor(index/2)*(h+8),w,h};
      const current=progress.companion===id;
      const unlock=id===1?flowerGiftLevel:recruitMilestones[id-2];
      const label=current?words.accompanyActive:owned?talents[id]:
        id===1?'第 '+flowerGiftLevel+' 关相遇':
          unlock?totalCleared(progress.growth)<unlock?'第 '+unlock+' 关开放':'可以寻访':'后续开放';
      const next=index===upcoming;
      const memories=partners[id].memories;
      portrait(ctx,cast,r,id,owned,next,current,name,label,memories,partners[id].tier,fit[id]);
      controls.push({id:'cat:'+id,label:name+(fit[id]?' '+fit[id]+' ':' ')+(owned?'Lv.'+partners[id].tier+'，'+(current?words.accompanyActive:words.accompany)+'，'+talents[id]+'，'+albumSkill(id)+'，回忆 '+memories+'/3，'+catActs[id]:label),...r,disabled:!owned,pressed:current});
    });
    const slot=(width-44)/3;
    link('back','返回',{x:22,y:height-bottom-53,w:slot,h:44});
    link('memories','回忆册',{x:22+slot,y:height-bottom-53,w:slot,h:44});
    add('recruit',progress.owned.length===8?'八猫合照':'寻访猫咪',{x:22+slot*2,y:height-bottom-53,w:slot,h:44},true,false,14);
  }
  function memoriesScreen(){
    drawMenu();
    const name=catNames[memoryCat],age=clock-petAt,count=countMemories(progress.memories,memoryCat);
    const cleared=totalCleared(progress.growth),available=readyBits(progress.memories,memoryCat,cleared);
    heading(name+'的回忆',age<2300?name+catLines[memoryCat]:count===3?'3 / 3 段 · 专属窝垫已铺好':'已留下 '+count+' / 3 段 · 集齐获得专属窝垫');
    const r={x:width/2-44,y:top+89,w:88,h:88};
    if(count===3)cushion(ctx,memoryCat,width/2,r.y+79,.72);
    const pose=petPose(memoryCat,age,progress.reducedMotion);
    ctx.save();ctx.translate(width/2+pose.x*.45,r.y+77+pose.y*.35);ctx.rotate(pose.angle);ctx.scale(pose.size,pose.size);
    const poseRect={x:-44,y:-77,w:88,h:88};
    if(!actionCat(ctx,cast,memoryCat,poseRect,age/1640,progress.reducedMotion))courtyardCat(ctx,cast,memoryCat,poseRect);
    ctx.restore();
    petDetail(ctx,memoryCat,age,width/2+33,r.y+20,progress.reducedMotion);
    controls.push({id:'memory-pet',label:'摸摸'+name,...r});
    link('memory-prev','‹ 换一只',{x:18,y:top+109,w:92,h:44},progress.owned.length<2);
    link('memory-next','换一只 ›',{x:width-110,y:top+109,w:92,h:44},progress.owned.length<2);
    const space=height-top-bottom-259,h=Math.min(118,space/3),gap=Math.min(16,Math.max(8,(space-h*3)/4));
    routesFor(progress.memories,memoryCat).forEach((route,i)=>{
      const saved=!!((progress.memories?.[memoryCat]?.savedMask??0)&(1<<i)),ready=!!(available&(1<<i));
      const locked=!ready&&route.level>cleared+(route.home?0:1);
      const r={x:21,y:top+186+i*(h+gap),w:width-42,h};
      courtyardPanel(ctx,r,locked?'muted':saved?'selected':'normal');
      const status=locked?'第 '+route.level+' 关开启':saved?'回看  ›':ready?'去猫屋  ›':'带'+name+'去第 '+route.level+' 关  ›';
      const size=Math.min(h-32,r.w*.23),tx=r.x+size+26;
      const slot=roomPropActions[route.chapter].findIndex(a=>a===route.action);
      memoryPrint(ctx,host.art,memoryCat,route.chapter,slot,r.x+13,r.y+(h-size)/2,size,saved);
      text(ctx,route.title,tx,r.y+h*.24,Math.min(18,r.w*.059),courtyardInk.cream,'left',650);
      text(ctx,sceneNames[route.chapter]+' · '+memoryLabel(route.action),tx,r.y+h*.51,12,courtyardInk.dim,'left');
      text(ctx,status,r.x+r.w-15,r.y+h*.78,13,courtyardInk.gold,'right',650);
      controls.push({id:'memory:'+i,label:route.title+'，'+(saved?'已留下，':ready?'回猫屋留下回忆，':'')+status,...r,disabled:locked});
    });
    link('memories-back',memoryReturn==='journal'?'返回档案':'返回图鉴',{x:22,y:height-bottom-53,w:width-44,h:44});
  }
  function roomCount(){
    if(hasTeaNote())return '茶笺已收好';
    const placed=placedDecor(roomChapter+1),ready=roomChapter===0?host.art.roomProps:host.art.laterRoomProps;
    return (!ready&&placed?'已收集 ':'已摆 ')+placed+' / 4 件';
  }
  function roomScreen(){
    const first=roomChapter*4,placed=placedDecor(roomChapter+1);
    const atlasKey=roomChapter===0?'roomProps':'laterRoomProps';
    const propsReady=!!host.art[atlasKey];
    drawCourtyard('room',roomChapter+1);
    const live=!progress.reducedMotion&&!!host.art[roomKeys[roomChapter]];
    if(live)roomAir(ctx,roomChapter+1,width,height,clock,false);
    if(propsReady&&roomChapter===0&&placed>=1){
      ctx.fillStyle='rgba(32,34,47,'+(1-curtainProgress())*.24+')';
      ctx.fillRect(0,0,width,height);
    }
    const margin=20,ledgerWidth=width-margin*2,footer=height-bottom-53;
    const extra=Math.min(32,Math.max(0,(height-top-bottom-590)*.21));
    const ledgerY=footer-70-extra,slotHeight=60+extra;
    const hasBasket=propsReady&&roomChapter===0&&placed>=3,hasChime=propsReady&&roomChapter===0&&placed===4;
    const shelf=Math.min(ledgerY-28,height*.681);
    const scene=drawRoomProps(roomChapter+1,shelf);
    const onShelf=(progress.display??0)&1<<roomChapter;
    const roofPlay=roomChapter===5&&!!play;
    const sy=top+(roofPlay?127:Math.min(177,Math.max(142,(shelf-top)*.43)));
    const size=roofPlay?56:Math.min(width*.21,83);
    // 矮屏的星星挂饰会升到藏品架旁，给摆动和点按都留出空间。
    const besideStar=roomChapter===5&&!roofPlay&&scene.y+propRect(6,0).y*scene.scale<sy+size*.65;
    const sx=besideStar?scene.x+169*scene.scale:width*.15;
    if(onShelf)shelfDisplay(ctx,roomChapter,sx,sy,size,progress.reducedMotion?Infinity:clock-Math.max(roomEnteredAt,treasureAt));
    let hook=0;
    for(const b of partners)if(b.id&&b.tier===10&&playRooms[b.id]===roomChapter)
      hangingSeal(ctx,b.id,width-27-38*hook++,top+133,b.id===roomCat);
    if(live)roomAir(ctx,roomChapter+1,width,height,clock,true);
    const captionY=Math.min(shelf+52,ledgerY-14);
    const shade=ctx.createLinearGradient(0,captionY-23,0,captionY+24);
    shade.addColorStop(0,'#17152600');shade.addColorStop(.5,'#151324bd');shade.addColorStop(1,'#15132400');
    ctx.fillStyle=shade;ctx.fillRect(0,captionY-23,width,47);
    if(top+90>height*.13){
      const band=ctx.createLinearGradient(0,0,0,top+145);
      band.addColorStop(0,'#111c2b00');band.addColorStop(.61,'#111c2b8a');band.addColorStop(1,'#111c2b00');
      ctx.fillStyle=band;ctx.fillRect(0,0,width,top+145);
    }
    const titles=host.art.roomTitles,tw=Math.min(210,width*(roomChapter===5 ? .5 : .56)),th=tw*88/288;
    const cx=width*(roomChapter===0&&placed ? .55 : .5);
    if(titles){
      ctx.save();ctx.shadowColor='#170f1cba';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
      ctx.drawImage(titles,roomChapter%2*288,Math.floor(roomChapter/2)*88,288,88,cx-tw/2,top+35-th/2,tw,th);
      ctx.restore();
    }else courtyardTitle(ctx,sceneNames[roomChapter],cx,top+39,Math.min(width*.11,47));
    controls.push(scenes.wishTag(ctx,progress.wishes,5,top+9,undefined,true));
    const snap={x:width-65,y:top+9,w:60,h:44};
    courtyardPanel(ctx,{...snap,y:snap.y+7,h:30},'tool');
    link('take-photo','拍照',snap,false,'拍纪念照和换胸针');
    traces(ctx,scene.x+scene.scale*143,scene.y+scene.scale*266,8*scene.scale,partners[roomCat],latestPin);
    const cat=roomCat,waiting=waitingRoute(cat),here=waitingRoute(cat,roomChapter);
    const light=totalCleared(progress.growth)>=lightLevel(roomChapter),alt=!!((progress.roomLight??0)&(1<<roomChapter));
    if(light){
      const label=alt?'切回原景':alternateLight[roomChapter];
      const r={x:width-106,y:top+61,w:96,h:44};
      courtyardPanel(ctx,{...r,y:r.y+7,h:30},alt?'selected':'normal');
      text(ctx,label,r.x+48,r.y+22,13,courtyardInk.gold,'center',650);
      controls.push({id:'room-light',label:'切换到'+label,pressed:alt,...r});
    }
    if(waiting&&!here){
      const r={x:12,y:top+61,w:width-(light?125:24),h:44};
      link('room-story','下一段 · '+waiting.title+' ›',r);
    }else text(ctx,alt?alternateLight[roomChapter]:roomCount(),width/2,top+81,13,courtyardInk.gold,'center',650);
    function propControl(id:string,label:string,bounds:Rect,pressed?:boolean){
      const w=Math.max(44,bounds.w*scene.scale),h=Math.max(44,bounds.h*scene.scale);
      controls.push({id,label,pressed,x:Math.max(0,Math.min(width-w,scene.x+(bounds.x+bounds.w/2)*scene.scale-w/2)),
        y:scene.y+(bounds.y+bounds.h/2)*scene.scale-h/2,w,h});
    }
    if(scene.visitor)propControl('room-guest',scene.visitor.label,scene.visitor);
    const rx=scene.center,nested=(basketProgress()||life.basket())===1;
    if(!hasBasket||!nested)propControl('pet','摸摸'+catNames[cat],{x:rx-48,y:hasChime?98:150,w:100,h:hasChime?141:89});
    if(!placed&&roomChapter<=1)text(ctx,roomReaction()||'摸摸'+catNames[cat],width/2,captionY,13,courtyardInk.cream,'center',650);
    if(propsReady&&roomChapter===0&&placed>=1){
      const open=curtain?.to===1;
      propControl('room-curtain',open?'拉回窗帘':'拉开窗帘',scene.handle,open);
      if(placed>=2)propControl('room-plant','小花盆，让'+catNames[cat]+'闻一下',flowerpotBounds);
      const message=roomReaction()||(roomReturn==='result'&&game?.state.levelId==='12'&&placed===4?'找回的风铃挂好了，点一下':
        placed===3&&!progress.owned.includes(1)?'第 20 关花花来作伴，先试试睡篮':
        placed===1?'点一下窗帘':placed===2?'点窗帘或花盆':'点窗台上的摆件');
      text(ctx,message,width/2,captionY,13,courtyardInk.cream,'center',650);
    }
    if(hasBasket){
      const catName=catNames[cat],done=basketProgress()===1;
      const bounds=sleepBasketBounds;
      controls.push({id:'room-basket',label:done?catName+'已窝进藤编睡篮':'藤编睡篮，让'+catName+'进去',
        pressed:basketAt!==undefined,x:scene.x+bounds.x*scene.scale,y:scene.y+bounds.y*scene.scale,
        w:bounds.w*scene.scale,h:Math.max(44,bounds.h*scene.scale)});
    }
    if(hasBasket&&nested)propControl('pet','摸摸'+catNames[cat],{x:rx-35,y:141,w:70,h:66});
    if(hasChime)propControl('room-chime','拨响风铃',scene.bell);
    if(fiveReady()||!cat&&!roomChapter&&pawAt===petAt&&clock-pawAt<1150){
      const rest=nested;
      const px=scene.x+(rx+(rest?78:hasChime?-31:-14))*scene.scale;
      const py=scene.y+(rest?215:hasChime?170:181)*scene.scale;
      scenes.highFive(ctx,px,py,clock-petAt,fiveReady()?-1:clock-pawAt,orange.tier>=5,progress.reducedMotion,rest,scene.scale);
      if(fiveReady())controls.push({id:'high-five',label:'和小橘碰爪',x:px-26,y:py-26,w:52,h:52});
    }
    if(propsReady&&roomChapter===1&&placed>=1){
      propControl('room-pencil','笔筒，让'+catNames[cat]+'拨一下笔',pencilPotBounds);
      if(placed===4)propControl('room-lamp',lamp?.to===1?'关掉小台灯':'点亮小台灯',deskLampBounds,lamp?.to===1);
      text(ctx,roomReaction()||(placed===4?'点一下台灯，让猫陪你坐坐':'点一下笔筒'),width/2,captionY,13,courtyardInk.cream,'center',650);
    }
    if(hasTeaNote()){
      propControl('room-note','拨一拨茶笺',teaNoteBounds);
      text(ctx,roomReaction()||'点点茶笺，逗逗'+catNames[cat],width/2,captionY,13,courtyardInk.cream,'center',650);
    }else if(propsReady&&roomChapter){
      for(let i=0;i<placed;i++){
        const action=roomPropActions[roomChapter][i];
        if(action==='room-lamp'||action==='room-pencil')continue;
        const r=propRect(roomChapter+1,i),w=Math.max(44/scene.scale,Math.min(65,r.w*.58));
        let cx=r.x+r.w/2,cy=r.y+r.h/2;
        if(roomChapter===4&&i===0)cy=251;
        if(roomChapter===4&&i===1)cy=199;
        if(roomChapter===2&&i===3){cx=119;cy=185;}
        if(roomChapter===1&&i===2)cx=259;
        if((roomChapter===2&&i===1)||(roomChapter===5&&i===2))cy=258;
        const h=Math.max(44/scene.scale,Math.min(51,r.h*.72));
        propControl(action,'点一下'+decorations[first+i],{x:cx-w/2,y:cy-h/2,w,h});
      }
      if(roomChapter>1)text(ctx,roomReaction()||(placed?'点点摆件，逗逗'+catNames[cat]:'摸摸'+catNames[cat]),width/2,captionY,13,courtyardInk.cream,'center',650);
    }
    if(onShelf)controls.push({id:'room-keepsake',label:treasures[roomChapter],x:sx-size*.48,y:sy-size*.4,w:size*.96,h:size*.8});
    if(placed&&!propsReady&&host.scenery){
      if(host.scenery.missing.has(atlasKey)){
        add('retry-art','摆件没加载好，点此重试',{x:margin,y:ledgerY,w:ledgerWidth,h:56},false,false,15);
      }else text(ctx,'正在摆放…',width/2,ledgerY+30,15,courtyardInk.cream);
    }else {
      const wash=ctx.createLinearGradient(0,ledgerY-8,0,footer+4);
      wash.addColorStop(0,'#131c2800');wash.addColorStop(.36,'#121b2bc7');wash.addColorStop(1,'#131c2880');
      ctx.fillStyle=wash;ctx.fillRect(0,ledgerY-8,width,slotHeight+22);
      ctx.fillStyle='#e2b46b69';ctx.fillRect(margin,footer-4,ledgerWidth,1);
      glint(ctx,width/2,footer-4,3.6);
      const slot=ledgerWidth/4,actions:readonly (MemoryAction|undefined)[]|undefined=roomPropActions[roomChapter];
      const focus=guidedAction??here?.action;
      // 光点指向真实摆件，位置随窗帘把手和摆件触区移动，不拦截触摸。
      const since=clock-roomEnteredAt,age=roomCue?clock-roomCue.at:Infinity;
      const firstHint=!roomCue&&petAt<roomEnteredAt&&since<3200?actions?.[placed-1]:undefined;
      const target=age<650?roomCue?.id:focus??firstHint;
      const hot=target&&controls.find(c=>c.id===target);
      if(hot){
        const dx=hot.x+hot.w*.72,dy=Math.max(top+115,hot.y+hot.h*.17);
        const still=progress.reducedMotion;
        const pulse=still?0:Math.sin(since/230);
        const size=still?6:age<650?9*(1-age/650):6+1.8*pulse;
        const sy=dy-(!still&&age<650?16*age/650:0);
        if(!still)halo(ctx,dx,sy,2.3*size,'#ffb535');
        glint(ctx,dx,sy,size);glint(ctx,dx-7,sy+5,size*.47);
      }
      decorations.slice(first,first+4).forEach((label,i)=>{
        const needed=(first+i+1)*3,owned=i<placed;
        const x=margin+i*slot,center=x+slot/2;
        const action=owned&&propsReady?actions?.[i]:undefined;
        const rested=action==='room-basket'&&basketProgress()===1;
        const pressed=action==='room-curtain'?curtain?.to===1:action==='room-basket'?basketAt!==undefined:action==='room-lamp'?lamp?.to===1:undefined;
        const story=action&&action===focus;
        const fresh=action&&roomCue?.id===action&&age<650,lit=story||pressed||fresh;
        const thumbY=ledgerY+12+extra/2;
        const lift=fresh&&!progress.reducedMotion?hop(age,4):0;
        if(i){
          ctx.fillStyle='#d6bb834a';ctx.fillRect(x,ledgerY+15+extra,1,37);
        }
        if(lit){
          halo(ctx,center,thumbY,slot*.49,'#f2a74c');
          ctx.fillStyle=courtyardInk.gold;ctx.fillRect(x+14,ledgerY+slotHeight+3,slot-28,2);
          if(story)glint(ctx,center+17,thumbY-5,5);
        }
        ctx.save();ctx.globalAlpha=owned?1:.45;
        paintLevelProp(ctx,host.art,roomChapter,i,center,thumbY-lift,21+extra*.83);
        ctx.restore();
        text(ctx,label,center,ledgerY+34+extra,Math.min(14,ledgerWidth/21),owned?courtyardInk.cream:'#c8bba9','center',650);
        const status=story?'留下回忆':action==='room-curtain'&&pressed?'点按拉回':action==='room-lamp'&&pressed?'点按关灯':rested?'猫窝好了':
          action?lights&&['room-lights','room-glow'].includes(action)?'熄灯':propVerbs[first+i]:owned?propsReady?'已摆好':'待显示':'第 '+needed+' 关';
        text(ctx,status,center,ledgerY+52+extra,12,action?courtyardInk.gold:courtyardInk.dim);
        if(action){
          controls.push({id:'room-item-'+action.slice('room-'.length),label:label+'，'+status,pressed,x,y:ledgerY,w:slot,h:slotHeight});
        }
      });
    }
    if(play)playWithCat(ctx,controls,cat,play,width,top,shelf,scene.x+scene.center*scene.scale,scene.scale,clock,progress.reducedMotion);
    const third=ledgerWidth*.212;
    link('room-prev','‹ 上一处',{x:margin,y:footer,w:third,h:44},!roomChapter);
    const gate={x:margin+third,y:footer,w:third,h:44};
    courtyardPanel(ctx,{...gate,y:footer+6,h:32},'tool');
    text(ctx,'庭院',gate.x+gate.w/2,footer+22,15,courtyardInk.gold,'center',700);
    controls.push({id:'garden',label:'猫咪庭院',...gate});
    link('room-back',roomReturn==='journal'?'返回档案':roomReturn==='orange'||roomReturn==='friend'?'返回成长':roomReturn==='result'?'返回结算':roomReturn==='memories'?'返回回忆册':roomReturn==='recruit'?'返回寻访':words.home,{x:margin+third*2,y:footer,w:ledgerWidth-third*3,h:44});
    link('room-next','下一处 ›',{x:margin+ledgerWidth-third,y:footer,w:third,h:44},roomChapter===5);
  }
  function recruitBack(inHeader=false){
    const label=recruitReturn==='result'?'返回结算':'返回图鉴';
    if(inHeader){
      link('recruit-back',label,{x:8,y:top,w:86,h:44});
      if(paperGift)link('album','看相纸 ›',{x:width-94,y:top,w:86,h:44},false,'看花灯相纸');
      return;
    }
    const y=height-bottom-54;
    link('recruit-back',label,{x:22,y,w:paperGift?width/2-22:width-44,h:44});
    if(paperGift)link('album','看花灯相纸 ›',{x:width/2,y,w:width/2-22,h:44});
  }
  function paintCard(c:CanvasRenderingContext2D,age:number){
    const coat:Cast=Object.create(cast);
    coat.charm=(c,id,x,y,r)=>drawPendant(c,id,x,y,r,look);
    printCard(c,coat,progress,partners[model],place,look,latestPin,progress.growth.streak?.best??0,age);
  }
  function studioScreen(){
    drawCourtyard('room',place+1);
    ctx.fillStyle='#0e162bbf';ctx.fillRect(0,0,width,height);
    const all=progress.owned.length===8,x=width/2,foot=height-bottom-56;
    const span=Math.min(420,width-32),left=x-span/2;
    const room=foot-top-(all?207:114),w=Math.min(span,room*1.25);
    const y=top+65+Math.max(0,room-w*.8)*.43;
    const b=partners[model],worn=dressed(progress.wardrobe,model)===look;
    const own=collected(progress.wardrobe,model,look);
    courtyardTitle(ctx,catNames[model]+'的纪念照',x,top+32,Math.min(30,span*.087));
    if(progress.owned.length>1){
      link('model-prev','‹',{x:left,y:top+9,w:48,h:44},false,'上一只猫');
      link('model-next','›',{x:left+span-48,y:top+9,w:48,h:44},false,'下一只猫');
    }
    ctx.save();ctx.translate(x-w/2,y);ctx.scale(w/400,w/400);
    paintCard(ctx,clock-poseAt);ctx.restore();
    controls.push({id:'pose',label:'和'+catNames[model]+'拍照',x:x-w/2,y,w,h:w*.8});
    const note=printError?'照片没有导出，请重试':all?'招募券 '+progress.growth.tickets+' 张  ·  '+(worn?'点照片逗猫':own?'可以随时换回':'先试戴，确认再换'):
      '专长 '+b.skill+' 关   ·   完整必杀 '+b.full+' 关   ·   回忆 '+b.memories+'/3';
    text(ctx,note,x,foot-(all?133:28),13,courtyardInk.gold,'center',650);
    if(all){
      for(let j=0;j<4;j++){
        const r={x:left+j*span/4+2,y:foot-113,w:span/4-4,h:52},cx=r.x+r.w/2;
        courtyardPanel(ctx,r,look===j?'selected':'normal');
        if(j)brooch(ctx,j,cx,r.y+16,9);
        text(ctx,j?pieces[j-1]:'原装',cx,r.y+(j?37:26),13,courtyardInk.cream);
        controls.push({id:'look-'+j,label:j?pieces[j-1]+'胸针':'原装',pressed:look===j,...r});
      }
      const caption=worn?(look?'已戴上 · '+pieces[look-1]:'已选原装'):own?look?'戴上胸针':'摘下胸针':
        progress.growth.tickets<price?'还差 '+(price-progress.growth.tickets)+' 张招募券':'用 '+price+' 张券换'+pieces[look-1]+'胸针';
      add('wear',caption,{x:left,y:foot-55,w:span,h:44},false,worn||!own&&progress.growth.tickets<price,15);
    }
    link('studio-back',studioReturn==='room'?'回猫屋':'回合照',{x:left,y:foot,w:span*.4,h:46});
    add('print',host.photo?.label??'此设备暂不支持',{x:left+span*.4,y:foot,w:span*.6,h:46},true,!host.photo||!worn,16);
  }
  function recruitScreen(){
    if(progress.owned.length===8&&arrival===undefined){
      drawCourtyard('room',6);
      const earned=goldCount(progress.records);
      heading('全家福','金爪章 '+earned+' 枚   ·   回忆 '+countMemories(progress.memories)+' / 24');
      const scale=Math.min(width/360,(height-top-bottom-202)/245);
      const y=Math.min(height-bottom-128,height*.69),x=width/2;
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      halo(ctx,0,-87,167,'#ffd988');
      roofStep(ctx,host.art,-width/scale/2,-85,width/scale,85);
      roofStep(ctx,host.art,-width/scale/2,0,width/scale,42);
      for(const [i,id] of ([4,5,6,3,2,0,1,7] as CatId[]).entries()){
        const cx=-123+i%4*82,feet=i<4?-85:0;
        const age=id===portraitCat?clock-petAt:-1;
        const pose=petPose(id,age,progress.reducedMotion);
        ctx.save();ctx.translate(cx+pose.x*.4,feet+pose.y*.5);ctx.rotate(pose.angle);
        ctx.save();ctx.translate(0,id===0?0:-10);ctx.scale(1,.12);ctx.fillStyle='#17182a80';ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.fill();ctx.restore();
        const d=103*pose.size;
        const spot={x:-d/2,y:-d,w:d,h:d};
        if(!actionCat(ctx,cast,id,spot,age/1640,progress.reducedMotion))courtyardCat(ctx,cast,id,spot);
        ctx.restore();
        petDetail(ctx,id,age,cx+25,feet-91,progress.reducedMotion);
        controls.push({id:'portrait:'+id,label:'摸摸'+catNames[id],x:x+(cx-40)*scale,y:y+(feet-73)*scale,w:80*scale,h:72*scale});
      }
      ctx.restore();
      text(ctx,clock-petAt<2300?catNames[portraitCat]+catLines[portraitCat]:'点点猫咪，和它们打招呼',x,y+38,14,courtyardInk.cream);
      link('recruit-back','返回图鉴',{x:14,y:height-bottom-54,w:width*.42,h:44});
      add('take-photo','换胸针 · 拍照',{x:width*.47,y:height-bottom-55,w:width*.53-14,h:46},true,false,15);
      return;
    }
    drawMenu();
    const g=growthToday(),available=availableCats(g),missing=available.filter(id=>!progress.owned.includes(id));
    if(arrival!==undefined){
      const name=catNames[arrival],age=clock-arrivalAt,still=progress.reducedMotion;
      heading(name+'到家啦',paperGift?'旅行册里多了一张花灯相纸':undefined);
      const x=width/2,feet=Math.min(height*.67,height-bottom-198);
      const size=Math.max(48,Math.min(width*.72,height*.36,(feet-top-96)/(arrival===7?1.2:1)));
      halo(ctx,x,feet-size*.36,size*.7,'#f1b865');
      ctx.save();ctx.translate(x,feet);ctx.scale(1,.12);
      halo(ctx,0,0,size*.53,'#21151a');ctx.restore();
      const bounds={x:x-size/2,y:feet-size,w:size,h:size};
      if(!actionCat(ctx,cast,arrival,bounds,still?.5:age/1580,still))
        courtyardCat(ctx,cast,arrival,{...bounds,y:feet-size*.92},still?0:blink(arrival,age-1580));
      if(!still)petDetail(ctx,arrival,age,x+size*(arrival===3?.39:-.42),feet-size*(arrival===3?.81:.64),false);
      controls.push({id:'pet-arrival',label:'摸摸'+name,...bounds});
      text(ctx,['','','墨墨探出头，悄悄看你','阿狸举起爪子，等你击掌','团团翻了个身，露出小肚皮','点点追着亮光跑过来','银豆叼来一颗小星星','糯糯张开爪子，要抱抱'][arrival],
        x,feet+35,15,courtyardInk.cream);
      add('greet','带'+name+'去猫屋',{x:26,y:height-bottom-130,w:width-52,h:54},true,clock<ticketReadyAt);
      recruitBack();
      return;
    }
    const size=height-top-bottom,compact=size<552;
    const summary='招募券 '+g.tickets+' 张     爪印 '+g.paws+' 枚';
    if(compact){
      courtyardTitle(ctx,'寻访猫咪',width/2,top+22,27);
      text(ctx,summary,width/2,top+51,13,courtyardInk.gold);
    }else heading('寻访猫咪',summary);
    const video=!!host.rewardedVideo&&missing.length>0;
    // 六行兑换至少留 6×44，短屏有视频时把返回移到标题旁。
    const first=top+(compact?62:80),backInHeader=video&&height-bottom-first<6*44+28+152;
    const footer=compact&&(!video||backInHeader)?102:compact?152:172;
    const y=height-bottom-footer;
    const row=Math.min(50,(y-first-28)/6);
    courtyardPanel(ctx,{x:22,y:first,w:width-44,h:row*6});
    for(let i=0;i<6;i++){
      const id=(i+2) as CatId,y=first+i*row;
      if(i){ctx.fillStyle='#d6bd8740';ctx.fillRect(32,y,width-64,1);}
      catFace(ctx,host.art,id,{x:29,y:y+4,w:row-8,h:row-8});
      text(ctx,catNames[id],40+row,y+row/2,16,courtyardInk.cream,'left');
      if(missing.includes(id)&&g.paws>=3)link('redeem:'+id,'3 枚爪印兑换',{x:width-145,y,w:120,h:row});
      else text(ctx,progress.owned.includes(id)?'已相遇':available.includes(id)?'可以寻访':
        recruitMilestones[i]?'第 '+recruitMilestones[i]+' 关开放':'后续开放',width-36,y+row/2,13,courtyardInk.dim,'right');
    }
    const space=y-first-6*row-44;
    if(video&&space>=142&&(paperGift||progress.lantern===undefined&&totalCleared(g)<lanternLevel)){
      const h=Math.min(215,space),w=Math.min(width-70,1.53*h);
      const chapter=Math.min(5,Math.floor(g.cleared/12)-1);
      postcard(ctx,host.art,{x:(width-w)/2,y:first+6*row+8+(space-h)/2,w,h},chapter,
        progress.skin??0,[progress.companion],(paperGift?'已收到花灯相纸':'花灯相纸预览')+' · '+sceneNames[chapter],true);
    }
    const nextRecruit=nextRecruitLevel();
    text(ctx,notice || (missing.length&&g.repeats===2?'下次寻访一定遇到新猫':!missing.length?(nextRecruit?'完成第 '+nextRecruit+' 关后开放寻访':'当前开放的猫已集齐'):g.dailyGranted?'今日招募券已领取':'今天再完成 '+(2-g.dailyLevels.length)+' 道不同关卡得券'),width/2,y-16,13,courtyardInk.gold);
    const receiving=clock<ticketReadyAt;
    add('use-ticket',receiving?'收到 1 枚爪印':'用一张券寻访',{x:26,y,w:width-52,h:46},true,receiving||!missing.length||!g.tickets);
    if(video){
      const wait=videoWait(g,'recruit',host.wallTime());
      const rect={x:26,y:y+54,w:width-52,h:44},tip='看完视频寻访一次，不扣券';
      if(!wait&&progress.lantern===undefined&&totalCleared(g)<lanternLevel){
        const extra='赠花灯相纸，第 '+lanternLevel+' 关也能拿到';
        courtyardPanel(ctx,rect);
        text(ctx,tip,width/2,rect.y+13,15,courtyardInk.cream);
        text(ctx,extra,width/2,rect.y+31,12,courtyardInk.gold);
        controls.push({id:'recruit-video',label:tip+'。'+extra,...rect});
      }else add('recruit-video',wait===Infinity?'今天的视频寻访已用完':wait?'再等 '+Math.ceil(wait/1000)+' 秒可看视频寻访':tip,
        rect,false,wait>0,15);
    }
    recruitBack(backInHeader);
  }
  function settingsScreen(){
    drawMenu();
    heading(words.settings);
    const y=top+103;
    const settings=[['sound','全部声音',progress.sound],['motion',words.motion,progress.reducedMotion],['music','背景音乐',progress.music!==false]] as const;
    courtyardPanel(ctx,{x:22,y:y-12,w:width-44,h:206},'tool');
    settings.forEach(([id,label,on],i)=>{
      const r={x:28,y:y+i*64,w:width-56,h:54};
      if(i){ctx.fillStyle='#ddbd8655';ctx.fillRect(r.x+13,r.y-5,r.w-26,1);}
      settingsMark(ctx,i,r.x+25,r.y+27);
      text(ctx,label,r.x+51,r.y+r.h/2,17,courtyardInk.cream,'left',650);
      const muted=id==='music'&&on&&!progress.sound;
      text(ctx,muted?'已静音':on?words.on:words.off,r.x+r.w-77,r.y+r.h/2,muted?12:14,on&&!muted?courtyardInk.gold:courtyardInk.dim,'right');
      courtyardSwitch(ctx,r.x+r.w-40,r.y+r.h/2,on,muted);
      controls.push({id,label:muted?label+'，已随全部声音静音':label,pressed:on,...r});
    });
    const size=Math.min(width*.59,Math.max(0,height-bottom-109-(y+195)));
    const catY=Math.max(y+195,Math.min(height*.73,height-bottom-107)-size);
    if(size>0)contact(ctx,width/2,catY+size-3,size*.42,size*.049);
    courtyardCat(ctx,cast,progress.companion,{x:(width-size)/2,y:catY,w:size,h:size},progress.reducedMotion?0:blink(progress.companion,clock));
    add('back','好了',{x:28,y:height-bottom-89,w:width-56,h:52},true);
  }
  function draw(now:number){
    advance(now);controls=[];awaitingDraw=false;
    const musicChapter=screen==='album'?page+1:screen==='finale'?6:screen==='room'?roomChapter+1:game?levelForRun(game.state)?.chapter??1:Math.min(6,1+Math.floor(((progress?.growth.cleared??0)%72)/12));
    host.music?.(!busy&&!updatedElsewhere&&progress?.sound&&progress.music!==false?sceneTier(musicChapter):-1);
    if(busy){
      const loading=!!busy.cancel;
      const r=card(loading?'正在准备视频':'正在播放视频',loading?'随时可取消，进度会保留':'看完视频才会获得奖励',loading?234:160);
      if(loading){
        courtyardCat(ctx,cast,progress.companion,{x:width/2-33,y:r.y+94,w:66,h:66});
        add('video-cancel','取消加载',{x:r.x+26,y:r.y+170,w:r.w-52,h:44});
      }
      return;
    }
    if(screen==='friend'){
      drawCourtyard('room',playRooms[bookCat]+1);
      friendPage(ctx,cast,partners[bookCat],progress.friends?.[bookCat],width,top,height-bottom,controls,
        friendReturn==='journal',clock,clock-petAt,progress.reducedMotion);
    }
    else if(screen==='folio'){
      drawCourtyard('room',folioRoom(folio,partners[bookCat],progress.sky));
      storyPage(ctx,cast,progress,partners[bookCat],folio,width,top,height-bottom,progress.reducedMotion?Infinity:clock-leafAt,controls);
    }
    else if(screen==='journal'){
      drawMenu();
      journal(ctx,cast,progress,partners[bookCat],stats,bookTab,bookRoom,width,top,height-bottom,progress.reducedMotion?Infinity:clock-bookAt,controls,bookReturn);
    }
    else if(screen==='trip'){drawMenu();travelMap(ctx,progress,tripPage,width,top,height-bottom,controls,tripPin);}
    else if(screen==='mail')mailScreen();
    else if(screen==='souvenir')celebrate(true);
    else if(screen==='wishes'){
      drawCourtyard('room',1);
      scenes.wishRoom(ctx,cast,progress.wishes??newWishes(),rescues,growthToday(),width,top,height-bottom,controls,wishAction,progress.reducedMotion?Infinity:clock-wishAt,wishPage,progress.companion,progress.yard?.chapters,progress.yard?.pageDay,older);
    }
    else if(screen==='orange'){
      drawMenu();
      scenes.orangePage(ctx,cast,orange,progress.orangeWay,!!progress.pawPrint,width,top,height-bottom,progress.reducedMotion?Infinity:clock-petAt,controls,orangeReturn==='journal');
    }
    else if(screen==='room')roomScreen();
    else if(screen==='patio'){
      if(!cast.garden)drawCourtyard('room',1);
      const now=hour();
      patioLabel=patioScreen(ctx,cast,progress,patio,growthToday().day,now,now>=18||now<6,
        width,top,height-bottom,height,clock,controls,pick('review'),pick('season'),host.photo?.label);
    }
    else if(screen==='garden'){
      if(!cast.garden)drawCourtyard('room',1);
      const n=reached(progress.growth);
      gardenScene(ctx,cast,n,progress.owned,roomCat,yardNight,group,yardCat,clock-yardTouch,
        clock-yardAt,progress.reducedMotion,width,height,top,bottom,controls,gardenMessage(),
        yard,progress.yard??{},growthToday().day,hour(),yardCat===undefined?clock-followedAt:Infinity);
      if(group&&host.photo)add('yard-print',host.photo.label,{x:width*.67,y:height-bottom-50,w:width*.31,h:44},true,!cast.garden,14);
    }
    else if(screen==='studio')studioScreen();
    else if(screen==='album')albumScreen();
    else if(screen==='finale')finaleScreen(true);
    else if(screen==='recruit')recruitScreen();
    else if(screen==='home')home();
    else if(screen==='game')drawGame();
    else if(screen==='pause')pauseScreen();
    else if(screen==='result')resultScreen();
    else if(screen==='levels')levelsScreen();
    else if(screen==='cats')catsScreen();
    else if(screen==='memories')memoriesScreen();
    else if(screen==='settings')settingsScreen();
    else if(screen==='confirm'){
      const switching=queuedLevel!==game?.state.levelId;
      const target=getLevel(queuedLevel);
      const newPartner=!switching&&queuedCat!==game?.state.companionAtStart&&
        (confirmOrigin==='journal'||confirmOrigin==='memories');
      const r=card(newPartner?'和'+catNames[queuedCat]+'重新开局？':switching?target?.stages[0].goal?.theme==='rescue'?'去营救小猫？':'换到第 '+target!.number+' 关？':words.restartTitle,
        switching?game?.state.levelId.startsWith('rescue-')?'会放弃当前营救进度':'会放弃第 '+levelForRun(game!.state)!.number+' 关的当前牌局':words.restartNote,260);
      add('confirm-restart',newPartner?'换猫重来':switching?'换关':words.restart,{x:r.x+18,y:r.y+113,w:r.w-36,h:50},true);
      link('cancel',words.cancel,{x:r.x+18,y:r.y+184,w:r.w-36,h:44});
    }else if(screen==='save-error'){
      const r=card(words.saveError,'当前局面还在，请再试一次',240);
      add('retry-save',words.retrySave,{x:r.x+18,y:r.y+125,w:r.w-36,h:50},true);
    }else if(screen==='read-error'){
      const r=updatedElsewhere?card('另一页更新了进度','回到首页，接着上次的牌局玩',240):
        card(!load.ok&&load.reason==='version'?words.incompatible:words.readError,words.readHelp,240);
      add('retry-read',updatedElsewhere?'读取新进度':words.retryRead,{x:r.x+18,y:r.y+125,w:r.w-36,h:50},true);
    }
    if(host.photo&&(screen==='result'&&game?.state.phase==='won'||
        screen==='recruit'&&(arrival!==undefined||progress.owned.length===8))){
      const x=width-32,y=top+(screen==='result'&&isFestival(game!.state)?63:37);
      const label=host.photo.share?'分享给好友':host.photo.label;
      shareIcon(ctx,x,y,label==='保存照片');
      controls.push({id:'share',label,x:x-23,y:y-23,w:46,h:46});
      if(clock<shareErrorUntil){
        courtyardPanel(ctx,{x:width/2-85,y:height/2-19,w:170,h:38});
        text(ctx,'图片导出失败，请重试',width/2,height/2,14,courtyardInk.cream);
      }
    }
    const visible=host.rewardedVideo&&screen==='game'&&game?.state.phase==='timeout'&&controls.some(c=>c.id==='continue'&&c.label===words.videoContinue)?'continue':
      screen==='recruit'&&controls.some(c=>c.id==='recruit-video'&&!c.disabled)?'recruit':undefined;
    if(visible&&offer!==visible)videos[visible].offered++;
    offer=visible;
    const focus=controls.find(c=>c.id===focused);if(focus){ctx.save();ctx.strokeStyle=color.ochre;ctx.lineWidth=2;ctx.strokeRect(focus.x-2,focus.y-2,focus.w+4,focus.h+4);ctx.restore();}
  }
  function hit(x:number,y:number):string|undefined {
    const boardRun=screen==='game'&&game?.state.phase==='playing'?game.state:undefined;
    const contains=(r:Rect)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
    for(let i=controls.length-1;i>=0;i--){
      const control=controls[i];
      if(control.id==='board-blank'||!contains(control))continue;
      if(control.id.startsWith('tile-')){
        // Touches can arrive after removal but before the next canvas frame.
        if(boardRun?.board.cells[Number(control.id.slice(5))]!=null)return control.id;
      }else if(!control.disabled)return control.id;
    }
    if(boardRun&&!toolAim&&boardRun.selected!==null){
      const r=boardLayout();
      if(contains({x:r.x-10,y:r.y-10,w:r.w+20,h:r.h+20}))return 'board-blank';
    }
  }
  // Menus still expose the old buttons until draw rebuilds them. Only normal
  // play on the same board can accept a second tap using the previous layout.
  function dispatch(id:string,point?:{x:number;y:number}){
    const before=context();
    activate(id,point);
    awaitingDraw=screen!=='game'||context()!==before;
  }
  return {
    draw, activate, advance,
    activateControl(id:string,now:number){
      const before=context();
      advance(now);
      if(!awaitingDraw&&before===context() && controls.some(c=>c.id===id&&!c.disabled))dispatch(id);
    },
    invalidateSurfaces(){
      backdrop=undefined;table=undefined;drawFace=undefined;
    },
    resize(w:number,h:number,safeTop=12,safeBottom=12){
      if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return false;
      width=w;height=h;top=Math.max(8,safeTop);bottom=Math.max(8,safeBottom);pointers.clear();return true;
    },
    pointerDown(id:number,x:number,y:number){if(awaitingDraw)return;const target=hit(x,y);if(target)pointers.set(id,{x,y,distance:0,id:target,context:context()});},
    pointerMove(id:number,x:number,y:number){
      const p=pointers.get(id);
      if(!p)return;
      const delta=Math.hypot(x-p.x,y-p.y);
      // Ignore tiny samples around touch-down on a tile, keeping the original
      // anchor. Once a drag starts count its full length, including reversals.
      if(!p.distance&&delta<=2&&!toolAim&&p.id.startsWith('tile-'))return;
      p.distance+=delta;p.x=x;p.y=y;
    },
    pointerUp(id:number,x:number,y:number,now:number){
      advance(now);const p=pointers.get(id);pointers.delete(id);if(!p)return;
      p.distance+=Math.hypot(x-p.x,y-p.y);
      const rub=screen==='room'&&roomCat===4&&p.id==='pal-touch-1';
      if(!awaitingDraw&&(p.distance<=8||rub)&&p.context===context()&&hit(x,y)===p.id)dispatch(p.id,{x,y});
    },
    pointerCancel(id:number){pointers.delete(id);},
    focus(id:string){focused=id;},
    progressChanged(){
      if(updatedElsewhere)return;
      pointers.clear();clearBoardFeedback();
      game?.pause();pending=undefined;controls=[];gift=false;
      updatedElsewhere=true;screen='read-error';
    },
    pause(){pointers.clear();clearBoardFeedback();if(game&&!busy&&screen==='game'){game.pause();persist('pause');}lastFrame=undefined;},
    resetClock(){lastFrame=undefined;},
    ui(){
      if(updatedElsewhere)return {controls,feedback:'另一页更新了进度，请读取新进度'};
      if(busy)return {controls,feedback:busy.cancel?'正在准备视频，可以取消':'正在播放视频'};
      if(screen==='home')return {controls,feedback:homeProgress};
      if(screen==='patio')return {controls,feedback:patioLabel+' · '+patio.line};
      if(screen==='garden')return {controls,feedback:'猫咪庭院 · '+(gardenMessage()||gardenNote(reached(progress.growth)))};
      if(screen==='wishes'){
        if(wishPage===2){
          const today=growthToday(),page=dayChapter((progress.yard?.chapters??0)-older,progress.yard?.pageDay===today.day||progress.wishes?.played===today.day);
          return {controls,feedback:page.title+' · '+page.line+' 招募券 '+today.dailyLevels.length+'/2'};
        }
        return {controls,feedback:progress.wishes?.target===undefined?'猫咪心愿单':'正在攒'+gifts[progress.wishes.target]};
      }
      if(screen==='friend'){
        const b=partners[bookCat],way=preference(bookCat);
        return {controls,feedback:catNames[bookCat]+' Lv.'+b.tier+'，亲密度 '+b.xp+(way?'，'+ways[bookCat][way-1]:'')+(b.tier>=7?'，'+games[bookCat]:'')};
      }
      if(screen==='folio')return {controls,feedback:folioName(folio,partners[bookCat],progress.sky)};
      if(screen==='journal')return {controls,feedback:journalTitles[bookTab]+'，'+(bookTab===0?catNames[bookCat]+' Lv.'+partners[bookCat].tier:bookTab===1?treasures[bookRoom]:reached(progress.growth)+' 关'+(reached(progress.growth)>=13?'，无瑕印 '+stats.seals+'/99':''))};
      if(screen==='trip')return {controls,feedback:destination(firstStop(tripPage))+(tripPin?'，纪念物 '+travelPins[tripPage]:'')};
      if(screen==='mail')return {controls,feedback:destination(letters[mailIndex])+'，'+letterText(letters[mailIndex])};
      if(screen==='orange')return {controls,feedback:'小橘，'+orange.name+'，亲密度 '+orange.xp+(orange.left?'，距下一级还差 '+orange.left:orange.tier===9?'，查看毕业条件':'，已学会'+signature[0])};
      if(screen==='studio')return {controls,feedback:catNames[model]+'的纪念照 · '+sceneNames[place]+(printError?'，导出失败':'')};
      if(screen==='recruit'&&notice)return {controls,feedback:notice};
      const level=(screen==='game'||screen==='result')&&game?levelForRun(game.state):undefined;
      const stage=level?.stages[game!.state.stageIndex];
      if(screen==='result'&&stage?.goal?.theme==='rescue')return {controls,levelId:level!.id,feedback:rescueCopy.done};
      if(screen==='result')return {controls,levelId:game?.state.levelId,score:game?.state.score,
        feedback:[game&&level&&sealed(game.state,level.number,stars(level,game.state))?'无瑕印到手':'',firstWin&&(progress.growth.streak?.current??0)>1?progress.growth.streak!.current+'连胜':'',level!.number===lastStop?'千关有你':level!.number>140&&level!.number%20===0?level!.label+'庆典':'',
          graduation&&!game!.state.levelId.startsWith('rescue-')?catNames[earned.id]+'毕业啦':'',game!.state.paw?'金爪章已收好':retryHint(level!),gift?words.gifted:stage?.goal?copyForGoal(stage.goal).done:'',finishName(game!.state),relaySummary(game!.state),rewardText,bestMessage,keepsakeHint(level!.number),starTarget(level!,stars(level!,game!.state),game!.state)].filter(Boolean).join('，')||undefined};
      if(screen==='album')return {controls,feedback:sceneNames[page]+'，金爪章 '+goldCount(progress.records)+' 枚，当前棋盘 '+frames[progress.skin??0]};
      if(screen==='souvenir')return {controls,feedback:souvenirCat===undefined?'千关有你':catNames[souvenirCat]+'的合影'};
      if(screen==='finale')return {controls,feedback:'一路有你，140 关通关纪念'};
      const objective=stage?.goal&&objectiveFor(stage.goal,level!,game!.state);
      const reaction=screen==='room'?roomReaction():'';
      const craft=stage?craftFor(level!,game!.state):0;
      const taskHint=level&&game&&(!craft||completed(craft,game.state.craft?.marks??0))?pawHint(level,game.state):undefined;
      const lesson=stage&&lessonFor(level!,game!.state);
      const boardAction=stage&&(lesson&&game!.state.selected!==null?lesson.label:boardFeedback(stage.bellCat,stage.goal)??lesson?.label);
      const puzzle=stage&&puzzleInfo();
      const chapterAction=stage&&chapterCue(craft,game!.state);
      const fire=screen==='game'&&!toolAim&&lineFX&&clock-lineFX.at<1700?scenes.lineCaption(lineFX.result):undefined;
      const boardStatus=stage?boardAction??fire??(chapterAction|| (toolsInRun(level!,game!.state)?
        game!.state.toolUsed?'本局道具已用':'两种道具共用 1 次':stage.label)):undefined;
      const feedback=screen==='memories'&&clock-petAt<2300?catNames[memoryCat]+catLines[memoryCat]:screen==='room'?sceneNames[roomChapter]+'，'+roomCount()
        +(reaction?'，'+reaction:''):
        puzzle&&!objective?puzzle.count+(boardStatus?'，'+boardStatus:''):
        objective?[objective.count,boardAction??objective.instruction,taskHint].filter(Boolean).join('，'):
        taskHint&&!boardAction?taskHint:
        stage?.bellCat!==undefined?boardStatus+'，剩 '+tileCount(game!.state.board)+' 张':boardStatus;
      return {controls,levelId:game?.state.levelId,score:game?.state.score,feedback};
    },
    state(){return {screen,width,height,videos:clone(videos),controls:controls.map(c=>({...c})),run:game?.snapshot(),progress:progress?clone(progress):undefined,saveKey:'link-the-cats:prototype:v1',gift};},
  };
}

