// 《喵村来信 · 商业验证版》八猫名册、六镇48张照片、24+12+8收藏目录与小院陈设
import type {
  BentoId,
  CatId,
  CharmId,
  DecorSlot,
  DestinationTownId,
  FriendId,
} from '../core/types.ts';

export interface CatProfile {
  id: CatId;
  name: string;
  headIndex: number;
  furHex: string;
  tagline: string;
  selectQuote: string;
  endingKeepsakeId: string;
}

export interface FullCatRosterEntry {
  id: CatId;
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
  maxChapters: 3 | 5;
  chapterTowns: DestinationTownId[];
}

export interface CatBondInstanceSpec {
  catId: Exclude<CatId, 'xiaoju'>;
  questTitle: string;
  encounterTownId: DestinationTownId;
  preferredCharmId: CharmId;
  guaranteedTownVisits: 1 | 2;
  rumorHint: string;
  act1Scene: string;
  act1Choices: [
    { id: string; label: string; reply: string },
    { id: string; label: string; reply: string }
  ];
  act2Intro: string;
  puzzleTheme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star';
  puzzleIndex: number;
  act3InviteText: string;
  keepsakeCaption: string;
}

export interface WorldTownMapSpec {
  id: DestinationTownId;
  name: string;
  residentLabel: string;
  friendId: FriendId;
  sceneryDesc: string;
  openInCurrentChapter: boolean;
  destinationId: DestinationTownId;
  photoCount: number;
  mapPos: { x: number; y: number };
}

export interface FriendMetaSpec {
  id: FriendId;
  name: string;
  townId: DestinationTownId;
  townName: string;
  firstGiftId: string;
  familiarGiftId: string;
  firstGiftName: string;
  familiarGiftName: string;
  minigameTheme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star' | null;
  minigameLabel: string;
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
  kind: 'regular' | 'friend_gift' | 'ending_keepsake';
  propAtlasIndex: number;
  tintHex?: string;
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
  sourceAsset:
    | 'riverbendDiorama'
    | 'mistsongDiorama'
    | 'wheatfieldDiorama'
    | 'bambooshadeDiorama'
    | 'breezeportDiorama'
    | 'starhillDiorama'
    | 'courtyardDiorama';
  cropNorm: { x: number; y: number; w: number; h: number };
}

export interface IllustrationSpec {
  id: string;
  title: string;
  kind: 'mainline' | 'visit' | 'ending';
  assetKey:
    | 'storyXiaojuSoup'
    | 'storyMomoPrints'
    | 'storyOtterVisit'
    | 'wheatfieldDiorama'
    | 'bambooshadeDiorama'
    | 'breezeportDiorama'
    | 'starhillDiorama'
    | 'mistsongDiorama'
    | 'riverbendDiorama';
  caption: string;
}

export const CONTENT_VERSION = 2;

export const FULL_CAT_ROSTER: FullCatRosterEntry[] = [
  {
    id: 'xiaoju',
    name: '小橘',
    headIndex: 0,
    chapterTitle: '寻味篇',
    coatTag: '圆胖橘白 · 贪嘴亲人',
    quote: '「风里飘来一阵热汤葱香，准是谁家正揭锅呢！」',
    backstory:
      '小橘至今记着刚搬来喵村那晚的接风热汤。今天清晨蹲在院墙根晒太阳时，它忽然从顺风口闻到一模一样的炖汤香气。背起空饭兜出门，先去村口打听渡船消息，再顺着河湾一路寻遍外镇厨房。',
    storyHook: '五章主线：河湾渡口 → 麦穗炉灶 → 竹影山茶 → 晚风海汤 → 星坡夜宴',
    wishText: '找寻村口飘来的那锅熟悉热饭香与八猫饭桌记忆',
    courtyardNote: '已收拾好小帆布饭兜，随时准备替你尝遍六镇的热汤与甜饼。',
    playable: true,
    furHex: '#dc7338',
    maxChapters: 5,
    chapterTowns: ['riverbend', 'wheatfield', 'bambooshade', 'breezeport', 'starhill'],
  },
  {
    id: 'huahua',
    name: '花花',
    headIndex: 1,
    chapterTitle: '绘路篇',
    coatTag: '三花女生 · 机灵有主见',
    quote: '「走过一回的路，画在纸上就不怕淋着雨。」',
    backstory:
      '外镇的路标总爱在起雾或落雨时绕远，爱操心的花花决定替喵村的伙伴们画一张好走的小路图。哪里木板会积水、哪户屋檐下能躲雨，它都要用炭笔在麻纸上一一记牢。',
    storyHook: '三章主线：麦穗风车近道 → 河湾潮汐渡口 → 竹影山溪抄纸捷径',
    wishText: '把周边六镇绕着走的近路全画成好读的手绘地图',
    courtyardNote: '正在廊下叠起新晾干的麻纸，准备带炭笔出门画近道图。',
    playable: true,
    furHex: '#d98a4a',
    maxChapters: 3,
    chapterTowns: ['wheatfield', 'riverbend', 'bambooshade'],
  },
  {
    id: 'momo',
    name: '墨墨',
    headIndex: 2,
    chapterTitle: '寻影篇',
    coatTag: '炭黑短毛 · 细心爱查旧影',
    quote: '「旧相纸边角露着半截影子，不像咱们院里的猫。」',
    backstory:
      '翻晒箱底那张老茶桌合影时，墨墨用爪尖放大了照片一角：木栏杆底端斜斜露出半截陌生的小尾巴，木柱上还刷着白漆。它把旧照片小心塞进邮差包，决定跨过六座小镇追查当年的合影故事。',
    storyHook: '五章主线：河湾木栏 → 雾松夜灯 → 竹影旧纸 → 晚风古匣 → 星坡合影',
    wishText: '查清老合影栏杆底下多出来的半截尾巴并补拍全村合照',
    courtyardNote: '爪边压着半张泛黄相纸，准备出门核对每座小镇的旧木痕迹。',
    playable: true,
    furHex: '#2f3237',
    maxChapters: 5,
    chapterTowns: ['riverbend', 'mistsong', 'bambooshade', 'breezeport', 'starhill'],
  },
  {
    id: 'ali',
    name: '阿狸',
    headIndex: 3,
    chapterTitle: '纸鸢篇',
    coatTag: '棕虎斑狸花 · 元气好动',
    quote: '「只要风刮上山坡，旧竹架也能再飞一回！」',
    backstory:
      '阿狸在仓库屋梁上翻出一张褪色的山谷风筝接力图。听说老一辈的动物邻居曾从镇子这头把纸鸢接力送到山坡那头，它背起轻竹尺出门寻竹寻纸，盼着把热闹接力重新办起来。',
    storyHook: '三章主线：竹影轻竹骨 → 麦穗韧风线 → 星坡山谷接力放飞',
    wishText: '找齐竹翼与轻竹架，重办山谷风筝接力',
    courtyardNote: '爪里攥着截竹哨纸鸢，风一吹就想往竹影镇与星坡跑。',
    playable: true,
    furHex: '#8d6546',
    maxChapters: 3,
    chapterTowns: ['bambooshade', 'wheatfield', 'starhill'],
  },
  {
    id: 'tuantuan',
    name: '团团',
    headIndex: 4,
    chapterTitle: '寻眠篇',
    coatTag: '蓝灰圆颊 · 软绵慢半拍',
    quote: '「晒得刚刚好的石头，能让人睡个整下午。」',
    backstory:
      '别看团团总是慢半拍，它对午睡这件事比谁都讲究：阳光不能晒眼睛、石板不能凉肚皮、风过檐角声音要刚好催眠。今天它拍拍圆鼓鼓的肚皮，决定去晚风港听着海浪试试软垫。',
    storyHook: '三章主线：晚风海草垫 → 雾松松子茶窑暖 → 星坡绒毯数星星',
    wishText: '挑遍六镇最晒太阳又不吵耳朵的午睡软垫',
    courtyardNote: '把干稻草垫卷好塞进背篓，正准备慢吞吞往码头海风走去。',
    playable: true,
    furHex: '#7e8690',
    maxChapters: 3,
    chapterTowns: ['breezeport', 'mistsong', 'starhill'],
  },
  {
    id: 'diandian',
    name: '点点',
    headIndex: 5,
    chapterTitle: '小报篇',
    coatTag: '奶油重点色 · 话多爱打听',
    quote: '「每只动物答话的语气不一样，都得原话抄下来！」',
    backstory:
      '小院信箱每天只收零星几行字，点点觉得远远不够：兔子面包师早晨几时生火、狐狸灯匠用什么胶粘灯纸、夜班邮差赶路穿什么靴子。它削尖了小铅笔，打算去雾松镇先采写第一版故事。',
    storyHook: '三章主线：雾松灯铺特稿 → 晚风海港旧闻 → 麦穗晨炉专访',
    wishText: '写一本记住所有居民答话的《喵村第一期小报》',
    courtyardNote: '把小铅笔与方格采访本挂在脖子上，随时准备记满一页。',
    playable: true,
    furHex: '#6c5242',
    maxChapters: 3,
    chapterTowns: ['mistsong', 'breezeport', 'wheatfield'],
  },
  {
    id: 'yindou',
    name: '银豆',
    headIndex: 6,
    chapterTitle: '归铃篇',
    coatTag: '银黑虎斑 · 认真守承诺',
    quote: '「盒底只留了半个磨坊印子，可主人一定还在等它。」',
    backstory:
      '整理旧物柜时，银豆捧出一只没有署名的木盒，里面静静躺着一枚声音清脆的旧铜风铃，盒盖内侧仅剩半道磨坊小麦印记。守信用的银豆决定顺着记号去麦穗镇和老水轮磨坊打听主人。',
    storyHook: '三章主线：麦穗磨坊刻痕 → 竹影老站纸单 → 晚风海港系铃归位',
    wishText: '寻回刻有磨坊旧地址的无名木风铃主人',
    courtyardNote: '把旧木盒包进深绿包袱布，准备认真一户户核对印记。',
    playable: true,
    furHex: '#93979a',
    maxChapters: 3,
    chapterTowns: ['wheatfield', 'bambooshade', 'breezeport'],
  },
  {
    id: 'nuonuo',
    name: '糯糯',
    headIndex: 7,
    chapterTitle: '织暖篇',
    coatTag: '长毛蓬松 · 温柔爱编织',
    quote: '「最后一针收完，我也鼓起勇气自己出趟远门。」',
    backstory:
      '平时总爱待在走廊暖光里的小白猫糯糯，最近用攒下的软毛线织一条厚实长围巾。尽管以前从未独自在外过夜，它仍决定鼓起勇气去星坡镇过夜，给看星星的鹿送上一抹毛线温暖。',
    storyHook: '三章主线：星坡夜宿围巾 → 雾松借光染线 → 河湾送暖渡船',
    wishText: '亲自带着织好的羊毛围巾独自远行过夜一次',
    courtyardNote: '把织了一半的浅杏长围巾绕在颈间，眼神温柔却很坚定。',
    playable: true,
    furHex: '#d7cab9',
    maxChapters: 3,
    chapterTowns: ['starhill', 'mistsong', 'riverbend'],
  },
];

