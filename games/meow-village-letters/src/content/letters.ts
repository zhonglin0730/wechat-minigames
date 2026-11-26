// 《喵村来信 · 河湾体验小样》试读剧本、途中短笺、日常见闻与水獭对白
// 逐字对齐 docs/riverbend-letters.md 与 docs/riverbend-pocketbook.md

import type { BoatHeading, CatId } from '../core/types.ts';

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
}

export const PROLOGUE_SCRIPTS: Record<
  CatId,
  {
    welcomeTitle: string;
    welcomeIntro: string;
    midpointNote: string;
    title: string;
    body: string;
    nextBookmark: string;
  }
> = {
  xiaoju: {
    welcomeTitle: '小橘刚翻出空饭兜',
    welcomeIntro:
      '「村口早上刚靠过一班外镇渡船，顺风吹来一股像极了接风夜里的葱花热汤香！先替我装好饭团，我去村口打听这口锅在哪家吧？」',
    midpointNote: '「我走得很慢。饭团还是颠散了一个角。」',
    title: '小橘 · 村口归来',
    body: '「饭篮已经空了，提手上还搭着一块湿布。卖饼的说，早上渡船来过。我想去河湾问问船主。」',
    nextBookmark: '下一站：去河湾渡口闻闻热汤香',
  },
  momo: {
    welcomeTitle: '墨墨揣好了泛黄老相纸',
    welcomeIntro:
      '「你看老合影栏杆底下多出半截尾巴，木头上还有道白漆。先替我包份便当，我到村口竹栏边问问送菜伯伯认不认得这木头。」',
    midpointNote: '「那张照片我带上了。村口的栏杆是竹子的，照片里的是木头。」',
    title: '墨墨 · 村口归来',
    body: '「送菜的伯伯认得那道白漆。他说，河湾的船靠岸，总在同一个地方蹭一下。」',
    nextBookmark: '下一站：去河湾渡口找照片里的木栏杆',
  },
};

export const RIVERBEND_MAINLINE: Record<CatId, [MainlineStepScript, MainlineStepScript, MainlineStepScript]> = {
  xiaoju: [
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
      extraItemNote: '这一章已经读完。可以再去河湾逛逛日常见闻，或回小院换墨墨出发。',
      chapterEndIllustrationId: 'illust_xiaoju_ch1',
      chapterEndBookmark: '下一程线索指向麦穗镇烤饼铺 · 新章筹备中',
    },
  ],
  momo: [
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
          '「我把第一张照片翻出来了。你看，影子旁边有个蓝角。我本来以为是河面。下次我要问问河边的裁缝，有没有人托她补过这样的布。」',
      },
      extraItemNote: '这一章已经读完。可以再去河湾逛逛日常见闻，或回小院换小橘出发。',
      chapterEndIllustrationId: 'illust_momo_ch1',
      chapterEndBookmark: '下一程线索指向河湾白鹭裁缝 · 新章筹备中',
    },
  ],
};

export const RIVERBEND_DAILY_LETTERS: Array<{ title: string; midpoint: string; body: string }> = [
  {
    title: '河湾见闻 · 雨棚滴水',
    midpoint: '「雨停了一阵，棚角还在往下滴水。」',
    body: '「雨从棚顶滴到空桶里，一声比一声高。船主进屋取了碗，回来时桶已经满了。」',
  },
  {
    title: '河湾见闻 · 对岸晾衣绳',
    midpoint: '「对岸晒出一排白布，风一吹像小帆。」',
    body: '「河对面挂着两排白围裙。白鹭裁缝收掉一条，夕阳就从那里照到渡口来。」',
  },
  {
    title: '河湾见闻 · 缆桩白漆线',
    midpoint: '「水波一晃一晃，快碰到木桩那道白印子了。」',
    body: '「缆桩上有道白漆。上午还露着半指，吃完饭，水刚刚碰到它。」',
  },
];

export const MISTSONG_DAILY_LETTERS: Array<{ title: string; midpoint: string; body: string }> = [
  {
    title: '雾松漫游 · 窑口暖风',
    midpoint: '「沿着白石阶往上走，半山飘来一股烤松柴味。」',
    body: '「刺猬陶匠把新揉好的泥坯排在木架上。窑口暖烘烘的，我在石阶边揣着爪打了个小盹。」',
  },
  {
    title: '雾松漫游 · 檐角试灯',
    midpoint: '「林子里起雾了，前面屋檐下亮起一盏暖橘灯。」',
    body: '「狐狸灯匠拿细竹篾扎了一盏圆灯笼，挂上去转了半圈，暖光刚好落在我脚尖前头。」',
  },
  {
    title: '雾松漫游 · 三层石阶',
    midpoint: '「爬上第二层平台，回头能望见山脚的松树尖。」',
    body: '「这里的石阶叠了三层，风吹过松针沙沙响。捡了一小片干松果壳夹在信纸里带回来。」',
  },
];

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
