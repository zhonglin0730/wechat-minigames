import type {RunState} from './types.ts';

// Shared by the thread, ink, and the pitched paper sounds.
export const comboTier=(n:number)=>n>=30?4:n>=20?3:n>=10?2:n>=5?1:0;
export const milestone=(n:number)=>n===5||n>0&&n%10===0;
export const relayBonus=(chain:number)=>100*Math.min(3,chain);
export const relaySummary=(s:RunState)=>s.relayPoints?'含翻牌接力 '+s.relayPoints+' 分':'';
export function finishName(s:RunState){
  if(s.tail?.length!==3||s.phase!=='won')return '';
  return !s.toolUsed&&!s.continued&&s.combo>=6&&s.combo===s.matchCount-(s.rush?.total??0)
    ?'一连到底':'三连收尾';
}
export const revealTier=(n:number)=>n>=8?3:n>=5?2:n>=3?1:0;
