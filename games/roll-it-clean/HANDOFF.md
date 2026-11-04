# 交接

## 最新基准：软陶猫咪美术

当前美术采用用户确认的 `concepts-cats/clay/` 新版幼态橘猫三图，旧牛皮纸只是加载兜底。以下旧阶段的无素材描述、尺寸和体积数字已被本节覆盖；当前规范见 DESIGN.md，完整结果见 docs/step-3-report.html。

- 内置 image_gen 共生成 8 张原图，裁出 13 个运行资源。原图与实际提示词保存在 assets/clay；只把 public/assets/clay 放入 Web 与微信产物。运行素材合计 355,995 字节，RGBA 解码约 7.53 MiB；追加修复后微信主包 25,411 字节、美术分包 356,032 字节（含 37 字节入口）、总计 381,443 字节。主包严格 <262144 字节，分包为项目自设 2 MiB 预算，不是平台上限声明。
- 透明 PNG 的隐藏 RGB 可能包含背景色，是否去背要核对 alpha 通道和棋盘拼版，不能只看忽略 alpha 的预览器。布偶角落独立光斑已在裁切脚本中清除，毛发 alpha 保留；PNG 使用 FASTOCTREE 256 色量化，背景/毛毡为 WebP。材质生成并不保证请求宽高比，先按六列裁正方形再合成 768×128 图集。
- 连续铺同一块非无缝毛毡会出现周期接缝，直接采样相邻色块边界还会串色；现在每条带使用单个色块内缩 2 像素的连续采样，按实际收卷进度移动源窗口，侧面、高光、z 阴影与卷轴仍由共享 Canvas 绘制。缩放会拉长部分纤维，不能写成真实毛毡物理模拟。
- 平台 Image / wx.createImage 的 onload 才发布已解码图片；微信先 loadSubpackage 成功再创建图片，未就绪或失败继续程序绘制。每张独立接入，本局不重建、不锁输入。core/render 只接收 ArtAssets 与注入时间，不读取 DOM/wx。微信桩显式实现 drawImage，并拒绝绘制未解码图片；不使用任意 Canvas Proxy 掩盖缺失接口。
- 场景改为 360×700，玩法仍为原 360×620，统一由 render/layout.ts 的 (27,88)、0.85 映射绘制/输入。四猫放上下留白，动作只短跳/缩放/旋转，无多帧图集。背景只画一次，避免在等比居中的虚拟场景中重复画整张图而产生纵向接缝；结算不叠绘底下的玩法与猫。
- 结算隐藏底栏后，可用高度与按钮命中必须一起更新；微信不能继续用旧底栏范围提前拒绝输入，否则“下一关”画出来却点不到。Web 与微信的真实点按清关/下一关已纳入自动验收，回归不可仅依赖截图。微信顶部同时避让 safeArea 和胶囊 bottom+8，旧 API 无胶囊方法时沿用安全区；已验证两条分支，未验证真机。
- 包体脚本只排除 game.json 显式声明的独立分包目录，其余残留文件仍计主包；预算边界改为少 1 字节通过、恰好达到即失败，并检查未声明目录不能逃过预算和分包超限。测试用临时目录，不写真实构建报告。
- 验证通过 npm test（114 项）、tsc、check、build、test:browser、build:wechat、test:wechat、check:levels（86 项）。浏览器新旧各 10 关真实触摸、390×844 / 1280×900、总分与动画、图片延迟/失败兜底；微信 4 组最小桩各 90 帧，覆盖图片部分失败、分包失败、静音、合成音、声音开关保存与清关下一关。关卡/指标快照没有修改，微信真机、低端帧率、主观听感未验证，未上传或执行 Git 写操作。
- /workspace/卷个干净-试玩-v9.html 为 507,674 字节的单文件，全部图片为 data URL；file:// 实际连通两关（600+1000=1600）且刷新保留，没有外部请求。构建用 scripts/build-standalone.mjs，截图用 test:browser；随后运行 compare-clay.py 拼对比图。资源总览与三张实图均在 artifacts/clay-*.png。系统字体、简化卷轴与边缘小猫仍与概念图存在差异，不能把生成概念图当成实际运行效果。
- `browser.newPage()` 创建独立上下文，不会继承主验收页的历史纪录。里程碑截图必须显式载入自动通关所得的前九关纪录；十连击时历史总分应为 34500，完成第十关才为 43600。接手追加任务时已有预载修复；现补单测和实际底栏 Canvas 绘字检查，防止只验证状态而截图仍画错，禁止在产品里写死演示总分。
- 顶部声音与重来共用同款底板、15px 粗体及匹配的 Web 命中宽度，命中高度至少 44px；资源失败也保留相同按钮布局。自动验收检查手机/桌面真实点击与绘字、微信开关与存储、v9 刷新持久化；不要只改 DOM 字色，实际画面来自共享 Canvas。