const ENDING_KEEPSAKE_IDS: Record<CatId, string> = {
  xiaoju: 'ending_xiaoju_hearth',
  huahua: 'ending_huahua_atlas',
  momo: 'ending_momo_lantern',
  ali: 'ending_ali_kite',
  tuantuan: 'ending_tuantuan_cushion',
  diandian: 'ending_diandian_press',
  yindou: 'ending_yindou_bell',
  nuonuo: 'ending_nuonuo_scarf',
};

export const CAT_PROFILES: Record<CatId, CatProfile> = Object.fromEntries(
  FULL_CAT_ROSTER.map((entry) => [
    entry.id,
    {
      id: entry.id,
      name: entry.name,
      headIndex: entry.headIndex,
      furHex: entry.furHex,
      tagline: entry.coatTag,
      selectQuote: entry.quote,
      endingKeepsakeId: ENDING_KEEPSAKE_IDS[entry.id],
    },
  ])
) as Record<CatId, CatProfile>;

export const CAT_BOND_INSTANCES: Record<Exclude<CatId, 'xiaoju'>, CatBondInstanceSpec> = {
  huahua: {
    catId: 'huahua',
    questTitle: '麦穗岔口的绘路三花',
    encounterTownId: 'wheatfield',
    preferredCharmId: 'notebook',
    guaranteedTownVisits: 1,
    rumorHint: '传闻去【麦穗镇】常能碰见画近路草图的三花猫，若随身带上【小本子】会一眼认出它。',
    act1Scene: '风车石阶拐角蹲着一只三花猫，麻纸被磨坊水风吹卷起一角，炭笔差点滚进麦垛。',
    act1Choices: [
      {
        id: 'hold_paper',
        label: '帮它用石子压住麻纸角',
        reply: '花花呼地松了口气：「太及时了！再吹走一张我就得重画七十八步！」',
      },
      {
        id: 'lend_pencil',
        label: '递上备用小炭枝与干布',
        reply: '花花接过小布擦干露水：「好细心呀，你也常给小橘准备行囊吧？」',
      },
    ],
    act2Intro: '花花画好了新捷径，但还要赶回河湾帮水獭把装画卷的三个木筐稳稳码上小船。',
    puzzleTheme: 'riverbend_boat',
    puzzleIndex: 1,
    act3InviteText: '「我替喵村画了半本近路图，缺个安静晒干麻纸的地方。旅人小院檐下还空着吧？」',
    keepsakeCaption: '一起画过的第一张麦穗风车小路图，折成了袖珍护身折页。',
  },
  momo: {
    catId: 'momo',
    questTitle: '河湾木栏下的寻影黑猫',
    encounterTownId: 'riverbend',
    preferredCharmId: 'notebook',
    guaranteedTownVisits: 1,
    rumorHint: '传闻【河湾镇】木栏杆旁有只爱比对旧照片的黑猫，带【小本子】去渡口转转就能遇上。',
    act1Scene: '雨刚停下的河湾栈道边，炭黑小猫正趴在湿木板前，拿泛黄老相纸对着白漆栏杆发愣。',
    act1Choices: [
      {
        id: 'compare_rail',
        label: '蹲下来一起比对白漆位置',
        reply: '墨墨压低声音：「你看这半截小尾巴——它不是猫的，水边才没有这么小的爪印。」',
      },
      {
        id: 'dry_photo',
        label: '递过手帕隔开栈板水汽',
        reply: '墨墨小心地把相纸搁在干手帕上：「谢了，老相纸可经不起再沾水。」',
      },
    ],
    act2Intro: '水獭正好请路过的猫帮忙把几箱装相机配件的木箱码进货舱，墨墨需要你搭把手摆齐。',
    puzzleTheme: 'riverbend_boat',
    puzzleIndex: 0,
    act3InviteText: '「查清那道白漆只是个线头，往后要跨镇追线索的地方还多。能借你们小院洗相片吗？」',
    keepsakeCaption: '泛黄旧合影的角落，终于有了伴儿一起翻看。',
  },
  ali: {
    catId: 'ali',
    questTitle: '竹影桥头的纸鸢狸花',
    encounterTownId: 'bambooshade',
    preferredCharmId: 'kite',
    guaranteedTownVisits: 2,
    rumorHint: '传闻【竹影镇】青竹坡常传来脆响竹哨声，带【纸风筝】去试风（或到访 2 趟）定能遇见阿狸。',
    act1Scene: '青竹拱桥边一阵山风刮过，棕虎斑阿狸抱着两捆长竹骨在半坡直跳脚，风筝尾带缠上枝桠。',
    act1Choices: [
      {
        id: 'untie_tail',
        label: '一起慢手理顺红绸风筝尾',
        reply: '阿狸甩甩尾巴：「多亏有你！硬扯的话竹鼠刚抄的韧纸就撕破了！」',
      },
      {
        id: 'test_wind',
        label: '竖起指尖帮忙测山谷风向',
        reply: '阿狸眼睛亮亮的：「哈，你也懂看竹梢弯腰的方向！」',
      },
    ],
    act2Intro: '夜里竹林起雾，阿狸借道雾松镇回山前想帮狐狸 lamp 铺把三盏风向灯挂稳记准。',
    puzzleTheme: 'mistsong_lantern',
    puzzleIndex: 1,
    act3InviteText: '「旅人小院院门顺风极了！让我带着竹哨纸鸢去住下，以后天晴就邀大家放风筝！」',
    keepsakeCaption: '风一吹就呜呜响的小竹哨，拴在两个饭团袋子之间。',
  },
  tuantuan: {
    catId: 'tuantuan',
    questTitle: '晚风海沙上的寻眠蓝猫',
    encounterTownId: 'breezeport',
    preferredCharmId: 'umbrella',
    guaranteedTownVisits: 2,
    rumorHint: '传闻【晚风港】暖石摊上有只怕晒怕风的蓝灰团猫，带【小布伞】帮它遮阳（或到访 2 趟）便能相逢。',
    act1Scene: '码头白沙滩上，圆滚滚的蓝灰小猫缩在黄布摊角迷糊眯眼，正午海风把它的草垫卷去半边。',
    act1Choices: [
      {
        id: 'shade_sun',
        label: '撑开小布伞替它挡住刺眼反光',
        reply: '团团打了个甜甜的哈欠：「哇……这块光斑瞬间不扎眼皮了，好会挑角度……」',
      },
      {
        id: 'pat_cushion',
        label: '拍松海草垫铺进避风石坎',
        reply: '团团软绵绵贴上去试躺五秒：「嗯……是满分的午睡温度……」',
      },
    ],
    act2Intro: '睡饱了的团团答应帮看港小鹿对三轮星图找回迷路渔灯方向，就是眼神还有点迷糊，快帮它对对！',
    puzzleTheme: 'starhill_star',
    puzzleIndex: 0,
    act3InviteText: '「听说旅人小院有晒透暖阳的石毯，还不吵耳朵……我能把海草睡垫搬过去吗？」',
    keepsakeCaption: '暖烘烘晒过太阳的干稻草穗，塞进小院枕头角。',
  },
  diandian: {
    catId: 'diandian',
    questTitle: '雾松窑口的采风重点色',
    encounterTownId: 'mistsong',
    preferredCharmId: 'notebook',
    guaranteedTownVisits: 1,
    rumorHint: '传闻【雾松镇】窑口常见到叼铅笔采风的小猫，带【小本子】上山逛一趟就能碰面。',
    act1Scene: '半山腰陶窑暖烘烘的，奶油重点色小猫点点左爪举铅笔、右爪翻小本，纸页却被松风吹乱了序。',
    act1Choices: [
      {
        id: 'sort_pages',
        label: '按对话顺序替它夹好采风纸',
        reply: '点点眼睛弯成月牙：「太好了！狐狸用胶秘方和刺猬火候差一点就混页啦！」',
      },
      {
        id: 'dictate_note',
        label: '替它复述刚刚听见的窑工口音',
        reply: '点点唰唰记下三行：「连叹气的停顿都能原汁原味写进小报！」',
      },
    ],
    act2Intro: '采访完雾松灯铺前，狐狸请点点先记牢檐角刚挂上的新花灯序列写进特刊插画。',
    puzzleTheme: 'mistsong_lantern',
    puzzleIndex: 0,
    act3InviteText: '「旅人小院每天收这么多远方来信，正好用来当《喵村小报》编辑部！给我留张小桌吧？」',
    keepsakeCaption: '用半截软铅笔合写的《喵村号外》第 0 号草样。',
  },
  yindou: {
    catId: 'yindou',
    questTitle: '麦穗磨坊旁的守信银斑',
    encounterTownId: 'wheatfield',
    preferredCharmId: 'umbrella',
    guaranteedTownVisits: 2,
    rumorHint: '传闻【麦穗镇】水轮磨坊外常有抱着木盒打听主人的银虎斑，带【小布伞】护着木盒（或到访 2 趟）就会遇见。',
    act1Scene: '石磨坊台阶边飘着细雨，银黑虎斑银豆紧紧把一只老木盒护在胸前，正挨个向路过伙计展示刻痕。',
    act1Choices: [
      {
        id: 'shield_box',
        label: '拿小伞遮住木盒上的旧麦穗印',
        reply: '银豆郑重鞠了一躬：「不能让水珠晕掉半个麦穗轮印，谢谢你的细心。」',
      },
      {
        id: 'trace_mark',
        label: '细细看清木盒底的驿车记号',
        reply: '银豆振作起来：「我也觉得这铃铛和早年送过信的驿车有关！」',
      },
    ],
    act2Intro: '寻回铜铃线索后，银豆得先搭水獭的便船把几箱寄修旧木盒稳当运过河湾。',
    puzzleTheme: 'riverbend_boat',
    puzzleIndex: 2,
    act3InviteText: '「大家说这个铜风铃早年就属于旅人小院！让我带它回院里，替每位旅伴记清归期好不好？」',
    keepsakeCaption: '旧铜风铃轻轻晃了两声，像早就认得院门木柱。',
  },
  nuonuo: {
    catId: 'nuonuo',
    questTitle: '星坡灯下的织暖小白猫',
    encounterTownId: 'starhill',
    preferredCharmId: 'kite',
    guaranteedTownVisits: 2,
    rumorHint: '传闻【星坡镇】夜灯下常有捧着毛线围巾练习胆量的小白猫，带【纸风筝】去陪它玩（或到访 2 趟）即可相遇。',
    act1Scene: '星坡绿红老邮筒旁，长毛小白猫糯糯抱着半条鹅黄厚围巾缩成一团，山风一吹耳朵就抖一下。',
    act1Choices: [
      {
        id: 'wrap_scarf',
        label: '帮它把围巾末端轻轻绕好系紧',
        reply: '糯糯耳朵慢慢暖和下来：「嗯……风真的没有那么冷了，好像有点敢走夜路啦！」',
      },
      {
        id: 'fly_signal',
        label: '一起看远处亮起的暖黄灯柱',
        reply: '糯糯抿嘴微笑：「每一盏亮灯下面，都有朋友在等回信呢。」',
      },
    ],
    act2Intro: '离开观星露台前，小鹿邀糯糯一起对对今晚最亮的三组星群好记牢归途方向。',
    puzzleTheme: 'starhill_star',
    puzzleIndex: 2,
    act3InviteText: '「我织好了第一条足够两个人披的厚羊毛围巾！让我跟你回旅人小院过冬天吧？」',
    keepsakeCaption: '鹅黄毛线系着小小流苏结，在夜灯下蓬蓬软软。',
  },
};

