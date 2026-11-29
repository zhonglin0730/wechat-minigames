// 《喵村来信 · 微缩开放箱庭版》世界目录：5大工具、20物产、19食谱、8主线、18支线、跑商配置与八猫绝活
// 纯 TS 数据与匹配函数，严格零 DOM / Canvas / wx API 引用
import type { CatId, DestinationTownId, MinigameTheme } from '../core/types.ts';

export type ToolId = 'fishing_rod' | 'umbrella' | 'lantern' | 'kite' | 'notebook';
export type ItemCategory = 'fish' | 'crop' | 'rare' | 'quest' | 'dish';

export interface ToolSpec {
  id: ToolId;
  name: string;
  badgeText: string;
  priceCoins: number;
  soldInTown: DestinationTownId | null;
  starterOwned: boolean;
  desc: string;
}

export interface ItemSpec {
  id: string;
  name: string;
  category: ItemCategory;
  staminaRestore: number;
  buyPrice: number;
  sellPrice: number;
  desc: string;
}

export interface RecipeSpec {
  id: string;
  dishId: string;
  name: string;
  ingredients: string[]; // 每项为需求食材 ID（支持重复，如两个鱼），自由无序匹配
  categoryHint: string;
  unlockNote: string;
}

export interface WeightedDrop {
  itemId: string;
  weight: number;
  minQty?: number;
  maxQty?: number;
}

export interface OpenTownConfig {
  townId: DestinationTownId;
  hasWaterFishing: boolean;
  fishingSpotName: string;
  gatherSpotName: string;
  secretSpot: {
    id: string;
    name: string;
    requiredTool: ToolId;
    missingToolTip: string;
    exploreText: string;
    drops: WeightedDrop[];
  };
  fishingPool: WeightedDrop[];
  gatherPool: WeightedDrop[];
  shopItems: Array<{ kind: 'tool'; id: ToolId } | { kind: 'item'; id: string }>;
  highDemandCategories: ItemCategory[];
  highDemandItemIds: string[];
}

export interface SideQuestSpec {
  id: string;
  townId: DestinationTownId;
  npcName: string;
  title: string;
  prompt: string;
  completeReply: string;
  requires: Array<{ itemId: string; qty: number }>;
  requireBridgeRepaired?: boolean;
  rewardCoins: number;
  rewardPaper: number;
  rewardSpecial?: 'upgrade_rod' | 'repair_bridge' | 'bag_plus_2' | 'unlock_lantern_gift';
  rewardSpecialLabel?: string;
}

export interface MainQuestStageSpec {
  id: string;
  stageNum: number;
  title: string;
  objectiveText: string;
  rewardCoins: number;
  rewardPaper: number;
}

export const TOOLS_CATALOG: Record<ToolId, ToolSpec> = {
  fishing_rod: {
    id: 'fishing_rod',
    name: '青竹钓竿',
    badgeText: '🎣',
    priceCoins: 0,
    soldInTown: null,
    starterOwned: true,
    desc: '在河湾、竹影溪流与晚风港看准浮标抛竿垂钓，还能打捞水底沉物。',
  },
  umbrella: {
    id: 'umbrella',
    name: '油布小伞',
    badgeText: '☂',
    priceCoins: 0,
    soldInTown: null,
    starterOwned: true,
    desc: '撑伞借风滑上麦穗风车高阁，或挡开水雾穿过晚风港潮汐洞穴。',
  },
  lantern: {
    id: 'lantern',
    name: '防风小灯笼',
    badgeText: '🏮',
    priceCoins: 90,
    soldInTown: 'mistsong',
    starterOwned: false,
    desc: '照亮雾松镇浓雾树洞采夜光松茸，还能探明古碑夜路暗角。',
  },
  kite: {
    id: 'kite',
    name: '竹哨纸风筝',
    badgeText: '🪁',
    priceCoins: 110,
    soldInTown: 'bambooshade',
    starterOwned: false,
    desc: '放飞风筝勾回河心木桩上的漂流瓶，或飞越竹影断涧采崖顶蜜桃。',
  },
  notebook: {
    id: 'notebook',
    name: '炭笔写生本',
    badgeText: '📒',
    priceCoins: 80,
    soldInTown: 'wheatfield',
    starterOwned: false,
    desc: '临摹老磨坊石刻与星坡古星象，是跑支线查悬案的随身法宝。',
  },
};

export const BAG_UPGRADE_TIERS: Array<{ capacity: number; priceCoins: number; soldInTown: DestinationTownId; title: string }> = [
  { capacity: 12, priceCoins: 120, soldInTown: 'riverbend', title: '加缝帆布夹层（容量升至 12 格）' },
  { capacity: 16, priceCoins: 240, soldInTown: 'breezeport', title: '加装双肩防水背篓（升至 16 格）' },
  { capacity: 20, priceCoins: 420, soldInTown: 'starhill', title: '大师邮差多格行囊（升至 20 格）' },
];

