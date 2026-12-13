# 卷个干净

纸艺猫咪题材的卷纸收纳小游戏，Canvas 2D + TypeScript。Web 与微信小游戏共用同一套规则、关卡和绘制，平台差异只放在适配层。计划只用激励视频变现、不做内购；当前广告和云服务都还没有接入，见文末「验收边界」。

`cocos/` 只保留历史文件，不再使用或维护，不需要 Cocos 编辑器。

## 当前内容

- **主线 100 关**：点纸面或卷头把纸带卷走，新开主线只检查上层纸带是否压住它，卷好即可抬起入架。卷走的纸进收纳架，同色三卷自动打包交给陪伴猫。架子初始七格，可扩到八格。一关含多盘，清空当前盘后接下一盘，最后一盘才发关卡奖励。整关共用倒计时，暂停和辅助弹窗时停表；误卷会断连击。架满后可以撤回、扩格或重来，三卷打包后不能撤回，每局可打乱一次。
- **五章**：每 20 关一章。首次进入第 21、41、61、81 关时自动换到新解锁的小屋，并配对应章节的背景音乐。玩家在「我的小屋」手动切回旧房间后，这个选择会一直保留。
- **每日**：每日精选从 28 盘题库里按北京时间轮换，和日券一起放在「每日」入口。每日进度单独存档，不影响主线。
- **屋顶手作桌**：第 100 关后开放，六个部件盘沿用主线里已求解过的布局。
- **收集与小屋**：八只陪伴猫、六间小屋、通关获得的纸艺摆件。猫只影响外观和台词，不影响玩法数值。
- **声音**：五章配乐，加上卷纸、落槽、打包等合成音效。背景音乐和音效在设置里分开调音量。音频要等玩家第一次手势后才播放。

主线存档键为 `roll-it-clean:save:v3:paper-v4`。旧版入口仅用于历史兼容：`?levels=paper-v2`（旧纸艺版）、`?levels=legacy`（原版）、`?levels=baseline`。

## 浏览器试玩

```powershell
npm install
npm run dev
```

电脑打开 http://localhost:5173 。手机和电脑在同一网络时，打开终端显示的 Network 地址。

单文件试玩包：

```powershell
node scripts/build-standalone.mjs artifacts/paper-v1/<目录>/play.html
```

生成的 `play.html` 已内联脚本、样式、图片和音乐，可以直接双击打开。`artifacts/paper-v1/` 下各个验收目录里也都留有当时的试玩包。

## 测试与校验

| 命令 | 内容 |
| --- | --- |
| `npm test` | Vitest 全量：规则、求解、关卡、存档迁移、计分、每日、音频、收集等 |
| `npm run check:levels` | 只跑关卡相关测试：几何、可解性、难度、样板关 |
| `node scripts/report-mainline-difficulty.mjs` | 百关逐关报告，记录旧盘和新关操作数、各盘七格求解、整关时限和三种模拟策略的首尝通过率 |
| `npm run check` | 检查共享层没有引用平台 API，用共享 tsconfig 做类型检查，再跑包体预算脚本的自测 |
| `npm run build` | `tsc --noEmit` 加 Vite 构建，输出到 `dist/` |
| `npm run test:browser` | 先执行 `npm run build`。脚本用 `vite preview` 起 5173 端口，再用本机 Chrome（`C:/Program Files/Google/Chrome/Application/chrome.exe`）真实点按主线。设 `MAINLINE_QUICK=1` 只跑主线部分 |

每类改动对应的初始条件、复跑命令和通过判据，见仓库根目录的 [FEATURE_MAP.md](../../FEATURE_MAP.md)。浏览器自动通关只能证明规则路径走得通，不能证明玩家看得懂、操作顺手。真人试玩要单独做，单独记录。

## 微信构建

```powershell
npm run build:wechat
npm run test:wechat
```

`dist-wechat/` 的内容如下：

- 主包 `game.js`
- 四个延后加载的资源分包：`paper`（首屏美术）、`paper-more`（其余美术）、`paper-rooms`（小屋与猫动作）、`paper-audio`（五章配乐）
- `game.json`（竖屏）和 `project.config.json`。`appid` 默认取本游戏 AppID，可通过 `WECHAT_APPID` 覆盖；导入前核对与目标小游戏一致

导入微信开发者工具时选这个目录。`dist-wechat/` 是构建产物，导入前先重新构建一遍。