export const WORLD_TOWNS_MAP: WorldTownMapSpec[] = [
  {
    id: 'riverbend',
    name: '河湾镇',
    residentLabel: '水獭船主 · 白鹭裁缝',
    friendId: 'otter',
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
    friendId: 'fox',
    sceneryDesc: '三层石阶伸进松林薄雾里，半山陶窑暖烘烘的，山腰屋檐悬满暖橘纸灯。',
    openInCurrentChapter: true,
    destinationId: 'mistsong',
    photoCount: 8,
    mapPos: { x: 0.21, y: 0.22 },
  },
  {
    id: 'wheatfield',
    name: '麦穗镇',
    residentLabel: '兔子面包师 · 鼹鼠磨坊师',
    friendId: 'rabbit',
    sceneryDesc: '木叶风车慢悠悠转在金黄麦田边，刚出炉的白饼香能顺着小路飘到村口。',
    openInCurrentChapter: true,
    destinationId: 'wheatfield',
    photoCount: 8,
    mapPos: { x: 0.78, y: 0.34 },
  },
  {
    id: 'bambooshade',
    name: '竹影镇',
    residentLabel: '熊猫茶师 · 竹鼠纸匠',
    friendId: 'bamboorat',
    sceneryDesc: '竹拱桥横过碧绿溪流，晒纸木架搭在风声里，茶寮灶上煮着竹叶青。',
    openInCurrentChapter: true,
    destinationId: 'bambooshade',
    photoCount: 8,
    mapPos: { x: 0.78, y: 0.54 },
  },
  {
    id: 'breezeport',
    name: '晚风港',
    residentLabel: '浣熊杂货主 · 海豹看塔人',
    friendId: 'raccoon',
    sceneryDesc: '礁石浅滩尽头亮着暖黄灯塔，旧货木摊摆满随潮汐漂来的小小旧物。',
    openInCurrentChapter: true,
    destinationId: 'breezeport',
    photoCount: 8,
    mapPos: { x: 0.76, y: 0.79 },
  },
  {
    id: 'starhill',
    name: '星坡镇',
    residentLabel: '鹿观星师 · 鼯鼠邮差',
    friendId: 'deer',
    sceneryDesc: '高坡尽头立着石砌观星风车屋和老木邮筒，傍晚能替旅人收寄跨夜书信。',
    openInCurrentChapter: true,
    destinationId: 'starhill',
    photoCount: 8,
    mapPos: { x: 0.61, y: 0.14 },
  },
];

