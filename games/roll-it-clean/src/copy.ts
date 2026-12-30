// 所有玩家可见文案；数字和进度由这里组合。
export const catPersonalityCopy={
 orange:{trait:'圆胖橘白 · 贪嘴亲人',pose:'摊坐托纸卷',greeting:['这卷圆圆的，像我。','靠我这边，软乎。'],combo:['一口气卷掉这么多！','卷得我都精神了。'],blocked:['咦，这条卡住了。','先歇一爪，再瞅瞅。'],win:['卷干净啦，开饭了吗？','卷完啦，摸摸我肚子？']},
 calico:{trait:'三花女生 · 机灵有主见',pose:'挺胸抬腕',greeting:['先别忙，我瞧瞧。','花花到位，今天我盯场。'],combo:['漂亮，就照这个节奏。','这一下，合我心意。'],blocked:['收爪，再看一眼。','别硬来，咱换个思路。'],win:['这局配合得不错。','干净利落，我喜欢。']},
 black:{trait:'黑毛细尾 · 好奇侦察员',pose:'低伏探身',greeting:['嘘，我去前面探探。','那层下面藏着什么？'],combo:['发现新线索。','又露出一条，盯住它。'],blocked:['有纸压着，先看看。','我绕过去瞧瞧。'],win:['巡查完毕，一条不剩。','下一关，我先探路。']},
 tabby:{trait:'矫健狸花 · 闲不住',pose:'翘尾蓄势',greeting:['爪子热好了，开卷！','快快快，我蹲不住啦！'],combo:['追上了！再追一条！','别停别停，正起劲呢！'],blocked:['哎呀，扑早了。','收爪收爪，换条路！'],win:['全拿下！再来一局！','还没跑够呢！']},
 british:{trait:'敦实英短 · 慢半拍',pose:'侧卧托腮',greeting:['唔……这儿躺着正好。','开始吧，我醒着呢。'],combo:['嗯？已经这么多了。','不错……继续。'],blocked:['先放放，急也没用。','换一条……试试。'],win:['卷完了？那我接着躺。','嗯，挺好。我都看见了。']},
 siamese:{trait:'瘦长暹罗 · 话多爱问',pose:'伸颈举爪',greeting:['我举爪！先卷哪一条？','你看这条！还是那条？'],combo:['然后呢然后呢？','你怎么想到的？教教我！'],blocked:['为什么呀？被谁挡住了？','哪条纸压着它呀？'],win:['再来嘛，我还没聊够！','下关什么样？快带我看！']},
 american:{trait:'结实美短 · 认真靠谱',pose:'双爪坐稳',greeting:['爪子站稳，一条条来。','我守这边，你放心卷。'],combo:['顺序对了，稳稳地来。','这几条收得利索。'],blocked:['瞧，另一条纸压在上面。','别抢，理顺了再动。'],win:['收工，检查过了。','一条不剩，妥当。']},
 ragdoll:{trait:'长毛布偶 · 温柔黏人',pose:'伏卧拥纸卷',greeting:['挨着我坐吧。','纸卷借我抱一会儿。'],combo:['嗯，陪你卷真开心。','你一动，我就跟着看。'],blocked:['没关系，我等你。','慢慢想，我哪儿也不去。'],win:['卷完也再陪我一会儿。','辛苦啦，给你靠靠。']},
};
export const catInteractionCopy={
 orange:{pet:['呼噜……再摸一下。','肚子软吧？给你靠。'],hint:['我替你瞅过啦，卷这条。','这条能走，爪子跟上。']},
 calico:{pet:['嗯，这下摸得不错。','只许再摸一下哦。'],hint:['看我爪子，这条能卷。','这次听我的，从这里卷。']},
 black:{pet:['嘘……被你发现了。','摸完陪我去探路？'],hint:['发现入口，就是这里。','我探过路了，这条能走。']},
 tabby:{pet:['嘿！抓到我的痒痒啦！','再摸两下，我就出发！'],hint:['就这条，准备出爪！','跟上跟上，路在这边！']},
 british:{pet:['唔……别停。','这一摸，我更困了。'],hint:['我看了……这条。','不急，就卷亮着那条。']},
 siamese:{pet:['你喜欢我的大耳朵吗？','还有这边，也摸摸嘛！'],hint:['这条行！你看见了吗？','我找到了！先试这条？']},
 american:{pet:['收到，爪子给你搭着。','歇好了，咱们接着来。'],hint:['这条露出来了，卷吧。','顺序理好了，从这里来。']},
 ragdoll:{pet:['再挨近一点嘛。','呼噜……我喜欢你。'],hint:['我们先卷这条，好吗？','别担心，我陪你看过了。']},
};
export const catCatchCopy={
 orange:['我抱住啦。','这包先放我这儿。'],calico:['接稳了，下一包。','摆整齐，看我的。'],black:['收到了，我看着。','这包藏好了。'],tabby:['接住！还有吗？','再来一包！'],british:['唔……给我吧。','放这儿，压不着尾巴。'],siamese:['我接到了！你看！','下一包是什么颜色？'],american:['放稳了。','这一包也收好了。'],ragdoll:['抱着软软的。','我替你守着。'],
};
export const clearCopy={
 share:'分享给朋友',shareUnavailable:'暂时无法分享，请稍后再试',
 aimSlots:(n:number)=>`目标 · 最多 ${n} 格`,overSlots:(n:number)=>`最多占过 ${n} 格`,
 trySlots:(n:number)=>`试试 ${n} 格`,optimalSlots:(n:number)=>`最少只需 ${n} 格`,replaySeven:'再试七格',bestSeven:(n:number)=>`最省纪录 · 占 ${n} 格`,trySeven:'试试七格收完，全程不用道具',
 journey:'看看收了多少',stacked:'又收好一摞',clearedCount:(n:number)=>`已通关 ${n} 关`,
 previousPage:'上一段关卡',nextPage:'下一段关卡',levelRange:(first:number,last:number)=>`第 ${first}–${last} 关`,
 nextNumber:(n:number)=>`继续第 ${n} 关`,
 stamp:'收好了',craftStamp:'手作新添',time:'用时',catNote:'这次换我陪你。',
 moments:{streak:'一气呵成',tidy:'巧手收纳',rescue:'险中取胜'},
 catchLines:{streak:'连着三包，都接住啦！',rescue:'最后一格，刚刚好！'},
 tidyLine:(slots:number)=>`只用了 ${slots} 格，真巧！`,
 calicoProgress:(count:number,goal:number)=>`花花 ${count} / ${goal}`,
 catArrived:(name:string)=>`${name}来啦`,
 tickets:(n:number)=>`招募券 × ${n}`,recruit:'去招募',
 place:'摆进小屋',placed:'已摆进小屋',
 distance:(n:number)=>`再过 ${n} 关带回家`,
 ticketGoal:'领招募券，邀请墨墨',join:(name:string)=>`带${name}一起卷`,joinHome:(name:string)=>`带${name}回家`,
 hintUsed:'这关已经帮过忙啦',comboLost:'连击断了',
};
export const paperCopy={homeNextCraft:(name:string,level:number,current:number)=>`第 ${current} 关 · ${current===level?'本关':`第 ${level} 关`}做成${name}`,
 homeLevelScore:(current:number,total:number)=>`第 ${current} 关 · 累计 ${total} 分`,
 loadingCat:'猫咪还在路上',pet:(name:string)=>`摸摸${name}`,ask:(name:string)=>`问${name}`,
 bringCalico:'和花花一起卷',
 levelPath:(name:string)=>`${name}陪你沿纸路开卷`,milestoneNote:'有标记的关卡藏着奖励'};