export const ITEMS_CATALOG: Record<string, ItemSpec> = {
  island_coral_melon: {id: 'island_coral_melon', name: '珊瑚纹蜜瓜', category: 'rare', staminaRestore: 6, buyPrice: 0, sellPrice: 106, desc: '海风晒出细密岛纹的蜜瓜，只有珊瑚岛的瓜藤才结。'},
  island_lotus_seed: {id: 'island_lotus_seed', name: '雨露碧莲蓬', category: 'rare', staminaRestore: 6, buyPrice: 0, sellPrice: 108, desc: '莲蓬藏着晶莹的雨露，青蛙岛最珍贵的一份清甜。'},
  island_onsen_orange: {id: 'island_onsen_orange', name: '泉雾暖金橘', category: 'rare', staminaRestore: 6, buyPrice: 0, sellPrice: 112, desc: '在温泉边成熟的薄皮金橘，捧在手里还有暖意。'},
  island_coral_wrasse: {id: 'island_coral_wrasse', name: '珊瑚锦衣鱼', category: 'fish', staminaRestore: 5, buyPrice: 0, sellPrice: 96, desc: '在内礁绕圈的稀有小鱼，鳞片映着瓜红色。'},
  island_lotus_perch: {id: 'island_lotus_perch', name: '莲影银鲈', category: 'fish', staminaRestore: 5, buyPrice: 0, sellPrice: 99, desc: '只在岛内荷塘潜游，背鳍能藏进深绿的荷影。'},
  island_onsen_char: {id: 'island_onsen_char', name: '暖泉朱点鳟', category: 'fish', staminaRestore: 5, buyPrice: 0, sellPrice: 102, desc: '沿温泉入海的溪口停留，鱼身闪着橘红细点。'},
  // --- 水产与打捞物（6 种）---
  crucian_carp: { id: 'crucian_carp', name: '银鳞小鲫鱼', category: 'fish', staminaRestore: 2, buyPrice: 22, sellPrice: 16, desc: '河湾最常见的小鱼，熬白汤葱香最绝。' },
  river_shrimp: { id: 'river_shrimp', name: '青壳大河虾', category: 'fish', staminaRestore: 2, buyPrice: 28, sellPrice: 20, desc: '甜鲜弹牙的河虾，做虾饺或汤底皆宜。' },
  stream_trout: { id: 'stream_trout', name: '竹溪花纹鳟', category: 'fish', staminaRestore: 3, buyPrice: 44, sellPrice: 32, desc: '只在竹影清流和修桥下游出没的肥美溪鱼。' },
  sea_bream: { id: 'sea_bream', name: '晚风红海鲷', category: 'fish', staminaRestore: 4, buyPrice: 60, sellPrice: 44, desc: '晚风港深水才有的厚肉海鱼，高价紧俏货。' },
  golden_koi: { id: 'golden_koi', name: '星光金锦鲤', category: 'rare', staminaRestore: 5, buyPrice: 0, sellPrice: 95, desc: '极稀有的亮金锦鲤，煮团圆黄金锅能卖高价。' },

  // --- 六镇地道食材与罕见山珍（11 种）---
  wheat_flour: { id: 'wheat_flour', name: '新磨小麦粉', category: 'crop', staminaRestore: 1, buyPrice: 14, sellPrice: 9, desc: '麦穗磨坊现磨的白细面粉，做饼烘糕必备。' },
  farm_egg: { id: 'farm_egg', name: '金黄土鸡蛋', category: 'crop', staminaRestore: 2, buyPrice: 16, sellPrice: 11, desc: '窝在麦草垛里的圆滚滚鸡蛋，打汤烤布丁皆香。' },
  river_scallion: { id: 'river_scallion', name: '嫩香绿水葱', category: 'crop', staminaRestore: 1, buyPrice: 12, sellPrice: 8, desc: '水灵清脆的水葱段，去鱼腥提锅气一绝。' },
  spring_bamboo: { id: 'spring_bamboo', name: '脆嫩春竹笋', category: 'crop', staminaRestore: 2, buyPrice: 24, sellPrice: 18, desc: '竹影雨后破土的新笋，清甜鲜透肺腑。' },
  bamboo_tea: { id: 'bamboo_tea', name: '焙香竹青茶', category: 'crop', staminaRestore: 2, buyPrice: 28, sellPrice: 21, desc: '熊猫茶师火烘出的翠叶茶，煮汤泡饭清雅无比。' },
  wild_chestnut: { id: 'wild_chestnut', name: '甜粉山板栗', category: 'crop', staminaRestore: 2, buyPrice: 22, sellPrice: 16, desc: '雾松坡脚拣来的油亮板栗，烘热面沙沙甜。' },
  night_matsutake: { id: 'night_matsutake', name: '夜光肥松茸', category: 'rare', staminaRestore: 4, buyPrice: 0, sellPrice: 54, desc: '雾松暗树洞里才能挑灯采到的珍贵鲜香松茸！' },
  sea_kelp: { id: 'sea_kelp', name: '晒透黑海带', category: 'crop', staminaRestore: 2, buyPrice: 20, sellPrice: 15, desc: '码头石栏上晒干的厚昆布，一锅汤半勺就提鲜。' },
  sea_salt: { id: 'sea_salt', name: '海风雪花盐', category: 'crop', staminaRestore: 1, buyPrice: 18, sellPrice: 13, desc: '海豹照料晒盐池结晶的粗花盐，烘鱼涂饼必备。' },
  star_berry: { id: 'star_berry', name: '星坡蜜露果', category: 'crop', staminaRestore: 3, buyPrice: 30, sellPrice: 22, desc: '高坡露水养大的剔透蓝果，咬开蜜甜带果香。' },
  wild_honey: { id: 'wild_honey', name: '山崖暖金蜜', category: 'rare', staminaRestore: 4, buyPrice: 0, sellPrice: 48, desc: '放纸风筝从峭壁树洞或崖边取回的纯酿蜂蜜！' },

  // --- 奇物与支线关键线索物品（4 种）---
  otter_watch: { id: 'otter_watch', name: '水獭铜怀表', category: 'quest', staminaRestore: 0, buyPrice: 0, sellPrice: 0, desc: '从河湾深水钓上来的老铜表，背面刻着水獭爪印。' },
  tide_chest: { id: 'tide_chest', name: '潮汐锈铜匣', category: 'quest', staminaRestore: 0, buyPrice: 0, sellPrice: 0, desc: '藏在晚风港潮洞深处的木芯铜匣，归浣熊找了好久。' },
  mill_rubbing: { id: 'mill_rubbing', name: '磨坊古石拓片', category: 'quest', staminaRestore: 0, buyPrice: 0, sellPrice: 0, desc: '用炭笔写生本拓下的三十年前喵村磨坊旧铭文。' },
  star_rubbing: { id: 'star_rubbing', name: '古碑星象拓图', category: 'quest', staminaRestore: 0, buyPrice: 0, sellPrice: 0, desc: '在星坡高台拓下的失传双星连线古图。' },

  // --- 正式名菜与家常料理---
  dish_scallion_fish_soup: { id: 'dish_scallion_fish_soup', name: '葱花鲫鱼热汤', category: 'dish', staminaRestore: 5, buyPrice: 0, sellPrice: 42, desc: '河湾最地道的白汤，喝完浑身像晒过午后太阳。' },
  dish_bamboo_fish_pot: { id: 'dish_bamboo_fish_pot', name: '河湾鲜笋鱼煲', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 68, desc: '鲜鱼滚春笋缀翠葱，小橘日思夜想的故乡底味。' },
  dish_shrimp_dumpling: { id: 'dish_shrimp_dumpling', name: '脆麦河虾包', category: 'dish', staminaRestore: 5, buyPrice: 0, sellPrice: 46, desc: '小麦皮包裹弹嫩河虾肉，一口一个鲜掉眉毛。' },
  dish_chestnut_cake: { id: 'dish_chestnut_cake', name: '栗香松软蛋糕', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 54, desc: '鸡蛋新麦打发拌板栗泥烘出，甜软得猫都抢吃。' },
  dish_tea_bamboo_rice: { id: 'dish_tea_bamboo_rice', name: '竹影春笋茶锅', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 62, desc: '竹青茶焖脆嫩春笋，熊猫茶师赞不绝口的一道。' },
  dish_matsutake_steam: { id: 'dish_matsutake_steam', name: '夜松茸土瓶蒸', category: 'dish', staminaRestore: 8, buyPrice: 0, sellPrice: 120, desc: '夜光松茸配竹茶慢煨，揭盖满山都是清冽松香！' },
  dish_salt_sea_bream: { id: 'dish_salt_sea_bream', name: '海盐炙烤红鲷', category: 'dish', staminaRestore: 7, buyPrice: 0, sellPrice: 88, desc: '晚风雪花盐厚烤海鲷，外皮焦酥鱼肉雪白多汁。' },
  dish_kelp_seafood_pot: { id: 'dish_kelp_seafood_pot', name: '港湾海鲜昆布汤', category: 'dish', staminaRestore: 7, buyPrice: 0, sellPrice: 92, desc: '海带结、红海鲷与河虾同煮，鲜厚得能暖透夜海。' },
  dish_star_pudding: { id: 'dish_star_pudding', name: '星露滑蛋布丁', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 66, desc: '蜜露果酱浇在蛋奶布丁上，在星夜底下微微泛光。' },
  dish_honey_toast: { id: 'dish_honey_toast', name: '崖蜜烤麦脆饼', category: 'dish', staminaRestore: 7, buyPrice: 0, sellPrice: 84, desc: '刷上金黄山崖蜂蜜反复烘烤的麦饼，脆甜掉渣。' },
  dish_koi_banquet: { id: 'dish_koi_banquet', name: '锦鲤团圆黄金锅', category: 'dish', staminaRestore: 10, buyPrice: 0, sellPrice: 210, desc: '金锦鲤、松茸与鲜笋烩成一锅吉庆金汤，千金难求！' },
  dish_scallion_pancake: { id: 'dish_scallion_pancake', name: '小院葱饼', category: 'dish', staminaRestore: 3, buyPrice: 0, sellPrice: 18, desc: '葱花揉进面里，锅底烙出一圈金黄。' },
  dish_scallion_egg_cake: { id: 'dish_scallion_egg_cake', name: '葱油摊鸡蛋麦饼', category: 'dish', staminaRestore: 5, buyPrice: 0, sellPrice: 36, desc: '路边早摊最受猫欢迎的热乎干粮，顶饱又省钱。' },
  dish_trout_tea_soup: { id: 'dish_trout_tea_soup', name: '清茶炖花纹鳟', category: 'dish', staminaRestore: 7, buyPrice: 0, sellPrice: 76, desc: '花纹鳟配焙香竹青茶与盐花，鲜美毫无半点泥气。' },
  dish_kelp_bamboo_stew: { id: 'dish_kelp_bamboo_stew', name: '山海双鲜素烩', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 56, desc: '春笋吸饱海带鲜汁，越咀嚼越回甘的家常硬菜。' },
  dish_honey_milk_tea: { id: 'dish_honey_milk_tea', name: '蜂蜜星果暖茶', category: 'dish', staminaRestore: 8, buyPrice: 0, sellPrice: 105, desc: '竹茶、星露果与山崖蜜冲调，看星星喝最暖和。' },
  dish_shrimp_kelp_broth: { id: 'dish_shrimp_kelp_broth', name: '鲜虾海带醒神汤', category: 'dish', staminaRestore: 6, buyPrice: 0, sellPrice: 58, desc: '一口气提振精神的鲜咸清汤，探索再久也不困。' },
  dish_chestnut_honey_tart: { id: 'dish_chestnut_honey_tart', name: '板栗蜜糖甜挞', category: 'dish', staminaRestore: 8, buyPrice: 0, sellPrice: 112, desc: '板栗泥裹着山崖蜂蜜烤香成挞，动物老友抢着订！' },
  dish_all_town_chowder: { id: 'dish_all_town_chowder', name: '六镇丰收暖心浓汤', category: 'dish', staminaRestore: 9, buyPrice: 0, sellPrice: 138, desc: '面粉炒香浓底加入山珍海味，代表喵村最高厨艺。' },

  dish_homestyle_pot: { id: 'dish_homestyle_pot', name: '暖锅杂烩蔬菜汤', category: 'dish', staminaRestore: 4, buyPrice: 0, sellPrice: 28, desc: '随手凑齐食材煮出的家常热锅，虽简朴但填饱肚子够用。' },
  dish_rustic_biscuit: { id: 'dish_rustic_biscuit', name: '乡野脆烤小饼干', category: 'dish', staminaRestore: 4, buyPrice: 0, sellPrice: 26, desc: '农谷果子揉出来的脆饼干，嚼起来咔哧响。' },
  dish_mystery_ball: { id: 'dish_mystery_ball', name: '不知名奇味料理', category: 'dish', staminaRestore: 1, buyPrice: 0, sellPrice: 12, desc: '不知哪几样食材在锅里撞出的神秘奇味盲盒！吃下去可能精力暴涨，也可能肚子咕噜倒扣体力。' },
};