## 早期平台迁移状态（历史）

当前使用 Canvas 2D + TypeScript，默认新版 10 关；原 10 关完整保存在 src/core/baseline-levels.ts，浏览器 ?levels=baseline 切换。规则仍为纸面不受压且完整出路畅通才可卷；支持任意角度的真实旋转矩形，玩法不增加失败机制。src/render 为共享绘制/动画/命中，src/platform/web 与 wechat 为平台适配。不再维护 Cocos，cocos/ 保持历史原样。无真实广告、后端、登录或付费系统；广告与续命仅预留 stub，主流程不调用。未执行 Git 写操作。

首轮平台迁移实际通过：npm test（38 项，含 6 项命中测试）、npx tsc --noEmit、npm run build、npm run test:browser、npm run build:wechat、npm run test:wechat。core/render 另以 --lib ES2022（不含 DOM）通过编译。浏览器 Chrome 路径 /usr/bin/google-chrome、--no-sandbox，手机 390×844、桌面 1280×900；1/2/6/10 关真实触摸清空，受压/出口挡路、分支释放验收无页面异常。结果以 artifacts/browser-result.json 为准。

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

- 基线第 1、2 关保留原三条教学。新版第 1 关三条，第 2 关四条并引入斜交与出口观察。构图从十字、斜叉、折角、双桥推进至折线编织，交叉错开且端点外露；不使用整齐竖排或不断加闩复用同一构图。
- “卷出去的路也要通”：纸带从卷边向另一端收卷，末端到画布边界的扫掠通道必须没有剩余纸带，阻路不看 z；原纸面上的低层带不算出口障碍，边缘相接不阻挡。设计时同时检查纸面覆盖和完整出路，不能只画交叉关系。
- 任意点击都安全的前提是移除只会减少阻挡；出路互堵仍会造成初始或残余环。每次改布局运行 validateLevel、solve 和 auditOrders，穷举所有可达合法状态证明无死局，同时保持开局至少两个入口。第 4 关起测试要覆盖“已无上层覆盖、但出路仍不通”的状态。
- 短条释放长梁、长梁释放多个错位分支即可形成节奏，不再强制一次释放五条整齐底纸。测试应验证依赖与释放数量，不把旧关卡 id 清理顺序当作通用解法。
- 设计边界为 360×620，纸面位于 x=12…348、y=12…608；本轮第 3 关起宽度至少 24，沿用纸面优先、空白扩展 9 单位的命中机制。窄条交叉处仍需真实触摸清关验证，不能只用求解器代替。手机验收为 390×844，桌面为 1280×900；第 3、6、10 关截图在 artifacts/level-03.png、level-06.png、level-10.png。

## 尚粗糙

关卡难度与长期留存未做玩家测试；卷轴是程序化近似，纸面没有真实物理形变。未验证 iOS Safari、微信真机、声音主观听感、低端机和生产发布性能。miniprogram-ci 开发依赖链在 npm 安装时报告安全告警（93 项）；未擅自做破坏性升级，CI 工具不进入运行 bundle。

## 自动质量闭环

