// 所有玩家可见文案；数字和进度由这里组合。
export const catPersonalityCopy={
 orange:{trait:'圆胖橘白 · 贪嘴亲人',pose:'摊坐托纸卷',greeting:['这卷圆圆的，像我。','靠我这边，软乎。'],combo:['一口气卷掉这么多！','卷得我都精神了。'],blocked:['咦，这条卡住了。','先歇一爪，再瞅瞅。'],win:['卷干净啦，开饭了吗？','卷完啦，摸摸我肚子？']},
 calico:{trait:'三花女生 · 机灵有主见',pose:'挺胸抬腕',greeting:['先别忙，我瞧瞧。','花花到位，今天我盯场。'],combo:['漂亮，就照这个节奏。','这一下，合我心意。'],blocked:['收爪，再看一眼。','别硬来，咱换个思路。'],win:['这局配合得不错。','干净利落，我喜欢。']},
 black:{trait:'黑毛细尾 · 好奇侦察员',pose:'低伏探身',greeting:['嘘，我去前面探探。','那层下面藏着什么？'],combo:['发现新线索。','又露出一条，盯住它。'],blocked:['有东西挡路，先观察。','我绕过去瞧瞧。'],win:['巡查完毕，一条不剩。','下一关，我先探路。']},
 tabby:{trait:'矫健狸花 · 闲不住',pose:'翘尾蓄势',greeting:['爪子热好了，开卷！','快快快，我蹲不住啦！'],combo:['追上了！再追一条！','别停别停，正起劲呢！'],blocked:['哎呀，扑早了。','收爪收爪，换条路！'],win:['全拿下！再来一局！','还没跑够呢！']},
 british:{trait:'敦实英短 · 慢半拍',pose:'侧卧托腮',greeting:['唔……这儿躺着正好。','开始吧，我醒着呢。'],combo:['嗯？已经这么多了。','不错……继续。'],blocked:['先放放，急也没用。','换一条……试试。'],win:['卷完了？那我接着躺。','嗯，挺好。我都看见了。']},
 siamese:{trait:'瘦长暹罗 · 话多爱问',pose:'伸颈举爪',greeting:['我举爪！先卷哪一条？','你看这条！还是那条？'],combo:['然后呢然后呢？','你怎么想到的？教教我！'],blocked:['为什么呀？被谁挡住了？','换个方向会不会通？'],win:['再来嘛，我还没聊够！','下关什么样？快带我看！']},
 american:{trait:'结实美短 · 认真靠谱',pose:'双爪坐稳',greeting:['爪子站稳，一条条来。','我守这边，你放心卷。'],combo:['顺序对了，稳稳地来。','这几条收得利索。'],blocked:['先看压叠，再看出口。','别抢，理顺了再动。'],win:['收工，检查过了。','一条不剩，妥当。']},
 ragdoll:{trait:'长毛布偶 · 温柔黏人',pose:'伏卧拥纸卷',greeting:['挨着我坐吧。','纸卷借我抱一会儿。'],combo:['嗯，陪你卷真开心。','你一动，我就跟着看。'],blocked:['没关系，我等你。','慢慢想，我哪儿也不去。'],win:['卷完也再陪我一会儿。','辛苦啦，给你靠靠。']},
};
export const catInteractionCopy={
 orange:{pet:['呼噜……再摸一下。','肚子软吧？给你靠。'],hint:['我替你瞅过啦，卷这条。','这条能走，爪子跟上。']},
 calico:{pet:['嗯，这下摸得不错。','只许再摸一下哦。'],hint:['看我指的这条，出口通。','这次听我的，从这里卷。']},
 black:{pet:['嘘……被你发现了。','摸完陪我去探路？'],hint:['发现入口，就是这里。','我探过路了，这条能走。']},
 tabby:{pet:['嘿！抓到我的痒痒啦！','再摸两下，我就出发！'],hint:['就这条，准备出爪！','跟上跟上，路在这边！']},
 british:{pet:['唔……别停。','这一摸，我更困了。'],hint:['我看了……这条。','不急，就卷亮着那条。']},
 siamese:{pet:['你喜欢我的大耳朵吗？','还有这边，也摸摸嘛！'],hint:['这条行！你看见了吗？','我找到了！先试这条？']},
 american:{pet:['收到，爪子给你搭着。','歇好了，咱们接着来。'],hint:['出口已检查，卷这条。','顺序理好了，从这里来。']},
 ragdoll:{pet:['再挨近一点嘛。','呼噜……我喜欢你。'],hint:['我们先卷这条，好吗？','别担心，我陪你看过了。']},
};
export const catCatchCopy={
 orange:['我抱住啦。','这包先放我这儿。'],calico:['接稳了，下一包。','摆整齐，看我的。'],black:['收到了，我看着。','这包藏好了。'],tabby:['接住！还有吗？','再来一包！'],british:['唔……给我吧。','放这儿，压不着尾巴。'],siamese:['我接到了！你看！','下一包是什么颜色？'],american:['放稳了。','这一包也收好了。'],ragdoll:['抱着软软的。','我替你守着。'],
};
export const clearCopy={
 aimSlots:(n:number)=>`目标 · 最多 ${n} 格`,overSlots:(n:number)=>`本局已用 ${n} 格`,
 trySlots:(n:number)=>`试试 ${n} 格`,optimalSlots:(n:number)=>`最省走法 · ${n} 格`,replaySeven:'再试七格',bestSeven:(n:number)=>`七格纪录 · 最多占 ${n} 格`,trySeven:'试试七格收完，全程不用道具',
 journey:'看看收了多少',stacked:'又收好一摞',clearedCount:(n:number)=>`已收好 ${n} 关`,
 previousPage:'上一段关卡',nextPage:'下一段关卡',levelRange:(first:number,last:number)=>`第 ${first}–${last} 关`,
 nextNumber:(n:number)=>`继续第 ${n} 关`,
 stamp:'收好了',craftStamp:'手作新添',time:'用时',catNote:'这次换我陪你。',
 calicoProgress:(count:number,goal:number)=>`花花 ${count} / ${goal}`,
 catArrived:(name:string)=>`${name}来啦`,
 tickets:(n:number)=>`招募券 × ${n}`,recruit:'去招募',
 place:'摆进小屋',placed:'已摆进小屋',
 distance:(n:number)=>`再过 ${n} 关带回家`,
 ticketGoal:'领招募券，邀请墨墨',join:(name:string)=>`带${name}一起卷`,joinHome:(name:string)=>`带${name}回家`,
 hintUsed:'这关已经帮过忙啦',ready:'点纸条，也可以点卷头。',comboLost:'连击断了',
};
export const paperCopy={nextCraft:(name:string,level:number)=>`${name} · 第 ${level} 关做成`,loadingCat:'猫咪还在路上',pet:(name:string)=>`摸摸${name}`,ask:(name:string)=>`问${name}`,
 bringCalico:'和花花一起卷',
 levelPath:(name:string)=>`${name}陪你沿纸路开卷`,milestoneNote:'有标记的关卡藏着奖励'};