export const RECIPES_CATALOG: RecipeSpec[] = [
  { id: 'rec_scallion_pancake', dishId: 'dish_scallion_pancake', name: '小院葱饼', ingredients: ['wheat_flour', 'river_scallion'], categoryHint: '面粉＋葱', unlockNote: '一把面，一根葱，在铁锅里烙到两面金黄。' },
  { id: 'rec_01', dishId: 'dish_scallion_fish_soup', name: '葱花鲫鱼热汤', ingredients: ['crucian_carp', 'river_scallion'], categoryHint: '鱼类＋葱', unlockNote: '初入河湾就能轻松学会的基础热汤。' },
  { id: 'rec_02', dishId: 'dish_scallion_egg_cake', name: '葱油摊鸡蛋麦饼', ingredients: ['wheat_flour', 'farm_egg', 'river_scallion'], categoryHint: '面＋蛋＋葱', unlockNote: '成本低廉、性价比最高的旅途干粮。' },
  { id: 'rec_03', dishId: 'dish_shrimp_dumpling', name: '脆麦河虾包', ingredients: ['river_shrimp', 'wheat_flour'], categoryHint: '河虾＋面粉', unlockNote: '食客与街坊最爱买的单人点心。' },
  { id: 'rec_04', dishId: 'dish_chestnut_cake', name: '栗香松软蛋糕', ingredients: ['wheat_flour', 'farm_egg', 'wild_chestnut'], categoryHint: '面＋蛋＋板栗', unlockNote: '兔子面包师念念不忘的甜点手艺。' },
  { id: 'rec_05', dishId: 'dish_bamboo_fish_pot', name: '河湾鲜笋鱼煲', ingredients: ['crucian_carp', 'spring_bamboo', 'river_scallion'], categoryHint: '鲫鱼＋春笋＋葱', unlockNote: '鲜掉眉毛的看家名汤，主线寻味关键菜！' },
  { id: 'rec_06', dishId: 'dish_tea_bamboo_rice', name: '竹影春笋茶锅', ingredients: ['spring_bamboo', 'bamboo_tea'], categoryHint: '春笋＋竹青茶', unlockNote: '熊猫茶师午休时必点一碗的山野风味。' },
  { id: 'rec_07', dishId: 'dish_kelp_bamboo_stew', name: '山海双鲜素烩', ingredients: ['spring_bamboo', 'sea_kelp'], categoryHint: '春笋＋海带', unlockNote: '陆鲜与海味相遇产生的清甜组合。' },
  { id: 'rec_08', dishId: 'dish_shrimp_kelp_broth', name: '鲜虾海带醒神汤', ingredients: ['river_shrimp', 'sea_kelp'], categoryHint: '河虾＋海带', unlockNote: '海豹守塔人值夜班的挚爱汤饮。' },
  { id: 'rec_09', dishId: 'dish_salt_sea_bream', name: '海盐炙烤红鲷', ingredients: ['sea_bream', 'sea_salt'], categoryHint: '海鲷＋海盐', unlockNote: '晚风港摊贩争相重金收购的港湾硬菜。' },
  { id: 'rec_10', dishId: 'dish_kelp_seafood_pot', name: '港湾海鲜昆布汤', ingredients: ['sea_bream', 'river_shrimp', 'sea_kelp'], categoryHint: '海鲷＋河虾＋海带', unlockNote: '整片港湾都溢满海鲜浓香的大锅宴。' },
  { id: 'rec_11', dishId: 'dish_trout_tea_soup', name: '清茶炖花纹鳟', ingredients: ['stream_trout', 'bamboo_tea', 'sea_salt'], categoryHint: '花纹鳟＋竹茶＋盐', unlockNote: '只属于清溪深处的雅致炖鲜汤。' },
  { id: 'rec_12', dishId: 'dish_star_pudding', name: '星露滑蛋布丁', ingredients: ['star_berry', 'farm_egg'], categoryHint: '星露果＋鸡蛋', unlockNote: '星坡镇甜点台常年霸榜的高人气甜品。' },
  { id: 'rec_13', dishId: 'dish_honey_toast', name: '崖蜜烤麦脆饼', ingredients: ['wheat_flour', 'wild_honey'], categoryHint: '面粉＋山崖蜜', unlockNote: '带上纸风筝取得山崖蜜后才做的成的小点。' },
  { id: 'rec_14', dishId: 'dish_honey_milk_tea', name: '蜂蜜星果暖茶', ingredients: ['bamboo_tea', 'star_berry', 'wild_honey'], categoryHint: '竹茶＋星果＋蜂蜜', unlockNote: '在星坡顶观星时最抢手的极品暖饮。' },
  { id: 'rec_15', dishId: 'dish_matsutake_steam', name: '夜松茸土瓶蒸', ingredients: ['night_matsutake', 'bamboo_tea', 'sea_salt'], categoryHint: '松茸＋竹茶＋盐', unlockNote: '需提灯入暗林采回松茸才能炖出的山珍绝品！' },
  { id: 'rec_16', dishId: 'dish_chestnut_honey_tart', name: '板栗蜜糖甜挞', ingredients: ['wild_chestnut', 'wild_honey', 'farm_egg'], categoryHint: '板栗＋蜂蜜＋蛋', unlockNote: '绵密香甜到能安抚整只挑嘴狸花猫。' },
  { id: 'rec_17', dishId: 'dish_all_town_chowder', name: '六镇丰收暖心浓汤', ingredients: ['stream_trout', 'night_matsutake', 'wheat_flour'], categoryHint: '花纹鳟＋松茸＋面', unlockNote: '汇集林、溪、田精华的镇店名菜。' },
  { id: 'rec_18', dishId: 'dish_koi_banquet', name: '锦鲤团圆黄金锅', ingredients: ['golden_koi', 'night_matsutake', 'spring_bamboo'], categoryHint: '金锦鲤＋松茸＋春笋', unlockNote: '八猫团圆宴的镇桌压轴神仙料理！' },
];

