import type {ActionResult,Board,LegalPair,RunState} from './types.ts';
import {lastStop,travelId} from './itinerary.ts';

// A hand draws one stroke. The same sequence can be traced at any speed.
// Gates use the two tiles' original centres, even after an automatic shuffle.
export const scenes=['一窗花雨','纸鸢乘风','桥上月光','雨后新芽','灯下烹茶','流星入海','雁字回音','风车小巷','林间萤火','万家灯暖'];
const strokes=['横距更长','竖距更长','同层','跨层','直连','拐弯','带上层','两张底牌','带边牌','都不贴边',
  '横向跨层','纵向跨层','同层拐弯','跨层拐弯','底层直连','两折弯','两张上层','底层拐弯','边牌直连','内圈跨层'];
const drawings=[
  [16,3,6,17],[15,0,1,10],[18,2,9,12],[17,6,7,16],[19,5,9,18],
  [16,3,0,4],[10,5,1,11],[14,5,4,5],[13,9,7,19],[18,2,6,17]
];
export function fitsStroke(b:Board,p:LegalPair,i:number){
  const l=b.layout;
  if(!l)return false;
  const a=l[p.a],d=l[p.b],x=Math.abs(a.x-d.x),y=Math.abs(a.y-d.y);
  const edge=(v:typeof a)=>v.x===0||v.y===0||v.x===b.cols-1||v.y===b.rows-1;
  switch(i){
    case 0:return x>y;
    case 1:return y>x;
    case 2:return a.z===d.z;
    case 3:return a.z!==d.z;
    case 4:return p.path.turns===0;
    case 5:return p.path.turns>0;
    case 6:return a.z>0||d.z>0;
    case 7:return a.z===0&&d.z===0;
    case 8:return edge(a)||edge(d);
    case 9:return !edge(a)&&!edge(d);
    case 10:return x>y&&a.z!==d.z;
    case 11:return y>x&&a.z!==d.z;
    case 12:return a.z===d.z&&p.path.turns>0;
    case 13:return a.z!==d.z&&p.path.turns>0;
    case 14:return !a.z&&!d.z&&!p.path.turns;
    case 15:return p.path.turns===2;
    case 16:return a.z>0&&d.z>0;
    case 17:return !a.z&&!d.z&&p.path.turns>0;
    case 18:return (edge(a)||edge(d))&&!p.path.turns;
    default:return !edge(a)&&!edge(d)&&a.z!==d.z;
  }
}
export const complete=(s:RunState)=>s.thread===4;
export const strokeAt=(s:RunState,k=s.thread??0)=>drawings[s.motif!][k];
export const stitchTitle=(s:RunState)=>scenes[s.motif!];
export const nextStroke=(s:RunState)=>strokes[strokeAt(s)];
// A century seal needs one continuous line. A star has two shorter arcs.
export const stargazing=(s:RunState)=>s.motif!==undefined&&!!s.dailyReview&&s.levelId!==travelId((s.motif+1)*100);
export const stitchHint=(s:RunState)=>complete(s)?'画成了，清盘收好':
  stargazing(s)?(s.thread===2?'半星已留':s.thread===3?'还差一手':s.thread?'再连一手':'先连两手')+' · '+nextStroke(s):
  (s.thread??0)+'/4 · '+nextStroke(s);
export function weave(s:RunState,r:ActionResult){
  if(r.kind!=='matched'||s.motif===undefined||complete(s))return;
  const p={a:r.a!,b:r.b!,path:r.path!};
  if(fitsStroke(s.board,p,strokeAt(s)))s.thread=(s.thread??0)+1;
  else if(stargazing(s)&&(s.thread??0)>=2)s.thread=fitsStroke(s.board,p,strokeAt(s,2))?3:2;
  else if(fitsStroke(s.board,p,strokeAt(s,0)))s.thread=1;
  else delete s.thread;
}

// One line of three distinct boards, then an entirely new night sky.
// Only the unfinished line needs its board ids. No daily reset.
export type Sky={lights:number;stops:number[]};
export const skyMotif=(s?:Sky,at=s?.lights??0)=>(at*7+Math.floor(at/30))%scenes.length;
export const skyStop=(n:number,sky?:Sky)=>n>=13&&n<=lastStop&&n%100!==0&&!sky?.stops.includes(n);
export function validSky(s:Sky){
  return !!s&&Number.isSafeInteger(s.lights)&&s.lights>=0&&Array.isArray(s.stops)&&s.stops.length===s.lights%3&&
    new Set(s.stops).size===s.stops.length&&s.stops.every(n=>Number.isInteger(n)&&n>=13&&n<=lastStop&&n%100!==0);
}
export function validThread(n:number,s:RunState,hands:number){
  if(s.motif===undefined)return s.thread===undefined;
  if(!Number.isInteger(s.motif)||s.motif<0||s.motif>=scenes.length||!s.board.layout||n<13)return false;
  if(n%100===0?s.motif!==n/100-1:!s.dailyReview)return false;
  return s.thread===undefined||Number.isInteger(s.thread)&&s.thread>0&&s.thread<=Math.min(4,hands);
}
export function beginSky(s:RunState,n:number,sky?:Sky){
  if(s.dailyReview&&skyStop(n,sky)&&s.board.layout)s.motif=skyMotif(sky);
}
export function nextSky(sky:Sky|undefined,n:number,s:RunState){
  if(!s.dailyReview||!skyStop(n,sky)||s.phase!=='won'||!complete(s)||s.motif!==skyMotif(sky))return sky;
  const lights=(sky?.lights??0)+1;
  return {lights,stops:lights%3?[...sky?.stops??[],n]:[]};
}
