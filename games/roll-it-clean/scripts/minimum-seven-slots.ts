/** 在七格实盘逐卷检查占格，包括回形针的中间一步。 */
import {emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';
import type {Level} from '../src/core/game';

export function minimumSevenSlots(level:Level){
 const bits=new Map(level.ribbons.map((r,i)=>[r.id,1n<<BigInt(i)]));
 const byId=new Map(level.ribbons.map(r=>[r.id,r.color]));
 const budgetLimit=level.ribbons.length>24?25000:Infinity;
 for(let limit=3;limit<=7;limit++){
  const failed=new Set<bigint>();
  let left=budgetLimit;
  function finish(board:StorageBoard,mask:bigint):boolean{
   if(storageClear(level,board))return true;
   if(failed.has(mask)||board.tray.length>=limit||left<=0)return false;
   left--;
   const avail=storageAvailable(level,board.removed).filter(r=>storageTakeFits(level,board,r.id));
   avail.sort((a,b)=>{
    const ca=board.tray.filter(id=>byId.get(id)===a.color).length;
    const cb=board.tray.filter(id=>byId.get(id)===b.color).length;
    return cb-ca;
   });
   for(const {id} of avail){
    const steps=storageTakeSteps(level,board,id);
    const next=steps[steps.length-1].board;
    const taken=steps.reduce((m,s)=>m|bits.get(s.id)!,mask);
    if(next.peakSlots!<=limit&&finish(next,taken))return true;
   }
   if(left>0)failed.add(mask);
   return false;
  }
  if(finish(emptyStorageBoard(),0n))return limit;
 }
 throw Error('七格无解 '+level.id);
}