export const copy = { scoreLabel:'本关分',comboLabel:'连击',totalLabel:'总分',bestComboLabel:'最高连击',newRecordLabel:'新纪录', points:(n:number)=>`${n} 分`, bestCombo:(n:number)=>`最高连击 ×${n}`, float:(score:number)=>`+${score}`, combo:(n:number)=>`连击 ×${n}`, levelBest:(level:number,best:number)=>`第 ${level} 关 · 最高 ${best}`, total:(n:number)=>`总分 ${n}`, record:(n:number)=>`新纪录 +${n}`, score:(score:number,combo:number,total:number)=>`本关 ${score} · 连击 ${combo} · 总分 ${total}`, result:(score:number,max:number,total:number,delta:number)=>`${score} 分 · 最高连击 ${max} · 总分 ${total}${delta?` · 新纪录 +${delta}`:``}`,  title:'卷个干净', restart:'重来', next:'下一关', replay:'再卷一遍', clear:'干净了', allClear:'都卷完了', soundOn:'声音开', soundOff:'声音关', choose:'选择关卡', level:(n:number)=>`第 ${n} 关`, progress:(n:number,total:number)=>`${n} / ${total}`, chain:(n:number)=>`松开 ${n} 条` };
export const productCopy={start:'开始游戏',continue:'继续游戏',settings:'设置',hint:'提示',hintUsed:'已用',pause:'暂停',resume:'继续卷',home:'返回首页',saveExit:'保存退出',retrySave:'重试保存',saveFailed:'还没保存好',saveRetryDetail:'本局仍在，点一下重试',storageUnsupported:'存档暂时无法恢复',storagePreserved:'原记录已保留，请更新或重试',pendingContinue:'续玩结果待确认，原请求已保留',back:'返回',skip:'跳过教学',tutorial:'点一下最上面那条，把它卷走',locked:'未解锁',completed:'已通关',best:(n:number)=>`最佳 ${n} 分`,finish:'完成',thanks:'谢谢你，把这里卷干净了',end:(n:number)=>`${n} 关，全都干净了`,endAction:'通关成绩',homeAction:'回到首页',select:'选关',remaining:(n:number,total:number)=>`${n} / ${total}`,levelAccess:(n:number,best:number|undefined,locked:boolean)=>`${copy.level(n)}，${locked?'未解锁':best!==undefined?`已通关，最佳 ${best} 分`:'可挑战'}`};

