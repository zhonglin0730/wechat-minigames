// 《喵村来信 · 商业验证版》八猫全员剧本、48段六镇日常见闻与六位外镇朋友对白
import type { BoatHeading, CatId, DestinationTownId, FriendId } from '../core/types.ts';

export interface ReplyOption {
  id: string;
  label: string;
  nextBookmark: string;
}

export interface MainlineStepScript {
  step: 1 | 2 | 3;
  midpointNote: string;
  title: string;
  bodyByPrevChoice: Record<string, string>;
  extraItemNote?: string;
  replyOptions?: [ReplyOption, ReplyOption];
  chapterEndIllustrationId?: string;
  chapterEndBookmark?: string;
  endingKeepsakeId?: string;
}

export interface PrologueScript {
  welcomeTitle: string;
  welcomeIntro: string;
  midpointNote: string;
  title: string;
  body: string;
  nextBookmark: string;
}

export const PROLOGUE_SCRIPTS: Record<CatId, PrologueScript> = {
  xiaoju: {
    welcomeTitle: '小橘刚翻出空饭兜',
    welcomeIntro:
      '「村口早上刚靠过一班外镇渡船，顺风吹来一股像极了接风夜里的葱花热汤香！先替我装好饭团，我去村口打听这口锅在哪家吧？」',
    midpointNote: '「我走得很慢。饭团还是颠散了一个角。」',
    title: '小橘 · 村口归来',
    body: '「饭篮已经空了，提手上还搭着一块湿布。卖饼的说，早上渡船来过。我想去河湾问问船主。」',
    nextBookmark: '第1章 · 去河湾渡口闻闻热汤香',
  },
  huahua: {
    welcomeTitle: '花花铺开了新麻纸',
    welcomeIntro:
      '「昨晚下了半场毛毛雨，外镇石路又积水啦！先帮我收好饭团与炭笔，我去村口记下哪里有干草坡和挡风竹栏。」',
    midpointNote: '「蹲在村口大石头上画了三段折线，顺风走确实近两成。」',
    title: '花花 · 村口画图归来',
    body: '「送面粉的伯伯路过指了指东边土路，说麦穗镇的风车近道昨天刚铺干稻草！下回我就要去画那条线。」',
    nextBookmark: '第1章 · 去麦穗镇画风车近道',
  },
  momo: {
    welcomeTitle: '墨墨揣好了泛黄老相纸',
    welcomeIntro:
      '「你看老合影栏杆底下多出半截尾巴，木头上还有道白漆。先替我包份便当，我到村口竹栏边问问送菜伯伯认不认得这木头。」',
    midpointNote: '「那张照片我带上了。村口的栏杆是竹子的，照片里的是木头。」',
    title: '墨墨 · 村口归来',
    body: '「送菜的伯伯认得那道白漆。他说，河湾的船靠岸，总在同一个地方蹭一下。」',
    nextBookmark: '第1章 · 去河湾渡口找照片里的木栏杆',
  },
  ali: {
    welcomeTitle: '阿狸举起了竹哨纸鸢',
    welcomeIntro:
      '「风向正顺哩！我刚从仓房房梁翻出风筝接力老图纸，缺一根又轻又韧的好竹条。带我去村口试一试风力吧！」',
    midpointNote: '「在村口山坡放起来半尺高，绳线绷得直直的，就是老旧纸翅有点脆。」',
    title: '阿狸 · 村口试风归来',
    body: '「山风讲起竹影镇满坡的新竹正好挑骨料，那里的竹鼠纸匠还能抄最轻的韧纸！下趟快带我去竹影镇！」',
    nextBookmark: '第1章 · 去竹影镇挑轻竹骨料',
  },
  tuantuan: {
    welcomeTitle: '团团抱来晒暖的草垫',
    welcomeIntro:
      '「哎……听说海边镇子上午阳光暖而不烈，木栈板还带着晒透的木香味。先带我到村口石坎歇一脚听听风向？」',
    midpointNote: '「在村口晒太阳石头上坐了十分钟，石头有点凉肚皮，不太及格。」',
    title: '团团 · 村口试睡归来',
    body: '「路过的海鸥讲起晚风港旧货摊新收了软绒旧毛毯，而且海潮拍石头可助眠了！下回咱们慢悠悠去晚风港。」',
    nextBookmark: '第1章 · 去晚风港挑午睡软垫',
  },
  diandian: {
    welcomeTitle: '点点削尖了两支小铅笔',
    welcomeIntro:
      '「今天可不能让信箱空着！全村猫都等着看《喵村小报》第一版呢。先陪我去村口听一听早班摊主们在聊什么新鲜事！」',
    midpointNote: '「我在小本子上记满一整页对话，连卖菜伯伯叹气的声调都标了出来。」',
    title: '点点 · 村口采风归来',
    body: '「大家都在议论雾松镇新出的彩纹纸灯！听说狐狸灯匠一边扎竹篾一边能讲三十个夜路传说，我要立刻动身去采访他！」',
    nextBookmark: '第1章 · 去雾松镇采访窑匠与灯匠',
  },
  yindou: {
    welcomeTitle: '银豆擦亮了无名旧木盒',
    welcomeIntro:
      '「木盒内侧这半枚小麦徽印模模糊糊，可旧铜风铃摇起来声音真好听。先替我带份便当，我到村口木桩边跟路过伙计核对一下。」',
    midpointNote: '「拿出铜铃轻轻摇了一记，过路的货车车把上恰好也垂着同款编绳结。」',
    title: '银豆 · 村口核对归来',
    body: '「货郎一眼认出了盒底半个麦穗轮印！他说那是麦穗镇水轮磨坊早年的老记号，我定要亲自送去核实。」',
    nextBookmark: '第1章 · 去麦穗镇磨坊比对刻痕',
  },
  nuonuo: {
    welcomeTitle: '糯糯收好了织到一半的围巾',
    welcomeIntro:
      '「这是我第一次准备自己带着行囊在外头睡一晚……虽说有点小紧张，可织好的长围巾正暖和。先陪我在村口试走认认门好吗？」',
    midpointNote: '「握紧围巾角在竹篱边望见远山剪影，深呼一口气，风也没有那么冷了。」',
    title: '糯糯 · 村口壮胆归来',
    body: '「村口邮牌指向山坡最高处的星坡镇，听说那里晚上灯光暖极了，还有小鹿照看观星楼。下回我要自己带着围巾去星坡睡一晚！」',
    nextBookmark: '第1章 · 去星坡镇独自夜宿观星台',
  },
};

// ==================== 各猫跨镇主线剧本（小橘 & 墨墨 5 章完本，其余 6 猫各 1 章） ====================

