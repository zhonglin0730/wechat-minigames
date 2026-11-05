import { levels as defaultLevels } from '../core/levels';
import type { Level } from '../core/game';
import { createContinueLedger,type ContinueData,type ContinueSource,type ContinueResponse,type VideoAvailability } from '../core/continue-ledger';
import { inspectChallengeStore,contentVersion,withResolution,type ChallengeSnapshot,type ChallengeStore,type SnapshotIssue } from '../core/snapshot';
import { createWholeRun,parseWholeProgress,STAGE_TRANSITION_MS,type WholeProgress,type WholeEvent } from '../core/whole-run';
import { recordAddress,wholeRuleLevel,mainIdentity,sampleIdentity,type WholeLevel } from '../core/content';
import { createRecruitmentLedger,emptyRecruitmentData,type RecruitmentData } from '../core/recruitment';
import type { Progress } from '../core/progress';
import { createGestures } from '../core/gestures';
import { totalScore } from '../core/records';
import { copy, productCopy as words, difficultyCopy as diff,wholeCopy,sampleCopy,blockedCopy } from '../copy';
import { createGame } from './game';
import { plaque, sprite } from './clay';
import { productLayout, type Rect } from './layout';
import type { ArtAssets, CanvasContext, GameAudio } from './types';
export type Screen='home'|'levels'|'playing'|'pause'|'settings'|'win'|'end'|'failure'|'rule'|'save-error'|'storage-notice'|'stage-transition';
export interface Control extends Rect {id:string;label:string;disabled?:boolean;primary?:boolean;}
export interface ProductHost {art:ArtAssets;progress:Progress;save(progress:Progress):boolean;now():number;serverDay():string;random?():number;sound:GameAudio;createSurface?(width:number,height:number):{image:unknown;ctx:CanvasContext};}
export interface WholeMode {definition:WholeLevel;index:number;count:number;progress:WholeProgress;definitions?:WholeLevel[];}
export function createProduct(ctx:CanvasContext,host:ProductHost,levels:Level[]=defaultLevels,mode?:WholeMode){
 const sampleMode=mode?.definition.progressSlot===sampleIdentity.progressSlot;
 const mainMode=mode?mode.definition.progressSlot===mainIdentity.progressSlot:levels===defaultLevels;
 let progress=host.progress,screen:Screen='home',settingsReturn:Screen='home',levelReturn:Screen='home';
 let width=390,height=844,layout=productLayout(width,height),tutorial=false,saved=true;
 let matSurface:ReturnType<NonNullable<ProductHost['createSurface']>>|undefined,matBackground=host.art.images.background;
 let gameTime=0,lastFrame=host.now(),challengeId:string|undefined,transitionAt=Infinity,pauseReturn:'playing'|'stage-transition'='playing';
 let wholeProgress=mode?.progress,wholeIssue:SnapshotIssue|undefined;
 if(mode&&progress.wholeProgress!==undefined){try{wholeProgress=parseWholeProgress(progress.wholeProgress);}catch{wholeIssue='unsupported-save';}}
 const wholeRun=mode?createWholeRun(mode.definition,mode.index,mode.count,wholeProgress!,():boolean=>{
  const events=wholeRun!.state().events;return saveCompletion(events[events.length-1],mode.index+1);
 }):undefined;
 const definitions=mode?(mode.definitions??[mode.definition]).map((definition,i)=>({definition,recordKey:recordAddress(definition).key,levelId:mode.definitions?i+1:mode.index+1})):[];
 let recruitment:ReturnType<typeof createRecruitmentLedger>|undefined,recruitmentIssue:SnapshotIssue|undefined,continueForSave:ContinueData|undefined;
 if(mainMode){try{recruitment=createRecruitmentLedger(progress.recruitmentData===undefined?emptyRecruitmentData():progress.recruitmentData,{
  random(){if(!host.random)throw Error('missing-recruitment-random');return host.random();},
  save:data=>commitProgress(continueForSave??ledger.state().data,data),
 });}catch{recruitmentIssue='unsupported-save';}}
 const loaded=inspectChallengeStore(progress.challengeState,levels,progress.continueData,definitions,wholeProgress),writeBlocked=!!(progress.loadIssue||wholeIssue||recruitmentIssue||loaded.issue);
 let store=loaded.store,snapshotIssue:SnapshotIssue|undefined=progress.loadIssue??wholeIssue??recruitmentIssue??loaded.issue,restored=false,exitTo:'home'|'levels'='home',exitReturn:Screen='pause';
 const versions=new Map(levels.map(l=>[l.id,contentVersion(l)]));
 saved=!writeBlocked;
 const failureReason='soft-failure' as const;
 host.sound.enabled=progress.soundEnabled;
 function persist(){return wholeRun?.state().dirty?wholeRun.flush():ledger.flush();}
 function saveCompletion(event:Pick<WholeEvent,'type'|'firstComplete'>|undefined,mainLevel:number):boolean{
  if(mainMode&&event?.type==='level_completed'&&event.firstComplete){
   const before=progress;if(recruitment!.completeMainLevel(mainLevel)==='write-failed')return false;
   if(progress!==before)return true;
  }
  return ledger.flush();
 }
 const game=createGame(ctx,{art:host.art,records:progress.bests,now:()=>gameTime,sound:host.sound,update(){},staged:wholeRun?{ruleLevel:wholeRuleLevel(mode!.definition),onStageComplete(index){
  const s=game.state(),m=s.mistakes;
  if(wholeRun.completeStage(challengeId!,index,{score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:m.errors,opportunities:m.remaining,continueUsed:m.continueUsed})&&wholeRun.state().phase==='transition'){gestures.cancelAll();screen='stage-transition';transitionAt=gameTime+STAGE_TRANSITION_MS;}
 } }:undefined,onComplete:bests=>{
  const level=game.state().level,firstComplete=progress.bests[level]===undefined;progress={...progress,bests,currentLevel:Math.min(level+1,levels.length),unlockedLevel:Math.max(progress.unlockedLevel,Math.min(level+1,levels.length))};
  if(tutorial){tutorial=false;game.setTutorial(false);}
  return saveCompletion({type:'level_completed',firstComplete},level);
 }},levels);
 function liveSnapshot(data:ContinueData):ChallengeSnapshot|null {
  if(!challengeId)return store.current?withResolution(store.current,data):null;
  const s=game.state();if(s.mistakes.completed&&!wholeRun)return null;
  const snapshot:ChallengeSnapshot={version:1,challengeId,levelId:levels[s.level-1].id,contentVersion:versions.get(levels[s.level-1].id)!,rulesVersion:1,stageIndex:0,status:'playing',remaining:s.ribbons.filter(r=>!s.removed.includes(r.id)).map(r=>r.id),opportunities:s.mistakes.remaining,totalErrors:s.mistakes.errors,score:s.score,combo:s.combo,maxCombo:s.maxCombo,hint:s.hint,continue:{used:s.mistakes.continueUsed,target:s.continueHint},failureResolution:null,pendingReward:null};
  if(wholeRun){const w=wholeRun.state();Object.assign(snapshot,{version:2,levelId:mode!.index+1,contentVersion:mode!.definition.contentVersion,rulesVersion:mode!.definition.rulesVersion,stageIndex:w.stageIndex,whole:{recordKey:w.address.key,stageId:mode!.definition.stages[w.stageIndex].stageId,phase:w.phase,events:w.events,delta:w.delta,firstComplete:w.firstComplete}});}
  return withResolution(snapshot,data);
 }
 function projectStore(data:ContinueData):ChallengeStore {
  const current=liveSnapshot(data),pending:ChallengeStore['pending']={};
  for(const [id,s] of Object.entries(store.pending)){const next=withResolution(s,data);if(next.pendingReward)pending[id]=next;}
  if(current){if(current.pendingReward)pending[current.challengeId]=current;else delete pending[current.challengeId];}
  return {version:1,current,pending};
 }
 function commitProgress(continueData:ContinueData,recruitmentData?:RecruitmentData){if(writeBlocked){saved=false;return false;}const challengeState=projectStore(continueData),next={...progress,challengeState,continueData,...(wholeRun?{wholeProgress:wholeRun.state().progress}:{}),...(recruitmentData?{recruitmentData}:{}),freeContinueUsed:progress.freeContinueUsed||continueData.tutorial.claimed,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}};try{saved=host.save(next);}catch{saved=false;}snapshotIssue=saved?undefined:'write-failed';if(saved){progress=next;store=challengeState;}return saved;}
 const ledger=createContinueLedger(progress.continueData,{serverDay:host.serverDay,
  save(continueData){if(!recruitment)return commitProgress(continueData);continueForSave=continueData;try{return recruitment.flush();}finally{continueForSave=undefined;}},
  canApply:id=>id===challengeId&&screen==='failure'&&game.state().mistakes.canContinue&&originalStage(id),
  apply(id){if(id!==challengeId||screen!=='failure'||!game.continueRun())return false;screen='playing';lastFrame=host.now();return true;},
 });
 function originalStage(id:string){const original=store.pending[id]??(store.current?.challengeId===id?store.current:undefined);return !wholeRun||!!original&&original.stageIndex===game.state().stageIndex&&original.whole?.recordKey===wholeRun.state().address.key;}
 const gestures=createGestures(targetAt,({x,y})=>input(x,y));
 function resize(w:number,h:number,top=0,bottom=0){gestures.cancelAll();width=w;height=h;layout=productLayout(w,h,top,bottom);matSurface=undefined;game.resize(layout.board.w,layout.board.h,layout.unit);}
 function start(n:number){if(wholeRun){if(writeBlocked){screen='storage-notice';return;}challengeId=ledger.newChallenge();wholeRun.start(challengeId);game.start(0);tutorial=mode!.definition.rulesPolicy==='tutorial-protected'&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};game.setTutorial(tutorial);screen='playing';restored=false;gameTime=0;transitionAt=Infinity;lastFrame=host.now();persist();return;}if(n<1||n>progress.unlockedLevel||n>levels.length)return;progress={...progress,currentLevel:n};tutorial=n===1&&!progress.tutorialDone;if(tutorial)progress={...progress,tutorialDone:true};const rule=n>=4&&!progress.mistakeRuleSeen;
  if(writeBlocked){screen='storage-notice';return;}
  if(rule)progress={...progress,mistakeRuleSeen:true};
  challengeId=ledger.newChallenge();game.start(n-1);game.setTutorial(tutorial);screen=rule?'rule':'playing';restored=false;lastFrame=host.now();persist();}
 function restore(s:ChallengeSnapshot){
  if(writeBlocked){screen='storage-notice';return false;}
  if(s.whole&&s.whole.recordKey!==wholeRun?.state().address.key)return false;
  challengeId=s.challengeId;gameTime=0;tutorial=false;
  if(s.whole){wholeRun!.restore(s.challengeId,s.stageIndex,s.whole);game.start(s.stageIndex,s);}else game.start(levels.findIndex(l=>l.id===s.levelId),s);
  game.setTutorial(false);screen=s.status==='transition'?'stage-transition':s.status==='completed'?'win':s.status==='playing'?'playing':'failure';transitionAt=screen==='stage-transition'?STAGE_TRANSITION_MS:Infinity;restored=true;lastFrame=host.now();return true;
 }
 function openLevel(n:number){if(wholeRun){if(store.current?.whole?.recordKey===wholeRun.state().address.key)restore(store.current);else start(1);return;}if(writeBlocked){screen='storage-notice';return;}if(store.current?.levelId===levels[n-1]?.id)restore(store.current);else start(n);}
 function saveExit(destination:'home'|'levels'){exitTo=destination;const from=screen==='save-error'?exitReturn:screen;persist();if(!saved){exitReturn=from;screen='save-error';return;}if(destination==='levels')levelReturn=from;screen=destination;}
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
 function controls():Control[]{
  const y=layout.header.y,center=(layout.top+layout.height-layout.bottom)/2;
  const button=(id:string,label:string,x:number,y:number,w:number,h=48,primary=false):Control=>({id,label,x,y,w,h,primary});
  if(wholeRun&&screen==='home')return [button('start',store.current?.whole?.recordKey===wholeRun.state().address.key?words.continue:words.start,64,layout.homeCenter+110,232,64,true),button('settings',words.settings,266,y,82)];
  if(wholeRun&&screen==='win')return [button('replay',copy.replay,64,center+177,232,60,true),button('home',words.home,64,center+249,232)];
  if(screen==='stage-transition')return [button('pause',words.pause,288,y,60,50)];
  if(screen==='home')return [button('start',store.current||Object.keys(progress.bests).length?words.continue:words.start,64,layout.homeCenter+110,232,64,true),button('levels',copy.choose,64,layout.homeCenter+186,232),button('settings',words.settings,266,y,82)];
  if(screen==='save-error')return [button('retry-save',words.retrySave,72,center+36,216,52,true),button('cancel-save',words.back,72,center+106,216)];
  if(screen==='storage-notice')return [button('notice-home',words.back,72,center+66,216)];
  if(screen==='levels'){const columns=levels.length>10?4:2,w=columns===4?76:154,gap=columns===4?8:12;
   return [button('back',words.back,12,y,76),...levels.map((_,i)=>({...button(`level-${i+1}`,words.levelAccess(i+1,progress.bests[i+1],i+1>progress.unlockedLevel),18+(i%columns)*(w+gap),center-238+Math.floor(i/columns)*92,w,80),disabled:i+1>progress.unlockedLevel}))];}
  if(screen==='failure')return [...(continueOffer()?[button('free-continue',saved?diff.freeContinue:diff.retryContinue,64,center+20,232,56,true)]:[]),button('restart',diff.restart,64,center+92,232),button(wholeRun?'home':'levels',wholeRun?words.home:diff.select,64,center+154,232)];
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
 function stat(label:string,value:string,x:number,y:number){text(label,x,y,14,'#59351f');text(value,x,y+27,26);}
 function draw(now:number){
  const elapsed=Math.max(0,now-lastFrame);lastFrame=now;if(screen==='playing'||screen==='stage-transition')gameTime+=elapsed;
  if(screen==='stage-transition'&&gameTime>=transitionAt&&game.advanceStage()){wholeRun!.advance();gestures.cancelAll();screen='playing';transitionAt=Infinity;persist();}
  ctx.clearRect(0,0,width,height);ctx.save();ctx.scale(layout.unit,layout.unit);
  const bg=host.art.images.background;
  if(bg){const ratio=Math.max(360/bg.width,layout.height/bg.height),dw=bg.width*ratio,dh=bg.height*ratio;ctx.drawImage(bg,(360-dw)/2,(layout.height-dh)/2,dw,dh);}
  else{ctx.fillStyle='#c59b76';ctx.fillRect(0,0,360,layout.height);}
  const center=(layout.top+layout.height-layout.bottom)/2;
  if(['playing','pause','failure','rule','stage-transition'].includes(screen)){
   const b=layout.board;ctx.fillStyle='#fff0d6';ctx.fillRect(0,0,360,b.y-5);ctx.fillRect(0,b.y+b.h+4,360,layout.height-b.y-b.h-4);mat(b);
   ctx.save();round(b);ctx.clip();ctx.translate(b.x,b.y);game.draw(gameTime);ctx.restore();
   const s=gameView();
   text(levelLabel(),20,layout.header.y+31,20,'#53301d','left');
   if(s.mistakes.limit!==null)text(diff.remaining(s.mistakes.remaining!),170,layout.header.y+30,14,'#59351f');
   stat(copy.scoreLabel,String(s.score),67,layout.hud.y+10);stat(copy.comboLabel,`×${s.combo}`,180,layout.hud.y+10);stat(copy.totalLabel,String(s.total),293,layout.hud.y+10);
   const d=layout.decoration;
   for(const cat of layout.cats)sprite(ctx,host.art,cat.key,cat.x,cat.y,cat.w,cat.h);
   if(tutorial)text(mode?.definition.rulesPolicy==='tutorial-protected'?sampleCopy.tutorial:words.tutorial,180,b.y+32,14,'#59351f');
   const feedback=s.effects.label;
   if(s.feedback.blocked&&gameTime-s.feedback.blocked.time<850)text(blockedCopy[s.feedback.blocked.reason],180,d.y+29,14,'#8d351e');
   else if(!tutorial&&feedback&&gameTime-feedback.time<850)text(`${copy.combo(feedback.combo)}   ${copy.float(feedback.combo*100)}`,180,d.y+29,16,'#8d351e');
   else if(!tutorial)text(words.remaining(s.removed.length,s.ribbons.length),180,d.y+29,16,'#59351f');
   if(screen==='playing'&&s.won)screen='win';
  }
  if(screen==='home'){
   mat(layout.homePanel);const homeCenter=layout.homeCenter;
   plaque(ctx,host.art,'title',42,homeCenter-281,276,126);text(copy.title,180,homeCenter-202,34);
   sprite(ctx,host.art,'celebration',35,homeCenter-138,290,206);
   text(wholeRun?(sampleMode?mode!.definition.name:wholeCopy.fixture(wholeRun.state().stageCount)):copy.total(totalScore(progress.bests)),180,homeCenter+88,18);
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
   sprite(ctx,host.art,'celebration',26,center-184,308,218);
   if(ending){text(words.end(levels.length),180,center+78,24);text(words.thanks,180,center+110,14,'#8a6041','center',false);text(copy.total(totalScore(progress.bests)),180,center+141,20);}
   else{
    const record=s.newRecord?`${copy.newRecordLabel} ${copy.float(s.delta)}`:mode?(sampleMode?mode.definition.name:wholeCopy.fixture(mode.definition.stages.length)):copy.level(s.level);
    text(diff.stars(s.mistakes.stars!),180,center+42,16);
    text(record,180,center+70,16,s.newRecord?'#ad4a2d':'#8a6041');
    stat(copy.scoreLabel,String(s.score),78,center+106);stat(copy.bestComboLabel,`×${s.maxCombo}`,180,center+106);stat(copy.totalLabel,String(s.total),282,center+106);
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
  for(const c of controls()){
   if(c.id.startsWith('level-'))continue;
   ctx.save();if(c.disabled)ctx.globalAlpha=.5;
   plaque(ctx,host.art,c.primary?'button':'pill',c.x,c.y,c.w,c.h);
   text(c.label,c.x+c.w/2,c.y+c.h/2+(c.primary?8:6),c.primary?24:16);ctx.restore();
  }
  ctx.restore();
 }
 function gameView(){const s=game.state(),w=wholeRun?.state();return {...s,...(w?{total:w.total,delta:w.delta,newRecord:w.delta>0}:{})};}
 function levelLabel(){if(mode?.definition.rulesPolicy==='tutorial-protected')return sampleCopy.label(mode.definition.id);const n=game.state().level+(wholeRun?.state().phase==='transition'?1:0);return wholeRun?(sampleMode?sampleCopy.stage(mode!.definition.id,n,wholeRun.state().stageCount):wholeCopy.stage(n,wholeRun.state().stageCount)):copy.level(n);}
 function state(){const s=gameView(),b=layout.board,data=ledger.state().data,{recruitmentData,...publicProgress}=progress;return {...s,whole:wholeRun?.state(),recruitment:recruitment?.state(),levelLabel:levelLabel(),challengeId,snapshot:liveSnapshot(data),snapshotDiagnostic:{issue:snapshotIssue,writeBlocked,restored},gestures:gestures.state(),screen,tutorial,failure:{reason:failureReason,freeContinueAvailable:continueOffer()==='tutorial',continueSource:continueOffer(),resolution:challengeId?data.failures[challengeId]:undefined},progress:{...publicProgress,continueData:data,bests:{...progress.bests},failureStreaks:{...progress.failureStreaks}},storageSaved:saved&&(wholeRun?.state().saved??true),soundEnabled:progress.soundEnabled,viewport:{width,canvasHeight:height,...layout},layout:{boardX:(b.x+s.layout.boardX)*layout.unit,boardY:(b.y+s.layout.boardY)*layout.unit,boardScale:s.layout.boardScale*layout.unit},controls:controls()};}
 function useHint(){if(screen!=='playing'||!game.useHint())return false;persist();return true;}
 function resumePending(requestId:string){const s=store.pending[ledger.state().data.requests[requestId]?.challengeId];if(!s||s.pendingReward?.requestId!==requestId||writeBlocked||!restore(s))return false;persist();return saved;}
 resize(width,height);return {state,resize,pointerDown:gestures.down,pointerMove:gestures.move,pointerUp:gestures.up,pointerCancel:gestures.cancel,cancelGestures:gestures.cancelAll,activate,draw,pause,requestContinue,resolveContinue,useHint,resumePending,recruitment};
}