export const copy = { round:(level:number,index:number,count:number)=>`第 ${level} 关 · ${index}/${count} 盘`, scoreLabel:'本关分',comboLabel:'连击',totalLabel:'总分',bestComboLabel:'最高连击',newRecordLabel:'新纪录', points:(n:number)=>`${n} 分`, bestCombo:(n:number)=>`最高连击 ×${n}`, float:(score:number)=>`+${score}`, combo:(n:number)=>`连击 ×${n}`, total:(n:number)=>`总分 ${n}`, record:(n:number)=>`新纪录 +${n}`, score:(score:number,combo:number,total:number)=>`本关 ${score} · 连击 ${combo} · 总分 ${total}`, result:(score:number,max:number,total:number,delta:number)=>`${score} 分 · 最高连击 ${max} · 总分 ${total}${delta?` · 新纪录 +${delta}`:``}`,  title:'卷个干净', restart:'重来', next:'下一关', replay:'再卷一遍', clear:'干净了', allClear:'都卷完了', soundOn:'声音开', soundOff:'声音关', choose:'选择关卡', level:(n:number)=>`第 ${n} 关`, progress:(n:number,total:number)=>`${n} / ${total}`, chain:(n:number)=>`松开 ${n} 条` };
export const productCopy={start:'开始游戏',continue:'继续游戏',settings:'设置',hint:'提示',hintUsed:'已用',pause:'暂停',resume:'继续卷',home:'返回首页',saveExit:'保存退出',retrySave:'重试保存',saveFailed:'还没保存好',saveRetryDetail:'本局仍在，点一下重试',storageUnsupported:'存档暂时无法恢复',storagePreserved:'原记录已保留，请更新或重试',pendingContinue:'续玩结果待确认，原请求已保留',back:'返回',skip:'跳过教学',tutorial:'点一下最上面那条，把它卷走',locked:'未解锁',completed:'已通关',best:(n:number)=>`最佳 ${n} 分`,finish:'完成',end:(n:number)=>`${n} 关，全都干净了`,endAction:'通关成绩',homeAction:'回到首页',select:'选关',remaining:(n:number,total:number)=>`${n} / ${total}`,levelAccess:(n:number,best:number|undefined,locked:boolean)=>`${copy.level(n)}，${locked?'未解锁':best!==undefined?`已通关，最佳 ${best} 分`:'可挑战'}`,healthAdvice:['抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。','适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。'] as const};

