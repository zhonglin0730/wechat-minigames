// 《喵村来信 · 河湾体验小样》物品、相册与装饰目录
import type { BentoId, CatId, CharmId, DecorSlot, DestinationTownId } from '../core/types.ts';

export interface CatProfile {
  id: CatId;
  name: string;
  headIndex: number;
  tagline: string;
  selectQuote: string;
  furHex: string;
}

export interface FullCatRosterEntry {
  id: string;
  name: string;
  headIndex: number;
  chapterTitle: string;
  coatTag: string;
  quote: string;
  backstory: string;
  storyHook: string;
  wishText: string;
  courtyardNote: string;
  playable: boolean;
  furHex: string;
}

export interface WorldTownMapSpec {
  id: string;
  name: string;
  residentLabel: string;
  sceneryDesc: string;
  openInCurrentChapter: boolean;
  destinationId?: DestinationTownId;
  photoCount?: number;
  mapPos: { x: number; y: number };
}

export interface BentoSpec {
  id: BentoId;
  name: string;
  craftIconIndex: number;
  desc: string;
  letterDetail: Record<CatId, string>;
}

export interface CharmSpec {
  id: CharmId;
  name: string;
  craftIconIndex: number;
  desc: string;
  postscript: Record<CatId, string>;
}

export interface DecorSpec {
  id: string;
  name: string;
  slot: DecorSlot;
  costPaper: number;
  kind: 'regular' | 'friend_gift';
  propAtlasIndex: number;
  courtyardPos: { x: number; y: number };
  caption: string;
}

export interface PhotoSpec {
  id: string;
  townId: DestinationTownId | 'courtyard_edge';
  landmark: string;
  title: string;
  sceneDesc: string;
  backCaption: string;
  sourceAsset: 'riverbendDiorama' | 'mistsongDiorama' | 'courtyardDiorama';
  cropNorm: { x: number; y: number; w: number; h: number };
}

export interface IllustrationSpec {
  id: string;
  title: string;
  kind: 'mainline' | 'visit';
  assetKey: 'storyXiaojuSoup' | 'storyMomoPrints' | 'storyOtterVisit';
  caption: string;
}

export const CONTENT_VERSION = 1;

export const CAT_PROFILES: Record<CatId, CatProfile> = {
  xiaoju: {
    id: 'xiaoju',
    name: '小橘',
    headIndex: 0,
    tagline: '圆胖橘白 · 惦记熟悉的饭香',
    selectQuote: '「村口有股饭香。我出去闻闻，锅在哪家。」',
    furHex: '#dc7338',
  },
  momo: {
    id: 'momo',
    name: '墨墨',
    headIndex: 2,
    tagline: '修长炭黑 · 追查照片边上的影子',
    selectQuote: '「你看这张照片。栏杆底下，还有谁的尾巴？」',
    furHex: '#2f3237',
  },
};

