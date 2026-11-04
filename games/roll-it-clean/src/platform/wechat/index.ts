import { loadRecords,saveRecords } from '../records';
import { createRecordStorage } from './records';
import { createGame } from '../../render/game';
import { levels } from '../../core/levels';
import { WechatAudio } from './audio';
import { clayHeader,scoreCards,scene } from '../../render/clay';
import { stageUnit,nextButton } from '../../render/layout';
import { loadWechatArt } from './art';
const art=loadWechatArt();
import type { CanvasContext } from '../../render/types';
// 微信全局只在此平台边界声明；共享层不依赖小程序类型包。
declare const wx: any;
declare function requestAnimationFrame(callback:(time:number)=>void):number;
const canvas=wx.createCanvas(), ctx=canvas.getContext('2d');
let width=360,height=720,top=0,bottom=0,stageY=60,stageHeight=620,picker=false;
const sound=new WechatAudio();
try{sound.enabled=wx.getStorageSync('sound')!=='off';}catch{}
const recordStorage=createRecordStorage('roll-it-clean:records:v1');
const game=createGame(ctx as CanvasContext,{art,records:loadRecords(recordStorage),saveRecords:records=>saveRecords(recordStorage,records),now:()=>Date.now(),sound,update:()=>{picker=false;}});
function resize(){const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
 width=info.windowWidth;height=info.windowHeight;const menu=wx.getMenuButtonBoundingClientRect?.();top=Math.max(info.safeArea?.top??0,menu?menu.bottom+8:0);bottom=Math.max(0,height-(info.safeArea?.bottom??height));
 const dpr=Math.min(info.pixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 stageY=top+100;stageHeight=Math.max(1,height-stageY-bottom-84);game.resize(width-24,stageHeight);
}
function frame(){const now=Date.now();scene(ctx,width,height,art);
 const s=game.state();const targetHeight=Math.max(1,height-stageY-bottom-(s.won?4:84));if(stageHeight!==targetHeight){stageHeight=targetHeight;game.resize(width-24,stageHeight);}ctx.save();ctx.translate(12,top);clayHeader(ctx,width-24,100,s.level,sound.enabled,art);ctx.restore();
 ctx.save();ctx.translate(12,stageY);game.draw(now,picker);ctx.restore();
 const current=game.state();if(!current.won){ctx.save();ctx.translate(12,height-bottom-80);scene(ctx,width-24,80,art,'footer');scoreCards(ctx,art,width-24,2,76,current.score,current.combo,current.total);ctx.restore();}
 requestAnimationFrame(frame);
}
wx.onTouchStart((event:any)=>{const point=event.touches[0];if(!point)return;sound.unlock();const x=point.clientX,y=point.clientY;
 if(y>=top&&y<stageY){if(y<top+60)return;if(x<120)picker=!picker;else if(x>width-100)game.start(game.state().level-1);else{sound.enabled=!sound.enabled;try{wx.setStorageSync('sound',sound.enabled?'on':'off');}catch{}}return;}
 if(!game.state().won&&y>height-bottom-80)return;
 const unit=stageUnit(width-24,stageHeight),localY=(y-stageY-(stageHeight-700*unit)/2)/unit,localX=(x-12-(width-24-360*unit)/2)/unit;
 if(picker){const row=Math.floor((localY-155)/60),column=localX<180?0:1,n=row*2+column;if(row>=0&&row<5&&localY-155-row*60<=44&&localX>=39+column*160&&localX<=161+column*160)game.start(n);return;}
 if(game.state().won){if(localY>=nextButton.y&&localY<=nextButton.y+nextButton.h&&localX>=nextButton.x&&localX<=nextButton.x+nextButton.w)game.start(game.state().level%levels.length);return;}
 if(x>=12&&x<=width-12&&y>=stageY&&y<=stageY+stageHeight){game.input(x-12,y-stageY);}
});
wx.onWindowResize?.(resize);
wx.onShow?.(()=>{resize();});
game.start(0);resize();requestAnimationFrame(frame);
