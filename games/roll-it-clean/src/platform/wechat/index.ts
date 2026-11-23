import { localServerDay,createLocalServerAccept } from '../day';
import { loadProgress,saveProgress } from '../progress';
import { createRecordStorage } from './records';
import { createExperience } from '../../render/experience';
import {trayMainLevels as levels,TRAY_MAIN_SAVE_SUFFIX} from '../../content/tray-main';
import { WechatAudio } from './audio';
import {createWechatMusic} from './music';
import { loadWechatArt } from './art';
import shareCard from '../../../assets/wechat/share.json';
import type { CanvasContext } from '../../render/types';
declare const wx:any;
declare const __WECHAT_WINDMILL_TRIAL__:boolean;
declare function requestAnimationFrame(callback:(time:number)=>void):number;
if (wx.onShareAppMessage) {
 wx.onShareAppMessage(() => shareCard);
 wx.showShareMenu?.({menus:['shareAppMessage']});
}
const canvas=wx.createCanvas(),ctx=canvas.getContext('2d');
const windmillTrial=typeof __WECHAT_WINDMILL_TRIAL__!=='undefined'&&__WECHAT_WINDMILL_TRIAL__?'craft':undefined;
const storage=createRecordStorage('roll-it-clean:save:v3'+TRAY_MAIN_SAVE_SUFFIX+(windmillTrial?':wechat-windmill-v1':''));
let online=false;const serverDay=()=>localServerDay(Date.now()),music=createWechatMusic();
const app=createExperience(ctx as CanvasContext,{art:loadWechatArt(),progress:loadProgress(storage,{read:()=>undefined,write(){}},()=>wx.getStorageSync('sound'),levels.length),save:p=>saveProgress(storage,p),now:()=>Date.now(),serverDay,serverAccept:createLocalServerAccept(serverDay,()=>online),random:()=>Math.random(),sound:new WechatAudio(),music,windmillTrial,createSurface(w,h){const image=wx.createCanvas();image.width=Math.ceil(w);image.height=Math.ceil(h);return {image,ctx:image.getContext('2d')};}},levels);
wx.getNetworkType?.({success:(info:{networkType:string})=>{online=info.networkType!=='none';if(online)app.syncDaily();}});
wx.onNetworkStatusChange?.((info:{isConnected:boolean})=>{online=info.isConnected;if(online)app.syncDaily();});
let currentDpr=1;
function resize(){const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
 const width=info.windowWidth,height=info.windowHeight,menu=wx.getMenuButtonBoundingClientRect?.();
 const top=Math.max(info.safeArea?.top??8,menu?menu.bottom+8:8),bottom=Math.max(8,height-(info.safeArea?.bottom??height));
 if(!app.resize(width,height,top,bottom))return;
 currentDpr=Math.min(info.pixelRatio||1,2);canvas.width=Math.round(width*currentDpr);canvas.height=Math.round(height*currentDpr);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);
}
interface Touch {identifier:number;clientX:number;clientY:number;}
interface TouchEvent {changedTouches:Touch[];}
wx.onTouchStart((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerDown(p.identifier,p.clientX,p.clientY);});
wx.onTouchMove((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerMove(p.identifier,p.clientX,p.clientY);});
wx.onTouchEnd((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerUp(p.identifier,p.clientX,p.clientY);if(event.changedTouches.length)music.unlock();});
wx.onTouchCancel((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerCancel(p.identifier);});
wx.onWindowResize?.(resize);wx.onShow?.(()=>{music.setVisible(true);resize();});wx.onHide?.(()=>{music.setVisible(false);app.pause();});
function frame(){requestAnimationFrame(frame);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);app.draw(Date.now());}
resize();requestAnimationFrame(frame);
