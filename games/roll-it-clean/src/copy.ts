// 所有玩家可见文案；数字和进度由这里组合。
export const copy = { scoreLabel:'本关分',comboLabel:'连击',totalLabel:'总分',bestComboLabel:'最高连击',newRecordLabel:'新纪录', points:(n:number)=>`${n} 分`, bestCombo:(n:number)=>`最高连击 ×${n}`, float:(score:number)=>`+${score}`, combo:(n:number)=>`连击 ×${n}`, levelBest:(level:number,best:number)=>`第 ${level} 关 · 最高 ${best}`, total:(n:number)=>`总分 ${n}`, record:(n:number)=>`新纪录 +${n}`, score:(score:number,combo:number,total:number)=>`本关 ${score} · 连击 ${combo} · 总分 ${total}`, result:(score:number,max:number,total:number,delta:number)=>`${score} 分 · 最高连击 ${max} · 总分 ${total}${delta?` · 新纪录 +${delta}`:``}`,  title:'卷个干净', restart:'重来', next:'下一关', replay:'再卷一遍', clear:'干净了', allClear:'都卷完了', soundOn:'声音开', soundOff:'声音关', choose:'选择关卡', level:(n:number)=>`第 ${n} 关`, progress:(n:number,total:number)=>`${n} / ${total}`, chain:(n:number)=>`松开 ${n} 条` };
export const productCopy={start:'开始游戏',continue:'继续游戏',settings:'设置',hint:'提示',hintUsed:'已用',pause:'暂停',resume:'继续卷',home:'返回首页',saveExit:'保存退出',retrySave:'重试保存',saveFailed:'还没保存好',saveRetryDetail:'本局仍在，点一下重试',storageUnsupported:'存档暂时无法恢复',storagePreserved:'原记录已保留，请更新或重试',pendingContinue:'续玩结果待确认，原请求已保留',back:'返回',skip:'跳过教学',tutorial:'点一下最上面那条，把它卷走',locked:'未解锁',completed:'已通关',best:(n:number)=>`最佳 ${n} 分`,finish:'完成',thanks:'谢谢你，把这里卷干净了',end:(n:number)=>`${n} 关，全都干净了`,endAction:'通关成绩',homeAction:'回到首页',select:'选关',remaining:(n:number,total:number)=>`${n} / ${total}`,levelAccess:(n:number,best:number|undefined,locked:boolean)=>`${copy.level(n)}，${locked?'未解锁':best!==undefined?`已通关，最佳 ${best} 分`:'可挑战'}`};

export const difficultyCopy={remaining:(n:number)=>`还能卷错 ${n} 次`,ruleTitle:'先看清，再卷',rule:'从这关起，受阻会用掉一次误卷机会',ruleDetail:'连点同一条只算一次，卷之前看看出口',understood:'知道了',failed:'歇一下，再试试',failedDetail:'误卷机会用完了，纸带还在原处',freeContinue:'继续卷',freeDetail:'这次免费继续，恢复 2 次机会',emergencyDetail:'今天免费继续，恢复 2 次机会',retryContinue:'重试续玩',recoverDetail:'续玩已确认，点一下恢复',continueSaveFailed:'暂时没能保存，请再试一次',restart:'免费重来',select:'返回选关',stars:(n:number)=>`${n} 星`};
export const wholeCopy={fixture:(n:number)=>`${n===2?'两':'三'}幕样例`,stage:(n:number,total:number)=>`第 ${n} / ${total} 幕`,nextStage:(n:number,total:number)=>`接着卷 · ${n} / ${total} 幕`};
export const sampleCopy={t1:'先卷走一条',t2:'换个方向也看得懂',o1:'分开看，连着卷',o2:'看见一个入口带来的变化',o3:'在分区间换一种看法',m1:'看清一片，再接下一片',m2:'每次换盘都有新重点',m3:'跨区判断还能连起来',c1:'交叉看准，出口看全',c2:'把会的判断接成一段',r1:'自己挑一片，顺手清干净',r2:'换一片，还能顺着卷',label:(id:string)=>`${id} · 教学`,stage:(id:string,n:number,total:number)=>`${id} ${n}/${total}`,tutorial:'点卷边，把它卷走'};
export const blockedCopy={covered:'还被压着',exit:'出口被挡住了',both:'还被压着，出口也有挡路条'};

