import {handCount} from './tempo.ts';
import type {ActionResult,CatId,RunState} from './types.ts';
import {firstLinkFrom,hasLinkFrom,isExposed} from './board.ts';

// Four open positions on the old route. No goal tokens in the physical board.
export const evenings=[398,538,858,998];
export const shortEvenings=[22,44,68,98];
export const eveningNames=['灯火夜行','风卷枫叶','月下捉迷藏','八猫归家'];
const shortNames=['三灯夜行','初拾枫叶','月下寻猫','小院来客'];
export const eveningGoals=[4,4,3,8];
export const sides=['左上','右上','右下','左下'];
const shortLamps=[0,1,3];
export const moonCats:CatId[]=[6,2,0];
const shortMoon:CatId[]=[0,1],guests:CatId[]=[0,1,2,3,4,5,6,7],shortGuests=guests.slice(0,4);
const shortGoals=[shortLamps.length,3,shortMoon.length,shortGuests.length];
export const handLimit=[Infinity,Infinity,6,11];
const shortLimits=[Infinity,Infinity,4,7];
export function eveningAt(n:number,s?:RunState){
  if(s&&s.flair===undefined)return -1;
  // A run saved before this miniature existed still earns stars with its original rules.
  if(n<=140)return !s||s.shortVisit?shortEvenings.indexOf(n):-1;
  return evenings.indexOf(n);
}
export function eveningTitle(k:number,run?:RunState|number){
  const short=typeof run==='number'?shortEvenings[k]===run:run?.shortVisit;
  return (short?shortNames:eveningNames)[k];
}
export const eveningGoal=(k:number,s:RunState)=>(s.shortVisit?shortGoals:eveningGoals)[k];
export const eveningLimit=(k:number,s:RunState)=>(s.shortVisit?shortLimits:handLimit)[k];
export const lampCorner=(step:number,s:RunState)=>s.shortVisit?shortLamps[step]:step;
export const moonOrder=(s:RunState)=>s.shortVisit?shortMoon:moonCats;
export const guestList=(s:RunState)=>s.shortVisit?shortGuests:guests;
export function gathered(mask:number){
  let count=0;
  while(mask){count+=mask&1;mask>>>=1;}
  return count;
}
export const eveningProgress=(k:number,s:RunState)=>k===3?gathered(s.evening??0):s.evening??0;
export function corner(s:RunState,i:number){
  const b=s.board,p=b.layout![i],right=p.x+.5>=b.cols/2;
  return p.y+.5<b.rows/2?right?1:0:right?2:3;
}
// Called after removing a hand pair, before any spark, assist or finisher.
export function eveningHand(k:number,s:RunState,r:ActionResult){
  const t=s.evening??0;
  const goal=eveningGoal(k,s);
  if(eveningProgress(k,s)>=goal||handCount(s)>eveningLimit(k,s))return;
  if(k===0){
    const touches=(which:number)=>r.path!.turns&&(corner(s,r.a!)===which||corner(s,r.b!)===which);
    if(touches(lampCorner(t,s)))s.evening=t+1;
    else if(touches(0))s.evening=1;
    else delete s.evening;
  }else if(k===1){
    if(s.leaves?.some(i=>i===r.a||i===r.b))s.evening=t+1;
    else if(s.leaves)delete s.evening;
    delete s.leaves;
    if(s.evening!==goal&&r.revealed?.length&&(s.relay||hasLinkFrom(s.board,r.revealed)))s.leaves=[...r.revealed];
  }else if(k===2){
    if(r.cat===moonOrder(s)[t])s.evening=t+1;
  }else if(k===3&&guestList(s).includes(r.cat!))s.evening=t|(1<<r.cat!);
}
// Keep the last pair of every outstanding guest, including later moon silhouettes.
// A player's own out-of-order match can still remove one. Skip no steps for that.
export function protectEvening(k:number,s:RunState){
  if(k===1){
    if(!s.leaves)return [];
    const leaves=s.leaves;
    const pair=firstLinkFrom(s.board,leaves);
    return pair?[...leaves,pair.a,pair.b]:leaves;
  }
  if(k!==2&&k!==3||handCount(s)>=eveningLimit(k,s)||eveningProgress(k,s)>=eveningGoal(k,s))return [];
  const need=k===2?moonOrder(s).slice(s.evening??0):guestList(s).filter(id=>!((s.evening??0)&1<<id));
  const ids:number[]=[];
  for(const cat of need){
    const first=s.board.cells.indexOf(cat);
    if(first<0)continue;
    ids.push(first);
    const second=s.board.cells.indexOf(cat,first+1);
    if(second>=0)ids.push(second);
  }
  return ids;
}
export function validateEvening(k:number,s:RunState){
  if(s.evening!==undefined){
    const goal=eveningGoal(k,s);
    if(k<0||!Number.isInteger(s.evening)||s.evening<1||s.evening>(k===3?(1<<goal)-1:goal)||
      eveningProgress(k,s)>handCount(s))return false;
  }
  return s.leaves===undefined||k===1&&s.evening!==eveningGoal(k,s)&&s.matchCount>0&&Array.isArray(s.leaves)&&
    s.leaves.length>0&&s.leaves.length<=8&&new Set(s.leaves).size===s.leaves.length&&
    s.leaves.every(i=>Number.isInteger(i)&&i>=0&&i<s.board.cells.length&&isExposed(s.board,i));
}
