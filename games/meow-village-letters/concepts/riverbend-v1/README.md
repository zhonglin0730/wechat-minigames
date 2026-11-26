# MVL-001 · 河湾第一封信 制作说明与分镜（待出图）

- **任务编号**：MVL-001
- **当前状态**：**待出图**（已完成角色参考核对、三图分镜、可执行出图提示词与 320/390 像素宽裁切版式规划；尚未产出正式原稿与无字导出图）
- **出图阻塞原因**：
  1. 内置图像生成模型 `gemini-3.1-flash-image` 当前返回 `429 RESOURCE_EXHAUSTED`（配额预计于 `2026-11-22 23:13:41 CST` 重置）。
  2. 本地媒体路由器配置的外部 `GEMINI_API_KEY` 为 Free Tier，图像生成模型 `gemini-3.1-flash-lite-image` 与 `gemini-3.1-flash-image` 均返回 `limit: 0 requests per day on Free Tier`。

---

## 1. 系列角色核对与纸艺规范

### 1.1 已核对的系列参考
已实际打开 `games/roll-it-clean/concepts-cats/paper/cats-character-v2-source.png`，提炼以下不可漂移的角色硬约束：

| 角色 | 轮廓与体型 | 毛色与纸层分区 | 边角裁切后的强辨识特征 |
| --- | --- | --- | --- |
| **小橘**（左上第 1 只） | 宽圆大肚、短粗四肢、圆润脸颊、粗圆微卷尾 | 暖橘色带柔和深橘条纹，大面积奶白色胸腹、口鼻与短爪，粉红肉垫；暖白纤维纸基底 | 即使裁去背景与尾巴，圆胖橘白胸腹、短爪和温顺眯眼/圆眼仍一眼可认 |
| **墨墨**（上排第 3 只） | 窄而修长的脸、尖立耳、细长柔韧身形与细长尾 | 炭黑/深灰黑短毛纤维纸质感（非死黑，保留纸纤维纹理与层次），耳内微透暖灰粉，琥珀金黄大眼，细白胡须 | 炭黑细长猫爪与窄脸琥珀眼在浅色湿木板上形成极高明度对比 |
| **水獭船主**（本作新建，三图统一） | 中等敦实船夫身形，圆小耳、圆润微宽吻部、厚实温暖的大爪 | 胡桃棕/暖灰褐短毛纤维纸身体，浅米白脸颊与口鼻；穿哑光**深绿色**帆布背心/船夫围裙，颈间系一小条**朱橘色**领巾（呼应全作主色） | 三张图严格复用同一脸型、深绿背心、朱橘领巾与胡桃棕厚爪，确保认作同一位船主 |

### 1.2 共同画法与材质纪律
- **纸艺绘本质感**：暖白纤维手作纸基底、哑光染纸层叠拼贴、可见的薄剪纸边缘、层叠木纹纸板与柔和自然的接触阴影。
- **核心色板**：暖白纤维纸底色 ＋ **深绿**（背心、岸边苔痕、远景植被）＋ **朱橘**（小橘毛色、水獭领巾、陶碗/暖汤点缀）＋ **灰青**（雨后河水、湿木板冷灰反光）。
- **明确禁止**：塑料高光、油亮反光、发光描边、软陶/粘土/盲盒质感、密集漂浮粒子、任何文字、数字、按钮、相框边框或水印。

### 1.3 渡口共享地标（图 01 与图 02 必须对齐）
为了让玩家把小橘与墨墨的两封信认作“同一处河湾渡口”，两张图共享以下地标锚点：
1. **同一段渡口木栏杆**：粗糙旧木横杆＋立柱，深褐偏灰的雨后潮湿纸板质感，立柱接缝可见薄纸层叠阴影。
2. **同一根系船缆桩**：略粗的旧木柱，距底约三分之一处刷有一道斑驳褪色的**白漆水位线**（呼应 `docs/riverbend-letters.md` 中的“白漆”伏笔）。
3. **同一片湿木板与河面**：雨刚停后的层叠木栈板（微湿哑光，不画镜面塑料反光），远处是平静低饱和的灰青色河水。

---

## 2. 制作顺序与并排复核计划（配额恢复后执行）

1. **第一轮（低成本构图小样）**：
   - 先垫 `cats-character-v2-source.png` 生成 `thumb-01-xiaoju.png`（4:3）。
   - 再垫 `cats-character-v2-source.png` ＋ `thumb-01-xiaoju.png` 生成 `thumb-02-momo.png`（4:3），锁定同一水獭造型与同一渡口栏杆/缆桩。
   - 用本地 Python（PIL）将两张小样拼成并排对比图 `compare-01-02-thumbs.png`，核查“推碗”与“比脚印”在小屏下的一眼可读性及角色区分度。
