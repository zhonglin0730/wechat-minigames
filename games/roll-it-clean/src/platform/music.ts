import manifest from '../../assets/paper/music.json';
import type {MusicPlayback,MusicTrack} from '../render/types';
export type {MusicPlayback,MusicTrack} from '../render/types';

export const musicFiles:Readonly<Record<MusicTrack,string>>={
 lazy:manifest.lazy.file,
 afternoon:manifest.afternoon.file,
 living:manifest.living.file,
 balcony:manifest.balcony.file,
 tea:manifest.tea.file,
};
export interface MusicOutput {
 play(track:MusicTrack,volume:number):void|Promise<void>;
 pause():void;
 volume(volume:number):void;
}

const roomVolume=.28;
const playAttenuation=10**(-9/20);
const fadeOutMs=1200;
const fadeInMs=400;

export function createMusicPlayback(output:MusicOutput,now:()=>number,retryDelayMs=0):MusicPlayback & {retry():void}{
 let enabled=true,visible=true,unlocked=false,volume=1;
 let retryAt=0;
 let track:MusicTrack='lazy',playing:MusicTrack|undefined,request=0;
 let inPlay=false,duck=false,duckAt=-Infinity,duckFrom=roomVolume,lastGain=roomVolume;

 function gain(){
  const normal=roomVolume*(inPlay?playAttenuation:1);
  const age=now()-duckAt;
  if(age>=fadeOutMs+fadeInMs)return normal;
  const low=roomVolume*.16;
  const mixed=age<fadeOutMs?duckFrom+(low-duckFrom)*age/fadeOutMs:low+(normal-low)*(age-fadeOutMs)/fadeInMs;
  return Math.min(normal,mixed);
 }

 function sync(){
  if(!enabled||!visible||!unlocked){
   if(playing){
    request++;
    playing=undefined;
    output.pause();
   }
   return;
  }
  if(playing===track)return;
  const current=++request;
  playing=track;
  lastGain=gain();
  const failed=()=>{if(current===request){playing=undefined;retryAt=now()+retryDelayMs;}};
  try{void Promise.resolve(output.play(track,lastGain*volume)).catch(failed);}catch{failed();}
 }

 return {
  get enabled(){return enabled;},
  set enabled(value){if(value===enabled)return;enabled=value;sync();},
  get volume(){return volume;},
  set volume(value){if(value===volume)return;volume=value;if(playing)output.volume(lastGain*volume);},
  // 普通连点受重试间隔限制，网络恢复、回前台和重新开音乐可立即重试。
  unlock(){unlocked=true;if(!playing&&now()>=retryAt)sync();},
  retry:sync,
  update(nextTrack,nextInPlay,nextDuck){
   const changed=nextTrack!==track;
   track=nextTrack;
   inPlay=nextInPlay;
   if(nextDuck&&!duck){duckAt=now();duckFrom=lastGain;}
   duck=nextDuck;
   if(changed)sync();
   const nextGain=playing?gain():lastGain;
   if(playing&&nextGain!==lastGain){lastGain=nextGain;output.volume(nextGain*volume);}
  },
  setVisible(value){if(value===visible)return;visible=value;sync();},
 };
}
