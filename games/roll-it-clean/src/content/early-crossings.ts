import type { Ribbon } from '../core/game';
import type { CampaignRevision } from './campaign-palette';

// 第 95 关的灯笼轮廓。按卷号排 [起点 x, 起点 y, 长度, 角度]。
// 只移动纸条，保留每一对纸的实际相交关系、收卷方向和两枚夹子。
const lantern: readonly [number,number,number,number][] = [
  [111,24,222,80], [73,109,242,-5.5], [53,146,253,-5.5], [172,82,251,78.5],
  [30,255,302,-7.5], [18,300,309,-9], [195,227,245,93.5], [43,401,289,-11],
  [60,452,280,-14], [199,369,211,103.5], [89,68,184,-2], [72,108,214,-3],
  [157,68,204,74.5], [47,207,279,-5], [21,261,291,-7], [176,186,232,88],
  [40,356,282,-8], [51,400,254,-9], [194,331,207,96.5], [87,508,228,-11.5],
  [87,67,173,2], [131,45,194,65.5], [56,160,228,-0.5], [51,214,250,-3],
  [176,164,205,79.5], [47,305,269,-3], [50,359,256,-5.5], [185,304,198,88.5],
  [75,453,215,-6.5], [94,505,190,-7.5], [130,50,165,59], [66,120,201,3.5],
  [71,161,212,3.5], [179,144,173,71.5], [55,262,253,0.5], [77,309,232,-0.5],
  [195,279,180,81.5], [76,410,220,-3], [92,460,192,-2.5], [188,424,171,92],
  [102,81,160,9], [100,122,173,7.5], [155,118,167,56.5], [52,210,247,7],
  [68,259,241,5], [192,253,165,73.5], [77,363,232,2.5], [81,410,185,5],
  [195,394,170,86], [107,518,154,-2.5], [102,83,129,13.5], [155,81,168,53],
  [80,176,193,10], [84,221,213,7.5], [171,223,153,60], [89,318,210,6.5],
  [86,364,190,4], [183,364,145,77], [124,463,130,1.5], [124,518,128,2],
];

/** 仅在新盘上拆分交叉点，旧存档仍按开局时的整条压纸回放。 */
export function weaveCampaignCrossings(level: number, ribbons: Ribbon[], revision: CampaignRevision): void {
  if (level === 7 || level === 19) {
    // 中间六条竖纸交替落在上半区和下半区。第 19 关留两条长纸横跨两区。
    for (let number = 10; number <= 15; number++) {
      if (level === 19 && (number === 10 || number === 13)) continue;
      const strip = ribbons[number - 1];
      strip.length = 162;
      if (number % 2) strip.y += 169;
    }
    if (level === 7) {
      Object.assign(ribbons[17], { angle: 13, from: 'start' });
      Object.assign(ribbons[19], { angle: -12, from: 'end' });
      Object.assign(ribbons[22], { angle: -5, y: 445 });
    } else if (revision === 4) {
      // 两条长黄纸穿过蓝纸，避免只有卷头边缘相碰。蓝、绿卷头都从右侧露出。
      for (const strip of [ribbons[25], ribbons[29]]) {
        strip.y -= 42;
        strip.length += 42;
      }
      ribbons[17].length = ribbons[18].length = 242;
    }
  } else if (level === 8) {
    // 第 3 条橘纸再穿过第 13 条。错拿紫纸时先满架，避免先打包才发现选错，无法撤回。
    ribbons[2].length = 247;
    // 把连续相压的八条斜纸错成四个入口，两端都能先解开一包。
    for (const strip of ribbons.slice(16)) {
      strip.x -= 14;
      if ([19, 21, 22, 24].includes(strip.z)) strip.angle = 36;
    }
  } else if (level === 17 && revision === 4) {
    // 靛蓝纸的两端分别穿过上、下两条绿纸，卷头从下方露出。
    const blue = ribbons[13];
    blue.x -= 7;
    blue.y -= 17;
    blue.length = 288;
  } else if (level === 24) {
    // 蓝纸多压进黄纸一截，黄纸卷头从最下方露出。
    ribbons[22].angle = 66;
    ribbons[22].length += 4;
  } else if (level === 28) {
    // 从斜压的蓝纸下面露出夹子左上角的橘色卷头，另一端保持原位。
    const orange = ribbons[24];
    orange.x -= 15;
    orange.y -= 15;
    orange.length += 21;
  } else if (level === 58) {
    // 第二枚夹子的米白卷头从绿纸上方露出。
    ribbons[35].length += 12;
  } else if (level === 80) {
    // 让米白纸和黄纸的交叉处能看清，原来只有两角相叠。
    ribbons[41].x -= 6;
    ribbons[41].y -= 6;
  } else if (level === 95 && revision === 5) {
    lantern.forEach(([x,y,length,angle],i) => Object.assign(ribbons[i], {x,y,length,angle}));
  }
}

export function adjustEarlyCrossings(level: number, ribbons: Ribbon[]): void {
  if (level === 7) {
    // 让紫纸斜穿朱橘纸。两个卷头仍在左边，交叠处的两条纸边能分别看清。
    const upper = ribbons[16];
    upper.angle = -17;
  } else if (level === 12) {
    // 绿纸从赭黄横纸下穿出，露出另一端的卷头，玩家可以看到即将释放的颜色。
    ribbons[24].length += 40;
  }
}