export function matchCookingRecipe(rawIngredientIds: string[]): {
  dishId: string;
  recipeId: string | null;
  isFormal: boolean;
} {
  const sorted = [...rawIngredientIds].sort();
  for (const r of RECIPES_CATALOG) {
    const rSorted = [...r.ingredients].sort();
    if (sorted.length === rSorted.length && sorted.every((id, i) => id === rSorted[i])) {
      return { dishId: r.dishId, recipeId: r.id, isFormal: true };
    }
  }
  return { dishId: 'dish_mystery_ball', recipeId: null, isFormal: false };
}

export const OPEN_TOWNS_CONFIG: Record<DestinationTownId, OpenTownConfig> = {
  riverbend: {
    townId: 'riverbend',
    hasWaterFishing: true,
    fishingSpotName: '渡口抛竿垂钓',
    gatherSpotName: '河岸找水葱河鲜',
    secretSpot: {
      id: 'rb_pilings',
      name: '河心旧木桩秘境',
      requiredTool: 'kite',
      missingToolTip: '对岸木桩缠着闪亮的罐子和漂流物，需要带【竹哨纸风筝】勾过来！',
      exploreText: '放起竹哨纸风筝绕过对岸旧木桩，唰地勾回了一批沉水鲜货！',
      drops: [
        { itemId: 'river_shrimp', weight: 40, minQty: 2, maxQty: 2 },
        { itemId: 'golden_koi', weight: 20, minQty: 1, maxQty: 1 },
        { itemId: 'stream_trout', weight: 40, minQty: 1, maxQty: 1 },
      ],
    },
    fishingPool: [
      { itemId: 'crucian_carp', weight: 55 },
      { itemId: 'river_shrimp', weight: 32 },
      { itemId: 'golden_koi', weight: 6 },
      { itemId: 'otter_watch', weight: 7 },
    ],
    gatherPool: [
      { itemId: 'river_scallion', weight: 65, minQty: 1, maxQty: 2 },
      { itemId: 'river_shrimp', weight: 35, minQty: 1, maxQty: 1 },
    ],
    shopItems: [
      { kind: 'item', id: 'crucian_carp' },
      { kind: 'item', id: 'river_scallion' },
      { kind: 'item', id: 'river_shrimp' },
    ],
    highDemandCategories: ['crop'],
    highDemandItemIds: ['dish_chestnut_cake', 'dish_honey_toast', 'wheat_flour', 'wild_chestnut'],
  },
  wheatfield: {
    townId: 'wheatfield',
    hasWaterFishing: false,
    fishingSpotName: '风车下捡新麦蛋',
    gatherSpotName: '磨坊外采新麦穗',
    secretSpot: {
      id: 'wf_loft',
      name: '风车高阁＆旧石碑',
      requiredTool: 'notebook',
      missingToolTip: '磨坊墙背刻着模糊古铭文，需带【炭笔写生本】才能完整拓下来！',
      exploreText: '掏出炭笔和写生本仔细按压石碑刻痕，终于拓下一张完整的磨坊古拓片！',
      drops: [
        { itemId: 'mill_rubbing', weight: 45, minQty: 1, maxQty: 1 },
        { itemId: 'farm_egg', weight: 35, minQty: 2, maxQty: 2 },
        { itemId: 'wheat_flour', weight: 20, minQty: 2, maxQty: 2 },
      ],
    },
    fishingPool: [
      { itemId: 'wheat_flour', weight: 55, minQty: 1, maxQty: 2 },
      { itemId: 'farm_egg', weight: 45, minQty: 1, maxQty: 2 },
    ],
    gatherPool: [
      { itemId: 'wheat_flour', weight: 60, minQty: 1, maxQty: 2 },
      { itemId: 'farm_egg', weight: 40, minQty: 1, maxQty: 1 },
    ],
    shopItems: [
      { kind: 'tool', id: 'notebook' },
      { kind: 'item', id: 'wheat_flour' },
      { kind: 'item', id: 'farm_egg' },
    ],
    highDemandCategories: ['fish'],
    highDemandItemIds: ['dish_salt_sea_bream', 'dish_scallion_fish_soup', 'sea_salt', 'sea_bream'],
  },
  bambooshade: {
    townId: 'bambooshade',
    hasWaterFishing: true,
    fishingSpotName: '竹溪石涧钓花鳟',
    gatherSpotName: '竹林坡挖脆春笋',
    secretSpot: {
      id: 'bs_cliff',
      name: '断涧崖顶野蜜巢',
      requiredTool: 'umbrella',
      missingToolTip: '隔断的竹桥对面峭壁香甜阵阵，撑开【油布小伞】借山风滑翔过去才够得到！',
      exploreText: '抓紧油布小伞趁山风缓缓滑过断涧，采下了亮晶晶的山崖暖金蜜与竹茶叶！',
      drops: [
        { itemId: 'wild_honey', weight: 55, minQty: 1, maxQty: 1 },
        { itemId: 'bamboo_tea', weight: 45, minQty: 1, maxQty: 2 },
      ],
    },
    fishingPool: [
      { itemId: 'stream_trout', weight: 58 },
      { itemId: 'crucian_carp', weight: 30 },
      { itemId: 'golden_koi', weight: 12 },
    ],
    gatherPool: [
      { itemId: 'spring_bamboo', weight: 62, minQty: 1, maxQty: 2 },
      { itemId: 'bamboo_tea', weight: 38, minQty: 1, maxQty: 1 },
    ],
    shopItems: [
      { kind: 'tool', id: 'kite' },
      { kind: 'item', id: 'spring_bamboo' },
      { kind: 'item', id: 'bamboo_tea' },
    ],
    highDemandCategories: ['fish'],
    highDemandItemIds: ['dish_shrimp_dumpling', 'dish_kelp_seafood_pot', 'sea_kelp', 'farm_egg'],
  },
  mistsong: {
    townId: 'mistsong',
    hasWaterFishing: false,
    fishingSpotName: '松林窑边捡油板栗',
    gatherSpotName: '石阶草丛寻山珍',
    secretSpot: {
      id: 'ms_hollow',
      name: '雾松深处夜光树洞',
      requiredTool: 'lantern',
      missingToolTip: '树洞深处雾气浓黑看不清路，需要购买并携带【防风小灯笼】才能探秘！',
      exploreText: '高举防风小灯笼照进浓雾树洞，暖光下瞬间显露出一整簇发光的夜光肥松茸！',
      drops: [
        { itemId: 'night_matsutake', weight: 70, minQty: 1, maxQty: 2 },
        { itemId: 'wild_chestnut', weight: 30, minQty: 2, maxQty: 2 },
      ],
    },
    fishingPool: [
      { itemId: 'wild_chestnut', weight: 75, minQty: 1, maxQty: 2 },
      { itemId: 'night_matsutake', weight: 25, minQty: 1, maxQty: 1 },
    ],
    gatherPool: [
      { itemId: 'wild_chestnut', weight: 80, minQty: 1, maxQty: 2 },
      { itemId: 'bamboo_tea', weight: 20, minQty: 1, maxQty: 1 },
    ],
    shopItems: [
      { kind: 'tool', id: 'lantern' },
      { kind: 'item', id: 'wild_chestnut' },
    ],
    highDemandCategories: ['fish'],
    highDemandItemIds: ['dish_bamboo_fish_pot', 'dish_kelp_bamboo_stew', 'sea_bream', 'star_berry'],
  },
  breezeport: {
    townId: 'breezeport',
    hasWaterFishing: true,
    fishingSpotName: '栈桥尽头海钓红鲷',
    gatherSpotName: '礁石滩拾盐与海带',
    secretSpot: {
      id: 'bp_cave',
      name: '退潮海蚀潮汐洞',
      requiredTool: 'lantern',
      missingToolTip: '海蚀洞里溅满浪花且幽暗湿滑，带上【防风小灯笼】就能摸到里头的铜匣！',
      exploreText: '提着防风小灯笼钻进退潮海蚀洞，在礁石缝里找出了丢失的潮汐锈铜匣和珍贵海鲷！',
      drops: [
        { itemId: 'tide_chest', weight: 45, minQty: 1, maxQty: 1 },
        { itemId: 'sea_bream', weight: 35, minQty: 1, maxQty: 1 },
        { itemId: 'golden_koi', weight: 20, minQty: 1, maxQty: 1 },
      ],
    },
    fishingPool: [
      { itemId: 'sea_bream', weight: 52 },
      { itemId: 'river_shrimp', weight: 32 },
      { itemId: 'golden_koi', weight: 8 },
      { itemId: 'tide_chest', weight: 8 },
    ],
    gatherPool: [
      { itemId: 'sea_kelp', weight: 55, minQty: 1, maxQty: 2 },
      { itemId: 'sea_salt', weight: 45, minQty: 1, maxQty: 2 },
    ],
    shopItems: [
      { kind: 'item', id: 'sea_kelp' },
      { kind: 'item', id: 'sea_salt' },
      { kind: 'item', id: 'sea_bream' },
    ],
    highDemandCategories: ['crop'],
    highDemandItemIds: ['dish_tea_bamboo_rice', 'dish_chestnut_honey_tart', 'spring_bamboo', 'bamboo_tea'],
  },
  starhill: {
    townId: 'starhill',
    hasWaterFishing: false,
    fishingSpotName: '高台草丛摘星露果',
    gatherSpotName: '山坡灌木采蜜与果',
    secretSpot: {
      id: 'sh_stele',
      name: '观星古碑双星阵',
      requiredTool: 'notebook',
      missingToolTip: '古碑纹路晦涩难记，带【炭笔写生本】临摹下来才能拿给小鹿解读！',
      exploreText: '对着星光照拂的古老石碑临摹完星象连线，还顺手在碑脚摘下了几颗晶莹星露果！',
      drops: [
        { itemId: 'star_rubbing', weight: 50, minQty: 1, maxQty: 1 },
        { itemId: 'star_berry', weight: 30, minQty: 2, maxQty: 2 },
        { itemId: 'wild_honey', weight: 20, minQty: 1, maxQty: 1 },
      ],
    },
    fishingPool: [
      { itemId: 'star_berry', weight: 75, minQty: 1, maxQty: 2 },
      { itemId: 'wild_honey', weight: 25, minQty: 1, maxQty: 1 },
    ],
    gatherPool: [
      { itemId: 'star_berry', weight: 75, minQty: 1, maxQty: 2 },
      { itemId: 'wild_honey', weight: 25, minQty: 1, maxQty: 1 },
    ],
    shopItems: [
      { kind: 'item', id: 'star_berry' },
    ],
    highDemandCategories: ['fish', 'dish'],
    highDemandItemIds: ['dish_matsutake_steam', 'dish_kelp_seafood_pot', 'dish_koi_banquet', 'night_matsutake'],
  },
};

