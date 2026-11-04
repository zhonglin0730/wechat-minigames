# 卷个干净

Canvas 2D + TypeScript 微信小游戏第一阶段原型。共 20 个固定关卡，1–10关无限误卷、11–20关四次误卷软失败，无广告、账号、后端、付费或经济系统。`cocos/` 仅保留历史文件，不再使用或维护；不需要 Windows、Wine 或 Cocos 编辑器。

## 浏览器试玩

```bash
npm install
npm run dev
```

电脑访问 http://localhost:5173；同网手机访问终端显示的 Network 地址。点击纸带立即反馈，纸带从卷边起点逐步卷起，再沿出口离开；受压或出口被挡时抖动并高亮挡路纸带。左上角选关，右上角重来，右下角切换声音。

```bash
npm test                 # 38 个规则/求解/关卡/命中测试
npx tsc --noEmit
npm run build            # dist/ 浏览器静态包
npm run test:browser      # 先保持 dev 运行；真实触摸、截图、逐帧与视频
```

浏览器验收固定使用 `/usr/bin/google-chrome`、`args: ['--no-sandbox']`。检查 390×844 手机、1280×900 桌面；20关顺序触摸清空、第12关首败免费恢复与两败辅助、受压/挡路反馈、第三关长条释放分支。连续帧使用 Playwright 时钟控制，视频记录真实时间操作；视频不含音轨，不代表主观听感通过。

## 微信构建与本地加载验证

```bash
npm run build:wechat
npm run test:wechat
```

构建输出 `dist-wechat/game.js`（单文件）、`game.json`（竖屏）和 `project.config.json`（`compileType: game`、`appid: touristappid`）。当前 game.js 为 **12,158 字节**，以每次构建终端输出为准。不包含 Web DOM/CSS、外部素材或适配库。导入微信开发者工具时选择该目录，实际预览需要合法小游戏 AppID 与相应权限。

`test:wechat` 静态拒绝 document/window 等浏览器全局，再在 Node VM 中用最小 wx/Canvas 桩运行：新窗口 API、旧尺寸 API 回退、无 WebAudio 静音及可用缓冲音频节点。桩不模拟真实 GPU、触屏或音频设备，**不是微信真机验证**。结果写入 `artifacts/wechat-result.json`。

## 预览与上传配置

已将 `miniprogram-ci` 安装为 devDependency，仅在 Node 发布脚本加载，不进入游戏运行包。参数核对[微信官方 miniprogram-ci 文档](https://github.com/wechat-miniprogram/miniprogram-ci-dist)。

需要用户自行提供真实小游戏 AppID、代码上传私钥，并在微信公众平台配置 CI 所需的权限/IP 白名单。私钥保存在仓库外，只通过文件路径读取；不要提交密钥。构建文件中的 touristappid 是占位符，CI Project 使用环境变量中的真实 AppID。

```bash
export WECHAT_APPID='你的真实小游戏AppID'
export WECHAT_UPLOAD_KEY_PATH='/仓库外/private.key'
# 可选：export WECHAT_VERSION='0.1.0'
npm run build:wechat
npm run wechat:preview    # 成功后生成 artifacts/wechat-preview.jpg
npm run wechat:upload     # 上传开发版本，之后在公众平台将该版本选为体验版
```

`node scripts/wechat-preview.mjs [preview|upload]` 缺少环境变量、私钥文件或构建产物时清晰报错并退出。本阶段只验证了依赖加载和缺少变量时退出码 1；**没有生成真实微信二维码，没有上传代码，没有微信真机验证**。

## 源码与验收证据

- `src/core/`：纯 TS 规则、二十关布局、求解器，保持不依赖平台。
- `src/render/`：CanvasContext 结构契约、绘制/830ms 动画与会话状态、两轮纯命中函数。
- `src/platform/web/`、`src/platform/wechat/`：画布、触摸、帧循环、音频、存储、尺寸、安全区和 DPR；Web 保留 DOM 控件，微信控件使用画布。
- `src/copy.ts`：简体中文玩家文案；设计见 [DESIGN.md](DESIGN.md)，平台依赖表见 [docs/platform-audit.md](docs/platform-audit.md)。
- `artifacts/browser-result.json`：浏览器验收；`roll-sequence/`：收卷前及 16—860ms 共 12 帧；`roll.webm`：浏览器视频；`blocked.png` / `path-blocked.png`：遮挡与命中反馈；`desktop.png`：桌面。

微信真机触摸/安全区/字体/音频听感、低端设备帧率与功耗仍待验证。npm 安装报告 miniprogram-ci 等开发依赖链存在安全告警，未做超出本次范围的依赖升级；这些 CI 工具不进入游戏 bundle。

第5步交付：`docs/step-5-report.html`；逐关估时与全状态指标：`docs/level-metrics.md`。单文件试玩由 `node scripts/build-standalone.mjs` 生成 `/workspace/卷个干净-试玩-v11.html`。