export const difficultyCopy={remaining:(n:number)=>`还能卷错 ${n} 次`,ruleTitle:'别急着卷',rule:'卷错三次，就要重新开始。',ruleDetail:'同一条连点只算一次。',understood:'知道了',failed:'歇一下，再试试',failedDetail:'误卷机会用完了，纸带还在原处',freeContinue:'继续卷',freeDetail:'这次免费继续，恢复 2 次机会',emergencyDetail:'今天免费继续，恢复 2 次机会',retryContinue:'重试续玩',recoverDetail:'续玩已确认，点一下恢复',continueSaveFailed:'暂时没能保存，请再试一次',restart:'免费重来',select:'返回选关',stars:(n:number)=>`${n} 星`};
export const wholeCopy={fixture:(n:number)=>`${n===2?'两':'三'}幕样例`,stage:(n:number,total:number)=>`第 ${n} / ${total} 幕`,nextStage:(n:number,total:number)=>`接着卷 · ${n} / ${total} 幕`};
export const sampleCopy={t1:'先卷走一条',t2:'换个方向也看得懂',o1:'分开看，连着卷',o2:'看见一个入口带来的变化',o3:'在分区间换一种看法',m1:'看清一片，再接下一片',m2:'每次换盘都有新重点',m3:'跨区判断还能连起来',c1:'交叉看准，出口看全',c2:'把会的判断接成一段',r1:'自己挑一片，顺手清干净',r2:'换一片，还能顺着卷',label:(id:string)=>`${id} · 教学`,stage:(id:string,n:number,total:number)=>`${id} ${n}/${total}`,tutorial:'点卷边，把它卷走'};
export const blockedCopy={covered:'还被压着',exit:'出口被挡住了',both:'还被压着，出口也有挡路条',clip:'夹子的另一端还被压着',clipSpace:'架上放不下这两卷'};
// 第二至第五章按房间内的摆件顺序排列。第五步展示成品和摆放入口。
const paperWorkSteps=[
 ['裁好笔筒底座','剪出一圈插舌','压出筒身折痕','围合厚卡纸'],
 ['折四边，压底','卷两根短纸条','粘好两侧把手','贴一圈包边'],
 ['裁好两块层板','给侧板开槽','插上第一层','架好第二层'],
 ['卷一截灯柱','剪出圆灯罩','沿边折出细褶','合拢蘑菇伞'],
 ['搓出几根纸绳','交叉编好篮底','沿边向上编','弯一根提手'],
 ['剪出大爪垫','贴上两枚小爪垫','再贴两枚','沿爪印压一圈'],
 ['叠压圆桌面','卷好四只桌脚','剪出桌底插口','插稳四只脚'],
 ['剪出云朵底垫','折起一圈围边','留个小缺口','垫上软纸芯'],
 ['卷好小纸盆','折出细枝','剪出两片叶','把叶片接上枝头'],
 ['折好风铃罩','搓一根细纸绳','剪出长纸签','把纸签系好'],
 ['排好纵向纸条','穿进横向纸条','从中间盘成圆','收好最外一圈'],
 ['排出彩色条纹','把纸条粘成一片','折好两端','穿上两根吊绳'],
 ['剪好圆杯底','卷起杯壁','折出小杯耳','把杯耳粘牢'],
 ['压好纸盘边','剪出一只猫饼','再剪两只','把三只排好'],
 ['裁好描图纸','来回折出细褶','围起灯罩','粘好接缝'],
 ['折出纸椅架','交叠纸条织格纹','铺好椅面','装上小靠背'],
] as const;
export const paperWorkNote=(scene:number,slot:number,step:number)=>paperWorkSteps[(scene-2)*4+slot]?.[step-1];
export const firstCraftCopy={
 received:'这包彩纸，给小屋做杯垫。',
 steps:['纸料齐了','压好了两层纸','剪出了猫爪轮廓','只差贴上爪垫'] as const,
 finished:'猫爪杯垫做好了',
 step:(n:number)=>`${n} / 5`,
 stats:(score:number,combo:number,time:string,total:number)=>`${score} 分  ·  连击 ×${combo}  ·  ${time}  ·  总分 ${total}`,
 placed:'第一件摆件，是我们卷的。',
};
export const vaseCraftCopy={
 prompt:'这包纸，留着做窗台上的花器。',
 steps:['留一片绿纸','剪出两片叶','把纸叶接成一枝','一圈圈卷好纸筒','就差插上纸枝'] as const,
 placed:'纸枝插好了。',
 visit:'去窗台看纸花器 ›',
};
export const roomPaperCopy=['拨纸鹤','拨色纸','拨纸旗','拨折纸叶','拨纸灯穗','拨纸星'] as const;