export const FULL_CAT_ROSTER: FullCatRosterEntry[] = [
  {
    id: 'xiaoju',
    name: '小橘',
    headIndex: 0,
    chapterTitle: '寻味篇',
    coatTag: '圆胖橘白 · 贪嘴亲人',
    quote: '「风里飘来一阵热汤葱香，准是谁家正揭锅呢！」',
    backstory:
      '小橘至今记着刚搬来喵村那晚的接风热汤。今天清晨蹲在院墙根晒太阳时，它忽然从顺风口闻到一模一样的炖汤香气。背起空饭兜出门，先去村口打听渡船消息，再顺着河湾一路寻过去。',
    storyHook: '下一程：去村口打听热汤风向 → 河湾渡口水獭船主',
    wishText: '找寻村口飘来的那锅熟悉热饭香',
    courtyardNote: '已收拾好小帆布饭兜，随时可以出发去村口或河湾镇。',
    playable: true,
    furHex: '#dc7338',
  },
  {
    id: 'huahua',
    name: '花花',
    headIndex: 1,
    chapterTitle: '绘路篇',
    coatTag: '三花女生 · 机灵有主见',
    quote: '「走过一回的路，画在纸上就不怕淋着雨。」',
    backstory:
      '外镇的路标总爱在起雾或落雨时绕远，爱操心的花花决定替喵村的伙伴们画一张好走的小路图。哪里木板会积水、哪户屋檐下能躲雨，它都要用炭笔一一记牢。',
    storyHook: '院内近况：正在廊下晾着麻纸，替伙伴们先描几条近路草图',
    wishText: '把周边六镇绕着走的近路全画成手绘地图',
    courtyardNote: '正在廊下晒着麻纸，先替小橘和墨墨描了几条好走的渡口岔路。',
    playable: false,
    furHex: '#d98a4a',
  },
  {
    id: 'momo',
    name: '墨墨',
    headIndex: 2,
    chapterTitle: '寻影篇',
    coatTag: '炭黑短毛 · 细心爱查旧影',
    quote: '「旧相纸边角露着半截影子，不像咱们院里的猫。」',
    backstory:
      '翻晒箱底那张老茶桌合影时，墨墨用爪尖放大了照片一角：木栏杆底端斜斜露出半截陌生的小尾巴，木柱上还刷着白漆。它把旧照片小心塞进邮差包，准备先到村口核对栏杆，再去河湾渡口比对脚印。',
    storyHook: '下一程：去村口比对旧木栏杆 → 河湾渡口追查小脚印',
    wishText: '查清老合影栏杆底下多出来的半截尾巴',
    courtyardNote: '爪边压着半张泛黄相纸，准备出门对照渡口木栏杆的刻痕。',
    playable: true,
    furHex: '#2f3237',
  },
  {
    id: 'ali',
    name: '阿狸',
    headIndex: 3,
    chapterTitle: '纸鸢篇',
    coatTag: '棕虎斑狸花 · 元气好动',
    quote: '「只要风刮上山坡，旧竹架也能再飞一回！」',
    backstory:
      '阿狸在仓库屋梁上翻出一张褪色的山谷风筝接力图。听说老一辈的动物邻居曾从镇子这头把纸鸢接力送到山坡那头，它正四处打听轻竹和韧纸，盼着把热闹接力重新办起来。',
    storyHook: '院内近况：在竹篱外试飞一小截竹哨纸鸢，盼着早日重办接力',
    wishText: '找齐竹翼与轻竹架，重办山谷风筝接力',
    courtyardNote: '在竹篱外试着放一小截竹哨纸鸢，盼着早日再跑风筝接力。',
    playable: false,
    furHex: '#8d6546',
  },
  {
    id: 'tuantuan',
    name: '团团',
    headIndex: 4,
    chapterTitle: '寻眠篇',
    coatTag: '蓝灰圆颊 · 软绵慢半拍',
    quote: '「晒得刚刚好的石头，能让人睡个整下午。」',
    backstory:
      '别看团团总是慢半拍，它对午睡这件事比谁都讲究：阳光不能晒眼睛、石板不能凉肚皮、风过檐角声音要刚好催眠。等院子里的稻草垫晒透，它也要出门把六镇最舒服的歇脚垫挨个挑一遍。',
    storyHook: '院内近况：把晒暖的干稻草拍蓬松，安安静静替小院看门',
    wishText: '挑遍六镇最晒太阳又不吵耳朵的午睡软垫',
    courtyardNote: '把晒热的干稻草拍松，安安静静替留守的小院看门。',
    playable: false,
    furHex: '#7e8690',
  },
  {
    id: 'diandian',
    name: '点点',
    headIndex: 5,
    chapterTitle: '小报篇',
    coatTag: '奶油重点色 · 话多爱打听',
    quote: '「每只动物答话的语气不一样，都得原话抄下来！」',
    backstory:
      '小院信箱每天只收零星几行字，点点觉得远远不够：兔子面包师早晨几时生火、狐狸灯匠用什么胶粘灯纸、夜班邮差赶路穿什么靴子。它削尖了小铅笔，打算编一期给全村猫传阅的手写小报。',
    storyHook: '院内近况：抱着笔记本坐在门坎，记下经过小院的每声铃铛响',
    wishText: '写一本记住所有居民答话的《喵村第一期小报》',
    courtyardNote: '把小铅笔咬出了一排牙印，正记着今天院门前经过了几只麻雀。',
    playable: false,
    furHex: '#6c5242',
  },
  {
    id: 'yindou',
    name: '银豆',
    headIndex: 6,
    chapterTitle: '归铃篇',
    coatTag: '银黑虎斑 · 认真守承诺',
    quote: '「盒底只留了半个磨坊印子，可主人一定还在等它。」',
    backstory:
      '整理旧物柜时，银豆捧出一只没有署名的木盒，里面静静躺着一枚声音清脆的旧铜风铃，盒盖内侧仅剩半道褪色记号。守信用的银豆决定顺着记号一路拜访外镇，亲自把风铃还给当年的主人。',
    storyHook: '院内近况：把门边邮筒盖上的灰擦得干干净净，静静守候来信',
    wishText: '寻回刻有磨坊旧地址的无名木风铃主人',
    courtyardNote: '把门边信箱盖上的灰仔细擦了又擦，等着远方回信落进来。',
    playable: false,
    furHex: '#93979a',
  },
  {
    id: 'nuonuo',
    name: '糯糯',
    headIndex: 7,
    chapterTitle: '织暖篇',
    coatTag: '长毛蓬松 · 温柔爱编织',
    quote: '「最后一针收完，我也鼓起勇气自己出趟远门。」',
    backstory:
      '平时总爱待在走廊暖光里的小白猫糯糯，最近用攒下的软毛线偷偷织一条厚实长围巾。尽管以前从未独自在外过夜，它仍悄悄约好去外镇借染色、晒微风，直到把温暖完完整整带回喵村。',
    storyHook: '院内近况：坐在木廊下替围巾收紧最后一圈流苏',
    wishText: '亲自带着织好的羊毛围巾独自远行过夜一次',
    courtyardNote: '正在廊下顺着毛线轴慢慢收最后一针，准备挑个好天色启程。',
    playable: false,
    furHex: '#d7cab9',
  },
];

