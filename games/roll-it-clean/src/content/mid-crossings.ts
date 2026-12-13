import type { Ribbon } from '../core/game';

/** 第六包附近，两条平行底纸从交叉带外侧露出卷头，纸身仍压在原位置。 */
export function adjustMidCrossings(ribbons: Ribbon[]): void {
  for (const ribbon of ribbons) {
    if (ribbon.id === 'sb81-26' || ribbon.id === 'sb81-27') {
      ribbon.from = 'end';
    }
  }
}
