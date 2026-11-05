# P1-14 逐处差异自审

| 文件 | 必要性 | 验证 |
| --- | --- | --- |
| src/content/challenge-samples.ts | 5幕静态真实坐标与C1/C2定义，沿用原规则。 | 116项新定向测试、全状态/暴露/三尺寸实触。 |
| src/content/playable-samples.ts | 末尾追加C1/C2，稳定旧八关地址。 | 旧八关M快照恢复与T/O/M专项。 |
| src/copy.ts | 只追加两份玩家标题。 | Canvas顶栏边界检查及微信构建。 |
| src/analysis/challenge-samples.ts | 离线生成真实覆盖→出口与共享→自由尾段实例。 | 真实核心规则回归，未进运行默认包。 |
| tests/challenge-samples.test.ts、package.json | 116项新增回归并纳入check:levels。 | 新旧测试全通过，未删除旧断言。 |
| scripts/verify-p1-14.mjs | 实触失败/续玩/跨幕/冷恢复/通关/再失败，输出新任务证据。 | 构建preview六组＋独立耗尽诊断。 |
| scripts/validate-p1-14.mjs | 顺序执行指定检查，旧产物临时隔离。 | 13项退出0；旧产物哈希保持。 |
| scripts/report-p1-14.mjs | 深度入口表、保护指纹、包体、HTML与验收表。 | 断言命令顺序/媒体/触摸/旧指纹/包体源码一致。 |
| HANDOFF.md、challenge-samples.md、tutorial-samples.md、midgame-samples.md | 可复用坑、两关逐幕观察与现有目录状态。 | 冻结简报不改；首手多入口边界和真人待校准明确披露。 |
| dist-wechat/game.js、artifacts/clay-package.json | 指定重构建生成当前包及尺寸元数据。 | 源码write:false重构建哈希一致、预算检查。 |
| artifacts/commercial/P1-14/ | 只保存本任务证据和旧回归日志摘要。 | 旧产物不改写，新7份连续录像＜2MB。 |

无核心规则/机会/输入/动画/布局/旧关几何重构。未验证：真人时长、首尝、四观察；Mika一眼辨形与手感；微信样板真机/低端性能。C2首幕第0步多入口未完全满足，首手后展开选择，不能以自动化通过隐藏这一边界。
