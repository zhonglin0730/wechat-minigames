import { createProduct } from '../render/product.ts';
import { SAVE_KEY, type StoragePort } from './store.ts';
import { createWechatSound } from './wechat-audio.ts';
import { createWechatVideo } from './wechat-ads.ts';
import { createAdQuota, createBackup, type Remote } from './wechat-cloud.ts';
import { ASSET_FILES } from './assets.ts';
import type { Art } from '../render/types.ts';
declare const wx:any;
declare const __LINK_CATS_CONFIG__: {adUnitId:string; cloudEnv:string};
const config=__LINK_CATS_CONFIG__;
const sound=createWechatSound(wx.createWebAudioContext ? () => wx.createWebAudioContext() : undefined);
const local:StoragePort={
  read(){
    const raw=wx.getStorageSync(SAVE_KEY);
    if (raw===undefined||raw===null||raw==='') return null;
    if (typeof raw!=='string') throw Error('存档格式错误');
    return raw;
  },
  write:raw=>wx.setStorageSync(SAVE_KEY,raw),
};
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
const canvas=wx.createCanvas(),ctx=canvas.getContext('2d');
let app:ReturnType<typeof createProduct>|undefined,dpr=1,failed=false,loading=false;
const now=()=>wx.getPerformance?.().now()??Date.now();
function resize(){
  const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
  if(!(info.windowWidth>0&&info.windowHeight>0))return;
  const menu=wx.getMenuButtonBoundingClientRect?.(),top=Math.max(12,info.safeArea?.top??0,menu?menu.bottom+8:0);
  const bottom=Math.max(8,info.windowHeight-(info.safeArea?.bottom??info.windowHeight));
  if(app&&!app.resize(info.windowWidth,info.windowHeight,top,bottom))return;
  dpr=Math.min(2,info.pixelRatio||1);canvas.width=Math.round(info.windowWidth*dpr);canvas.height=Math.round(info.windowHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
}
async function load(){
  if(loading)return;loading=true;failed=false;
  try{
    await new Promise<void>((resolve,reject)=>wx.loadSubpackage({name:'paper',success:resolve,fail:reject}));
    const entries=await Promise.all(Object.entries(ASSET_FILES).map(([name,file])=>
      new Promise<readonly [string,HTMLImageElement]>((resolve,reject)=>{const image=wx.createImage();image.onload=()=>resolve([name,image]);image.onerror=reject;image.src='paper/'+file;})));
    await backup?.initialize();
    app=createProduct(ctx,{
      art:Object.fromEntries(entries) as unknown as Art,
      storage:backup?.storage??local,
      ...(video?{rewardedVideo:video}:{}),
      wallTime:()=>Date.now(),sound:sound.play,
      makeSurface(w,h){const image=wx.createCanvas();image.width=w;image.height=h;return {image,ctx:image.getContext('2d')};},
    });resize();
  }catch(error){console.error('猫片加载失败',error);failed=true;}finally{loading=false;}
}
interface Touch { identifier:number; clientX:number; clientY:number }
interface TouchEvent { changedTouches:Touch[] }
wx.onTouchStart((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerDown(t.identifier,t.clientX,t.clientY);});
wx.onTouchMove((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerMove(t.identifier,t.clientX,t.clientY);});
wx.onTouchEnd((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerUp(t.identifier,t.clientX,t.clientY,now());if(failed)void load();});
wx.onTouchCancel((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerCancel(t.identifier);});
wx.onHide(()=>{app?.pause();sound.pause();void backup?.flush();});wx.onShow(()=>{app?.resetClock();resize();});wx.onWindowResize?.(resize);
function frame(){requestAnimationFrame(frame);ctx.setTransform(dpr,0,0,dpr,0,0);if(app)app.draw(now());else{const w=canvas.width/dpr,h=canvas.height/dpr;ctx.fillStyle='#f5f0e4';ctx.fillRect(0,0,w,h);ctx.fillStyle='#28584d';ctx.textAlign='center';ctx.font='18px sans-serif';ctx.fillText(failed?'猫片没有加载好，点一下重试':'正在展开猫片',w/2,h/2);}}
resize();requestAnimationFrame(frame);void load();

