# 全盘美术复核、视觉优化与主包瘦身交接单（供 Codex 接入）

- **文档编号**：LTC-003（全盘视觉复核与工程优化建议）
- **状态**：已验收（Codex 已完成全部接入、视觉修复与微信主包瘦身，Gemini 完成实机截图与包体复核）
- **实机复核摘要（2026-11-22）**：
  1. **全界面 A1 陪伴猫统一**：已复核 `artifacts/campaign/cats-390.png`（图鉴八猫全员 A1 厚涂逆光立绘）、`a1-result-390.png`（结算页）、`piles-320.png`（关内左下角陪伴猫）、`timeout-fixture-320.png`（超时弹窗陪伴猫）及 `a1-cover-cat-1-390.png`（首页花花立绘放大并落脚木台内侧），跨界面画风完全统一。
  2. **第二章拨笔互动**：已复核 `artifacts/ltc-room-review/390-cat0-pencil.png`，糊在猫脸上的粗几何假手臂已移除，改为猫自然探身凑近笔筒、笔杆摆动反馈。
  3. **目标角标、炸弹底衬与章节光色**：已复核 `artifacts/campaign/single-board-12-390.png`（被压牌上的风铃角标带清晰暖金描边）、`room-chapter-5-390.png`（暖灯茶室暖光）与 `room-chapter-6-390.png`（屋顶星夜深蓝夜色与银蓝月光束，彻底消除白昼阳光穿帮）。
  4. **微信主包与美术分包瘦身**：已复核 `artifacts/bootstrap/package-wechat.json`，微信主包 `mainBytes` 从 `261,268 B` 降至 **`192,321 B`**（减少 `68,947 B` / `-26.4%`，距离 `262,144 B` 上限留有 `69.8 KiB` 充裕安全水位）；美术分包 `artBytes` 从 `1,299,723 B` 降至 **`1,012,157 B`**（减少 `287,566 B` / 约 `280.8 KiB`），总包体 `1,204,478 B`（约 `1.15 MiB`），予以验收通过。
- **关联已交付美术素材**：
  1. **八猫棋盘头像 v2（原画天然剪纸层剥离精修版）**：见 [LTC-001.md](LTC-001.md) 及 `concepts/production-v1/LTC-001/cat-heads-paper-cut-v2.webp`
  2. **第一章猫屋「阳光窗台」分层透明摆件与紧凑图集**：见 [LTC-002.md](LTC-002.md) 及 `concepts/production-v1/LTC-002/ch1-room-props-atlas.webp`

---

## 一、待接入的两批新美术资产（已完成并校验）

### 1. 替换棋盘与寻访头像图集（解决墨墨黑拱背、点点头小脖子长、花花/银豆残爪与四边一刀切）

- **直接替换文件**：用 `concepts/production-v1/LTC-001/cat-heads-paper-cut-v2.webp`（`512×256`，`37,386` 字节，SHA-256: `8dae765e15c19d159615bf010ea698239da47bd51be205eae6dd4623344eead7`）替换 `public/assets/paper/cat-heads-paper-cut.webp`，或将 [LTC-001.md](LTC-001.md) 中的 `POLYGONS` 与 `TARGET_BOX_128` 合入 `artifacts/bootstrap/prepare_asset_manifest.py`。
- **效果对比**：见 `concepts/production-v1/LTC-001/cat-heads-v2-before-after.png`。100% 保留原画偏头眼神与纸纤维，同时彻底消除了矩形一刀切带入的身体杂块，点点头部在 40 px 棋子中放大约 28%，八猫脸部占比完全均衡。

### 2. 接入第一章猫屋「阳光窗台」手绘摆件图集（替换 Canvas 几何简笔摆件并拉开站位间距）

- **直接接入文件**：将 `concepts/production-v1/LTC-002/ch1-room-props-atlas.webp`（`512×512`，RGBA，仅 `66,412` 字节，SHA-256: `b7a5ca66de4700dabe04fb029efbad07806750dcc471f31e58775132807ffbd6`）复制至 `public/assets/paper/` 并登记到 `assets/manifest.json`（或按需裁剪使用 `concepts/production-v1/LTC-002/01..04-*.png`）。
- **坐标与分层遮挡对齐**：
  - 图集已将藤编睡篮拆分为**后层内座+双耳+白软垫** `(0, 324, 228, 188)` 与**前层柳条篮沿** `(236, 324, 228, 188)`，直接对应 `room-decor.ts` 的 `wickerBasket`（猫后）与 `paintSleepBasketFront`（猫前）。
  - 建议按 [LTC-002.md](LTC-002.md) 第二节的 `360×315` 舞台坐标微调睡篮（左移至 `dx=52, dy=182, dw=124, dh=102`）、空台待机猫（`center=214, feet=253, size=138`）与花盆（`dx=278, dy=158, dw=60, dh=102`），彻底解决当前 `room-chapter-1-390.png` 中小橘未进睡篮时后腿压睡篮右沿、鼻尖顶着花盆叶片的挤压问题。

