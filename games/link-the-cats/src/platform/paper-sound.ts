import {comboTier,revealTier} from '../core/tempo.ts';
// A short dry paper snap under a pitched note. Cache by note, never by the length of a streak.
const notes=[523.25,587.33,659.25,783.99,880,1046.5];
const samples=new WeakMap<AudioContext,Map<string,AudioBuffer>>();
// Render short, non-looping effects once per audio context. The star impacts
// are triggered by the result screen, so leaving it also stops future cues.
function paperEffect(ctx:AudioContext,key:string){
  const rate=22050;
  const life=key==='star'?.21:key==='encore'?.39:key==='finisher'?.35:key==='fan'?.15:.24;
  const buffer=ctx.createBuffer(1,Math.ceil(life*rate),rate),data=buffer.getChannelData(0);
  let seed=52,last=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/life;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/4294967296-.5,grain=noise-last;
    last=noise;
    const ring=(hz:number)=>Math.sin(2*Math.PI*hz*t);
    const thump=Math.sin(2*Math.PI*(192*t-294*t*t))*Math.exp(-26*t);
    let value:number;
    if(key==='star'){
      value=(.074*ring(1160)+.024*ring(2375)+.014*ring(3430))*Math.exp(-18*t);
    }else if(key==='fan'){
      const flutter=Math.sin(26*Math.PI*t)**4;
      value=(.11*grain+.035*ring(630+1400*t))*flutter*Math.sin(Math.PI*u);
    }else if(key==='finisher'||key==='encore'){
      const sweep=Math.sin(Math.PI*u)**2;
      const contact=Math.max(0,t-.105);
      value=.19*thump+.07*grain*sweep+.071*Math.sin(2*Math.PI*(910*t-1080*t*t))*sweep+
        .13*Math.sin(2*Math.PI*147*contact)*Math.exp(-25*contact);
      if(key==='encore'&&t>.18){
        const strike=t-.18;
        value+=(.145*Math.sin(2*Math.PI*184*strike)+.052*grain)*Math.exp(-26*strike);
      }
    }else if(key==='win'){
      value=.14*thump+(.11*grain+.06*ring(565))*Math.exp(-54*t)+.053*ring(820)*Math.exp(-17*t);
    }else{
      value=.11*thump+(.083*grain+.072*ring(660))*Math.exp(-50*t)+.044*ring(1640)*Math.exp(-19*t);
    }
    data[i]=value*Math.min(1,t*700,(1-u)*12);
  }
  return buffer;
}
export function dashSound(ctx:AudioContext,name:string,variant:number){
  const effect=name==='finisher'||name==='star'||name==='seal'||name==='win'&&variant===0;
  if(name==='snap'&&variant>=30&&variant%10===0)name='chirp';
  if(!effect&&name!=='unfold'&&name!=='rush'&&name!=='scratch'&&name!=='beat'&&name!=='chirp'&&name!=='relay')return false;
  const bank=samples.get(ctx)??new Map<string,AudioBuffer>();
  samples.set(ctx,bank);
  const key=name==='finisher'&&variant===3?'encore':name;
  let sample=bank.get(key);
  if(!sample&&(effect||name==='unfold')){
    sample=paperEffect(ctx,name==='unfold'?'fan':key);
    bank.set(key,sample);
  }
  if(!sample){
    const rate=22050,duration=name==='rush'?.39:name==='chirp'?.32:name==='scratch'?.115:.12;
    sample=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
    const data=sample.getChannelData(0);
    let phase=0,last=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate,u=t/duration;
      if(name==='relay'){
        // The raised corner clicks shut twice, after the main impact.
        const v=t<.068?t-.02:t-.068;
        if(v>0){
          const a=2*Math.PI*(t<.068?730:1060)*v;
          data[i]=.092*Math.min(1,v*900)*Math.exp(-116*v)*(Math.sin(a)+.48*Math.sin(a*2.83));
        }
        continue;
      }
      const freq=name==='chirp'?500+410*Math.sin(Math.PI*u**.6)-95*u:name==='rush'?435+360*Math.sin(Math.PI*Math.pow(u,.63)):name==='beat'?97+135*Math.exp(-45*t):980-820*u;
      phase+=2*Math.PI*freq/rate;
      const noise=Math.random()-.5;
      data[i]=name==='chirp'?.06*Math.sin(Math.PI*u)*(Math.sin(phase)+.6*Math.sin(phase*2)+.25*Math.sin(phase*4)):
        name==='rush'?.105*Math.sin(Math.PI*u)*(Math.sin(phase)+.48*Math.sin(2*phase)+.29*Math.sin(3*phase)):
        Math.min(1,t*600)*Math.exp(-6*u)*(name==='beat'?.085*Math.sin(phase):.27*(noise-last)+.16*Math.sin(phase));
      last=noise;
    }
    bank.set(name,sample);
  }
  const voice=ctx.createBufferSource();
  voice.buffer=sample;
  voice.playbackRate.value=name==='star'?1+.16*variant:name==='finisher'?(variant===3?1.09:variant===2?.9:1.34):
    name==='unfold'?1.24-.12*revealTier(variant):name==='relay'?.86+.14*Math.min(3,variant):
    name==='beat'&&variant?1.7:name==='scratch'?[1,1.24,1.48,1.85,.68,.84,1.35,.94,.78,.59,1.62,2.12,1.8,.65,1.22,1.83][variant-1]??1:1;
  voice.connect(ctx.destination);voice.onended=()=>voice.disconnect();voice.start(ctx.currentTime);
  return name!=='rush'&&name!=='chirp'&&name!=='unfold';
}

