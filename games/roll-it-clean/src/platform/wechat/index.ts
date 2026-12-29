import { installWxBootErrorGuard, patchCanvas2DCompat, readWechatViewport } from '../../../../../shared/wechat-compat';
import { localServerDay,createLocalServerAccept } from '../day';
import { loadProgress,saveProgress } from '../progress';
import { createRecordStorage } from './records';
import { createExperience } from '../../render/experience';
import {trayMainLevels as levels,TRAY_MAIN_SAVE_SUFFIX} from '../../content/tray-main';
import { WechatAudio } from './audio';
import {createWechatMusic} from './music';
import { loadWechatArt } from './art';
import { WECHAT_CONFIG } from './config';
import { createWechatAssistAd,createWechatRecruitmentVideo } from './ads';
import { createWechatCloudSync } from './cloud';
import shareCard from '../../../assets/wechat/share.json';
import type { Progress } from '../../core/progress';
import type { CanvasContext } from '../../render/types';
declare const wx:any;
declare const __WECHAT_WINDMILL_TRIAL__:boolean;
declare function requestAnimationFrame(callback:(time:number)=>void):number;
const bootGuard=installWxBootErrorGuard(wx,'卷个干净启动诊断');
if (wx.onShareAppMessage) {
 wx.onShareAppMessage(() => shareCard);
 wx.showShareMenu?.({menus:['shareAppMessage']});
}
const canvas=wx.createCanvas(),ctx=patchCanvas2DCompat(canvas.getContext('2d'));
const windmillTrial=typeof __WECHAT_WINDMILL_TRIAL__!=='undefined'&&__WECHAT_WINDMILL_TRIAL__?'craft':undefined;
const storage=createRecordStorage('roll-it-clean:save:v3'+TRAY_MAIN_SAVE_SUFFIX+(windmillTrial?':wechat-windmill-v1':''));
let online=false,syncedServerDay:string|undefined,pulledCloud=false;
const serverDay=()=>syncedServerDay??localServerDay(Date.now()),music=createWechatMusic(),sound=new WechatAudio(),art=loadWechatArt();
const adHooks={onOpen:()=>music.setVisible(false),onClose:()=>music.setVisible(true)};
const assistAd=createWechatAssistAd(WECHAT_CONFIG.adUnitIds.assist,{...adHooks,fallbackFreeOnUnavailable:WECHAT_CONFIG.fallbackFreeOnAdUnavailable});
const recruitmentVideo=createWechatRecruitmentVideo(WECHAT_CONFIG.adUnitIds.recruitment,adHooks);
let freshInstall=false;
const initialProgress=loadProgress({ ...storage, read(){const raw=storage.read();freshInstall=raw===''||raw===undefined;return raw;} },{read:()=>undefined,write(){}},()=>wx.getStorageSync('sound'),levels.length);
let latestDurableProgress:Progress=initialProgress;
let app:ReturnType<typeof createExperience>;
const cloud=createWechatCloudSync({
 env:WECHAT_CONFIG.cloudEnv,
 isFresh:freshInstall,initialProgress,
 canRestore:()=>app?.state().screen==='home',
 onServerDay:day=>{syncedServerDay=day;},
 onRemoteRestored:remote=>{
  if(!saveProgress(storage,remote))return false;
  latestDurableProgress=remote;
  app=bootApp(remote);resize();return true;
 },
});
function bootApp(progress:Progress){
 return createExperience(ctx as CanvasContext,{
  art,progress,
  save:p=>{const ok=saveProgress(storage,p);if(ok){latestDurableProgress=p;cloud.schedulePush(p);}return ok;},
  now:()=>Date.now(),serverDay,serverAccept:createLocalServerAccept(serverDay,()=>online),
  random:()=>Math.random(),sound,music,windmillTrial:'craft',assistAd,recruitmentVideo,hideUnintegratedVideo:true,showHealthAdvice:true,
  createSurface(w,h,sharp){
   const image=wx.createCanvas(),dpr=sharp?currentDpr:1;
   image.width=Math.ceil(w*dpr);image.height=Math.ceil(h*dpr);
   const pen=patchCanvas2DCompat(image.getContext('2d'));
   if(dpr!==1)pen.scale(dpr,dpr);
   return {image,ctx:pen,dpr};
  },
 },levels);
}
app=bootApp(initialProgress);
function syncWhenOnline(){
 music.retry();
 app.syncDaily();
 if(!pulledCloud){pulledCloud=true;void cloud.pull(latestDurableProgress).then(result=>{if(result.status==='offline'||result.status==='error')pulledCloud=false;});}
 else void cloud.flush();
}
wx.getNetworkType?.({success:(info:{networkType:string})=>{online=info.networkType!=='none';if(online)syncWhenOnline();}});
wx.onNetworkStatusChange?.((info:{isConnected:boolean})=>{online=info.isConnected;if(online)syncWhenOnline();});
let currentDpr=1;
function resize(){const vp=readWechatViewport(wx,{minTop:8,minBottom:8,capsuleGap:8});
 if(!vp.valid||!app.resize(vp.width,vp.height,vp.top,vp.bottom))return;
 currentDpr=vp.dpr;canvas.width=Math.round(vp.width*currentDpr);canvas.height=Math.round(vp.height*currentDpr);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);
}
interface Touch {identifier:number;clientX:number;clientY:number;}
interface TouchEvent {changedTouches:Touch[];}
wx.onTouchStart((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerDown(p.identifier,p.clientX,p.clientY);});
wx.onTouchMove((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerMove(p.identifier,p.clientX,p.clientY);});
wx.onTouchEnd((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerUp(p.identifier,p.clientX,p.clientY);if(event.changedTouches.length){music.unlock();void cloud.resumeRestore();}});
wx.onTouchCancel((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerCancel(p.identifier);});
wx.onWindowResize?.(resize);wx.onShow?.(()=>{music.setVisible(true);resize();});wx.onHide?.(()=>{music.setVisible(false);app.pause();void cloud.flush();});
function frame(){requestAnimationFrame(frame);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);app.draw(Date.now());bootGuard.markBootOk();}
resize();requestAnimationFrame(frame);
