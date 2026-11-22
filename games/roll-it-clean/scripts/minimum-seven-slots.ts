/** 在七格实盘逐卷检查占格，包括回形针的中间一步。 */
import {emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';
import type {Level} from '../src/core/game';

export function minimumSevenSlots(level:Level){
 const bits=new Map(level.ribbons.map((r,i)=>[r.id,1n<<BigInt(i)]));
 for(let limit=3;limit<=7;limit++){
  const failed=new Set<bigint>();
  function finish(board:StorageBoard,mask:bigint):boolean{
   if(storageClear(level,board))return true;
   if(failed.has(mask)||board.tray.length>=limit)return false;
   for(const {id} of storageAvailable(level,board.removed)){
    if(!storageTakeFits(level,board,id))continue;
    const steps=storageTakeSteps(level,board,id);
    const next=steps[steps.length-1].board;
    const taken=steps.reduce((m,s)=>m|bits.get(s.id)!,mask);
    if(next.peakSlots!<=limit&&finish(next,taken))return true;
   }
   failed.add(mask);
   return false;
  }
  if(finish(emptyStorageBoard(),0n))return limit;
 }
 throw Error('七格无解 '+level.id);
}