2. **第二轮（三图定稿）**：
   - 沿用确认后的构图、水獭造型与纸材，依次生成三张高清晰度原稿（`01-xiaoju-source.png`、`02-momo-source.png`、`03-otter-visit-source.png`），其中图 03 同时垫入角色参考与已定稿的图 01/02。
   - 导出统一 4:3 画幅的无字成图（`01-xiaoju-letter.png`、`02-momo-letter.png`、`03-otter-first-visit.png`），确认无透明通道、无文字、无边框。
3. **第三轮（手机端裁切实测）**：
   - 生成 `crop-preview-320-390.png`，实测三张成图在 320px 与 390px 宽手机来信页中的实际可见区域，确认核心动作不被裁切。

---

## 3. 三图分镜与可执行出图提示词

三张图统一采用 **4:3 横幅**（建议无字导出尺寸 `1200 × 900` px 或源图原生 4:3 等比对齐），将核心动作与道具严格收束在水平 `15%–85%`、垂直 `15%–85%` 的中央安全区内。

---

### 图 01 · 小橘的信（雨后渡口推热汤）

- **对应正文**：`docs/riverbend-letters.md`「饭团掰开，一半给船主，一半归我。他把汤碗往我这边推了推。」
- **镜头与构图**：
  - **机位**：中近景，略微俯角贴近渡口船边的一张旧木矮桌（或翻过来的旧木鱼筐改作矮桌）。
  - **焦点动线（由左向右贯穿中央安全区）**：左侧水獭伸出的胡桃棕厚爪 → 桌中央一只冒着极轻纸剪白气的暖色粗陶热汤碗 → 右侧小橘短爪里捧着的**半个海苔/芝麻饭团（清晰露出白米断口）** → 小橘微微低头落在汤碗上的视线。
  - **中景与后景**：画面右后/左后方露出一段雨后渡口木栏杆、带白漆印的旧缆桩、湿木栈板与一小角系泊木船边，远景为灰青河面。
  - **情绪**：雨刚停、空气微凉而饭菜温热，像两个朋友刚坐下来一起吃饭，松弛自然。
- **参考图垫图**：`games/roll-it-clean/concepts-cats/paper/cats-character-v2-source.png`
- **可直接使用的英文提示词**：
  ```text
  Layered paper-craft picture book illustration, 4:3 horizontal composition, no text, no UI, no buttons, no borders, no watermark. Strictly follow the top-left orange-and-white tabby cat (Xiaoju) from the reference image: very round plump belly, short stubby legs, warm ginger-orange tabby stripes, large cream-white chest, belly, muzzle and paws, thick curled tail, crafted from matte warm-white fibrous handmade paper with visible thin cut-paper edges and soft contact shadows. Scene: Just after rain at a quiet riverside ferry dock. Close-up camera near a low weathered wooden table beside a moored wooden boat. On the right side of the center zone, Xiaoju sits holding one broken half of a sesame and nori wrapped rice ball (onigiri) in his short paws, clearly showing the uneven white rice break-edge, gazing warmly down at a ceramic bowl of hot soup. From the left side of the center zone, a friendly walnut-brown river otter boatman (same layered matte fibrous paper-craft style, cream cheeks, small round ears, wearing a muted deep-green canvas vest and a small vermilion-orange neckerchief) leans in and gently pushes the steaming warm ceramic soup bowl across the wooden table toward Xiaoju with his broad brown paws. Delicate minimalist cut-paper wisps of steam rise from the bowl. Keep the otter's pushing paws, the soup bowl, the broken rice ball half, and Xiaoju's gaze tightly framed within the central 70% safe zone so outer margins can be cropped cleanly. Background shows a short section of weathered dark wooden riverside railing, a sturdy wooden mooring bollard with a faint weathered white paint mark, damp layered wooden planks, and calm muted slate-blue-grey river water under soft overcast post-rain light. Cozy unhurried mood like two friends sitting down for a meal. Color palette: warm off-white fibrous paper, deep forest green, vermilion-orange accents, muted slate-blue-grey water, warm kraft wood. Strictly avoid plastic highlights, glossy reflections, glowing outlines, polymer clay or vinyl toy texture, and dense particles.
  ```

---

### 图 02 · 墨墨的信（湿木板比脚印）

