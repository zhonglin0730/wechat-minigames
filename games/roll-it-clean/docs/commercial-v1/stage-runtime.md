# P1-06 幕切换与整关完成边界

P1-07已补齐跨幕快照、一次免费提示和原幕待兑付恢复，见[跨幕保存合同](cross-stage-save.md)。下文P1-06的分键存储、返回后重来和无提示说明仅为当轮历史状态，由该文覆盖；单幕规则和完成事件边界继续沿用。

P1-08将830ms卷动替换为长度映射180–360ms，保留240ms幕过渡；过渡顶栏与横幅统一显示目标幕。见[短卷动及延迟口径](rolling-feedback.md)。下文830ms/固定1000ms结算描述为历史值。

本轮接入 P1-05 的两幕/三幕 fixture。启动 `npm run dev` 后访问 `/?fixture=two-stage` 或 `/?fixture=three-stage`，在首页点开始。主线选关不增加项目。两份同名定义继续分别计分；只用于验证合同，不是12个正式样板。

## 单幕判定与跨幕状态

仍由 `core/game.ts` 的 `tryRemove` 判断真实清空，没有新增另一套几何判定。`render/game.ts` 的 `setBoard/advanceStage` 仅重建盘面、布局和视觉瞬态，保留原 `createScore/createMistakes` 实例；只有重开调用旧 `start` 重置整个挑战。

score、combo、maxCombo、errors、剩余机会、continueUsed 跨幕保留。去重时间表按新局面清理；纸带 ID 按幕使用，不继承旧 removed、残影和高亮。来源 Level.id=1/3 只标识复用盘面；fixture 整个挑战显式使用 ruleLevel=4 的3次机会，不能从当前幕的来源ID推断教学保护。

保留既有830ms卷动，动画期间其他合法目标立即可操作；180–360ms映射属于P1-08，本轮未做。幕尾逻辑清空即进入 `stage-transition`，显示下一幕文案，240ms后自动换盘；不等待830ms全部播放完，不用慢动画拉时长。此时旧盘已经没有合法目标，过渡结束立即开放新盘。暂停/后台冻结活动时间，恢复不跳过过渡。切幕取消未抬起的旧手势，避免同名纸带被穿透误点。

## 本地完成事件

`createWholeRun` 接收真实清空后的回调。每个回调绑定 challengeId 和 stageIndex；当前幕先关闭再登记，重复/旧挑战/乱序回调不能重做。

| 时刻 | 事件 | 持久进度 |
|---|---|---|
| 中间幕清空 | 仅一个 `stage_completed` | 不写整关最佳、首通或解锁；不调用长期奖励 |
| 终幕清空 | 该幕 `stage_completed`，随后一个 `level_completed` | 一次整关提交最佳、首次完成键和目录解锁字段 |
| 同一终幕回调重复100次 | 不新增事件 | 不重复提交 |
| 新挑战低分重玩成功 | 新挑战的完成事件，firstComplete=false | 保留原最佳，不重复登记首通 |

每个本地事件包含 type、challengeId、levelId、recordKey、stageIndex、stageId、score/combo/maxCombo、errors、opportunities、continueUsed；`level_completed`另带firstComplete/delta。本轮只是本地可观察序列，没有统计上传或服务端奖励账本。

零错连击按整个挑战累计：两幕3+6=9条，`50*9*10=4500`；三幕3+6+3=12条，`50*12*13=7800`。分幕满分相加仅2700/3300，不应得到该结果。第一幕错1次、第二幕再错2次时，累计3次失败；续玩恢复为2次且整挑战仅一次，不补连击。

## P1-06的进度与旧档隔离（P1-07已合并保存）

- `roll-it-clean:save:fixtures:p1-05`：版本1的整关成绩档，包含字符串地址bests、completed键、unlockedLevel。三个字段只在终幕一起提交；不走旧parseRecords的数字键过滤。未知/坏档阻止开始，不能用默认空档覆盖。
- 上述slot加`:session:p1-06`：本地续玩合同与设置。按既有P1-03合同保存挑战序号/请求/教学资格，避免重开重复领取；不读取旧主线v2/legacy记录。
- 旧`roll-it-clean:save:v3`和基线档均保持原路径、记录及快照行为。fixture终幕更新的是自己的目录解锁字段，不解锁旧主线、不发猫、券或装饰；URL可直接指定两份诊断fixture。

成绩拒写保留当前内存记录并给出saved=false诊断，重试flush不重发完成事件。跨进程未落盘记录不能声称保存成功。

## P1-06当轮边界（快照与提示已由P1-07补齐）

跨幕快照和免费提示留给P1-07：fixture的snapshot始终为null，返回首页再开始/刷新都从第一幕建立新挑战。暂停页明确显示刷新重来，按钮使用“返回首页”，不假称保存现场。旧主线P1-04单幕恢复仍沿用。

fixture现由 `src/diagnostics/whole-fixtures.ts` 提供，原tests/fixtures路径仅转导出。Web用动态导入形成独立chunk；微信入口不导入fixture，构建依赖测试禁止微信包包含diagnostics/tests。共享的幕切换支持代码可能进入微信主包，体积须按本轮实际构建报告；不把Web可玩说成微信真机已验证。

定向测试：`npx vitest run tests/whole-run.test.ts`。完整检查：`node scripts/validate-p1-06.mjs`。专项脚本默认用Vite开发服务器；`ROLL_IT_CLEAN_PREVIEW=1 node scripts/verify-p1-06.mjs`验证已构建Web产物。证据目录为 `artifacts/commercial/P1-06/`。