export const difficultyCopy={remaining:(n:number)=>`还能卷错 ${n} 次`,ruleTitle:'别急着卷',rule:'卷错三次，就要重新开始。',ruleDetail:'同一条连点只算一次。',understood:'知道了',failed:'歇一下，再试试',failedDetail:'误卷机会用完了，纸带还在原处',freeContinue:'继续卷',freeDetail:'这次免费继续，恢复 2 次机会',emergencyDetail:'今天免费继续，恢复 2 次机会',retryContinue:'重试续玩',recoverDetail:'续玩已确认，点一下恢复',continueSaveFailed:'暂时没能保存，请再试一次',restart:'免费重来',select:'返回选关',stars:(n:number)=>`${n} 星`};
export const wholeCopy={fixture:(n:number)=>`${n===2?'两':'三'}幕样例`,stage:(n:number,total:number)=>`第 ${n} / ${total} 幕`,nextStage:(n:number,total:number)=>`接着卷 · ${n} / ${total} 幕`};
export const sampleCopy={t1:'先卷走一条',t2:'换个方向也看得懂',o1:'分开看，连着卷',o2:'看见一个入口带来的变化',o3:'在分区间换一种看法',m1:'看清一片，再接下一片',m2:'每次换盘都有新重点',m3:'跨区判断还能连起来',c1:'交叉看准，出口看全',c2:'把会的判断接成一段',r1:'自己挑一片，顺手清干净',r2:'换一片，还能顺着卷',label:(id:string)=>`${id} · 教学`,stage:(id:string,n:number,total:number)=>`${id} ${n}/${total}`,tutorial:'点卷边，把它卷走'};
export const blockedCopy={covered:'还被压着',exit:'出口被挡住了',both:'还被压着，出口也有挡路条',clip:'夹住的另一卷还出不来',clipSpace:'架上放不下这两卷'};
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

export const clipLesson={ready:'点其中一卷，两卷一起收。',locked:'先挪开压纸，让夹子两头都露出来。',separate:'每枚夹子连两卷，架上记得留够格。'};

