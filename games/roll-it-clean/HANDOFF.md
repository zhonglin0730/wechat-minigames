# 交接

## 当前状态

第一阶段使用 Canvas 2D + TypeScript，保留原 10 关，不再使用或维护 Cocos，cocos/ 历史目录保持原样。src/core 规则与关卡未改；新增 src/render 共享绘制/动画/纯命中，src/platform/web 与 wechat 平台适配。无广告、后端、登录或付费系统。未执行 Git 暂存、提交、推送或其他 Git 写操作。

本轮实际通过：npm test（38 项，含 6 项命中测试）、npx tsc --noEmit、npm run build、npm run test:browser、npm run build:wechat、npm run test:wechat。core/render 另以 --lib ES2022（不含 DOM）通过编译。浏览器 Chrome 路径 /usr/bin/google-chrome、--no-sandbox，手机 390×844、桌面 1280×900；1/2/6/10 关真实触摸清空，受压/出口挡路、分支释放验收无页面异常。结果以 artifacts/browser-result.json 为准。

微信 game.js 单文件 12,158 字节；game.json 竖屏，project.config.json 的 AppID 固定占位 touristappid。静态检查不含列出的浏览器全局；Node VM 最小 wx 桩的三组环境各运行 84 帧，覆盖新/旧窗口 API、静音回退与缓冲音频合成，结果在 artifacts/wechat-result.json。这只是桩环境加载通过，不是微信真机验证。

miniprogram-ci 已作为 devDependency 安装。preview/upload 两种模式均实际验证缺少环境配置时加载依赖后报错退出 1（artifacts/wechat-ci-result.json）；没有生成真实微信二维码、没有上传代码或设置体验版。微信真机、开发者工具、真实音频听感与低端机性能未验证。

## 运行

npm install && npm run dev；浏览器构建 npm run build 输出 dist/。npm run build:wechat 输出 dist-wechat/；npm run test:wechat 验证该产物。预览/上传脚本读取 WECHAT_APPID 与 WECHAT_UPLOAD_KEY_PATH（私钥放仓库外），分别运行 npm run wechat:preview / wechat:upload，上传开发版本后还需在公众平台选为体验版。详见 README.md。不再运行 sync:cocos，也不使用 Windows 或 Wine。

artifacts/roll-sequence/ 有 before.png 与 16—860ms 的 11 张截图，Playwright 时钟逐帧驱动真实渲染；artifacts/roll.webm 为真实时间操作视频（无音轨）。blocked.png、path-blocked.png 为受压/挡路命中反馈；desktop.png 为桌面验收。平台依赖完整表在 docs/platform-audit.md。

## 可复用约束与坑

- 空仓库没有既有 UI/品牌资源；当前环境缺少 frontend-quality-loop 和 answer-me-with-html，不要声称调用过。视觉以 DESIGN.md 为准。
- 移除立即更新逻辑，动画继续使用旧条的独立时间戳绘制；否则快速连续点击会被动画锁住。求解器依赖严格 z 关系，几何交叠才产生阻挡，相接边缘不算。
- 触摸先匹配实际纸面，再在没有实际命中时扩展 9 个设计单位，避免点击交叉区域时穿透顶层。纸带宽 32 设计单位，空白扩展改善触摸，密集交叉处仍以视觉归属为准。
- WebAudio 必须用户手势解锁。无静态音频资源；实际纸声和设备音量尚需真人手机听感调整。
- 画布使用逻辑坐标等比缩放，触摸必须减去画布位置和居中留白；DPR 上限 2 控制绘制开销。当前每帧绘制简单纸纹与十余条纸带，未做真机功耗测量。
- 用户已明确停止 Cocos 维护；目录仅保留历史内容，不再同步或在副本修规则。当前运行入口仅 Web 和微信原生适配，旧文档中的 Cocos 流程不再适用。
- 浏览器自动验收使用系统 Google Chrome 和真实触摸事件，状态钩子只读，不能通过钩子直接移除纸带。

- 共享层不得读取 performance、DOM 或微信全局；时间由平台注入，320ms 延迟音在帧内调度，切关重置。微信 rAF 时间原点不应与 Date.now 混用。
- 微信 clearRect 会清掉同画布预画的底板，共享 draw 自己重画底色；圆角用基础路径，不依赖较新的 roundRect。不要用接收任意方法的 Canvas Proxy 掩盖未实现接口，桩显式提供实际使用方法。
- 微信 WebAudio 的 OscillatorNode 不能默认存在；使用最小 createBuffer/createBufferSource/createGain 合成受阻/解放音，不可用时静音。音频只在触摸手势解锁。
- 桩环境、Chrome 手机模拟和静态检查不能代替微信真机；CI 缺配置负向测试也不能报告为预览/上传成功。

## 关卡设计约束

- 第 1、2 关保持“受压 / 出路被挡”的三条教学。第 3 关起至少三层 z，底层混合横竖、长短与位置，卷边方向交替；禁止用 fan() 一类等距竖条阵列充当底层，也不要通过不断加闩复用同一构图。后段用不同位置的出口门和跨带串联支链。
- “卷出去的路也要通”：纸带从卷边向另一端收卷，末端到画布边界的扫掠通道必须没有剩余纸带，阻路不看 z；原纸面上的低层带不算出口障碍，边缘相接不阻挡。设计时同时检查纸面覆盖和完整出路，不能只画交叉关系。
- 任意点击都安全的前提是移除只会减少阻挡；出路互堵仍会造成初始或残余环。每次改布局运行 validateLevel、solve 和 auditOrders，穷举所有可达合法状态证明无死局，同时保持开局至少两个入口。第 4 关起测试要覆盖“已无上层覆盖、但出路仍不通”的状态。
- 短条释放长梁、长梁释放多个错位分支即可形成节奏，不再强制一次释放五条整齐底纸。测试应验证依赖与释放数量，不把旧关卡 id 清理顺序当作通用解法。
- 设计边界为 360×620，纸面位于 x=12…348、y=12…608；本轮第 3 关起宽度至少 24，沿用纸面优先、空白扩展 9 单位的命中机制。窄条交叉处仍需真实触摸清关验证，不能只用求解器代替。手机验收为 390×844，桌面为 1280×900；第 3、6、10 关截图在 artifacts/level-03.png、level-06.png、level-10.png。

## 尚粗糙

关卡难度与长期留存未做玩家测试；卷轴是程序化近似，纸面没有真实物理形变。未验证 iOS Safari、微信真机、声音主观听感、低端机和生产发布性能。miniprogram-ci 开发依赖链在 npm 安装时报告安全告警（93 项）；未擅自做破坏性升级，CI 工具不进入运行 bundle。