const XIAOJU_CHAPTERS: Record<1 | 2 | 3 | 4 | 5, [MainlineStepScript, MainlineStepScript, MainlineStepScript]> = {
  1: [
    {
      step: 1,
      midpointNote: '「渡口的雨停了。有个汤碗搁在翻过来的鱼筐上，还在冒气。」',
      title: '小橘的第一封信 · 饭团少了一角',
      bodyByPrevChoice: {
        default:
          '「饭团掰开，一半给船主，一半归我。他把汤碗往我这边推了推。我明明吃过这个味道，就是想不起来在哪儿。」',
      },
      replyOptions: [
        { id: 'rice', label: '下回也给他捏一个', nextBookmark: '下回给船主捏两个一样大的饭团' },
        { id: 'soup', label: '问问汤是怎么煮的', nextBookmark: '下回问船主热汤是怎么煮的' },
      ],
    },
    {
      step: 2,
      midpointNote: '「今天带了两个碗。回来要是听见行囊响，那是它们碰在一块儿了。」',
      title: '小橘的第二封信 · 油纸上的葱白',
      bodyByPrevChoice: {
        rice: '「这回捏了两个一样大的。他没舍得动自己的，先端了个空碗来，要教我盛汤。」',
        soup: '「他让我自己舀。锅里只剩一勺，我把锅底那点葱也刮起来了。」',
        default: '「他让我自己舀。锅里只剩一勺，我把锅底那点葱也刮起来了。」',
      },
      extraItemNote: '信里附着一小张油纸，上面歪歪地画着一段葱白。',
      replyOptions: [
        { id: 'cook_self', label: '下回试试自己掌勺', nextBookmark: '再去河湾，这回轮到小橘掌勺' },
        { id: 'save_scallion', label: '把画着葱白的油纸收好', nextBookmark: '带上葱白油纸再去河湾掌勺' },
      ],
    },
    {
      step: 3,
      midpointNote: '「船主今天把勺柄调了个头，朝着我的座位。」',
      title: '小橘的第三封信 · 想起那个饭篮子了',
      bodyByPrevChoice: {
        default:
          '「今天是我掌勺。葱白挨到锅底，香味一冒出来，我想起村口那个饭篮子了。下回去麦穗镇，我想问问替我们烤饼的兔子。」',
      },
      extraItemNote: '河湾寻味记完结！第 2 章线索已指向「麦穗镇」。',
      chapterEndIllustrationId: 'illust_xiaoju_ch1',
      chapterEndBookmark: '第2章 · 去麦穗镇问烤饼兔子热汤配饼',
    },
  ],
  2: [
    {
      step: 1,
      midpointNote: '「还没拐进麦田呢，先听见烤窑啪嚓响了一声，白面团香顺风飘半里。」',
      title: '小橘 · 麦穗烘炉的热麦饼',
      bodyByPrevChoice: {
        default: '「兔子从炉膛扒出一个脆皮圆面包，掰开热气直冒！她说当年喵村接风夜那一锅汤，就是配的这种麦饼！」',
      },
      replyOptions: [
        { id: 'flour', label: '借一勺麦穗新面粉', nextBookmark: '再回麦穗镇替大家借新磨面粉' },
        { id: 'recipe', label: '请兔子写出揉面时间', nextBookmark: '回麦穗镇请兔子记下烤饼时间' },
      ],
    },
    {
      step: 2,
      midpointNote: '「鼻子尖不小心沾了点白麦粉，路过的鼹鼠还以为我戴了新绒帽。」',
      title: '小橘 · 水轮磨坊下的白布袋',
      bodyByPrevChoice: {
        flour: '「兔子用细麻绳系紧一袋头茬小麦粉塞进我兜里，沉甸甸的！磨坊主还添了两颗晾干小葱头！」',
        recipe: '「兔子在烤热的面饼背面轻轻按出三个爪印计时法，还打包了一袋刚磨的新面粉！」',
        default: '「磨坊主和兔子凑在一块儿帮我秤好了一包上等新麦粉。」',
      },
      replyOptions: [
        { id: 'share_bread', label: '先带回一片试吃切片', nextBookmark: '再去麦穗镇看全麦饼配菜叶' },
        { id: 'learn_crust', label: '记住烤出酥边的小火候', nextBookmark: '再去麦穗镇记住兔子烘焙火候' },
      ],
    },
    {
      step: 3,
      midpointNote: '「麦饼抹一圈暖葱油，光是端在爪心就快忍不住先咬一口！」',
      title: '小橘 · 麦香接上了葱汤味',
      bodyByPrevChoice: {
        default: '「终于凑齐当年那一餐的半壁江山！兔子说若想汤底更清鲜，得翻山去竹影镇寻一点嫩竹笋。」',
      },
      extraItemNote: '麦穗镇篇完结！第 3 章线索已指向「竹影镇」。',
      chapterEndBookmark: '第3章 · 去竹影镇找熬汤清鲜嫩笋',
    },
  ],
  3: [
    {
      step: 1,
      midpointNote: '「跨过弯弯青竹桥，竹叶清味比家里菜篮还鲜甜三分！」',
      title: '小橘 · 竹茶寮的灶边竹笋',
      bodyByPrevChoice: {
        default: '「熊猫茶师正把清晨新挖的春笋片倒进沙锅小火煨汤，刚掀开盖子我就知道没找错地方！」',
      },
      replyOptions: [
        { id: 'tea_leaf', label: '讨几片焙干竹叶提鲜', nextBookmark: '再去竹影镇看怎么用竹叶配汤' },
        { id: 'bamboo_pot', label: '看看那只圆肚粗陶沙锅', nextBookmark: '再去竹影镇记牢小火沙锅熬法' },
      ],
    },
    {
      step: 2,
      midpointNote: '「喝完半盏温竹青茶，顺手帮忙替晒纸架翻了两页纸。」',
      title: '小橘 · 沙锅咕嘟与笋尖清香',
      bodyByPrevChoice: {
        tea_leaf: '「熊猫剪了三两叶碧绿春竹干装在竹筒里，说最后关火撒一片就能让热汤鲜透院门！」',
        bamboo_pot: '「熊猫指着锅沿一指宽的水痕告诉我：汤滚以后改微火炖半个钟头最妙！」',
        default: '「记下了笋片切片要薄如竹鼠裁的纸，锅里才会滚出清香。」',
      },
      replyOptions: [
        { id: 'ask_salt', label: '问问下锅放几撮粗海盐', nextBookmark: '回竹影镇问海盐来自哪片港口' },
        { id: 'wrap_shoot', label: '拿荷叶包紧两条新笋', nextBookmark: '回竹影镇包好竹笋问海风去向' },
      ],
    },
    {
      step: 3,
      midpointNote: '「背篓已经装了一半！风里带着湿润盐气从南面港口吹过来了。」',
      title: '小橘 · 差一撮海风里的干海带',
      bodyByPrevChoice: {
        default: '「熊猫替我算着配方：热汤里那口耐人寻味的厚实鲜底，还得去晚风港问海豹与浣熊讨两片晒透海带结！」',
      },
      extraItemNote: '竹影镇篇完结！第 4 章线索已指向「晚风港」。',
      chapterEndBookmark: '第4章 · 去晚风港讨一块晒透的海带结',
    },
  ],
  4: [
    {
      step: 1,
      midpointNote: '「走在木栈码头上，海风咸咸的，刚打上来的昆布晾在木杆边。」',
      title: '小橘 · 灯塔下的海味熬汤秘诀',
      bodyByPrevChoice: {
        default: '「海豹守塔人笑着掰下一片厚实黑海带：看你眼熟得很，那晚接风汤的锅底就是从这码头拎过去的！」',
      },
      replyOptions: [
        { id: 'kelp', label: '多要一小包干海带芽', nextBookmark: '回晚风港找浣熊配汤碗配菜' },
        { id: 'salt', label: '问问怎么滤掉过重的咸气', nextBookmark: '回晚风港向海豹学洗净海带' },
      ],
    },
    {
      step: 2,
      midpointNote: '「浣熊从旧货架底下掏出八只一模一样的小暖陶碗！」',
      title: '小橘 · 旧货木摊的八只配套汤碗',
      bodyByPrevChoice: {
        kelp: '「浣熊不仅赠了海带，还从木箱翻出当年多存着没寄出的两只猫耳小勺，一并包给我！」',
        salt: '「海豹教我先用冷水泡开再拭干白霜，汤头瞬间变得清润无比！」',
        default: '「两只手怀里满当当抱紧了食材包和补齐缺口的小汤勺。」',
      },
      replyOptions: [
        { id: 'invite_soup', label: '留张邀约便条在木摊柱子上', nextBookmark: '再去晚风港约朋友们等着喝汤' },
        { id: 'check_fire', label: '问哪里能借一只小院炭灶', nextBookmark: '再去晚风港打听最后的夜煮炭火' },
      ],
    },
    {
      step: 3,
      midpointNote: '「所有汤底、面饼和海味都齐了！就差带到星坡镇找老炉灶试煮第一锅！」',
      title: '小橘 · 凑齐六镇滋味，奔向星坡',
      bodyByPrevChoice: {
        default: '「水獭的葱汤、兔子的热饼、熊猫的笋片、海豹的海带全凑齐了！最后一程要去星坡镇山头，把大伙的热闹晚宴约回小院！」',
      },
      extraItemNote: '晚风港篇完结！终章线索已指向「星坡镇」。',
      chapterEndBookmark: '第5章（终）· 去星坡镇收齐菜单，回小院支起暖灶台',
    },
  ],
  5: [
    {
      step: 1,
      midpointNote: '「背着香喷喷大竹篓爬到观星台阶，连风车都转得格外交响。」',
      title: '小橘 · 星坡夜风里的炭火试锅',
      bodyByPrevChoice: {
        default: '「小鹿从观星露台搬下两块厚青石垫在庭院当临时风挡，让我试煮这锅攒了四镇风味的杂烩热汤！」',
      },
      replyOptions: [
        { id: 'simmer', label: '再多慢火多炖十来分钟', nextBookmark: '再赴星坡看星辰下满锅热气' },
        { id: 'toast', label: '把麦穗面包撕块烤香蘸着吃', nextBookmark: '再赴星坡给大伙盛出第一碗热汤' },
      ],
    },
    {
      step: 2,
      midpointNote: '「山坡邮差鼯鼠在夜灯下叼走了写着晚饭时间的小红帖！」',
      title: '小橘 · 寄给全村的八猫晚饭请柬',
      bodyByPrevChoice: {
        simmer: '「锅盖一掀开，混着葱花、笋鲜和淡淡海风甜味的热气直往上飘，把小鹿都香得忘了看星星！」',
        toast: '「烤香面包一沾热汤瞬间吸满汤汁，连夜邮差都在邮筒旁边连吃了三大块！」',
        default: '「整座山坡都暖烘烘漫起那晚熟悉的接风菜香。」',
      },
      replyOptions: [
        { id: 'home_feast', label: '把小陶灶一块背回旅人小院', nextBookmark: '最后一趟去星坡镇押运暖灶台回院' },
        { id: 'seat_all', label: '提前记好八只猫最爱的座位', nextBookmark: '最后一趟星坡返程，把八猫暖锅带回家' },
      ],
    },
    {
      step: 3,
      midpointNote: '「八只碗摆满一圈，热汤正冒泡！你推开门就能闻到我们煮的团圆饭香啦！」',
      title: '小橘的终章来信 · 小院支起暖灶台！',
      bodyByPrevChoice: {
        default:
          '「我们把四处寻来的味道搬回旅人小院啦！院角支起暖陶灶台，小橘掌勺，花花画桌签，墨墨举老相机……原来搬来那晚的味道，就是八只猫一起吃饭的暖意！」',
      },
      extraItemNote: '🎉 小橘五章故事圆满完结！获得结局纪念物【小院暖灶台】与团圆插画。',
      chapterEndIllustrationId: 'illust_xiaoju_ending',
      endingKeepsakeId: 'ending_xiaoju_hearth',
      chapterEndBookmark: '【寻味篇 · 五章圆满】小院暖灶台常年煮着热汤',
    },
  ],
};

const MOMO_CHAPTERS: Record<1 | 2 | 3 | 4 | 5, [MainlineStepScript, MainlineStepScript, MainlineStepScript]> = {
  1: [
    {
      step: 1,
      midpointNote: '「船靠岸了。岸上那串小脚印，比船主上岸还早。」',
      title: '墨墨的第一封信 · 照片边上的脚印',
      bodyByPrevChoice: {
        default:
          '「看船主收绳的时候，我把爪放在木板上比过了。那一串脚印比我的小。你放大看，最边上还有半个，走到栏杆底下去了。」',
      },
      replyOptions: [
        { id: 'rail', label: '看看栏杆底下', nextBookmark: '去渡口木栏杆底下看看' },
        { id: 'rope', label: '问问收绳的人', nextBookmark: '去渡口问问收缆绳的船主' },
      ],
    },
    {
      step: 2,
      midpointNote: '「我蹲在缆桩边等船挪一挪。这里的木板一踩就往外冒水。」',
      title: '墨墨的第二封信 · 一条细蓝线',
      bodyByPrevChoice: {
        rail: '「我趴到肚皮沾水才看清。栏杆上勾着一条蓝线，风一吹就打在鼻子上。」',
        rope: '「船主把绳圈抬起来。我才看见下面压着一条蓝线，绳子上可没有这个颜色。」',
        default: '「我趴到肚皮沾水才看清。栏杆上勾着一条蓝线，风一吹就打在鼻子上。」',
      },
      extraItemNote: '墨墨在信底画了两笔：粗粗的是缆绳，细细的蓝线拐了一个弯。',
      replyOptions: [
        { id: 'check_photo', label: '翻出第一张旧照片比对', nextBookmark: '带上旧照片再去渡口比对蓝线' },
        { id: 'keep_thread', label: '记下蓝线勾住的位置', nextBookmark: '再去河湾核对照片边角' },
      ],
    },
    {
      step: 3,
      midpointNote: '「把照片拿到河边一比，水都起波纹了，只有那块蓝角一点没动。」',
      title: '墨墨的第三封信 · 影子旁边的蓝角',
      bodyByPrevChoice: {
        default:
          '「我把第一张照片翻出来了。你看，影子旁边有个蓝角。白鹭裁缝替我说起：这号靛蓝染色布线，以前曾连着风灯穗子寄去过雾松镇！」',
      },
      extraItemNote: '河湾寻影记完结！第 2 章线索已指向「雾松镇」。',
      chapterEndIllustrationId: 'illust_momo_ch1',
      chapterEndBookmark: '第2章 · 去雾松镇追查靛蓝灯穗线头',
    },
  ],
  2: [
    {
      step: 1,
      midpointNote: '「天擦黑前站进灯铺屋檐下，每盏纸灯底下都摇着小小流苏穗。」',
      title: '墨墨 · 灯铺下的同款靛蓝线',
      bodyByPrevChoice: {
        default: '「我掏出河湾那半截细蓝线递给狐狸灯匠！她挑起一盏旧灯：这正是几年前寄往外镇夜灯穗上的手染绒线！」',
      },
      replyOptions: [
        { id: 'ledger', label: '请狐狸翻一翻旧寄件簿', nextBookmark: '再去雾松镇翻灯铺底下的旧账簿' },
        { id: 'pottery', label: '顺道问半山陶窑的刺猬', nextBookmark: '再去雾松镇问刺猬窑口泥印记录' },
      ],
    },
    {
      step: 2,
      midpointNote: '「蹲在昏黄工作台边，顺着蜡油一点点捋平被折叠过的纸页。」',
      title: '墨墨 · 登记册上的半个爪印章',
      bodyByPrevChoice: {
        ledger: '「旧簿子里果真夹着一张写着『拍照用防风灯』的字条，落款是一个小巧飞鼠翅膀圆章！」',
        pottery: '「刺猬说当年替一只会贴着屋檐滑翔的小朋友烧过挡风灯座，底款用的还是竹影纸匠压的纸！」',
        default: '「发现灯穗曾配了一批竹纸反光罩，源头纸张恰恰出自竹影镇晒纸架。」',
      },
      replyOptions: [
        { id: 'copy_seal', label: '描下飞鼠翅膀小圆印', nextBookmark: '回雾松镇把灯罩底稿描完带走' },
        { id: 'keep_ash', label: '拿竹签包起一点纸灰样本', nextBookmark: '回雾松镇向刺猬确认老灯材质' },
      ],
    },
    {
      step: 3,
      midpointNote: '「所有细线头都指向竹纸反光灯罩，该去竹影镇对一对同款纤维了！」',
      title: '墨墨 · 反光灯罩上的竹纸纤维',
      bodyByPrevChoice: {
        default: '「狐狸说当年为拍清楚老茶桌大合照，有人专门请竹鼠做了透光匀净的大竹纸！下一站竹影镇，距离影子谜底越来越近！」',
      },
      extraItemNote: '雾松镇篇完结！第 3 章线索已指向「竹影镇」。',
      chapterEndBookmark: '第3章 · 去竹影镇核对当年的大竹纸底稿',
    },
  ],
  3: [
    {
      step: 1,
      midpointNote: '「竹鼠正把成沓手抄竹纸叠上长木凳，听见脚步尾巴抖了抖。」',
      title: '墨墨 · 晒纸架边的旧纸样本',
      bodyByPrevChoice: {
        default: '「把老合影边角贴到阳光下面照了照！竹鼠一眼认出背面的竹帘横纹，正是它早年试抄的相机衬纸！」',
      },
      replyOptions: [
        { id: 'ask_camera', label: '打听带走相纸的是谁', nextBookmark: '回竹影镇问竹鼠寄纸去的地址' },
        { id: 'ask_stamp', label: '核对老相纸后面的日期号', nextBookmark: '回竹影镇翻旧纸捆编号记录' },
      ],
    },
    {
      step: 2,
      midpointNote: '「喝着茶寮微苦回甘的竹茶，把两条旧日期记进随身小折本。」',
      title: '墨墨 · 三年前寄往海港的收据',
      bodyByPrevChoice: {
        ask_camera: '「竹鼠搓着手回忆：那位害羞的小家伙总把尾巴塞进蓝披风角里，寄件单填的是晚风港旧货摊！」',
        ask_stamp: '「编号对应三年前秋日货船，那批木框相纸后来全被托运到晚风港码头寄修！」',
        default: '「两条线索汇到一处：照片影子里的半截尾巴和老木箱修缮，都绕不开晚风港！」',
      },
      replyOptions: [
        { id: 'carry_sheet', label: '讨一张同等厚度的竹纹纸', nextBookmark: '再到竹影镇拿妥相纸样本准备过港' },
        { id: 'note_coat', label: '写下「蓝角披风+细尾巴」线索', nextBookmark: '再到竹影镇汇总线头奔赴晚风港' },
      ],
    },
    {
      step: 3,
      midpointNote: '「站在竹拱桥上看绿水往海边流去，仿佛旧合影里少的那一角马上要对上了！」',
      title: '墨墨 · 线索直指晚风旧货摊',
      bodyByPrevChoice: {
        default: '「那段总出现在大合影角落、却不好意思坐到镜头正中央的小尾巴……答案一定保存在晚风港浣熊修过的旧相匣里！」',
      },
      extraItemNote: '竹影镇篇完结！第 4 章线索已指向「晚风港」。',
      chapterEndBookmark: '第4章 · 去晚风港翻看浣熊修过的旧相匣',
    },
  ],
  4: [
    {
      step: 1,
      midpointNote: '「晚风港旧货摊木檐叮当响，浣熊正拿着一把迷你铜起子修旧钟。」',
      title: '墨墨 · 摊位角落的旧皮囊相匣',
      bodyByPrevChoice: {
        default: '「我把那半张老相纸摊上台面！浣熊戴起圆框铜眼镜仔细看，竟从柜底拉出一只带着相同蓝布带的旧相机木盒！」',
      },
      replyOptions: [
        { id: 'lens', label: '看看木盒盖里的手写便条', nextBookmark: '再去晚风港仔细读懂盒盖留言' },
        { id: 'bag', label: '检查盒底的皮带与小尾巴钩', nextBookmark: '再去晚风港核对蓝披风的主人' },
      ],
    },
    {
      step: 2,
      midpointNote: '「海浪扑上石滩的白沫正好映出夕阳一角。」',
      title: '墨墨 · 原来是赶夜班的小邮差',
      bodyByPrevChoice: {
        lens: '「盒盖写着一行细瘦工整小字：『大家笑得太暖了，我站到快门绳边上，就不挤进镜头啦』——竟然是星坡的鼯鼠夜邮差！」',
        bag: '「皮盒角钩着半块深蓝披风布与一根长长毛尾巴套环！浣熊一拍爪：那是星坡夜跑的鼯鼠邮差呀！」',
        default: '「终于水落石出！影子尾巴的主人正是总在大家背后悄悄摁下快门后撤步避让的鼯鼠邮差！」',
      },
      replyOptions: [
        { id: 'bring_cam', label: '请浣熊替旧相机上满发条', nextBookmark: '回晚风港领回上好发条的木盒相机' },
        { id: 'tell_seal', label: '托海豹传口信上星坡', nextBookmark: '回晚风港托灯光传递重拍合院照口信' },
      ],
    },
    {
      step: 3,
      midpointNote: '「木盒相机嘀嗒转了起来，这回绝对要把那位按快门的小伙伴拉进正中间！」',
      title: '墨墨 · 带着老相机上星坡去！',
      bodyByPrevChoice: {
        default: '「真相揭晓之后，最遗憾的反而是当年合影里它只有半截尾巴！最后一站去星坡镇找鼯鼠邮差，请他点头并一起回院里拍张完整合影！」',
      },
      extraItemNote: '晚风港篇完结！终章线索已指向「星坡镇」。',
      chapterEndBookmark: '第5章（终）· 去星坡镇找鼯鼠邮差，经同意合拍新全家福',
    },
  ],
  5: [
    {
      step: 1,
      midpointNote: '「暮色里走过星坡老木邮筒，风里忽而滑下一道浅棕毛茸身影！」',
      title: '墨墨 · 抓住那位偷偷按快门的邮差',
      bodyByPrevChoice: {
        default: '「我举起修好的旧木箱相机朝鼯鼠一晃，它耳朵猛地红到耳尖：本来只是借大伙一角取取暖，没承想拍进了尾巴尖！」',
      },
      replyOptions: [
        { id: 'invite_now', label: '正式邀他一起回喵村坐正中', nextBookmark: '再到星坡镇陪邮差整理夜邮包裹' },
        { id: 'prep_light', label: '和小鹿借一盏守夜柔光风灯', nextBookmark: '再到星坡镇调好合影用暖光灯' },
      ],
    },
    {
      step: 2,
      midpointNote: '「站在观星露台摆好定时拉绳，大家先各自比好了耳朵姿势。」',
      title: '墨墨 · 经同意的新合影约定',
      bodyByPrevChoice: {
        invite_now: '「鼯鼠邮差郑重点了点头，把蓝角披风认真系在脖子上，决定跑完今晚这趟就飞去旅人小院！」',
        prep_light: '「小鹿从台架借出一盏最不怕山风、照在黑猫毛上也不会糊成一团的守夜暖风灯交给我！」',
        default: '「定时快门木杆、暖风灯和小邮差一个不落地收拾好了！」',
      },
      replyOptions: [
        { id: 'group_shot', label: '约好回小院栅栏正中再摁快门', nextBookmark: '最后一次星坡返程，回小院拍新照' },
        { id: 'keep_lamp', label: '把暖风灯当成全院夜间路标', nextBookmark: '星坡最后一程归家，挂起守夜暖风灯' },
      ],
    },
    {
      step: 3,
      midpointNote: '「咔嚓一声！八只猫加一只咧嘴笑的鼯鼠邮差，一根胡须都没缺！」',
      title: '墨墨的终章来信 · 守夜暖风灯下的完整合影！',
      bodyByPrevChoice: {
        default:
          '「我们不用躲在木栏杆后边啦！守夜暖风灯亮在院门正当中，定好十秒快门绳，连黑炭似的墨墨脸颊都照得清清楚楚，尾巴整整齐齐摆在画面里！」',
      },
      extraItemNote: '🎉 墨墨五章故事圆满完结！获得结局纪念物【守夜暖风灯】与特别合照。',
      chapterEndIllustrationId: 'illust_momo_ending',
      endingKeepsakeId: 'ending_momo_lantern',
      chapterEndBookmark: '【寻影篇 · 五章圆满】守夜暖风灯照亮全院新合照',
    },
  ],
};

