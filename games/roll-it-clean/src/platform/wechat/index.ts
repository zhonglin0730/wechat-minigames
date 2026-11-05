import { localServerDay,createLocalServerAccept } from '../day';
import { loadProgress,saveProgress } from '../progress';
import { createRecordStorage } from './records';
import { createProduct } from '../../render/product';
import { levels } from '../../core/levels';
import { WechatAudio } from './audio';
import { loadWechatArt } from './art';
import type { CanvasContext } from '../../render/types';
declare const wx:any;
declare function requestAnimationFrame(callback:(time:number)=>void):number;
const canvas=wx.createCanvas(),ctx=canvas.getContext('2d');
const storage=createRecordStorage('roll-it-clean:save:v3'),legacy=createRecordStorage('roll-it-clean:records:v1');
let online=false;const serverDay=()=>localServerDay(Date.now());
const app=createProduct(ctx as CanvasContext,{art:loadWechatArt(),progress:loadProgress(storage,legacy,()=>wx.getStorageSync('sound'),levels.length,createRecordStorage('roll-it-clean:save:v2')),save:p=>saveProgress(storage,p),now:()=>Date.now(),serverDay,serverAccept:createLocalServerAccept(serverDay,()=>online),random:()=>Math.random(),sound:new WechatAudio()});
wx.getNetworkType?.({success:(info:{networkType:string})=>{online=info.networkType!=='none';if(online)app.syncDaily();}});
wx.onNetworkStatusChange?.((info:{isConnected:boolean})=>{online=info.isConnected;if(online)app.syncDaily();});
function resize(){const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
 const width=info.windowWidth,height=info.windowHeight,menu=wx.getMenuButtonBoundingClientRect?.();
 const top=Math.max(info.safeArea?.top??8,menu?menu.bottom+8:8),bottom=Math.max(8,height-(info.safeArea?.bottom??height));
 const dpr=Math.min(info.pixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);app.resize(width,height,top,bottom);
}
interface Touch {identifier:number;clientX:number;clientY:number;}
interface TouchEvent {changedTouches:Touch[];}
wx.onTouchStart((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerDown(p.identifier,p.clientX,p.clientY);});
wx.onTouchMove((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerMove(p.identifier,p.clientX,p.clientY);});
wx.onTouchEnd((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerUp(p.identifier,p.clientX,p.clientY);});
wx.onTouchCancel((event:TouchEvent)=>{for(const p of event.changedTouches)app.pointerCancel(p.identifier);});
wx.onWindowResize?.(resize);wx.onShow?.(resize);wx.onHide?.(()=>app.pause());
function frame(){app.draw(Date.now());requestAnimationFrame(frame);}
resize();requestAnimationFrame(frame);
