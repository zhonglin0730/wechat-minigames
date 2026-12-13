import { expect, it } from 'vitest';
import { campaignRounds } from '../src/content/campaign-rounds';
import { overlaps } from '../src/core/game';
import { polygonArea } from '../src/core/geometry';
import { createHitMap } from '../src/render/hit';

it('第81关第六包前能同时辨认两个下层卷头，也能看到它们仍被哪些纸压住', () => {
  const { ribbons } = campaignRounds(81)[0];
  // 对照试玩第 18 次点击后的桌面，两组双卷也已经收走。
  const removed = new Set([28, ...Array.from({ length: 19 }, (_, i) => 36 + i)]
    .map(n => `sb81-${n}`));
  const { targets } = createHitMap(ribbons, removed);
  const area = (polygons: typeof targets[number]['outline']) =>
    polygons.reduce((sum, polygon) => sum + polygonArea(polygon), 0);
  for (const [number, minVisible, covering] of [
    [26, .8, [27, 33, 34, 35]],
    [27, .98, [34, 35]],
  ] as const) {
    const target = targets.find(t => t.ribbon.id === `sb81-${number}`)!;
    expect(area(target.exposed) / area(target.outline)).toBeGreaterThan(minVisible);
    const upper = ribbons.filter(r => !removed.has(r.id) && r.z > target.ribbon.z && overlaps(r, target.ribbon));
    expect(upper.map(r => r.id)).toEqual(covering.map(n => `sb81-${n}`));
  }
});