export const clipLesson={ready:'点其中一卷，两卷一起收。',locked:'先卷开压纸，露出夹子两端。',separate:'夹子连两卷，记得留格。'};

export const collectionCopy = {
 atlas:'猫咪图鉴',recruitment:'招募',owned:'已拥有',unowned:'可以招募',locked:'未开放',
 initial:'初始拥有',excluded:'不进奖池',
 unlock:(n:number)=>`主线第 ${n} 关首通`,
 recruitmentUnlock:(n:number)=>`第 ${n} 关开放招募`,
 companion:(name:string)=>`${name}陪伴中`,select:(name:string)=>`选${name}陪伴`,
 selected:(name:string)=>`${name}来陪你卷`,tickets:(n:number)=>`招募券 ${n}`,marks:(n:number)=>`猫爪印 ${n}`,
 ticketSource:'每天通关两个不同关卡，可得 1 张券',noTicket:'暂无招募券，每天通关两个不同关卡可领券',
 pity:(n:number)=>n===0?'下一次招募必出新猫':`再抽到 ${n} 次重复，下一次必出新猫`,
 pityRetained:(n:number,limit:number)=>`保底计数保留：连续重复 ${n} / ${limit}`,
 poolOpens:(level:number,tickets:number)=>`第 ${level} 关首通，领 ${tickets} 张招募券邀请猫咪`,allCollected:'奖池猫已全部收集',
 nextGoal:(name:string,n:number)=>`下一只${name}：主线第 ${n} 关首通开放`,
 draw:'用 1 张券招募',video:'视频招募',videoPending:'视频招募 · 筹备中',
 exchange:(n:number)=>`${n} 个爪印换新猫`,exchangeConfirm:'确认兑换',exchangeQuestion:(name:string,n:number)=>`用 ${n} 个爪印兑换${name}？`,
 exchangeKept:'兑换不改变保底计数',exchangeDone:'兑换成功',confirm:'确认',cancel:'再选一只',
 normal:'普通概率',pityProbability:'保底概率',normalDetail:'可抽到已开放的猫，含已拥有的',pityDetail:'只从已开放、尚未拥有的猫中抽取',
 probabilityEmpty:'当前没有可招募的猫咪',normalTotal:'普通概率合计',pityTotal:'保底概率合计',
 probability:(n:number)=>`${n.toFixed(2)}%`,rulesVersion:'规则版本',poolVersion:'poolVersion',
 localRandom:'当前招募记录保存在本机',
 newCat:'新猫来啦',duplicate:'抽到已拥有的猫',duplicateReward:(n:number)=>`猫爪印 +${n}`,
 pending:'本次招募还没保存好',retry:'重试这次招募',pendingDetail:'重试只补保存，不会再抽一次',
 videoUnresolved:'视频奖励确认中，请稍候',saveFailed:'暂时没能保存，请重试',backRecruit:'返回招募',
};

