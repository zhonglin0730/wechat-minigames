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
 clock?():{currentTime?:number;duration?:number}|undefined;
}

const roomVolume=.28;
const playAttenuation=10**(-3/20);
const fadeOutMs=1200;
const fadeInMs=400;
const seamTaperSeconds=.05;

export function createMusicPlayback(output:MusicOutput,now:()=>number):MusicPlayback{
 let enabled=true,visible=true,unlocked=false;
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

 function loopGain(){
  const base=gain(),media=output.clock?.();
  if(!media)return base;
  const {currentTime=NaN,duration=NaN}=media;
  if(!Number.isFinite(currentTime)||!Number.isFinite(duration)||duration<=2*seamTaperSeconds)return base;
  // Taper each side of the decoded MP3 seam without re-encoding or buffering the whole track.
  const edge=Math.max(0,Math.min(1,currentTime/seamTaperSeconds,(duration-currentTime)/seamTaperSeconds));
  return base*edge*edge*(3-2*edge);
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
  const failed=()=>{if(current===request)playing=undefined;};
  try{void Promise.resolve(output.play(track,lastGain)).catch(failed);}catch{failed();}
 }

 return {
  get enabled(){return enabled;},
  set enabled(value){if(value===enabled)return;enabled=value;sync();},
  unlock(){unlocked=true;sync();},
  update(nextTrack,nextInPlay,nextDuck){
   const changed=nextTrack!==track;
   track=nextTrack;
   inPlay=nextInPlay;
   if(nextDuck&&!duck){duckAt=now();duckFrom=lastGain;}
   duck=nextDuck;
   if(changed)sync();
   const nextGain=playing?loopGain():lastGain;
   if(playing&&nextGain!==lastGain){lastGain=nextGain;output.volume(nextGain);}
  },
  setVisible(value){if(value===visible)return;visible=value;sync();},
 };
}
