# 连个猫猫

六章 72 关的纸艺猫咪连连看，Web 和微信小游戏共用一套规则。首页从当前关继续，也可从「选择关卡」重玩已开放的关卡。通关后在「猫屋」查看装饰，在「猫咪图鉴 → 寻访猫咪」使用招募券或兑换爪印。第 72 关完成后，首页提供每日重温。

每关一张交错叠牌盘，上层猫片错开半格。先连露出来的同款猫，被压住的猫片随消除逐张解锁。网页首页从主线开始，网址加上 `/?level=72` 可直接试玩 92 张满盘。参数也接受其他主线关号，直达试玩使用独立进度，刷新即重开。

## 运行

在本目录使用 Node.js 24。首次执行 `npm ci`，然后执行 `npm run build` 和 `npm run dev`，打开 http://127.0.0.1:5190/ 。指定端口可用 `npm run dev -- --port 5191`。更新代码后重新构建。

微信构建用 `npm run build:wechat`，将 `dist-wechat/` 导入开发者工具。默认游客模式在本机保存。配置本作 AppID、云环境和广告位后启用相应服务。云函数与构建参数见 [微信接入说明](cloudfunctions/README.md)。

## 验收

| 执行入口 | 已核对的结果 |
| --- | --- |
| `npm test` | 自动规则、存档和产品流程测试。包含叠层揭片、旧盘迁移和深堆重排。覆盖 72 关连续结算、权益保存重试、换关取消，以及触摸和键盘输入跨过超时边界 |
| `npm run check:levels` | 检查 72 关单盘的清盘顺序和种子抽样。逐关牌量、遮挡、开局外露张数和死局重排结果见[关卡报告](artifacts/offset/level-metrics.json)。 |
| `npm run test:browser` | 本机 Chrome，覆盖三种屏幕、实际点按、前三关通关与用券招募、满盘、存档恢复与拒写。[记录与截图](artifacts/campaign/browser-checks.json) |
| `node scripts/verify-board-tools.mjs <试玩首页>` | 三种尺寸实际点按道具，核对预览、取消、消除、共用次数和刷新续局。 |
| `node scripts/verify-room-props.mjs <试玩首页>` | 核对第 2 至 6 章 20 个精确图集切块的等比绘制，点按笔筒与睡篮，留存第 1 关提示和第 25 关炸弹前后画面。[验收记录](artifacts/ltc-004/checks.json) |
| `node scripts/playtest-experience.mjs` | 320 小屏按较短路线连牌，清 11 个代表关卡并记录重排、风铃与猫屋往返。可用 `--levels=5-7,9-11` 复玩指定关卡。[试玩问题和复验](artifacts/experience-review/试玩问题与复测.md) · [剩余 61 关与节奏校准](artifacts/experience-review/全关复玩与节奏校准.md) |
| `npm run test:wechat` | 构建后执行，11 组生命周期、音效、视频与云账号服务桩检查。[结果](artifacts/bootstrap/wechat-checks.json) |
| `npm run check:types`、`npm run check:isolation` | 类型及跨游戏隔离 |
| `npm run build:wechat` | 主包预算 256 KiB、美术分包预算 2 MiB，构建超限会失败。[最新包体](artifacts/bootstrap/package-wechat.json) |

浏览器检查要求先启动本地服务。若用 5191 端口，先设 `$env:LINK_THE_CATS_URL='http://127.0.0.1:5191/'`。测试在独立浏览器上下文运行。

下一轮真人试玩先看两个问题。让首次接触游戏的人静音玩前三关，观察第一次连错后如何改选，以及第三关能否独立找到外围路线。再记录中后期单盘的有效用时、提示使用和超时位置，暂停与后台时间单列。用多名玩家的首玩记录对照常规关 4—6 分钟目标。

## 素材与交接

- [设计基线](DESIGN.md) 和 [运行规则](GAMEPLAY.md) 说明当前玩法。旧存档保留猫咪与通关记录。已更换的在玩棋盘从同一关的新盘开始。
- [Antigravity 协作入口](COLLAB.md) 与原作独立。棋盘头像和陪伴猫使用同一套纸艺原画，资源保存在本作。首页与猫屋共用窗台，通关获得的 24 件纸艺摆件会自动出现。[素材来源](assets/manifest.json) · [九张概念板](concepts/paper-v1/artbook.html)
- 真人首次游玩 4—6 分钟的目标、微信真机性能、扬声器播放、真实广告和已部署云环境仍待验收。