export const longlineCopy={
 featuredCount:(count:number)=>`每日清盘 ${count} / 14 天`,
 featured:(count:number)=>count>=14?'点点已到家':`每日清盘再攒 ${14-count} 天，点点就来啦`,
 hidden:'神秘猫咪',
 bundle:(count:number)=>`打包 ${count} / 300`,
 decor:(count:number)=>`同屋摆件 ${Math.min(count,3)} / 3`,
 rescueOrPet:(rescue:number,pets:number)=>`末格收包${rescue}/5或摸猫${pets}/50`,
};
export const windmillCopy={
 title:(cat:string)=>`和${cat}做风车`,entry:'今日风车',entryProgress:(n:number)=>`风车第${n+1}片`,
 leaf:(n:number)=>`今日风车 · 第 ${n} 片`,leafReady:(n:number)=>`第 ${n} 片备好了`,
 replay:'重玩风车',replayTitle:'今日风车 · 重玩',replayNote:'重玩不再送叶片。',pendingLeaf:'叶片已备好，回首页选色贴上。',
 dailyRule:'每天清盘得一片，隔天也能接着做。',extra:'清盘拿叶片，巧卷是额外目标。',
 challengeRule:'不用道具，达成目标再清盘。',visit:'去小屋拨风车',pick:'选个颜色，贴上这片叶子。',first:'清空每日盘，就能做第一片叶子。',
 preview:(tomorrow:boolean,clip:boolean,opening:number[],goal:string)=>{
  const pairs=opening.filter(count=>count===2).length;
  const start=clip?'有夹子':opening.some(count=>count>=3)?`起手有 ${opening.length} 色`:
   pairs===0?'起手各不同色':pairs===1?'起手一对':`起手 ${pairs} 对`;
  return `${tomorrow?'明天':'今天'}${start} · ${goal}`;
 },
 count:(n:number)=>`已贴 ${n} / 3 片`,left:(n:number)=>`还差 ${3-n} 片，每天能拿一片。`,
 next:'卷纸做下一片',again:'重玩今天这盘',paperReady:'选色贴叶片',ready:'三片都贴好了。',
 place:'摆进小屋',spin:'拨一下风车',catLine:(cat:string)=>`${cat}伸爪，轻轻碰了碰。`,
 saveError:'刚才没保存下来，再试一次。',colors:['朱橘','金黄','深绿','靛蓝','米白','丁香紫','莓红'],
 firstPackRule:'先凑同色，三卷成一包。',
 dailyChallenge:'今日巧卷',todayDone:'巧卷已达成',tryGoal:'再试巧卷',resume:'继续今日盘',firstPackGoal:(n:number)=>`${n} 卷内收一包`,slotGoal:(n:number)=>`最多占 ${n} 格`,
 secondPackGoal:(n:number)=>`${n} 卷内收两包`,secondPackResult:(n:number)=>`第 ${n} 卷收齐两包`,
 firstPackResult:(n:number)=>`第 ${n} 卷收首包`,slotResult:(n:number)=>`最多占了 ${n} 格`,
 goalDone:'巧卷达成',goalMiss:'巧卷未达标',goalAssist:'用了道具，不记巧卷',
 weekTitle:'近七天巧卷',weekCount:(n:number)=>`达成 ${n} 天`,weekToday:'今',weekClear:'清盘',weekAchieved:'达成',
 personalBest:(result:string)=>`今日最好 · ${result}`,goalShortfall:(n:number,unit:string)=>`离目标差 ${n} ${unit}`,goalNewBest:'刷新今日最好',goalOnly:'巧卷需全程不用道具。',slotsUnit:'格',rollsUnit:'卷',
};
export const relayCopy={
 title:'纸包接力',resume:'继续接力',win:'这一包，接住啦',next:'选下一包',saved:'下盘的两种纸包，已经替你留好啦。',left:(n:number)=>`还剩 ${n} 张招募券`,
 ready:'墨墨和团团都到家了',intro:'卷完一盘主线或每日，就能带纸包来接力。',free:'免费卷今日盘',
 pick:'选一包，两卷上架，第三卷在盘里。',retry:'重来或隔天续玩，不再扣券。',
 pastPack:'卷完这条，剩下的纸就收不完了',
 cost:(name:string)=>`带${name}开局 · 用 1 张券`,carry:(name:string)=>`我带了两卷${name}，还差一卷。`,
 earn:'去赚招募券',earned:'今日券已领，明天还能再赚一张。',need:'今天通关两个不同关卡，得 1 张券。',
};
const dayLabel=(day:string)=>`${Number(day.slice(5,7))}月${Number(day.slice(8))}日`;
export const dailyCopy={
 hub:'每日',featured:'每日精选',ticket:'每日招募券',completed:'已完成 · 可以重来',
 onePerDay:'每天一盘，可以重玩',
 unlock:'主线第 8 关首通后开放',featuredOpenNow:'每日盘可以免费玩',
 inGame:(day:string)=>`每日精选 · ${dayLabel(day)}`,homeStatus:(day:string,done:boolean)=>`${day} · 精选${done?'已完成，可重来':'尚未完成'}`,
};

