import { basketTravelMs, curtainMs, paintWindowCompanion, paintWindowSunlight, plantSniffPose, sniffMs, windChimeMs, windChimePose } from './home-window.ts';
import { curtainBounds, flowerpotBounds, paintRoomDecor, paintSleepBasketBack, paintWindChime, paintWindowCurtain, paintWindowFlowerpot, sleepBasketBounds, windChimeBounds } from './room-decor.ts';
import { paintDeskCompanion, pencilContactMs, pencilTapMs, pencilTapPose } from './home-window.ts';
import { pencilPotBounds } from './room-decor.ts';
import { makeGameTable, threadColor, trayMargin } from './game-table.ts';
import { coverCompanion, coverText, coverWordmark, courtyardBackdrop, courtyardButton, courtyardCat, courtyardInk, courtyardPanel, courtyardSwitch, courtyardTitle } from './courtyard.ts';
import type { CourtyardScene } from './courtyard.ts';
import { bellSeal, bombTileEdge, goalSeal, paperEdge, revealDuration } from './reveal.ts';
import { createGame, hasBoardTools, stars, teachesRoute } from '../core/game.ts';
import { findPath, isExposed, legalPairs, tileCount } from '../core/board.ts';
import { campaignLevels, getLevel } from '../content/levels.ts';
import type { ActionResult, Board, CatId, LinkGame, RunState, StageGoal, ToolKind } from '../core/types.ts';
import { loadProgress, saveProgress, localDay, levelForRun, type Progress, type StoragePort } from '../platform/store.ts';
import { catNames, sceneNames, words } from '../copy.ts';
import { color, text, tile, pile, catFace, star, createLayerFaces } from './paint.ts';
import type { Art, Control, Rect, MakeSurface, SoundName, Surface } from './types.ts';
import {availableCats, canShow, completeLevel, decorations, markShown, milestones, recruit, redeem, todayGrowth, type Placement} from '../core/growth.ts';
type Screen = 'room'|'recruit'| 'home'|'game'|'pause'|'result'|'levels'|'cats'|'settings'|'confirm'|'save-error'|'read-error';
const roomPropActions=[
  ['room-curtain','room-plant','room-basket','room-chime'],
  ['room-pencil'],
] as const;
type RoomPropAction = typeof roomPropActions[number][number];
const matchThreadMs=150;
const maxMatchThreads=4;
const goalCopy={
  reveal:{title:'找纽扣',marker:'纽扣',instruction:'纽扣露出来就算找到',done:'纽扣找齐了'},
  collect:{title:'收茶笺',marker:'茶笺',instruction:'揭开笺印猫牌，配对后才收下',done:'茶笺收齐了'},
  dismantle:{title:'拆星垛',marker:'星牌',instruction:'分三处拆星牌，炸弹可拆一处',done:'星垛拆开了'},
};
function goalStatus(goal:StageGoal,mask:number){
  const copy=goalCopy[goal.kind],total=goal.tiles.length;
  const found=goal.tiles.reduce((n,_,i)=>n+Number(!!(mask&(1<<i))),0);
  return {copy,count:copy.marker+' '+found+' / '+total,instruction:found===total?copy.done+'，继续清盘':copy.instruction};
}
export interface Host {
  rewardedVideo?(placement:Placement,onShown:()=>void): Promise<'completed'|'cancelled'|'unavailable'>;
  art: Art; storage: StoragePort; makeSurface: MakeSurface;
  sound(name: SoundName, combo: number): void; wallTime(): number;
}
export function createProduct(ctx: CanvasRenderingContext2D, host: Host) {
  let progress: Progress, load = loadProgress(host.storage);
  let screen: Screen = load.ok ? 'home' : 'read-error';
  if(load.ok) progress=load.progress;
  else progress=undefined as unknown as Progress;
  let chapter=0, roomChapter=0, notice='', rewardText='', busy=false, failedAdRun='', recruitUnavailable=false;
  let roomReturn:'home'|'result'='home';
  let basketAt:number|undefined;
  let curtain:{from:number;to:0|1;at:number}|undefined;
  let sniffAt:number|undefined;
  let pencilAt:number|undefined;
  let chimeAt:number|undefined;
  let roomCue:{id:RoomPropAction;at:number}|undefined;
  let game: LinkGame | undefined;
  if(load.ok && progress.active) { game=createGame(levelForRun(progress.active)!,progress.active.runId,progress.active); game.pause(); }
  let lessonSeen=(game?.state.matchCount??0)>0;
  let width=390,height=844,top=12,bottom=12;
  let controls:Control[]=[],focused='',clock=0,lastFrame:number|undefined,lastSave=0;
  let confirmOrigin:Screen='home',returnScreen:Screen='home',queuedLevel='',gift=false,guideSuppressed=false;
  let effect:{result:ActionResult;until:number}|undefined;
  let toolAim:{kind:ToolKind;pivot?:number;tiles:number[];reveals?:number;shuffles?:boolean}|undefined;
  const matchThreads:{result:ActionResult;until:number}[]=[];
  const revealedAt=new Map<number,number>();
  let reveal:{count:number;at:number}|undefined;
  let coverNoticeUntil=0;
  let faceSize=0, drawFace:ReturnType<typeof createLayerFaces>|undefined;
  let table:Surface|undefined,tableKey='';
  let exposureBoard:Board|undefined, exposureMatches=-1, exposed:boolean[]=[];
  let pending:{value:Progress;after:Screen;done?:()=>void}|undefined;
  const pointers=new Map<number,{x:number;y:number;distance:number;id:string;context:string}>();
  const clone = <T>(value:T):T => JSON.parse(JSON.stringify(value)) as T;
  const playSound=(name:SoundName,combo=1)=>{if(progress?.sound)host.sound(name,combo);};
  function context(){return [screen,game?.state.runId,game?.state.stageIndex,game?.state.phase,toolAim?.kind,toolAim?.pivot].join(':');}
  function clearBoardFeedback(){effect=undefined;toolAim=undefined;matchThreads.length=0;revealedAt.clear();reveal=undefined;}
  function showRevealed(tiles?:number[]){
    if(!tiles?.length)return;
    reveal={count:tiles.length,at:clock};
    tiles.forEach((tile,order)=>revealedAt.set(tile,clock+order*20));
  }
  function commit(value:Progress,after:Screen,done?:()=>void):boolean {
    if(screen==='read-error')return false;
    if(!saveProgress(host.storage,value)){pending={value,after,done};game?.pause();screen='save-error';toolAim=undefined;pointers.clear();return false;}
    progress=value;pending=undefined;done?.();
    screen=after==='game'&&game?.state.phase==='paused'?'pause':after;
    lastSave=clock;return true;
  }
  function persist(after:Screen=screen){return commit({...progress,active:game?.snapshot()},after);}
  function begin(id:string,confirmed=false,dailyReview=false) {
    const level=getLevel(id);if(!level || level.number>progress.growth.cleared+1)return;
    if(!confirmed&&game&&game.state.phase!=='won'){
      if(id===game.state.levelId){resume();return;}
      const run=game.state;
      if(run.matchCount>0 || run.hintsUsed.some(Boolean) || run.continued || run.phase==='timeout'){
        queuedLevel=id;game.pause();confirmOrigin=screen;screen='confirm';return;
      }
    }
    const sequence=progress.sequence+1,newGame=createGame(level,'ltc-'+sequence);
    if(dailyReview)newGame.state.dailyReview=true;
    commit({...progress,sequence,lastSampleId:id,active:newGame.snapshot()},'game',()=>{
      game=newGame;gift=false;rewardText='';notice='';failedAdRun='';clearBoardFeedback();guideSuppressed=false;lessonSeen=false;pointers.clear();
    });
  }
  function resume(){if(!game)return;game.resume();screen='game';clearBoardFeedback();pointers.clear();persist('game');}
  function finish(){
    if(!game||game.state.phase!=='won')return;
    const state=game.state,level=levelForRun(state)!;
    const next=clone(progress),old=next.records[level.id],rating=stars(level,state);
    if(old?.lastRunId!==state.runId){
      next.records[level.id]={score:state.continued?(old?.score??0):Math.max(old?.score??0,state.score),stars:Math.max(old?.stars??0,rating),clears:(old?.clears??0)+1,lastRunId:state.runId};
      const completion=completeLevel(next.growth,level.number,localDay(host.wallTime()));
      next.growth=completion.growth;
      rewardText=completion.rewards.join(' · ');
      gift=level.id==='1'&&!next.owned.includes(1);if(gift)next.owned.push(1);
    }
    next.active=game.snapshot();
    next.lastSampleId=String(Math.min(72,next.growth.cleared+1));
    if(commit(next,'result'))playSound('win');
  }
  function suggestedLevel(){
    const cleared=progress.growth.cleared;
    if(cleared<72)return cleared+1;
    const day=localDay(host.wallTime());
    const index=Math.floor(Date.parse(day)/86400000)%72;
    const first=index+1,second=(index+35)%72+1;
    const daily=growthToday();
    return daily.dailyLevels.includes(first)&&!daily.dailyGranted?second:first;
  }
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
      active:candidate.snapshot()},'game',()=>{game=candidate;clearBoardFeedback();notice='';});
  }
  function drawRecruit(source:'ticket'|'video'){
    const draw=recruit(growthToday(),progress.owned,source);
    if(!draw)return;
    commit({...progress,growth:draw.growth,owned:draw.owned},'recruit',()=>{
      notice=draw.duplicate?catNames[draw.cat]+' 留下了一枚爪印':catNames[draw.cat]+' 来啦';
    });
  }
  async function watch(placement:Placement){
    if(busy || !host.rewardedVideo || !adReady(placement))return;
    busy=true;
    const target=placement==='continue'?'game':'recruit';
    let shown=false;
    const onShown=()=>{
      if(shown)return;
      shown=true;
      // Record the impression even if the player closes the video early.
      progress={...progress,growth:markShown(growthToday(),placement,host.wallTime())};
      saveProgress(host.storage,progress);
    };
    let outcome:'completed'|'cancelled'|'unavailable'='unavailable';
    try { outcome=await host.rewardedVideo(placement,onShown); }
    catch { outcome='unavailable'; }
    busy=false;
    if(outcome==='completed'){
      onShown();
      if(placement==='continue')grantContinue('video');else drawRecruit('video');
      return;
    }
    if(outcome==='cancelled'){
      notice='视频已关闭';
      if(placement==='continue' && game)progress={...progress,growth:{...progress.growth,cancelledRun:game.state.runId}};
    }else{
      notice='视频暂时不可用';
      if(placement==='continue')failedAdRun=game?.state.runId??'';else recruitUnavailable=true;
    }
    commit(progress,target);
  }
  function activate(id:string) {
    if(!id.startsWith('tile-') && id!=='board-blank')pointers.clear();
    if(busy)return;
    coverNoticeUntil=0;
    if(id==='retry-read'){load=loadProgress(host.storage);if(load.ok){progress=load.progress;game=progress.active?createGame(levelForRun(progress.active)!,progress.active.runId,progress.active):undefined;game?.pause();screen='home';}return;}
    if(id==='retry-save'){if(pending)commit(pending.value,pending.after,pending.done);return;}
    if(!progress)return;
    if(id.startsWith('room-item-'))id='room-'+id.slice('room-item-'.length);
    if(id.startsWith('tool-')){
      if(screen!=='game'||!game||game.state.phase!=='playing')return;
      if(id==='tool-cancel'){toolAim=undefined;playSound('tap');return;}
      if(id==='tool-confirm'&&toolAim?.pivot!==undefined&&toolAim.tiles.length){
        const result=game.useTool(toolAim.kind,toolAim.pivot);
        clearBoardFeedback();
        if(result.kind==='tool'){
          playSound('reveal',1);
          if(!result.shuffled)showRevealed(result.revealed);
          effect={result,until:clock+1100};
          if(tileCount(game.state.board)===0)finish();else persist('game');
        }
      }else if((id==='tool-bomb'||id==='tool-cat-clear')&&!game.state.toolUsed&&hasBoardTools(levelForRun(game.state)!)){
        toolAim={kind:id==='tool-bomb'?'bomb':'cat-clear',tiles:[]};
        effect=undefined;playSound('tap');
      }
      return;
    }
    if(id==='board-blank'&&screen==='game'&&game){
      if(!toolAim){game.select(-1);effect=undefined;persist('game');}
      return;
    }
    if(id.startsWith('tile-')){
      if(screen!=='game'||!game)return;
      const index=Number(id.slice(5)),state=game.state;
      if(state.phase==='playing' && state.board.layout && state.board.cells[index]!=null && !isExposed(state.board,index)){
        if(toolAim)toolAim={kind:toolAim.kind,tiles:[]};
        coverNoticeUntil=clock+1500;return;
      }
      if(toolAim){
        if(state.phase!=='playing'||state.board.cells[index]==null)return;
        const kind=toolAim.kind,tiles=game.toolTargets(kind,index),board=state.board;
        const preview={...board,cells:[...board.cells]};
        for(const tile of tiles)preview.cells[tile]=null;
        const reveals=board.cells.reduce<number>((count,_,tile)=>
          count+Number(!isExposed(board,tile)&&isExposed(preview,tile)),0);
        const shuffles=tiles.length>0&&tileCount(preview)>0&&legalPairs(preview).length===0;
        toolAim={kind,pivot:index,tiles,reveals,shuffles};
        playSound('tap');return;
      }
      const result=game.select(index);
      if(result.kind==='matched'){
        if(!lessonSeen&&result.path)lessonSeen=teachesRoute(result.path,state.board,levelForRun(state)?.tutorial);
        playSound(result.bellFound?'bell':result.goalAdvanced||result.revealed?.length?'reveal':'match',game.state.combo);
        effect=undefined;guideSuppressed=true;
        if(result.shuffled)clearBoardFeedback();
        else{
          if(matchThreads.length===maxMatchThreads)matchThreads.shift();
          matchThreads.push({result,until:clock+matchThreadMs});
          showRevealed(result.revealed);
          if(result.bellFound)reveal=undefined;
        }
      }
      else if(result.kind==='blocked'){
        playSound('invalid');
        effect={result,until:clock+1500};
      }else if(result.kind==='selected'||result.kind==='deselected'){
        if(result.kind==='selected')playSound('tap');
        if(effect?.result.kind!=='hint' || (result.a!==effect.result.a && result.a!==effect.result.b))effect=undefined;
      }
      if(game.state.phase==='won')finish();else if(result.kind!=='ignored')persist('game');
      return;
    }
    if(id==='room-curtain'||id==='room-plant'){
      if(screen!=='room'||roomChapter!==0)return;
      if(id==='room-curtain'&&placedDecor(1)>=1){
        curtain={from:curtainProgress(),to:curtain?.to===1?0:1,at:clock};
        roomCue={id,at:clock};
        playSound('tap');
      }else if(id==='room-plant'&&placedDecor(1)>=2&&!isSniffing()){
        sniffAt=clock;roomCue={id,at:clock};playSound('tap');
      }
      return;
    }
    if(id==='room-pencil'){
      if(screen==='room'&&roomChapter===1&&placedDecor(2)>=1&&(pencilAt===undefined||clock-pencilAt>=pencilTapMs)){
        pencilAt=clock;roomCue={id,at:clock};playSound('tap');
      }
      return;
    }
    if(id==='room-chime'){
      if(screen==='room'&&roomChapter===0&&placedDecor(1)===4&&(chimeAt===undefined||clock-chimeAt>=430)){
        chimeAt=clock;roomCue={id,at:clock};playSound('bell');
      }
      return;
    }
    if(id==='room-basket'){
      if(screen==='room'&&roomChapter===0&&placedDecor(1)>=3&&basketAt===undefined){
        basketAt=clock;roomCue={id,at:clock};playSound('tap');
      }
      return;
    }
    playSound('tap');
    if(id==='start'){if(game&&game.state.phase!=='won')resume();else begin(String(suggestedLevel()),true,progress.growth.cleared===72);}
    else if(id==='levels'){chapter=Math.min(5,Math.floor(progress.growth.cleared/12));game?.pause();returnScreen=screen==='pause'?'pause':'home';screen='levels';}
    else if(id==='chapter-prev')chapter=Math.max(0,chapter-1);
    else if(id==='chapter-next')chapter=Math.min(5,chapter+1);
    else if(id==='room'){
      const earned=Math.floor(progress.growth.cleared/3);
      enterRoom(Math.floor(Math.max(0,earned-1)/4));
    }
    else if(id==='bell-room'||id==='basket-room'||id==='curtain-room'||id==='plant-room')enterRoom(0,'result');
    else if(id==='pencil-room')enterRoom(1,'result');
    else if(id==='room-prev'){roomChapter=Math.max(0,roomChapter-1);chimeAt=sniffAt=pencilAt=undefined;roomCue=undefined;}
    else if(id==='room-next'){roomChapter=Math.min(5,roomChapter+1);chimeAt=sniffAt=pencilAt=undefined;roomCue=undefined;}
    else if(id==='room-back')screen=roomReturn;
    else if(id==='recruit'){notice='';recruitUnavailable=false;screen='recruit';}
    else if(id==='recruit-back')screen='cats';
    else if(id==='use-ticket')drawRecruit('ticket');
    else if(id==='recruit-video' && availableCats(progress.growth).some(cat=>!progress.owned.includes(cat)))void watch('recruit');
    else if(id.startsWith('redeem:')){
      const cat=Number(id.slice(7)) as CatId;
      const result=redeem(progress.growth,progress.owned,cat);
      if(result)commit({...progress,...result},'recruit',()=>{notice=catNames[cat]+' 来啦';});
    }
    else if(id.startsWith('level:'))begin(id.slice(6));
    else if(id==='pause'){game?.pause();clearBoardFeedback();persist('pause');}
    else if(id==='resume')resume();
    else if(id==='home'){game?.pause();clearBoardFeedback();persist('home');}
    else if(id==='hint'&&game){toolAim=undefined;const result=game.hint();if(result.kind==='hint'){effect={result,until:clock+1400};guideSuppressed=true;persist('game');}}
    else if(id==='continue'){
      const mode=continueMode();
      if(mode==='video')void watch('continue');
      else if(mode==='first'||mode==='emergency')grantContinue(mode);
    }
    else if(id==='restart'&&game){queuedLevel=game.state.levelId;confirmOrigin=screen;game.pause();screen='confirm';}
    else if(id==='confirm-restart')begin(queuedLevel,true,queuedLevel===game?.state.levelId&&game?.state.dailyReview===true);
    else if(id==='cancel'){screen=confirmOrigin;}
    else if(id==='cats'){game?.pause();clearBoardFeedback();returnScreen=screen==='game'||screen==='pause'?'pause':'home';screen='cats';persist('cats');}
    else if(id.startsWith('cat:')){const value=Number(id.slice(4)) as CatId;if(progress.owned.includes(value))commit({...progress,companion:value},'cats');}
    else if(id==='settings'){game?.pause();returnScreen=screen==='pause'?'pause':'home';screen='settings';}
    else if(id==='back'){screen=returnScreen;}
    else if(id==='sound')commit({...progress,sound:!progress.sound},'settings');
    else if(id==='motion')commit({...progress,reducedMotion:!progress.reducedMotion},'settings');
    else if(id==='next'&&game){
      if(gift)progress={...progress,companion:1};
      const current=getLevel(game.state.levelId)!.number;
      if(game.state.dailyReview){
        if(growthToday().dailyGranted)persist('home');
        else begin(String(suggestedLevel()),true,true);
      }
      else if(current===72 && progress.growth.cleared===72)enterRoom(5,'result');
      else begin(String(Math.min(current+1,progress.growth.cleared+1,72)),true);
    }
  }
  function advance(now:number) {
    const previousClock=clock;
    const delta=lastFrame===undefined?0:Math.max(0,now-lastFrame);lastFrame=now;clock+=delta;
    if(screen==='room'&&roomChapter===1&&pencilAt!==undefined){
      const contact=pencilAt+pencilContactMs;
      if(previousClock<contact&&clock>=contact&&clock-pencilAt<pencilTapMs)playSound('tap');
    }
    if(screen==='game'&&game&&!busy){
      const old=game.state.phase,stage=game.state.stageIndex;
      game.advance(delta);
      if(game.state.phase!=='playing')toolAim=undefined;
      if(game.state.stageIndex!==stage){clearBoardFeedback();guideSuppressed=false;pointers.clear();playSound('stage');}
      if(game.state.phase==='timeout'&&old!=='timeout'){pointers.clear();clearBoardFeedback();playSound('timeout');}
      if(game.state.phase==='won')finish();
      else if(old!==game.state.phase||clock-lastSave>5000)persist('game');
    }
    if(effect&&clock>effect.until)effect=undefined;
    while(matchThreads.length&&clock>=matchThreads[0].until)matchThreads.shift();
    for(const [tile,at] of revealedAt)if(clock>=at+560)revealedAt.delete(tile);
    if(reveal&&clock>=reveal.at+revealDuration)reveal=undefined;
  }
  function add(id:string,label:string,r:Rect,primary=false,disabled=false,size=18,tool=false){
    if(primary)courtyardButton(ctx,r,label,size,disabled);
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
  let backdrop:Surface|undefined,backdropKey='';
  function drawCourtyard(scene:CourtyardScene,chapter:number){
    const key=[scene,chapter,width,height].join(':');
    if(!backdrop||backdropKey!==key){
      backdrop=courtyardBackdrop(host.makeSurface,host.art,width,height,scene,chapter);
      backdropKey=key;
    }
    ctx.drawImage(backdrop.image,0,0,width,height);
  }
  function drawMenu(){
    const current=game&&levelForRun(game.state)?.chapter;
    const scene=screen==='levels'?chapter+1:
      current??Math.min(6,Math.floor((progress?.growth.cleared??0)/12)+1);
    drawCourtyard('menu',scene);
  }
  function placedDecor(chapter:number){
    return Math.max(0,Math.min(4,Math.floor(progress.growth.cleared/3)-(chapter-1)*4));
  }
  function basketProgress(){
    return basketAt===undefined?0:progress.reducedMotion?1:Math.min(1,(clock-basketAt)/basketTravelMs);
  }
  function chimeAge(){return chimeAt===undefined?-1:clock-chimeAt;}
  function enterRoom(index:number,returnTo:'home'|'result'='home'){
    roomReturn=returnTo;
    roomChapter=index;
    basketAt=chimeAt=sniffAt=pencilAt=undefined;
    roomCue=undefined;
    curtain=undefined;
    screen='room';
  }
  function curtainProgress(){
    if(!curtain)return 0;
    if(progress.reducedMotion)return curtain.to;
    const elapsed=Math.min(1,(clock-curtain.at)/curtainMs);
    return curtain.from+(curtain.to-curtain.from)*(1-(1-elapsed)**3);
  }
  function isSniffing(){return sniffAt!==undefined&&clock-sniffAt<sniffMs;}
  function curtainHeight(){return Math.min(1.76,Math.max(1,(height-480)/382+1));}
  function roomReaction(){
    const name=catNames[progress.companion];
    if(roomChapter===1&&pencilAt!==undefined&&clock-pencilAt<pencilTapMs)return name+'凑过去拨了拨笔';
    if(roomChapter!==0)return '';
    const curtainText=curtain?.to===1?'阳光照进来了':'窗帘拉回来了';
    if(roomCue?.id==='room-curtain'&&clock-roomCue.at<1000)return curtainText;
    if(roomCue?.id==='room-plant'&&isSniffing())return name+'凑过去闻花盆';
    if(roomCue?.id==='room-basket'&&basketProgress()<1)return name+'过去啦';
    if(chimeAge()>=0&&chimeAge()<windChimeMs)return name+'抬头听风铃';
    if(isSniffing())return name+'凑过去闻花盆';
    if(basketAt!==undefined)return basketProgress()===1?name+'窝进睡篮了':name+'过去啦';
    return curtain?curtainText:'';
  }
  function drawRoomProps(chapter:number,shelf:number){
    const placed=placedDecor(chapter);
    const scale=Math.max(.1,Math.min((width-16)/360,(shelf-top-57)/206));
    const x=(width-360*scale)/2,y=shelf-250*scale;
    const hangerTop=-y/scale;
    const hasBasket=chapter===1&&placed>=3;
    const firstRoom=chapter===1;
    const desk=chapter===2&&placed>=1;
    const pencil=pencilTapPose(desk&&pencilAt!==undefined?clock-pencilAt:-1,progress.reducedMotion);
    const pose=windChimePose(firstRoom?chimeAge():-1,progress.reducedMotion);
    const open=firstRoom?curtainProgress():0;
    const sniff=plantSniffPose(firstRoom&&sniffAt!==undefined?clock-sniffAt:-1,progress.reducedMotion);
    const atlas=host.art.roomProps;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    if(!firstRoom)paintRoomDecor(ctx,host.art.laterRoomProps,chapter,placed,false,hangerTop,pencil);
    if(chapter===1&&placed>=1){
      paintWindowSunlight(ctx,open);
      ctx.save();ctx.translate(0,216);ctx.scale(1,curtainHeight());ctx.translate(0,-216);
      paintWindowCurtain(ctx,atlas,open);ctx.restore();
    }
    if(chapter===1&&placed===4)paintWindChime(ctx,atlas,hangerTop,pose.swing,pose.tailSwing,pose.glint);
    if(hasBasket)paintSleepBasketBack(ctx,atlas);
    if(desk)paintDeskCompanion(ctx,host.art,progress.companion,pencil.approach,pencil.reach);
    else paintWindowCompanion(ctx,host.art,progress.companion,hasBasket,firstRoom?basketProgress():0,pose.gaze,sniff.reach,sniff.dip,firstRoom);
    if(!firstRoom)paintRoomDecor(ctx,host.art.laterRoomProps,chapter,placed,true,hangerTop,pencil);
    if(chapter===1&&placed>=2)paintWindowFlowerpot(ctx,atlas,sniff.lean,sniff.scent);
    ctx.restore();
    return {x,y,scale};
  }
  function home(){
    const active=!!game && game.state.phase!=='won';
    const level=active?getLevel(game!.state.levelId)!:getLevel(String(suggestedLevel()))!;
    const margin=Math.round(width*.068);
    const primaryY=height-bottom-114, navY=height-bottom-48;
    const titleWidth=Math.min(width*.79,352);
    const titleY=top+Math.min(99,height*.115)+Math.max(0,(350-width)*.28);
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
    const infoY=Math.min(primaryY-34,height*.787);
    const titleBottom=titleY+titleWidth*host.art.courtyardWordmark.height/host.art.courtyardWordmark.width/2;
    coverCompanion(ctx,host.art,progress.companion,width,titleBottom+6,height*.62,infoY);
    coverText(ctx,'第 '+level.number+' 关',width/2,infoY,23);
    const gap=4,unit=Math.min(14,(span-gap*11)/12),track=unit*12+gap*11;
    const filled=Math.max(0,Math.min(12,progress.growth.cleared-(level.chapter-1)*12));
    for(let i=0;i<12;i++){
      ctx.fillStyle=i<filled?courtyardInk.gold:i===(level.number-1)%12?'#fcae74':'#f0d2a552';
      ctx.fillRect((width-track)/2+i*(unit+gap),infoY+17,unit,3);
    }
    const startLabel=active?words.resume:progress.growth.cleared===72?'今日重温':words.start;
    const startRect={x:margin,y:primaryY,w:span,h:54};
    courtyardButton(ctx,startRect,startLabel,23,false,startLabel===words.start?host.art.courtyardStart:undefined);
    controls.push({id:'start',label:startLabel,...startRect});
    ctx.strokeStyle='#f4e5bd';ctx.lineWidth=2;ctx.beginPath();
    const ax=width-margin-25,ay=primaryY+27;
    ctx.moveTo(ax-11,ay);ctx.lineTo(ax,ay);ctx.lineTo(ax-5,ay-5);
    ctx.moveTo(ax,ay);ctx.lineTo(ax-5,ay+5);ctx.stroke();
  }
  function boardLayout() {
    const state=game!.state,{rows,cols}=state.board;
    const cell=Math.max(44,Math.min(56,Math.floor((width-48)/cols),Math.floor((height-top-bottom-174)/rows)));
    const w=cell*cols,h=cell*rows;
    const minimumY=top+(height<650?90:105),maximumBottom=height-bottom-(height<650?72:107);
    const level=levelForRun(state)!;
    const caption=height<650&&(hasBoardTools(level)||level.stages[state.stageIndex].goal);
    const y=Math.max(minimumY,(minimumY+maximumBottom-h)/2-(caption?10:0));
    return {x:(width-w)/2,y,w,h,cell,rows,cols};
  }
  function boardPoint(index:number,r:ReturnType<typeof boardLayout>){
    const p=game!.state.board.layout?.[index];
    return {x:r.x+((p?.x??index%r.cols)+.5)*r.cell,y:r.y+((p?.y??Math.floor(index/r.cols))+.5)*r.cell};
  }
  function path(result:ActionResult,r:ReturnType<typeof boardLayout>,hint=false){
    if(!result.path)return;
    const points=result.path.points.map(p=>({
      x:r.x+Math.max(-10,Math.min(r.w+10,(p.col+.5)*r.cell)),
      y:r.y+Math.max(-10,Math.min(r.h+10,(p.row+.5)*r.cell)),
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
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();points.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
    if(hint)ctx.setLineDash([5,4]);
    ctx.strokeStyle='#291e17cc';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=threadColor;ctx.lineWidth=hint?2:2.3;ctx.stroke();ctx.restore();
  }
  function boardFeedback(bellCat:CatId|undefined,goal?:StageGoal) {
    if(game?.state.phase==='reshuffling')return words.shuffle;
    if(coverNoticeUntil>clock)return '这张猫片还被压着';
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
    if(goal&&(effect?.result.goalAdvanced||matchThreads[matchThreads.length-1]?.result.goalAdvanced)){
      const mask=game!.state.goalMask??0;
      if(mask===(1<<goal.tiles.length)-1)return goalCopy[goal.kind].done+'，继续清盘';
      return goal.kind==='reveal'?'找到纽扣了':goal.kind==='collect'?'收下茶笺了':'收下星牌了';
    }
    if(effect?.result.kind==='tool'){
      const {removed,revealed}=effect.result;
      return '已清除 '+removed?.length+' 张'+(revealed?.length?' · 揭开 '+revealed.length+' 张':'');
    }
    if(effect?.result.kind==='blocked')return words.blocked;
    if(reveal && game!.state.phase==='playing')return '揭开 '+reveal.count+' 张猫片';
    if(bellCat!==undefined)return game!.state.board.cells.includes(bellCat)?'连起两张铃印猫片':'风铃找回来了，收好剩余猫片';
  }
  function drawGame(){
    if(!game)return;const state=game.state,level=levelForRun(state)!;
    drawCourtyard('game',level.chapter);
    const blocked=effect?.result.kind==='blocked';
    const layout=state.board.layout,layered=!!(layout||state.board.hidden);
    const covered=state.selected===null?undefined:state.board.hidden?.[state.selected];
    const below=covered?.length?covered[covered.length-1]:undefined;
    const currentStage=level.stages[state.stageIndex],{bellCat,goal}=currentStage,goalMask=state.goalMask??0;
    const objective=goal&&goalStatus(goal,goalMask);
    const feedback=boardFeedback(bellCat,goal)??(below!==undefined?'下面是'+catNames[below]:null);
    text(ctx,sceneNames[level.chapter-1]+'  ·  第 '+level.number+' 关',20,top+15,12,courtyardInk.gold,'left',650);
    const title=objective?.copy.title??(bellCat===undefined?(currentStage.label??level.label):state.board.cells.includes(bellCat)?'找风铃':'收好猫片');
    text(ctx,title,20,top+45,23,courtyardInk.cream,'left',750);
    link('pause','Ⅱ',{x:width-55,y:top+4,w:44,h:44},false,'暂停游戏');
    const remaining=state.remainingMs===null?null:Math.max(0,Math.ceil(state.remainingMs/1000));
    const time=remaining===null?words.slow:String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
    const timeColor=remaining!==null&&remaining<30?courtyardInk.alert:courtyardInk.cream;
    text(ctx,time,width-93,top+24,remaining===null?15:22,timeColor,'center',750);
    const ratio=state.remainingMs===null?1:Math.min(1,state.remainingMs/level.timeLimitMs!);
    if(remaining!==null){
      ctx.fillStyle='#dec69750';ctx.fillRect(width-122,top+44,58,3);
      ctx.fillStyle=timeColor;ctx.fillRect(width-122,top+44,58*ratio,3);
    }
    const remainingTiles=tileCount(state.board);
    text(ctx,'剩 '+remainingTiles+' 张',20,top+70,12,courtyardInk.dim,'left',600);
    text(ctx,words.score+' '+state.score,width-20,top+70,12,courtyardInk.dim,'right');
    if(objective)text(ctx,objective.count,width/2,top+70,12,courtyardInk.gold,'center',650);
    else if(!feedback && level.stages.length>1)
      text(ctx,'第 '+(state.stageIndex+1)+' / '+level.stages.length+' 幕',width/2,top+70,12,courtyardInk.dim);
    const r=boardLayout();
    const tools=hasBoardTools(level);
    let instruction=feedback??objective?.instruction??(tools?(state.toolUsed?'本局道具已用':'两种道具共用 1 次'):null);
    const newTableKey=r.w+':'+r.h+':'+level.chapter;
    if(!table||tableKey!==newTableKey){
      table=makeGameTable(host.makeSurface,host.art,r.w,r.h,level.chapter);
      tableKey=newTableKey;
    }
    ctx.drawImage(table.image,r.x-trayMargin,r.y-trayMargin);
    if(state.phase==='transition'){
      const nextStage=level.stages[state.stageIndex+1]?.label;
      text(ctx,nextStage??words.transition,width/2,r.y+r.h/2,22,'#fff2d4','center',650);
    }else{
      if(state.phase==='playing'&&!toolAim&&state.selected!==null)controls.push({id:'board-blank',label:'取消选择',x:r.x-10,y:r.y-10,w:r.w+20,h:r.h+20});
      if(layout && (faceSize!==r.cell || !drawFace)){
        drawFace=createLayerFaces(host.makeSurface,host.art,r.cell);faceSize=r.cell;
      }
      if(layout && (exposureBoard!==state.board || exposureMatches!==state.matchCount)){
        exposed=state.board.cells.map((_,i)=>isExposed(state.board,i));
        exposureBoard=state.board;exposureMatches=state.matchCount;
      }
      const selectedCover=level.number===4&&state.selected!==null?layout?.[state.selected]:undefined;
      const pendingGoals=goal?.tiles.filter((_,i)=>!(goalMask&(1<<i)));
      for(let i=0;i<state.board.cells.length;i++){
        const value=state.board.cells[i];if(value===null)continue;
        const position=layout?.[i],x=r.x+(position?.x??i%r.cols)*r.cell,y=r.y+(position?.y??Math.floor(i/r.cols))*r.cell;
        if(position){
          const selected=(toolAim?toolAim.pivot:state.selected)===i;
          drawFace!(ctx,value,x,y,position.z,exposed[i],selected);
          if(value===bellCat)bellSeal(ctx,x+r.cell-18,y+3);
          const card={x,y,w:r.cell,h:r.cell};
          const isGoal=pendingGoals?.includes(i);
          if(isGoal)goalSeal(ctx,x+r.cell-18,y+3,goal!.kind,!exposed[i]);
          else if(exposed[i]&&pendingGoals?.some(id=>{
            const lower=layout![id];
            return position.z>lower.z&&Math.abs(position.x-lower.x)<1&&Math.abs(position.y-lower.y)<1;
          }))paperEdge(ctx,card,.65,true);
          if(toolAim?.tiles.includes(i)){
            if(toolAim.kind==='bomb')bombTileEdge(ctx,card);
            else paperEdge(ctx,card,1);
          }
          if(selectedCover && selectedCover.z>position.z && Math.abs(selectedCover.x-position.x)<1 && Math.abs(selectedCover.y-position.y)<1)
            paperEdge(ctx,card,.9,true);
          const edgeAt=revealedAt.get(i);
          if(edgeAt!==undefined){
            const age=clock-edgeAt;
            const fade=progress.reducedMotion ? .85 : age<0 ? .42 : Math.max(.18,1-age/560);
            paperEdge(ctx,card,fade);
          }
          controls.push({id:'tile-'+i,label:catNames[value]+(value===bellCat?'，有铃印':isGoal?'，目标'+objective!.copy.marker:'')+'，第'+(position.z+1)+'层，第'+(position.y+1)+'行第'+(position.x+1)+'列'+(exposed[i]?'':'，被压住'),
            pressed:selected,disabled:state.phase!=='playing'||!exposed[i],x,y,w:r.cell,h:r.cell});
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
      if(effect?.result.kind==='tool'&&!effect.result.shuffled&&clock<effect.until-760){
        for(const index of effect.result.removed??[]){
          const point=boardPoint(index,r);
          paperEdge(ctx,{x:point.x-r.cell/2,y:point.y-r.cell/2,w:r.cell,h:r.cell},
            progress.reducedMotion ? .75 : Math.min(.85,(effect.until-760-clock)/260));
        }
      }
      for(const thread of matchThreads){
        ctx.save();
        if(!progress.reducedMotion)ctx.globalAlpha=Math.min(1,(thread.until-clock)/95);
        path(thread.result,r);ctx.restore();
      }
      if(effect && (effect.result.kind==='hint'||blocked)){
        if(!blocked)path(effect.result,r,true);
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
      if(level.tutorial&&!lessonSeen&&!effect&&state.phase==='playing'){
        const pair=legalPairs(state.board).find(p=>teachesRoute(p.path,state.board,level.tutorial));
        if(pair){path({kind:'hint',path:pair.path},r,true);
          for(const index of [pair.a,pair.b]){const p=boardPoint(index,r);ctx.save();ctx.strokeStyle=color.ochre;ctx.lineWidth=2;ctx.strokeRect(p.x-r.cell/2+1,p.y-r.cell/2+1,r.cell-2,r.cell-2);ctx.restore();}
        }
        if(pair)instruction??=level.tutorial==='straight'?words.lessonStraight:level.tutorial==='bend'?words.lessonBend:words.lessonOutside;
      }
      if(layout && level.number===4 && state.matchCount===0)
        instruction??='先连露出来的猫';
      if(state.phase==='reshuffling'){
        ctx.fillStyle='#101827a6';ctx.fillRect(r.x,r.y,r.w,r.h);
        const message={x:r.x+12,y:r.y+r.h/2-23,w:r.w-24,h:46};
        courtyardPanel(ctx,message);
        text(ctx,words.shuffle,width/2,r.y+r.h/2,17,courtyardInk.cream,'center',650);
      }else if(instruction){
        const y=Math.min(r.y+r.h+33,height-bottom-(height<650?66:82));
        text(ctx,instruction,width/2,y,14,blocked||coverNoticeUntil>clock?courtyardInk.alert:courtyardInk.cream,'center',650);
      }
    }
    const footer=height-bottom-(height<650?52:67);
    const used=state.hintsUsed[state.stageIndex],playing=state.phase==='playing';
    if(toolAim){
      const w=(width-46)/2;
      add('tool-cancel','取消',{x:18,y:footer,w,h:46},false,false,16);
      add('tool-confirm','确认清除',{x:28+w,y:footer,w,h:46},true,!toolAim.tiles.length,16);
    }else if(tools){
      const w=(width-56)/3,disabled=!playing||!!state.toolUsed;
      add('tool-bomb','炸弹',{x:18,y:footer,w,h:46},false,disabled,15,true);
      add('tool-cat-clear','同款清除',{x:28+w,y:footer,w,h:46},false,disabled,15,true);
      add('hint',used?'提示已用':words.hint,{x:38+2*w,y:footer,w,h:46},true,used||!playing,15);
    }else{
      const catSize=height<650?49:63;
      courtyardPanel(ctx,{x:18,y:footer,w:126,h:46});
      courtyardCat(ctx,host.art,progress.companion,{x:18,y:footer+44-catSize,w:catSize,h:catSize});
      text(ctx,'猫咪',106,footer+23,15,courtyardInk.cream,'center',650);
      controls.push({id:'cats',label:'猫咪',x:18,y:footer,w:126,h:46});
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
    const detail=mode==='video'?'完整观看后增加两分钟':mode==='emergency'?'今天再帮你一次':'';
    const detailHeight=detail?28:0;
    const r=card(words.timeout,message,eligible?342+detailHeight:270,true);
    if(eligible){
      courtyardCat(ctx,host.art,progress.companion,{x:width/2-38,y:r.y+91,w:76,h:76});
      if(detail)text(ctx,detail,width/2,r.y+179,13,courtyardInk.gold);
      add('continue',mode==='video'?words.videoContinue:words.continueLabel,{x:r.x+18,y:r.y+176+detailHeight,w:r.w-36,h:50},true);
      add('restart',words.restart,{x:r.x+18,y:r.y+240+detailHeight,w:r.w-36,h:44});
      link('home',words.home,{x:r.x+18,y:r.y+291+detailHeight,w:r.w-36,h:42});
    }else{
      add('restart',words.restart,{x:r.x+18,y:r.y+119,w:r.w-36,h:50},true);
      link('home',words.home,{x:r.x+18,y:r.y+186,w:r.w-36,h:44});
    }
  }
  function pauseScreen(){
    const r=card(words.pause,'连同款，最多拐两次弯，也能绕外圈',335);
    add('resume',words.resume,{x:r.x+18,y:r.y+109,w:r.w-36,h:50},true);
    add('restart',words.restart,{x:r.x+18,y:r.y+172,w:r.w-36,h:44});
    link('settings',words.settings,{x:r.x+18,y:r.y+225,w:(r.w-36)/2,h:44});
    link('cats','换只猫陪你',{x:r.x+r.w/2,y:r.y+225,w:(r.w-36)/2,h:44});
    link('home',words.home,{x:r.x+18,y:r.y+279,w:r.w-36,h:44});
  }
  function resultScreen(){
    if(!game)return;const level=levelForRun(game.state)!,rating=stars(level,game.state);
    drawCourtyard('result',level.chapter);
    const {bellCat,goal}=level.stages[game.state.stageIndex],foundBell=bellCat!==undefined;
    const bestReveal=game.state.bestReveal??0;
    courtyardTitle(ctx,gift?words.gifted:foundBell?'风铃找回来了':goal?goalCopy[goal.kind].done:words.win,width/2,top+43,Math.min(width*.094,39));
    text(ctx,gift?words.giftDetail:'第 '+level.number+' 关完成',width/2,top+82,14,courtyardInk.dim);
    for(let i=0;i<3;i++)star(ctx,width/2+(i-1)*35,top+116,12,i<rating);
    const size=Math.min(245,height*.32);
    const primaryY=height-bottom-124;
    const sy=Math.min(height*.665,primaryY-75);
    const catY=Math.max(top+141,sy-size-15);
    courtyardCat(ctx,host.art,gift?1:progress.companion,{x:(width-size)/2,y:catY,w:size,h:size});
    text(ctx,words.score+'  '+game.state.score,width/2,sy,23,courtyardInk.cream,'center',650);
    const nextBasket=level.number===8&&progress.growth.cleared===8?'再过一关，给猫摆上'+decorations[2]:'';
    const resultLine=rewardText || nextBasket || (bestReveal?'':game.state.continued?'这次有猫咪帮忙':'收得干干净净');
    if(resultLine)text(ctx,resultLine,width/2,sy+27,13,courtyardInk.dim);
    if(nextBasket&&rewardText)text(ctx,nextBasket,width/2,sy+48,12,courtyardInk.gold);
    else if(bestReveal)text(ctx,'一次最多揭开 '+bestReveal+' 张',width/2,sy+(resultLine?48:29),12,courtyardInk.gold);
    const nextLabel=game.state.dailyReview?(growthToday().dailyGranted?words.home:'再重温一关'):
      gift?'和花花一起连':level.number===72?'去屋顶看星星':words.next;
    add('next',nextLabel,{x:22,y:primaryY,w:width-44,h:54},true);
    const footer=height-bottom-58;
    const roomLink=foundBell?['bell-room','去猫屋看风铃']:level.number===9?['basket-room','去猫屋看睡篮']:
      level.number===6?['plant-room','去猫屋看花盆']:level.number===3?['curtain-room','去猫屋拉窗帘']:
      level.number===15?['pencil-room','去书桌拨笔']:undefined;
    if(roomLink&&nextLabel===words.home)link(roomLink[0],roomLink[1],{x:22,y:footer,w:width-44,h:44});
    else if(roomLink){
      link('home',words.home,{x:22,y:footer,w:width/2-22,h:44});
      link(roomLink[0],roomLink[1],{x:width/2,y:footer,w:width/2-22,h:44});
    }else if(nextLabel!==words.home)link('home',words.home,{x:22,y:footer,w:width-44,h:44});
  }
  function levelsScreen(){
    drawMenu();
    heading(sceneNames[chapter],'第 '+(chapter+1)+' 章   ·   已完成 '+progress.growth.cleared+' / 72 关');
    link('chapter-prev','上一章',{x:8,y:top+9,w:65,h:44},chapter===0);
    link('chapter-next','下一章',{x:width-73,y:top+9,w:65,h:44},chapter===5);
    const gap=10,w=(width-54)/3,h=Math.min(94,(height-top-bottom-195)/4),start=top+102;
    campaignLevels.slice(chapter*12,chapter*12+12).forEach((level,i)=>{
      const r={x:17+i%3*(w+gap),y:start+Math.floor(i/3)*(h+10),w,h};
      const locked=level.number>progress.growth.cleared+1,current=level.number===progress.growth.cleared+1;
      courtyardPanel(ctx,r,locked?'muted':current?'selected':'normal');
      text(ctx,String(level.number),r.x+w/2,r.y+h*.34,26,locked?'#b9b0a1':current?courtyardInk.gold:courtyardInk.cream,'center',700);
      const record=progress.records[level.id];if(record)for(let s=0;s<3;s++)star(ctx,r.x+w/2+(s-1)*12,r.y+h-11,4,s<record.stars);
      text(ctx,locked?'待解锁':current?'当前关':'已收好',r.x+w/2,r.y+h*.63,12,locked?'#b9b0a1':courtyardInk.dim);
      controls.push({id:'level:'+level.id,label:'第 '+level.number+' 关 '+level.label,...r,disabled:locked});
    });
    link('back','返回',{x:22,y:height-bottom-53,w:width-44,h:44});
  }
  function catsScreen(){
    drawMenu();
    heading(words.cats,'已拥有 '+progress.owned.length+' / 8');
    const gap=10,w=(width-54)/2,h=Math.min(138,(height-top-bottom-184)/4),start=top+92;
    catNames.forEach((name,index)=>{
      const id=index as CatId,owned=progress.owned.includes(id),r={x:22+index%2*(w+gap),y:start+Math.floor(index/2)*(h+8),w,h};
      const current=progress.companion===id;
      courtyardPanel(ctx,r,current?'selected':owned?'normal':'muted');ctx.save();ctx.globalAlpha=owned?1:.36;
      courtyardCat(ctx,host.art,id,{x:r.x+12,y:r.y-2,w:w-24,h:h-35});ctx.restore();
      text(ctx,name,r.x+w/2,r.y+h-24,14,owned?courtyardInk.cream:'#c5bba8');
      text(ctx,current?words.accompanyActive:owned?words.accompany:words.unowned,r.x+w/2,r.y+h-9,11,current?courtyardInk.gold:courtyardInk.dim);
      controls.push({id:'cat:'+id,label:name+' '+(owned?words.accompany:words.unowned),...r,disabled:!owned,pressed:progress.companion===id});
    });
    link('back','返回',{x:22,y:height-bottom-53,w:(width-44)/2,h:44});
    add('recruit','寻访猫咪',{x:width/2,y:height-bottom-53,w:width/2-22,h:44},true,false,16);
  }
  function roomScreen(){
    const first=roomChapter*4,placed=placedDecor(roomChapter+1);
    drawCourtyard('room',roomChapter+1);
    if(roomChapter===0&&placed>=1){
      ctx.fillStyle='rgba(32,34,47,'+(1-curtainProgress())*.24+')';
      ctx.fillRect(0,0,width,height);
    }
    const margin=20,ledgerWidth=width-margin*2,footer=height-bottom-53;
    const ledgerY=footer-70;
    const hasBasket=roomChapter===0&&placed>=3,hasChime=roomChapter===0&&placed===4;
    const shelf=Math.min(ledgerY-28,height*.681);
    const scene=drawRoomProps(roomChapter+1,shelf);
    courtyardTitle(ctx,sceneNames[roomChapter],width/2,top+43,Math.min(width*.115,49));
    text(ctx,'已摆 '+placed+' / 4 件',width/2,top+81,13,courtyardInk.gold,'center',650);
    function propControl(id:string,label:string,bounds:Rect,pressed?:boolean){
      const w=Math.max(44,bounds.w*scene.scale),h=Math.max(44,bounds.h*scene.scale);
      controls.push({id,label,pressed,x:scene.x+(bounds.x+bounds.w/2)*scene.scale-w/2,
        y:scene.y+(bounds.y+bounds.h/2)*scene.scale-h/2,w,h});
    }
    if(roomChapter===0&&placed>=1){
      const open=curtain?.to===1;
      const drape=curtainHeight();
      propControl('room-curtain',open?'拉回窗帘':'拉开窗帘',
        {...curtainBounds,w:curtainBounds.w*(1-.62*curtainProgress()),
          y:216+(curtainBounds.y-216)*drape,h:curtainBounds.h*drape},open);
      if(placed>=2)propControl('room-plant','小花盆，让'+catNames[progress.companion]+'闻一下',flowerpotBounds);
      const message=roomReaction()||(placed===1?'点一下窗帘':placed===2?'点窗帘或花盆':'点窗台上的摆件');
      text(ctx,message,width/2,Math.min(shelf+36,ledgerY-12),13,courtyardInk.cream,'center',650);
    }
    if(hasBasket){
      const catName=catNames[progress.companion],done=basketProgress()===1;
      const bounds=sleepBasketBounds;
      controls.push({id:'room-basket',label:done?catName+'已窝进藤编睡篮':'藤编睡篮，让'+catName+'进去',
        pressed:basketAt!==undefined,x:scene.x+bounds.x*scene.scale,y:scene.y+bounds.y*scene.scale,
        w:bounds.w*scene.scale,h:Math.max(44,bounds.h*scene.scale)});
    }
    if(hasChime)propControl('room-chime','拨响风铃',windChimeBounds);
    if(roomChapter===1&&placed>=1){
      propControl('room-pencil','笔筒，让'+catNames[progress.companion]+'拨一下笔',pencilPotBounds);
      text(ctx,roomReaction()||'点一下笔筒',width/2,Math.min(shelf+36,ledgerY-12),13,courtyardInk.cream,'center',650);
    }
    courtyardPanel(ctx,{x:margin,y:ledgerY,w:ledgerWidth,h:60});
    ctx.fillStyle='#d6bb8361';
    for(let i=1;i<4;i++)ctx.fillRect(margin+i*ledgerWidth/4,ledgerY+11,1,38);
    const slot=ledgerWidth/4,actions:readonly RoomPropAction[]|undefined=roomPropActions[roomChapter];
    decorations.slice(first,first+4).forEach((label,i)=>{
      const needed=(first+i+1)*3,owned=i<placed;
      const x=margin+i*slot,center=x+slot/2;
      const action=owned?actions?.[i]:undefined;
      const rested=action==='room-basket'&&basketProgress()===1;
      const pressed=action==='room-curtain'?curtain?.to===1:action==='room-basket'?basketAt!==undefined:undefined;
      if(action && (pressed||roomCue?.id===action&&clock-roomCue.at<640)){
        ctx.fillStyle='#efcd8e28';ctx.fillRect(x+3,ledgerY+6,slot-6,48);
      }
      text(ctx,label,center,ledgerY+20,Math.min(15,ledgerWidth/21),courtyardInk.cream,'center',650);
      const status=action==='room-curtain'&&pressed?'点按拉回':rested?'猫窝好了':
        action?'点按互动':owned?'已摆好':'第 '+needed+' 关';
      text(ctx,status,center,ledgerY+42,11,action?courtyardInk.gold:courtyardInk.dim);
      if(action){
        controls.push({id:'room-item-'+action.slice('room-'.length),label:label+'，'+status,pressed,x,y:ledgerY,w:slot,h:60});
      }
    });
    const third=ledgerWidth/3;
    link('room-prev','‹ 上一处',{x:margin,y:footer,w:third,h:44},!roomChapter);
    link('room-back',roomReturn==='result'?'返回结算':words.home,{x:margin+third,y:footer,w:third,h:44});
    link('room-next','下一处 ›',{x:margin+third*2,y:footer,w:third,h:44},roomChapter===5);
  }
  function recruitScreen(){
    drawMenu();
    const g=growthToday(),available=availableCats(g),missing=available.filter(id=>!progress.owned.includes(id));
    heading('寻访猫咪','招募券 '+g.tickets+' 张     爪印 '+g.paws+' 枚');
    const row=Math.max(44,Math.min(50,(height-top-bottom-301)/6));
    courtyardPanel(ctx,{x:22,y:top+80,w:width-44,h:row*6});
    for(let i=0;i<6;i++){
      const id=(i+2) as CatId,y=top+80+i*row;
      if(i){ctx.fillStyle='#d6bd8740';ctx.fillRect(32,y,width-64,1);}
      catFace(ctx,host.art,id,{x:29,y:y+4,w:row-8,h:row-8});
      text(ctx,catNames[id],40+row,y+row/2,16,courtyardInk.cream,'left');
      if(missing.includes(id)&&g.paws>=3)link('redeem:'+id,'3 枚爪印兑换',{x:width-145,y,w:120,h:row});
      else text(ctx,progress.owned.includes(id)?'已相遇':available.includes(id)?'可以寻访':'第 '+milestones[i]+' 关开放',width-36,y+row/2,13,courtyardInk.dim,'right');
    }
    const y=height-bottom-172;
    text(ctx,notice || (!missing.length?(available.length?'当前开放的猫已集齐':'完成第 3 关后开放寻访'):g.dailyGranted?'今日招募券已领取':'今天再完成 '+(2-g.dailyLevels.length)+' 道不同关卡得券'),width/2,y-16,13,courtyardInk.gold);
    add('use-ticket','用一张券寻访',{x:26,y,w:width-52,h:46},true,!missing.length||!g.tickets);
    if(host.rewardedVideo && g.cleared>=3)add('recruit-video',recruitUnavailable?'视频暂时不可用':'看视频寻访',{x:26,y:y+54,w:width-52,h:44},false,!missing.length||recruitUnavailable||!adReady('recruit'),15);
    link('recruit-back','返回图鉴',{x:22,y:height-bottom-54,w:width-44,h:44});
  }
  function settingsScreen(){
    drawMenu();
    heading(words.settings);
    const y=top+111;
    const settings=[['sound',words.sound,progress.sound],['motion',words.motion,progress.reducedMotion]] as const;
    settings.forEach(([id,label,on],i)=>{
      const r={x:28,y:y+i*64,w:width-56,h:54};
      courtyardPanel(ctx,r);
      text(ctx,label,r.x+16,r.y+r.h/2,17,courtyardInk.cream,'left',650);
      text(ctx,on?words.on:words.off,r.x+r.w-80,r.y+r.h/2,14,courtyardInk.dim);
      courtyardSwitch(ctx,r.x+r.w-40,r.y+r.h/2,on);
      controls.push({id,label,pressed:on,...r});
    });
    const size=Math.min(175,height*.29);
    const catY=Math.max(y+122,Math.min(height*.681,height-bottom-107)-size);
    courtyardCat(ctx,host.art,progress.companion,{x:(width-size)/2,y:catY,w:size,h:size});
    add('back','好了',{x:28,y:height-bottom-89,w:width-56,h:52},true);
  }
  function draw(now:number){
    advance(now);controls=[];
    if(busy){card('正在播放视频','看完后即可回来',160);return;}
    if(screen==='room')roomScreen();
    else if(screen==='recruit')recruitScreen();
    else if(screen==='home')home();
    else if(screen==='game')drawGame();
    else if(screen==='pause')pauseScreen();
    else if(screen==='result')resultScreen();
    else if(screen==='levels')levelsScreen();
    else if(screen==='cats')catsScreen();
    else if(screen==='settings')settingsScreen();
    else if(screen==='confirm'){
      const switching=queuedLevel!==game?.state.levelId;
      const target=getLevel(queuedLevel);
      const r=card(switching?'换到第 '+target!.number+' 关？':words.restartTitle,words.restartNote,260);
      add('confirm-restart',switching?'换关':words.restart,{x:r.x+18,y:r.y+113,w:r.w-36,h:50},true);
      link('cancel',words.cancel,{x:r.x+18,y:r.y+184,w:r.w-36,h:44});
    }else if(screen==='save-error'){
      const r=card(words.saveError,'当前局面还在，请再试一次',240);
      add('retry-save',words.retrySave,{x:r.x+18,y:r.y+125,w:r.w-36,h:50},true);
    }else if(screen==='read-error'){
      const r=card(!load.ok&&load.reason==='version'?words.incompatible:words.readError,words.readHelp,240);
      add('retry-read',words.retryRead,{x:r.x+18,y:r.y+125,w:r.w-36,h:50},true);
    }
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
  return {
    draw, activate, advance,
    activateControl(id:string,now:number){
      const before=context();
      advance(now);
      if(before===context() && controls.some(c=>c.id===id&&!c.disabled))activate(id);
    },
    resize(w:number,h:number,safeTop=12,safeBottom=12){
      if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return false;
      width=w;height=h;top=Math.max(8,safeTop);bottom=Math.max(8,safeBottom);pointers.clear();return true;
    },
    pointerDown(id:number,x:number,y:number){const target=hit(x,y);if(target)pointers.set(id,{x,y,distance:0,id:target,context:context()});},
    pointerMove(id:number,x:number,y:number){const p=pointers.get(id);if(p){p.distance+=Math.hypot(x-p.x,y-p.y);p.x=x;p.y=y;}},
    pointerUp(id:number,x:number,y:number,now:number){
      advance(now);const p=pointers.get(id);pointers.delete(id);if(!p)return;
      p.distance+=Math.hypot(x-p.x,y-p.y);
      if(p.distance<=8&&p.context===context()&&hit(x,y)===p.id)activate(p.id);
    },
    pointerCancel(id:number){pointers.delete(id);},
    focus(id:string){focused=id;},
    pause(){pointers.clear();clearBoardFeedback();if(game&&!busy&&screen!=='read-error'&&screen!=='save-error'){game.pause();persist(screen==='game'?'pause':screen);}lastFrame=undefined;},
    resetClock(){lastFrame=undefined;},
    ui(){
      const level=(screen==='game'||screen==='result')&&game?levelForRun(game.state):undefined;
      const stage=level?.stages[game!.state.stageIndex];
      if(screen==='result')return {controls,levelId:game?.state.levelId,score:game?.state.score,
        feedback:stage?.goal?goalCopy[stage.goal.kind].done:undefined};
      const objective=stage?.goal&&goalStatus(stage.goal,game!.state.goalMask??0);
      const reaction=screen==='room'?roomReaction():'';
      const boardAction=stage&&boardFeedback(stage.bellCat,stage.goal);
      const boardStatus=stage?boardAction??(hasBoardTools(level!)?
        game!.state.toolUsed?'本局道具已用':'两种道具共用 1 次':stage.label):undefined;
      const feedback=screen==='room'?sceneNames[roomChapter]+'，已摆 '+placedDecor(roomChapter+1)+' / 4 件'
        +(reaction?'，'+reaction:''):
        objective?objective.count+'，'+(boardAction??objective.instruction):
        stage?.bellCat!==undefined?boardStatus+'，剩 '+tileCount(game!.state.board)+' 张':boardStatus;
      return {controls,levelId:game?.state.levelId,score:game?.state.score,feedback};
    },
    state(){return {screen,width,height,controls:controls.map(c=>({...c})),run:game?.snapshot(),progress:progress?clone(progress):undefined,saveKey:'link-the-cats:prototype:v1',gift};},
  };
}

