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
 seek?(seconds:number):void;
}
declare const wx:{createInnerAudioContext?():NativeAudio};

export function createWechatMusic(){
 let audio:NativeAudio|undefined,lastTrack:MusicTrack|undefined,generation=0,volume=0,resumeAt:number|undefined;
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
   // All tracks share a package. Reuse the native player and position on resume.
   if(!lastTrack){
    await readyPaperMusic();
    if(current!==generation)return;
   }
   if(lastTrack!==track){audio.src=`paper-audio/${musicFiles[track]}`;lastTrack=track;}
   else if(resumeAt!==undefined&&(!Number.isFinite(audio.currentTime)||Math.abs(audio.currentTime!-resumeAt)>.12))audio.seek?.(resumeAt);
   resumeAt=undefined;
   audio.volume=volume;
   audio.play();
  },
  pause(){
   generation++;
   const position=audio?.currentTime;
   if(lastTrack&&position!==undefined&&Number.isFinite(position)&&position>0)resumeAt=position;
   audio?.pause();
  },
  volume(value){volume=value;if(audio)audio.volume=value;},
  clock:()=>audio,
 },()=>Date.now());
}
