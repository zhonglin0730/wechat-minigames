# P3-A1 可信账户本地合同与假云档

本片是 **P3-A1 合同脚手架**。真实账户/云档接入未完成，真实账户接入待钟麟授权 P3-A2。P3-A 仍以“实际账户接入成功才写完成”为标准。没有云环境、AppID 申请、SDK 接入、私钥、secret、真实账户或部署；微信云开发只是倾向选型与后续适配点。

依据为 revision.json 的 account_id 唯一键、恢复不重放、内容身份与版本约束，以及 backlog P3-A、D06/D07。本修订没有指定字段合并算法，下面的 revision 条件写入、整档恢复和回滚拒绝是本片明确记录的本地合同决策，不冒称 revision 已规定算法。D01/D02 沿用既有建议默认，不改教学迁移或日券首次接纳日。

## 身份与权限

`Account` 区分 `local-development` 与 `formal`。本地 ID 固定为 `local-development-account`，正式 ID 禁用该保留值。`PlatformIdentityPort` 按 platform + appId + platformUserId 映射稳定 accountId；fixture 显式提供映射，不随机生成账户，同一平台身份不能绑定不同账户。两设备使用同一映射得到同一 ID，多个身份归同一账户必须显式绑定。

真实接入应由服务端验证平台身份凭证并查询映射，客户端提交 openid 或 accountId 字符串不构成认证。原始平台身份与授权材料不得放在进度云档中，也不能用设备 ID、入口、日期替代账户 ID。fixture 解析只证明映射合同，不证明微信身份已认证。真实 `notIntegratedIdentity` 不返回假身份。

P1/P2 的日券与永久奖励中本地 accountId 保持原样，续玩和招募的本地回执也不换键。A1 没有正式账本迁移或权益继承政策，不将旧本地进度重写成正式账户云档。正式账户通过 FakeCloud、会话或真实适配器均不能消费或发放本地权益，返回 `not-integrated`。正式账户文档未来必须由认证服务生成、绑定正式 accountId 与服务端账本；本片不提供可写的正式文档实现。

## 文档与客户端接线

`CloudSaveDocument` 的实际可验证开发文档包含：

| 字段 | 合同 |
|---|---|
| schemaVersion / authority | 1 / development-fixture，明确无正式权益 |
| account | 分型本地账户；正式分型保留在端口输入，不允许提升本地档 |
| revision | 正整数，首次 1；每次成功条件写入恰好 +1 |
| versions | generation、contentVersion、rulesVersion、progressVersion；精确已知才读写 |
| progress | 原 v3 全档：成绩、设置、整关进度、challengeState、continueData、recruitmentData、dailyData、permanentData、sceneDisplayData、未知旧字段封存 |
| pending | 原请求/事件/队列的引用，必须与 progress 一致，不是新的发奖命令 |

内容版本由当前正式 20 关的真实几何指纹组成；局面仍逐一核对原 snapshot 的 contentVersion/rulesVersion。A1 的云档校验范围是当前正式单幕 20 关及已有精选占位，样板与未生产正式多幕不能通过云档冒充正式内容。wholeProgress 结构保留并经原解析器验证；未来正式多幕须在 P3-A2 加入已验定义与版本，不能直接套用样板坐标。

待操作引用包括：未应用的 requested/confirmed/granted 续玩请求 ID、待接纳完成 eventId、prepared 招募请求 ID、永久首通 pendingClearKeys、招募 pendingMainLevels。局面 current/pending、冻结精选题、prepared 候选及其保底保持整档原值。任何同步均不调用发奖、抽卡、serverAccept 或日券结算。

默认两端仍使用原 `loadProgress/saveProgress` 与原键，内部通过 `createLocalSavePort` 读写同一个本地 storage，不联网、不改变 P2 经济调用链。`ProgressSavePort` 是同步读档/保存替换接口，`CloudSavePort` 是异步读取/compareAndSwap 接口。可选 `createCloudSaveSession` 实现前者，并注入后者；测试以 `session.read()/session.save()` 接到真正的 createProduct。开发会话使用独立设备合同存储，实际接入者必须选择与原 P2/正式账户隔离的键。本片不在默认入口自动启用云同步。

设备合同一次保存 version、account、known（完整最近云档与 revision 高水位）、progress 草稿及 conflictBackup。冷启动校验，不以坏档或未知版本当空档；保存失败保持最近成功全档。conflictBackup 只保留最近一次被替换的本地草稿；不是多版本云备份或完整历史。

## 同步与冲突决策

1. 同一账户首次上传 expectedRevision=0，云端缺档才能创建。FakeCloud 的比较和替换之间无 await，竞争仅一次成功；这不是正式数据库事务。
2. 推送前读云端，云 revision 必须等于本地 known revision，最终再 CAS。冲突时不写、不合并，不相加券/印/成绩或取并集免费资格，草稿原样保留。
3. 用户明确选恢复对应的调用为 pull，采用完整云档并保留最近本地修改于 conflictBackup；恢复同 challenge，不刷新机会/提示/教学 claimed，不重放回执。当前无新增玩家 UI；这一步由 fixture 显式选择，真实产品交互待 P3-A2。
4. 离线保存本地草稿与待操作，推送返回 offline；重连仍用原 base CAS。离线完成不在 A1 接纳，不改 D02，pending daily 仍待后续服务端处理。
5. schema 或 versions 任一未知都拒读入/拒覆盖，嵌套坏版本经既有 P2 解析器拒绝；未知原云文档保留。不能靠设备时间或“较大关号”覆盖。
6. 远端 revision 小于设备持久化 known，或已见云档后来缺失，报 rollback；相同 revision 内容不一致报 revision-reused。JSON 字段顺序不构成变化。
7. 云端提交成功后本地回执拒写/响应丢失，原草稿仍保留。下次请求先报 conflict，再显式拉取原提交，不重复提交权益。A1 没有 P3-B 的操作级事务重放。
8. 同设备同步期间返回 busy，并拒绝并行本地 save，避免异步回包覆盖新草稿。正式游戏默认本地路径不触发该锁；正式同步的生命周期与交互另验。

## 备份、成本与未验证

权限、备份与成本占位见 `p3-a1-cloud-save.json`。生产文档读写须由认证账户归属校验和服务端事务控制，不能直接开放客户端改资源。原始凭据不入仓；没有真实凭据，所以私钥保管、轮换/权限撤销也未验证。

服务端备份恢复应作为新的单调 revision 提交，并维护可验证恢复世代/审计；A1 的 restoreFixture 仅用于制造回滚反例。新设备无高水位，不能识别整体旧备份；本地清档也会失去该依据。该限制由测试明确证明，不声称完成抗回滚或跨设备正式钱包。

成本占位没有连接计费 API，实际读写/流量/存储/备份费用均为 null。FakeCloud 的调用计数仅验证本地协议开销，不是云服务用量或报价。正式接入需重新核目标账户能力、同步频率、失败重试、包体与费用；未声明任何云产品价格。

固定验收门为 `node scripts/validate-p3-a1.mjs`。完整日志、冲突矩阵、开发文档示例、方法、逐条自验、未验证列表和 Chrome 320/390/1280 报告在 `artifacts/commercial/P3-A1/`。真实开通/两真机/私钥保管/实际费用、P3-B 权威续玩事务、P3-C/D 广告与正式随机、P3-E 日券、低端 P95/帧率/内存/Cocos 均未完成。