export const MAIN_QUEST_STAGES: MainQuestStageSpec[] = [
  { id: 'mq_1', stageNum: 1, title: '第一锅故乡葱香汤', objectiveText: '去河湾镇钓条鲫鱼，回小院支起铁锅煮出 1 碗《葱花鲫鱼热汤》', rewardCoins: 50, rewardPaper: 25 },
  { id: 'mq_2', stageNum: 2, title: '喵村食摊开张！', objectiveText: '把亲手做的料理摆上院前木货摊并顺利卖出去赚钱', rewardCoins: 70, rewardPaper: 30 },
  { id: 'mq_3', stageNum: 3, title: '添置一件探索法宝', objectiveText: '在小麦/雾松/竹影镇集市买下灯笼、纸风筝或写生本并探访 1 次秘境', rewardCoins: 90, rewardPaper: 35 },
  { id: 'mq_4', stageNum: 4, title: '热心街坊帮帮忙', objectiveText: '替外镇动物老友完成至少 3 个非主线支线委托', rewardCoins: 120, rewardPaper: 45 },
  { id: 'mq_5', stageNum: 5, title: '结缘三位小院猫伙伴', objectiveText: '在外镇偶遇并通关结缘副本，迎齐 3 只猫咪住进小院', rewardCoins: 150, rewardPaper: 50 },
  { id: 'mq_6', stageNum: 6, title: '名厨图鉴过半', objectiveText: '研发并点亮至少 8 道《喵村名菜食谱》', rewardCoins: 180, rewardPaper: 60 },
  { id: 'mq_7', stageNum: 7, title: '八猫全员到齐！', objectiveText: '在六大外镇寻齐并结缘全部 8 只小猫住进旅人小院', rewardCoins: 240, rewardPaper: 80 },
  { id: 'mq_8', stageNum: 8, title: '终章 · 锦鲤百味团圆宴', objectiveText: '亲手煮出压轴神菜《锦鲤团圆黄金锅》，庆贺八猫大团圆！', rewardCoins: 400, rewardPaper: 150 },
];

