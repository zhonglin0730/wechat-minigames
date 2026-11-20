import type { Level, Ribbon } from '../core/game';

// 端点描述纸带中线。颜色、层级与牛皮卷索引对应同一份纸带列表。
type Strip = readonly [x1: number, y1: number, x2: number, y2: number, head?: 'end'];
const horizontal = (left: number, right: number, y: number, head?: 'end'): Strip => [left, y, right, y, head];
const vertical = (top: number, bottom: number, x: number, head?: 'end'): Strip => [x, top, x, bottom, head];

interface BoardDesign {
 time: number;
 strips: readonly Strip[];
 colors: string;
 layers: readonly number[];
 kraft?: readonly number[];
}
const designs: readonly BoardDesign[] = [
 // 21 花花接第一包。上面三条并排，松手就能连收；下层短条再穿过竖纸。
 { time: 75, colors: '000111',
  layers: [0, 1, 2, 3, 4, 5], strips: [
  horizontal(49,290,133),horizontal(72,316,189,'end'),horizontal(54,295,245),
  vertical(265,475,180,'end'),horizontal(64,297,364),horizontal(84,275,418,'end'),
 ] },
 // 22 双窗口。中间横跨两组，先找能释放上部竖卷的短纸。
 { time: 82, colors: '012012012',
  layers: [0, 4, 5, 1, 6, 3, 7, 2, 8], strips: [
  vertical(124,480,95),vertical(146,438,257,'end'),horizontal(40,320,295,'end'),
  horizontal(35,148,194),horizontal(207,324,214),horizontal(36,153,389),horizontal(203,325,407),
  vertical(120,265,164),vertical(334,487,189),
 ] },
 // 23 左低右高的阶梯。两组短条夹着一条长轴。
 { time: 92, colors: '023231132100',
  layers: [3, 0, 6, 4, 1, 9, 7, 5, 2, 8, 10, 11], strips: [
  horizontal(38,190,401),horizontal(122,321,219,'end'),vertical(129,495,178),
  vertical(265,491,86,'end'),vertical(122,360,277),
  horizontal(40,209,334,'end'),horizontal(144,320,278),horizontal(44,150,460),
  horizontal(223,321,155,'end'),vertical(247,393,224),horizontal(42,146,283,'end'),
  horizontal(213,319,420),
 ] },
 // 24 风筝。上下卷口朝不同方向，拆掉短横才能看清两束斜条。
 { time: 104, colors: '032001334144221', kraft: [2],
  layers: [0, 6, 7, 2, 10, 11, 3, 4, 12, 8, 5, 9, 1, 13, 14], strips: [
  [35,177,254,414],[67,426,323,154,'end'],vertical(114,501,185),[110,139,313,352],
  [40,317,229,495],[135,419,319,242],[45,251,186,102],
  horizontal(45,304,211),horizontal(40,313,289,'end'),horizontal(61,303,369,'end'),
  vertical(137,348,113),vertical(260,484,254),
  horizontal(47,149,159),horizontal(211,317,445),horizontal(106,255,510),
 ] },
 // 25 留出喘息。长斜条彼此平行，两侧各有一组短纸。
 { time: 75, colors: '222000111',
  layers: [2, 0, 4, 6, 5, 1, 3, 7, 8], strips: [
  [72,212,269,409],[126,181,321,376,'end'],[39,254,234,449],
  vertical(118,283,58,'end'),vertical(136,320,103,'end'),vertical(179,321,153),
  horizontal(163,297,403,'end'),horizontal(180,321,450,'end'),horizontal(166,285,498,'end'),
 ] },
 // 26 活页窗，正反各有一组出口。
 { time: 90, colors: '010322203113',
  layers: [1, 0, 2, 6, 11, 8, 4, 5, 3, 7, 10, 9], strips: [
  horizontal(34,327,273),horizontal(43,318,381,'end'),vertical(107,480,92),
  vertical(113,479,267,'end'),horizontal(49,163,173,'end'),horizontal(193,318,195),
  vertical(196,373,152,'end'),vertical(245,449,207,'end'),
  horizontal(34,155,436),horizontal(205,321,319),
  horizontal(59,306,483,'end'),horizontal(51,307,126),
 ] },
 // 27 双结。先解两端轻短条，再拆斜线的重叠中心。
 { time: 100, colors: '102320434113240', kraft: [0, 4],
  layers: [3, 0, 1, 6, 4, 9, 7, 11, 8, 13, 2, 10, 12, 14, 5], strips: [
  [36,151,284,357],[33,360,298,123,'end'],[56,293,320,485],
  [53,489,321,271,'end'],vertical(124,378,114),vertical(256,500,240),
  horizontal(37,322,208),horizontal(50,310,411,'end'),
  vertical(155,359,183,'end'),vertical(315,504,169),
  horizontal(37,147,325),horizontal(214,322,335),
  horizontal(41,158,124,'end'),horizontal(203,318,504),horizontal(110,258,261),
 ] },
 // 28 左右两叠之间只留两条桥，适合先收一边再回头。
 { time: 85, colors: '012301230123',
  layers: [5, 3, 7, 6, 10, 9, 0, 1, 11, 8, 2, 4], strips: [
  horizontal(53,309,226,'end'),horizontal(51,311,384),
  vertical(126,468,94),vertical(152,500,270,'end'),
  horizontal(33,141,161,'end'),horizontal(220,322,185),
  horizontal(37,153,286),horizontal(211,320,320,'end'),
  horizontal(36,146,438,'end'),horizontal(214,321,470),
  vertical(242,369,146),vertical(247,373,213,'end'),
 ] },
 // 29 斜桥跨格。可用几次短纸连收给中间横纸预留位置。
 { time: 108, colors: '011433043204221',
  layers: [0, 2, 3, 7, 4, 11, 9, 5, 10, 14, 1, 8, 6, 12, 13], strips: [
  [48,191,303,437],[41,405,295,165,'end'],vertical(117,511,183),
  horizontal(37,322,266),horizontal(37,322,375),
  vertical(169,456,91),vertical(140,440,268,'end'),
  horizontal(35,138,150,'end'),horizontal(213,321,211),
  horizontal(34,143,478,'end'),horizontal(223,320,472,'end'),
  [94,118,194,213,'end'],[171,431,259,520],
  horizontal(33,158,319,'end'),horizontal(206,327,320),
 ] },
 // 30 上下相反的束带。末端短卷释放整列，六色同时可见时要规划收纳。
 { time: 116, colors: '055003412332121454', kraft: [0, 6],
  layers: [7, 3, 1, 5, 8, 10, 12, 11, 9, 13, 15, 16, 17, 14, 2, 0, 4, 6], strips: [
  vertical(107,506,74),vertical(119,499,144,'end'),vertical(119,499,215),vertical(107,506,285,'end'),
  horizontal(32,329,194),horizontal(32,329,258,'end'),horizontal(32,329,341),horizontal(32,329,412,'end'),
  [38,163,318,372],[41,460,315,262,'end'],
  horizontal(43,146,130,'end'),horizontal(216,320,143),horizontal(42,149,478,'end'),horizontal(212,318,479),
  vertical(129,237,117),vertical(367,478,243,'end'),
  horizontal(101,263,298),horizontal(98,253,445,'end'),
 ] },
 // 31 留出喘息。横竖交接附近各有一包，转角留大段露白。
 { time: 93, colors: '323102001213',
  layers: [0, 1, 5, 3, 4, 7, 10, 9, 11, 8, 6, 2], strips: [
  vertical(189,497,90),vertical(216,490,145,'end'),vertical(212,498,203),
  horizontal(42,312,132),horizontal(42,312,180,'end'),horizontal(42,312,228),
  horizontal(175,319,334),horizontal(173,316,389),horizontal(173,317,441),
  vertical(111,282,276),horizontal(40,156,324,'end'),horizontal(43,170,445),
 ] },
 // 32 棋盘格中央留洞，用不同卷向收两边。
 { time: 92, colors: '110013203232',
  layers: [5, 1, 0, 10, 7, 4, 11, 3, 2, 6, 9, 8], strips: [
  vertical(119,479,83),vertical(130,500,277,'end'),
  horizontal(33,163,188),horizontal(199,328,188),
  horizontal(32,161,417,'end'),horizontal(196,328,417,'end'),
  [51,262,157,352,'end'],[203,355,309,251,'end'],
  vertical(124,275,142),vertical(335,494,217),
  horizontal(112,251,79),horizontal(113,245,541,'end'),
 ] },
 // 33 纸梯中段交叉。两根斜纸分别压住不同颜色的卷。
 { time: 105, colors: '420023014211433', kraft: [2],
  layers: [0, 6, 1, 2, 5, 3, 7, 13, 12, 10, 9, 8, 11, 4, 14], strips: [
  horizontal(37,320,151),horizontal(38,317,462,'end'),vertical(102,507,179),
  [44,198,308,399],[45,398,310,208,'end'],
  vertical(139,377,107),vertical(218,485,253),
  horizontal(39,137,262,'end'),horizontal(221,320,258),
  horizontal(39,145,345,'end'),horizontal(212,322,350),
  vertical(120,242,228,'end'),vertical(367,494,132),
  horizontal(55,308,193),horizontal(51,309,423,'end'),
 ] },
 // 34 近圆的纸架，卷口绕中心转一圈，靠短纸逐步让长纸显露。
 { time: 102, colors: '144013030321224',
  layers: [2, 3, 6, 8, 0, 1, 9, 4, 7, 14, 12, 5, 11, 10, 13], strips: [
  [89,148,265,145],[280,154,319,329],[305,362,184,479],[149,472,55,353,'end'],
  [51,316,77,165],horizontal(42,316,303),vertical(118,495,181),
  [87,204,275,400],[87,401,269,194,'end'],horizontal(127,248,96),
  horizontal(116,235,512,'end'),vertical(224,366,332),
  horizontal(42,143,245,'end'),horizontal(252,312,409),vertical(199,342,30,'end'),
 ] },
 // 35 交替折页，三处窄口分别需要留色。
 { time: 114, colors: '144200515051323324', kraft: [4, 6],
  layers: [0, 2, 4, 6, 5, 7, 8, 13, 11, 15, 12, 9, 17, 1, 10, 16, 14, 3], strips: [
  horizontal(36,324,160),horizontal(36,324,302,'end'),horizontal(36,324,442),
  vertical(114,484,95),vertical(114,484,268,'end'),
  [46,198,314,336],[46,408,310,267],
  vertical(125,287,174,'end'),vertical(323,482,182),
  horizontal(36,153,225,'end'),horizontal(218,323,220),horizontal(37,148,379,'end'),horizontal(212,324,382),
  vertical(162,314,229),vertical(322,460,135),
  horizontal(106,254,520,'end'),horizontal(104,255,83),horizontal(111,248,344,'end'),
 ] },
 // 36 三片分开的纸叠，中间露出一段斜卷。
 { time: 95, colors: '110203221033',
  layers: [11, 8, 9, 1, 2, 3, 5, 0, 6, 4, 7, 10], strips: [
  [76,273,286,381],[73,323,284,431,'end'],[73,373,284,481],
  horizontal(41,154,132),horizontal(50,173,183,'end'),horizontal(31,145,235),
  horizontal(198,319,131),horizontal(207,327,184,'end'),horizontal(192,315,240),
  vertical(131,253,101),vertical(129,281,257),horizontal(91,271,506,'end'),
 ] },
 // 37 书脊偏在一侧，双方向跨过最长一条。
 { time: 104, colors: '231024413210403', kraft: [0],
  layers: [4, 5, 1, 6, 12, 7, 9, 2, 8, 3, 14, 13, 11, 10, 0], strips: [
  vertical(116,487,121),horizontal(34,323,296,'end'),
  vertical(110,495,239),[51,426,317,185,'end'],
  horizontal(37,189,154,'end'),horizontal(180,322,222),
  horizontal(37,172,376,'end'),horizontal(190,319,459,'end'),
  [56,188,186,281,'end'],[168,351,309,432,'end'],
  vertical(89,267,31,'end'),vertical(323,521,326),
  horizontal(66,196,509,'end'),horizontal(178,301,93),horizontal(137,217,240),
 ] },
 // 38 网结，横竖和两条短斜纸交替开启。
 { time: 110, colors: '212044203033411',
  layers: [1, 0, 2, 3, 4, 6, 7, 9, 8, 14, 13, 11, 10, 12, 5], strips: [
  horizontal(36,324,188),horizontal(36,324,330,'end'),horizontal(36,324,465),
  vertical(120,499,84),vertical(120,499,178,'end'),vertical(120,499,273),
  [40,233,212,407,'end'],[148,205,320,381],
  horizontal(38,152,270,'end'),horizontal(214,322,266),
  horizontal(34,147,397,'end'),horizontal(208,323,407),
  vertical(104,260,130,'end'),vertical(330,508,223),horizontal(104,258,135),
 ] },
 // 39 收束前留一关。两组长卷分在上下，短条夹在中间作换节奏。
 { time: 85, colors: '203210032113',
  layers: [5, 6, 7, 1, 2, 0, 9, 8, 3, 4, 10, 11], strips: [
  horizontal(36,324,161),horizontal(39,321,216,'end'),horizontal(36,324,271),
  horizontal(35,325,366),horizontal(40,320,420,'end'),horizontal(36,324,475),
  vertical(111,316,111,'end'),vertical(113,315,245,'end'),
  vertical(322,507,144),vertical(325,506,216,'end'),
  [45,316,150,326,'end'],[212,325,316,315],
 ] },
 // 40 四束纸从四角汇到中心。短条拆掉才有足够空间规划长卷。
 { time: 120, colors: '103503510241242543', kraft: [1, 3],
  layers: [1, 2, 3, 5, 4, 6, 7, 10, 11, 13, 8, 15, 16, 12, 14, 9, 17, 0], strips: [
  [41,170,309,448],[43,449,316,169,'end'],vertical(105,512,182),
  horizontal(36,324,245),horizontal(36,324,375,'end'),vertical(133,487,104),
  vertical(132,486,259,'end'),[43,257,255,496],[97,502,320,265,'end'],
  horizontal(32,168,145,'end'),horizontal(201,322,144),
  horizontal(35,151,322,'end'),horizontal(211,324,319),
  horizontal(39,152,474,'end'),horizontal(208,321,474),
  vertical(116,257,221,'end'),vertical(358,499,144),horizontal(106,256,191),
 ] },
];

export const TRAY_MAIN_EXTENSION_SECONDS: readonly number[] = designs.map(({time}) => time);
export const trayMainExtension: Level[] = designs.map(({strips, colors, layers, kraft}, index) => {
 const id = index + 21;
 return {id, ribbons: strips.map(([x1,y1,x2,y2,head], slot): Ribbon => {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const width = strips.length <= 9 ? 33 : 30;
  return {
   id: `m${id}-${slot+1}`,
   x: x1 + (y2 - y1) / length * width / 2,
   y: y1 - (x2 - x1) / length * width / 2,
   length, width, angle, z: layers[slot], axis: 'h', from: head ?? 'start', color: Number(colors[slot]),
   ...(kraft?.includes(slot) ? {kraft: true} : {}),
  };
 })};
});