- `npm run check:levels` 运行规则测试与指标快照。`src/core/metrics.ts` 完整遍历合法可达状态，不沿用遇到失败即短路的遍历方式统计总量；同时统计无法清空的死局和无合法动作的终止死局。每关固定种子 20261104、1000 次均匀合法点击。一步移除一条，因此可解时最短步数就是纸带数；零失败不代表玩家容易找到正确点击。`npm run report:levels` 更新 docs/level-metrics.md，快照变化须审查后再确认，不能直接覆盖掩盖关卡退化。
- `npm run check` 的 AST 检查禁止 core/render 使用 window、document、wx、performance、Date、平台调度 API、外部依赖和平台导入；配合 tsconfig.shared.json 的 ES2022 无 DOM 编译，防止平台全局与时间原点再次混入共享层。render 的 roundRect 禁用检查保持旧版微信画布兼容。注释和普通文案不参与标识符检查。
- `npm run test:browser` 自动启动固定端口 5173 的 Vite 并在结束时关闭；端口占用直接失败，防止误测别的项目。不再依赖事先手动启动服务。原脚本直接运行会在无服务时出现 ERR_CONNECTION_REFUSED。
- `build:wechat` 递归统计 dist-wechat/ 内所有文件（含配置与可能残留文件），预算固定 256 KiB（262144 字节）：当前仅约 12 KiB，保留约 20 倍余量，仍远低于微信主包限制，不因暂时的小包体放任资源膨胀。超出立即失败，成功提示在预算检查后输出。`npm run check` 用隔离临时目录和子进程验证预算边界成功、超出 1 字节退出 1，不污染真实产物。
- 本轮实际通过 npm test（40 项）、npx tsc --noEmit、npm run build、npm run test:browser、npm run build:wechat、npm run test:wechat、npm run check:levels（34 项）、npm run check、npm run report:levels。主包合计 12368 字节，game.js 12158 字节。Chrome 手机模拟与桌面验收、微信三组最小桩各 84 帧通过；微信真机与代码上传未进行。dist-wechat/ 仍保持原跟踪状态，仅在 docs/level-metrics.md 建议后续忽略构建产物。

## 根目录交接文件合并

上一轮误建了根目录 HANDOFF.md，内容属于本游戏且与已有约束重复；已并入本节并删除根目录文件。

- 各游戏的规则与验证边界以 games/<游戏英文名>/HANDOFF.md 为准；不要将 Chrome 手机模拟、微信 API 桩或缺配置的负向测试写成真机验证或上传成功。
- 浏览器自动验收命令应自行启动并清理专用服务，固定端口被占用时失败，避免依赖手动服务或误连其他项目。《卷个干净》已在 scripts/test-browser.mjs 落实。


## 新版关卡与斜向几何交接

- 前期无死局是阶段策略，不是永久禁止失败机制。当前关卡仍要求任意合法顺序可清空；本轮代码不实现死局、步数失败、收纳槽、掉落或失败结算，未来软失败与激励视频需下一阶段另行设计。
- `Ribbon.angle` 为顺时针度数；新条的 x/y 是旋转前局部纸面左上角，旧条不带 angle 时继续使用原 h/v 包围盒坐标。纸面、扫掠通道、命中和绘制使用同一 frame/paperPoint 变换。不能用旋转包围盒判碰撞；几何回归覆盖多角度双向出口、相接边缘、包围盒空角、同层相交与越界。
- 高层短条如果两端通道都扫到下层纸带，仍会形成环；不能只看覆盖图。将必须扫过的交叉保留在原纸面范围内、选择真正畅通的出场方向，再跑核心穷举。新旧各 10 关同时通过全可达状态检查；基线原有教学、出口和分支测试仍保留。
- 指标区分最长遮挡链（跨位置）与同一处实际层数（凸多边形交集正面积）。新版最长链 1→7，同处最多 3 层；测试限制不能靠局部堆叠制造难度。初始入口恒为 2，入口占比逐关下降，固定种子盲点无效均值逐关增加；这些是结构代理，不是体感难度证明。
- 含误点策略在“全部尚在场纸带”中均匀选目标，不是像素随机点击；10000 次仅是分析器防止无界运行的上限，绝不是游戏步数限制。典型策略按当前新释放数最多、z 降序选择；可卷数曲线含初始及末项 0，随机策略另保留首条路径和 1000 条路径平均曲线。
- 新版第 7 关有较长单选链，第 8 关可能沿折线顺点；第 9、10 关理解后也可能机械跟随。这些需真人复玩，不应靠叠乱、遮糊或失败机制掩盖。自由尾段属于正向连续清除体验。
- 本轮最终验证：npm test 92 项；npm run check（AST、无 DOM 编译、预算边界与超限退出）；npx tsc --noEmit；npm run build；npm run test:browser；npm run build:wechat；npm run test:wechat；npm run check:levels 86 项；npm run report:levels。浏览器新旧各 10 关真实触摸、桌面第 10 关、受压/挡路反馈与第 5 关三条并行收卷连续帧通过；以 artifacts/browser-result.json 为准。微信仅静态与三组最小桩各 84 帧，真机和上传均未进行。
- 微信主包当前 14218 字节，其中 game.js 14008 字节，预算仍为 262144 字节。没有打入分析器或基线关卡，未增加静态素材；真机性能仍未测量。新旧指标在 docs/level-metrics.md，验收总报告在 docs/quality-report.html。dist-wechat/ 仍被跟踪，只有忽略建议，没有变更忽略规则或执行 Git 写操作。

