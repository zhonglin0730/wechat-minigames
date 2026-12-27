import type { CatId } from './types.ts';

export const roomPropActions = [
  ['room-curtain','room-plant','room-basket','room-chime'],
  ['room-pencil','room-blossom','room-spool','room-lamp'],
  ['room-pad','room-rug','room-yarn','room-nest'],
  ['room-mint','room-water','room-fern','room-trellis'],
  ['room-mat','room-tea','room-cake','room-glow'],
  ['room-star','room-moon','room-blanket','room-lights']
] as const;
export type MemoryAction = typeof roomPropActions[number][number];
// at 只记录新路线的来源。0 表示在猫屋相遇，缺省的已亮格保留原版动作、文字和通关凭据。
type Entry = { readyMask: number; savedMask: number; at?: Record<number,number> };
export type Memories = Partial<Record<CatId, Entry>>;
export interface MemoryRoute {
  levelId: string; level: number; title: string; caption: string; action: MemoryAction; chapter: number; home: boolean;
}
function route(level: number, action: MemoryAction, title: string, caption: string, home=false): MemoryRoute {
  return { levelId: level <= 72 ? String(level) : `journey-${level - 72}`, level, action, title, caption, home,
    chapter: roomPropActions.findIndex(row => row.some(id => id === action)) };
}
export const classicRoutes: readonly (readonly MemoryRoute[])[] = [
  [route(4,'room-curtain','第一束光','阳光落在小橘身边，窗台暖了起来。'),route(9,'room-basket','睡个好觉','小橘窝在睡篮里，陪你歇一会儿。'),route(24,'room-lamp','留一盏灯','灯亮了，小橘还想陪你坐一会儿。')],
  [route(12,'room-chime','风里的叮当','花花抬起头，追着风铃的声音。'),route(35,'room-plant','花叶问好','花花凑近叶尖，轻轻嗅了嗅。'),route(50,'room-curtain','窗边午后','阳光铺进来，花花陪你度过窗边午后。')],
  [route(25,'room-lamp','灯下金眼睛','暖灯照亮墨墨圆圆的眼睛。'),route(48,'room-basket','藏好小尾巴','墨墨窝在睡篮里，找到安静的角落。'),route(67,'room-chime','听见星光','风铃轻响，墨墨抬头望向声音来处。')],
  [route(60,'room-pencil','爪尖小画家','阿狸拨了拨笔，留下轻轻的敲击声。'),route(76,'room-curtain','再看窗外','阿狸迎着阳光，认真看向窗外。'),route(84,'room-chime','追一阵风','阿狸仰头看风铃，听风吹过窗边。')],
  [route(80,'room-basket','圆圆一团','团团窝在篮里，这里刚好装得下它。'),route(88,'room-plant','叶尖的朋友','团团凑近花盆，闻了闻叶子的气味。'),route(96,'room-lamp','暖灯等你','团团守在灯边，等你一起歇歇。')],
  [route(92,'room-plant','闻到春天','点点把鼻尖凑近花盆，闻到了叶香。'),route(100,'room-pencil','小小鼓点','点点拨动铅笔，敲出两声小鼓点。'),route(108,'room-chime','风铃点名','叮当一声，点点立刻抬起了头。')],
  [route(104,'room-pencil','笔尖探险','银豆伸出爪尖，试探着拨了拨笔。'),route(112,'room-lamp','银色晚安','灯光落在银豆身上，夜晚也暖起来。'),route(120,'room-curtain','一窗晴天','窗帘拉开，银豆迎来一整窗晴天。')],
  [route(124,'room-curtain','软软的阳光','糯糯在窗边停下，让阳光落满后背。'),route(132,'room-basket','最软的角落','糯糯钻进篮里，找到了舒服的角落。'),route(140,'room-lamp','旅途的灯','最后一盏灯亮了，糯糯陪你慢慢回味。')],
];

