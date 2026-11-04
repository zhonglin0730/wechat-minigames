export const BLOCKED_MERGE_MS=650;
export const mistakeLimit=(level:number)=>level>=11?4:null;
/** 次数挑战独立于几何；一次成功就是新局面，受阻从不修改纸带集合。 */
export function createMistakes(level:number,assisted=false){
 const limit=mistakeLimit(level);let remaining=limit,unlimited=limit===null||assisted,failed=false;
 const chargedAt=new Map<string,number>();
 return {
  blocked(id:string,now:number,confirmed:boolean){
   if(!confirmed||unlimited||failed)return false;
   const previous=chargedAt.get(id);
   if(previous!==undefined&&now-previous<BLOCKED_MERGE_MS)return false;
   chargedAt.set(id,now);remaining=remaining!-1;failed=remaining===0;return true;
  },
  changed(){chargedAt.clear();},
  continue(){unlimited=true;failed=false;},
  state:()=>({limit,remaining,unlimited,failed,assisted}),
 };
}