export function rushNotes(name:string,combo:number){
  if(name==='rush')return [523,659,784,1047,1319];
  if(name==='assist')return [392,784,1175];
  if(name==='unfold')return [659,784,988,1175,1568].slice(0,combo===1?3:2+revealTier(combo));
  if(name==='win')return [523,659,784,1047,1319,1568,1047];
  if(name==='snap'){
    const tier=comboTier(combo);
    const f=[392,440,523,587,659,784,880,988,1047,1175][(combo-1)%10];
    if(!tier)return [f];
    if(tier===1)return [f,f*.5];
    const root=[523,587,659,784,880][combo%5];
    if(tier===2)return [root,root*1.5];
    if(tier===3)return [root*.75,root,root*1.5];
    return [root,root*1.25,root*1.5,root*2];
  }
}

export function playRush(ctx:AudioContext,buffer:AudioBuffer,notes:number[]){
  notes.forEach((f,i)=>{
    const voice=ctx.createBufferSource();
    voice.buffer=buffer;voice.playbackRate.value=f/392;
    voice.connect(ctx.destination);voice.onended=()=>voice.disconnect();
    voice.start(ctx.currentTime+i*(notes.length===2?.012:.047));
  });
}
export function matchPitch(combo:number){
  return notes[combo<=6?Math.max(0,combo-1):3+(combo-7)%3];
}

export function paperNote(context:AudioContext,frequency:number,impact=false){
  const rate=22050;
  const buffer=context.createBuffer(1,Math.ceil(.17*rate),rate);
  const data=buffer.getChannelData(0);
  let seed=817,previous=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate,a=2*Math.PI*frequency*t;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=seed/4294967296-.5;
    const snap=(grain-previous)*Math.exp(-135*t)+.35*grain*Math.exp(-185*Math.abs(t-.023));
    const ring=(Math.sin(a)+.16*Math.sin(2*a))*Math.exp(-34*t);
    data[i]=Math.min(1,t/.002)*(impact?.095*snap+.089*ring+.09*Math.sin(2*Math.PI*(160*t-350*t*t))*Math.exp(-47*t):.054*snap+.046*ring);
    previous=grain;
  }
  return buffer;
}
