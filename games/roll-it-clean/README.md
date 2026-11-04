# 卷个干净

微信小游戏核心手感可玩小样，先用手机浏览器体验。没有广告、账号或任何经济系统。

```bash
npm install
npm run dev
```

本机打开 http://localhost:5173；手机与电脑处于同一网络时，打开终端显示的 Network 地址。点击未被其他纸带压住的纸带即可卷走，卷边表示起点。卡住时会提示上面的纸带，清空后点“下一关”。左上角可任选 10 关，右上角重来，右下角关闭声音。

```bash
npm test              # 规则、求解和十关校验
npm run build         # dist/ 静态包
npm run sync:cocos    # 同步共享规则、关卡与文案
node scripts/verify-browser.mjs # 启动 dev 后运行；需本机 Chrome
```

浏览器验收脚本默认 Chrome 路径 `/usr/bin/google-chrome`，其他系统可调整 executablePath 或安装 Playwright Chromium 后删除该选项。截图和验收结果见 artifacts/。手机 Safari、微信真机和 Cocos 编辑器尚未验证。

代码：src/core/ 放规则和手工关卡，src/main.ts 放 Canvas 渲染与交互，src/audio.ts 合成音效，src/copy.ts 集中管理文案。规则不依赖引擎，Cocos 工程说明见 [cocos/README.md](cocos/README.md)。设计决定见 [DESIGN.md](DESIGN.md)，状态与限制见 [HANDOFF.md](HANDOFF.md)。
