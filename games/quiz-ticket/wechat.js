'use strict';
const {mount}=require('./runtime');
const {patchCanvas2DCompat,readWechatViewport,installWxBootErrorGuard}=require('./wechat-compat');
const bootGuard=installWxBootErrorGuard(wx,'开卷上场启动诊断');
const canvas=wx.createCanvas(), key='quiz-ticket-v1';
patchCanvas2DCompat(canvas.getContext('2d'));
const sounds={};
const app=mount({canvas,
  image:()=>wx.createImage(),
  load(){const s=wx.getStorageSync(key);return s && s.version===1?s:null;},
  save(s){try{wx.setStorageSync(key,s);}catch{wx.showToast({title:'进度保存失败',icon:'none'});}},
  size(){const vp=readWechatViewport(wx,{minTop:0,minBottom:0,capsuleGap:8});
    return {width:vp.width,height:vp.height,ratio:vp.dpr,top:vp.top,bottom:vp.bottom};},
  frame:fn=>requestAnimationFrame(fn),changed(){bootGuard.markBootOk();},
  cue(kind){if(!wx.createInnerAudioContext)return;
    if(!sounds[kind]){sounds[kind]=wx.createInnerAudioContext();sounds[kind].src=kind+'.wav';}
    sounds[kind].stop();sounds[kind].play();}});
wx.onTouchEnd(e=>{const p=e.changedTouches[0];if(p)app.tap(p.clientX,p.clientY);});
wx.onTouchStart?.(e=>{const p=e.touches[0];if(p)app.press(p.clientX,p.clientY);});
wx.onTouchCancel?.(app.cancel);
wx.onHide?.(app.hide);wx.onShow(app.show);wx.onWindowResize?.(app.paint);app.paint();
