import { installWxBootErrorGuard, normalizeWxPerfNow, patchCanvas2DCompat, readWechatViewport } from '../../../../shared/wechat-compat.ts';
import {paintBoot} from '../render/boot.ts';
import {createMusic} from './music.ts';
import type {createProduct} from '../render/product.ts';
import type {StoragePort} from './store.ts';
import type {Paper} from './paper.ts';
declare const GameGlobal:{linkCatsDash:Paper};
import { createWechatSound } from './wechat-audio.ts';
import { createWechatVideo } from './wechat-ads.ts';
import type { Remote } from './wechat-cloud.ts';
import { ASSET_FILES } from './assets.ts';
import type { Art } from '../render/types.ts';
declare const wx:any;
declare const __LINK_CATS_CONFIG__: {adUnitId:string; cloudEnv:string};
const config=__LINK_CATS_CONFIG__;
const music=createMusic(()=>wx.createInnerAudioContext(),'paper/','sound/');
let soundReady=false,soundPending=false,retrySoundAt=0;
// 首章可直接播放。换景时才取其余曲目，回调仅标记就绪，下一帧仍以当前场景和静音设置为准。
function selectMusic(id:number){
  if(id<1||soundReady)return music.select(id);
  music.select(-1);
  if(soundPending||Date.now()<retrySoundAt)return;
  soundPending=true;
  const retry=()=>{soundPending=false;retrySoundAt=Date.now()+30000;};
  const timer=setTimeout(retry,15000);
  try{
    wx.loadSubpackage({name:'sound',success(){clearTimeout(timer);soundReady=true;},
      fail(){clearTimeout(timer);retry();}});
  }catch{clearTimeout(timer);retry();}
}
const sound=createWechatSound(wx.createWebAudioContext ? () => wx.createWebAudioContext() : undefined);
function openRemote():Remote | undefined {
  if (!config.cloudEnv || !wx.cloud) return;
  try { wx.cloud.init({env:config.cloudEnv}); } catch { return; }
  return data=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('云服务暂时没有响应')),3500);
    Promise.resolve().then(()=>wx.cloud.callFunction({name:'linkCatsAccount',data})).then(
      reply=>{clearTimeout(timer);resolve(reply.result);},
      error=>{clearTimeout(timer);reject(error);},
    );
  });
}
const remote=openRemote();
// Keep the initial cloud read parallel to the paper download. Validate only
// after the same catalog used by the game is available.
const firstRead=remote?.({action:'load'}).catch(()=>null);
function services({SAVE_KEY,createBackup,createAdQuota}:Paper){
  const local:StoragePort={
    read(){
      const raw=wx.getStorageSync(SAVE_KEY);
      if (raw===undefined||raw===null||raw==='') return null;
      if (typeof raw!=='string') throw Error('存档格式错误');
      return raw;
    },
    write:raw=>wx.setStorageSync(SAVE_KEY,raw),
  };
  const baseKey=SAVE_KEY+':cloud:'+config.cloudEnv;
  const backup=remote ? createBackup(remote,{
    local,
    readBase:()=>wx.getStorageSync(baseKey)||null,
    writeBase:base=>wx.setStorageSync(baseKey,base),
    preserveLocal:raw=>wx.setStorageSync(baseKey+':before-restore',raw),
    warnConflict:()=>wx.showToast?.({title:'本机与云端进度已分别保留',icon:'none'}),
    restoreConflict:()=>new Promise<boolean>(resolve=>{
      if (!wx.showModal) return resolve(false);
      wx.showModal({title:'两台设备的进度不同',content:'可继续本机进度，或载入云端存档。本机原进度会保留备份。',
        confirmText:'载入云端',cancelText:'用本机',success:(res:{confirm:boolean})=>resolve(!!res.confirm),fail:()=>resolve(false)});
    }),
  }) : undefined;
  const video=remote && config.adUnitId && wx.createRewardedVideoAd
    ? createWechatVideo(()=>wx.createRewardedVideoAd({adUnitId:config.adUnitId}),createAdQuota(remote)) : undefined;
  return {backup,video,local};
}
let ports:ReturnType<typeof services>|undefined;
const bootGuard=installWxBootErrorGuard(wx,'连个猫猫启动诊断');
const canvas=wx.createCanvas(),ctx=patchCanvas2DCompat(canvas.getContext('2d'));
let app:ReturnType<typeof createProduct>|undefined,dpr=1,failed=false,loading=false;
let dirty=true,percent=0;
const now=()=>normalizeWxPerfNow(wx);
function resize(){
  const vp=readWechatViewport(wx,{minTop:12,minBottom:8,capsuleGap:8});
  if(!vp.valid)return;
  if(app&&!app.resize(vp.width,vp.height,vp.top,vp.bottom))return;
  dirty=true;dpr=vp.dpr;canvas.width=Math.round(vp.width*dpr);canvas.height=Math.round(vp.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
}
let bootArt:Partial<Art>={},restore:Promise<void>|undefined;
function picture(file:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const img=wx.createImage(),timer=setTimeout(()=>reject(Error('图片加载超时')),12000);
    img.onload=()=>{clearTimeout(timer);resolve(img);};
    img.onerror=()=>{clearTimeout(timer);reject(Error('图片加载失败'));};
    img.src='paper/'+file;
  });
}
async function load(){
  if(loading)return;loading=true;failed=false;percent=0;dirty=true;
  try{
    await new Promise<void>((resolve,reject)=>{
      let pending=true;
      const finish=()=>{pending=false;clearTimeout(timer);};
      const timer=setTimeout(()=>{finish();reject(Error('美术分包加载超时'));},20000);
      const task=wx.loadSubpackage({name:'paper',success:()=>{finish();resolve();},fail:(error:unknown)=>{finish();reject(error);}});
      task?.onProgressUpdate?.(({progress}:{progress:number})=>{
        if(!pending||!Number.isFinite(progress))return;
        percent=Math.max(0,Math.min(100,progress));dirty=true;
      });
    });
    const {createProduct}=GameGlobal.linkCatsDash;
    const {local,backup,video}=ports??=services(GameGlobal.linkCatsDash);
    restore??=backup?.initialize(firstRead);
    const art:Partial<Art>={};bootArt=art;
    const critical=['heads','materials','courtyard','courtyardOrange','courtyardWordmark','homeInk','courtyardCats','windowRoom','windowOrange','roomProps','laterRoomProps'] as const;
    const loadKey=async(key:keyof Art)=>{art[key]=await picture(ASSET_FILES[key]);dirty=true;};
    await Promise.all([restore,...critical.map(loadKey)]);
    // These scenes can fall back to the original room until ready.
    for(const key of ['windowPair','roomTitles','studio','lounge','veranda','teahouse','starlight','actions','elements','postcards','landscapes'] as const)
      void loadKey(key).catch(()=>console.warn('场景暂用窗台',key));
    app=createProduct(ctx,{
      art:art as Art,
      storage:backup?.storage??local,
      ...(video?{rewardedVideo:video}:{}),
      wallTime:()=>Date.now(),sound:sound.play,music:wx.createInnerAudioContext?selectMusic:undefined,
      haptic:()=>{wx.vibrateShort?.({type:'light'})},
      makeSurface(w,h){const image=wx.createCanvas();image.width=w;image.height=h;return {image,ctx:patchCanvas2DCompat(image.getContext('2d'))};},
    });resize();
  }catch(error){console.error('猫片加载失败',error);failed=true;dirty=true;}finally{loading=false;}
}
interface Touch { identifier:number; clientX:number; clientY:number }
interface TouchEvent { changedTouches:Touch[] }
wx.onTouchStart((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerDown(t.identifier,t.clientX,t.clientY);});
wx.onTouchMove((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerMove(t.identifier,t.clientX,t.clientY);});
wx.onTouchEnd((e:TouchEvent)=>{music.touch();for(const t of e.changedTouches)app?.pointerUp(t.identifier,t.clientX,t.clientY,now());if(failed)void load();});
wx.onTouchCancel((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerCancel(t.identifier);});
wx.onHide(()=>{music.background(true);app?.pause();sound.pause();void ports?.backup?.flush();});wx.onShow(()=>{music.background(false);app?.resetClock();resize();});wx.onWindowResize?.(resize);
function frame(){
  requestAnimationFrame(frame);
  if(!app&&!dirty)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(app){app.draw(now());bootGuard.markBootOk();return;}
  paintBoot(ctx,canvas.width/dpr,canvas.height/dpr,bootArt,failed,percent);
  dirty=false;
}
resize();requestAnimationFrame(frame);void load();