## 第 1 步：连击、滑动与续命端口

- 成功卷起每条 combo +1，并加 `100 × combo` 分；当前 combo、本关 score、maxCombo 属于 game 状态，Web/微信只读展示。误点不可卷条、空白、短拖、反拖后松手或取消均断连击，不扣分、不产生失败。重开/切关清零，未添加持久化最高分。
- `src/core/gesture.ts` 使用纸带同一 frame 计算正向与垂直投影；正向至少 32 设计单位，垂直偏移不超过正向一半（约 ±26.6°）。方向为卷边端朝另一端，from=end 时反转。平台缩放转换后判断；命中仍先实际纸面再扩展 9 单位。跨阈值立即移除且一次手势仅卷一条；逻辑不等待动画，保留连续卷走能力。教学手势同步沿主轴移动。
- Web 使用 pointer capture 和 pointer ID，接 down/move/up/cancel/lostpointercapture；微信接 touch start/move/end/cancel 与 identifier。新增事件必须同步更新微信最小桩的显式回调，旧按下即移除测试不能继续作为滑动验证。
- `src/platform/ads.ts` 定义 RewardedResult、RewardedAds、ContinueReason 和 createContinue；`src/platform/web/ads.ts`、`src/platform/wechat/ads.ts` 分别导出 showRewardedVideo / requestContinue，默认 unavailable / false，无广告 SDK。下一阶段软失败时从平台 requestContinue('soft-failure') 接入；只有 rewarded 返回 true，dismissed / unavailable 不续命。本轮主流程不调用，没有失败结算。
- 方向阈值计算允许 1e-7 浮点误差，避免旋转后恰好 32 的投影误判为不足；单测覆盖六种角度与双向卷起。共享层依旧禁止 DOM/wx/performance/Date；时间仍由平台注入。
- 本轮验收通过：npm test（114 项，新增 22 项）、npx tsc --noEmit、npm run check、npm run build、npm run test:browser、npm run build:wechat && npm run test:wechat、npm run check:levels（86 项）、npm run report:levels。关卡源与指标快照未修改；指标测试无快照更新。浏览器新旧各 10 关真实触摸清空、鼠标滑动、单击/短拖/反拖拒绝、断连击、逐步得分、胜利结算及动画并行通过，手机/桌面和结算截图已查看。微信三组最小桩各 84 帧，完整短拖/滑动/取消序列通过；真机与上传均未进行。
- 微信主包合计 15535 字节，game.js 15325 字节，预算 262144 字节。仅增加常数级手势投影与计分，无新素材、无 SDK、无求解器进入运行包；低端真机性能未测。单文件 /workspace/卷个干净-试玩-v6.html（21016 字节）通过 Chrome file:// 启动与分数渲染检查。npm ci 仍报告既有 93 项依赖告警，未改依赖与锁文件。