export const collectionCopy = {
 atlas:'猫咪图鉴',recruitment:'招募',owned:'已拥有',unowned:'已开放 · 未拥有',locked:'未开放',
 initial:'初始拥有',gift:'主线第 1 关首通赠送',excluded:'不进奖池',
 unlock:(n:number)=>`主线第 ${n} 关首通`,
 placeholder:'开发占位',companion:(name:string)=>`${name}陪伴中`,select:(name:string)=>`选${name}陪伴`,appearance:'陪伴只换外观，不影响玩法',
 selected:(name:string)=>`${name}来陪你卷`,tickets:(n:number)=>`招募券 ${n}`,marks:(n:number)=>`重复猫爪印 ${n}`,
 ticketSource:'券来源：关 3 首通、两不同内容日券',noTicket:'暂无招募券 · 关 3 首通或日券任务',
 pity:(n:number)=>n===0?'下一次招募必出新猫':`再抽到 ${n} 次重复，下一次必出新猫`,
 pityRetained:(n:number,limit:number)=>`保底计数保留：连续重复 ${n} / ${limit}`,
 poolLocked:'主线第 3 关首通后开放招募',allOwned:'当前开放的猫已全部拥有',allCollected:'奖池猫已全部收集',
 nextGoal:(name:string,n:number)=>`下一只${name}：主线第 ${n} 关首通开放`,
 draw:'用 1 券招募',video:'额外招募（视频）',videoPending:'视频招募待 P3-D 接入',
 exchange:(n:number)=>`${n} 印选一只新猫`,exchangeTitle:'选择要兑换的猫',exchangeNone:'没有已开放且未拥有的池猫',
 exchangeShort:(n:number)=>`需要 ${n} 枚重复猫爪印`,exchangeConfirm:'确认兑换',exchangeQuestion:(name:string,n:number)=>`用 ${n} 印兑换${name}？`,
 exchangeKept:'兑换不改变保底计数',exchangeDone:'兑换成功',confirm:'确认',cancel:'再选一只',
 normal:'普通概率',pityProbability:'保底概率',normalDetail:'含已拥有猫，按已开放权重归一',pityDetail:'仅已开放未拥有猫，按权重归一',
 probabilityEmpty:'暂无合格候选，本表概率均为 0',normalTotal:'普通概率合计',pityTotal:'保底概率合计',
 probability:(n:number)=>`${n.toFixed(2)}%`,rulesVersion:'规则版本',poolVersion:'poolVersion',
 localRandom:'本地开发随机',formalRandom:'正式抽取与平台随机奖励 / 概率公示适用要求',formalOwner:'由 D06 核实、P3-D 服务端落实',
 newCat:'新猫来啦',duplicate:'抽到已拥有的猫',duplicateReward:(n:number)=>`重复猫爪印 +${n}`,
 pending:'本次招募还没保存好',retry:'重试这次招募',pendingDetail:'原请求已保留，重试不会重新抽取',
 videoUnresolved:'视频结果待 P3-D 确认',saveFailed:'暂时没能保存，请重试',backRecruit:'返回招募',
};

export const dailyCopy={
 featured:'每日精选',ticket:'日券任务',sync:'联网确认',completed:'已完成 · 可以重来',notCompleted:'尚未完成',
 placeholder:'开发占位题',notLibrary:'非正式精选题库 · 只读引用主线第 1 关',onePerDay:'每天 1 题，开局后题目版本不变',noExtra:'精选不推进主线，没有额外奖励',
 confirmFirst:'联网确认后计入当日',local:'本地模拟接纳 · 开发合同',locked:'日券未开放',unlock:'主线第 3 关首通后开放',
 twoDistinct:'完成两种不同内容，每天 1 张招募券',claimed:'日券已领取',sameContent:'同一关换入口不重复计数',duplicate:'重复内容：同一关换入口不重复计数',
 waitingForDraw:'已达标，待本次招募结束后发券',
 questionDate:(day:string)=>`题日 ${day}`,ticketDay:(day:string)=>`日券日 ${day}`,acceptedDay:(day:string)=>`接纳日 ${day} · 计入这一天`,
 count:(n:number)=>`今日已完成 ${n} / 2 种不同内容`,pending:(n:number)=>`待同步 ${n} 条`,
 inGame:(day:string)=>`精选 ${day.slice(5)}`,homeStatus:(day:string,done:boolean)=>`${day} · 精选${done?'已完成，可重来':'尚未完成'}`,
};

export const sceneCopy={
 memorial:'纪念页',use:'使用这个场景',using:'当前场景',locked:'场景未开放',empty:'空槽',owned:'已拥有',unowned:'未获得',
 enable:'摆上',disable:'收起',displayed:'已摆上',stored:'已收起',placeholder:'开发占位',appearance:'猫与装饰只换外观，不影响玩法',
 background:'场景背景 · 开发占位',unlock:(n:number)=>`主线第 ${n} 关通关后免费开放`,
 grant:(n:number)=>`主线第 ${n} 关首通赠送`,slot:(n:number,name:string)=>`槽 ${n} · ${name}`,
 scene:(name:string,open:boolean)=>open?name:`${name} · 锁`,saved:'已保存',saveFailed:'暂时没能保存，请重试',
};