export const SIDE_QUESTS_CATALOG: SideQuestSpec[] = [
  // 河湾镇（3个）
  {
    id: 'sq_rb_watch',
    townId: 'riverbend',
    npcName: '水獭船主',
    title: '捞回沉水的老怀表',
    prompt: '「唉呀！昨天系缆绳时怀表滑进河底了，有空帮我在渡口钓竿碰碰运气吗？」',
    completeReply: '「真是我的老铜怀表！指针都还走着呢，这把好鱼饵赏钱你定要收下！」',
    requires: [{ itemId: 'otter_watch', qty: 1 }],
    rewardCoins: 85,
    rewardPaper: 25,
    rewardSpecial: 'upgrade_rod',
    rewardSpecialLabel: '升级为【顺手好钓竿】（更易咬钩上大鱼）',
  },
  {
    id: 'sq_rb_soup',
    townId: 'riverbend',
    npcName: '白鹭裁缝',
    title: '雨后裁缝铺暖肚热汤',
    prompt: '「河边湿度大，正馋一碗热乎滚烫的《葱花鲫鱼热汤》配着干活儿呢。」',
    completeReply: '「哇！刚揭锅就端过来了，喝一口脚底心都暖融融的！」',
    requires: [{ itemId: 'dish_scallion_fish_soup', qty: 1 }],
    rewardCoins: 65,
    rewardPaper: 20,
  },
  {
    id: 'sq_rb_shrimp',
    townId: 'riverbend',
    npcName: '水獭船主',
    title: '夜航备餐鲜虾包',
    prompt: '「跑晚班渡船太容易肚子饿啦，有两份《脆麦河虾包》能卖给我不？」',
    completeReply: '「外酥里嫩又顶饿，今晚拉满帆也不发慌了！」',
    requires: [{ itemId: 'dish_shrimp_dumpling', qty: 2 }],
    rewardCoins: 110,
    rewardPaper: 30,
  },
  // 麦穗镇（3个）
  {
    id: 'sq_wf_rubbing',
    townId: 'wheatfield',
    npcName: '鼹鼠磨坊师',
    title: '三十年前的磨坊古碑',
    prompt: '「磨坊背面有块老石碑我老眼昏花看不真切，带个【写生本】帮我拓张字迹吧？」',
    completeReply: '「哦！原来写的正是老站长赠下的第一袋小麦年份！太珍贵了！」',
    requires: [{ itemId: 'mill_rubbing', qty: 1 }],
    rewardCoins: 90,
    rewardPaper: 25,
  },
  {
    id: 'sq_wf_cake',
    townId: 'wheatfield',
    npcName: '兔子面包师',
    title: '切磋《栗香松软蛋糕》',
    prompt: '「好想尝尝外面小院烤的《栗香松软蛋糕》，听说用板栗配新麦绝香！」',
    completeReply: '「松软程度简直满分！烤窑都要被你的手艺比下去了！」',
    requires: [{ itemId: 'dish_chestnut_cake', qty: 1 }],
    rewardCoins: 80,
    rewardPaper: 25,
  },
  {
    id: 'sq_wf_egg_cake',
    townId: 'wheatfield',
    npcName: '兔子面包师',
    title: '早班学徒干粮订购',
    prompt: '「镇上来了批收麦子的客人，急需 2 份《葱油摊鸡蛋麦饼》搭早茶！」',
    completeReply: '「香喷喷准时送到，麦田里大伙儿一准抢光！」',
    requires: [{ itemId: 'dish_scallion_egg_cake', qty: 2 }],
    rewardCoins: 95,
    rewardPaper: 25,
  },
  // 竹影镇（3个）
  {
    id: 'sq_bs_bridge',
    townId: 'bambooshade',
    npcName: '竹鼠纸匠',
    title: '修补竹影跨溪小便桥',
    prompt: '「溪谷那头有片野生茶园，帮我找 3 根春笋和 2 条河虾换料修通小便桥好吗？」',
    completeReply: '「咯吱咔哒修妥啦！以后竹影镇每次挖竹摘茶产量都能更丰盛！」',
    requires: [
      { itemId: 'spring_bamboo', qty: 3 },
      { itemId: 'river_shrimp', qty: 2 },
    ],
    rewardCoins: 100,
    rewardPaper: 40,
    rewardSpecial: 'repair_bridge',
    rewardSpecialLabel: '永久修通竹影便桥（竹影采集收益额外 +1）',
  },
  {
    id: 'sq_bs_tea_pot',
    townId: 'bambooshade',
    npcName: '熊猫茶师',
    title: '一碗清心春笋茶锅',
    prompt: '「炒完这批青茶嘴淡得很，最念《竹影春笋茶锅》那口鲜味了。」',
    completeReply: '「竹叶回甘撞上脆笋尖，简直像吞下一整口山风！」',
    requires: [{ itemId: 'dish_tea_bamboo_rice', qty: 1 }],
    rewardCoins: 90,
    rewardPaper: 25,
  },
  {
    id: 'sq_bs_trout',
    townId: 'bambooshade',
    npcName: '熊猫茶师',
    title: '贵客宴请花纹鳟',
    prompt: '「明天有外镇朋友上山喝茶，能不能帮忙准备 1 份《清茶炖花纹鳟》压场子？」',
    completeReply: '「鱼鲜茶透，朋友们连碗底儿都喝得干干净净！」',
    requires: [{ itemId: 'dish_trout_tea_soup', qty: 1 }],
    rewardCoins: 115,
    rewardPaper: 35,
  },
  // 雾松镇（3个）
  {
    id: 'sq_ms_matsutake',
    townId: 'mistsong',
    npcName: '狐狸灯匠',
    title: '暗林树洞的夜光礼物',
    prompt: '「我店里买把【防风小灯笼】，去雾林树洞替我找 2 朵新鲜《夜光肥松茸》来看看！」',
    completeReply: '「哇，连伞褶都发着淡橘微光！拿一半去煮神仙土瓶蒸吧！」',
    requires: [{ itemId: 'night_matsutake', qty: 2 }],
    rewardCoins: 130,
    rewardPaper: 35,
  },
  {
    id: 'sq_ms_steam',
    townId: 'mistsong',
    npcName: '刺猬陶匠',
    title: '窑工暖胃《夜松茸土瓶蒸》',
    prompt: '「新烧出一套粗陶小茶壶，正想装一盅《夜松茸土瓶蒸》试壶呢！」',
    completeReply: '「哇呀！土陶壶保鲜绝了，满窑都是山林至鲜香味！」',
    requires: [{ itemId: 'dish_matsutake_steam', qty: 1 }],
    rewardCoins: 165,
    rewardPaper: 40,
  },
  {
    id: 'sq_ms_stew',
    townId: 'mistsong',
    npcName: '狐狸灯匠',
    title: '跨海而来的山海双鲜',
    prompt: '「听闻晚风海带配竹影春笋做成的《山海双鲜素烩》奇鲜，帮我带一份来好吗？」',
    completeReply: '「不用去海边也吃到了浪花与青竹在一起的味道！」',
    requires: [{ itemId: 'dish_kelp_bamboo_stew', qty: 1 }],
    rewardCoins: 95,
    rewardPaper: 25,
  },
  // 晚风港（3个）
  {
    id: 'sq_bp_chest',
    townId: 'breezeport',
    npcName: '浣熊杂货主',
    title: '海蚀洞寻回潮汐铜匣',
    prompt: '「潮汐洞深处黑漆漆还有大浪，听说我丢的《潮汐锈铜匣》就在里面……」',
    completeReply: '「里面祖传小锁扣完好无损！这只扩容小缝袋请务必收进帆布包！」',
    requires: [{ itemId: 'tide_chest', qty: 1 }],
    rewardCoins: 120,
    rewardPaper: 35,
    rewardSpecial: 'bag_plus_2',
    rewardSpecialLabel: '帆布包永久免费额外扩容 +2 格',
  },
  {
    id: 'sq_bp_salt_fish',
    townId: 'breezeport',
    npcName: '海豹看塔人',
    title: '灯塔值夜盐烤大红鲷',
    prompt: '「晚上站塔顶海风大极了，来一条刚下烤架的《海盐炙烤红鲷》最解馋！」',
    completeReply: '「脆鱼皮卡吱一响，熬到天亮都精神抖擞！」',
    requires: [{ itemId: 'dish_salt_sea_bream', qty: 1 }],
    rewardCoins: 125,
    rewardPaper: 35,
  },
  {
    id: 'sq_bp_seafood_pot',
    townId: 'breezeport',
    npcName: '浣熊杂货主',
    title: '船员庆功海鲜昆布大汤',
    prompt: '「靠岸船员今天打了好几条船回来，正想买 1 份《港湾海鲜昆布汤》加餐！」',
    completeReply: '「鲜浓厚实！整座码头木板都被大伙夸香遍了！」',
    requires: [{ itemId: 'dish_kelp_seafood_pot', qty: 1 }],
    rewardCoins: 135,
    rewardPaper: 35,
  },
  // 星坡镇（3个）
  {
    id: 'sq_sh_rubbing',
    townId: 'starhill',
    npcName: '鹿观星师',
    title: '临摹古碑星象双星图',
    prompt: '「那方古石碑风化快看不清了，带【写生本】帮我把《古碑星象拓图》抄来研究吧！」',
    completeReply: '「这组古双星连线跟今晚头顶正上方一模一样！太震撼了！」',
    requires: [{ itemId: 'star_rubbing', qty: 1 }],
    rewardCoins: 130,
    rewardPaper: 40,
  },
  {
    id: 'sq_sh_tea',
    townId: 'starhill',
    npcName: '鼯鼠邮差',
    title: '夜班邮差的《蜂蜜星果暖茶》',
    prompt: '「夜里踩高坡送急件冻耳朵，要是能喝一杯《蜂蜜星果暖茶》就好了……」',
    completeReply: '「滑翔起飞时怀里都是暖呼呼甜蜜蜜的！」',
    requires: [{ itemId: 'dish_honey_milk_tea', qty: 1 }],
    rewardCoins: 155,
    rewardPaper: 40,
  },
  {
    id: 'sq_sh_tart',
    townId: 'starhill',
    npcName: '鹿观星师',
    title: '星夜赏星聚会点心盘',
    prompt: '「大伙儿周末上山来看流星雨，缺一盘香气扑鼻的《板栗蜜糖甜挞》呢！」',
    completeReply: '「连过路的夜莺都停在望远镜边香呆了！」',
    requires: [{ itemId: 'dish_chestnut_honey_tart', qty: 1 }],
    rewardCoins: 165,
    rewardPaper: 45,
  },
];