export const FRIENDS_CATALOG: Record<FriendId, FriendMetaSpec> = {
  otter: {
    id: 'otter',
    name: '水獭船主',
    townId: 'riverbend',
    townName: '河湾镇',
    firstGiftId: 'gift_otter_paddle',
    familiarGiftId: 'gift_otter_boat',
    firstGiftName: '小木桨挂件',
    familiarGiftName: '手作小木船',
    minigameTheme: 'riverbend_boat',
    minigameLabel: '装好小船（4×4摆放）',
  },
  fox: {
    id: 'fox',
    name: '狐狸灯匠',
    townId: 'mistsong',
    townName: '雾松镇',
    firstGiftId: 'gift_fox_tassel',
    familiarGiftId: 'gift_fox_lamp',
    firstGiftName: '纸灯穗挂饰',
    familiarGiftName: '窗边小花灯',
    minigameTheme: 'mistsong_lantern',
    minigameLabel: '灯笼挂在哪（记忆）',
  },
  deer: {
    id: 'deer',
    name: '鹿观星师',
    townId: 'starhill',
    townName: '星坡镇',
    firstGiftId: 'gift_deer_patch',
    familiarGiftId: 'gift_deer_shade',
    firstGiftName: '星星贴片',
    familiarGiftName: '星图小灯罩',
    minigameTheme: 'starhill_star',
    minigameLabel: '星图对一对（观察）',
  },
  rabbit: {
    id: 'rabbit',
    name: '兔子面包师',
    townId: 'wheatfield',
    townName: '麦穗镇',
    firstGiftId: 'gift_rabbit_stamp',
    familiarGiftId: 'gift_rabbit_basket',
    firstGiftName: '麦穗面包印章',
    familiarGiftName: '窗台面包篮',
    minigameTheme: null,
    minigameLabel: '到访交友 · 送面包印章',
  },
  bamboorat: {
    id: 'bamboorat',
    name: '竹鼠纸匠',
    townId: 'bambooshade',
    townName: '竹影镇',
    firstGiftId: 'gift_bamboo_bookmark',
    familiarGiftId: 'gift_bamboo_papercut',
    firstGiftName: '纸叶书签',
    familiarGiftName: '小镇竹窗花',
    minigameTheme: null,
    minigameLabel: '到访交友 · 送纸叶书签',
  },
  raccoon: {
    id: 'raccoon',
    name: '浣熊杂货主',
    townId: 'breezeport',
    townName: '晚风港',
    firstGiftId: 'gift_raccoon_key',
    familiarGiftId: 'gift_raccoon_box',
    firstGiftName: '铜钥匙挂件',
    familiarGiftName: '修好旧物小匣',
    minigameTheme: null,
    minigameLabel: '到访交友 · 送铜钥匙挂件',
  },
};

export const BENTO_CATALOG: Record<BentoId, BentoSpec> = {
  sesame_riceball: {
    id: 'sesame_riceball',
    name: '芝麻饭团',
    craftIconIndex: 0,
    desc: '油纸包好的热饭团，免费常备',
    letterDetail: {
      xiaoju: '信纸折痕里掉出一粒炒香的白芝麻。',
      huahua: '吃剩的一角油纸刚好擦了擦木炭笔尖，画面一点没晕。',
      momo: '油纸折得方方正正，芝麻一粒没撒，吃完才翻开旧照片。',
      ali: '半路上边跑边嚼完两个大饭团，风里还飘着芝麻香。',
      tuantuan: '挑了一块晒温的圆石头坐着慢慢嚼，芝麻脆脆的真顺心。',
      diandian: '把白芝麻饭团搁在采访本边上，记完两页刚好看嘴叼走。',
      yindou: '工工整整拆开油纸先吃一半，留一半包好等午后。',
      nuonuo: '软糯米粒配香芝麻，小口小口暖着胃翻过山坡。',
    },
  },
  nori_riceball: {
    id: 'nori_riceball',
    name: '海苔饭团',
    craftIconIndex: 1,
    desc: '裹着脆海苔的饭团，免费常备',
    letterDetail: {
      xiaoju: '饭团掰成两半时，海苔还轻轻牵着两边。',
      huahua: '裹紧了脆海苔一点不沾爪，拿在手里正好指路画图。',
      momo: '海苔边角收得很齐，爪尖没沾一点米粒就开始比脚印了。',
      ali: '海苔咬起来咔哧响，跟风筝线轴卷动一个节奏。',
      tuantuan: '晒完太阳再咬一口脆海苔，困意反而香甜得很。',
      diandian: '边听居民搭话边咬脆海苔，对方笑我嘴角翘着黑边。',
      yindou: '包海苔的纸角我又照原样折回来装进了木盒边袋。',
      nuonuo: '捧着热海苔饭团暖暖爪心，独自出门心里安稳多了。',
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
      huahua: '「撑开伞把新画的麻纸盖住，山风再斜也没打湿半个墨点。」',
      momo: '「船一晃，伞尖在泥里点了个圆。我在旁边画了个记号，省得明天又来查它。」',
      ali: '「风太大不敢放纸鸢时，我就拿小伞骨当量尺，正正好好三巴掌长！」',
      tuantuan: '「伞柄搁在石头上支起小棚，正好挡住正午刺眼睛的那一线亮光。」',
      diandian: '「撑着伞和摊主对过两页笔记，伞檐底下说话最听得清！」',
      yindou: '「把无名木盒裹在伞布里头，一点潮气没沾上。」',
      nuonuo: '「新织的围巾藏在小伞下，毛线茸茸一点没潮。」',
    },
  },
  notebook: {
    id: 'notebook',
    name: '小本子',
    craftIconIndex: 3,
    desc: '随手记碗沿或绳粗，可重复带上',
    postscript: {
      xiaoju: '「船主教我画碗沿。画了两页，一页比一页盛得多。」',
      huahua: '「石阶几级、雨棚几步远，翻两页地图底稿就满当当了。」',
      momo: '「我在本子上描了缆绳的粗细。下回隔着照片，也有个东西可以比。」',
      ali: '「把每个风口朝向用箭头画在格子里，下回放纸鸢不用瞎试风！」',
      tuantuan: '「在本子背面按了个浅浅睡窝印，下次直接照这个软度挑垫子。」',
      diandian: '「一趟回来就记满六面原话！连兔子揉面的啪啪声我都标上了注音。」',
      yindou: '「把磨坊旧账柱上的刻痕原样临摹进小本子，回去对照一定能找到线索。」',
      nuonuo: '「记下了星坡夜宿听到的风声与织围巾剩下的针数。」',
    },
  },
  kite: {
    id: 'kite',
    name: '纸风筝',
    craftIconIndex: 4,
    desc: '带卷长线轴，可重复带上',
    postscript: {
      xiaoju: '「风筝搁在膝上挡住我的脸。船主端茶过来，先问它喝不喝。」',
      huahua: '「趁着午后高风放起来看了一眼岔路口，两座亭子的距离一目了然！」',
      momo: '「线轴在渡口滚了一圈。我顺着线收回来，起点还是自己脚边。」',
      ali: '「今天试了一趟风筝尾巴长度！山谷那阵上升气流稳得能托住两张纸！」',
      tuantuan: '「风筝尾巴挂在草地上随风摆，看着它晃啊晃我就迷迷糊糊打盹了。」',
      diandian: '「借风筝线帮竹鼠测晾纸架高低，换来一条独家的晒纸秘闻！」',
      yindou: '「风筝上的旧铜铃铛响了一声，镇上好几位老人扭头望过来。」',
      nuonuo: '「围巾流苏和风筝长尾并排挂在风里，轻轻摇得好像在挥爪。」',
    },
  },
};

