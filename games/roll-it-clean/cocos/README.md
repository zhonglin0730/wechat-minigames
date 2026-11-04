# Cocos Creator 3.8.x 接入

本目录是 Creator 3.8.6 工程骨架（package.json 声明版本），提供真实 cc.Component 适配器和同步的纯 TS 核心。当前机器未安装 Creator，未打开编辑器、编译或导出微信包；不包含预制场景，需下面的一次性编辑器组装。Web 版是本轮完整手感验收对象，Cocos 适配器仅基础点击、遮挡提示和清关，不包含 Web 的纸卷动画及合成音效。

1. 在仓库根目录执行 `npm run sync:cocos`。每次改共享规则后重新执行；不要在 assets/scripts/core 中单独改关卡。
2. 在 Cocos Dashboard 安装 Creator 3.8.6（3.8.x），添加本目录 cocos/ 为已有项目，再打开。Creator 自动生成 library、temp、.meta 等导入缓存，根目录 tsconfig 引用的 temp/tsconfig.cocos.json 也由编辑器生成。若 Dashboard 要求创建工程，可先创建空 2D 工程，再把本目录 assets/scripts 合入该空工程。
3. 创建 2D 场景 Main，设置设计分辨率 360 × 740，竖屏，Canvas 使用适配宽度。Canvas 下创建节点 Game，UITransform 设置 360 × 620、锚点 (0.5,0.5)、位置 (0,0,0)。挂载 GameRoot 组件，组件自己添加 Graphics 和关卡文字。保存场景 assets/Main.scene。
4. 设置项目启动场景为 Main，在编辑器预览验证点击与清关。组件触摸坐标使用 UITransform 转换，不依赖微信 API。清关后点击底板进入下一关。
5. 菜单“项目 → 构建发布”，平台选“微信小游戏”，填入自己的小程序 AppID，勾选 Main 场景，设置竖屏，构建。无需启用服务端、登录或广告。构建目标一般位于 build/wechatgame，具体以构建面板输出路径为准。
6. 在微信开发者工具“小游戏”项目中导入构建目录，填相同 AppID；检查 game.json 为 portrait，模拟器预览后使用真机调试。没有 AppID 时先用开发者工具支持的测试模式验证，不能据此宣称可上线。

发布前仍需：移植 Canvas 卷曲动作与音效到 Cocos 表现层、完善场景 UI 和重来入口、在 Creator 校验 TypeScript 导入和构建、微信真机触摸/音频/安全区域/帧率验收。核心规则和关卡不需重写。不要从 Web 入口直接调用 wx API；平台能力应放在独立适配层。
