import {createMusicPlayback,musicFiles,type MusicTrack} from '../music';
import {readyPaperMusic} from './art';

interface NativeAudio {
 src:string;
 loop:boolean;
 autoplay:boolean;
 volume:number;
 currentTime?:number;
 duration?:number;
 play():void;
 pause():void;
}
declare const wx:{createInnerAudioContext?():NativeAudio};

export function createWechatMusic(){
 let audio:NativeAudio|undefined,lastTrack:MusicTrack|undefined,generation=0,volume=0;
 return createMusicPlayback({
  async play(track,value){
   if(!wx.createInnerAudioContext)return;
   if(!audio){
    audio=wx.createInnerAudioContext();
    audio.autoplay=false;
    audio.loop=true;
   }
   volume=value;
   const current=++generation;
   await readyPaperMusic();
   if(current!==generation)return;
   if(lastTrack!==track){audio.src=`paper-more/${musicFiles[track]}`;lastTrack=track;}
   audio.volume=volume;
   audio.play();
  },
  pause(){generation++;audio?.pause();},
  volume(value){volume=value;if(audio)audio.volume=value;},
  clock:()=>audio,
 },()=>Date.now());
}