export const collectionCopy = {
 atlas:'猫咪图鉴',recruitment:'招募',owned:'已拥有',unowned:'已开放 · 未拥有',locked:'未开放',
 initial:'初始拥有',excluded:'不进奖池',
 unlock:(n:number)=>`主线第 ${n} 关首通`,
 recruitmentUnlock:(n:number)=>`第 ${n} 关开放招募`,
 placeholder:'开发占位',companion:(name:string)=>`${name}陪伴中`,select:(name:string)=>`选${name}陪伴`,appearance:'陪伴只换外观，不影响玩法',
 selected:(name:string)=>`${name}来陪你卷`,tickets:(n:number)=>`招募券 ${n}`,marks:(n:number)=>`重复猫爪印 ${n}`,
 ticketSource:'第 8 关首通或完成日券任务可领券',noTicket:'暂无招募券 · 第 8 关首通或日券任务',
 pity:(n:number)=>n===0?'下一次招募必出新猫':`再抽到 ${n} 次重复，下一次必出新猫`,
 pityRetained:(n:number,limit:number)=>`保底计数保留：连续重复 ${n} / ${limit}`,
 poolLocked:'主线第 8 关首通后开放招募',allOwned:'当前开放的猫已全部拥有',allCollected:'奖池猫已全部收集',
 nextGoal:(name:string,n:number)=>`下一只${name}：主线第 ${n} 关首通开放`,
 draw:'用 1 券招募',video:'视频招募',videoPending:'视频招募 · 暂未开放',
 exchange:(n:number)=>`${n} 印选一只新猫`,exchangeTitle:'选择要兑换的猫',exchangeNone:'没有已开放且未拥有的池猫',
 exchangeShort:(n:number)=>`需要 ${n} 枚重复猫爪印`,exchangeConfirm:'确认兑换',exchangeQuestion:(name:string,n:number)=>`用 ${n} 印兑换${name}？`,
 exchangeKept:'兑换不改变保底计数',exchangeDone:'兑换成功',confirm:'确认',cancel:'再选一只',
 normal:'普通概率',pityProbability:'保底概率',normalDetail:'可抽到已开放的猫，含已拥有的',pityDetail:'只从已开放、尚未拥有的猫中抽取',
 probabilityEmpty:'暂无合格候选，本表概率均为 0',normalTotal:'普通概率合计',pityTotal:'保底概率合计',
 probability:(n:number)=>`${n.toFixed(2)}%`,rulesVersion:'规则版本',poolVersion:'poolVersion',
 localRandom:'试玩招募，结果保存在本机',formalRandom:'正式抽取与平台随机奖励 / 概率公示适用要求',formalOwner:'由 D06 核实、P3-D 服务端落实',
 newCat:'新猫来啦',duplicate:'抽到已拥有的猫',duplicateReward:(n:number)=>`重复猫爪印 +${n}`,
 pending:'本次招募还没保存好',retry:'重试这次招募',pendingDetail:'原请求已保留，重试不会重新抽取',
 videoUnresolved:'视频结果待 P3-D 确认',saveFailed:'暂时没能保存，请重试',backRecruit:'返回招募',
};

