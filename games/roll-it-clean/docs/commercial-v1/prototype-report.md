# P1-16 指标导出与试玩记录合同

执行 `npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16`。在游戏目录执行，输出目录相对游戏根目录；也支持绝对目录。报告是离线审阅工具，不作为运行配置，不向游戏接入遥测、广告或奖励。

## 产物与指标

- `report.html`、`report.json`：12关清单、23幕、总N、幕数与问题披露；`manifest.json`保留独立样板身份、版本、槽及抽样进度档。
- `stages/<stageId>.html/json`：每幕N、完整依赖节点及边、边/节点深度、最长完整链与覆盖链、合法入口直方图、单入口分子/分母、可解性/最少步数/死局、交叉、三尺寸卷端暴露、试玩记录字段。
- `screenshots.json`：P1-11～15既有开局/完成截图的索引，含320/390/1280视口、原路径、相对链接、字节数及SHA-256。导出命令不重拍或复制旧图；目录需随仓库打开，移走目录时应同时带上引用证据。
- `ab-controls.html/json`及`a-controls.json`、`b-controls.json`：重新计算实际条数、方向/长度/宽度、层数、包围盒、纸面占用、三尺寸缩放/暴露、入口和依赖。沿用旧报告对混杂的披露，不把样板观察当因果实验。
- `methods.json`、`source-comparison.json`：计算口径与P1-11～15旧`level-audit`对照。
- `records.template.json`、`records.schema.json`、`records-contract.html`：空记录、结构Schema及填写约定；`records.example*.json`仅是明确标注的合成合同示例，不是真人数据。

深度按幕独立。完整边为真实`obstruction`给出的覆盖与出口前置，保留全部几何依赖，不作传递约简；深度以边计，链节点数=边数+1。整关只给总N、幕数及逐幕深度数组，不把幕间强制先后拼成依赖深度。裸纸带ID仅在幕内有效。

23幕全部穷举合法可达状态并去重；复用P1-12的`dependencyAudit`及真实`measureLevel`。正确性前提是固定几何、z和出口，移除只减少阻挡，缓存前置恰等于`available`；定向测试在23幕每个可达状态逐一比较原`available`。每个状态等权，入口0包含空盘；单入口分母排除空盘，不是玩家访问概率。当前导出器只接受1–20条，过大直接报错，没有抽样降级。`measureLevel`内部旧模拟不作为本报告的状态或真人结果。

可见交叉采用真实纸面斜交：`|sin夹角|>0.15`、正面积相交，交集扣除更高纸面的联合遮挡，容斥计算。它是可见纸面面积代理，不包括卷轴、侧沿、阴影或人眼辨认；不把几何数量等同可读交界数。卷端复用`exposureAudit/createHitMap`，全在场、固定`fitBoard`给出移除后的暴露下界，明确不是逐状态几何穷举。12/24 CSS px及50%仍是待审阅的推荐值。96×96网格的联合纸面占用单独标记为估计，不参与合法入口分布。

难度立场为“有得想、但无死局”。C2首幕开局仅1/16入口、A组O2并不比O1更深、B组18→12条与2→3幕等混杂均只在报告披露。本任务不改盘，不为目标时长或失败率调整输入。

## 记录与挑战身份

记录单位为一个匿名参与者在相同内容/规则版本下的事件与观察。复制模板后填写`participantId`、既有经验、计划顺序、四项观察及疲劳。`dataKind`必须区别`human-observation`、`synthetic-contract-example`与`template`。未观察为`null`，空模板不产生12个虚构首尝分母。

每个参与者/样板/版本首次开局仅一次`first_start`，冻结首个`challengeId`和24小时窗口。`saved_exit`表示明确离开；`resumed`保留原挑战、幕及已提交现场，恢复不重放输入、幕完成或续玩兑现。重开用`restart`，引用原`previousChallengeId`，新`challengeId`且从幕1开始；原挑战的迟到事件不能切到新局。跨会话保留原事件前缀和ID，导入前按原`eventId`去重，不能把重新采集的恢复快照当作动作。

