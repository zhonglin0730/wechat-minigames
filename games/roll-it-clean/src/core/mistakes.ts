export const BLOCKED_MERGE_MS=400;
export const mistakeLimit=(level:number)=>level>=4?3:null;
export function completionStars(errors:number,continueUsed:boolean):1|2|3 {
 if(continueUsed||errors>=3)return 1;
 return errors===0?3:2;
}
/** 次数挑战独立于几何；一次成功就是新局面，受阻从不修改纸带集合。 */
export function createMistakes(level:number,initial?:{opportunities:number|null;totalErrors:number;continue:{used:boolean}}){
 const limit=mistakeLimit(level);
 let remaining=initial?initial.opportunities:limit,errors=initial?.totalErrors??0,continueUsed=initial?.continue.used??false,failed=remaining===0,completed=false;
 const chargedAt=new Map<string,number>();
 return {
  blocked(id:string,now:number,confirmed:boolean){
   if(!confirmed||failed||completed)return false;
   const previous=chargedAt.get(id);
   if(previous!==undefined&&now-previous<BLOCKED_MERGE_MS)return false;
   chargedAt.set(id,now);errors++;
   if(remaining!==null){remaining--;failed=remaining===0;}
   return true;
  },
  changed(){chargedAt.clear();},
  continue(){
   if(!failed||continueUsed||completed)return false;
   continueUsed=true;remaining=2;failed=false;chargedAt.clear();return true;
  },
  complete(){if(failed||completed)return false;completed=true;return true;},
  state:()=>({limit,remaining,errors,continueUsed,failed,completed,canContinue:failed&&!continueUsed,stars:completed?completionStars(errors,continueUsed):null}),
 };
}