export const CAT_PASSIVE_SKILLS: Record<CatId, { title: string; desc: string }> = {
  xiaoju: { title: '大厨颠勺', desc: '铁锅烹饪有 25% 几率顺手多盛 1 份免费料理' },
  huahua: { title: '近道识宝', desc: '在外镇采集物产时有 35% 几率双倍收获' },
  momo: { title: '静步觅奇', desc: '垂钓稀有金锦鲤与水底奇物的上钩率 +35%' },
  ali: { title: '山谷元气', desc: '每日头 3 次采集或探索秘境不消耗体力' },
  tuantuan: { title: '萌主招财', desc: '坐在小院看木货摊时所有商品售卖价 +20%' },
  diandian: { title: '小报行家', desc: '跨镇卖货给市集老板时额外多赚 15% 喵币' },
  yindou: { title: '稳妥打包', desc: '帆布包永久免费多腾出 +2 格收纳空间' },
  nuonuo: { title: '暖胃关怀', desc: '体能上限 +2，且进食料理额外多回复 2 点体力' },
};

export interface ExpeditionStorySpec {
  id: string;
  townId: DestinationTownId;
  title: string;
  moodTag: string;
  body: string; // 支持 {cat} 替换主角猫名
  bonusPaper: number;
  toolBonusId?: ToolId;
  toolBonusLine?: string;
  toolBonusItemId?: string;
}

