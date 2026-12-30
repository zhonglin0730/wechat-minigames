# 本机留存统计

游戏只在本机独立键 `link-the-cats:retention:v1` 记录北京时间的日期、计数、连续超时的关号和少量后续行为标记。没有账号、设备标识、触摸轨迹、照片、棋盘内容和广告位信息。不主动发往服务器，不随进度云备份。关闭存储、空间不足或统计格式受损时，本次统计会跳过，游戏可照常运行。

## 怎样读数

- 本地完整游戏进入前台，或当天首次发生统计行为，计一个活跃档案。同日重开不重复计活跃。独立试玩片段、关卡直达和猫屋预览不计。没有操作并一直开着游戏过夜不会自动记第二天。
- 首次记录时，已有本地存档或已经恢复云档的归为老档。老档参与每日行为统计，首次观察日期不当成注册日。新档以首个活跃日为 D0。清理本机数据、切换设备或浏览器会影响归类。
- `cohort` 给出所有样本合计，`byFirstDay` 按新档首日拆分。D1、D7、D30 分别看首日后第 1、7、30 个北京时间自然日。分母 `eligible` 仅包括导出时该目标日已结束的新档。分子 `retained` 要求目标日确实活跃。隔日补玩不追记。没有成熟分母时 `rate` 为 `null`，其余比率为 0 到 1 的小数。
- `daily` 列最近 90 个完整自然日和导出当天有活动的日期。当天数字未封账。每个档案长期保留首月 D0 到 D30 的记录，另保留最近 90 个完整日和当天，最多 122 行。跨年、长时间未打开也能核对首次留存。

| 字段 | 含义 |
| --- | --- |
| `active`、`start`、`win`、`startsPerActive` | 当日活跃档案数、新开盘数、通关次数、人均新开盘。恢复原盘不记新开。跨日通关归在结算日 |
| `room`、`garden`、`wish` | 进入猫屋、进入庭院和心愿完成次数。相应的 `Users` 统计去重档案，`Rate` 以当日活跃档案为分母 |
| `leave`、`return` | 留下跨日动作、揭晓结果的次数。晚些回来仍记录揭晓 |
| `nextDayEligible`、`nextDayReturns`、`nextDayRate` | 按留下动作的日期统计。仅计次日已结束的档案，每份当天最多算一次。次日实际揭晓才计入分子 |
| `ad`、`shown`、`reward` | 主动请求激励视频、实际展示、确认完播次数。相应 `Users` 和 `Rate` 按当日活跃档案去重。取消或无填充不算完播，跨午夜的请求和完播各归发生日 |
| `story`、`giftStory` | 当日第一次亲手玩故事里的玩具、过关自动记入故事。两件事可以在同一天发生，反复点玩具不重复计 |
| `giftLeave`、`giftReturn`、`giftRate` | 猫自发留下的事情、这件事的结果入册、次日入册率。分母和分子为 `giftEligible`、`giftReturns`。即使亲手查看，也按原始来源归为猫自发，不计入亲手留下任务的回访 |
| `giftWish`、`wish` | 未选择目标时自动攒成的礼物、选择目标后攒成的礼物。只计算达成时的选择状态 |
| `timeout`、`stuck` | 当天超时的非营救盘数、同一关连续两盘或更多盘超时的次数。第三盘再次超时，连败次数再加一。同一盘续玩再超时不重复计。续玩后通关清除连败记录 |
| `rush`、`giftRush` | 正式暴走和第一关教学暴走各看每盘首次触发 |
| `videoContinue`、`giftContinue` | 完播后续玩原盘成功、首次或应急续玩成功 |

## 首次行为和后续游玩

`behavior.fresh` 收录从新档开始观察的样本，`behavior.existing` 收录已经有进度或从旧统计格式升级的样本。后者的首次行为指开始记录这些指标后第一次看到的行为。旧快照没有这些记录时列在 `behavior.unobserved`，保留原来的日计数和留存资格。不会根据当前猫咪数量倒推花花到家的日期。各组只用观察期完整的独立档案作分母。

| 字段 | 口径 |
| --- | --- |
| `firstWeek` | 观察首周 D0 到 D6。分别看首通第一关、进庭院、亲手留事、亲手玩故事、达成心愿，以及自动留事、记故事、攒成礼物。每项的 `retained` 是实际发生过该行为的档案数，`meanDay` 是这些档案首次发生在第几天，首日记 0 |
| `throughNextDay` | 只看首次触发后的行为，截止到次日结束。首关通关 `firstWin`、正式暴走 `rush`、教学暴走 `giftRush` 各自看之后是否新开一盘。触发前开的盘不计 |
| `throughNextDay.reward` | 首次视频完播后，新开一盘或通过视频续玩原盘都算继续玩。只取先发生的一种。首次或应急赠送的续玩不算视频续玩 |
| `throughNextDay.stuck`、`stuckByLevel` | 首次同关连续两盘超时后，是否在次日结束前又开一盘。`same` 表示重试原关，`other` 表示换关，旧接口没有新关号时记 `unknown`。前者每个档案只算一次，后者每个档案在每关各算一次。只超时一次、续玩同一局、读回原盘均不会新增连败 |
| `arrivals.flower`、`arrivals.allCats` | 花花到家和集齐八猫后，分别看次日活跃 `D1`。仅对前后各有 7 个完整观察日的同一组档案 `fullWeeks`，比较前后平均活跃天数 `meanBefore` 和 `meanAfter`，排除达成当天。早于第七天达成的档案仍可计次日活跃 |

例如周一通关首关，周一晚或周二再开都算。周二导出时还不进这项分母，周三零点后才计。首次观察的日期和首周活跃摘要会随统计保留，即使对应日计数已滚动移出。前后变化只描述样本中的行为，不能据此认定某个功能提高了留存。

## 本地导出和汇总

运行完整游戏后，在自己测试环境的控制台读取快照。Web 使用下面这一行。

```js
JSON.stringify({capturedAt:Date.now(),ledger:JSON.parse(localStorage.getItem('link-the-cats:retention:v1'))})
```

微信开发者工具使用同样格式。

```js
JSON.stringify({capturedAt:Date.now(),ledger:JSON.parse(wx.getStorageSync('link-the-cats:retention:v1'))})
```

每个测试档案只保留最新的一份，复制字符串内容为 UTF-8 JSON，去掉控制台显示的外层引号。脚本支持单个快照、快照数组、`play-weeks` 输出的单档回放和多个文件，也可传 `-` 从标准输入读取。运行目录为 `games/link-the-cats`。

```sh
node scripts/retention-report.mjs sample-a.json sample-b.json
node --test tests/retention.test.ts
node scripts/play-weeks.mjs --quiet
node scripts/retention-report.mjs artifacts/quiet/simulated-samples.json
node scripts/play-weeks.mjs
node scripts/retention-report.mjs artifacts/patio/simulated-samples.json
```

两组模拟是同一组预定到访日程的不同操作路线。不要将两组混在一起当成不同玩家。只闯关的一组不会主动点进猫屋、庭院或故事，仍应能看到自动记页和攒心愿。到访时间由脚本预先指定，留存率只用于复核统计公式。

对照测试尽量在同一时刻导出。没有用户标识，无法跨快照或设备去重。只收集回访者自行导出的样本会高估留存，在未回访的测试档案里重新打开游戏也会增加一次活跃。批量模拟直接从存储读快照，使用 `retentionSample(raw, capturedAt)` 并在同一观察截止时刻调用 `reportRetention(samples)`。本地结果只用于核对统计和模拟行为，正式全量留存需另行接入经授权的汇总来源。
