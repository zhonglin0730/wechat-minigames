# A3 工程交付

本轮完成冻结构建、本机记录器、主持包、逐人逐关分析和工具冒烟。真人样本为 0；5—8 位真人招募和主持由钟麟线下执行。未改玩法源码、关卡、数值和玩家文案，未改用户未提交的 AGENTS.md，未运行 Git 写操作、真实微信云或发布。

## 固定版本

- 源码提交：`81caf9246633cd57b145825aa8f892248df8d1cf`，`git diff HEAD -- src` 为空。
- 运行源码清单 SHA-256：`54f6495056f0fdb651ff27d7cd86d523f47b7db0870a4704f42ef614ed1dd4e3`。
- 构建清单总 SHA-256：`351d893df972074439553f450bb8de4443b3a1b0adea9bc792cd252dd40022ea`。
- 冻结 Web：`build/`，27 个文件，合计 **2,042,666 字节**。包含 Vite 运行入口、其完整分块依赖、清单中的 19 张纸艺资源、A3 记录器和版本文件；不含源码、源映射或旧 clay 素材。逐文件 SHA-256 在 `freeze.json`。
- 本轮主持、测试和分析工具未计入运行包，工具源码指纹另见 `validation/verification.json`。

## 手机开测

在游戏目录运行：

```powershell
npx vite preview --outDir artifacts/paper-v1/mainline/a3-playtest/build --host 0.0.0.0 --port 4183 --strictPort
```

手机和电脑同 Wi-Fi，取服务终端的 Network 地址或 `ipconfig` 中实际联网网卡的 IPv4。首次打开 `http://<电脑局域网IPv4>:4183/?a3=P01&fresh=1`，逐人换编号。`fresh=1` 只清专用 origin 内游戏前缀的存档及旧迁移来源，随后移除参数；刷新保留进度。同编号已有记录时拒绝重新清档，先导出再换编号。沿现有主线第 1—8 关游玩，第 8 关后的自愿启动仅由主持观察。

暂停后或返回首页，点右下角“导出记录”下载 JSON；按钮在游玩和结算画面隐藏。记录只保存在当前浏览器，不上传。`docs/playtest/a3-host-guide.md` 包含开场、设备与录屏登记、逐关观察、干预登记、空档/恢复和导出规则；`a3-record-template.csv` 为原始观察表。

```powershell
node scripts/analyze-a3.mjs --csv docs/playtest/a3-observations.csv --json P01.json --json P02.json --out artifacts/paper-v1/mainline/a3-playtest/results
```

输出逐人逐关、人数分母、问题触点/局面、主持干预、完整尝试链和重复误解标记。`examples/` 明确是假数据；`smoke/` 明确是自动工具，不进入真人结论目录。JSON 已记录的 start/clear 不在人工 CSV 重复补记。

## 验证

|检查|结果与边界|
|---|---|
|A3 定向测试|8 项通过：开关、尝试恢复、操作记录、分母、干预、示例隔离、错误输入与通关后讲解归类|
|主线定向回归|`tests/main-tray.test.ts` 67 项通过|
|两个 scope 测试|各 2 项，共 4 项通过；本轮新增文件纳入白名单|
|`npm run check`|通过：平台隔离、共享类型、预算边界|
|`npm run build`|通过，输出隔离在 `validation/web/`|
|`build:wechat` / `test:wechat`|通过，4 组 API 桩；`realDevice=false`，不代表微信真机|
|Chrome 工具冒烟|320×568、390×844、1280×600；每尺寸独立空档进关 1，用 `touch` 点三卷通关；下载 JSON 被分析脚本读取；刷新保留进度，无页面溢出、运行异常|
|普通 Web 零接入|无 a3 参数时没有记录按钮、记录存储或记录模块请求；常规 Web / 微信源码依赖图未接入记录器|
|最终视觉检查|12 张首页、游玩、暂停、结算原图逐张目检。导出入口不遮盖游戏控件；游玩/结算不显示。方法按 frontend-quality-loop 与 ui-ux-pro-max；未调整游戏画布|

微信隔离输出首次构建没有“同目录上次报告”。下表明确比较 A2 的 `artifacts/paper-v1/mainline/a2-validation/`，不是伪造同目录增量：

|项目|当前字节|相对 A2 增量|
|---|---:|---:|
|主包|254,167|0|
|game.js|253,875|0|
|paper 分包|1,747,369|0|
|总包|2,001,536|0|

`game.js` 与 A2 逐字节相同，SHA-256 为 `2fdb8a343fb5c665cd43ef8cc40800b92c227d22a978e65942175d599441b08f`。验证收据见 `validation/verification.json`，微信桩见 `validation/wechat-result.json`，三尺寸结果见 `smoke/checks.json`，原图见 `smoke/*-{320,390,1280}.png`。

## 线下还要完成

钟麟准备 5—8 位未玩当前版的参与者、同网手机、匿名编号、实际设备/浏览器登记、同意范围内的屏录和保存约定。先在实际手机上检查局域网连通、声音与 JSON 下载，再正式开测。实际手机浏览器兼容、微信真机、自然误解与自愿续玩均未验证。本机观察器每 250 ms 检查页面状态，并在触点后写本地记录；工具时间和模拟触摸不作为玩家难度或设备性能样本。

建议 commit message：`feat(roll-it-clean): 准备 A3 前八关新人试玩与本地分析`。尚未执行 add、commit 或 push。
