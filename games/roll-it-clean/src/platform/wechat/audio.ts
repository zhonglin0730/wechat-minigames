import type { GameAudio } from '../../render/types';
declare const wx:any;
/** 微信 WebAudio 支持最小缓冲节点时合成；不可用时静音，不下载音频。 */
export class WechatAudio implements GameAudio {
 enabled=true; private context:any;
 unlock(){
  if(!this.enabled||!wx.createWebAudioContext)return;
  try{
   const context=this.context??wx.createWebAudioContext();
   if(!context.createBuffer||!context.createBufferSource||!context.createGain){context.close?.();return;}
   this.context=context;const resumed=context.resume?.();resumed?.catch(()=>{this.context=undefined;});
  }catch{this.context=undefined;}
 }
 play(kind:Parameters<GameAudio['play']>[0],combo=1){
  const c=this.context;if(!this.enabled||!c)return;
  // 缓冲区合成低音量正弦提示，不依赖微信可能未提供的 OscillatorNode。
  const duration=kind==='roll'?.26:kind==='chain'?.24:kind==='milestone'?.18:kind==='landing'?.075:kind==='tie'?.21:.16;
  const buffer=c.createBuffer(1,Math.floor(c.sampleRate*duration),c.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++){
   const time=i/c.sampleRate,envelope=Math.pow(1-i/data.length,1.6);
   const pitch=1+Math.min(Math.max(combo-1,0),9)*.025;
   const hz=kind==='chain'?(time<.075?660:880):kind==='milestone'?(time<.09?880:1175):kind==='landing'?205:kind==='tie'?(time<.055?390:520):160;
   data[i]=(kind==='roll'?((Math.random()*2-1)*.18+Math.sin(2*Math.PI*380*pitch*time)*.04):Math.sin(2*Math.PI*hz*time)*.035)*envelope;
  }
  const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;gain.gain.value=1;
  if(kind==='roll'&&c.createBiquadFilter){const filter=c.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(2400*(1+Math.min(Math.max(combo-1,0),9)*.025),c.currentTime);filter.frequency.exponentialRampToValueAtTime(700,c.currentTime+.25);source.connect(filter);filter.connect(gain);}
  else source.connect(gain);
  gain.connect(c.destination);source.start();
 }
}
