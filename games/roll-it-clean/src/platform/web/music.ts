import {createMusicPlayback,musicFiles,type MusicTrack} from '../music';

declare const __PAPER_MUSIC__:Partial<Record<MusicTrack,string>>|undefined;

export function createWebMusic(){
 let audio:HTMLAudioElement|undefined;
 let context:AudioContext|undefined,gain:GainNode|undefined,lastTrack:MusicTrack|undefined;

 function setup(){
  if(audio||typeof Audio==='undefined')return;
  audio=new Audio();
  audio.preload='none';
  audio.loop=true;
  const AudioClass=typeof AudioContext==='undefined'?(globalThis as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext:AudioContext;
  if(!AudioClass)return;
  try{
   context=new AudioClass();
   const level=context.createGain();
   level.connect(context.destination);
   context.createMediaElementSource(audio).connect(level);
   gain=level;
  }catch{
   if(context)void context.close().catch(()=>{});
   context=undefined;
  }
 }

 function volume(value:number){
  if(gain)gain.gain.value=value;
  else if(audio)audio.volume=value;
 }

 return createMusicPlayback({
  play(track,value){
   setup();
   if(!audio)return;
   volume(value);
   if(lastTrack!==track){
    audio.src=(typeof __PAPER_MUSIC__==='undefined'?undefined:__PAPER_MUSIC__[track])??new URL(`assets/paper/${musicFiles[track]}`,location.href).href;
    lastTrack=track;
   }
   if(context?.state!=='running')void context?.resume().catch(()=>{});
   return audio.play();
  },
  pause(){audio?.pause();},
  volume,
  clock:()=>audio,
 },()=>performance.now());
}