---

## 二、代码级视觉与交互问题修复清单（附精确文件与行号）

### 1. 【最高优】统一全界面陪伴猫为 A1 水粉厚涂立绘，并顺手省下 `337 KiB` 分包体积

- **问题定位**：
  - 在 `artifacts/campaign/cats-390.png`（猫咪图鉴）、`a1-result-390.png`（结算页）、`piles-320.png`（关内左下角陪伴猫）和 `timeout-fixture-320.png`（超时弹窗）中，小橘（`CatId 0`）是 A1 水粉厚涂逆光风，而其余 7 只猫（`CatId 1~7`）却是旧版扁平纯色剪纸图 `cats-paper-cut.webp`，同屏画风明显分裂。
  - 根因在 `src/render/courtyard.ts` 第 **92–98** 行：
    ```ts
    export function courtyardCat(c:Brush,art:Art,id:CatId,r:Rect) {
      if(id===0){
        const size=Math.min(r.w,r.h);
        c.drawImage(art.windowOrange,r.x+(r.w-size)/2,r.y+(r.h-size)/2+size*.17,size,size);
      }else cat(c,art,id,r); // <-- 这里落回了旧版 art.cats (cats-paper-cut.webp)！
    }
    ```
- **修改建议**：
  1. 在 `src/render/courtyard.ts` 的 `courtyardCat()` 中，当 `id !== 0` 时改用 `art.courtyardCats`（即已有的 `a1-home-cats.webp`，四列两行，对应 `id % 4 * cell, Math.floor(id / 4) * cell`）。
  2. 在 `src/render/product.ts` 第 **700** 行（关内左下角陪伴猫按钮）和第 **724** 行（超时弹窗陪伴猫）将 `cat(ctx, host.art, progress.companion, ...)` 改为 `courtyardCat(ctx, host.art, progress.companion, ...)`（或使用精修后的 `face=true` 头像）。
  3. **额外收益**：完成上述替换后，运行时不再有任何地方读取 `art.cats`（`cats-paper-cut.webp`，`345,354` 字节）。若将其从运行时加载清单中移除（仅在开发目录保留源文件供 `prepare_asset_manifest.py` 取景），**美术分包可净省 `337 KiB`**。

---

### 2. 【高优】修复第二章「手作书桌」拨笔互动的粗几何假手臂穿帮

- **问题定位**：
  - 见 `artifacts/campaign/desk-pencil-390.png`。
  - 在 `src/render/home-window.ts` 第 **50–71** 行（`paintDeskCompanion`）中，第 **58–65** 行从 `root = center - 32`（正好位于猫右脸颊与胡须中央）在猫图层**上方**直接画了一条 `lineWidth = 13` / `11` 的橙色带棕边粗曲线伸向笔筒，像一条贴在猫脸上的香肠色块。
- **修改建议**：
  - **推荐方案 A（自然躯体微动 + 笔杆摆动反馈）**：删除 `paintDeskCompanion` 第 **56–70** 行的几何画臂代码；在 `reach > 0` 时让猫整体向笔筒方向做轻巧的前探微跃与歪头（例如 `translate(center - 12 * reach, 253 - footfall - 4 * reach)`，`rotate(-0.06 * reach)`），配合现有的笔杆摆动 `pencil.sway` 与笔尖高光 `pencil.accent`，干净自然且适配全部 8 只陪伴猫的不同体型。
  - **备选方案 B（若保留伸爪）**：将画爪代码移到 `courtyardCat` 绘制**之前**（置于猫身体图层下方），并将起点 `root` 移至猫前胸底沿 `(center - 46, 246)`、`lineWidth` 收细至 `8`，让猫脸自然遮住手臂根部，仅在猫身前侧露出一小截爪尖。

---

### 3. 【中优】放大首页非小橘陪伴猫（`CatId 1~7`）并将落脚线移入木窗台内侧

- **问题定位**：
  - 见 `artifacts/campaign/a1-cover-cat-1-390.png`、`a1-cover-cat-5-390.png`。
  - 在 `src/render/courtyard.ts` 第 **120–143** 行（`coverCompanion`）中，`CatId 1~7` 的 `feet` 均为 `0.94`，而 `a1-home-cats.webp` 每格四周留有约 `10%` 透明边距，导致猫的脚底踩在 `sill = height * 0.62`（木窗台与窗外石板地的交界后沿线）上，尾巴悬在窗外，且猫体视觉尺寸明显小于小橘。
- **修改建议**：
  - 在 `src/render/courtyard.ts` 第 **120–123** 行，将 `CatId 1~7` 的 `feet` 参数从 `0.94` 下调至 `0.85~0.87`（让猫脚底往木窗台台面内部下移约 `16~22 px`），同时将第 **127** 行的高度上限系数 `(sill - headY) * 1.15` 提升至 `id === 0 ? (sill - headY) * 1.15 : (sill - headY) * 1.28`，接触阴影椭圆的 `y` 同步跟随实际脚底 `sill + size * (0.91 - feet)`。