// ==================== 24 件常规装饰（80x8 + 160x8 + 240x8 = 3,840 彩纸）+ 12 件朋友礼 + 2 件结局纪念 ====================

export const DECOR_CATALOG: DecorSpec[] = [
  // --- 80 彩纸档（8 件） ---
  { id: 'decor_photo_clip', name: '木夹底座', slot: 'desk', costPaper: 80, kind: 'regular', propAtlasIndex: 0, courtyardPos: { x: 0.545, y: 0.285 }, caption: '把带回家的风景照稳稳夹在木桌上，开门不怕风吹翻。' },
  { id: 'decor_reed_chime', name: '芦苇风铃', slot: 'casement', costPaper: 80, kind: 'regular', propAtlasIndex: 1, courtyardPos: { x: 0.58, y: 0.19 }, caption: '挂在木窗檐下，起风时有轻轻的干叶声。' },
  { id: 'decor_straw_mat', name: '稻草小圆垫', slot: 'corner', costPaper: 80, kind: 'regular', propAtlasIndex: 2, tintHex: '#dec88c', courtyardPos: { x: 0.30, y: 0.62 }, caption: '团团晒透的编织圆垫，躺上去暖烘烘不沾草屑。' },
  { id: 'decor_ribbon_flag', name: '麻布迎风旗', slot: 'gate', costPaper: 80, kind: 'regular', propAtlasIndex: 3, tintHex: '#e5a468', courtyardPos: { x: 0.58, y: 0.76 }, caption: '拴在篱笆门柱的布条小旗，远行归来老远就看得见。' },
  { id: 'decor_clay_tea_pot', name: '暖手粗陶壶', slot: 'desk', costPaper: 80, kind: 'regular', propAtlasIndex: 0, tintHex: '#b47452', courtyardPos: { x: 0.535, y: 0.29 }, caption: '装过热米茶的小陶壶，放在桌角刚好能捂爪。' },
  { id: 'decor_pinecone_string', name: '松果门帘串', slot: 'casement', costPaper: 80, kind: 'regular', propAtlasIndex: 1, tintHex: '#92724e', courtyardPos: { x: 0.59, y: 0.19 }, caption: '拿麻绳穿起七颗松果，垂在窗框边随风轻敲。' },
  { id: 'decor_daisy_pot', name: '雏菊瓦盆', slot: 'corner', costPaper: 80, kind: 'regular', propAtlasIndex: 2, tintHex: '#84a672', courtyardPos: { x: 0.31, y: 0.61 }, caption: '墙角旧瓦罐种着几枝白瓣野雏菊，晴天开得最精神。' },
  { id: 'decor_tin_mailbox_bell', name: '信箱小铜铃', slot: 'gate', costPaper: 80, kind: 'regular', propAtlasIndex: 3, tintHex: '#d4a652', courtyardPos: { x: 0.575, y: 0.755 }, caption: '寄信猫儿推门放信时，铃铛叮一声告诉家里人。' },

  // --- 160 彩纸档（8 件） ---
  { id: 'decor_moss_lantern', name: '青苔石灯', slot: 'corner', costPaper: 160, kind: 'regular', propAtlasIndex: 2, courtyardPos: { x: 0.30, y: 0.62 }, caption: '院角矮石灯，天黑后给晚归的猫留一团暖光。' },
  { id: 'decor_welcome_sign', name: '欢迎木牌', slot: 'gate', costPaper: 160, kind: 'regular', propAtlasIndex: 3, courtyardPos: { x: 0.58, y: 0.76 }, caption: '立在院门边的小木牌，外镇朋友老远就能认出旅人小院。' },
  { id: 'decor_check_cloth', name: '格纹亚麻桌布', slot: 'desk', costPaper: 160, kind: 'regular', propAtlasIndex: 0, tintHex: '#c8725a', courtyardPos: { x: 0.545, y: 0.285 }, caption: '红米格子铺上院中木桌，盛汤搁饭盆都像过节。' },
  { id: 'decor_bamboo_blind', name: '竹影半卷帘', slot: 'casement', costPaper: 160, kind: 'regular', propAtlasIndex: 1, tintHex: '#6c9c72', courtyardPos: { x: 0.58, y: 0.19 }, caption: '竹青细篾穿成的透气卷帘，挡正午日头正好。' },
  { id: 'decor_wheat_wreath', name: '金穗麦环', slot: 'casement', costPaper: 160, kind: 'regular', propAtlasIndex: 1, tintHex: '#dfb158', courtyardPos: { x: 0.585, y: 0.195 }, caption: '麦穗镇学着编的干麦穗圈，窗前一直散发晒太阳的气息。' },
  { id: 'decor_stone_birdbath', name: '苔石小水盆', slot: 'corner', costPaper: 160, kind: 'regular', propAtlasIndex: 2, tintHex: '#6a8e98', courtyardPos: { x: 0.295, y: 0.625 }, caption: '麻雀早晨常来喝一口水，水獭来访时正好试放小木船。' },
  { id: 'decor_linen_bench', name: '宽木迎客凳', slot: 'gate', costPaper: 160, kind: 'regular', propAtlasIndex: 3, tintHex: '#9d7652', courtyardPos: { x: 0.57, y: 0.76 }, caption: '院门前新锯的老松木长凳，八只猫坐一排也挤得下。' },
  { id: 'decor_brass_compass', name: '行囊黄铜罗盘', slot: 'desk', costPaper: 160, kind: 'regular', propAtlasIndex: 0, tintHex: '#c89b44', courtyardPos: { x: 0.55, y: 0.28 }, caption: '搁在桌边对照地图用，每趟出门前照一照风向。' },

  // --- 240 彩纸档（8 件） ---
  { id: 'decor_wool_cushion', name: '云朵针毡大坐垫', slot: 'corner', costPaper: 240, kind: 'regular', propAtlasIndex: 2, tintHex: '#efe2ce', courtyardPos: { x: 0.305, y: 0.618 }, caption: '攒了许多团软羊毛戳成的厚坐垫，冬天踩上去都热乎。' },
  { id: 'decor_star_curtain', name: '织星厚纱帘', slot: 'casement', costPaper: 240, kind: 'regular', propAtlasIndex: 1, tintHex: '#4f6d82', courtyardPos: { x: 0.58, y: 0.19 }, caption: '靛青绣银线的棉纱窗帘，傍晚一垂下来像拢住一片夜空。' },
  { id: 'decor_wooden_arch', name: '藤花木拱门', slot: 'gate', costPaper: 240, kind: 'regular', propAtlasIndex: 3, tintHex: '#7d9864', courtyardPos: { x: 0.58, y: 0.75 }, caption: '缠着常春藤与小铃花的松木院门，推门时满头清香。' },
  { id: 'decor_writing_box', name: '胡桃木写信匣', slot: 'desk', costPaper: 240, kind: 'regular', propAtlasIndex: 0, tintHex: '#6c4932', courtyardPos: { x: 0.545, y: 0.285 }, caption: '分格收着火漆、细竹笔与八张不同底色的手工回信纸。' },
  { id: 'decor_kite_rack', name: '竹哨风筝立架', slot: 'gate', costPaper: 240, kind: 'regular', propAtlasIndex: 3, tintHex: '#d8704a', courtyardPos: { x: 0.588, y: 0.756 }, caption: '门口顺风处立着的木架，阿狸的红尾巴纸鸢稳稳靠在上面。' },
  { id: 'decor_tea_stove', name: '廊下暖水泥炉', slot: 'corner', costPaper: 240, kind: 'regular', propAtlasIndex: 2, tintHex: '#c45b3e', courtyardPos: { x: 0.31, y: 0.62 }, caption: '永远温着一壶麦茶或清水的小火炉，晚归的猫第一口就暖透。' },
  { id: 'decor_wind_vane', name: '猫咪木风向标', slot: 'casement', costPaper: 240, kind: 'regular', propAtlasIndex: 1, tintHex: '#c98845', courtyardPos: { x: 0.58, y: 0.185 }, caption: '窗檐顶上随山风转动的小木猫风标，一眼分辨麦香从哪头来。' },
  { id: 'decor_picnic_table', name: '八猫团聚长餐桌', slot: 'desk', costPaper: 240, kind: 'regular', propAtlasIndex: 0, tintHex: '#a76d44', courtyardPos: { x: 0.545, y: 0.285 }, caption: '加宽厚实原木桌面，刚烤好的大圆面包与热汤足够摆满八只碗。' },

  // --- 12 件外镇朋友纪念品（免费里程碑） ---
  { id: 'gift_otter_paddle', name: '小木桨挂件', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, courtyardPos: { x: 0.79, y: 0.25 }, caption: '河湾船主削的。拇指搭上去的地方，比别处光一点。' },
  { id: 'gift_otter_boat', name: '手作小木船', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, courtyardPos: { x: 0.68, y: 0.31 }, caption: '水獭首次来喵村做客带来的原木小船，放进水盆也能浮。' },
  { id: 'gift_fox_tassel', name: '纸灯穗挂饰', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, tintHex: '#cf5336', courtyardPos: { x: 0.78, y: 0.26 }, caption: '狐狸灯匠编的正红流苏穗，挂在屋檐边像一小团跳动的炭火。' },
  { id: 'gift_fox_lamp', name: '窗边小花灯', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, tintHex: '#df9444', courtyardPos: { x: 0.68, y: 0.31 }, caption: '狐狸做客留下的细竹小花灯，透出绵软不刺眼的蜜橘光。' },
  { id: 'gift_deer_patch', name: '星星贴片', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, tintHex: '#507298', courtyardPos: { x: 0.79, y: 0.25 }, caption: '鹿观星师用银箔与蓝羊毛压出的五角小星章，白天也能隐约发亮。' },
  { id: 'gift_deer_shade', name: '星图小灯罩', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, tintHex: '#3f5a78', courtyardPos: { x: 0.68, y: 0.31 }, caption: '点亮后会在桌面洒出星群小光点的透光牛皮纸灯罩。' },
  { id: 'gift_rabbit_stamp', name: '麦穗面包印章', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, tintHex: '#d29a56', courtyardPos: { x: 0.79, y: 0.25 }, caption: '兔子面包师刻的橡木小印，盖在发面团上会现出一束饱满麦穗。' },
  { id: 'gift_rabbit_basket', name: '窗台面包篮', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, tintHex: '#caa06c', courtyardPos: { x: 0.68, y: 0.31 }, caption: '兔子来访带来满满一篮温热小麦卷与白麻衬布。' },
  { id: 'gift_bamboo_bookmark', name: '纸叶书签', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, tintHex: '#58825a', courtyardPos: { x: 0.79, y: 0.25 }, caption: '竹鼠纸匠将两片嫩竹叶压进浆里抄出的微透书签，沙沙响。' },
  { id: 'gift_bamboo_papercut', name: '小镇竹窗花', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, tintHex: '#70986c', courtyardPos: { x: 0.68, y: 0.31 }, caption: '镂刻着竹桥与茶寮剪影的朱红手剪窗花，贴在木窗上雅致极了。' },
  { id: 'gift_raccoon_key', name: '铜钥匙挂件', slot: 'wall', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 4, tintHex: '#9c7d4a', courtyardPos: { x: 0.79, y: 0.25 }, caption: '浣熊杂货主翻修旧匣后配的亮铜钥匙，拴着一截海水漂来的麻绳。' },
  { id: 'gift_raccoon_box', name: '修好旧物小匣', slot: 'keepsake', costPaper: 0, kind: 'friend_gift', propAtlasIndex: 5, tintHex: '#8d6442', courtyardPos: { x: 0.68, y: 0.31 }, caption: '卡榫丝滑合缝的小松木盒，打开能闻到淡淡海盐与雪松香。' },

  // --- 全八猫通关结局纪念物 ---
  { id: 'ending_xiaoju_hearth', name: '小院暖灶台（小橘结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#d8663a', courtyardPos: { x: 0.68, y: 0.31 }, caption: '集齐五镇汤底与烤饼后在院里搭起的小陶灶，八只猫围坐一圈喝完暖锅汤！' },
  { id: 'ending_huahua_atlas', name: '六镇手绘近路屏（花花结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#d89a56', courtyardPos: { x: 0.68, y: 0.31 }, caption: '花花把风车小道、渡口石阶与山溪近道汇成一套折纸手绘地图屏风。' },
  { id: 'ending_momo_lantern', name: '守夜暖风灯（墨墨结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#2f3d4c', courtyardPos: { x: 0.68, y: 0.31 }, caption: '老合影尾巴的主人带着新相机重拍全院合照，这盏夜灯替八猫留着最柔和的晚光。' },
  { id: 'ending_ali_kite', name: '长鸣竹哨大纸鸢（阿狸结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#b86842', courtyardPos: { x: 0.68, y: 0.31 }, caption: '飞跃竹林与星坡的山谷接力大纸鸢，收起来就挂在院廊最当风的位置。' },
  { id: 'ending_tuantuan_cushion', name: '听潮海草绒睡窝（团团结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#7d8fa0', courtyardPos: { x: 0.68, y: 0.31 }, caption: '挑遍港湾暖石与松炉火候才定下来的厚实午睡窝，阴天也软乎乎。' },
  { id: 'ending_diandian_press', name: '喵村小报木报架（点点结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#8d6646', courtyardPos: { x: 0.68, y: 0.31 }, caption: '整整齐齐摆着《喵村手写小报》全三镇合订本与居民亲笔爪印签名。' },
  { id: 'ending_yindou_bell', name: '老站长防雨铜风铃（银豆结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#a4905c', courtyardPos: { x: 0.68, y: 0.31 }, caption: '绕过三镇寻回归属记忆的老驿站铜铃，一有猫归家就会叮铃报喜。' },
  { id: 'ending_nuonuo_scarf', name: '星夜手织暖毛毯（糯糯结局礼）', slot: 'keepsake', costPaper: 0, kind: 'ending_keepsake', propAtlasIndex: 5, tintHex: '#e2d2b4', courtyardPos: { x: 0.68, y: 0.31 }, caption: '织进鹅黄羊毛与夜灯微光的厚毛毯，见证胆小糯糯勇敢独行归来。' },
];