// 其余 6 猫各完整 3 章主线（9 节跨镇故事，含回信分支及专属结局纪念物）
const OTHER_SIX_CAT_CHAPTERS: Record<
  'huahua' | 'ali' | 'tuantuan' | 'diandian' | 'yindou' | 'nuonuo',
  Record<1 | 2 | 3, [MainlineStepScript, MainlineStepScript, MainlineStepScript]>
> = {
  huahua: {
    1: [
      {
        step: 1,
        midpointNote: '「蹲在风车篱笆边量步距，从石桥往烤窑数恰好七十八只猫步！」',
        title: '花花的第一封信 · 被麦捆挡住的岔口',
        bodyByPrevChoice: { default: '「原本石板路得绕大半圈麦田，我趁着露水没落干发现一条干草小坡！兔子还用面粉袋角指给我最防滑那截石级。」' },
        replyOptions: [
          { id: 'mark_roof', label: '顺手把能躲雨的屋檐也画上', nextBookmark: '再去麦穗镇补记每户躲雨屋檐' },
          { id: 'count_steps', label: '把具体步数折算成地图比例', nextBookmark: '再去麦穗镇核实小路步距比例' },
        ],
      },
      {
        step: 2,
        midpointNote: '「把炭笔削得扁平，一张麻纸正反画满三条不同雨天路线。」',
        title: '花花的第二封信 · 雨檐躲雨路线图',
        bodyByPrevChoice: {
          mark_roof: '「记下了三处伸出半尺宽的老瓦屋檐！哪怕突然阵雨也不用把背篓全淋透。」',
          count_steps: '「折算好每厘米大约对应十五步！这下阿狸追着风筝跑都不会走歪！」',
          default: '「绘好了烤窑通向水轮磨坊的无泥水捷径，连鼹鼠都借过去照着画门牌。」',
        },
        replyOptions: [
          { id: 'color_ink', label: '给晴雨路涂上不同深浅墨线', nextBookmark: '最后去麦穗镇校对一遍地图线' },
          { id: 'test_walk', label: '按自己画的新图完整走一趟', nextBookmark: '回麦穗镇用新画路线走回村口' },
        ],
      },
      {
        step: 3,
        midpointNote: '「折起来塞进邮差包刚好巴掌大，一展开麦穗全镇近道一清二楚！」',
        title: '花花的第三封信 · 麦穗近路图初卷成稿',
        bodyByPrevChoice: { default: '「从水轮磨坊抄近道走回村口竟然省了一半时候！第 2 章我要去河湾画涨水不湿爪的渡口近道！」' },
        extraItemNote: '麦穗地图篇完成！第 2 章线索已指向「河湾镇」。',
        chapterEndBookmark: '第2章 · 去河湾镇标出涨水也不湿脚的木桩近道',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「沿着河湾浅滩一节一节量石墩高度，湿木板边全画上了小三角。」',
        title: '花花 · 河湾退潮的干石墩线',
        bodyByPrevChoice: { default: '「水獭借我一根炭尺量出白漆线水位！原来涨水时只要绕过洗衣棚背后三块青石，爪子一滴水也不沾！」' },
        replyOptions: [
          { id: 'draw_tide', label: '标注每天涨落水的早晚记号', nextBookmark: '再去河湾画明涨潮干路标记' },
          { id: 'sketch_dock', label: '替白鹭裁缝画一张取衣捷径图', nextBookmark: '回河湾把近路草图拿给白鹭核对' },
        ],
      },
      {
        step: 2,
        midpointNote: '「被芦苇风吹得炭灰涂满鼻子尖，可图样看着真利索。」',
        title: '花花 · 白鹭晒布架后的晴雨表',
        bodyByPrevChoice: {
          draw_tide: '「用蓝笔标出涨潮改道线、棕笔标平潮捷径，一眼看过去绝不走冤枉路！」',
          sketch_dock: '「白鹭裁缝高兴极了，顺手剪下一条防水油布缝在我的地图边角！」',
          default: '「河湾八个主要路口全用防潮碳墨描齐啦！」',
        },
        replyOptions: [
          { id: 'wax_paper', label: '擦点薄蜂蜡防渡口露水', nextBookmark: '再去河湾收齐防水地图页' },
          { id: 'pack_roll', label: '卷进细竹筒里防折叠压痕', nextBookmark: '最后一趟去河湾校完潮汐小图' },
        ],
      },
      {
        step: 3,
        midpointNote: '「站到栈桥边收起炭笔，渡口来往的小猫都凑过来看我的新路图。」',
        title: '花花 · 河湾渡口地图入册！',
        bodyByPrevChoice: { default: '「水獭说只要按着这张图走，阴天也能稳稳踩着干木板上船！下一站要去竹影镇借竹鼠最耐磨的麻纸装订全图！」' },
        extraItemNote: '河湾篇完成！终章第 3 章已指向「竹影镇」。',
        chapterEndBookmark: '第3章（终）· 去竹影镇找山溪近路并用韧纸装订绘路屏',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「踏着溪边青苔一路数过来，竹桥转角竟然还有一截隐藏石台阶！」',
        title: '花花 · 竹影溪畔的隐蔽石阶',
        bodyByPrevChoice: { default: '「竹鼠纸匠替我铺开一大张双层韧竹宣纸！把麦穗、河湾跟竹影的近道全并到一张总图上，连熊猫茶师都伸头赞叹！」' },
        replyOptions: [
          { id: 'bind_wood', label: '用细竹片拼成折叠地图屏风', nextBookmark: '再赴竹影镇装裱全图折叠木框' },
          { id: 'paint_color', label: '拿竹叶汁染出青绿林荫路径', nextBookmark: '再赴竹影镇替小路总图上淡绿水彩' },
        ],
      },
      {
        step: 2,
        midpointNote: '「炭笔与绿汁刷上去的时候，风吹晒纸架哗哗奏着节拍。」',
        title: '花花 · 会指路的三花大屏风',
        bodyByPrevChoice: {
          bind_wood: '「细竹条搭起三折折页架，立在桌角一拉开就能看清三镇风向！」',
          paint_color: '「青绿山溪、麦黄田埂、蓝灰河湾，不用认字的小猫也能一秒看懂往哪走！」',
          default: '「一整卷晴雨两用近道全图终于校对到最后一笔！」',
        },
        replyOptions: [
          { id: 'stamp_paw', label: '在右下角按下花花三瓣签名章', nextBookmark: '最后一趟竹影镇迎回《绘路屏风》' },
          { id: 'wrap_bamboo', label: '请熊猫喝盏茶再扛回小院', nextBookmark: '竹影最后一程，捧着新绘路屏回院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「把新做好的折叠地图屏风搬回庭院啦，以后全村猫出门都不绕远！」',
        title: '花花的终章来信 · 六镇手绘近路屏落成！',
        bodyByPrevChoice: { default: '「三章跑遍麦田、渡口和青竹坡！我亲手画完并装裱了《六镇手绘近路屏》，就摆在旅人小院最亮堂的桌子边上！」' },
        extraItemNote: '🎉 花花三章故事圆满完结！获得结局纪念物【六镇手绘近路屏】。',
        endingKeepsakeId: 'ending_huahua_atlas',
        chapterEndBookmark: '【绘路篇 · 三章圆满】手绘近路屏挂进小院啦',
      },
    ],
  },
  ali: {
    1: [
      {
        step: 1,
        midpointNote: '「一头钻进青竹坡，敲一敲每根竹竿选出声音最脆又不重的那一节。」',
        title: '阿狸的第一封信 · 找竹节声音的诀窍',
        bodyByPrevChoice: { default: '「竹鼠纸匠教我拿爪背叩击老青竹：咚一声闷的太重，叮一声脆的刚好拿来做风筝脊背骨！」' },
        replyOptions: [
          { id: 'split_thin', label: '请竹鼠帮忙劈两条极细竹篾', nextBookmark: '再去竹影镇收下劈细的轻竹骨' },
          { id: 'test_paper', label: '顺道试摸晒纸架上的韧竹纸', nextBookmark: '回竹影镇挑一张韧性好的竹纸' },
        ],
      },
      {
        step: 2,
        midpointNote: '「晒纸架那排纸随风鼓起来的时候，声音简直像风筝真要上天！」',
        title: '阿狸的第二封信 · 会唱歌的竹韧纸',
        bodyByPrevChoice: {
          split_thin: '「细竹篾拿手指一弯就成优美大圆弧，松手刷一下弹回直条，弹性顶好！」',
          test_paper: '「刚揭下的长纤维手工竹纸，用力拽一角竟也没破！挂上风哨能响翻山头！」',
          default: '「凑齐两根柔韧主竹骨与三大张透光薄纸，就差回桥头扎起线结试飞！」',
        },
        replyOptions: [
          { id: 'add_tail', label: '接一条长红绸做风筝尾带', nextBookmark: '回竹影镇给新扎纸鸢接上红长尾' },
          { id: 'draw_cloud', label: '在纸面上涂个大爪印图案', nextBookmark: '回竹影镇试飞自己画的爪印纸鸢' },
        ],
      },
      {
        step: 3,
        midpointNote: '「站在青竹拱桥顶迎着山风放手一拉，纸鸢呼地冲出竹林梢头！」',
        title: '阿狸的第三封信 · 竹哨纸鸢初试飞',
        bodyByPrevChoice: { default: '「竹哨呜呜鸣起来，连熊猫茶师都仰头招爪！不过长风筝接力需要极韧麻线，下站去麦穗镇找兔子搓一条结实金麦线！」' },
        extraItemNote: '竹影扎鸢篇完成！第 2 章线索已指向「麦穗镇」。',
        chapterEndBookmark: '第2章 · 去麦穗镇搓一条不断线的结实长风筝线',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「风车呼呼吹过金黄麦田，这儿的平地风比竹林稳得像大床！」',
        title: '阿狸 · 麦田长风里的麻线轮',
        bodyByPrevChoice: { default: '「鼹鼠磨坊主从粮仓角落拎出一卷三股拧紧的亚麻面袋线！说哪怕刮大阵风都扯不断！」' },
        replyOptions: [
          { id: 'wax_cord', label: '替麻绳擦一层麦秸蜡防磨手', nextBookmark: '再去麦穗镇给风筝线涂光滑蜡层' },
          { id: 'tune_whistle', label: '拿空麦秆裁成双音小风哨', nextBookmark: '回麦穗镇装上双声风哨试试高空音色' },
        ],
      },
      {
        step: 2,
        midpointNote: '「线轮咕噜噜一圈圈往天上放，连风车翼尖都没我的纸鸢高！」',
        title: '阿狸 · 飞过风车顶端的红尾带',
        bodyByPrevChoice: {
          wax_cord: '「涂过蜡的线绳顺滑无比，攥在爪里放出一百丈都不打结！」',
          tune_whistle: '「双麦秆风哨嗡呜和鸣！整片麦田的野麻雀都跟着伴飞了三圈！」',
          default: '「顺风测出了最佳放飞仰角，长尾大纸鸢稳如小船飘在云底下！」',
        },
        replyOptions: [
          { id: 'relay_flag', label: '在长线上拴面红布当接力信标', nextBookmark: '再赴麦穗镇练好接力交接手势' },
          { id: 'bake_snack', label: '请兔子烤两个随身脆饼带着上坡', nextBookmark: '麦穗最后一趟，拿上战备线轴出发' },
        ],
      },
      {
        step: 3,
        midpointNote: '「线轮卷满啦，全镇朋友全收到风筝接力开幕的时间纸条！」',
        title: '阿狸 · 搓成不断长线，奔向星坡山顶！',
        bodyByPrevChoice: { default: '「竹骨、韧纸、金麻线全数齐备！终章去星坡最高的大风车坡口，把老一辈的山谷风筝接力真正飞亮整片夜空与早霞！」' },
        extraItemNote: '麦穗练线篇完成！终章第 3 章已指向「星坡镇」。',
        chapterEndBookmark: '第3章（终）· 上星坡镇山头放飞竹哨大纸鸢接力',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「扛着竹哨大纸鸢爬上星坡高台，山风一来尾带啪啪飞扬！」',
        title: '阿狸 · 星坡山顶的接力风口',
        bodyByPrevChoice: { default: '「小鹿帮我把大风车停在顺风位，鼯鼠邮差早已滑翔在前面半山坡等着凌空接棒！」' },
        replyOptions: [
          { id: 'launch_high', label: '迎着最猛山风全速跑出十步撒手', nextBookmark: '再赴星坡拉稳接力竹哨风筝' },
          { id: 'hang_lantern', label: '在小纸鸢尾巴缀一枚极轻发光纸星', nextBookmark: '再到星坡试飞带小星光的风筝' },
        ],
      },
      {
        step: 2,
        midpointNote: '「整条山谷都回荡起又脆又暖的竹哨嗡鸣，简直好听透了！」',
        title: '阿狸 · 划过半个山谷的接力弧线',
        bodyByPrevChoice: {
          launch_high: '「大纸鸢一口气直冲云缝！山下五镇的朋友仰头一看全能望见那抹橘红尾带！」',
          hang_lantern: '「挂上萤光纸星后，暮色里纸鸢就像一颗自己溜达出远门的大亮星！」',
          default: '「接力传棒丝滑无比，大纸鸢顺着顺风安稳划过了整座星坡峡谷！」',
        },
        replyOptions: [
          { id: 'fold_wing', label: '用红绳仔细收拢竹哨大翅膀带回院', nextBookmark: '最后一趟星坡返程，把大纸鸢带回家' },
          { id: 'invite_next', label: '和动物邻居约好下个顺风节再飞', nextBookmark: '从星坡抱着风筝冠军奖旗回小院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「跑回来时耳朵毛都还是被风吹翘的，今天真是太痛快啦！」',
        title: '阿狸的终章来信 · 长鸣竹哨大纸鸢归架！',
        bodyByPrevChoice: { default: '「从竹影挑骨、麦穗拧线到星坡接力飞天，山谷风筝接力终于重新鸣响！我把这架大功臣带回旅人小院立在檐下啦！」' },
        extraItemNote: '🎉 阿狸三章故事圆满完结！获得结局纪念物【长鸣竹哨大纸鸢】。',
        endingKeepsakeId: 'ending_ali_kite',
        chapterEndBookmark: '【纸鸢篇 · 三章圆满】大纸鸢安稳挂进小院廊檐啦',
      },
    ],
  },
  tuantuan: {
    1: [
      {
        step: 1,
        midpointNote: '「踩着缓慢松软的海沙，每走十步就想找块晒温石墩歇息一下。」',
        title: '团团的第一封信 · 晚风港最暖的石头',
        bodyByPrevChoice: { default: '「白沙滩最外侧那块扁圆花岗岩正晒透午后太阳，不烫毛也不冰爪，就是旁边浪声稍微大了一丢丢。」' },
        replyOptions: [
          { id: 'stall', label: '去浣熊旧货摊看看绒软垫', nextBookmark: '再赴晚风港挑一块棉绒午睡坐垫' },
          { id: 'booth', label: '试一试避海风的黄色小布棚', nextBookmark: '再赴晚风港布棚底试听白噪音' },
        ],
      },
      {
        step: 2,
        midpointNote: '「把肚子整个贴在厚绒布小垫子上时，眼皮忽然重得像挂了两只小石坠。」',
        title: '团团的第二封信 · 刚刚好助眠的潮汐节拍',
        bodyByPrevChoice: {
          stall: '「浣熊挑出一方旧棉布拼接海草坐垫，一压下去呼地陷出个圆坑坑，暖软透顶！」',
          booth: '「黄色布棚底刚好挡着歪海风，只剩浪花沙沙拍岸声，听三遍我就睡着了一个半小时。」',
          default: '「这趟不仅找到软垫，还发现码头的暖光小亭最适合听潮睡大觉！」',
        },
        replyOptions: [
          { id: 'carry_home', label: '想办法把它绑成小包背回院', nextBookmark: '再去晚风港拿回属于团团的小软垫' },
          { id: 'nap_again', label: '在晒满下午四点光的栈板多趴会', nextBookmark: '再去晚风港确认午睡最佳光线角' },
        ],
      },
      {
        step: 3,
        midpointNote: '「睡醒伸个长长懒腰，背着海草垫子却觉得阴天还要再加点干松暖气！」',
        title: '团团的第三封信 · 港湾海草垫还要烘烤松香',
        bodyByPrevChoice: { default: '「海草软垫弹性满分，就是海风湿气稍微有点重！海豹悄悄告诉我：扛去雾松镇半山陶窑边烤一午后松柴火，能香半年！」' },
        extraItemNote: '晚风寻垫篇完成！第 2 章线索已指向「雾松镇」。',
        chapterEndBookmark: '第2章 · 去雾松镇窑口晒暖烤松柴香的海草垫',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「慢慢吞吞爬上第一层松林石阶，半山烤窑正飘出暖洋洋热烘气。」',
        title: '团团 · 窑口石台上的烘睡垫日光浴',
        bodyByPrevChoice: { default: '「刺猬陶匠在窑顶留出一块不烫爪的温砖！我把海草软垫摊上去烘十分钟，湿海风瞬间全变成干松果香！」' },
        replyOptions: [
          { id: 'pine_fill', label: '往垫角塞一把干脆松针碎添香', nextBookmark: '再去雾松镇把软垫塞得更蓬松' },
          { id: 'tea_nap', label: '喝一口狐狸递来的热松子米茶', nextBookmark: '再去雾松镇找一张陪睡小暖茶毯' },
        ],
      },
      {
        step: 2,
        midpointNote: '「垫子变得热烘烘又香喷喷，一躺下去简直像晒进八只猫咪肚皮堆！」',
        title: '团团 · 松针香味的深度好梦',
        bodyByPrevChoice: {
          pine_fill: '「细碎晒干红松叶缝进角落以后，翻个身就有温柔沙沙声和清香！」',
          tea_nap: '「狐狸替我把一盏微光纸灯压在垫角防起风，这觉睡到山雾漫上来才醒。」',
          default: '「烘完的软垫像云朵一般弹软暖和！」',
        },
        replyOptions: [
          { id: 'ask_pillow', label: '顺路打听哪里的夜眠枕芯最软', nextBookmark: '雾松最后一躺，准备搬去星坡试睡' },
          { id: 'roll_warm', label: '卷起来包紧别散了刚刚烘好的暖气', nextBookmark: '再去雾松镇抱回烘香小软垫' },
        ],
      },
      {
        step: 3,
        midpointNote: '「抱着暖乎乎松香睡垫下来，最后再去星坡屋顶试试晚上睡有多香！」',
        title: '团团 · 烘透松香，最后一试在星坡',
        bodyByPrevChoice: { default: '「海风弹性加上松窑干暖，就差在夜里数着星星测一次防风绒罩！终章上星坡镇找小鹿，做成十全十美的听潮睡窝回小院！」' },
        extraItemNote: '雾松烘香篇完成！终章第 3 章已指向「星坡镇」。',
        chapterEndBookmark: '第3章（终）· 去星坡镇缝好绒边做成终极睡窝带回家',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「把烘暖的垫子铺在观星露台背风角，连山顶月光都是温柔蓝的。」',
        title: '团团 · 观星露台边加一圈防风绒边',
        bodyByPrevChoice: { default: '「鹿观星师从箱底挑出一条厚羊绒围边帮我沿垫子外缘绕了一整圈！这么一来整只蓝灰猫滚进去都不漏风！」' },
        replyOptions: [
          { id: 'add_rim', label: '把边缘缝高两寸好搭下巴', nextBookmark: '再赴星坡试搭下巴睡姿舒适度' },
          { id: 'star_tag', label: '绣一枚月亮印好认出昼夜两面', nextBookmark: '再到星坡缝好睡眠冠军小标' },
        ],
      },
      {
        step: 2,
        midpointNote: '「打个绵长哈欠闭眼试躺——听见远风车咯吱咯吱慢转像八音盒。」',
        title: '团团 · 终于通过百次试睡检验！',
        bodyByPrevChoice: {
          add_rim: '「加高绒边刚好托住圆圆腮帮子！一趴上去鼻尖热乎乎再也不凉！」',
          star_tag: '「翻过来白日透气海草面、夜间暖融长毛面，四季八时全都满分！」',
          default: '「小鹿连连赞叹这只圆睡窝简直像从梦里长出来的！」',
        },
        replyOptions: [
          { id: 'roll_home', label: '慢悠悠背着冠军睡窝走下山坡', nextBookmark: '最后一程星坡返程，回小院摊开大睡窝' },
          { id: 'share_cat', label: '回家先让小橘也试滚一圈看看', nextBookmark: '抱着绒睡窝稳稳走回旅人小院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「终于不用再四处试躺硬石头啦，我的小院角就是全村最舒服的地方！」',
        title: '团团的终章来信 · 听潮海草绒睡窝搬进院角！',
        bodyByPrevChoice: { default: '「跨过晚风白沙、雾松烤窑和星坡夜色，终于做成这个不烫毛也不冰爪的【听潮海草绒睡窝】！以后阴天大伙也能一块儿打瞌睡啦！」' },
        extraItemNote: '🎉 团团三章故事圆满完结！获得结局纪念物【听潮海草绒睡窝】。',
        endingKeepsakeId: 'ending_tuantuan_cushion',
        chapterEndBookmark: '【寻眠篇 · 三章圆满】听潮绒睡窝已经摊在院角啦',
      },
    ],
  },
  diandian: {
    1: [
      {
        step: 1,
        midpointNote: '「小笔记本已经翻写四页！狐狸讲一字我记两句！」',
        title: '点点的第一封信 · 狐狸灯匠的用胶秘闻',
        bodyByPrevChoice: { default: '「刺猬烤窑火候、狐狸自熬糯米糊粘纸法全被我一字不漏原话记下来！原来灯纸要趁微潮粘贴才最服帖不皱！」' },
        replyOptions: [
          { id: 'draw_head', label: '顺便请他们画个自画像签名', nextBookmark: '再去雾松镇找大家签名小报插图' },
          { id: 'ask_story', label: '再多问一个半山夜路旧闻', nextBookmark: '再去雾松镇续采两则夜灯趣事' },
        ],
      },
      {
        step: 2,
        midpointNote: '「笔记本写完半本啦！手酸就叼根海苔条咬一咬接着写！」',
        title: '点点的第二封信 · 刺猬与灯笼的三段趣事',
        bodyByPrevChoice: {
          draw_head: '「刺猬小心按下沾着橘泥印的小刺球爪印！狐狸画了个摇尾巴轮廓，小报头版插画有啦！」',
          ask_story: '「刺猬讲起去年有只夜跑小飞鼠嫌路暗，狐狸便沿台阶一口气连挂十二盏暖灯至今夜夜亮着！」',
          default: '「采访本里密密麻麻记满最地道口语对白，连读三遍都活灵活现。」',
        },
        replyOptions: [
          { id: 'title_paper', label: '给小报想个响亮好记的名字', nextBookmark: '再去雾松镇定下第一版大字标题' },
          { id: 'proofread', label: '回院前请两位居民再核对一遍', nextBookmark: '回雾松镇复核采访原话准备印刷' },
        ],
      },
      {
        step: 3,
        midpointNote: '「墨水干透啦！第一刊刚收齐雾松特稿，不过大伙都催着看晚风港旧货逸事！」',
        title: '点点的第三封信 · 雾松特稿采毕，下一站海港号外',
        bodyByPrevChoice: { default: '「《喵村手写小报》雾松特刊大受欢迎！读者纷纷点名打听晚风港那些会响的旧货故事，第 2 章立刻拎笔赶海风！」' },
        extraItemNote: '雾松采风篇完成！第 2 章线索已指向「晚风港」。',
        chapterEndBookmark: '第2章 · 去晚风港采访灯塔老守夜与旧货摊秘辛',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「铅笔头用麻绳吊在脖子上！木栈海风吹不飞半页稿！」',
        title: '点点 · 晚风灯塔下的海浪笔记',
        bodyByPrevChoice: { default: '「海豹守塔人一边擦黄铜灯罩，一边数出过去五年照亮过十二条迷路渔船的老故事，我每句都标上了重点红圈！」' },
        replyOptions: [
          { id: 'ask_bottle', label: '向浣熊打听捡到过最奇特漂流瓶', nextBookmark: '再去晚风港挖一挖摊底旧货传奇' },
          { id: 'draw_lighthouse', label: '当场替守塔海豹描一张速写插图', nextBookmark: '回晚风港补全海港版面插画栏' },
        ],
      },
      {
        step: 2,
        midpointNote: '「摊在旧木箱上抄写速度飞快，浣熊顺手递了颗话梅糖润嗓子！」',
        title: '点点 · 旧货木摊的寻主小故事专栏',
        bodyByPrevChoice: {
          ask_bottle: '「浣熊从箱底掏出一只在漂流瓶里养出的迷你干苔球，说是三年前从河湾上游顺水漂下来哒！」',
          draw_lighthouse: '「画完以后海豹憨厚笑着在纸角按了个湿润前鳍小印章，绝对是头版爆款！」',
          default: '「整整四页港口见闻全记满笑声与海潮语气词！」',
        },
        replyOptions: [
          { id: 'edit_column', label: '加开一行「旧物失物招领角」', nextBookmark: '再去晚风港校完海港特刊末页' },
          { id: 'head_wheat', label: '听说麦穗烤窑有早起八卦准备出发', nextBookmark: '结束晚风采访，转战麦穗镇炉火早谈' },
        ],
      },
      {
        step: 3,
        midpointNote: '「海港版样张贴出去那天，连海鸥都落在木桩边低头读了两行！」',
        title: '点点 · 港口特刊爆满，终章去麦穗采写！',
        bodyByPrevChoice: { default: '「连载两期小报全被大家抢着借传看！最后一站去麦穗镇烤窑炉边记下晨炉早谈与磨坊笑话，回家就可以装订成合订报架啦！」' },
        extraItemNote: '晚风港篇完成！终章第 3 章已指向「麦穗镇」。',
        chapterEndBookmark: '第3章（终）· 去麦穗镇采访早炉趣事并做小院报架',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「还没亮透呢我就蹲在砖炉门口啦！兔子正往案板啪啪甩面团！」',
        title: '点点 · 麦穗晨炉第一声烤响采访',
        bodyByPrevChoice: { default: '「原来每天最早起床的不是小鸟，是磨坊地下推面筛的小鼹鼠和试炉温的兔子！两个欢喜冤家拌嘴的话实在太逗啦！」' },
        replyOptions: [
          { id: 'quote_mole', label: '原汁原味记下鼹鼠打喷嚏口癖', nextBookmark: '再去麦穗镇补写炉边对话集' },
          { id: 'order_print', label: '借兔子的橡木印章印小报刊头', nextBookmark: '回麦穗镇用小麦木印印出整齐刊头' },
        ],
      },
      {
        step: 2,
        midpointNote: '「每份报纸香喷喷还带着一点烤麦皮的热气！」',
        title: '点点 · 三镇合订《喵村号外》付印！',
        bodyByPrevChoice: {
          quote_mole: '「大伙读到鼹鼠捂着沾满面粉的鼻子讲『阿嚏，新粉最甜』那句全都笑弯腰！」',
          order_print: '「每张刊头右上角都盖着一枚圆润麦穗木印章，简直像镇上正式报社出的刊！」',
          default: '「三座风格迥异小镇的人物专访合订成一本厚实刊物！」',
        },
        replyOptions: [
          { id: 'build_rack', label: '拿几块旧面粉箱木板钉个院用报架', nextBookmark: '最后一趟麦穗镇迎回小报木报架' },
          { id: 'send_all', label: '先送每位受访朋友一张亲笔签名样报', nextBookmark: '麦穗最后一程，抱紧合订版回小院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「铅笔写秃了三根，但以后小院再也不会一天只有几行字那么冷清啦！」',
        title: '点点的终章来信 · 《喵村小报》报架进驻小院！',
        bodyByPrevChoice: { default: '「三镇人物传记、窑口秘方、海港漂流记与麦炉早谈全数装订完毕！亲手立起【喵村小报木报架】，随时翻给八只猫念新闻！」' },
        extraItemNote: '🎉 点点三章故事圆满完结！获得结局纪念物【喵村小报木报架】。',
        endingKeepsakeId: 'ending_diandian_press',
        chapterEndBookmark: '【小报篇 · 三章圆满】小报木报架已经立在院里啦',
      },
    ],
  },
  yindou: {
    1: [
      {
        step: 1,
        midpointNote: '「把无名木盒端正捧到旧磨坊石门口，每个划痕都不敢弄花。」',
        title: '银豆的第一封信 · 磨坊门柱的同款麦穗刻痕',
        bodyByPrevChoice: { default: '「鼹鼠老磨坊师用爪指轻抚木盒底边，点头说：三十年前确曾刻过这麦穗轮印！但这风铃当年是送给过冬来买粉的旅人！」' },
        replyOptions: [
          { id: 'ask_baker', label: '再去问问早年的兔子师傅', nextBookmark: '再去麦穗镇找兔子打听旧人名字' },
          { id: 'ring_bell', label: '摇响铜风铃请周围动物听听声', nextBookmark: '回麦穗镇摇响老风铃寻认铃人' },
        ],
      },
      {
        step: 2,
        midpointNote: '「风铃在微风里清脆响了两声，磨坊小溪好像也停下水声仔细听。」',
        title: '银豆的第二封信 · 原来铃铛传了两位老友',
        bodyByPrevChoice: {
          ask_baker: '「兔子想了好一阵子，说早年有只老花猫搬来喵村前把风铃系在运粮木车上，走时落在了仓库角落！」',
          ring_bell: '「铃声传进烤窑院子里！兔子猛然记起，那竟然是当年建起喵村『旅人小院』的老站长系在驿车上的防雨铃！」',
          default: '「顺藤摸瓜查清木盒来历：原来风铃原本就属于咱们旅人小院第一位照看人！」',
        },
        replyOptions: [
          { id: 'polish_bell', label: '用干细布替铜风铃仔细擦亮', nextBookmark: '回麦穗镇在盒盖补齐完整归属牌' },
          { id: 'pack_wheat', label: '在木盒里垫上两枝干燥金色麦穗', nextBookmark: '回麦穗镇核对当年寄送木盒纸单' },
        ],
      },
      {
        step: 3,
        midpointNote: '「叮铃——找到第一段源头后，兔子说当年的手抄托运纸签保管在竹影镇！」',
        title: '银豆的第三封信 · 去竹影查当年的托运纸签',
        bodyByPrevChoice: { default: '「原来老站长替各镇送年礼时还留下过一张纸账！虽然已经知道铃铛原本挂在小院，但守信的银豆一定要亲自把当年没盖齐的签章核清！」' },
        extraItemNote: '麦穗查印篇完成！第 2 章线索已指向「竹影镇」。',
        chapterEndBookmark: '第2章 · 去竹影镇找当年驿车托运签纸核对时间',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「竹林阴凉得很，每捆陈年账册用麻线捆得好好的摆在二楼架上。」',
        title: '银豆 · 竹影老架上的陈年纸单',
        bodyByPrevChoice: { default: '「竹鼠纸匠小心搬下当年旧纸单箱！翻到秋天那一叠时，真找到一张写着『铜风铃一匣寄往旧港转喵村驿舍』的薄纸条！」' },
        replyOptions: [
          { id: 'copy_receipt', label: '照原样抄下一份签收存根', nextBookmark: '再去竹影镇补全老站长回执记录' },
          { id: 'clean_stamp', label: '请竹鼠帮忙替盒子新配一张防潮衬纸', nextBookmark: '回竹影镇收妥带竹清香的新衬纸' },
        ],
      },
      {
        step: 2,
        midpointNote: '「喝下一口温竹叶茶，终于觉得心里那块悬着的石头落地一半。」',
        title: '银豆 · 那张纸单记着的暖心旧话',
        bodyByPrevChoice: {
          copy_receipt: '「存根背后还有一行老站长留下的小字：『风吹铃响，便是远行同伴将近门前之信』！」',
          clean_stamp: '「竹鼠压出的细竹纹托底纸刚好贴紧铜铃壁，一点也不磕碰旧漆。」',
          default: '「老账记录分毫不差！原来铃铛最后一段转交记录就在晚风港。」',
        },
        replyOptions: [
          { id: 'keep_paper', label: '把竹影抄出的旧字条塞回盒内层', nextBookmark: '再去竹影镇核对最后一栏签收名' },
          { id: 'head_port', label: '准备下山前往海风里的晚风港', nextBookmark: '准备动身去晚风港完成最后交接签收' },
        ],
      },
      {
        step: 3,
        midpointNote: '「每条经手人线头都接严实了！最后一趟去晚风港补上当年没盖全的驿章。」',
        title: '银豆 · 纸账清清楚楚，转去晚风港归位！',
        bodyByPrevChoice: { default: '「麦穗的铃与竹影的纸终于严丝合缝！终章奔赴晚风港旧货摊，让当年替驿车修环扣的老摊友盖完最后一印，就把这枚老站长风铃郑重挂回小院门前！」' },
        extraItemNote: '竹影查账篇完成！终章第 3 章已指向「晚风港」。',
        chapterEndBookmark: '第3章（终）· 去晚风港补全挂绳归位，迎老铜铃挂回小院',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「海潮拍上栈道，浣熊一听摇响这声脆响铜音立刻丢下起子凑过来！」',
        title: '银豆 · 晚风摊前认出原装铜环',
        bodyByPrevChoice: { default: '「浣熊从货架最里层摸出一截同色浸蜡海绳和铜扣！说当年就是差这个原装防风绳扣，铃铛才一直借放箱底没寄回小院！」' },
        replyOptions: [
          { id: 'fit_ring', label: '亲手把防风铜环与防锈海绳系紧', nextBookmark: '再去晚风港试听海风里的铜铃清音' },
          { id: 'stamp_end', label: '请海豹和浣熊在老字据上按下完工章', nextBookmark: '再去晚风港取回圆满结案的小木盒' },
        ],
      },
      {
        step: 2,
        midpointNote: '「系上原装海风防锈绳扣再轻轻一晃，铃声居然比从前清亮十倍！」',
        title: '银豆 · 兜兜转转二十年，铃声清亮归位',
        bodyByPrevChoice: {
          fit_ring: '「哪怕刮九级海风也绝不会散结啦！铃舌落音清脆悠远！」',
          stamp_end: '「两枚海港印章红通通地并排落在本子末页，这一趟托付圆满结案！」',
          default: '「老木盒装妥、防雨铜风铃擦亮如新，终于准备挂回它原本守望的位置！」',
        },
        replyOptions: [
          { id: 'walk_home', label: '郑重捧着木盒走回旅人小院', nextBookmark: '最后一趟晚风返程，把老站长铜铃挂上门柱' },
          { id: 'ring_once', label: '朝灯塔方向再摇两声告辞作别', nextBookmark: '拎着防雨铜风铃稳稳回到喵村小院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「挂进旅人小院廊檐正中那一刻，院里的风一吹过就响起清亮叮铃！」',
        title: '银豆的终章来信 · 老站长防雨铜风铃回院！',
        bodyByPrevChoice: { default: '「跨越三座镇子补齐当年每一道转交契约，守信的银豆把【老站长防雨铜风铃】重新悬在了旅人小院大门旁，往后谁出门归家它都记得清！」' },
        extraItemNote: '🎉 银豆三章故事圆满完结！获得结局纪念物【老站长防雨铜风铃】。',
        endingKeepsakeId: 'ending_yindou_bell',
        chapterEndBookmark: '【归铃篇 · 三章圆满】老铜铃挂在院门边替大伙迎风报喜啦',
      },
    ],
  },
  nuonuo: {
    1: [
      {
        step: 1,
        midpointNote: '「夜晚站在高坡风口，把自己织的厚羊毛围巾又多绕了一圈暖暖耳尖。」',
        title: '糯糯的第一封信 · 星坡山坡的第一夜',
        bodyByPrevChoice: { default: '「这是第一次不在喵村木廊睡觉，原本真怕黑，可小鹿替我把观星塔二层窗灯全留到了天亮。」' },
        replyOptions: [
          { id: 'gift_scarf', label: '剪一段新毛线系在邮筒把手边', nextBookmark: '再去星坡镇看那段绒线陪着邮筒过夜' },
          { id: 'watch_star', label: '站在木栏杆边多看十分钟蓝天星群', nextBookmark: '再去星坡镇数一数昨夜看过的亮星' },
        ],
      },
      {
        step: 2,
        midpointNote: '「早晨被山腰石磨麦粥味叫醒，发现一点也不想急着哭鼻子回家啦！」',
        title: '糯糯的第二封信 · 暖毛线与漫天银星',
        bodyByPrevChoice: {
          gift_scarf: '「那截鹅黄毛线小流苏系在绿红老邮筒上，清晨赶早班的鼯鼠邮差路过还赞说看一眼心里就软乎！」',
          watch_star: '「鹿观星师把一条厚麻毯搭在我背上教我看星座连线，原来黑夜里处处都有温暖亮光。」',
          default: '「喝完一杯温甘草羊奶，浑身被软毛线包裹着真舒服，心里也一点一点更有力量了。」',
        },
        replyOptions: [
          { id: 'knit_end', label: '趁山坡晒阳收好围巾最后三针', nextBookmark: '再到星坡镇完成长围巾最后收针' },
          { id: 'send_card', label: '在老木邮筒给院里寄张明信片', nextBookmark: '再赴星坡亲手把完成信寄回小院' },
        ],
      },
      {
        step: 3,
        midpointNote: '「敢独自睡过山坡夜空以后，我想顺道织一条够八只猫盖的暖毛毯！」',
        title: '糯糯的第三封信 · 还想学染温暖蜜色毛线',
        bodyByPrevChoice: { default: '「既然连星坡黑夜都不再害怕，胆小鬼糯糯生出一个好大的心愿：去雾松镇请狐狸用松花和草木替我染一捆夜光也亮暖的大毛线，给院里织一条大毛毯！」' },
        extraItemNote: '星坡独行篇完成！第 2 章线索已指向「雾松镇」。',
        chapterEndBookmark: '第2章 · 去雾松镇跟狐狸学草木染织大毛毯的暖色毛线',
      },
    ],
    2: [
      {
        step: 1,
        midpointNote: '「松雾散在石梯边，狐狸把铜染锅生得暖暖和和冒热气。」',
        title: '糯糯 · 雾松石阶旁的草木暖锅染线',
        bodyByPrevChoice: { default: '「把山菊花瓣和金松粉放进温水慢慢熬煮，白蓬蓬的新羊毛一放进去立刻染成软甜蜂蜜色，摸起来顺极了！」' },
        replyOptions: [
          { id: 'blend_cream', label: '留一半本白毛线好拼成甜格纹', nextBookmark: '再去雾松镇把两种暖色线晾在松风里' },
          { id: 'dry_hearth', label: '借刺猬暖窑边多晒两个钟头', nextBookmark: '回雾松镇抱回蓬蓬干爽的新线团' },
        ],
      },
      {
        step: 2,
        midpointNote: '「抱住刚晾干的一大捆暖色绒球，感觉连耳朵尖都热乎融融的！」',
        title: '糯糯 · 织起一角柔软格子暖毯',
        bodyByPrevChoice: {
          blend_cream: '「鹅黄配米白格子纹织了一掌宽，连路过的小鸟都想落上面踩一脚试试软度！」',
          dry_hearth: '「晒过半山暖窑的线团自带干松木甜香，织进毛毯怎么捂都不潮！」',
          default: '「双股长毛线已经编到一半多啦！」',
        },
        replyOptions: [
          { id: 'head_river', label: '听说河湾夜雾微凉想去试试保暖', nextBookmark: '带着编织针前往河湾镇送暖试试' },
          { id: 'pack_needles', label: '拿粗竹针别紧未完的毛线脚圈', nextBookmark: '最后一趟雾松镇收好毛线篮出发' },
        ],
      },
      {
        step: 3,
        midpointNote: '「大毛毯织过三分之二了，终章去河湾镇水边递一份热毛线温暖！」',
        title: '糯糯 · 织满松香，下趟去河湾送给渡口老友！',
        bodyByPrevChoice: { default: '「以前总是缩在屋角被人照顾的小白猫，如今攒够了手心暖意要去风最大的河湾渡口送暖啦！最后在那里收针结毯，把满满暖意捧回旅人小院！」' },
        extraItemNote: '雾松染线篇完成！终章第 3 章已指向「河湾镇」。',
        chapterEndBookmark: '第3章（终）· 去河湾渡口替朋友们挡晚风，完工大暖毯带回家',
      },
    ],
    3: [
      {
        step: 1,
        midpointNote: '「傍晚渡口风果然冷丝丝的，不过我一点没打哆嗦还赶紧掏出竹织针！」',
        title: '糯糯 · 河湾晚风里的最后半排起针',
        bodyByPrevChoice: { default: '「水獭船主和白鹭裁缝见我一个人抱着比身子还大的毛线团走上栈桥，连忙递来温汤让我躲进木雨棚里赶最后收尾！」' },
        replyOptions: [
          { id: 'weave_tassel', label: '在毯角多编八个小蓬蓬毛球', nextBookmark: '再去河湾渡口挑出最后收紧的流苏球' },
          { id: 'drape_friends', label: '刚一完工就请水獭先搭肩试盖五秒', nextBookmark: '回河湾把第一阵暖气分享给朋友' },
        ],
      },
      {
        step: 2,
        midpointNote: '「剪断最后一根线头！毛毯展开以后能盖住整个石桌那么宽大！」',
        title: '糯糯 · 八个小毛球一起垂落在晚风里',
        bodyByPrevChoice: {
          weave_tassel: '「每只小毛球对应小院里一只小伙伴的颜色！水獭数了一遍笑得眼睛弯成月牙！」',
          drape_friends: '「水獭披上去拍拍毛叹气：真比晒太阳的木船板还暖整整一倍呀！」',
          default: '「白鹭裁缝夸赞针脚细密匀称得连老缝纫机都比不上！」',
        },
        replyOptions: [
          { id: 'fold_cozy', label: '抱紧松软大毛毯踏上归家小路', nextBookmark: '最后一程河湾返程，把暖毛毯抱进小院' },
          { id: 'wave_good', label: '跟渡口的朋友大力挥爪道别', nextBookmark: '勇敢小糯糯带着手工厚毛毯回家咯' },
        ],
      },
      {
        step: 3,
        midpointNote: '「迈进院门啦！快来看我独自织完带回来给大家过冬天的厚毛毯！」',
        title: '糯糯的终章来信 · 星夜手织暖毛毯铺满小院！',
        bodyByPrevChoice: { default: '「不再是那个不敢一个人走夜路的小胆小鬼啦！从星坡独宿、雾松染线到河湾晚风收针，我织好了【星夜手织暖毛毯】，要和七只猫姐妹兄弟一起盖过整整一冬天！」' },
        extraItemNote: '🎉 糯糯三章故事圆满完结！获得结局纪念物【星夜手织暖毛毯】。',
        endingKeepsakeId: 'ending_nuonuo_scarf',
        chapterEndBookmark: '【织暖篇 · 三章圆满】星夜厚毛毯已经叠放在小院啦',
      },
    ],
  },
};

export function getMainlineChapterScripts(
  catId: CatId,
  chapter: 1 | 2 | 3 | 4 | 5
): [MainlineStepScript, MainlineStepScript, MainlineStepScript] | null {
  if (catId === 'xiaoju') return XIAOJU_CHAPTERS[chapter];
  if (catId === 'momo') return MOMO_CHAPTERS[chapter];
  if (chapter <= 3) return OTHER_SIX_CAT_CHAPTERS[catId][chapter as 1 | 2 | 3];
  return null;
}

// 兼容保留既有引用（tests 与河湾章节）
export const RIVERBEND_MAINLINE: Record<'xiaoju' | 'momo', [MainlineStepScript, MainlineStepScript, MainlineStepScript]> = {
  xiaoju: XIAOJU_CHAPTERS[1],
  momo: MOMO_CHAPTERS[1],
};

// ==================== 6 镇 × 8 段 = 48 段公共日常见闻 ====================

export const RIVERBEND_DAILY_LETTERS: Array<{ title: string; midpoint: string; body: string }> = [
  { title: '河湾见闻 · 雨棚滴水', midpoint: '「雨停了一阵，棚角还在往下滴水。」', body: '「雨从棚顶滴到空桶里，一声比一声高。船主进屋取了碗，回来时桶已经满了。」' },
  { title: '河湾见闻 · 对岸晾衣绳', midpoint: '「对岸晒出一排白布，风一吹像小帆。」', body: '「河对面挂着两排白围裙。白鹭裁缝收掉一条，夕阳就从那里照到渡口来。」' },
  { title: '河湾见闻 · 缆桩白漆线', midpoint: '「水波一晃一晃，快碰到木桩那道白印子了。」', body: '「缆桩上有道白漆。上午还露着半指，吃完饭，水刚刚碰到它。」' },
  { title: '河湾见闻 · 水波芦苇尺', midpoint: '「船帮外头晃过两片嫩绿芦苇叶。」', body: '「蹲在栈道最外沿数河水拍木柱的声音，一二三，每次水退下去都留下圈新水痕。」' },
  { title: '河湾见闻 · 白鹭的银针线', midpoint: '「裁缝屋檐下晒着半匹带细碎白花的蓝布。」', body: '「白鹭裁缝给我摸了一小块浆平的绵麻边角料，凉丝丝软乎乎，说是刚洗完过太阳。」' },
  { title: '河湾见闻 · 空鱼筐椅子', midpoint: '「把倒扣旧竹筐当板凳坐了半晌，上面竟不扎尾巴！」', body: '「渡口正午没什么船来，和水獭分吃半颗煮红薯，两个人对着水面一声没吱，舒服极了。」' },
  { title: '河湾见闻 · 新刷船舷绿漆', midpoint: '「今天船尾刚补好半边清漆，凑太近会被沾在胡须上。」', body: '「船主笑眯眯拿稻草扎出条小圈让我踩脚印看水位，才不叫我踩脏湿漆。」' },
  { title: '河湾见闻 · 渡口暮色水雾', midpoint: '「天边快落下去时，水面轻轻浮上一层淡粉水雾。」', body: '「水雾贴着水皮缓缓往上游漂，我缩紧前爪看了好一会才起身回家。」' },
];

export const MISTSONG_DAILY_LETTERS: Array<{ title: string; midpoint: string; body: string }> = [
  { title: '雾松漫游 · 窑口暖风', midpoint: '「沿着白石阶往上走，半山飘来一股烤松柴味。」', body: '「刺猬陶匠把新揉好的泥坯排在木架上。窑口暖烘烘的，我在石阶边揣着爪打了个小盹。」' },
  { title: '雾松漫游 · 檐角试灯', midpoint: '「林子里起雾了，前面屋檐下亮起一盏暖橘灯。」', body: '「狐狸灯匠拿细竹篾扎了一盏圆灯笼，挂上去转了半圈，暖光刚好落在我脚尖前头。」' },
  { title: '雾松漫游 · 三层石阶', midpoint: '「爬上第二层平台，回头能望见山脚的松树尖。」', body: '「这里的石阶叠了三层，风吹过松针沙沙响。捡了一小片干松果壳夹在信纸里带回来。」' },
  { title: '雾松漫游 · 泥坯上印朵梅花', midpoint: '「刺猬递我半截小木棒，允许在废泥杯底盖个爪纹。」', body: '「盖下去歪歪扭扭一个四瓣梅花印！刺猬说明天出窑就借去搁小笔。」' },
  { title: '雾松漫游 · 竹篾花纸屑', midpoint: '「灯铺地上满是剪下来的赤红与鹅黄细纸条。」', body: '「挑了两片最轻巧的金黄剪纸花贴在帽沿边走一圈，风一吹微微翻动可好玩了。」' },
  { title: '雾松漫游 · 早雾散开那一秒', midpoint: '「原先看不见头顶松树尖，突然吹来一阵暖风就全露出来！」', body: '「松针顶上挂着亮晶晶一排小露珠，像谁顺手在每根树枝点起白亮小灯泡。」' },
  { title: '雾松漫游 · 松果滚台阶', midpoint: '「刚坐稳看远山，一颗圆松果咚咚哒哒顺着石级一路滚到底。」', body: '「追下去捡回来放回树根，结果没走三步又听见树顶落下来第二颗！」' },
  { title: '雾松漫游 · 守灯人热松子茶', midpoint: '「临走狐狸把灶上留着的大陶壶晃两下，给我倒半碗热茶。」', body: '「热松子茶有一股甜甜干木头味道，喝完浑身毛茸茸都干爽起来。」' },
];

export const TOWN_DAILY_LETTERS: Record<DestinationTownId, Array<{ title: string; midpoint: string; body: string }>> = {
  riverbend: RIVERBEND_DAILY_LETTERS,
  mistsong: MISTSONG_DAILY_LETTERS,
  wheatfield: [
    { title: '麦穗见闻 · 炉前温牛奶', midpoint: '「刚走到砖炉边，面包甜味扑满全身！」', body: '「兔子往烤架角落摆了一碟温小麦粥，说早晨早起的猫儿路过都可以免费舔两口。」' },
    { title: '麦穗见闻 · 风车下数云朵', midpoint: '「老木风车转呀转，每圈刚好把天空切出蓝块。」', body: '「背靠着麦垛堆看白风翼划过天边，眨眨眼就不知不觉眯过去十分钟。」' },
    { title: '麦穗见闻 · 水轮击出的小水花', midpoint: '「站在石拱桥低头看下面转动的橡木大轮。」', body: '「水轮每往下踩一格就撒出漫天白水花，阳光照上去还能闪出一刹那彩虹弧！」' },
    { title: '麦穗见闻 · 鼹鼠的筛面筛', midpoint: '「磨坊窗户啪嚓打开，飘出一点白细面粉。」', body: '「鼹鼠探着黑溜溜圆鼻尖跟我摆摆手，又埋头抱起下一大袋金色小麦粒子去倒漏斗。」' },
    { title: '麦穗见闻 · 新麦束的蝴蝶结', midpoint: '「田边农夫把麦捆全绑上了漂亮的草绳扣。」', body: '「抱住最大的那一束麦草磨了磨胡须，沙沙响着满满晒了一天太阳的味道。」' },
    { title: '麦穗见闻 · 小面包试吃边角', midpoint: '「出炉时烤边有一小块焦黄脆疙瘩，正好落我手里。」', body: '「咬起来咯吱咯吱脆！兔子说每次刚揭窑盖的最边缘那几口永远最香。」' },
    { title: '麦穗见闻 · 石径野白菊', midpoint: '「小石板路缝里窜出几朵米白色野雏菊，随风点点头。」', body: '「怕踩断花茎每次都大大迈步跨过去，结果回头发现两步三步一路踩成跳格子。」' },
    { title: '麦穗见闻 · 面袋子上的印章', midpoint: '「麻袋口正正印着一个饱满可爱的麦穗圈橡木印。」', body: '「凑过去吸了一口麻袋布，里面全是未曾加过糖的原麦天然甜气。」' },
  ],
  bambooshade: [
    { title: '竹影见闻 · 青石板踩水音', midpoint: '「浅绿山溪清澈极了，水底圆石头都能看得清颗粒。」', body: '「踩在露出水面的圆石头上跳来跳去，尾巴尖小心翘得高高的绝不湿水。」' },
    { title: '竹影见闻 · 竹鼠晒纸沙沙声', midpoint: '「几张手工棉竹纸排着队晒在上午木架子上。」', body: '「每次林间清风吹拂晒纸木架，一张接一张纸面飘荡起来沙沙合奏像在写诗。」' },
    { title: '竹影见闻 · 茶寮热炭暖茶', midpoint: '「小茶寮泥炉底下烧着圆炭，上面粗陶壶噗噗冒泡。」', body: '「熊猫茶师什么也没催，静静替我倒了半盏带点嫩竹清苦回甘的暖茶。」' },
    { title: '竹影见闻 · 苇席下的斑驳光', midpoint: '「竹棚苇帘漏下来的细日光斑落满木方桌。」', body: '「试着用爪背把地上晃动的圆形小光斑抓在掌心，抬开手光斑还是乖乖跳在手背上！」' },
    { title: '竹影见闻 · 山风吹弯青竹梢', midpoint: '「抬头望竹林半空，整片翠海一块儿朝西缓缓弯腰。」', body: '「绿影子压着绿影子摇曳不停，听着沙沙响心里半点琐事都没剩下了。」' },
    { title: '竹影见闻 · 苔球石径微凉', midpoint: '「溪岸边每一块大卵石上都披着软绒绿青苔。」', body: '「坐下一角绿毛毡般厚实光滑，整条腿立刻凉爽舒适了下来。」' },
    { title: '竹影见闻 · 借一片嫩竹叶作信签', midpoint: '「水边随手捡了一枚落入溪心打旋的细长青竹叶。」', body: '「拿小手帕擦干夹进随身本子里带回小院，掀开笔记本还能闻见林子清气！」' },
    { title: '竹影见闻 · 一只停在壶盖上的灰蜻蜓', midpoint: '「大家全都屏息不敢说话，生怕吓飞了它。」', body: '「灰蓝翅膀亮闪闪抖了三下才慢腾腾飞回溪面上去。」' },
  ],
  breezeport: [
    { title: '晚风港见闻 · 灯塔下的海风', midpoint: '「红白石砌大灯塔直挺挺守在礁石崖端，好威风！」', body: '「海豹守塔人拉我坐上避风台阶，一起看远处海水被晚阳铺成了浅蜜糖颜色。」' },
    { title: '晚风港见闻 · 浣熊摆摊算旧铜扣', midpoint: '「旧货摊摆满小铜铃、蓝绿漂流瓶和圆圆木钮扣。」', body: '「浣熊一边拿麂皮布反复打磨铜扣，一边把捡来每件宝贝怎么修好的故事数给猫听。」' },
    { title: '晚风港见闻 · 木栈尽头看波浪', midpoint: '「走到离海岸最远的木桩尽头，四面全是亮晶晶海水！」', body: '「系船粗麻绳随着起伏轻拉木桩嘎吱响，站在端头风把耳朵毛全吹成了往后飘！」' },
    { title: '晚风港见闻 · 退潮小水洼抓倒影', midpoint: '「石滩踩出一个浅水洼，正好照出两只圆耳朵。」', body: '「试着朝水洼里歪了歪左耳，里面的小倒影也笨拙跟着歪了歪左耳。」' },
    { title: '晚风港见闻 · 晒过太阳干贝壳', midpoint: '「沙石缝隙里卡着两只雪白带螺旋粉纹的小贝壳。」', body: '「贴在耳朵边轻轻听了一会，里头嗡嗡回响好像真把大海卷了进去！」' },
    { title: '晚风港见闻 · 尖头小木船的摇篮', midpoint: '「停在栈旁那只小木船跟着海浪一上一下乖乖晃。」', body: '「跃上去卧进船舱中间试了五分钟，像有人轻轻推着吊床那样差点睡着。」' },
    { title: '晚风港见闻 · 黄帆布摊挡西晒', midpoint: '「斜照夕阳刚刚打亮摊顶暖黄麻布，屋里整片变成金橘！」', body: '「桌上每只老玻璃瓶顿时折射出圆润琥珀光圈，把猫咪胡须全染了亮色。」' },
    { title: '晚风港见闻 · 守塔人烟囱飘白烟', midpoint: '「风吹过灯塔脚下小红瓦石屋，冒出一串蓬松香木烟。」', body: '「虽然离喵村隔两座小山，看这一簇屋顶暖烟心里依然暖意融融。」' },
  ],
  starhill: [
    { title: '星坡见闻 · 望远镜看月亮边缘', midpoint: '「高坡夜晚蓝得出奇，一颗颗小星早早爬出来眨眼！」', body: '「鹿观星师把黄铜镜调矮到猫咪够得着的高度！贴上去瞧见月亮上竟然真有小麻点影儿！」' },
    { title: '星坡见闻 · 风车屋底绕石阶', midpoint: '「风车四片帆布慢悠悠从头顶划出一道温和风声。」', body: '「踩着铺满山坡青草缝的圆卵石台阶往上走，每走一折都看见村子灯光越缩越乖巧。」' },
    { title: '星坡见闻 · 绿红老邮筒的咔嗒响', midpoint: '「替远方陌生猫投进一张只写了半行祝福的小卡。」', body: '「翻开沉甸甸木头信箱板扣上去，叮咚咔嗒一记清脆合门，心里莫名特别郑重。」' },
    { title: '星坡见闻 · 路灯下等鼯鼠邮差', midpoint: '「站在暖黄色单杆园灯下抬头等一阵扑棱棱微响。」', body: '「夜邮差背着鼓囊囊小绿邮袋一闪滑过头顶，随风还跟我招了招爪呢！」' },
    { title: '星坡见闻 · 松枝顶上亮起第一颗北极星', midpoint: '「天完全还没黑透，正北头高枝上方已经跳出一颗好亮的白星。」', body: '「小鹿拿木炭在小黑板上画了条延长线，这下回小院夜再黑我也分清东南西北。」' },
    { title: '星坡见闻 · 二层露台喝热玉米奶', midpoint: '「山风稍微有些清冽，观星屋里及时飘出一大壶暖白米汤味。」', body: '「两爪捧紧温热玻璃杯贴在脸颊旁边，看山下村庄亮成一整地细碎碎星星！」' },
    { title: '星坡见闻 · 带露水的夜间野菊', midpoint: '「凑近坡道旁草丛里还半张着瓣的几簇黄野花。」', body: '「夜露凉凉粘在鼻尖一点水珠，连阿嚏都打得轻轻悄悄怕吵醒大家。」' },
    { title: '星坡见闻 · 清晨降下观星天窗', midpoint: '「天边快透出鱼肚青白时，青铜大圆屋顶呜地缓缓闭合起来。」', body: '「风也吹累睡了过去，我顺着早晨石板台阶轻快地奔向小院归途！」' },
  ],
};

// ==================== 六位外镇朋友对白与来访（兼容 OTTER_DIALOGUES） ====================

export interface FriendDialogueSpec {
  friendName: string;
  firstMeet: string;
  repeatMeet: string;
  inviteNote: string;
  visitIntro: string;
  visitChoices: [
    { id: BoatHeading; label: string; replyText: string },
    { id: BoatHeading; label: string; replyText: string }
  ];
  dailyVisitAck: string;
}

export const OTTER_DIALOGUES = {
  firstMeet: '水獭放下缆绳：「上来坐坐？等我把这三件行李摆进去，就有地方搁脚了。」',
  repeatMeet: '水獭笑着招招手：「上次靠岸，木板吱呀响。这回你听，安静多了。」',
  boardStart: '水獭把篓子往怀里抱了抱：「你先摆一件，我替你扶着船。」',
  invalidPlace: '「这边搭在船沿上了。拿回来，转个向试试？」',
  incompleteSubmit: '「剩下的先搁我这儿。想摆了再来。」',
  firstGiftWin: '「给，削剩的一小截小木桨。你看，桨柄还能穿根绳。」',
  firstGiftThreeTries: '「我削桨的时候，你都来陪我摆了三回。这个小木桨留给你。」',
  repeatWin: '船主替你把小木桨柄上的红绳结又系紧了一点。',
  dailyCapNotice: '今天的彩纸领完了（20/20），还可以免费陪船主摆一局。',
  inviteNote:
    '水獭捎来一张折过的纸：「你们常到我的渡口来。我也想去喵村走一趟。哪天院里有人，给我留个座？」',
  visitIntro:
    '水獭从布包里取出一条巴掌大的原木小船，轻轻放在小院木桌上：「这条我试过了，放进水盆也能浮。船头朝哪边，你来摆。」',
  visitHeadingReply: {
    casement: '「好，这边看得见天色。」水獭弯腰，沿着船头往窗外望了一眼。',
    door: '「那我下回一进门，先跟它打个招呼。」水獭走到院门口，朝小船摆了摆手。',
  } as Record<BoatHeading, string>,
};

export const FRIEND_DIALOGUES: Record<FriendId, FriendDialogueSpec> = {
  otter: {
    friendName: '水獭船主',
    firstMeet: OTTER_DIALOGUES.firstMeet,
    repeatMeet: OTTER_DIALOGUES.repeatMeet,
    inviteNote: OTTER_DIALOGUES.inviteNote,
    visitIntro: OTTER_DIALOGUES.visitIntro,
    visitChoices: [
      { id: 'casement', label: '船头朝窗', replyText: OTTER_DIALOGUES.visitHeadingReply.casement },
      { id: 'door', label: '船头朝院门', replyText: OTTER_DIALOGUES.visitHeadingReply.door },
    ],
    dailyVisitAck: '到河湾渡口和水獭打过了招呼。',
  },
  fox: {
    friendName: '狐狸灯匠',
    firstMeet: '狐狸灯匠放下竹刀：「天快黑啦，替我看看这几盏新糊纸灯原本挂在哪几钩？」',
    repeatMeet: '狐狸眨了眨眼笑：「今夜雾气重些，再帮我记一轮檐角新挂灯的位子吗？」',
    inviteNote: '狐狸捎来一角压着松针的白纸条：「总挂着看灯的猫咪啊，不如哪天我带着刚糊好的窗边小花灯去喵村坐坐？」',
    visitIntro: '狐狸提着竹柄暖光花灯进院，柔柔望了一圈：「点亮时像一截太阳落进院里！说吧，把小灯搁窗边还是门廊边？」',
    visitChoices: [
      { id: 'casement', label: '挂在木窗边上', replyText: '「挑得好！暖光照穿木格子，猫回来远隔两里就认得出小院！」狐狸稳稳挂好花灯。' },
      { id: 'door', label: '搁在门前廊下', replyText: '「放门前最照顾晚归的脚步！」狐狸轻手挂紧红穗，灯光把院门石头照得金灿灿。' },
    ],
    dailyVisitAck: '去雾松灯铺拜访过狐狸灯匠。',
  },
  deer: {
    friendName: '鹿观星师',
    firstMeet: '鹿观星师抬起头轻指天幕：「来得正巧！黄铜盘里刚描下新星图，陪我找一找对应的星群连线？」',
    repeatMeet: '鹿观星师在望远镜边微笑让出一步：「今晚云缝真清亮，要再来对三轮夜空星图吗？」',
    inviteNote: '鹿观星师托夜邮差捎了一张靛蓝书签：「常爬山陪我看星，哪天院里清闲，容我也去你家草地上铺开星图坐坐吧！」',
    visitIntro: '鹿观星师捧出一只镂刻星座光斑的牛皮纸灯罩放在桌中央：「夜里一点亮就能洒下满桌星星！你喜欢把它罩在桌灯还是靠门茶灯？」',
    visitChoices: [
      { id: 'casement', label: '映向院窗竹席', replyText: '「真雅致！窗边透光映出一片银星河。」小鹿微笑调整着灯罩角度。' },
      { id: 'door', label: '照向门外夜归路', replyText: '「让亮光牵着归来的猫一步步走进门！」小鹿欣然点亮暖灯芯。' },
    ],
    dailyVisitAck: '上星坡观星台拜访过鹿观星师。',
  },
  rabbit: {
    friendName: '兔子面包师',
    firstMeet: '兔子拍去爪心干面粉招呼过来：「刚出炉的小麦餐包还温着呢！拿一个走吧，我还替朋友留着麦穗小木章！」',
    repeatMeet: '兔子从烤炉旁转回笑眯眯挥手：「又听风声来看新烤出的大面包卷吗？替你留着温牛奶呢。」',
    inviteNote: '兔子夹了一片麦皮干饼到信里：「真想去瞧瞧能让猫们每天急着奔回家的旅人小院呀！方便时候邀我去烘一次甜饼吧！」',
    visitIntro: '兔子抱着铺有白格子亚麻衬布的编织大面包篮坐进院子：「整整十二枚金麦餐包！替我选一张最配的桌布招待猫猫吧？」',
    visitChoices: [
      { id: 'casement', label: '摆上晒阳窗台木桌', replyText: '「太阳照到烤皮发亮，全村猫立刻全闻见香溜过来了！」兔子开心地分起了面包。' },
      { id: 'door', label: '放院门迎客长凳边', replyText: '「这样路过的小家伙都能随手咬一大口！」兔子切开了最松软的那枚圆麦包。' },
    ],
    dailyVisitAck: '去麦穗镇面包炉和兔子打过了招呼。',
  },
  bamboorat: {
    friendName: '竹鼠纸匠',
    firstMeet: '竹鼠纸匠拎起一把薄木纸刀招手：「刚晒好一架韧竹纸！留张压着嫩叶纹的小书签送你夹回信册。」',
    repeatMeet: '竹鼠从纸堆探出头一笑：「这批新抄竹纸韧透光滑极了，拿一张拿去画路线图还是折信封？」',
    inviteNote: '竹鼠寄了一枚淡绿纸叶书签：「老听猫说你们小院的窗格子别致极了，我想亲手剪一张竹桥红窗花去贴上去！」',
    visitIntro: '竹鼠小心捧出一幅展开来栩栩如生的朱红剪纸竹窗花：「费好几天功夫剪完呢！贴在哪半扇木格窗上最好看？」',
    visitChoices: [
      { id: 'casement', label: '贴正对小院左半木窗', replyText: '「太配啦！上午太阳一照过去，地面全投满细密小竹桥剪影！」竹鼠满意拍拍灰。' },
      { id: 'door', label: '贴在院门旁边亮眼玻窗', replyText: '「一进院就能撞见红色竹景喜气洋洋！」竹鼠蘸水细细抚平了纸花四边角。' },
    ],
    dailyVisitAck: '去竹影晒纸架见过了竹鼠纸匠。',
  },
  raccoon: {
    friendName: '浣熊杂货主',
    firstMeet: '浣熊从杂货柜顶跳下摆出一只亮锃锃小铜钥匙：「远道而来真投缘！这枚漂海捡来抛亮的小钥匙挂件送给猫包！」',
    repeatMeet: '浣熊眯眼笑着举起抹布擦着新漂来的老旧玻璃球：「今天架上刚补好一只海螺贝壳匣子，想摸摸看吗？」',
    inviteNote: '浣熊写了张带着贝壳边印花纸笺：「我彻底修好那只漂流小松木匣啦！啥时小院得闲，我带上去给猫儿存放纪念照片可好？」',
    visitIntro: '浣熊把涂上核桃油、严丝合缝的小松木旧物匣放上院桌：「卡榫打磨得好顺滑呢！说吧，摆在哪处最趁你们顺爪翻捡？」',
    visitChoices: [
      { id: 'casement', label: '摆窗边写信桌角落', replyText: '「收干花干叶子最趁爪！海风味在阳光里还隐约散出来呢。」浣熊满意扣响一下铜锁扣。' },
      { id: 'door', label: '放院门信箱架旁侧', replyText: '「每天刚回院拆完信，随手就能把重要纪念物锁进去！」浣熊开心地擦了一遍木盖。' },
    ],
    dailyVisitAck: '去晚风港旧货木摊拜访过浣熊。',
  },
};

export const MEMORY_DIALOGUES = {
  boardStart: '狐狸抱稳竹梯：「先借暖光照看 4 秒挂法，帘子落下后再按记忆挂回去！」',
  maskedHint: '竹帘落下遮住示范啦！先选底部灯笼，再点上方木钩槽挂稳吧。',
  repeekUsed: '狐狸又揭开半边竹帘给你亮灯 4 秒——仔细记好花纹与槽位！',
  invalidMissing: '还有空挂钩没挂满灯笼，补全再提交吧。',
  win: '「一盏不差！全挂在原本正亮风口的那几钩上啦！」狐狸开心地拍爪。',
  incomplete: '「有几盏纹样串了挂钩。别急，咱免费照原样再看一遍重新挂！」',
  dailyCapNotice: '今天的彩纸领完了（20/20），还可以免费陪狐狸试灯。',
};

export const OBSERVE_DIALOGUES = {
  boardStart: '小鹿推亮黄铜星盘：「对照左上角原图，从下方 6 副星图里选出拓扑连线一模一样的一张！」',
  roundNext: '记下这轮星图啦！接着看看下一片天幕的星群吧。',
  win: '「全对或稳过两轮！你跟猫咪对星群的眼睛比望远镜还锐呢！」小鹿笑着点头。',
  incomplete: '「差了一步凑不够两轮全对。观星图不计时，随时按原局再辨一轮！」',
  dailyCapNotice: '今天的彩纸领完了（20/20），还可以免费陪小鹿对星图。',
};
