# P1-13 差异自审

| 文件 | 必要性 | 验证 |
| --- | --- | --- |
| src/content/midgame-samples.ts | 七幕独立坐标、ID、幕与整关定义；不触及旧几何。 | 几何/全状态/卷端/实触已验证 |
| src/content/playable-samples.ts | 在稳定前缀后追加三关，沿用样板入口。 | 旧O目录快照→新目录恢复及旧专项均通过 |
| src/copy.ts | 仅追加三份玩家标题，沿用既有标签和界面。 | 手机/桌面实渲染及包体验证 |
| src/analysis/midgame-samples.ts | 离线梳骨反例、阻挡原因、短释放和跨侧卷端实例，回应复核意见。 | 仅测试/报告使用，未进微信包 |
| tests/midgame-samples.test.ts | 114项内容、三幕合用、恢复、唯一续玩与63对相似度回归。 | 679单测/440关卡检查通过 |
| tests/regular-samples.test.ts | 把固定五关总数改成稳定五关前缀，允许授权追加。 | 39项旧O定向及P1-12专项通过 |
| package.json | 将新关测试纳入check:levels。 | 检查命令已执行 |
| scripts/verify-p1-13.mjs | 真实触摸/截图/整关录像、冷恢复与名额耗尽证据。 | 九组完整通关＋独立耗尽诊断通过 |
| scripts/validate-p1-13.mjs | 顺序验证，旧回归产物临时隔离并只留摘要。 | 12项退出0，旧产物哈希不变 |
| scripts/report-p1-13.mjs | 生成实值表、审阅说明、保护指纹及验收HTML。 | 字段/媒体/命令/旧证据均有断言 |
| HANDOFF.md与三份样板说明 | 记录可复用问题、八关目录现状和每幕观察对应。 | 文档审阅；真人结果明确未测 |
| dist-wechat/game.js、artifacts/clay-package.json | 用户要求重新构建后的当前产物和体积元数据。 | 当前源码write:false构建指纹一致，预算通过 |

无核心规则、手势、hit、动画、布局、旧T/O几何或冻结设计变更。未验证真人结果、微信样板真机/低端性能及Mika视觉/手感判断；不把代理指标当实测。