## 第 1.1 步：点按与连击特效

- 用户反馈滑动确认没有额外决策价值，已恢复 Web pointerdown / 微信 touchstart 单击即卷；删除纯滑动判定及 move/up/cancel 跟踪，不留兼容开关。原 gesture.ts 中计分独立到 core/score.ts。命中仍先实际纸面，再扩展 9 单位；受压和出口挡路仍拒绝并给原有反馈。
- 成功卷起 combo+1、增加 100×combo；点不可卷纸带断连击并保留累计分，点空白不断连击，避免误触惩罚。单测覆盖两类受阻与空白；浏览器测试先点独立 side 再点受压 base，不能先卷走 key 后再声称验证受压。
- render/effects.ts 仅用注入时间：纸带中心 +得分，20px、上浮34单位、720ms线性淡出；上方 (180,43) 连击提示从2开始，260ms内最大放大12%，断连击220ms淡出。5的正倍数里程碑文字25px、18片暖色纸屑820ms，同屏最多24片。普通飘字各自独立，逻辑立即移除，动画不锁输入；start统一清空分数、飘字、连击提示与纸屑。
- 两平台用缓冲合成纸声与正弦轻音：380Hz随连击每次+2.5%、最高+22.5%，里程碑额外990Hz/120ms短音；WebAudio不存在或初始化失败时静音，仍仅在用户手势中解锁。未增加素材或SDK。
- 浏览器验收期间不要修改运行源码，Vite热更新会重建游戏并使清关等待超时；调整完源码后从头重跑，不能把热更新期间结果当作完整验收。
- 本轮实跑：npm test 101项；npx tsc --noEmit；npm run check；npm run build（另以 --base ./ 构建试玩）；npm run test:browser；npm run build:wechat；npm run test:wechat（三组桩各84帧）；npm run check:levels 86项，指标快照未变化。主包16349字节，其中game.js 16139字节，预算262144字节。没有静态素材与广告SDK进入包。
- 浏览器新旧各10关点按清空、桌面第10关、受压断连击、空白保连击和并行卷起通过；artifacts/combo-float.png / combo-milestone.png 为注入时钟驱动的真实渲染截图。v7单文件21951字节，Chrome file://实际加载通过。微信真机、主观音效听感和低端设备性能未验证；未上传代码，未执行Git写操作。


## 第 1.1 步追加：整套纸质美术

- 本节覆盖前一节的旧特效样式和包体数字。新增 render/art.ts 统一桌面、纸张、纸签、标题/底栏、选关与印章结算；Web 的两个装饰 Canvas 和微信直接调用相同函数。Web DOM 仅保留控件语义、只读文案和可访问命中区，禁止用浏览器样式独占游戏画面。
- Web 新增 header-art / footer-art 后，浏览器测试必须定位 #game，不能再用 locator('canvas')；否则命中与尺寸会混入装饰画布。选关和结算按钮由 game.resize 同一缩放与留白计算 CSS 变量；微信使用同一设计坐标逆变换，避免纸签画在一处、点击落在另一处。
- 桌面为低对比木纹/布纹，底板为固定种子散布的240条纸纤维、极淡污渍、纸边阴影与四角压痕。固定纹理预计算一次，不在每帧随机生成；没有外部图片或内嵌位图。纸带保留六色，新增侧面厚度、细纸纹与随z增强的阴影，卷边初始半径6.5，带纸芯暗孔与高光。渐变只用于实物受光，不用于炫光UI。
- 飘字26px/里程碑32px，暖白描边与细阴影，720ms内横向14单位弧线、纵向52单位上浮；撕边连击签从2开始，320ms内最大放大23%，断连击220ms淡出。5的正倍数散出18片六色碎纸，820ms，同屏总量上限24；暖棕冲击圆环410ms退去。里程碑为880Hz→1175Hz两个90ms短音，普通升调最高22.5%。
- 结算铺开整张干净米白纸，陶红倾斜印章、大号分数与最高连击；选关两列纸签。重来/切关统一清空效果，快速连点不锁动画。改前截图为art-before-mobile.png / art-before-desktop.png；整体图art-level-10.png、结算art-win.png、选关art-picker.png，特效仍为combo-float.png / combo-milestone.png。
- 最终追加验收全部通过：npm test 101项、npx tsc --noEmit、npm run check、npm run build（最终--base ./）、npm run test:browser、npm run build:wechat、npm run test:wechat、npm run check:levels 86项。新旧各10关单击清空，桌面通关/结算纸签实际点击、空白保连击、受阻反馈和并行卷起通过，手机/桌面与要求截图已实际查看；关卡源及指标快照本轮未改。微信主包20316字节、game.js 20106字节，预算262144字节；无新增素材。
- 最终v7单文件27587字节，Chrome file://实际点按计分、纸质画面和无外部资源请求检查通过。微信只有静态与三组API桩各84帧，未做真机验证/音效主观验收/低端机性能实测；未上传、未执行Git写操作。完整文件清单与命令结果在docs/step-1.1-report.html。


