import {expect,it} from 'vitest';
import {campaignRounds,campaignSlotTarget} from '../src/content/campaign-rounds';
import {trayMainLevels} from '../src/content/tray-main';
import {blockers,clipPairs,clipPartner,validateLevel,type Level} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,storageClear,storageStep} from '../src/core/storage-game';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';
import {auditMainlineDifficulty} from '../scripts/mainline-difficulty';

// 镜像与换色名不改变决策；只有逐卷验证依赖、同色关系和双卷关系都一致才能复用审计。
function decisions(level: Level): string {
  const palette = [...new Set(level.ribbons.map(ribbon => ribbon.color))];
  const indices = new Map(level.ribbons.map((ribbon,index) => [ribbon.id,index]));
  return JSON.stringify(level.ribbons.map(ribbon => [
    palette.indexOf(ribbon.color), indices.get(clipPartner(level,ribbon.id) ?? '') ?? -1,
    blockers(level,ribbon.id,new Set()).map(other => indices.get(other.id)),
  ]));
}

function byDecisions<T>(measure: (level: Level) => T) {
  const cache = new Map<string,T>();
  return (board: Level) => {
    const key = decisions(board);
    let result = cache.get(key);
    if (result === undefined) { result = measure(board); cache.set(key,result); }
    return result;
  };
}
it('百关各盘可直接抬卷，七格清盘，机关按教学次序出现',async()=>{
  const peak=byDecisions(minimumSevenSlots);
  for(const original of trayMainLevels){
    await new Promise(resolve=>setTimeout(resolve,0));
    const level=original.id;
    const rounds=campaignRounds(level);
    expect(campaignSlotTarget(level)).toBe(Math.max(...rounds.map(peak)));
    expect(rounds[0].ribbons.map(r=>r.id)).toEqual(original.ribbons.map(r=>r.id));
    expect(new Set(rounds.map(board=>board.ribbons[0].id)).size).toBe(rounds.length);
    for(const board of rounds){
      expect(board.id).toBe(level);
      expect(board.liftAfterRoll).toBe(true);
      expect(validateLevel(board)).toEqual([]);
      const kraft=board.ribbons.filter(r=>r.kraft).length;
      expect(kraft).toBeLessThanOrEqual(level<5?0:level<27?1:2);
      expect(clipPairs(board).length).toBeLessThanOrEqual(level<23?0:level<42?1:2);
      const route=createStorageSolver(board).solve([],7);
      expect(route).toBeTruthy();
      let state=emptyStorageBoard();
      for(const id of route!)state=storageStep(board,state,{kind:'take',id});
      expect(storageClear(board,state)).toBe(true);
      expect(state.packed).toBe(board.ribbons.length/3);
    }
  }
},120000);

it('轻快节奏且严格逐关递进：相邻关操作量持平或增加，三种无辅助策略首过率逐关严格下降（零回落）',async()=>{
  const measure=byDecisions(auditMainlineDifficulty);
  let previousMoves=0,previousChance=1.0001,previousMatching=1.0001,previousRandom=1.0001;
  for(const original of trayMainLevels){
    await new Promise(resolve=>setTimeout(resolve,0));
    const rounds=campaignRounds(original.id);
    expect(rounds.length,'第 '+original.id+' 关盘数超出 2–5 范围').toBeGreaterThanOrEqual(2);
    expect(rounds.length,'第 '+original.id+' 关盘数超出 2–5 范围').toBeLessThanOrEqual(5);
    let moves=0, chance=1, matching=1, random=1;
    for(const board of rounds){
      const audit=measure(board);
      moves+=audit.moves;
      chance*=audit.lookahead/10000;
      matching*=audit.matching/10000;
      random*=audit.chance/10000;
    }
    expect(moves,'第 '+original.id+' 关操作量回落').toBeGreaterThanOrEqual(previousMoves);
    expect(moves,'第 '+original.id+' 关总操作步数过多').toBeLessThanOrEqual(100);
    expect(chance,'第 '+original.id+' 关策略压力回落').toBeLessThan(previousChance);
    expect(matching,'第 '+original.id+' 关同色策略回落').toBeLessThan(previousMatching);
    expect(random,'第 '+original.id+' 关随手点策略回落').toBeLessThan(previousRandom);
    if(original.id===1){expect(moves).toBe(18);expect(chance).toBe(1);}
    if(original.id===100){expect(moves).toBeLessThanOrEqual(100);expect(chance).toBeGreaterThan(.01);}
    previousMoves=moves;
    previousChance=chance;
    previousMatching=matching;
    previousRandom=random;
  }
},180000);



