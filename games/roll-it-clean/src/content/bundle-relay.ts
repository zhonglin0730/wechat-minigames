import {beforeHardeningTrayMainLevels} from './tray-main';
import {relayDeals} from './relay-deals';
import type {BundleRelay} from '../core/daily';
import {PAPER_COLOR_COUNT,type Level} from '../core/game';
import {emptyStorageBoard,storageStep,type createStorageSolver,type StorageBoard} from '../core/storage-game';

/** 只留盘里真打过的两种包。已开盘的接力不受别的日常局影响。 */
export function offerRelay(previous:BundleRelay|undefined,packed:readonly number[],won=false):BundleRelay|undefined{
 if(previous&&!won)return previous;
 const [a,b]=new Set(packed);
 if(b===undefined)return previous;
 return {deal:won&&previous?(previous.deal+1)%relayDeals.length:previous?.deal??0,colors:[a,b]};
}

export function relayBoard(offer:BundleRelay,choice:0|1){
 const [id,pattern,left,right]=relayDeals[offer.deal];
 const base=beforeHardeningTrayMainLevels[id-1];
 const palette=[...offer.colors];
 for(let i=0;i<PAPER_COLOR_COUNT;i++)if(!palette.includes(i))palette.push(i);
 const level:Level={...base,liftAfterRoll:true,ribbons:base.ribbons.map((r,i)=>({...r,color:palette[Number(pattern[i])]}))};
 const carried=(choice===0?left:right).map(i=>level.ribbons[i].id);
 const opening={...emptyStorageBoard(),removed:carried,tray:carried};
 return {level,board:opening,color:offer.colors[choice]};
}

export function replayRelay(offer:BundleRelay){
 const {choice,tray}=offer.run!;
 const deal=relayBoard(offer,choice);
 if(tray.hint&&!deal.level.ribbons.some(r=>r.id===tray.hint))throw Error('invalid-relay-hint');
 const board=tray.events.reduce((s,e)=>storageStep(deal.level,s,e),deal.board);
 return {...deal,board};
}

/** 已成包的分叉只供回看。用实盘事件重建，保留带来的两卷、当时分数和架宽。 */
export function packedRelayTurn(offer:BundleRelay,solver:ReturnType<typeof createStorageSolver>){
 if(!offer.run)return;
 const {level,board}=relayBoard(offer,offer.run.choice);
 const moves:{before:StorageBoard;after:StorageBoard}[]=[];
 let current=board;
 for(const event of offer.run.tray.events){
  const before=current;
  current=storageStep(level,before,event);
  if(event.kind==='take')moves.push({before,after:current});
  else if(event.kind==='undo')moves.pop();
  // 打乱后旧盘的纸色不再对应当前盘，不能拿它解释这次满架。
  else if(event.kind==='shuffle')moves.length=0;
 }
 for(let i=moves.length-1;i>=0;i--){
  const {before,after}=moves[i];
  if(solver.solve(before.removed,current.capacity,!!before.fullMatch)){
   return {steps:moves.length-i,before,after};
  }
 }
}