## 第 2 步：跨关最高分累计

- core/records.ts 负责校验载入记录、不可变最高分合并与总分求和；platform/records.ts 处理读写异常，两平台各自提供存储适配。render/game.ts 在完成关卡的同一输入事件中合并并保存，不等结算动画；重开只清单关状态，历史最高分保留。Web 键为 roll-it-clean:records:v1，基线加 :baseline；微信同新版键。
- 底栏、结算、选关绘制与 Web 可访问文案同步读取同一纪录。新增总分后，结算原分隔线必须移到总分下方，避免穿字；选关每格的关号与最高分分两行，命中坐标不变。
- tests/records.test.ts 覆盖最高分合并、总分、损坏数据、两平台真实适配器读写桩、存储失败与完成关卡保存时机。浏览器覆盖真实下一关连续通关、刷新后保留、重复通关不涨分及选关最高分；不要仅在关卡选择器中跳关替代下一关链路验证。
- concepts/render.mjs 仅评审脚本，输出九张750×1334 PNG与并排图；不进入运行包。没有使用图片生成、外部位图或字体资源。性能与体积为落地估算，见 concepts/README.md；不得写成已采用新美术或已验证微信真机性能。
- scripts/build-standalone.mjs 从 Web 平台入口打包再内嵌现有 CSS；直接从含 CSS 的 main.ts 使用 esbuild write:false 且没有输出路径会报错。scripts/verify-standalone.mjs 实际 file:// 连通两关并刷新核对总分，禁止仅检查 HTML 存在就声称试玩通过。
- 最终验收：npm test 108项、npx tsc --noEmit、npm run check、npm run build、npm run test:browser、npm run build:wechat、npm run test:wechat 全部通过。浏览器新旧各10关、桌面、真实下一关连通两关、刷新持久化、同分重玩与选关纪录通过；微信仍为静态检查与三组最小API桩各84帧。微信主包21519字节，其中game.js 21309字节，预算262144字节。v8单文件27965字节，file://下600+1000=1600且刷新保留，无外部请求或页面错误。概念九图、并排图和总览已渲染检查；完整交付见docs/step-2-report.html。未做微信真机或低端性能实测，未上传、未执行Git写操作。


## 猫咪概念图生成约束

- `concepts-cats/clay/` 为用户选定的软陶 3D 方向；新版橘猫固定为大圆头短脸、明亮琥珀眼、淡腮红、粉色肉垫和闭嘴微笑的小奶猫。后续状态图以新版 `level.png` 为角色参考，旧图保存在 `level-v1.png`，不要误用旧胖橘造型。
- 内置图像生成即使提示 9:16，也可能返回 916×1717 等尺寸；交付前必须检查真实像素，尺寸整理与拼图可使用图像处理，不能用 Canvas/HTML 代替要求的图像生成。图中纸带是概念构图，不等于通过求解器的关卡。
- 概念 PNG 不进入运行包；切图与分包体积仅为规划估算，图集压缩体积不能替代 RGBA 解码内存和真机帧率验收。
