# P1-07 跨幕快照、提示与待兑付恢复

试玩入口仍为 `/?fixture=two-stage` 和 `/?fixture=three-stage`，不上主线选关。复用原单幕几何、计分、机会和续玩合同，未制作正式12关，也未接账号事务或真实广告。

## 保存字段与版本

`Progress.version=3`、`challengeState.version=1` 沿用。旧主线继续读写 `ChallengeSnapshot.version=1`；整关使用 `version=2`，在同一载入边界核验后装载，不回放移除动作。

| 字段 | 整关语义 |
|---|---|
| `challengeId` | 保存退出/刷新保持，重开或另选整关才生成新 ID |
| `levelId` | 当前 fixture 目录序号；不是复用盘面的 `Level.id`，整关真实身份还须匹配 `whole.recordKey` |
| `contentVersion / rulesVersion` | 整关内容、规则版本；不同版本拒绝恢复，不能按当前定义猜测 |
| `stageIndex / whole.stageId` | 有序幕下标、稳定幕实例身份；允许跨幕复用裸 ribbon ID |
| `remaining` | 仅当前幕仍在场的 ribbon ID；切幕前可为空 |
| `score / combo / maxCombo` | 全挑战累计，恢复不调用 `success()` |
| `totalErrors / opportunities / continue.used` | 累计失误、剩余机会及整挑战一次续玩额度 |
| `hint.used / target` | 每挑战一次，目标只能是当前 available；目标卷走或切幕清目标，不清 used |
| `failureResolution / pendingReward` | 与同条本地账本对应的失败分支、原请求及回执 |
| `whole.phase / events` | `playing / transition / completed`；有序、已提交的 `stage_completed / level_completed` 凭证 |
| `whole.delta / firstComplete` | 整关结算差额和首通展示信息，恢复不重新计算或提交 |

`inspectChallengeStore` 检查当前 remaining 的合法移除前缀、累计分数/连击/机会边界、事件连续前缀与 challenge/recordKey/stage 归属。已完成快照还须由同条 `wholeProgress` 的 completed/最佳分支持。未知内容/规则、损坏事件、同请求却不同幕的 current/pending 组合都报真实诊断并禁止覆盖原记录。

## 单条持久化与恢复

整关现在将 `wholeProgress`、`challengeState`、`continueData` 放进**同一份 Progress、同一次存储替换**。终幕完成时，最佳/首通/目录解锁与完成凭证同时提交；不会出现一份档写了奖励、另一份档还停在未完成的情况。没有新增通用存储框架。

保留 P1-06 的 `${progressSlot}:session:p1-06` 键名，以免更换键时丢失挑战序号、请求和教学资格。旧 `${progressSlot}` 整关成绩根键只在 session 尚无 `wholeProgress` 时作为只读导入源；首次成功写入后以 session 为准，不双写。旧主线 v3、v2 和 legacy 成绩路径不受 fixture 导入影响。

P1-06 从未保存跨幕盘面，不能追溯恢复当时不存在的 remaining；它保存过的成绩、资格和合同继续读取。P1-07 创建的 v2 快照才承诺跨幕现场恢复。回退到旧代码时，旧快照校验会拒绝 v2，不能把它当空档覆盖；需要旧程序继续游玩时应先另存原记录，不能通过改版本号伪造兼容。

四个中断点分别恢复为：幕内 playing；清空后 transition；换盘后的下一幕 playing；失败时 failed/pendingContinue。终幕 completed 快照直接恢复结算。`WholeRun.restore` 只装载事件凭证，不调用 `completeStage`、不写最佳、首通或其他奖励；三幕完成仍只有3个 stage 事件和1个 level 事件。本地目前没有猫/券/装饰发奖模块，未声称验证服务端发奖。

动画、音效、手势和400ms去重时钟仍不入档。transition 恢复重建一次240ms视觉过渡；暂停可冻结它，切幕后立即保存新 stageIndex/盘面，不重复旧幕事件。

## 提示与待兑付

提示按钮使用现有确认手势链，每次挑战只接受一次；高亮当前 available，不自动卷、不计分、不增加 errors、不扣星。提示额度跨幕、保存退出及恢复保持；只有新挑战刷新。已用按钮禁用并显示“已用”。

pending 按 challengeId 存原失败快照，内含 stageIndex 和精确整关 recordKey。迟到回调只登记原请求，不能给新挑战或另一整关补机会。`resumePending(requestId)` 显式恢复匹配的原幕/原 ID；已有 granted 凭证仍只应用一次，剩余机会设为2，不补连击。未知视频终态保留 pending，不假定成功。真实广告仍 unavailable，无视频入口。

写入失败保留最后成功的完整存档，失败现场/原请求留在内存；保存退出停在异常页，重试成功才离开。confirmed 已成功保存而 grant 拒写时，刷新仍回原失败幕，重试同请求。grant 已保存、apply 前中断也只应用原凭证。持续拒写期间新变化不能承诺跨进程保留。

## 复现与边界

- 定向：`npx vitest run tests/whole-snapshot.test.ts`，24项；同时保留15项幕运行和27项单幕快照回归。
- 全套：`node scripts/validate-p1-07.mjs`。浏览器专项默认开发服；`ROLL_IT_CLEAN_PREVIEW=1 node scripts/verify-p1-07.mjs` 使用已构建产物，真实触摸、保存退出、刷新及重进，不通过诊断接口改游戏状态。仅待兑付场景注入存储拒写。
- 证据复核：`node scripts/report-p1-07.mjs`。产物在 `artifacts/commercial/P1-07/`，含5组完整字段比对、前后截图、连续恢复录屏、命令日志、包体和未改范围指纹。
- 微信验证是静态检查及4组API桩；微信真机、实际微信多幕入口、Cocos编辑器、正式账号事务、真实广告与代码上传均未做。