---

### 4. 【中优】提亮关内特殊目标角标（风铃/纽扣/茶笺/星牌）与强化炸弹 3×3 预览

- **问题定位**：
  - 见 `artifacts/campaign/single-board-12-390.png`、`artifacts/stage-goals/35-320-begin.png`、`artifacts/board-tools/after-25-bomb-target.png`。
  - `src/render/reveal.ts` 第 **17–43** 行中，`bellSeal` 与 `goalSeal` 为 `15×15 px` 深色底块且无外描边；当目标牌被压在下层时，`goalSeal` 还将 `globalAlpha` 降至 `0.73`，在 320 小屏上与压暗的猫耳几乎融为一体。
- **修改建议**：
  1. 在 `src/render/reveal.ts` 的 `bellSeal`（第 **19–20** 行）和 `goalSeal`（第 **31–32** 行）填充底色后，增加一圈高对比暖金外描边：
     ```ts
     ctx.strokeStyle = '#ffebaf';
     ctx.lineWidth = 1.35;
     ctx.stroke();
     ```
     并将 `goalSeal` 第 **30** 行的 `covered ? .73 : 1` 提升为 `covered ? .92 : 1`（目标角标不随下层牌大幅变暗）。
  2. 在 `src/render/product.ts` 第 **631–639** 行（炸弹 3×3 范围预览框）中，在 `strokeRect` 前增加一层半透明暖金区域底衬 `ctx.fillStyle = '#ffd98e22'; ctx.fillRect(...area);`，让 3×3 爆炸边界在密集牌缝上一眼可见。

---

### 5. 【中优】强化猫屋第 5、6 章（暖灯茶室 / 屋顶星夜）的窗外昼夜光影区分

- **问题定位**：
  - 见 `artifacts/campaign/room-chapter-6-390.png`。六个章节共用白昼斜阳底图 `a1-window-room.webp`，目前 `src/render/courtyard.ts` 第 **8** 行 `chapterShade` 对第 6 章仅叠了一层 `#14285369`，窗外依然是金黄刺眼的白天阳光，与室内“星星挂饰、月牙靠枕、观星毯、纸灯串”的星夜主题冲突。
- **修改建议**：
  - 在 `src/render/courtyard.ts` 的 `courtyardBackdrop`（第 **16–32** 行）中，当 `scene === 'room' && chapter === 6` 时，用 `multiply` 混合模式叠加一层深靛蓝夜色（如 `#1c2d4ecc`）压暗窗外白昼高光，再在窗台上方用 `screen` / `lighter` 模式叠加一束柔和的银蓝月光渐变（`#9ab8ff24`），即可在不增加任何图片体积的前提下营造出真正的「屋顶星夜」氛围。

---

## 三、【高危预警】微信主包体积仅剩 `876` 字节（`261,268 / 262,144 B`）的瘦身方案

- **实测数据**：`artifacts/bootstrap/package-wechat.json` 显示当前微信主包 `mainBytes = 261,268`，距离 `262,144`（`256 KiB`）硬上限仅剩 **`876` 字节**，随便新增几十行代码即会触发构建失败。
- **体积占用根因**：
  - 统计 `src/content/` 发现，静态关卡与历史兼容目录占用了超过 `185 KiB` 源码体积：
    - `src/content/campaign-generated.ts`：`64,947 B`
    - `src/content/offset-plans.ts`：`27,003 B`
    - `src/content/layer-plans.ts`：`23,085 B`
    - `src/content/opening-deals.ts`：`15,001 B`
    - `src/content/single-board-campaign-data.ts`：`8,962 B`
    - `src/content/generated.ts`：`8,761 B`
    - `src/content/balanced-deals.ts`：`8,475 B`
    - `src/content/offset-recipes.ts`：`7,811 B`
- **零风险瘦身建议（预计立减 `55~80 KiB` 主包体积）**：
  1. **静态数组紧凑字符串化**：参照 `offset-encoding.ts` 的做法，将 `campaign-generated.ts`、`offset-plans.ts`、`layer-plans.ts`、`opening-deals.ts` 中的数字数组（`cells`、`witness`、`deals`）在构建或源码层编码为紧凑的 Base36 / 单字符字符串，在模块载入或读取时用 10 行解码函数还原为原结构。这样**不改变任何运行时数据结构、不改变任何关卡签名与历史存档迁移测试**，即可直接为主包腾出 **`55~80 KiB`** 的安全裕量。
  2. **美术分包余量充足**：当前美术分包 `artBytes = 1,299,723 B`（约 `1.24 MiB`），距离 `2 MiB` 上限还有 `797,429 B`（约 `778 KiB`）空间；接入 `cat-heads-paper-cut-v2.webp`（省 `8.6 KiB`）与 `ch1-room-props-atlas.webp`（增 `64.8 KiB`）后仅净增 `56.2 KiB`，若再移除运行时未使用的 `cats-paper-cut.webp`（省 `337 KiB`），美术分包反而还能净减 `280+ KiB`。
