import type { NpcId } from '../content/npcs.ts';
import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import type { SaveState, WeatherKind } from './types.ts';
import type { BeijingClockParts } from './weather.ts';

export interface DisplayPiece {
  id: string;
  name: string;
  caption: string;
  kind: 'fish' | 'card' | 'dish' | 'keepsake';
}

export interface NeighborLife {
  teaCakes: number;
  pendingMessages: Partial<Record<NpcId, string>>;
  delivered: number;
  wishDay: string;
  wishes: string[];
  stardust: number;
  dishes: string[];
  table: DisplayPiece | null;
  wall: DisplayPiece | null;
}

export function neighbors(save: SaveState): NeighborLife {
  return save.world.neighbors ??= {
    teaCakes: 0, pendingMessages: {}, delivered: 0, wishDay: '', wishes: [],
    stardust: 0, dishes: [], table: null, wall: null,
  };
}

// 每位街坊有一个收信人、一句口信和一句回话。
const errands: Record<NpcId, [NpcId, string, string]> = {
  npc_otter: ['npc_rabbit', '面包边烤焦的那筐给我留着，沾鱼汤正好。', '我还以为阿噗会嫌焦！下班给他留两块。'],
  npc_egret: ['npc_fox', '灯罩的蓝布裁好了，来渡口记得拿。', '晴羽还记着那盏灯呀，我去给她量个新的。'],
  npc_rabbit: ['npc_panda', '春茶别都喝光，给面包房留一壶。', '麦朵要的那壶，我拿竹叶封好了。'],
  npc_mole: ['npc_raccoon', '旧风车那颗铜钉，我从地板缝里找着啦。', '谢老石！这回能把钟修好啦。'],
  npc_panda: ['npc_deer', '山上看星冷，给你煮了竹叶茶。', '青团的茶，等第一颗星出来再开。'],
  npc_bamboorat: ['npc_squirrel', '你那只纸风筝，尾巴该再放长一寸。', '怪不得老转圈，我这就给它接一截！'],
  npc_fox: ['npc_seal', '昨晚那盏引航灯，是我给你留的。', '我看见了，多亏灯影，雾再浓也认得路。'],
  npc_hedgehog: ['npc_mole', '你的栗子掉进我背上的刺里啦。', '松果先尝一颗吧，剩下的我来捡。'],
  npc_raccoon: ['npc_egret', '旧铁盒里找到一只顶针，像是你的。', '就是它！谢谢铜铃，我找了好几天。'],
  npc_seal: ['npc_otter', '今儿水浅，船尾记得抬一抬。', '潮声眼睛真尖！我多解一圈缆绳。'],
  npc_deer: ['npc_hedgehog', '你晒松果的那块石头，晚上能看见北斗。', '我给星枝留一块干净地方坐。'],
  npc_squirrel: ['npc_bamboorat', '山坡上的风正好，带你的风筝来。', '追风一开口，我这把竹骨都坐不住了。'],
};

export function passNeighborMessage(save: SaveState, npc: NpcId, offer: boolean): string | null {
  const life = neighbors(save);
  const received = life.pendingMessages[npc] as NpcId | undefined;
  if (received) {
    delete life.pendingMessages[npc];
    life.delivered++;
    return errands[received][2];
  }
  if (!offer) return null;
  const [to, message] = errands[npc];
  life.pendingMessages[to] = npc;
  return `替我给${NPC_RESIDENTS_CATALOG[to].name}捎句话：「${message}」`;
}

function dayHash(day: string): number {
  let n = 17;
  for (const ch of day) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
  return n;
}

export function teaQuote(clock: BeijingClockParts) {
  const morning = clock.hour < 12;
  const opening = dayHash(clock.dayKey) % 21;
  const price = 5 + (morning ? opening : (opening + 1 + dayHash(clock.dayKey) % 19) % 21);
  return { price, session: morning ? '早市' : '晚市' };
}

export function tradeTea(save: SaveState, clock: BeijingClockParts, buy: boolean): string {
  const life = neighbors(save);
  const { price } = teaQuote(clock);
  if (buy && save.world.coins < price) return '喵币还不够买一饼。';
  if (!buy && life.teaCakes < 1) return '茶罐里还没有茶饼。';
  life.teaCakes += buy ? 1 : -1;
  save.world.coins += buy ? -price : price;
  return buy ? `鲜芽茶饼已入罐，花了 ${price} 喵币。` : `卖出一饼，收下 ${price} 喵币。`;
}

export function meteorForecast(day: string, weather: WeatherKind, preview: boolean): boolean {
  return preview || (weather === 'clear' && dayHash(day) % 3 === 0);
}

export function meteorVisible(clock: BeijingClockParts, weather: WeatherKind, preview: boolean): boolean {
  return meteorForecast(clock.dayKey, weather, preview) && (preview || clock.hour >= 19 || clock.hour < 5);
}

export function wishOnMeteor(save: SaveState, clock: BeijingClockParts, weather: WeatherKind, preview: boolean): boolean {
  const life = neighbors(save);
  if (life.wishDay >= clock.dayKey || !meteorVisible(clock, weather, preview)) return false;
  life.wishDay = clock.dayKey;
  life.wishes.push(clock.dayKey);
  return true;
}

export function collectStardust(save: SaveState, day: string): number {
  const life = neighbors(save);
  const mature = life.wishes.filter(d => d < day).length;
  life.wishes = life.wishes.filter(d => d >= day);
  life.stardust += mature;
  return mature;
}

const visitorLines: Record<NpcId,string> = {
  npc_otter: '要是放我船头，一定得先系根结实的绳。',
  npc_egret: '这颜色配一块素蓝布就很衬。',
  npc_rabbit: '我想给它烤一块一样形状的饼干。',
  npc_mole: '我给你找块平整的石头当底座吧。',
  npc_panda: '端着茶慢慢看，越看越有味道。',
  npc_bamboorat: '给我一根竹条，我能替它编个托架。',
  npc_fox: '等我点起灯，它的影子也一定好看。',
  npc_hedgehog: '我给它垫几片松针，冬天也暖和。',
  npc_raccoon: '这得留着，许多年以后就是宝贝啦。',
  npc_seal: '像一段捎上岸的故事，我记住啦。',
  npc_deer: '这里刚好接得到窗外的星光。',
  npc_squirrel: '我从门口就看见了，摆得真精神！',
};

export function visitorReview(npc: NpcId, piece: DisplayPiece): string {
  return `「${piece.name}」！${visitorLines[npc]}`;
}