export const WORLD_TOWNS_MAP: WorldTownMapSpec[] = [
  {
    id: 'riverbend',
    name: '河湾镇',
    residentLabel: '水獭船主 · 白鹭裁缝',
    sceneryDesc: '旧木渡口、躲雨木棚、洗衣木栈与水标白漆桩，雨后渡口总温着一锅热汤。',
    openInCurrentChapter: true,
    destinationId: 'riverbend',
    photoCount: 8,
    mapPos: { x: 0.32, y: 0.49 },
  },
  {
    id: 'mistsong',
    name: '雾松镇',
    residentLabel: '刺猬陶匠 · 狐狸灯匠',
    sceneryDesc: '三层石阶伸进松林薄雾里，半山陶窑暖烘烘的，山腰屋檐悬满暖橘纸灯。',
    openInCurrentChapter: true,
    destinationId: 'mistsong',
    photoCount: 2,
    mapPos: { x: 0.21, y: 0.22 },
  },
  {
    id: 'wheatfield',
    name: '麦穗镇',
    residentLabel: '兔子面包师 · 鼹鼠磨坊师',
    sceneryDesc: '木叶风车慢悠悠转在金黄麦田边，刚出炉的白饼香能顺着小路飘到村口。',
    openInCurrentChapter: false,
    mapPos: { x: 0.80, y: 0.34 },
  },
  {
    id: 'bambooshade',
    name: '竹影镇',
    residentLabel: '熊猫茶师 · 竹鼠纸匠',
    sceneryDesc: '竹拱桥横过碧绿溪流，晒纸木架搭在风声里，茶寮灶上煮着竹叶青。',
    openInCurrentChapter: false,
    mapPos: { x: 0.82, y: 0.52 },
  },
  {
    id: 'breezeport',
    name: '晚风港',
    residentLabel: '浣熊杂货主 · 海豹看塔人',
    sceneryDesc: '礁石浅滩尽头亮着暖黄灯塔，旧货木摊摆满随潮汐漂来的小小旧物。',
    openInCurrentChapter: false,
    mapPos: { x: 0.85, y: 0.81 },
  },
  {
    id: 'starhill',
    name: '星坡镇',
    residentLabel: '鹿观星师 · 鼯鼠邮差',
    sceneryDesc: '高坡尽头立着石砌观星风车屋和老木邮筒，傍晚能替旅人收寄跨夜书信。',
    openInCurrentChapter: false,
    mapPos: { x: 0.63, y: 0.14 },
  },
];

export const BENTO_CATALOG: Record<BentoId, BentoSpec> = {
  sesame_riceball: {
    id: 'sesame_riceball',
    name: '芝麻饭团',
    craftIconIndex: 0,
    desc: '油纸包好的热饭团，免费常备',
    letterDetail: {
      xiaoju: '信纸折痕里掉出一粒炒香的白芝麻。',
      momo: '油纸折得方方正正，芝麻一粒没撒，吃完才翻开旧照片。',
    },
  },
  nori_riceball: {
    id: 'nori_riceball',
    name: '海苔饭团',
    craftIconIndex: 1,
    desc: '裹着脆海苔的饭团，免费常备',
    letterDetail: {
      xiaoju: '饭团掰成两半时，海苔还轻轻牵着两边。',
      momo: '海苔边角收得很齐，爪尖没沾一点米粒就开始比脚印了。',
    },
  },
};

