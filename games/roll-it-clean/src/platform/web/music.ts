import {createMusicPlayback,musicFiles,type MusicTrack} from '../music';

declare const __PAPER_MUSIC__:Partial<Record<MusicTrack,string>>|undefined;

function sourceUrl(track:MusicTrack){
 return (typeof __PAPER_MUSIC__==='undefined'?undefined:__PAPER_MUSIC__[track])??
  new URL(`assets/paper/${musicFiles[track]}`,location.href).href;
}

export function createWebMusic(){
 let context:AudioContext|undefined,gain:GainNode|undefined;
 let media:HTMLAudioElement|undefined,mediaTrack:MusicTrack|undefined;
 let track:MusicTrack|undefined,buffer:Promise<AudioBuffer>|undefined,loading:AbortController|undefined;
 let source:AudioBufferSourceNode|undefined,startedAt=0,offset=0,request=0,level=0;

 function setup(){
  const AudioClass=typeof AudioContext==='undefined'?(globalThis as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext:AudioContext;
  if(context||!AudioClass)return;
  try{
   // At this sample rate the longest decoded stereo loop occupies about 10 MiB.
   try{context=new AudioClass({sampleRate:32000});}catch{context=new AudioClass();}
   gain=context.createGain();
   gain.connect(context.destination);
  }catch{
   void context?.close().catch(()=>{});
   context=undefined;
  }
 }

 function volume(value:number){
  level=value;
  if(gain)gain.gain.value=value;
  if(media)media.volume=value;
 }

 function pauseSource(){
  if(!source||!context)return;
  offset=(offset+context.currentTime-startedAt)%source.buffer!.duration;
  source.stop();
  source.disconnect();
  source=undefined;
 }

 function playMedia(next:MusicTrack){
  if(typeof Audio==='undefined')return;
  if(!media){
   media=new Audio();
   media.preload='none';
   media.loop=true;
  }
  media.volume=level;
  if(mediaTrack!==next){
   media.src=sourceUrl(next);
   mediaTrack=next;
  }
  return media.play();
 }

 return createMusicPlayback({
  async play(next,value){
   setup();
   volume(value);
   const current=++request;
   if(track!==next){
    pauseSource();
    media?.pause();
    mediaTrack=undefined;
    loading?.abort();
    buffer=undefined;
    track=next;
    offset=0;
   }
   const audioContext=context,output=gain;
   if(mediaTrack===next||!audioContext||!output)return playMedia(next);
   try{
    const resumed=audioContext.state==='running'?Promise.resolve():audioContext.resume();
    if(!buffer){
     loading=new AbortController();
     buffer=fetch(sourceUrl(next),{signal:loading.signal}).then(response=>{
      if(!response.ok)throw Error('纸艺背景音乐加载失败');
      return response.arrayBuffer();
     }).then(bytes=>audioContext.decodeAudioData(bytes));
    }
    const [decoded]=await Promise.all([buffer,resumed]);
    if(current!==request)return;
    media?.pause();
    source=audioContext.createBufferSource();
    source.buffer=decoded;
    source.loop=true;
    source.connect(output);
    startedAt=audioContext.currentTime;
    source.start(startedAt,offset);
   }catch{
    if(current!==request)return;
    return playMedia(next);
   }
  },
  pause(){
   request++;
   pauseSource();
   media?.pause();
  },
  volume,
 },()=>performance.now());
}