包体限制按平台上限设置：主包 4 MiB、单个分包 4 MiB、整包 30 MiB，超出任何一项构建就失败。每次构建都会打印主包、各分包和整包的字节数，以及相对上次构建的增量。这些数据同时写入 `artifacts/paper-package.json`，可用 `ROLL_IT_CLEAN_WECHAT_OUT` 改输出目录。交付时要汇报当前字节数和增量，具体以当次构建输出为准；README 不记具体数字。

`test:wechat` 先静态检查产物里有没有 `document`、`window` 等浏览器全局，再在 Node VM 里用最小的 wx 和 Canvas 桩跑主流程，覆盖切后台、音乐续播和分包加载次数。桩不模拟真实 GPU、触屏和音频设备，**不能代替微信真机验证**。

## 预览与上传

预览读取构建产物里的小游戏 AppID。使用已登录的微信开发者工具时开启服务端口；安装在自定义目录时，将 `WECHAT_DEVTOOLS_CLI` 设为该工具的 `cli.bat` 或 `cli` 路径。使用 CI 通道时，将 `WECHAT_UPLOAD_KEY_PATH` 设为仓库外的私钥路径，并在微信公众平台配置 CI 权限和 IP 白名单。

```powershell
$env:WECHAT_APPID='你的小游戏 AppID'
npm run build:wechat
npm run wechat:preview -- --dry-run  # 本地检查包体和通道配置
npm run wechat:preview   # 生成预览二维码
```

预览成功会输出本次二维码路径，预览失败时保留原文件。上传开发版本另用 `npm run wechat:upload`，设置版本号和玩家可读的说明。上传和设体验版都要先得到钟麟授权。

## 源码结构

| 目录 | 内容 |
| --- | --- |
| `src/core/` | 纯 TS 规则、关卡、收纳与打包、求解器、计分、存档回放、每日与收集逻辑。不得引用 DOM、微信或 Cocos API，`npm run check` 会拦截 |
| `src/content/` | 主线盘面（`tray-main.ts` 加 `tray-main-extension.ts`）、章节盘面与时限曲线、每日精选题库、摆件与屋顶手作、样板关 |
| `src/render/` | Canvas 绘制、布局、动画、命中判定、首页与小屋、结算和各级页面（主体在 `product.ts`） |
| `src/platform/` | 音频、音乐、存档、广告等平台接口。`web/` 和 `wechat/` 分别实现画布、触摸、帧循环、尺寸、安全区和 DPR |
| `src/cloud/` | 云存档合同和本地假实现，没有接真实服务 |
| `src/analysis/`、`src/diagnostics/` | 难度分析、试玩记录和命中样例，只在开发时使用 |
| `src/copy.ts` | 所有玩家可见文案，简体中文 |
| `public/assets/`、`assets/` | 运行时美术与音乐，以及资源清单（`assets/paper/music.json`、`assets/wechat/share.json` 等） |
| `concepts-cats/` | 概念图、生成图与试听页。概念图不等于运行画面已经验收 |
| `scripts/` | 构建、单文件试玩、浏览器和微信验收、难度报告 |
| `artifacts/` | 每轮验收留下的截图、录屏、试玩包和检查结果 |
| `docs/` | 平台审计、变现方案、进度规划、阶段报告 |

## 文档

- [AGENTS.md](AGENTS.md)：项目规则、包体规则、主会话调度
- [HANDOFF.md](HANDOFF.md)：逐项交接记录和已验收证据，最新内容在最前
- [DESIGN.md](DESIGN.md)：纸艺视觉、持续游玩设计、产品边界
- [docs/roadmap-20261110.md](docs/roadmap-20261110.md)：G1–G3 上线出口
- [docs/rewarded-ads-plan.md](docs/rewarded-ads-plan.md)：激励视频方案（待确认）
- [docs/platform-audit.md](docs/platform-audit.md)：平台依赖审计（写于十关重构时，分层原则仍适用）

## 验收边界

- **微信真机还没验证过**，包括触摸、安全区、字体、音频听感、低端机帧率与功耗。现有微信结论都来自 API 桩。
- **广告没有接入**：Web 和微信的 `showRewardedVideo` 都返回 `unavailable`。
- **账户和云存档没有接入**：存档只保存在本机，`src/cloud/` 只有接口合同和假实现。
- 120 关生产暂停；主线到第 100 关为止。
- 没有生成过真实的微信预览二维码，也没有上传过代码。