export const PROLOGUE_PHOTO: PhotoSpec = {
  id: 'photo_prologue_gate',
  townId: 'courtyard_edge',
  landmark: '喵村口',
  title: '村口竹栏边',
  sceneDesc: '院门外石径晒着暖阳，空饭篮提手上搭着一块湿布。',
  backCaption: '「出门试走的第一张留念，从院门外望见远处镇子的屋顶了。」',
  sourceAsset: 'courtyardDiorama',
  cropNorm: { x: 0.35, y: 0.45, w: 0.58, h: 0.42 },
};

const CROP_GRID: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 0.04, y: 0.44, w: 0.44, h: 0.32 },
  { x: 0.52, y: 0.34, w: 0.44, h: 0.30 },
  { x: 0.54, y: 0.28, w: 0.44, h: 0.32 },
  { x: 0.20, y: 0.48, w: 0.52, h: 0.32 },
  { x: 0.04, y: 0.02, w: 0.48, h: 0.28 },
  { x: 0.14, y: 0.08, w: 0.46, h: 0.30 },
  { x: 0.02, y: 0.50, w: 0.40, h: 0.30 },
  { x: 0.50, y: 0.58, w: 0.48, h: 0.34 },
];

function buildTownPhotos(
  townId: DestinationTownId,
  prefix: string,
  sourceAsset: PhotoSpec['sourceAsset'],
  specs: Array<[string, string, string, string]>
): PhotoSpec[] {
  return specs.map(([landmark, title, sceneDesc, backCaption], i) => ({
    id: `${prefix}_photo_${i + 1}`,
    townId,
    landmark,
    title,
    sceneDesc,
    backCaption,
    sourceAsset,
    cropNorm: CROP_GRID[i % CROP_GRID.length],
  }));
}

