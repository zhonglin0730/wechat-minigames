import { createGame } from '../../render/game';
import { levels } from '../../core/levels';
import { copy } from '../../copy';
import { WechatAudio } from './audio';
import type { CanvasContext } from '../../render/types';
// 微信全局只在此平台边界声明；共享层不依赖小程序类型包。
declare const wx: any;
declare function requestAnimationFrame(callback:(time:number)=>void):number;
const canvas=wx.createCanvas(), ctx=canvas.getContext('2d');
let width=360,height=720,top=0,bottom=0,stageY=60,stageHeight=620,picker=false;
const sound=new WechatAudio();
try{sound.enabled=wx.getStorageSync('sound')!=='off';}catch{}
const game=createGame(ctx as CanvasContext,{now:()=>Date.now(),sound,update:()=>{picker=false;}});
function resize(){const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
 width=info.windowWidth;height=info.windowHeight;top=info.safeArea?.top??0;bottom=Math.max(0,height-(info.safeArea?.bottom??height));
 const dpr=Math.min(info.pixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 stageY=top+56;stageHeight=Math.max(1,height-stageY-bottom-52);game.resize(width-36,stageHeight);
}
function text(label:string,x:number,y:number,size=14){ctx.fillStyle='#514a3d';ctx.font=`${size}px sans-serif`;ctx.textAlign='center';ctx.fillText(label,x,y);}
function frame(){const now=Date.now();ctx.fillStyle='#eee7d8';ctx.fillRect(0,0,width,height);
 const s=game.state();text(copy.level(s.level),65,top+35,17);text(copy.restart,width-48,top+35);
 ctx.save();ctx.translate(18,stageY);game.draw(now);ctx.restore();
 // draw() 可能当帧进入胜利，以下使用最新状态。
 const current=game.state();text(copy.progress(current.removed.length,current.ribbons.length),58,height-bottom-22,12);text(sound.enabled?copy.soundOn:copy.soundOff,width-48,height-bottom-22,12);
 if(current.won){ctx.fillStyle='#e1cfaecc';ctx.fillRect(18,stageY,width-36,stageHeight);text(current.level===10?copy.allClear:copy.clear,width/2,stageY+stageHeight/2-25,30);text(current.level===10?copy.replay:copy.next,width/2,stageY+stageHeight/2+35,18);}
 if(picker){ctx.fillStyle='#eee7d8f5';ctx.fillRect(18,stageY,width-36,stageHeight);for(let i=0;i<levels.length;i++)text(copy.level(i+1),width*(i%2===0?.28:.72),stageY+stageHeight/2-132+Math.floor(i/2)*60,17);}
 requestAnimationFrame(frame);
}
wx.onTouchStart((event:any)=>{const point=event.touches[0];if(!point)return;sound.unlock();const x=point.clientX,y=point.clientY;
 if(y>=top&&y<stageY){if(x<width/2)picker=!picker;else game.start(game.state().level-1);return;}
 if(y>height-bottom-48){if(x>width/2){sound.enabled=!sound.enabled;try{wx.setStorageSync('sound',sound.enabled?'on':'off');}catch{}}return;}
 if(picker){const row=Math.round((y-stageY-stageHeight/2+132)/60),column=x<width/2?0:1,n=row*2+column;if(row>=0&&row<5&&n<levels.length&&Math.abs(y-(stageY+stageHeight/2-132+row*60))<=24)game.start(n);return;}
 if(game.state().won){if(Math.abs(y-(stageY+stageHeight/2+35))<=30)game.start(game.state().level%levels.length);return;}
 if(x>=18&&x<=width-18&&y>=stageY&&y<=stageY+stageHeight)game.input(x-18,y-stageY);
});
// 在抬手时结束本次触摸；不重复触发移除，按下即反馈。
wx.onTouchEnd(()=>{});
wx.onWindowResize?.(resize);
wx.onShow?.(()=>{resize();});
game.start(0);resize();requestAnimationFrame(frame);
