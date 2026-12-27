import {MUSIC_FILES} from './assets.ts';

interface Player {
  src:string; volume:number; loop:boolean;
  play():Promise<void>|void;
  pause():void;
}

// A single lazy stream. Loading or autoplay failure must never suspend the game.
export function createMusic(make:()=>Player,root:string,laterRoot=root){
  let player:Player|undefined,track=-1,playing=false,hidden=false,unlocked=false;
  function stop(){
    if(!playing)return;
    playing=false;
    try{player?.pause();}catch{player=undefined;}
  }
  function start(){
    if(hidden||!unlocked||track<0||playing)return;
    try{
      player??=make();
      player.loop=true;player.volume=.16;
      const src=(track>0?laterRoot:root)+MUSIC_FILES[track];
      if(!player.src?.endsWith(src))player.src=src;
      playing=true;
      const id=track;
      player.play()?.catch(()=>{if(track===id)playing=false;});
    }catch{playing=false;player=undefined;}
  }
  return {
    select(id:number){if(track===id)return;stop();track=id;start();},
    touch(){unlocked=true;start();},
    background(value:boolean){hidden=value;if(hidden)stop();else start();}
  };
}