// 1. 河湾镇 8 张（严格保留原有 id 与内容）
export const RIVERBEND_PHOTOS: PhotoSpec[] = [
  { id: 'rb_photo_1', townId: 'riverbend', landmark: '渡口', title: '半个绳圈', sceneDesc: '缆绳绕过木桩，一爪按在线圈的缺口里。', backCaption: '「船一靠岸，这个圈就少了半边。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[0] },
  { id: 'rb_photo_2', townId: 'riverbend', landmark: '渡口', title: '倒过来的筐', sceneDesc: '空鱼筐倒扣在岸上，猫前爪搭着筐边，看一碗热茶腾起雾气。', backCaption: '「这张桌子，早上还装着鱼呢。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[1] },
  { id: 'rb_photo_3', townId: 'riverbend', landmark: '雨棚', title: '接雨的桶', sceneDesc: '探头看檐下，水面的一圈涟漪刚碰到木边。', backCaption: '「棚顶漏一滴，它就圆一圈。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[2] },
  { id: 'rb_photo_4', townId: 'riverbend', landmark: '雨棚', title: '干着的半张栈板', sceneDesc: '木板一半被雨打湿，尾巴绕在干的那头。', backCaption: '「还有半个干座位。我把尾巴也挪进来了。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[3] },
  { id: 'rb_photo_5', townId: 'riverbend', landmark: '洗衣台', title: '缺了一格的白围裙', sceneDesc: '晾衣绳上挂着白布围裙，一线暖光落在绳缝里。', backCaption: '「裁缝收走一条围裙，我才看见对岸。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[4] },
  { id: 'rb_photo_6', townId: 'riverbend', landmark: '洗衣台', title: '岸边石径', sceneDesc: '小石子路通向河湾草坡，风吹得树团轻轻晃。', backCaption: '「风揭开一个角。我替她按了一会儿。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[5] },
  { id: 'rb_photo_7', townId: 'riverbend', landmark: '水位桩', title: '白漆线', sceneDesc: '蹲在栈边，河水正漫到木桩白绳印的下沿。', backCaption: '「刚才水在白线底下。等我坐好，它就碰到了。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[6] },
  { id: 'rb_photo_8', townId: 'riverbend', landmark: '水位桩', title: '两把尺', sceneDesc: '船边睡莲与水草斜在水面，叶尖和水痕在同一高度。', backCaption: '「船主在桩上画线，芦苇自己长了一把尺。」', sourceAsset: 'riverbendDiorama', cropNorm: CROP_GRID[7] },
];

// 2. 雾松镇 8 张（前 2 张保留原 ID ms_photo_1 / ms_photo_2）
export const MISTSONG_PHOTOS: PhotoSpec[] = buildTownPhotos('mistsong', 'ms', 'mistsongDiorama', [
  ['刺猬陶窑', '窑口松柴香', '圆拱红陶窑冒着白烟团，几只新泥杯排在草地上晾凉。', '「刚出窑的小杯子还烫爪，隔着半步最暖和。」'],
  ['狐狸灯铺', '檐下试新灯', '灯铺木檐下挂起一排暖橘灯笼，石阶染上一层金边。', '「天还没黑透，狐狸先把最边上那盏点亮了。」'],
  ['松林石阶', '三层白石级', '弯弯曲曲的石阶踩着微湿青苔，松针铺了薄薄一层。', '「数过三十二级石板才听见山上的打铁叮当声。」'],
  ['林间小路', '雾气漫松尖', '午前松枝间的银色薄雾散了半层，露出木篱笆角。', '「雾散那一刻，刚好闻到红陶窑烤松木的味道。」'],
  ['刺猬陶窑', '凉坯长木架', '一排湿润灰泥碗倒扣在长板上，边沿画着细线。', '「刺猬说每只泥碗底都要留爪印大小的气孔。」'],
  ['狐狸灯铺', '糊好纸灯罩', '窗台上摆满半干的竹骨架与剪碎的各色窗花纸。', '「狐狸一边糊灯一边问，想要条纹还是红梅。」'],
  ['松林石阶', '拐角暖光柱', '青苔满布的石墩顶端搁着一盏试亮的方灯笼。', '「傍晚下山也不怕看不见脚下的石头。」'],
  ['林间小路', '落满松果的小径', '小径旁堆了半筐新捡来的干松果和青绿小灌木。', '「踩上去喀嚓响，是森林给来客打的拍子。」'],
]);

// 3. 麦穗镇 8 张
export const WHEATFIELD_PHOTOS: PhotoSpec[] = buildTownPhotos('wheatfield', 'wf', 'wheatfieldDiorama', [
  ['面包窑', '出炉第一笼', '红砖弧形烤窑里火苗跳动，长木桌上铺满金黄脆皮圆面包。', '「兔子还没拉开窑门，甜面香就撞了我一鼻子。」'],
  ['面包窑', '撒满面粉的围裙角', '两袋粗麻面粉靠在烤炉旁，桌上搁着小小木擀面杖。', '「爪尖不小心沾了一点白面粉，像刚踩过初雪。」'],
  ['金色麦田', '午后麦浪波', '风吹过齐腰高毛茸茸的麦穗海，掀起金灿灿的细浪。', '「蹲进去只露两只耳朵尖，风声沙沙像唱催眠歌。」'],
  ['金色麦田', '扎成捆的新麦', '路边刚收拢的几大捆麦草戴着麻绳蝴蝶结。', '「太阳晒透的麦杆味道，闻起来比饼干还暖。」'],
  ['老木风车', '慢转的风车翼', '白帆木框大风翼顺风转半圈停半拍，檐前挂着小稻穗。', '「抬头数翅膀转一圈的时间，刚好吃掉半块小饼。」'],
  ['水轮磨坊', '水花飞溅的木水轮', '溪水打在橡木水轮叶片上溅出洁白小水花，磨房窗口亮灯。', '「鼹鼠在里面把麦粉一瓢一瓢筛进白布口袋。」'],
  ['石拱小桥', '小溪旁石径', '圆滚滚石拱桥跨过浅蓝麦田小溪，桥边开着野雏菊。', '「站在桥心刚好一头能闻饼香，一头听水轮吱呀。」'],
  ['水轮磨坊', '磨坊木门旧印记', '深棕色橡木门槛旁边刻着一颗小小的旧铜风铃图样。', '「银豆找了这么久的记号，说不定就和这块木板有关。」'],
]);

// 4. 竹影镇 8 张
export const BAMBOOSHADE_PHOTOS: PhotoSpec[] = buildTownPhotos('bambooshade', 'bs', 'bambooshadeDiorama', [
  ['竹拱桥', '青竹拱桥心', '细竹一根挨一根扎成的弯弯竹拱桥，踩上去微微弹。', '「站在桥顶往下看，绿溪水里的鹅卵石一颗比一颗圆。」'],
  ['竹拱桥', '溪水映竹叶', '溪水亮晶晶流动着，水面上浮过几片窄窄的鲜绿竹叶。', '「叶子打了个旋卡在石缝里，像一条绿色的小舟。」'],
  ['竹林茶寮', '泥炉煮竹叶青', '竹棚下小红泥炉热腾腾冒白气，旁边一排温热粗陶茶碗。', '「熊猫慢慢倾着壶嘴，屋檐上的风铃刚好叮当响了一下。」'],
  ['竹林茶寮', '垂帘午后光', '苇席帘子卷起半边，斜阳光束刚好落在方桌一角。', '「在这里打一个盹，醒来茶水都刚好温成适口温度。」'],
  ['晒纸架', '阳光里的手工纸', '木架上挂起整整齐齐六张米白手工竹纸，透出纤细植物纹理。', '「风吹过晒纸架时会发出清脆的沙沙声，像整片林子在翻书。」'],
  ['晒纸架', '晾纸小木凳', '竹鼠裁纸用的矮木凳旁边放着压纸的圆光滑小河石。', '「竹鼠给我摸了一张刚揭下来的毛边纸，软得像羊毛布。」'],
  ['山涧浅溪', '山坡竹林深径', '翠竹铺过青石台阶一路向上，远山只露出一层淡绿影子。', '「每阶竹影错落摆着，阿狸说这里的轻竹最适合扎风筝骨。」'],
  ['山涧浅溪', '石畔苔球', '圆石头戴着绒绒绿苔帽，像一群埋头喝溪水的小刺猬。', '「小心翼翼踩过湿滑绿苔石，爪垫却清凉凉一点不脏。」'],
]);

// 5. 晚风港 8 张
export const BREEZEPORT_PHOTOS: PhotoSpec[] = buildTownPhotos('breezeport', 'bp', 'breezeportDiorama', [
  ['海角灯塔', '红白灯塔微光', '山岩上红白条纹灯塔发出蜜糖般透亮的光，照着石径。', '「海豹刚擦亮玻璃灯罩，第一束光就落在了浪尖上。」'],
  ['海角灯塔', '守塔人石小屋', '灯塔下橘红屋瓦的小石屋烟囱冒起一缕淡灰白烟。', '「海风虽然咸湿，推门进去却全是干松木烤饼暖味。」'],
  ['木栈码头', '长栈与系绳缆桩', '粗木桩上绕了好几圈厚麻绳，尽头悬着一盏防风圆灯。', '「蹲在栈板最前端吹吹晚风，连胡须都沾上一点水汽。」'],
  ['木栈码头', '随浪轻晃小木船', '浅青海水里系着一条安静的尖头手划木船。', '「水波拍一下船帮啪嗒响，像团团下午打呼噜的节拍。」'],
  ['旧货木摊', '铜铃与玻璃瓶', '暖黄帆布小棚底下整齐排满小铜钟、浅蓝瓶子与粗麻卷。', '「浣熊一边擦铜铃一边算旧账，说件件都有老主人的名字。」'],
  ['旧货木摊', '麻绳与旧航图', '木柜角落压着泛黄卷边的旧航海简图和铜扣。', '「凑近嗅了嗅，老旧货物竟带一点雨林和晒干贝壳味。」'],
  ['礁石浅滩', '夕阳碎在海滩波纹里', '橘金晚霞铺到浅海圆卵石上，浪花像柔白绒毛轻轻摊开。', '「踩在晒过一天的干砾石上，温温软软刚好歇爪。」'],
  ['礁石浅滩', '退潮小水洼', '礁石坑里盛着一小洼清凉海水，里头躲着一粒小贝壳。', '「对着水洼照了一张自己的影子，原来耳朵被海风吹斜了。」'],
]);

// 6. 星坡镇 8 张
export const STARHILL_PHOTOS: PhotoSpec[] = buildTownPhotos('starhill', 'sh', 'starhillDiorama', [
  ['观星台', '青铜圆顶望远镜', '坡顶古铜屋顶裂开一道窄窗，亮黄铜望远镜探向夜空。', '「鹿观星师让我踮起爪尖看了一眼，里面亮着五颗排成勺的星！」'],
  ['观星台', '二层木露台暖灯', '观星塔二层围着整圈红松木护栏，窗口漏出蜂蜜色柔光。', '「趴在木栏上看山下亮灯的人家，像一群落到草坡上的萤火虫。」'],
  ['星坡风车', '石头小风车与台阶', '风车底座是用大小不一的毛毡圆石砌成的，风叶微微晃。', '「石阶一步一步绕到半山，比想象中好走得多。」'],
  ['星坡风车', '窗内暖橘方格光', '草坡腰部两幢石屋点起所有暖灯，暮色蓝衬得房子像糖果盒。', '「顺着楼梯往下闻，谁家又在熬晚安小米粥。」'],
  ['山坡邮站', '绿红老木邮筒', '路边立着刷漆木质老邮筒，旁边就是亮着橙光的小路灯。', '「把白天写完的短笺投进去时，木门板发出沉稳一响。」'],
  ['山坡邮站', '鼯鼠赶夜路门牌', '邮筒旁细木篱笆挂着方便夜邮差认门的荧光小木牌。', '「半夜邮差滑翔掠过头顶时，带下两片松针落在我帽子上。」'],
  ['夜宿石径', '蓝暮中的弯弯小路', '深蓝色傍晚天幕下，鹅卵石小路在绿坡草丛间蜿蜒成带。', '「月亮还没完全升起来，路灯已经够我看清回小院的路。」'],
  ['夜宿石径', '露营野菊与青松', '山坡暗影下的一小撮鹅黄野花还顶着露水没闭上花瓣。', '「糯糯围着厚围巾坐在这里听完一阵风，才慢慢回小屋睡。」'],
]);

export const TOWN_PHOTOS_BY_ID: Record<DestinationTownId, PhotoSpec[]> = {
  riverbend: RIVERBEND_PHOTOS,
  mistsong: MISTSONG_PHOTOS,
  wheatfield: WHEATFIELD_PHOTOS,
  bambooshade: BAMBOOSHADE_PHOTOS,
  breezeport: BREEZEPORT_PHOTOS,
  starhill: STARHILL_PHOTOS,
};

export const ALL_PHOTOS: Record<string, PhotoSpec> = Object.fromEntries(
  [
    PROLOGUE_PHOTO,
    ...RIVERBEND_PHOTOS,
    ...MISTSONG_PHOTOS,
    ...WHEATFIELD_PHOTOS,
    ...BAMBOOSHADE_PHOTOS,
    ...BREEZEPORT_PHOTOS,
    ...STARHILL_PHOTOS,
  ].map((p) => [p.id, p])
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
    title: '喵村的第一条船（水獭来访）',
    kind: 'visit',
    assetKey: 'storyOtterVisit',
    caption: '喵村的第一条船，从桌子这头开到那头。',
  },
  illust_fox_visit: {
    id: 'illust_fox_visit',
    title: '檐下点亮的纸花灯（狐狸来访）',
    kind: 'visit',
    assetKey: 'mistsongDiorama',
    caption: '狐狸灯匠把细竹小灯挂进小院窗口，替晚归的猫亮一束暖橘灯影。',
  },
  illust_deer_visit: {
    id: 'illust_deer_visit',
    title: '院心亮起的星图灯罩（鹿来访）',
    kind: 'visit',
    assetKey: 'starhillDiorama',
    caption: '夜色降下时点亮透光星图，院子草地上像落满一小片星座光斑。',
  },
  illust_rabbit_visit: {
    id: 'illust_rabbit_visit',
    title: '晒满阳的面包木篮（兔子来访）',
    kind: 'visit',
    assetKey: 'wheatfieldDiorama',
    caption: '刚出炉的小麦餐包堆满竹篮，整座喵村石径都是甜烘烘麦香。',
  },
  illust_bamboorat_visit: {
    id: 'illust_bamboorat_visit',
    title: '贴上木窗的小镇窗花（竹鼠来访）',
    kind: 'visit',
    assetKey: 'bambooshadeDiorama',
    caption: '竹鼠把亲手剪的红竹桥窗花贴在小院木格窗上，透光里都是山风影。',
  },
  illust_raccoon_visit: {
    id: 'illust_raccoon_visit',
    title: '打开会闻海风的旧物匣（浣熊来访）',
    kind: 'visit',
    assetKey: 'breezeportDiorama',
    caption: '修好的小松木匣放在桌角，八猫轮流凑近闻了闻远方的海风味。',
  },
  illust_xiaoju_ending: {
    id: 'illust_xiaoju_ending',
    title: '小橘圆满 · 八猫围炉热汤晚宴',
    kind: 'ending',
    assetKey: 'storyXiaojuSoup',
    caption: '聚齐六镇食材与麦穗热饼，小院支起暖灶台，八只猫终于坐满一张饭桌！',
  },
  illust_momo_ending: {
    id: 'illust_momo_ending',
    title: '墨墨圆满 · 经同意的新合院晚照',
    kind: 'ending',
    assetKey: 'storyMomoPrints',
    caption: '查清老照片栏杆旁的小影子主人，大伙在守夜暖风灯下又拍了一张新全家福。',
  },
};
