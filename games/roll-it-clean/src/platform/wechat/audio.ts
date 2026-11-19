import { PaperAudioPlayer } from '../paper-audio';

type ShortVibration = 'light'|'medium';
declare const wx: {
 createWebAudioContext?(): AudioContext;
 vibrateShort?(options: {type:ShortVibration;fail():void}):void;
};

export class WechatAudio extends PaperAudioPlayer {
 private lastVibration = -Infinity;
 private lastBlockedVibration = -Infinity;

 constructor() {
  super(() => wx.createWebAudioContext?.());
 }

 override play(kind:Parameters<PaperAudioPlayer['play']>[0],combo=1) {
  super.play(kind,combo);
  if(!this.enabled||!wx.vibrateShort||kind!=='landing'&&kind!=='tie'&&kind!=='blocked')return;
  const now=Date.now();
  if(now-this.lastVibration<80||kind==='blocked'&&now-this.lastBlockedVibration<240)return;
  this.lastVibration=now;
  if(kind==='blocked')this.lastBlockedVibration=now;
  try{wx.vibrateShort({type:kind==='tie'?'medium':'light',fail(){}});}catch{/* Simulator or vibration unavailable. */}
 }
}
