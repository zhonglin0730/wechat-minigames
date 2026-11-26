import { describe, expect, it } from 'vitest';
import { CAT_COLLECTION_V2 } from '../src/core/cat-collection';
import { emptyDailyData } from '../src/core/daily';
import { parseProgress } from '../src/core/progress';
import { emptyRecruitmentData } from '../src/core/recruitment';
import { mergeCloudProgress } from '../src/platform/wechat/merge-progress';

function savedGame() {
  return {
    ...parseProgress({ version: 3, unlockedLevel: 11, currentLevel: 11, bests: { 10: 1500 } }, undefined, undefined, 100),
    recruitmentData: emptyRecruitmentData(CAT_COLLECTION_V2),
    dailyData: emptyDailyData(),
    sceneDisplayData: { version: 1, selectedSceneId: 1, enabledDecorIds: ['decor_c1_1'] },
    mainTray: { version: 1, content: 'test-deck', expandedLevels: [], bestTimes: {}, current: {
      level: 11, challengeId: 'challenge-12', initialCapacity: 7, roundIndex: 1, elapsedMs: 3300,
      events: [{ kind: 'take', id: 'a' }],
    } },
  };
}

describe('有共同云档基线的三方合并', () => {
  it('同关同分时一台领取猫，另一台摆花瓶并继续当前盘，两种同步顺序都保留完整数据', () => {
    const base = savedGame(), a = structuredClone(base), b = structuredClone(base);
    a.recruitmentData.collection.ownedCats.push('black');
    b.sceneDisplayData.enabledDecorIds.push('decor_c1_2');
    b.mainTray.current.events.push({ kind: 'take', id: 'b' });
    b.mainTray.current.elapsedMs += 1500;
    const expected = { ...b, recruitmentData: a.recruitmentData };
    expect(mergeCloudProgress(base, a, b)).toEqual(expected);
    expect(mergeCloudProgress(base, b, a)).toEqual(expected);
  });

  it('两台已在同一盘走出不同步骤，保留分歧，不拼接事件', () => {
    const base = savedGame(), a = structuredClone(base), b = structuredClone(base);
    a.mainTray.current.events.push({ kind: 'take', id: 'b' });
    b.mainTray.current.events.push({ kind: 'take', id: 'c' });
    expect(mergeCloudProgress(base, a, b)).toBeNull();
  });

  it('两台竞争修改每日领券与招募账本时，不拼合余额和凭据', () => {
    const base = savedGame(), a = structuredClone(base), b = structuredClone(base);
    a.dailyData.ticketGrants.push('2026-11-26');
    a.recruitmentData.collection.freeTickets++;
    b.recruitmentData.collection.ownedCats.push('black');
    expect(mergeCloudProgress(base, a, b)).toBeNull();
  });
});