function welcome(cat:number,level:number,slot=0):MemoryRoute {
  const {action,title,caption}=classicRoutes[cat][slot];
  return route(level,action,title,caption,true);
}
export const memoryRoutes: readonly (readonly MemoryRoute[])[] = [
  [{...classicRoutes[0][0],level:3,levelId:'3'},classicRoutes[0][1],route(15,'room-pencil','写给你的信','小橘拨了拨笔，信纸上多了两个点。')],
  [welcome(1,20),route(28,'room-pad','梅花印','花花踩过抱枕，留下了一朵小梅花。'),route(35,'room-yarn','线头在哪儿','毛线球滚回来，花花又扑了上去。')],
  [welcome(2,40),route(48,'room-trellis','躲猫猫','藤架下藏着一双金色的眼睛。'),route(56,'room-tea','一朵白云','墨墨望着茶杯，等一朵云飘起来。')],
  [welcome(3,60),route(67,'room-star','追星星','阿狸一伸爪，星星晃了半天。'),route(76,'room-spool','绕个圈','线轴转了一圈，阿狸的脑袋也跟着转。')],
  [welcome(4,80),route(88,'room-rug','伸个懒腰','团团伸直爪子，占了大半张地垫。'),route(96,'room-moon','弯弯的朋友','团团蹭了蹭月牙，眯起弯弯的眼睛。')],
  [welcome(5,100),route(108,'room-water','水珠跳舞','点点守在壶嘴边，数着一颗颗水珠。'),route(116,'room-nest','靠一会儿','点点往后一靠，正好陷进软垫里。')],
  [welcome(6,120),route(128,'room-glow','灯火里的影子','暖灯一亮，银豆的影子跟着长高了。'),route(136,'room-blanket','流星来信','银豆陪你在毯子上等来了一场流星雨。')],
  [welcome(7,140),welcome(7,140,1),route(140,'room-lights','一屋星光','纸灯次第亮起，糯糯也有了自己的家。',true)],
];

export function routesFor(memories:Memories | undefined,cat:CatId):readonly MemoryRoute[]{
  const entry=memories?.[cat];
  if(!entry)return memoryRoutes[cat];
  return memoryRoutes[cat].map((r,i)=>entry.readyMask & (1<<i) && entry.at?.[i]===undefined ? classicRoutes[cat][i] : r);
}
export function readyBits(memories:Memories | undefined,cat:CatId,cleared:number){
  return memoryRoutes[cat].reduce((mask,r,i)=>r.home && cleared>=r.level ? mask|(1<<i) : mask,memories?.[cat]?.readyMask??0);
}
export function earnMemory(memories: Memories | undefined, cat: CatId, levelId: string): Memories {
  const current=memories??{},entry=current[cat]??{readyMask:0,savedMask:0};
  const n=levelId.startsWith('journey-')?72+Number(levelId.slice(8)):Number(levelId);
  const routes=memoryRoutes[cat];
  const eligible=(r:MemoryRoute,i:number)=>!r.home && !(entry.readyMask&(1<<i)) && n>=r.level;
  let i=routes.findIndex((r,j)=>r.levelId===levelId && eligible(r,j));
  if(i<0)i=routes.findIndex(eligible);
  if(i<0 || n>140 || !Number.isInteger(n))return current;
  const next={...entry,readyMask:entry.readyMask|(1<<i)};
  const original=classicRoutes[cat][i];
  if(n!==original.level||routes[i].action!==original.action)next.at={...entry.at,[i]:n};
  return {...current,[cat]:next};
}
export function saveMemory(memories: Memories | undefined, cat: CatId, action: MemoryAction, cleared=0): Memories {
  const current=memories??{},entry=current[cat]??{readyMask:0,savedMask:0};
  const i=routesFor(current,cat).findIndex(r=>r.action===action);
  if(i<0)return current;
  const bit=1<<i;
  if(entry.savedMask&bit || !(readyBits(current,cat,cleared)&bit))return current;
  const next={...entry,readyMask:entry.readyMask|bit,savedMask:entry.savedMask|bit};
  if(!(entry.readyMask&bit))next.at={...entry.at,[i]:0};
  return {...current,[cat]:next};
}
export function lightLevel(room:number){return 78+12*room;}
export function countMemories(memories: Memories | undefined, cat?: CatId): number {
  const entries = cat === undefined ? Object.values(memories ?? {}) : [memories?.[cat]];
  return entries.reduce((sum, entry) => sum + [1, 2, 4].filter(bit => (entry?.savedMask ?? 0) & bit).length, 0);
}