export const longlineCopy={
 featuredCount:(count:number)=>`已累计 ${count} / 14 天`,
 featured:(count:number)=>`点点 · 已累计 ${count} / 14 天`,
 hidden:'神秘猫咪',
 bundle:(count:number)=>`打包 ${count} / 300`,
 decor:(count:number)=>`小屋摆件 ${Math.min(count,3)} / 3`,
 rescueOrPet:(rescue:number,pets:number)=>`救回 ${rescue} / 5 或摸猫 ${pets} / 50`,
};
export const windmillCopy={
 title:'和小橘做风车',entry:'今日风车',entryProgress:(n:number)=>`今日风车 ${n}/3`,visit:'看看风车',pick:'挑一色，贴上去',first:'今天卷来的纸，做第一片叶子。',
 count:(n:number)=>`已贴 ${n} / 3 片`,left:(n:number)=>`还差 ${3-n} 片，下次来接着贴。`,
 next:'卷一局，做下一片',again:'再卷今天这盘',paperReady:'贴风车叶片',ready:'三片都贴好了。',
 place:'摆进小屋',spin:'拨一下风车',catLine:(cat:string)=>`${cat}伸爪，轻轻碰了碰。`,
 saveError:'刚才没保存下来，再试一次。',colors:['朱橘','金黄','深绿','靛青','米白','灰绿'],
 firstPackRule:'先凑同色，三卷成一包。',
 dailyChallenge:'今日巧卷',firstPackGoal:(n:number)=>`${n} 卷内打首包`,slotGoal:(n:number)=>`最多占 ${n} 格`,
 secondPackGoal:(n:number)=>`${n} 卷内打两包`,secondPackResult:(n:number)=>`第 ${n} 卷打完两包`,
 firstPackResult:(n:number)=>`第 ${n} 卷打首包`,slotResult:(n:number)=>`最多占了 ${n} 格`,
 goalDone:'巧卷达成',goalMiss:'本局未达成巧卷',goalAssist:'用了辅助 · 清盘照常计分',
 weekTitle:'近七天巧卷',weekCount:(n:number)=>`达成 ${n} 天`,weekToday:'今',weekClear:'清盘',weekAchieved:'达成',
 personalBest:(result:string)=>`今日最好 · ${result}`,goalShortfall:(n:number,unit:string)=>`离目标差 ${n} ${unit}`,goalNewBest:'刷新今日最好',slotsUnit:'格',rollsUnit:'卷',
};
export const dailyCopy={
 hub:'每日',featured:'每日精选',ticket:'每日招募券',sync:'联网确认',completed:'已完成 · 可以重来',notCompleted:'尚未完成',
 placeholder:'开发占位题',notLibrary:'非正式精选题库 · 只读引用主线第 1 关',onePerDay:'每天换一题，今天随时可来卷',noExtra:'精选不推进主线，没有额外奖励',
 confirmFirst:'联网确认后计入当日',local:'本地模拟接纳 · 开发合同',locked:'日券未开放',unlock:'主线第 8 关首通后开放',
 twoDistinct:'完成两种不同内容，每天 1 张招募券',claimed:'日券已领取',sameContent:'同一关换入口不重复计数',duplicate:'重复内容：同一关换入口不重复计数',
 waitingForDraw:'已达标，待本次招募结束后发券',
 questionDate:(day:string)=>`题日 ${day}`,ticketDay:(day:string)=>`日券日 ${day}`,acceptedDay:(day:string)=>`接纳日 ${day} · 计入这一天`,
 count:(n:number)=>`今日已完成 ${n} / 2 种不同内容`,pending:(n:number)=>`待同步 ${n} 条`,
 inGame:(day:string)=>`精选 ${day.slice(5)}`,homeStatus:(day:string,done:boolean)=>`${day} · 精选${done?'已完成，可重来':'尚未完成'}`,
};

export const sceneCopy={
 movedIn:(name:string)=>`搬进${name}啦`,
 memorial:'我的小屋',use:'使用这个场景',using:'已设为当前小屋',locked:'场景未开放',empty:'空槽',owned:'已拥有',unowned:'未获得',
 enable:'摆上',disable:'收起',displayed:'已摆上',stored:'已收起',placeholder:'开发占位',appearance:'猫与装饰只换外观，不影响玩法',
 background:'场景背景 · 开发占位',unlock:(n:number)=>`主线第 ${n} 关通关后免费开放`,
 grant:(n:number)=>`主线第 ${n} 关首通赠送`,slot:(n:number,name:string)=>`槽 ${n} · ${name}`,
 scene:(name:string,open:boolean)=>open?name:`${name} · 锁`,saved:'布置已保存',saveFailed:'暂时没能保存，请重试',
 roomCrafts:'本房手作',futureDecor:'这个房间的纪念品随后续关卡开放',remove:'收起',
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
 atlasCount:(n:number)=>`已结识 ${n} / 8 位朋友`,previous:'上一页',next:'下一页',page:(n:number)=>`${n} / 2`,recruit:'招募新朋友',selected:'陪伴中',select:'选为陪伴',
 ticket:'招募券 × 1',dailyCount:(n:number)=>`${n} / 2`,distinct:'卷完两种不同内容',
 stamp:'已到账',goRecruit:'去招募',pending:'进度已存，发券待确认',waiting:'招募结束后发券',
 nextLevel:(n:number)=>`接着卷 · 第 ${n} 关`,memorialLead:'今天想摆些什么？',keepsakes:'我的小纪念',decorCount:(n:number)=>`${n} / 4`,
 prevScene:'上个场景',nextScene:'下个场景',chapter:(n:number)=>`${n} / 6`,unlock:(n:number)=>`${n} 关解锁`,placed:'已摆上',place:'摆上',stored:'已收起',useScene:'布置这个场景',artMissing:'图稿加载中',artUnavailable:'图稿暂不可用',
};