export const sceneCopy={
 movedIn:(name:string)=>`搬进${name}啦`,
 memorial:'我的小屋',using:'正在使用这间小屋',saved:'布置已保存',saveFailed:'暂时没能保存，请重试',
 roomCrafts:'本房手作',futureDecor:'这个房间的纪念品随后续关卡开放',rooftopLocked:'100 关开启',rooftopStep:(n:number)=>`部件 ${n} / 3`,nightDecor:'星夜陈设',remove:'收起',
 tapVase:'碰碰卷纸花器',vaseLeaf:'纸叶飘下来啦',
 tapCoaster:'拨拨猫爪杯垫',coasterPrint:'咦，藏着个爪印。',visitCoaster:(cat:string)=>`和${cat}玩杯垫 ›`,
 tapLamp:'点亮折纸蘑菇灯',lampLit:'暖暖的亮起来了',
 tapYarn:'拨拨纸绳小篮',yarnRolled:'纸线球滚出来啦',
 tapChime:'碰碰纸片风铃',chimeRang:'叮铃铃，起风啦',
 tapChair:'拍拍格纹纸椅',chairSoft:'纸椅轻轻弹了一下',
 tapTent:'点亮星光帐篷',tentLit:'今晚住小帐篷吧',
};

export const refreshCopy={
 futureChapter:'后续章节开放',futureMilestone:(level:number)=>`后续章节 · 第 ${level} 关`,
 previous:'上一页',next:'下一页',page:(n:number)=>`${n} / 2`,recruit:'招募新朋友',selected:'陪伴中',select:'选为陪伴',
 ticket:'招募券 × 1',dailyCount:(n:number)=>`${n} / 2`,distinct:'今天通关两个不同关卡',
 once:'主线和每日都算，重复过同一关只算一次',stamp:'今日已领',goRecruit:'去招募',pending:'已保存，联网后确认领券进度',waiting:'招募结束后发券',
 nextLevel:(n:number)=>`去主线第 ${n} 关`,keepsakes:'我的小纪念',decorCount:(n:number)=>`${n} / 4`,
 prevScene:'上个场景',nextScene:'下个场景',chapter:(n:number)=>`${n} / 6`,unlock:(n:number)=>`${n} 关解锁`,placed:'已摆上',place:'摆上',stored:'已收起',useScene:'换到这间小屋',artUnavailable:'摆件图片暂未加载',
};

