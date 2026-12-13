# 平台依赖审计

> **状态说明（2026-11-23）**：本审计写于原 10 关重构时（2026-11-06）。“`src/core/` 不依赖平台”的分层原则仍有效，并由 `npm run check` 自动检查；具体文件已有变化，当前 Web 与微信适配见 `src/platform/web/`、`src/platform/wechat/`。

范围：原 `src/main.ts`、`src/audio.ts`、`src/style.css`、`index.html` 与重构后全部 `src/`。保留原 10 关；`src/core/` 无浏览器专属依赖，未修改规则或关卡。`cocos/` 是停止维护的历史目录，本次保持不动。

下表“原”指重构前位置，“现”指当前文件。测试与开发工具可以使用浏览器/Node API，不能进入微信运行包。

| 位置 | 用途 | 微信小游戏对应 API 或替代方案 |
| --- | --- | --- |
| 原 main.ts；现 platform/web/index.ts：document.querySelector、getElementById、HTMLCanvasElement、getContext | 获取页面画布及 DOM 按钮 | platform/wechat/index.ts 使用 `wx.createCanvas().getContext('2d')`；所有微信控件直接绘制在主画布 |
| 原 main.ts；现 platform/web/index.ts：document.title、textContent、hidden、setAttribute、createElement、append | 标题、可访问名称、按钮、进度、选关与胜利浮层 | Canvas 文本与触区；文案继续统一从 copy.ts 获取。微信没有 DOM/ARIA；选关和胜利覆盖层由平台绘制 |
| 原 main.ts；现 platform/web/index.ts：pointerdown、onclick、preventDefault、clientX/clientY | 点击/触摸即时反馈及控件操作 | `wx.onTouchStart` 读取 touches 的 clientX/clientY；`wx.onTouchEnd` 注册抬手，不重复移除 |
| 原 main.ts；现 platform/web/index.ts：getBoundingClientRect | 画布位置、CSS 尺寸与触摸转换 | 微信全屏主画布，平台减去安全区/顶栏和 18px 横向边距；共享层再减去等比缩放留白 |
| 原 main.ts；现 platform/web/index.ts：ResizeObserver | 跟随容器变化调整画布 | `wx.onWindowResize` 与 `wx.onShow` 重新查询窗口、重设变换 |
| 原 main.ts；现 platform/web/index.ts：devicePixelRatio | 清晰度与物理像素尺寸 | `wx.getWindowInfo().pixelRatio`，旧基础库用 `wx.getSystemInfoSync()`；两平台均封顶 2 |
| 原 main.ts；现 platform/web/index.ts：performance.now | 动画与反馈时间源 | 平台注入 `Date.now()`；render 不自行读取任何系统时间 |
| 原 main.ts；现 platform/web/index.ts：requestAnimationFrame | 持续渲染 | 微信全局 `requestAnimationFrame`；共享 draw 不启动循环、不依赖帧时间戳来源 |
| 原 main.ts：setTimeout、clearTimeout、ReturnType | 延后 320ms 的解放音与切关取消 | 已移除；共享层在 draw(now) 检查注入时间，切关重置待播放时间，无平台定时器 |
| 原 audio.ts；现 platform/web/audio.ts：AudioContext、resume、createBuffer、getChannelData、createBufferSource、createBiquadFilter、createGain、createOscillator、destination、currentTime、start/stop | 手势解锁、噪声纸声、轻声受阻/解放提示 | platform/wechat/audio.ts 使用真实 `wx.createWebAudioContext`；检查最小缓冲/音量节点，正弦音也用缓冲合成，避免依赖 OscillatorNode；缺失或初始化失败静音降级。无外部音频资源，不需 InnerAudioContext |
| 原 main.ts；现 platform/web/index.ts：window.__game、Object.defineProperty | Playwright 只读状态观测 | 微信不暴露 window 或测试状态钩子，不进入微信 bundle |
| 现 platform/web/index.ts：localStorage（本次新增） | 持久化声音开关 | `wx.getStorageSync` / `wx.setStorageSync`；读写失败不妨碍本局操作 |
| main.ts：CSS import；style.css：flex、grid、position、width/min-height、100dvh、touch-action、overscroll-behavior、user-select、box-shadow、border、:active/:focus-visible | Web 布局、层次、触摸行为、选关网格及焦点 | 微信入口不导入 CSS；Canvas 画桌面/牛皮纸/选关，坐标触区处理操作。无需 weapp-adapter |
| style.css：env(safe-area-inset-top/bottom)、viewport-fit=cover（index.html） | 刘海/底部手势区避让 | WindowInfo/SystemInfo.safeArea；缺失时以窗口边界计算；竖屏由 game.json 声明 |
| style.css：PingFang SC、Microsoft YaHei、sans-serif；render/game.ts：ctx.font | 系统中文字体、Canvas 解放短句 | 微信 Canvas 使用系统 sans-serif；不加载字体，无 DOM 字体测量；跨设备字形需真机检查 |
| 原 main.ts；现 render/game.ts：Canvas 2D 状态、路径、阴影、渐变、文字、ellipse | 纸面层次、卷筒、收纸、抖动与高亮 | 使用结构化 CanvasContext 契约，平台提供原生 2D 上下文；roundRect 已换成基本路径，避免依赖较新的接口。ellipse 等实际兼容性仍需真机确认 |
| index.html：lang、meta viewport/theme-color、原生 button 与 hidden | Web 页面结构、浏览器行为 | 微信不加载 HTML；game.js 是唯一运行入口，game.json 竖屏、project.config.json 声明 miniGame |
| scripts/verify-browser.mjs：window.__game、DOM locator、Chrome 触摸、Playwright clock/video | 浏览器自动验收与证据 | 仅 Node 开发测试；微信另用静态检查与最小 wx 桩运行，不将其宣称为真机验证 |

## 三层边界与开销

- `src/core/`：纯 TypeScript 规则、关卡、求解，无 DOM、微信或绘制依赖。
- `src/render/`：共享画面、动画、会话状态与纯命中函数；仅使用抽象 Canvas 2D、注入时间/尺寸、音频和状态通知。逻辑移除即时生效，830ms 视觉收卷独立保留，允许连续操作。
- `src/platform/web/`、`src/platform/wechat/`：画布/尺寸/DPR/安全区、事件、循环、音频、存储及各平台控件。微信平台只使用一个主画布，不引入适配库、外部素材、广告或遥测。
- DPR 封顶 2；纹理和阴影仍是每帧程序绘制。构建体积及桩环境结果见 `artifacts/wechat-result.json`、README；低端机帧率、功耗与听感没有真机数据。

## 核验来源

API 名称以[微信小游戏官方 API 文档](https://developers.weixin.qq.com/minigame/dev/api/)为准；CI 参数核对已安装的 `miniprogram-ci/README.md` 与[微信官方 miniprogram-ci 仓库](https://github.com/wechat-miniprogram/miniprogram-ci-dist)。静态检查只证明未出现列出的浏览器全局标识，桩环境只证明模拟接口下加载与运行无异常。
