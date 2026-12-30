import { installWxBootErrorGuard, normalizeWxPerfNow, patchCanvas2DCompat, readWechatViewport } from '../../../../shared/wechat-compat.ts';
import {paintBoot} from '../render/boot.ts';
import {createMusic} from './music.ts';
import type {createProduct} from '../render/product.ts';
import type {StoragePort} from './store.ts';
import {createRetention,RETENTION_KEY} from './retention.ts';
import type {Paper} from './paper.ts';
declare const GameGlobal:{linkCatsDash?:Paper};
declare function require(path:string):unknown;
import { createWechatSound } from './wechat-audio.ts';
import { createWechatVideo } from './wechat-ads.ts';
import type { Remote } from './wechat-cloud.ts';
import { wechatImages } from './assets.ts';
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
  const track=createRetention({
    read:()=>wx.getStorageSync(RETENTION_KEY)||null,
    write:raw=>wx.setStorageSync(RETENTION_KEY,raw),
  },()=>!!local.read());
  return {backup,video,local,track};
}
let ports:ReturnType<typeof services>|undefined;
const bootGuard=installWxBootErrorGuard(wx,'连个喵喵启动诊断');
const canvas=wx.createCanvas(),ctx=patchCanvas2DCompat(canvas.getContext('2d'));
let app:ReturnType<typeof createProduct>|undefined,dpr=1,failure='',loading=false;
let dirty=true,percent=0;
const now=()=>normalizeWxPerfNow(wx);
function resize(){
  const vp=readWechatViewport(wx,{minTop:12,minBottom:8,capsuleGap:8});
  if(!vp.valid)return;
  if(app&&!app.resize(vp.width,vp.height,vp.top,vp.bottom))return;
  dirty=true;dpr=vp.dpr;canvas.width=Math.round(vp.width*dpr);canvas.height=Math.round(vp.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
}
let bootArt:Partial<Art>={},restore:Promise<void>|undefined;
function decodeImage(path:string,src=path):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const img=wx.createImage();
    const timer=setTimeout(()=>finish('超时'),6000);
    function finish(reason?:string){
      clearTimeout(timer);
      img.onload=img.onerror=null;
      if(reason)reject(Error(path+' '+reason));
      else resolve(img);
    }
    img.onload=()=>finish(img.width>0&&img.height>0?undefined:'尺寸为零');
    img.onerror=()=>finish('解码失败');
    try{img.src=src;}catch{finish('无法设置图片地址');}
  });
}
async function picture(key:keyof Art){
  const path=wechatImages[key];
  try{return await decodeImage(path);}
  catch(error){
    // 调试器与手机对分包内图片地址的解析可能不同。仅在路径加载失败时读取同一份包内数据。
    const fs=wx.getFileSystemManager?.();
    if(!fs?.readFile)throw error;
    const data=await new Promise<string>((resolve,reject)=>{
      const timer=setTimeout(()=>reject(error),4000);
      fs.readFile({filePath:path,encoding:'base64',
        success:(r:{data:string})=>{clearTimeout(timer);resolve(r.data);},
        fail:()=>{clearTimeout(timer);reject(error);}});
    });
    return decodeImage(path,'data:image/'+(path.endsWith('.png')?'png':'jpeg')+';base64,'+data);
  }
}
function loadPackage(name:'paper'|'rooms'){
  return new Promise<void>((resolve,reject)=>{
    let pending=true;
    const finish=()=>{pending=false;clearTimeout(timer);};
    const timer=setTimeout(()=>{finish();reject(Error(name+' 分包加载超时'));},20000);
    const task=wx.loadSubpackage({name,success:()=>{finish();resolve();},fail:(error:unknown)=>{finish();reject(error);}});
    if(name==='paper')task?.onProgressUpdate?.(({progress}:{progress:number})=>{
      if(!pending||!Number.isFinite(progress))return;
      percent=Math.max(0,Math.min(100,progress));dirty=true;
    });
  });
}
function loadScenery(art:Art){
  const missing=new Set<keyof Art>();
  const cover: (keyof Art)[]=['courtyard','courtyardOrange','courtyardCats','courtyardWordmark','homeInk'];
  const rest=(Object.keys(wechatImages) as (keyof Art)[]).filter(k=>!art[k]&&!cover.includes(k));
  const later=(key:keyof Art)=>wechatImages[key].startsWith('rooms/');
  let roomsReady=false;
  async function batch(keys:(keyof Art)[]){
    if(!keys.length)return;
    if(later(keys[0])&&!roomsReady){
      try{await loadPackage('rooms');roomsReady=true;}
      catch(e){for(const key of keys)missing.add(key);console.warn('猫屋分包未就绪',e);return;}
    }
    async function worker(){
      for(let key=keys.shift();key;key=keys.shift()){
        try{art[key]=await picture(key);}
        catch(e){console.warn('场景图片加载失败',key,e);missing.add(key);}
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  function retry(){
    const keys=Array.from(missing);missing.clear();
    void batch(keys.filter(k=>!later(k)));void batch(keys.filter(later));
  }
  // 正常启动先绘制完整封面；慢设备不等待非必要图片，完成后自动重绘。
  const first=batch(cover);
  void first.then(()=>Promise.all([batch(rest.filter(k=>!later(k))),batch(rest.filter(later))])).then(retry);
  return {first,missing,retry};
}
let scenery:ReturnType<typeof loadScenery>|undefined;
async function paperEntry(){
  if(!GameGlobal.linkCatsDash){
    // 部分调试环境在分包成功回调之后才执行入口，先让出一轮事件循环。
    await new Promise<void>(resolve=>setTimeout(resolve,0));
    if(!GameGlobal.linkCatsDash&&typeof require==='function')require('./paper/game.js');
  }
  const entry=GameGlobal.linkCatsDash;
  if(!entry?.createProduct)throw Error('paper/game.js 未注册 linkCatsDash');
  return entry;
}
async function load(){
  if(loading||app)return;loading=true;failure='';percent=0;dirty=true;
  let stage='游戏分包下载失败';
  try{
    await loadPackage('paper');
    stage='游戏分包启动失败';
    const paper=await paperEntry();
    stage='进度服务启动失败';
    const {local,backup,video,track}=ports??=services(paper);
    restore??=backup?.initialize(firstRead);
    const art:Partial<Art>={};bootArt=art;
    stage='棋盘图集加载失败';
    const [heads,materials]=await Promise.all([picture('heads'),picture('materials')]);
    const ready=Object.assign(art,{heads,materials});
    dirty=true;
    scenery=loadScenery(ready);
    await new Promise<void>(resolve=>{
      const timer=setTimeout(resolve,1200);
      scenery!.first.then(()=>{clearTimeout(timer);resolve();});
    });
    stage='进度读取失败';
    await restore;
    stage='游戏初始化失败';
    app=paper.createProduct(ctx,{
      art:ready,scenery,
      storage:backup?.storage??local,track,
      ...(video?{rewardedVideo:video}:{}),
      wallTime:()=>Date.now(),sound:sound.play,music:wx.createInnerAudioContext?selectMusic:undefined,
      haptic:()=>{wx.vibrateShort?.({type:'light'})},
      photo:wx.shareAppMessage&&canvas.toTempFilePathSync?{label:'分享照片',send(image:any,title:string){
        const imageUrl=image.toTempFilePathSync({fileType:'jpg',quality:.94});
        if(!imageUrl)throw Error('纪念照生成失败');
        wx.shareAppMessage({title,imageUrl});
      }}:undefined,
      makeSurface(w,h){const image=wx.createCanvas();image.width=w;image.height=h;return {image,ctx:patchCanvas2DCompat(image.getContext('2d'))};},
    });resize();track('open');
  }catch(error){console.error('猫片加载失败',stage,error);app=undefined;failure=stage;dirty=true;}finally{loading=false;}
}
interface Touch { identifier:number; clientX:number; clientY:number }
interface TouchEvent { changedTouches:Touch[] }
wx.onTouchStart((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerDown(t.identifier,t.clientX,t.clientY);});
wx.onTouchMove((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerMove(t.identifier,t.clientX,t.clientY);});
wx.onTouchEnd((e:TouchEvent)=>{music.touch();for(const t of e.changedTouches)app?.pointerUp(t.identifier,t.clientX,t.clientY,now());if(failure)void load();});
wx.onTouchCancel((e:TouchEvent)=>{for(const t of e.changedTouches)app?.pointerCancel(t.identifier);});
wx.onHide(()=>{music.background(true);app?.pause();sound.pause();void ports?.backup?.flush();});
wx.onShow(()=>{if(app)ports?.track('open');music.background(false);app?.resetClock();resize();scenery?.retry();});
wx.onWindowResize?.(resize);
function frame(){
  requestAnimationFrame(frame);
  if(!app&&!dirty)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(app){app.draw(now());bootGuard.markBootOk();return;}
  paintBoot(ctx,canvas.width/dpr,canvas.height/dpr,bootArt,failure,percent);
  dirty=false;
}
resize();requestAnimationFrame(frame);void load();