每条事件必有`eventId/sessionId/atMs/levelId/stageId/challengeId/type/data`。`atMs`为UTC整数毫秒，数组非递减，同时间按顺序处理；`sessionId`在进程重启时变化，不用于创造新挑战。结构Schema与解析器共享字段定义，外部JSON只在解析边界校验一次。分析器另核对生命周期、真实移除/阻挡原因、幕清空及整关完成顺序。

`input`分别记录`removed/blocked/cancelled/blank`；首触及前三次输入包含取消/空白，只有明确受阻算误卷，原因分`covered/exit/both`。分析器调用原`tryRemove/obstruction`检查已记录输入；没有输入前缀不能宣称恢复后的清空是可验证完整记录。`failed`保留真实失败幕位；`continue_granted`只记已兑现来源`tutorial/emergency/video`及请求ID。补原权益用`delivery=pending-original`，保持原来源，不当新应急或广告完成。`hint_used`、`host_intervention`及`choice`另列；无额外奖励的继续/重玩选择可用于自愿继续观察，诊断回答与自然错误分开。

## D05与计时

24小时观察窗、30秒闲置阈值均为D05暂定测量参数，不改变游戏。首个挑战在窗内、未续玩完成整关才算自然首尝通过；退出、重开、续玩保留首次开始分母。成熟只按首次开始+24小时判断，窗口到期未完成记未通过；未到期单列，不根据是否已完成筛成熟。免费提示不扣分母，主持人介入另列，做无解释表现分析时须按该字段分层。

`timing_state`提交完整的测量状态：`mode=observation/operation/paused`、`foreground/advertising/loading/transition/rolling`。前台与广告等原始标记可重叠，计时按“后台→广告→加载→暂停→闲置→切幕→观察/操作”优先级归为互斥区间。`mode`由观察员或采集适配器明确标注，不从点击间隔猜操作时长。广告来源兑现不自动产生广告时长或观看事件。

首次开始/恢复与从非活动状态返回会重设活动时点，`input/activity/hint_used/choice`才刷新真实活动。连续无活动的前30秒仍计有效时间，第30秒开始闲置，下一次真实活动恢复。`checkpoint`用于结算区间，不刷新活动；观察者思考超过30秒也可能被归闲置，必须保留这一局限。

`effectiveMs=observationMs+operationMs`；切幕独立列出，并给出`foregroundIncludingTransitionMs=effectiveMs+transitionMs`。`rollingDuringEffectiveMs`是有效区间内动画集合非空的时间并集；与观察重叠时不再次扣除，不按同时卷动的纸带数累加。互斥分类之和覆盖已记录区间，动画附加值不参与此和。

明确保存退出到恢复之间计后台；跨`sessionId`恢复且缺少离开标记时，两事件之间记`unobservedMs`，不推测为观察/广告/后台。汇总止于最后一条事件，不能用24小时成熟时间补造后续时长。单次成功的有效用时、各挑战及含失败/重开的累计有效用时分开输出。

带真实记录重跑：`npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16 --records 记录.json --as-of UTC毫秒`。两参数必须同时提供；`as-of`仅决定窗口是否成熟。输入记录与导出产物重名时会报错并保留原记录，应使用独立记录名或另一个输出目录。没有记录时，23幕保留首触、误卷、失败幕位、续玩来源和用时的未观察字段；有记录时按幕和挑战分别呈现。

## 验证与边界

`node scripts/validate-p1-16.mjs`按任务顺序运行单测、类型、架构与预算、关卡、微信构建/桩、浏览器、冻结清单、Web构建及P1-11～15专项。旧专项与普通回归输出临时目录，摘取摘要后清理；微信构建产物结束时用文件字节恢复，旧证据含既有未跟踪文件逐一核对哈希。新导出和报告渲染由`node scripts/verify-p1-16.mjs`检查。

真人时长/首尝、四项观察、微信真机和低端性能留待P1-17；本任务未接真实广告、上传、部署或Git写操作。建议提交信息见逐条自验，仅供确认。