export const mainPlayCopy={
 orangeStraighten:'歪了一点，我扶好。',tabbyAlign:'再推一下，齐了！',
 firstPackDone:'小橘接住第 1 包了',firstCatchReady:'这包我来接。',calicoReady:'花花：纸包交给我。',calicoFirstPack:'花花接住第一包了',
 kraftCovered:'卷开上面的纸，看看是什么颜色。',
 exit:'退出',
 pauseTitle:'休息一下',paused:'倒计时已暂停',clearTime:(s:string)=>`过关用时  ${s}`,fastestTime:'最快用时',
 remainingTime:(s:string)=>`还剩  ${s}`,timeUp:'时间到啦',timeUpNote:'差一点，再卷一次吧。',retry:'再试一次',
 undo:'撤回一步',expand:'加一格',expanded:'已扩格',undoTitle:'拿回这一卷？',expandTitle:'再添一个位置',
 undoDetail:'退回刚卷的那条纸。',undoLimit:'打好包的不能拆。',expandDetail:'这一局多用一个格子。',
 adPreview:'',adWatch:'看短视频即可使用',adFirstUndoFree:'本局首次撤回免费',adLoading:'视频加载中…',adDismissed:'看完视频才会生效哦',adFallbackFree:'暂无视频，本次直接帮你打开',confirmUndo:'撤回',confirmExpand:'打开格子',cancel:'再想想',
 nextRoundToast:(done:number,total:number)=>`第 ${done} 盘清完 · 进入第 ${done+1} / ${total} 盘`,
 shuffle:'打乱',shuffled:'已打乱',shuffleTitle:'换个摆法？',shuffleDetail:'架上照旧，只换桌上的卷。',shuffleLimit:'每局一次。',confirmShuffle:'重新打乱',shuffleDone:'换好了，接着卷。',shuffleFull:'先收同色第三卷，腾出位置。',
 tray:(n:number,c:number)=>`${n} / ${c}`,full:'放满了',deadlock:'放不下了',stoppedAt:(s:string)=>`已停表 · 还剩 ${s}`,
 deadlockFull:'架子满了，得先腾出位置。',deadlockPair:'剩一格，放不下夹在一起的两卷。',
 inspect:'看盘面',closeInspect:'返回选择',inspectLine:'停表了，慢慢看。',rewind:(steps:number)=>`退回 ${steps} 步`,
 rewindTitle:(steps:number)=>`往回退 ${steps} 步？`,
 review:'看刚才',present:'看现在',earlier:(n:number)=>`停表 · ${n} 步前`,now:'停表 · 现在',
 chosenPaper:(color:string,side='')=>`先卷了${side}${color}纸`,chosenClip:'一夹收了两卷',
 above:'上方的',below:'下方的',leftPaper:'左边的',rightPaper:'右边的',
 noRoom:'占满了最后的空格',short:(free:number)=>`只剩 ${free} 格，凑不成包`,
 usedSlots:(n:number)=>`后来又卷了 ${n} 条，没凑成包`,
 reviewedPaper:'刚才先卷了虚线这条。',reviewedClip:'虚线两卷是一起收的。',
 afterTake:(reason:string)=>`${reason}。`,
 reviewCause:(choice:string,reason:string)=>`${choice}，${reason}。`,
 returnSlots:(n:number)=>`退回后还剩 ${n} 格。`,keepSlot:(n:number)=>`还剩 ${n} 格，记得留一格收包。`,
 pastPack:'退到上次打包也收不完。',undoClipTitle:'拿回这两卷？',undoClip:'退回夹在一起的两卷。',
 rewindLimit:'已收好的纸包不变，只算一次撤回。',
 lastNoMatch:'只剩一格，眼下凑不成包。',openedPack:'挪开一条，正好凑一包！',savedPack:'好险！腾出两格了。',
 openedTag:'开路成包',savedTag:'末格收包',
 streakTag:(n:number)=>`连收 ${n} 包`,doubleCatch:'又来一包，我接！',tripleCatch:'两只爪子都忙起来啦！',
 lastSlot:'只剩一格，先找已有两卷的颜色。',landing:'纸卷入架中',gathering:'正在捆这三卷',
 noHint:'试试换个顺序卷。',saveError:'没存上，再点一次。',
 pack:(n:number)=>`收好 ${n} 包`,total:'总分',
 firstRoll:'点一条纸，卷进架子。',secondRoll:'再卷一条同色的。',thirdRoll:'还差一卷，就能打包。',
 lessonLayer:'先卷压在上面的那条。',lessonExit:'先卷走挡在出口的一条。',lessonExitClear:'卷走这条，出口就通了。',lessonMatch:'架上这两卷，等一卷同色。',lessonTwoColors:'第三卷被压着，先给它开路。',
 holdPair:'先收一包，还是再攒一对？',threePairs:'三对啦，我先接哪包？',
};

