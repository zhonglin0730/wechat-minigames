# P1-17 工程准备逐条自验

工程准备与机器回归完成；不代表backlog中真人/真机验收完成。

| 项目 | 做到/没做到 | 证据与边界 |
|---|---|---|
| 固定顺序集中回归门 | 做到 | validation/result.json：指定16项+验收包生成/检查2项均退出0；视觉小修后2项文档定向复核也退出0。 |
| 单测与关卡检查 | 做到 | validation/npm-test.log：922项；validation/levels.log：642项（单测子集）；相关41项定向测试通过，其中旧证据失败恢复回归1项。 |
| 12关可审阅清单 | 做到 | index.html、levels/T1.html等12页；23幕333条，22,214个可达状态、死局0；每页可玩地址、指标、截图索引、待真人/待真机和问题列表。 |
| 观察与机器记录模板 | 做到 | observation-template.md、records.template.json、records.schema.json、aggregate.template.json；Schema/空记录与P1-16原字节相同，空记录分析0条trial。 |
| 分母、首尝与免费提示 | 做到 | 退出/重开/续玩留分母，恢复同challenge；首挑战窗内无续玩整关完成才算通过；提示与主持人解释另列；每关分母/成熟数/率/区间当前null。 |
| 时间和后续选择合同 | 做到 | observation-template.md：一次成功/失败重开/累计时间分开；失败选择、续玩后通关、实际下一关启动各自定义分子分母。 |
| D05可调整基线 | 做到 | observation-policy.json：默认24h/30s；可按批次调整并冻结，但原分析器仍固定，改值须另行适配验证或明确人工统计。 |
| 四项体验表 | 做到 | four-principles.html：12关×4项均默认待真人，勾选与短评可填并打印；机器探针刷新后不保留。 |
| 停止扩量草稿 | 做到 | stop-expansion.html/json：机器依赖/入口/A-B混杂/松度；若中后期主要只是更久找目标，不进P4批产，另立单一规则研究。决定待Mika/钟麟。 |
| C2三幕披露 | 做到 | levels/C2.html：C2-s1/s2/s3均明确开局1/16，未把首幕问题当作三幕已披露。 |
| R2与O组披露 | 做到 | levels/R2.html及O1/O2/O3页：R2-s2释放后9条全自由偏松；O组梳形/浅深度、重画待对照。不改盘。 |
| 单入口比例推断边界 | 做到 | methods.json：23幕逐一校验singleEntryStates=N；比例N/(状态数−1)，不能当独立难度信号。 |
| 旧证据保护 | 做到 | protection.json、diff-review.json：1,058份开工旧产物含已有未跟踪/忽略文件，最终字节变更0、新增旧证据0；138图哈希一致。 |
| 文档真实渲染与目检 | 做到 | report-render.json：17页、320/390/1280共51项，无断链、页面错误和外部请求；已目检手机/桌面，总览多列表格改为容器内横向滚动后再确认。 |
| 包体与运行成本 | 做到 | wechat-build.json：game.js 61,764字节，基线增量0；主包62,054字节，小于262,144预算；clay分包356,032字节。离线工具/样板分析未进入默认微信包。 |
| HANDOFF与差异自审 | 做到 | HANDOFF.md与diff-review.json逐文件说明必要性；运行源码/坐标/冻结简报无diff，无阻断硬bug改盘。 |
| 真人招募/首尝率/时长/体验结论 | 没做到（本轮不做） | 实际参与者0人；记录全部待真人/null，无合成示例冒充真人。 |
| 微信样板真机/低端机/真实广告 | 没做到（本轮不做） | 仅Chrome实触与默认微信API桩；待真机，未接广告，不宣称真机通过。 |
| 扩量决定、P2/P4、Git写操作 | 没做到（本轮不做） | 决策草稿未签；未启动P2/P4，未git add/commit/push；不代替负责人决定。 |

完整回归后只调整离线报告的移动表格和披露文案，并复跑报告生成及51项文档检查；未重复游戏回归，游戏源码和几何字节均未改。完整命令与后续检查分别见validation/result.json的jobs与postReview。

执行中断保留在validation/interrupted-result.json，仅表示前7项完成；它不是最终通过结果。最终result.json为passed。

commit message: feat(roll-it-clean): 增加P1-17集中回归与12关验收包

该信息仅为建议，未执行Git提交。
