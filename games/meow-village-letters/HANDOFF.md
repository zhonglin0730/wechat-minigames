# 《喵村来信》交接

## 当前基线

- **萌系猫咪形象重制、零色边去背与八猫剧情前情衔接已完成验收**（2026-11-26）：
  - **美术与零色边管线（`public/assets/paper/manifest.json`、`concepts/product-v3/`）**：共 **13 张** 哑光针毡羊毛 WebP，总大小 **`1,198,674` 字节**（`dist-wechat/paper/` 分包共 `1,198,723` 字节，占 `2 MiB` 上限 `57.16%`）。参考同系列 `cats-paper-cut.webp` 与故事插画重制萌系二头身半身八猫胸像（`1024×512`）与小橘/墨墨 4 动作图集（`1600×400`），采用纯青绿 `#00D8E6` 幕布＋Matte Choke＋前景毛色 5 轮外扩消色差（Foreground Color Decontamination），实机 200% 特写下草地边缘零粉紫/青/白边。
  - **微信主包与网页包（`scripts/build.mjs`）**：通过 `transpileToCjs` 剥除 `stripTypeScriptTypes` 空白残行与整行注释，微信主包降至 **`231,837` 字节**（占 `256 KiB` 上限 `88.44%`），并内置 `vm.Script` 双端语法防错校验。
  - **首页、八猫名册剧情衔接与小院引导（`src/content/catalog.ts`、`letters.ts`、`screens-home.ts`、`pilot-app.ts`）**：
    - `cat_roster` 增设手工虚线「✦ 故事缘由」专卡，为全部 8 只猫补全篇名印章、口头禅、3–4 行启程缘由、出门心愿与后续主线/院内线索衔接。
    - 选猫初入小院时呈现按猫独立记忆的【初入小院 · 启程衔接信笺】（引出村口 90 秒试走或收起自由逛小院）。
- **尚未制作／未接入边界**：麦穗/竹影/晚风/星坡四镇及花花等六猫完整剧情章节、其余 204 道题库、真实云函数/微信云存档与微信正式激励视频 SDK 属后续阶段。

## 容易混淆的规则与防复发自动检查

- **防文本膨胀、裸 `export` 与文案倒退**：`scripts/build.mjs` 自动剔除空白行与整行注释并执行 `new vm.Script(bundle)`；`tests/product-ui.test.ts` 自动扫描全部 `src/**/*.ts`，禁止半成品测试用语，并校验八猫小传完整性与全猫切换双视口触控安全边界。
- **核心隔离防误伤**：`scripts/check-isolation.mjs` 扫描 `src/core/*.ts`，槽位与朝向统一命名为 `'casement'`。
- **主线、朋友关系和小游戏分别推进**：小游戏绝不作为旅行、主线或结局前置；真实到访按归家结算的不同 `tripId` 去重计数，主动退出不计参与；初会木桨与来访小木船各有唯一领取凭证（`tests/journey.test.ts` 与 `tests/idempotency-ads.test.ts` 守护）。