export const mainPlayCopy={
 orangeStraighten:'歪了一点，我扶好。',tabbyAlign:'再推一下，齐了！',
 firstPackDone:'小橘接住第 1 包了',firstCatchReady:'这包我来接。',calicoReady:'花花：纸包交给我。',calicoFirstPack:'花花接住第一包了',
 kraftCovered:'卷开上面的纸，看看是什么颜色。',
 exit:'退出',
 pauseTitle:'休息一下',paused:'倒计时已暂停',clearTime:(s:string)=>`过关用时  ${s}`,fastestTime:'最快用时',
 remainingTime:(s:string)=>`还剩  ${s}`,timeUp:'时间到啦',timeUpNote:'差一点，再卷一次吧。',timeLimit:(s:string)=>`本关限时 ${s}`,retry:'再试一次',
 undo:'撤回一步',expand:'加一格',expanded:'已扩格',undoTitle:'拿回这一卷？',expandTitle:'再添一个位置',
 undoDetail:'退回刚卷的那条纸。',undoLimit:'打好包的不能拆。',expandDetail:'这一局多用一个格子。',
 adPreview:'体验版免看广告，直接可用',confirmUndo:'撤回',confirmExpand:'打开格子',cancel:'再想想',
 shuffle:'打乱',shuffled:'已打乱',shuffleTitle:'换个摆法？',shuffleDetail:'架上照旧，只换桌上的卷。',shuffleLimit:'每局一次。',confirmShuffle:'免费打乱',shuffleDone:'换好了，接着卷。',shuffleFull:'先卷同色的第三卷，腾出位置。',
 tray:(n:number,c:number)=>`${n} / ${c}`,full:'放满了',deadlock:'放不下了',stoppedAt:(s:string)=>`已停表 · 还剩 ${s}`,
 deadlockFull:'架子满了，得先腾出位置。',deadlockPair:'剩一格，放不下夹在一起的两卷。',
 lastSlot:'只剩一格，先找已有两卷的颜色。',landing:'纸卷入架中',gathering:'正在捆这三卷',
 noHint:'先撤回一卷试试。',saveError:'没存上，再点一次。',
 pack:(n:number)=>`收好 ${n} 包`,total:'总分',
 firstRoll:'点一条纸，卷进架子。',secondRoll:'再卷一条同色的。',thirdRoll:'还差一卷，就能打包。',
 lessonLayer:'先卷压在上面的那条。',lessonExit:'先卷走挡在出口的一条。',lessonExitClear:'卷走这条，出口就通了。',lessonMatch:'架上这两卷，等一卷同色。',lessonTwoColors:'先卷这条，给同色的第三卷开路。',
};

export const pageCopy={
 invite:'猫咪来做客',inviteNote:'一封邀请，等一位新朋友。',probabilities:'招募概率',probabilityTitle:'谁会来做客',
 ticketWallet:'招募券',markWallet:'猫爪印',
 exchange:'猫爪印换朋友',emptyExchange:'先去认识更多猫咪吧',
 collectionCount:(n:number)=>`已经认识 ${n} / 8 只`,soundSwitch:'纸艺音效',musicSwitch:'背景音乐',volumePercent:(n:number)=>`${n}%`,volumeDecrease:(label:string,n:number)=>`降低${label}音量，当前 ${n}%`,volumeIncrease:(label:string,n:number)=>`提高${label}音量，当前 ${n}%`,
 featuredPreview:'每日一局 · 轻松练手，不影响主线进度',featuredDate:(s:string)=>s.replaceAll('-',' / '),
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
 progress:(count:number)=>`已做好 ${count} / 3`,made:(part:string)=>`${part}做好了`,
 left:(parts:readonly string[])=>`还差${parts.join('和')}`,done:'两件手作都做好了',
};
