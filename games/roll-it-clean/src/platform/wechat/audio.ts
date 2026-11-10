import { PaperAudioPlayer } from '../paper-audio';

declare const wx: {createWebAudioContext?(): AudioContext};

export class WechatAudio extends PaperAudioPlayer {
 constructor() {
  super(() => wx.createWebAudioContext?.());
 }
}