export const CHARM_CATALOG: Record<CharmId, CharmSpec> = {
  umbrella: {
    id: 'umbrella',
    name: '小布伞',
    craftIconIndex: 2,
    desc: '雨后出行顺手，可重复带上',
    postscript: {
      xiaoju: '「伞一收，绑带刚好从饭盒提手里穿过去。回家能腾一只爪开门了。」',
      momo: '「船一晃，伞尖在泥里点了个圆。我在旁边画了个记号，省得明天又来查它。」',
    },
  },
  notebook: {
    id: 'notebook',
    name: '小本子',
    craftIconIndex: 3,
    desc: '随手记碗沿或绳粗，可重复带上',
    postscript: {
      xiaoju: '「船主教我画碗沿。画了两页，一页比一页盛得多。」',
      momo: '「我在本子上描了缆绳的粗细。下回隔着照片，也有个东西可以比。」',
    },
  },
  kite: {
    id: 'kite',
    name: '纸风筝',
    craftIconIndex: 4,
    desc: '带卷长线轴，可重复带上',
    postscript: {
      xiaoju: '「风筝搁在膝上挡住我的脸。船主端茶过来，先问它喝不喝。」',
      momo: '「线轴在渡口滚了一圈。我顺着线收回来，起点还是自己脚边。」',
    },
  },
};

export const DECOR_CATALOG: DecorSpec[] = [
  {
    id: 'decor_photo_clip',
    name: '木夹底座',
    slot: 'desk',
    costPaper: 80,
    kind: 'regular',
    propAtlasIndex: 0,
    courtyardPos: { x: 0.545, y: 0.285 },
    caption: '把带回家的风景照稳稳夹在木桌上，开门不怕风吹翻。',
  },
  {
    id: 'decor_reed_chime',
    name: '芦苇风铃',
    slot: 'casement',
    costPaper: 80,
    kind: 'regular',
    propAtlasIndex: 1,
    courtyardPos: { x: 0.58, y: 0.19 },
    caption: '挂在木窗檐下，起风时有轻轻的干叶声。',
  },
  {
    id: 'decor_moss_lantern',
    name: '青苔石灯',
    slot: 'corner',
    costPaper: 160,
    kind: 'regular',
    propAtlasIndex: 2,
    courtyardPos: { x: 0.30, y: 0.62 },
    caption: '院角矮石灯，天黑后给晚归的猫留一团暖光。',
  },
  {
    id: 'decor_welcome_sign',
    name: '欢迎木牌',
    slot: 'gate',
    costPaper: 160,
    kind: 'regular',
    propAtlasIndex: 3,
    courtyardPos: { x: 0.58, y: 0.76 },
    caption: '立在院门边的小木牌，外镇朋友老远就能认出旅人小院。',
  },
  {
    id: 'gift_otter_paddle',
    name: '小木桨挂件',
    slot: 'wall',
    costPaper: 0,
    kind: 'friend_gift',
    propAtlasIndex: 4,
    courtyardPos: { x: 0.79, y: 0.25 },
    caption: '河湾船主削的。拇指搭上去的地方，比别处光一点。',
  },
  {
    id: 'gift_otter_boat',
    name: '手作小木船',
    slot: 'keepsake',
    costPaper: 0,
    kind: 'friend_gift',
    propAtlasIndex: 5,
    courtyardPos: { x: 0.68, y: 0.31 },
    caption: '水獭首次来喵村做客带来的原木小船，放进水盆也能浮。',
  },
];

export const PROLOGUE_PHOTO: PhotoSpec = {
  id: 'photo_prologue_gate',
  townId: 'courtyard_edge',
  landmark: '喵村口',
  title: '村口竹栏边',
  sceneDesc: '院门外石径晒着暖阳，空饭篮提手上搭着一块湿布。',
  backCaption: '「出门试走的第一张留念，从院门外望见远处的河水了。」',
  sourceAsset: 'courtyardDiorama',
  cropNorm: { x: 0.35, y: 0.45, w: 0.58, h: 0.42 },
};