export const pageCopy={
 invite:'猫咪来做客',probabilities:'招募概率',probabilityTitle:'谁会来做客',
 ticketWallet:'招募券',markWallet:'猫爪印',
 exchange:'猫爪印换朋友',emptyExchange:'先去认识更多猫咪吧',
 collectionCount:(n:number)=>`已经认识 ${n} / 8 只`,soundSwitch:'纸艺音效',musicSwitch:'背景音乐',volumePercent:(n:number)=>`${n}%`,volumeDecrease:(label:string,n:number)=>`降低${label}音量，当前 ${n}%`,volumeIncrease:(label:string,n:number)=>`提高${label}音量，当前 ${n}%`,
 featuredPreview:'每日一局 · 轻松练手，不影响主线进度',featuredDate:dayLabel,
 levelsCleared:(n:number,total:number)=>`已通关 ${n} / ${total}`,
};

export const roomCatCopy={
 labels:(name:string)=>[`摸摸${name}的头`,`碰碰${name}的肚子`,`拍拍${name}的爪子`] as const,
 lines:{
  orange:['耳根最舒服啦。','好痒，肚皮给你摸。','让我伸个懒腰。'],
  calico:['我能跳这么高！','软乎乎的，踩两下。','看我扑过来！'],
  black:['哼，就看你一眼。','别戳，毛都竖起来了。','看，我坐得多端正。'],
  tabby:['手上藏了什么？','看我的兔子蹬腿！','站高点，有鸟吗？'],
  british:['舒服得摊成一张饼了。','这样坐最省劲。','抬一下爪，也算打招呼。'],
  siamese:['喵嗷，我给你唱一段。','这条腿要舔仔细。','拜托，赏块鱼干吧。'],
  american:['等等，尾巴别跑！','抱着尾巴才好睡。','两只爪都举起来啦！'],
  ragdoll:['尾巴围着，暖暖的。','让我侧躺一会儿。','眨一下，只有你看见。'],
 } as const,
};
export const rooftopCopy={
 table:'屋顶手作桌',go:'去屋顶做手作',goWith:(name:string)=>`带${name}去屋顶`,
 make:(part:string)=>`做${part}`,resume:'接着卷',place:'摆进小屋',visit:'去屋顶看看',next:'继续做下一部分',
 progress:(count:number)=>`已做好 ${count} / 3 个部件`,made:(part:string)=>`${part}做好了`,
 left:(parts:readonly string[])=>`还差${parts.join('和')}`,done:'两件手作都做好了',
};
