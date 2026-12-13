// A short dry paper snap under a pitched note. Cache by note, never by the length of a streak.
const notes=[523.25,587.33,659.25,783.99,880,1046.5];
export function matchPitch(combo:number){
  return notes[combo<=6?Math.max(0,combo-1):3+(combo-7)%3];
}

export function paperNote(context:AudioContext,frequency:number){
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
    data[i]=Math.min(1,t/.002)*(.054*snap+.046*ring);
    previous=grain;
  }
  return buffer;
}