// 河湾镇 8 张共享普通照片池（完全对应 docs/riverbend-album.md）
export const RIVERBEND_PHOTOS: PhotoSpec[] = [
  {
    id: 'rb_photo_1',
    townId: 'riverbend',
    landmark: '渡口',
    title: '半个绳圈',
    sceneDesc: '缆绳绕过木桩，一爪按在线圈的缺口里。',
    backCaption: '「船一靠岸，这个圈就少了半边。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.04, y: 0.44, w: 0.44, h: 0.32 },
  },
  {
    id: 'rb_photo_2',
    townId: 'riverbend',
    landmark: '渡口',
    title: '倒过来的筐',
    sceneDesc: '空鱼筐倒扣在岸上，猫前爪搭着筐边，看一碗热茶腾起雾气。',
    backCaption: '「这张桌子，早上还装着鱼呢。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.52, y: 0.34, w: 0.44, h: 0.30 },
  },
  {
    id: 'rb_photo_3',
    townId: 'riverbend',
    landmark: '雨棚',
    title: '接雨的桶',
    sceneDesc: '探头看檐下，水面的一圈涟漪刚碰到木边。',
    backCaption: '「棚顶漏一滴，它就圆一圈。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.54, y: 0.28, w: 0.44, h: 0.32 },
  },
  {
    id: 'rb_photo_4',
    townId: 'riverbend',
    landmark: '雨棚',
    title: '干着的半张栈板',
    sceneDesc: '木板一半被雨打湿，尾巴绕在干的那头。',
    backCaption: '「还有半个干座位。我把尾巴也挪进来了。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.20, y: 0.48, w: 0.52, h: 0.32 },
  },
  {
    id: 'rb_photo_5',
    townId: 'riverbend',
    landmark: '洗衣台',
    title: '缺了一格的白围裙',
    sceneDesc: '晾衣绳上挂着白布围裙，一线暖光落在绳缝里。',
    backCaption: '「裁缝收走一条围裙，我才看见对岸。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.04, y: 0.02, w: 0.48, h: 0.28 },
  },
  {
    id: 'rb_photo_6',
    townId: 'riverbend',
    landmark: '洗衣台',
    title: '岸边石径',
    sceneDesc: '小石子路通向河湾草坡，风吹得树团轻轻晃。',
    backCaption: '「风揭开一个角。我替她按了一会儿。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.14, y: 0.08, w: 0.46, h: 0.30 },
  },
  {
    id: 'rb_photo_7',
    townId: 'riverbend',
    landmark: '水位桩',
    title: '白漆线',
    sceneDesc: '蹲在栈边，河水正漫到木桩白绳印的下沿。',
    backCaption: '「刚才水在白线底下。等我坐好，它就碰到了。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.02, y: 0.50, w: 0.40, h: 0.30 },
  },
  {
    id: 'rb_photo_8',
    townId: 'riverbend',
    landmark: '水位桩',
    title: '两把尺',
    sceneDesc: '船边睡莲与水草斜在水面，叶尖和水痕在同一高度。',
    backCaption: '「船主在桩上画线，芦苇自己长了一把尺。」',
    sourceAsset: 'riverbendDiorama',
    cropNorm: { x: 0.50, y: 0.58, w: 0.48, h: 0.34 },
  },
];

export const MISTSONG_PHOTOS: PhotoSpec[] = [
  {
    id: 'ms_photo_1',
    townId: 'mistsong',
    landmark: '刺猬陶窑',
    title: '窑口松柴香',
    sceneDesc: '圆拱红陶窑冒着白烟团，几只新泥杯排在草地上晾凉。',
    backCaption: '「刚出窑的小杯子还烫爪，隔着半步最暖和。」',
    sourceAsset: 'mistsongDiorama',
    cropNorm: { x: 0.04, y: 0.34, w: 0.54, h: 0.34 },
  },
  {
    id: 'ms_photo_2',
    townId: 'mistsong',
    landmark: '狐狸灯铺',
    title: '檐下试新灯',
    sceneDesc: '灯铺木檐下挂起一排暖橘灯笼，石阶染上一层金边。',
    backCaption: '「天还没黑透，狐狸先把最边上那盏点亮了。」',
    sourceAsset: 'mistsongDiorama',
    cropNorm: { x: 0.46, y: 0.14, w: 0.52, h: 0.36 },
  },
];

export const ALL_PHOTOS: Record<string, PhotoSpec> = Object.fromEntries(
  [PROLOGUE_PHOTO, ...RIVERBEND_PHOTOS, ...MISTSONG_PHOTOS].map((p) => [p.id, p])
);

export const ILLUSTRATIONS: Record<string, IllustrationSpec> = {
  illust_xiaoju_ch1: {
    id: 'illust_xiaoju_ch1',
    title: '小橘 · 渡口热汤与葱白',
    kind: 'mainline',
    assetKey: 'storyXiaojuSoup',
    caption: '饭团掰开分给水獭船主，热汤碗推过来时想起村口那股熟悉的葱香。',
  },
  illust_momo_ch1: {
    id: 'illust_momo_ch1',
    title: '墨墨 · 湿木板脚印与蓝角',
    kind: 'mainline',
    assetKey: 'storyMomoPrints',
    caption: '比墨墨更小的一串湿脚印通往栏杆底下，旧照片影子旁露出一个蓝布角。',
  },
  illust_otter_visit: {
    id: 'illust_otter_visit',
    title: '喵村的第一条船',
    kind: 'visit',
    assetKey: 'storyOtterVisit',
    caption: '喵村的第一条船，从桌子这头开到那头。',
  },
};
