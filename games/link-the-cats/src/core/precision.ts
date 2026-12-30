import type {RunState} from './types.ts';

// The optional seal is observational. No input, move, scoring or clock rules use it.
export const sealTarget=(n:number)=>n>=13&&n<=993&&n%10===3?(n<=72?5:n<=140?7:n<=500?9:11):0;
export function recordLift(s:RunState,uncovered:number){
  const p=s.precision;
  if(!p)return;
  p.row=uncovered>=2?p.row+1:0;
  p.peak=Math.max(p.peak,p.row);
}
export function sealMiss(s:RunState){
  return s.continued?'已续玩':s.toolUsed?'用过道具':s.hintsUsed.some(Boolean)?'用过提示':s.precision?.blocked?'同款连线受阻':'';
}
export function sealed(s:RunState,n:number,rating:number){
  const goal=sealTarget(n);
  return !!goal&&s.phase==='won'&&rating===3&&!!s.precision&&s.precision.peak>=goal&&!sealMiss(s);
}
export function sealStep(s:RunState,n:number){
  const p=s.precision;
  if(!p||sealMiss(s))return '';
  const goal=sealTarget(n);
  if(!s.matchCount)return '选做 · 无瑕印，连揭 '+goal+' 手，每手至少两张';
  return p.peak>=goal?'连揭达成 · 不用提示道具，零错连三星收印':'无瑕印 · 连揭 '+p.row+'/'+goal+'，每手揭至少两张';
}
export function validPrecision(s:RunState,n:number,hands:number){
  const p=s.precision;
  return p===undefined||!!p&&!!sealTarget(n)&&s.flair!==undefined&&Number.isInteger(p.row)&&p.row>=0&&
    Number.isInteger(p.peak)&&p.row<=p.peak&&p.peak<=hands&&(p.blocked===undefined||p.blocked===true);
}