export const EXPEDITION_STORIES_CATALOG: ExpeditionStorySpec[] = [
  // 河湾镇（4 篇）
  {
    id: 'exp_rb_1',
    townId: 'riverbend',
    title: '旧渡口石阶下的铜铃铛',
    moodTag: '水声叮咚',
    body: '{cat}顺着青苔石阶往桥洞深处钻，惊飞了两只晒太阳的白鹭。水草里卡着一只沾满河泥的小铜铃，摇起来竟还清脆得很，旁边还顺手捞着几株嫩生生的水葱。',
    bonusPaper: 8,
    toolBonusId: 'kite',
    toolBonusLine: '靠【竹哨纸风筝】的细线顺带从河心木桩勾回一只迷路河虾！',
    toolBonusItemId: 'river_shrimp',
  },
  {
    id: 'exp_rb_2',
    townId: 'riverbend',
    title: '白鹭裁缝铺失踪的花布边料',
    moodTag: '晴日午后',
    body: '刚进芦苇滩，就看见几只河蟹举着一条蓝印花布碎在石头上晒。{cat}轻手轻脚用肉垫换了两条刚退潮露出来的小鱼干，白鹭老板乐呵呵多塞了几枚碎银当作谢礼。',
    bonusPaper: 9,
  },
  {
    id: 'exp_rb_3',
    townId: 'riverbend',
    title: '木船底下的半张旧船票',
    moodTag: '潮声漫漫',
    body: '水獭船主午睡时，{cat}钻到泊船阴凉处乘凉，竟在缆绳盒底下翻出二十年前写给老邮差的半张泛黄船票，背面还画着一只蹲在码头的橘猫简笔画。',
    bonusPaper: 10,
  },
  {
    id: 'exp_rb_4',
    townId: 'riverbend',
    title: '逆流跃石的银鳞群',
    moodTag: '水花四溅',
    body: '傍晚河面起了淡淡水雾，一群银鳞小鱼沿着浅滩石缝往上游跳。{cat}屏住呼吸守在石槛边一扑一个准，湿漉漉抖毛时还顺手拾到了漂来的小贝壳。',
    bonusPaper: 8,
    toolBonusId: 'fishing_rod',
    toolBonusLine: '顺便抡起【青竹钓竿】补了一竿，惊喜拉上了一条银鳞小鲫鱼！',
    toolBonusItemId: 'crucian_carp',
  },

  // 麦穗镇（4 篇）
  {
    id: 'exp_wf_1',
    townId: 'wheatfield',
    title: '大风车叶片背面的燕子窝',
    moodTag: '麦浪沙沙',
    body: '热风把金色麦浪吹得一浪接一浪，{cat}踩着木梯爬到半截风车架上探险，发现去年春天搬走的一窝小燕子居然在檐角留下了几粒圆滚滚的小金麦粒。',
    bonusPaper: 8,
    toolBonusId: 'umbrella',
    toolBonusLine: '撑开【油布小伞】借风轻轻飘落到麦草垛顶，还抱回了一枚金黄土鸡蛋！',
    toolBonusItemId: 'farm_egg',
  },
  {
    id: 'exp_wf_2',
    townId: 'wheatfield',
    title: '兔师傅烤炉烟囱里的焦香秘密',
    moodTag: '面包飘香',
    body: '绕着红砖面包坊转悠时，烟囱飘出一缕混着焦糖和麦芽的热气。{cat}替忙碌的兔子面包师赶跑了偷啄面袋的小麻雀，抱回了一大袋现磨细面粉。',
    bonusPaper: 9,
  },
  {
    id: 'exp_wf_3',
    townId: 'wheatfield',
    title: '旧石磨底盘下的地下粮仓图',
    moodTag: '古朴手记',
    body: '鼹鼠磨坊师指着北坡一处长满三叶草的土丘，说里头曾是丰收节埋甜酒的地方。{cat}扒开泥土虽然没找着酒壶，却收获了几棵肥美水葱和一枚古铜币。',
    bonusPaper: 10,
    toolBonusId: 'notebook',
    toolBonusLine: '掏出【炭笔写生本】把石磨背面的纹路全拓进了画册，引得鼹鼠连连称奇！',
    toolBonusItemId: 'wheat_flour',
  },
  {
    id: 'exp_wf_4',
    townId: 'wheatfield',
    title: '稻草人兜帽里的暖金蜂巢',
    moodTag: '田野金光',
    body: '麦田正中央的稻草人换上了新草帽，嗡嗡几声竟是野蜜蜂在帽檐下筑了个拳头大的暖窝。{cat}趁蜜蜂去花田忙活，悄悄分走一小勺蜜香留念。',
    bonusPaper: 11,
  },

  // 竹影镇（4 篇）
  {
    id: 'exp_bs_1',
    townId: 'bambooshade',
    title: '断桥深涧里的竹节回声',
    moodTag: '翠竹沙沙',
    body: '云雾沿着青石竹林漫下来，{cat}趴在溪边喝水时，听见对岸石壁有清亮的竹哨回声——原来是一截被风雨吹落的空心老青竹，正在溪流打着转儿吹哨呢！',
    bonusPaper: 9,
    toolBonusId: 'kite',
    toolBonusLine: '放飞【竹哨纸风筝】掠过山壁树梢，惊艳衔回一小罐山崖暖金蜜！',
    toolBonusItemId: 'wild_honey',
  },
  {
    id: 'exp_bs_2',
    townId: 'bambooshade',
    title: '熊猫茶师失手摔裂的粗陶杯',
    moodTag: '茶韵悠长',
    body: '茶铺后山有一条踩满落叶的小径。{cat}循着烘焙茶香找过去，帮正忙着翻晒青茶的熊猫拾回几片沾露水的头茬嫩竹叶，茶香一直浸到了耳朵尖。',
    bonusPaper: 8,
  },
  {
    id: 'exp_bs_3',
    townId: 'bambooshade',
    title: '晒纸架后头的野笋林阵',
    moodTag: '雨后初晴',
    body: '一场轻雨刚刚歇下，湿润的腐叶土里咚咚冒出一串胖乎乎的春竹笋尖。{cat}跟在竹鼠纸匠屁股后头刨了大半筐，满爪都是泥点子却开心得直甩尾。',
    bonusPaper: 10,
  },
  {
    id: 'exp_bs_4',
    townId: 'bambooshade',
    title: '深溪磐石下的银色水纹',
    moodTag: '冷泉叮咚',
    body: '俯身贴近冰凉透底的竹溪，几条花纹鲜亮的溪鳟正躲在鹅卵石阴影下吐泡泡。{cat}把胡须沾水试了试水温，顺手在浅湾捡了几段柔韧嫩笋。',
    bonusPaper: 9,
  },

  // 雾松镇（4 篇）
  {
    id: 'exp_ms_1',
    townId: 'mistsong',
    title: '松针雾道尽头的树洞灯芯',
    moodTag: '林间幽静',
    body: '白雾像棉絮一样裹住整片老松坡。{cat}竖起雷达般的耳朵穿行树根之间，在一棵百岁红松的树瘤凹槽里发现了几粒琥珀色的松脂，还拾起一把油亮板栗。',
    bonusPaper: 9,
    toolBonusId: 'lantern',
    toolBonusLine: '举起【防风小灯笼】往深暗树洞一照，果然摸到了闪着冷光的夜光肥松茸！',
    toolBonusItemId: 'night_matsutake',
  },
  {
    id: 'exp_ms_2',
    townId: 'mistsong',
    title: '刺猬窑炉旁的温热陶泥印',
    moodTag: '柴火噼啪',
    body: '经过雾松窑口时，刚熄火的砖窑外墙还带着暖烘烘的余温。{cat}忍不住把肉垫按进门口一团还没风干的试泥里，留下一枚圆溜溜的猫爪印，刺猬陶匠笑着说要烤成杯垫！',
    bonusPaper: 10,
  },
  {
    id: 'exp_ms_3',
    townId: 'mistsong',
    title: '灯笼巷尽头的半截风铃绳',
    moodTag: '暮色微光',
    body: '狐狸灯匠门前挂着成排米纸小灯笼，最边上一盏没点亮的灯笼底下系着风干野栗子。{cat}替狐狸把打结的麻绳解开，风吹过来叮当作响，心情瞬间明亮。',
    bonusPaper: 9,
  },
  {
    id: 'exp_ms_4',
    townId: 'mistsong',
    title: '青苔石阶边的露水白蘑群',
    moodTag: '晨露湿衣',
    body: '顺着山脊湿润的木栈道慢走，石缝边长着一簇簇肥嘟嘟的山货。{cat}小心地避开有刺的小荆棘丛，挑出最大最饱满的板栗塞进了帆布兜。',
    bonusPaper: 11,
  },

  // 晚风港（4 篇）
  {
    id: 'exp_bp_1',
    townId: 'breezeport',
    title: '退潮礁石缝里的蓝玻璃漂流瓶',
    moodTag: '海风微咸',
    body: '晚风吹动码头拴船铁链叮当响。{cat}趁大退潮沿着湿漉漉的黑礁石走远了些，在石洼里拣到一枚磨圆棱角的蓝色玻璃瓶，里面塞着远方岛屿寄给海鸥的空白明信片。',
    bonusPaper: 10,
    toolBonusId: 'lantern',
    toolBonusLine: '提【防风小灯笼】探进海蚀暗岩缝里一摸，竟摸出了肥厚的晚风红海鲷！',
    toolBonusItemId: 'sea_bream',
  },
  {
    id: 'exp_bp_2',
    townId: 'breezeport',
    title: '浣熊旧货摊角落的黄铜罗盘',
    moodTag: '海港奇货',
    body: '帮浣熊老板整理积满海盐的旧木箱时，箱底滚出一枚指针微颤的老铜罗盘——指针指的不是北方，倒是指向喵村小院铁锅的方向，逗得{cat}扑哧一声笑出来。',
    bonusPaper: 10,
  },
  {
    id: 'exp_bp_3',
    townId: 'breezeport',
    title: '灯塔盐池晶莹洁白的雪花结',
    moodTag: '夕照碎金',
    body: '海豹看塔人正挥着木耙收晒干的海盐池。{cat}帮忙把吹到木栏上的长条黑海带理齐，夕阳映在盐晶堆上折射出碎金一样亮晶晶的光。',
    bonusPaper: 9,
  },
  {
    id: 'exp_bp_4',
    townId: 'breezeport',
    title: '长堤防波石上的海鸥午餐会',
    moodTag: '浪涌拍岸',
    body: '几只肥海鸥蹲在防波堤旁分食海菜，看见{cat}摇着尾巴走近不但不飞，还朝脚边推过来两片晒透的厚海带和几粒粗海盐，似乎把它当成了海上同伙。',
    bonusPaper: 11,
  },

  // 星坡镇（4 篇）
  {
    id: 'exp_sh_1',
    townId: 'starhill',
    title: '高台望远镜座下遗落的流星石',
    moodTag: '星夜清冽',
    body: '山坡上的晚风卷着淡淡果香拂过绒毛。{cat}蹲在古观星台青石边缘抬头数着星群，一颗微亮的碎星石子不知何时滚进了草窝，旁边还缀着熟透透的星露果。',
    bonusPaper: 12,
    toolBonusId: 'notebook',
    toolBonusLine: '用【炭笔写生本】火速画下头顶双星连线，顺带摘下了双份星坡蜜露果！',
    toolBonusItemId: 'star_berry',
  },
  {
    id: 'exp_sh_2',
    townId: 'starhill',
    title: '鼯鼠邮差树屋檐下的夜航灯塔图',
    moodTag: '山巅微风',
    body: '滑翔披风晾在山坡邮站门口呼啦响。{cat}听鼯鼠邮差讲了许多飞越六镇屋顶递送暖信的往事，临走时收下了一罐甜甜的山野蜜水作干粮补给。',
    bonusPaper: 11,
  },
  {
    id: 'exp_sh_3',
    townId: 'starhill',
    title: '风车野花坡的双色萤火夜游',
    moodTag: '微光浮动',
    body: '草丛一到天黑便升起成片温柔的萤火光点。{cat}好奇地伸爪去接落到鼻尖上的小光点，结果光点拐个弯带着它摸到了整丛没人采过的甜果树！',
    bonusPaper: 12,
  },
  {
    id: 'exp_sh_4',
    townId: 'starhill',
    title: '山顶邮筒边刻着八猫脚印的纪念石',
    moodTag: '星光落肩',
    body: '山顶风口有一块圆润白石，上面已经并排刻好了深浅不一的好多枚小小爪印。{cat}伸出前爪认真比对大小，仿佛把整个喵村的牵挂都印在了星星底下。',
    bonusPaper: 13,
  },
];