- **对应正文**：`docs/riverbend-letters.md`「看船主收绳的时候，我把爪放在木板上比过了。那一串脚印比我的小。你放大看，最边上还有半个，走到栏杆底下去了。」
- **镜头与构图**：
  - **机位**：贴近湿木栈板的低视角，强化前景木板纵深与脚印尺寸对比。
  - **前景中央安全区（核心动作）**：炭黑短毛的墨墨（窄脸、琥珀金黄眼、白胡须、细长黑尾）伏身低头，将一只黑色前爪稳稳按在湿木板上，紧挨着一串**明显更小的浅色/湿润小脚印**比大小。
  - **悬念收口**：脚印沿着湿木板向画面一侧（靠近安全区边缘但仍可辨认处）延伸，末端留出**半个脚印**伸向渡口木栏杆下方，**绝不画出脚印主人或任何尾巴/身体提示**。
  - **中景地标与后景人物**：与图 01 完全一致的渡口木栏杆、同一根带白漆印的木缆桩；后景中，同一位穿深绿背心、系朱橘领巾的水獭船主正弯腰或侧身收起粗麻缆绳，视线并未注意到脚印。
- **参考图垫图**：`cats-character-v2-source.png` ＋ 已定稿的 `图 01`
- **可直接使用的英文提示词**：
  ```text
  Layered paper-craft picture book illustration, 4:3 horizontal composition, no text, no UI, no buttons, no borders, no watermark. Keep the exact same paper-craft texture, color palette, otter boatman design, weathered wooden dock railing, and wooden mooring bollard with faint white paint mark from the Scene 01 reference image. Strictly follow the top-row third cat (Momo, sleek black cat) from the cat reference sheet: narrow slender face, pointed ears, matte charcoal-black short fibrous paper fur, amber-gold eyes, thin white whiskers, slender agile body and long thin black tail. Scene: Same quiet riverside ferry dock right after rain. Low camera angle close to the damp layered wooden dock planks. In the central foreground safe zone, Momo crouches curiously and places one slender black front paw flat on the damp wooden plank right next to a neat trail of noticeably smaller wet animal footprints to compare their sizes. The size difference between Momo's black paw and the smaller footprints must be unmistakable at a glance on a small phone screen. The trail of small footprints leads across the damp boards toward the bottom of the wooden dock railing, ending with a half-footprint disappearing beneath the railing to create mystery; do NOT show or reveal who made the footprints. In the midground/background beside the same wooden railing and white-marked mooring bollard, the same walnut-brown river otter boatman (muted deep-green canvas vest, small vermilion-orange neckerchief) is busy coiling a thick hemp mooring rope. Calm muted slate-blue-grey river water behind. Keep Momo's paw, the smaller footprints, and the trailing half-footprint near the railing base within the central safe zone. Matte warm-white fibrous paper, visible thin cut-paper edges, soft contact shadows. Strictly avoid plastic highlights, glowing outlines, polymer clay look, dense particles, or text.
  ```

---

### 图 03 · 水獭第一次做客（喵村小院递小木船）

- **对应正文**：`docs/riverbend-letters.md`「水獭把小木船轻轻放在桌上。『这条我试过了，放进水盆也能浮。船头朝哪边，你来摆。』」
- **镜头与构图**：
  - **场景切换**：从雨后河湾渡口回到温暖明亮的**喵村小院**（浅暖木窗、纸艺盆栽/檐角、暖白纤维纸墙面与温润日光，依然保持深绿与朱橘的色彩呼应）。
  - **焦点动线（中央安全区）**：同一位穿深绿背心、系朱橘领巾的水獭船主站在小院木桌旁，双手/双爪正轻轻把一只**巴掌大小、手工削制的原木小木船**放到桌面上；已经归家的小橘（宽圆肚、短腿、橘白条纹）趴在桌边/站在矮凳上凑近前倾，双眼专注盯着桌上的小木船。
  - **礼物纪律（强约束）**：桌面只突出这件**手作小木船**（朋友首次做客送的熟识礼物）；**省略小木桨挂件**，避免玩家误以为两件礼物是同一次赠送。
