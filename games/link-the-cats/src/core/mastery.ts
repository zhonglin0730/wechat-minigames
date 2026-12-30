import type { LevelDefinition, RunState } from './types.ts';
import {cutTarget,flairTarget,flairValue,skilled,streakTarget} from './flair.ts';
import {eveningAt,eveningTitle} from './evenings.ts';
import { stars } from './game.ts';

export interface BestRecord { score:number; stars:number }

/** A replay compares with the previous saved best, not its freshly updated record. */
export function personalBest(level:LevelDefinition,run:RunState,previous?:BestRecord) {
  if(run.phase!=='won')return {message:'',improved:false};
  const rating=stars(level,run);
  const starGain=previous&&rating>previous.stars?'从 '+previous.stars+' 星升到 '+rating+' 星':'';
  const scoreGain=previous&&!run.continued&&run.score>previous.score?'纪录提高 '+(run.score-previous.score)+' 分':'';
  return {message:[starGain,scoreGain].filter(Boolean).join(' · '),improved:!!(starGain||scoreGain)};
}

export function starTarget(level:LevelDefinition,rating:number,s?:RunState) {
  if(rating===1)return '不加时通关，就能拿到两星';
  if(rating===2&&s?.cuts!==undefined&&!s.toolUsed&&s.cuts>=cutTarget(level)-3)
    return '巧拆 '+s.cuts+'/'+cutTarget(level)+' · 跨层揭两张，不限余时';
  if(rating===2&&s&&!skilled(level,s)){
    const k=eveningAt(level.number,s);
    return k>=0?'三星还差「'+eveningTitle(k,s)+'」':'妙手 '+flairValue(s)+'/'+flairTarget(level.number)+' · 或打出 '+streakTarget(level.number)+' 连';
  }
  if(rating===2&&level.timeLimitMs!==null)return '剩余至少 '+Math.ceil(level.timeLimitMs*.2/1000)+' 秒通关，拿三星';
  return '';
}

export function chapterMastery(levels:readonly LevelDefinition[],records:Readonly<Record<string,BestRecord>>) {
  const earned=levels.reduce((sum,level)=>sum+(records[level.id]?.stars??0),0);
  const next=levels.find(level=>records[level.id]&&records[level.id].stars<3);
  return {earned,total:levels.length*3,next};
}
