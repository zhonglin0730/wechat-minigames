# P1-17 观察员试玩记录模板

状态：待真人 / 待真机。复制后另存；本文件不是真人数据。

## 批次与参与者

- 匿名participantId：____；观察员：____；日期/时区：____
- 内容版本：commercial-samples-v1.1；规则版本：whole-v1.1；代码版本：____
- 既有经验priorExperience：____；已接触的样板及顺序：____
- plannedOrder：____；实际顺序及偏离原因：____；疲劳/学习效应：____
- 设备/系统/浏览器版本：____；微信真机状态：待真机；低端性能：待真机
- D05样测基线（可改，批次前冻结）：观察窗24h；闲置30s停累计；本批是否改值/原因：____
- 若改参数：在observation-policy.json另存协议；P1-16分析器仍固定24h/30s，需另行适配验证或明确人工按新协议汇总。

## 口径

1. 首尝分母由每个参与者/样板/内容和规则版本首次first_start确定；退出、重开、续玩都保留，resumed沿原challengeId不新增分母。
2. 仅首个challenge在冻结观察窗内、未续玩完成整关才算自然首尝通过；只清一幕不算。免费提示另列不扣分母，主持人解释另列并分层。
3. 成熟按首次开始+24h判断，与完成与否无关；未到期单列，到期仍未完成记未通过。报全分母、成熟/未成熟数、成熟通过数/率与Wilson 95%区间，0分母写未测/null。
4. 一次成功有效用时逐challenge列出；失败或重开挑战的有效用时另列，再报含成功与重试的累计有效用时。退出恢复仍属于同一次；累计重试不能当新增内容时长。
5. 有效=前台观察+操作。后台→广告→加载→暂停→闲置→切幕→观察/操作依次互斥；连续无真实活动30s起停累计，长思考也可能被截断。checkpoint不刷新活动。
6. 卷动只记录有效区间内动画并集，不重复扣除；切幕单列，并另报有效+切幕的前台总用时。缺离开标记的跨session间隔记未观察，止于最后事件，as-of只决定成熟。
7. 失败后选择按每个failed事件形成的失败片段记录：免费重开、合同续玩、结束、保存退出、未观察到选择；明确区分未选择与丢失观察。续玩来源tutorial/emergency/video只记实际已兑现来源，不据此推测shown/completed或收入。
8. 续玩后通关率分母=该样板首开观察窗已成熟、且窗内实际兑现续玩的challenge数；分子=其中窗内整关完成数，续玩后退出/再失败留分母。待真实数据填报。
9. 下一关启动率分母=该样板首开观察窗成熟且窗内整关完成的challenge数；分子=其完成后、同窗内确实first_start另一level的challenge数。choice=next-level仅表示意愿，不能当实际启动；同图replay不算下一关。
10. 观察优先自然错误；无错误可用事后诊断图，diagnosticOnly=true并注明独立诊断身份；同图重玩更快只算熟悉，不替代学习迁移。

## 单次挑战与逐幕原始记录（按实际复制）

- levelId / stageId：____；challengeId：____；sessionId：____
- 首次first_start UTC毫秒：____；窗截止：____；asOfMs：____；成熟/未成熟：____
- 重开previousChallengeId→新challengeId：____（回第1幕）；保存退出/恢复：____（原ID）
- 免费提示hint_used：____；主持人host_intervention原话与时点：____
- 首触及前三次input（取消/空白也记）：____
- 每次误卷：eventId / 真正ribbonId / covered、exit或both / 原话 / 下次检查位置：____
- 失败幕位、最后一错、之后choice与时间：____
- continue_granted来源 / requestId / delivery：____；续玩后通关/再失败/退出：____
- 下一关意愿choice：____；实际另一levelId的first_start及UTC毫秒：____
- 一次成功有效用时：____；失败/重开用时：____；全部累计有效用时：____
- 观察/操作/后台/广告/加载/暂停/闲置/切幕/未观察毫秒：____；有效区间动画并集：____

| eventId | sessionId | atMs（UTC整数毫秒） | levelId | stageId | challengeId | type | data（JSON） |
|---|---|---|---|---|---|---|---|
| ____ | ____ | ____ | ____ | ____ | ____ | ____ | ____ |

事件不得倒序；新session先resumed，保留原eventId前缀并去重；恢复不重放input/stage_completed/grant。机器JSON以records.schema.json为准，未知/未发生的事件不要补造。

## Schema事件data字段对照

| type | data字段（均必填；无字段用{}） |
|---|---|
| first_start | {} |
| restart | previousChallengeId |
| resumed | from=snapshot/pending-original |
| stage_started | {} |
| stage_completed | {} |
| level_completed | {} |
| input | outcome=removed/blocked/cancelled/blank；ribbonId；reason=covered/exit/both/ |
| failed | {} |
| continue_granted | source=tutorial/emergency/video；requestId；delivery=initial/pending-original |
| hint_used | {} |
| host_intervention | note |
| choice | choice=restart/continue/finish/next-level/replay；extraReward |
| saved_exit | {} |
| abandoned | {} |
| activity | {} |
| checkpoint | {} |
| timing_state | mode=observation/operation/paused；foreground；advertising；loading；transition；rolling |

## 四项观察写回字段（按幕复制）

- levelId / stageId：____
- naturalStart（自然上手：前三次自主操作、引导/跳过）：____
- failureUnderstanding（理解失败：具体挡路条及下一次做法）：____
- transfer（学习迁移：新幕/新布局身份、同类复错）：____
- voluntaryContinuation（自愿继续：可结束且无额外猫券，选择和原话）：____
- diagnosticOnly：____（未观察保留null；诊断与自然失败分开）
- fatigue：____

未观察字段保持null；有真实观察才将复制的records.template.json的dataKind改为human-observation，不得将合成示例改名冒充真人。批次汇总填写aggregate.template.json；它是独立汇总表，不属于records.schema.json。

## 顺序与汇总

后续建议20–30位新人，尽量均分四序列：O1-O2-M1-M2、O2-O1-M2-M1、M1-M2-O2-O1、M2-M1-O1-O2。T1/T2教学单独观察，其余样板分散安排，不强迫一人一次做完12关；后续关已受教学者不称零经验。每关公布实际分母，按经验、提示、主持人、顺序与疲劳分层；无随机分配不作因果结论。

默认合同分析（原记录另存，输出新目录）：

`npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-17/observed-export --records 真实记录.json --as-of UTC毫秒`

该命令核验生命周期并输出单人逐关/挑战用时；批次Wilson区间、失败选择/续玩通关/下一关启动率按上述分子分母另填汇总表，不声称P1-16已自动完成批次统计。