- **参考图垫图**：`cats-character-v2-source.png` ＋ 已定稿的 `图 01` ＋ `图 02`
- **可直接使用的英文提示词**：
  ```text
  Layered paper-craft picture book illustration, 4:3 horizontal composition, no text, no UI, no buttons, no borders, no watermark. Strictly keep the exact same layered matte fibrous paper-craft style, the same orange-and-white round tabby cat Xiaoju (very plump round belly, short legs, ginger stripes, cream chest/belly/paws) from the cat reference sheet, and the exact same walnut-brown river otter boatman (same face, cream cheeks, muted deep-green canvas vest, small vermilion-orange neckerchief) from the Scene 01 and Scene 02 references. Scene: Warm sunlit Meow Village courtyard interior/porch beside a cozy wooden table (warm off-white paper walls, potted deep-green plants, wooden window frame softly visible in the background). Standing by the wooden table, the otter boatman leans gently forward and uses both warm brown paws to carefully place a palm-sized handcrafted wooden toy boat onto the tabletop as a first-visit gift. On the opposite side of the table, Xiaoju—home in the courtyard as the host—leans close over the table edge, looking intently and happily at the small wooden boat. The clear visual focus in the center safe zone is the otter's handing paws, the palm-sized handmade wooden boat on the wooden tabletop, and Xiaoju's attentive gaze. Show ONLY the small handmade wooden boat as the gift on the table; omit any wooden paddle or oar completely so there is no confusion between gifts. Matte warm-white fibrous handmade paper texture, visible thin cut-paper layers and edges, soft natural contact shadows, warm inviting afternoon light. Palette: warm off-white paper, warm natural wood, deep forest green, vermilion-orange accents. Strictly avoid plastic highlights, glowing outlines, polymer clay texture, dense particles, or text.
  ```

---

## 4. 手机来信页裁切安全区与正文/按钮排版建议（320px / 390px 宽）

来信页与来访页均采用**无字独立插画 + 外部暖白信纸排版**，图内不烘焙任何文字、边框或按钮。

### 4.1 两种常见手机展示容器的裁切与安全区核算
假设原图与无字导出图统一为 **4:3（例如 `1200 × 900`）**：

| 屏幕宽（CSS px） | 信纸内边距（左右） | 插画显示宽 | 若按 4:3 完整显示 | 若在紧凑卡位裁为 16:10（上下各裁约 12.5%） | 若在极窄卡片裁为 3:2（上下各裁约 5.6%） |
| --- | --- | --- | --- | --- | --- |
| **320 px**（小屏底线） | 左右各 `16 px` | `288 px` | `288 × 216 px`（无裁切） | `288 × 180 px`（保留垂直 `12.5%–87.5%`） | `288 × 192 px`（保留垂直 `5.6%–94.4%`） |
| **390 px**（主流机宽） | 左右各 `20 px` | `350 px` | `350 × 263 px`（无裁切） | `350 × 219 px`（保留垂直 `12.5%–87.5%`） | `350 × 233 px`（保留垂直 `5.6%–94.4%`） |

**核心动作安全区要求**（出图后逐张复核）：
- 水平方向：核心动作（图 01 推碗爪+汤碗+饭团断口+小橘视线；图 02 墨墨黑爪+小脚印尺寸差+栏杆下半个脚印；图 03 水獭递船爪+小木船+小橘视线）全部落在 `X = 15% ~ 85%` 内。
- 垂直方向：核心动作全部落在 `Y = 18% ~ 82%` 内，即使在 `16:10` 紧凑裁切下也不会切掉爪、碗、脚印或小木船。

### 4.2 正文与按钮建议位置（不压图原则）

```text
+--------------------------------------+  <- 320px / 390px 手机来信页（暖白纤维纸底）
|  [顶部标题栏：小橘的信 · 河湾第一趟]  |  <- 外部排字，深绿文字
+--------------------------------------+
|  +--------------------------------+  |
|  |                                |  |
|  |    4:3 无字纸艺插画区          |  |  <- 不叠加正文、不叠加按钮
|  |    (中央 70% 安全区放核心动作) |  |     若需纸边效果由 CSS 阴影/圆角呈现
|  |                                |  |
|  +--------------------------------+  |
|                                      |
|  正文区（暖白信纸，深绿 15~16px 正文）|  <- 紧接插画下方，行距 1.6~1.75
|  「饭团掰开，一半给船主，一半归我。   |     320px 宽约每行 16~18 字，3~5 行读完
|   他把汤碗往我这边推了推……」        |
|                                      |
|  [ 回信按钮 A（高 ≥44px，朱橘/深绿）] |  <- 底部操作区：两枚全宽或并排大按钮
|  [ 回信按钮 B（高 ≥44px）           ] |     图 03 来访页放「船头朝窗 / 船头朝院门」
+--------------------------------------+
```

- **不建议将正文或按钮压在插画底部**：三张图的底部前中景分别承载矮桌沿、湿木板脚印和木桌面，压字或压半透明渐变遮罩会直接破坏纸艺绘本的干净边际与小屏读图清晰度。
- **按钮高度**：遵照 `DESIGN.md` 第 12.2 节，触控目标高度不低于 `44 CSS px`，在 320px 宽下建议上下堆叠两枚全宽按钮，避免双列并排文字换行拥挤。
