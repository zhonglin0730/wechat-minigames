# 本地验收

[只闯关与主动互动的 42 天对照](../artifacts/quiet/试玩复核.md)包含两组 7 种玩法、手速与远行目标对照、首页和庭院截图。[留存统计说明](retention.md)区分主动操作和猫自发的结果。
[两轮打磨后的本地复核](../artifacts/review/本地复核.md)记录慢速出招、连续通关、分包和输入复测。[此前的实录与验收结果](../artifacts/keepsakes/本地复核.md) 包含连击、道具、猫屋、补星换关和包体对照。

先构建再测。浏览器脚本要用独立的本地服务，命令中的 `<试玩首页>` 可换成 `http://127.0.0.1:5190/`。

## 每次改动

### 远行篇、毕业与连胜

同关切换陪伴猫时，先消两对，再从首页成长档案换猫开局。取消换猫应能继续原盘，确认换猫才清空本盘。到达 8 级时要分开验证经验已满但训练不足、所有条件满足两种情况。团团翻身后切灯、墨墨追光时摸猫，都应保留下一步提示。

伙伴习惯或追击改动后，运行 `node --test tests/friends.test.ts tests/voyage.test.ts`。同一盘从暴走前分别换两种习惯，再试先点预告目标。核对不同落点、主动让牌、帮消比例、旧档和印记写入失败重试。浏览器从「成长档案」切换伙伴，在猫屋完成一次互动，回到成长页确认印记，刷新后再看。用 320 × 480 复查星轨仪和糯糯的星星，用减少动态效果复查团团翻身后仍能点按完成。最后从九级档案进入各猫推荐试炼，同盘完成专长、完整必杀并清盘。

1. 运行 `npm run check:levels`、`npm run check:journey` 和 `npm run check:voyage`。前三段分别覆盖 72、68、860 盘。远行篇还检查镜像去重、开局间距、八猫轮换和全部 172 枚印章的可达性。
2. 运行 `npm run check:campaign`。从空档连过 1000 关，每关读档，跨篇继续。选择转弯少、距离短的配对，不刻意选印章路线。输出的手消和帮消数量属于固定策略，不能当作玩家通关率。用 `node --test tests/voyage.test.ts` 补验旧局、漏章、超时换局、写盘失败、八猫毕业、珍藏和返回路线。
3. 浏览器用 320 × 480 打开 `/?level=147`，确认折纸提示先于金爪章，进度位置只画一项。再打开 `/?level=1000` 消一对，回到普通地址，确认原存档没变。成长档案中依次查看习惯、回忆、珍藏和成就，验证点按后能回原页。用「减少动态效果」复查珍藏，点击能看到文字，摆件保持静止。

### 续玩、连点与回忆

1. 运行 `node --test tests/campaign-product.test.ts tests/memories-product.test.ts`。同帧连点、键盘重复激活和跨帧连点各自只扣一张券，稍后仍能继续。短屏六个兑换入口互不遮挡，开关视频都可返回。同盘快速配对、提示和揭牌仍能连着点。
2. 让 `LINK_THE_CATS_URL` 指向本地 Web 构建首页，运行 `node scripts/verify-browser.mjs`。同一个浏览器上下文开两个页面，分别测试收到更新、延迟通知和先切后台。旧页不能覆盖已消牌的存档，点「读取新进度」后核对挑战号、分数、棋盘和消除数。独立试玩第 67 关不能改正式进度。
3. 第 12 关从两张铃印均已露出、暂时不通的盘面开始，清路后连起两张，铃声只触发一次，标题显示时下一对仍能消。普通和减少动态两种状态都测。第 46 关中途换猫，结算去留回忆后回到下一关。回忆属于开局的猫，陪伴猫保留玩家最新的选择。
4. 运行 `node scripts/verify-life.mjs <试玩首页>` 与 `node scripts/verify-memories.mjs <试玩首页>`。绿植阳台先点藤架，猫躲到叶片后再探头，点薄荷时脸在叶片前面。八只猫的朝向和前后遮挡另由第 1 步的画布测试覆盖。
5. 在 320 × 480 的第 140 关和 375 × 480 的第 67 关点第 40、32 张牌下沿最后一像素。只能选牌，不能进图鉴或用提示。再用炸弹瞄准角落，换到可炸位置后确认。运行 `node --test tests/dash.test.ts tests/campaign-product.test.ts`。第 100 关花花连扑时，画面从 354 × 662 切到 320 × 480、390 × 844，提示行应避开花瓣和跑动。
6. 接着用第 2 步的地址运行 `node scripts/playtest-experience.mjs`。检查第 3 关结算进猫屋再返回、第 12 关铃印状态和各章末关。报告中手消、猫咪帮消分开计数，只有按下前就被猫带走的对子可以改选。
7. 运行 `node --test tests/paws.test.ts tests/collection.test.ts tests/campaign-product.test.ts`。第 117 关五对残局分别先连小橘和糯糯，前者达到 4 次外圈、后者 3 次，两种次序都能清盘。错过后结算进入旅行册应能重玩第 117 关。已拿章再玩、普通首通、已拥有银豆、已过第 120 关四种进度要分开测。

### 微信本地发布前检查

微信开发者工具导入后，确认本地设置未过滤动态引用的游戏资源。用 `node scripts/verify-wechat-canvas.mjs` 在本机模拟微信接口，检查 22 张 PNG、JPEG 的解码尺寸、八只陪伴猫和六间猫屋。即使阻断所有图片路径，仍应能读取包内文件，画出完整背景、小橘、书法标题和按钮，再进入第一关消除一对。只出现双猫牌的简化首页不通过。见 [390 宽首页](../artifacts/wechat-canvas/fallback-home-390.png) 和 [第一关](../artifacts/wechat-canvas/fallback-game-390.png)。手机检查需使用重新编译后的新预览码。

先执行 `npm run check:types`、`npm run check:isolation` 和 `npm test`，再构建 Web 与微信包。普通预览用 `npm run build:wechat`。只启用本机存档时用 `npm run build:wechat:local-release`，本作 AppID 已内置，勿设置其他游戏的 `LINK_CATS_APP_ID`。完整广告版用 `npm run build:wechat:release`，另需 `LINK_CATS_CLOUD_ENV` 和 `LINK_CATS_AD_UNIT_ID`。缺配置时不能拿旧包代替。检查主包和分包大小，确认 `dist-wechat/WECHAT_SUBMISSION_DRAFT.md` 与本次实际服务一致。按[截图说明](../assets/promo/README.md)更新素材并在同一环境执行 `npm run check:submission`，本地检查通过不代表云端已联通。

运行 `npm run test:wechat`。第 4 关连续模拟 60 次各一分钟的后台停留，每轮返回后再继续。核对原盘和挑战号、前台累计消耗、预热后的画布创建数。配置模拟入口与实际构建复用相同压缩流程。云存档回退另可独立运行 `node --test tests/cloud-preflight.test.ts`。

用 `node scripts/verify-wechat-canvas.mjs` 检查微信构建包，用 `npm run verify:wechat-capsule` 检查首页胶囊遮挡。Web 服务启动后运行下文的启动、道具、奖励与画面检查。浏览器里要用与服务相同的可访问本机地址。浏览器若报连接超时，先核对服务端口和游戏脚本指纹，不能以历史截图代替本轮结果。

### `npm test`

自动规则、存档和产品流程测试。包含叠层揭片、旧盘迁移和深堆重排。覆盖 72 关连续结算、权益保存重试、换关取消，以及触摸和键盘输入跨过超时边界

### 慢速出招和连续闯关

用 `node scripts/check-find-pace.mjs` 跑前 140 关和远行的第 1、22、43 站，各 3.2、4.8、6、7.5 秒找一对，按固定种子浮动 35%。优先短线，不看解法，不用提示、道具或续玩。每档 200 盘，full 表示至少一次完整必杀实际消牌，solo 表示至少一次由猫独立收招，两列有重叠。单关同一起局，不可据此推断真人留存或胜率。

用 `node --test tests/rush.test.ts tests/studio.test.ts tests/cat-day.test.ts tests/landmark.test.ts` 复核自主收招、装扮、六盘营救、跨日邀请和全站路线。浏览器到猫屋点「拍照」，试戴后返回要保留原装，确认换装才扣券。微信接口模拟要检查点分享前不出图，点后仅把纪念照交给模拟接口。

运行 `node --experimental-strip-types --test tests/relay.test.ts tests/skills.test.ts tests/campaign-product.test.ts`，核对第 4 关同盘追绿角和超时的差别、第 67 关三连与断连的蓄力差异、长短屏提示，以及第 100 关花花出招的文字位置。常速平衡检查以第 4 至 140 关为样本，至少半数对局打出过实际消牌的完整必杀，其中至少九成命中两对或以上。只给分、普通帮消和补扑都不计入。这里的比例是固定种子的模拟结果，不能当作真人统计。

在游戏目录执行，浏览器脚本指向本地构建。试玩用全新浏览器上下文，不能指向玩家已有存档。

| 命令 | 检查内容 |
| --- | --- |
| `node scripts/check-cast-pace.mjs` | 16 关、每关 40 条选牌路线、每对 2.2 秒和 4.2 秒。模拟触发、实际抓牌、终结技确实消牌分别记录，最多观察前 45 手。[记录](../artifacts/rush/cast-pace.json) |
| `node scripts/check-rush-balance.mjs 732 -preflight` | 140 关 × 8 猫 × 3 档速度。相同起局和种子分别开启、关闭帮消，检查过关、目标保护和整局 25% 上限。[记录](../artifacts/rush/balance-preflight.json) |
| `node scripts/verify-rush.mjs <本地首页>` | 320、390 宽各玩完 12 关，按下前记录目标，防止把猫已消掉的旧路线算成抢牌。[记录](../artifacts/rush/local/report.json) |
| `node scripts/verify-waves.mjs <本地首页> --software --serial` | 第 67 关八猫各打两轮。核对手动选牌、末击前后差异、连击分和停表恢复。第二轮蓄力时不沿用第一轮计数，收招后「本关帮消」应等于普通攻击和终结技的累计实消对数。[记录](../artifacts/waves/127.0.0.1/report.json) |
| `node scripts/verify-local-run.mjs <本地首页>` | 320 × 568 从空存档连续通关，不用道具与提示。第 4、25、38、52、67、69、73、84、120、140 关重新载入并核对原盘。[记录](../artifacts/local-run/report.json) |
| `node scripts/capture-review.mjs <本地首页>` | 更新 12 张展示图，三种尺寸核验第 4 关自主必杀消两对、第 8.4 秒手消不重复收招、剩两对超时、原盘续玩、第二次超时、取消与确认重开。使用隔离进度进入图鉴、成长、猫屋、远行、心愿单和营救。[记录](../artifacts/review/report.json) |

### 六章挑战与护连爪

用 `node --test tests/companion.test.ts tests/campaign-product.test.ts` 复跑第 4 和 140 关。团团连挡两次后翻身时应能接上改选的猫牌。在第 140 关第二轮暴走后改变找牌间隔，糯糯应分别显示「糯糯补扑 · 消掉 1 对」与「星阵共鸣 · 消掉 3 对」，两种情况都能在动作中连上 19、46。再运行 `node scripts/verify-scenes.mjs <本地首页>` 核对团团动作图层与下一手。

先运行 `node --test tests/chapters.test.ts` 和 `node scripts/check-chapters.mjs`。18 关每关 12 个种子，分别按随机和优先追目标两种方式打完，核对奖励、读档、清盘与星级外的独立计分。生成 [routes.json](../artifacts/chapters/routes.json) 后，在本地构建页面运行 `node scripts/verify-chapters.mjs <本地首页>`。320 宽点击全部 18 条路线，390 和桌面各复查六个代表关。第 4 关从唯一可连的一对起，停手等满八秒，暂停恢复，再等六秒接到八连。见[画面与分数记录](../artifacts/chapters/browser.json)。

检查收尾时，320 宽轮换八猫，每关完成挑战后再连四对，扣除猫咪帮消，核对手消数、按钮位置和选中状态。390 宽保留完成后 320、520、850、1180、1650 和 2050 毫秒的画布帧。第 10、14、26、38、52、63 关另找完成挑战恰好开启暴走的路线，320 宽接一对后暂停恢复，390 宽接着打到结算。时间由脚本控制，不能用来推算手机输入延迟。Chrome 连续截图超时时可在命令末尾加 `--software`，改用软件绘制。另在每章第一条路线完成时确认同一画面只报一次 +300，紧接着选第一张，把窗口从 320 × 568 缩到 320 × 500，保留原选择，按新坐标点第二张。还原尺寸后按钮位置不变，见 [第 63 关短屏](../artifacts/chapters/63-height-500-320.png)。

另跑 `node scripts/check-rush-balance.mjs 732 -craft`，比较同关、同猫、同速度开关暴走的手消数，核对护连只补未实际帮消的轮次。`node scripts/verify-local-run.mjs <本地首页>` 从空档通关时按简单路线清盘，逐关记下挑战完成情况，不能将它当成刻意追目标的成功率。

章节挑战和翻牌接力能同一手得分。用消牌前后露出的牌位独立核算每一棒，再加普通连击分和一次章节奖励。第 10 关按 `routes.json` 前三手应得 1200 分，其中普通连击 600 分、接力 100 和 200 分、章节挑战 300 分。画面要单独报出挑战的 300 分。

第 10 关另走一条先揭完右边的路线，复核 `10-right-clear` 的画布文字和读屏内容都转为「右边已揭完，接着清盘」。第 63 关用两盘都只差斜星的残局对照。剩下的同款达不到跨度时停止催促，仍有一张斜星牌被压着时保留目标。

### `node scripts/verify-feel.mjs <本地首页>`

先跑 `node --experimental-strip-types --test tests/relay.test.ts tests/campaign-product.test.ts`。核对第 4 关连续揭牌教学、接力分与回忆各占一行，第 6 关重排保留已得分，第 25 关同款清除收尾不发章，静音减动态保留角标和得分。第 123 关同起点分两路，并检查 5 秒边界、坏档和旧档。

浏览器在 320、390 和桌面宽度从第 123 关开局连六对。第一次揭牌后点 4，要能读到接力加 100 分。六手得分依次为 100、400、900、1600、2400、3300，其中接力共 1200 分。等连击消失后角标归零，得分不回退。查看 `relay-1` 和 `relay-5` 截图与 `checks.json` 中的 `relays`。第 4 关结算的三张小像应与最后三次手消的猫种顺序相同。

第 1 关分两盘。第一盘等小橘自己帮消。第二盘消掉 6、7 后，趁小橘瞄准 3、4 时点提示。检查虚线收起后 3、4 的金边还在，0、2 出现爪印，重新预警 320 毫秒才抓走 0、2。手消 3、4 后必须接上第二连。连续截图见 `hint-line`、`hint-reaim`、`hint-strike`。

第 2 关用 320 和 390 两种宽度先消 5、18 和 1、6。小橘抓走一对后，亲手再连两对，检查小招实消一对、场上还剩四对。在小招开始 155 毫秒时点下一对的第一张，第二张点完要记为第五连。对应截图为 `lesson-pounce`、`lesson-finish`、`lesson-follow`。另跑 `node --test tests/rush.test.ts` 核对四格猫爪的暂停档仍能继续。

第 7 关从同一张小橘分别揭两张和四张，检查单次揭牌数与阳光提示。第 11 关在拆盖和配对之间分别检查进度，顺序为 0、1、1、2。对照 320、390 和桌面截图，确认开局两枚月牙可见。另用 `capture-review.mjs` 确认第 4 关暴走结束 0.2 秒后显示补扑机会，0.4 秒时接上第二对，手消与帮消分别入账，计时继续。

Chrome 下用第 140 关连续触控 12 对，记录抬起事件到下一帧画布绘制后的耗时。四倍 CPU 减速，24 次均低于 100 毫秒才通过。计时不包含硬件触控和屏幕扫描。加 `--input-only` 单测输入并单独保存结果，不覆盖原有对照样本。

另开 390 × 844、两倍像素比的触屏页，模拟 30 帧、一次长停顿和短暂掉帧，检查画布仍宽 780 像素。按住第 140 关首张牌，再连续送入 14 帧 80 毫秒间隔。画布减为 488 像素宽时，页面尺寸与牌的命中范围应不变，松手仍选中原牌，点下一张要能连消。将窗口改为 360 × 740 后检查画布回到 720 像素宽且已消牌不回退。结果见 `checks.json` 的 `density`。此项只验证切换逻辑，不作为真机帧率数据。

另用可控时钟截取第 4 关揭牌、三连、六连、十连和结算画面，覆盖 320、390 和桌面，并检查第 67、140 关满盘。390 宽时分别对照三连第 24、80、136 毫秒，六连第 24、80、152 毫秒和十连第 24、130、290 毫秒。小屏结算中点击下一关必须立即生效。截图与计时见[本地结果](../artifacts/feel/checks.json)。

要核对第 4 关音画，运行 `node artifacts/feel/record.mjs http://127.0.0.1:5238/`，端口按实际服务替换。只录本地游戏画布和合成音效，不含麦克风与背景音乐。录制音轨保留静音输入，避免音符间的空白被跳过。回放时检查整段时长、32 次抬手和相应的音频波形，详见[录制记录](../artifacts/feel/a1-playback.json)。设备扬声器和屏幕延迟另验。

### `node scripts/verify-keepsakes.mjs <本地首页>`

用独立 Chrome 会话核对首页预告、带星级与无记录的选关、图鉴、设置、减动通关。320、390 宽用触摸，桌面用鼠标。第 9、140 关消掉一对后点补星，核对提示里的当前关号和目标关号，取消后保留原盘。旧关重玩回首页不提示新奖励。用三枚爪印分别接六只寻访猫，再点猫只回放姿势，仍可直接进屋。第 4、20 关结算重复摸猫也不再发奖。

第 25 关在相同开局分别试两件道具，拍下预览和确认后 17、90、180、330、780 毫秒的画面。核对实际清牌数和两件道具共用机会。另开 320 宽的相同局面，在道具动画刚开始时连点下一对，核对选中牌、实际消牌数和配对次数。第 4、20 关另拍到结算后 2100 毫秒。可控时钟只用于复验动作和画面，触控耗时以 `verify-feel` 的实时时钟为准。见[截图清单与构建指纹](../artifacts/keepsakes/verification.json)。

### `npm run check:types`、`npm run check:isolation`

类型及跨游戏隔离

### `npm run build:wechat`

主包预算 256 KiB，纸艺与配乐分包各 2 MiB，任一超限构建都会失败。[最新包体](../artifacts/bootstrap/package-wechat.json)

### `npm run test:wechat`

构建后执行，覆盖分包素材一致性、配乐迟到、加载重试、音效、广告、切后台补传与云存档冲突。[结果](../artifacts/bootstrap/wechat-checks.json)

### `node scripts/verify-video.mjs <本地首页>`

脚本在独立 Chrome 会话里拦截本机游戏脚本，仅给这次测试构建注入微信广告适配器和可控的模拟平台。三种尺寸各点按六条路径，检查撤回加载、关闭、无填充应急、续玩完播、新猫和重复猫。另用第 120 关进度，无视频切换六处花灯并刷新。[模拟回调与截图清单](../artifacts/rewards/checks.json)

`state().videos` 只在本次运行内计数，按续玩和寻访分开。按钮从不可用变为可用记一次 offered，点击记 requested，实际展示记 shown，播放前撤回记 aborted，中途关闭或播放结果缺失记 cancelled，未能展示记 unavailable，明确完播记 completed。存档成功后才记 granted。它们不写入玩家存档，也不上传。固定脚本只检验各路径次数能否对上。

`node --test tests/video.test.ts tests/campaign-product.test.ts` 检查加载及关闭回调丢失、迟到的预约、按下时尚未结束的冷却、存盘失败与重试。`node scripts/check-video-balance.mjs` 按同一天连续过关、每次开放马上只用券寻访、从不兑换的规则，枚举各轮重复次数。检查每个节点都能接到新猫。[用券上下界](../artifacts/rewards/balance.json)

### `node scripts/verify-wechat-canvas.mjs`

用 Chrome 加载微信构建包。模拟分包进度、断线重试、点按首对、切后台和第 140 关道具。检查两种屏幕下提示与托盘的间距。[模拟记录](../artifacts/wechat-canvas/checks.json)

第 52 关先泡好回甘茶，再趁猫咪动作还在播放时连 9、72 揭出 48，接 48、53。连续五手不能漏点，末手总分 4800，接力累计依次为 0、100、300、600、900 分。核对两种屏幕的 `relayPoints` 和 `relay` 截图。

### `npm run verify:wechat-capsule`

模拟微信右上角菜单，检查首页按钮有没有被挡住。

## 关卡和进度

### `node scripts/verify-local-run.mjs <本地首页>`

默认优先找短路线。另加 `--paced` 可在 390 × 844 下从新档再跑一轮，按固定种子改变找牌速度，遇到章节挑战优先追目标。每手模拟找牌 1.15 至 4.25 秒，两次触摸相隔 140 至 319 毫秒，暴走中拆成多帧推进。两轮都用浏览器触控事件，不跳关，不用道具或提示。模拟时钟只能检验输入和游戏规则，不能推算真人通关时长。[变速逐关记录](../artifacts/local-paced/report.json)

用 `node scripts/verify-local-run.mjs <本地首页> --relay` 从新档按相同节奏优先追绿角。每次显示接力时从当前合法路线里选一条带新牌的路，独立数连续几棒，逐手核对 100、200、300 分和封顶。暂停再进要保留已赚分数并清掉旧角标。查看 [追绿角逐关记录](../artifacts/local-relay/report.json) 中的接力次数 `links`、得分 `points` 和最长连续棒数 `longest`。

在 320 × 568 的独立 Chrome 会话里，从空档依次玩到 140 关。中途回屋、用券和刷新续局。检查 140 条记录各通关一次、12 次旅行册入口、八猫合照、24 段回忆和六间房的换景选择。第 84 关换猫，第 120 关挂上花灯，第 140 关换外观，刷新后重看烟花并核对存档。[逐关记录](../artifacts/local-run/report.json)

首通检查初遇篇 24 件新摆件的画面入口。第 3、6、9、12、18、24 关分别点图进屋，检查拉窗帘、闻花、睡篮、风铃、剪纸花和台灯。第 3 关当场记录「第一束光」，第 4 关不再要求重复操作。`tests/campaign-product.test.ts` 另查 320、360、390 宽和桌面尺寸下猫与摆件能否分别点击。

### `npm run test:puzzles -- <本地首页>`

构建 Web 后，用独立 Chrome 在三种尺寸检查机关提示、纸袋遮挡、解锁反馈和道具预览。按清盘路线触控 16 关，另用公开的猫名和翻袋记忆走完 4 个纸袋关。最后核对第 46 关新旧进度刷新续局。[截图和记录](../artifacts/puzzles/report.json)

`node --test tests/puzzles.test.ts` 检查机关条件、解锁时点、道具、重排及再访篇压缩还原。用 `node scripts/check-puzzles.mjs` 对比原盘、加机关后任选、优先拆标记。每关每种走法抽样 80 次，首次无路即止。[走法对照](../artifacts/puzzles/strategies.json)

### `node scripts/check-pace.mjs`

把上一版的 140 盘和现行版按同一批独立种子配对比较。每关 40 次随机走法遇到第一次无解就记录，未换牌且无新增机关的关共用结果。另用短线、目标优先两种走法分别清完找物和外圈挑战，核对规划目标是否有收益。[随机对照](../artifacts/feel/holdout.json) · [金爪章路线](../artifacts/feel/verified-routes.json)

### `npm run check:levels`

检查 72 关单盘的清盘顺序和种子抽样。逐关牌量、遮挡、开局外露张数和死局重排结果见[关卡报告](../artifacts/offset/level-metrics.json)。

### `npm run check:journey`

检查 68 个再访新盘、独立随机策略及目标、连排和重排率，见 [再访篇报告](../artifacts/journey/level-metrics.json)。

### `node scripts/verify-stage-goals.mjs <试玩首页>`

点按第 35、50、67 关，检查三种目标和炸弹拆星上限。按模拟时钟给猫咪留出手时间，每次落指前按当前牌盘找可连的牌。核对第一张点中后同款仍在，第二张点中后手消数只加一。第 67 关还要比较使用炸弹和不用炸弹两种路线。

用 `node --test tests/campaign-product.test.ts tests/paws.test.ts` 复演第 67 关余 18 张的残局。核对点中普通同款、路线被堵、重排、选中星牌与收齐后的文案。第 11 关分别配 30、58 和 56、58，核对同一只月牙猫露出时「能连」与「让路」的区别。第 50 关连三对后先点 15，再点 38 收茶笺。后两关的画面由 `verify-feel.mjs` 保存为 `nap-route` 与 `tea-route`。金爪章按完成动作后的张数验收，覆盖第 132 关的 20 张门槛。

### `node scripts/verify-journey.mjs <试玩首页>`

三尺寸再访入口、第 84 关两种走法、新猫开放与结算寻访往返、道具冷恢复、追星和隔离试玩；输出 `artifacts/journey-browser/`。

### `node scripts/verify-browser.mjs --growth-only`

手机尺寸点按通关第 20、40、60 关，核对花花赠送、寻访门槛和用券结果。

### `node scripts/verify-board-tools.mjs <试玩首页>`

三种尺寸实际点按道具，核对预览、取消、消除、共用次数和刷新续局。

## 猫屋和美术

### 首页待机与旅行册构图

执行 `node --test tests/feel.test.ts tests/campaign-product.test.ts`。检查摸猫打断待机、减动静止、六页裁切等比且不串格，以及缩成 320 × 320 后换猫和挂灯仍可操作。画布模拟只能检查绘制参数和状态。

本地打开 `/?preview=roster`，观察小橘耳动、甩尾和第一次哈欠，摸猫后开减动。打开 `/?preview=album`，在 320 × 568 与 390 × 844 挂灯翻遍六页，核对第一章风铃、第三章落地灯、第四章吊兰和第六章月牙，换猫后切换方窗再回竖屏。两个入口都使用独立内存档。

用 `node scripts/pack-room-art.mjs --prints` 只重建两张旅行册图集和清单。用 `node scripts/export-promo.mjs` 从原画和首页题字输出四份宣传素材至 `assets/promo/`。两条命令需本机 Chrome，导出素材不进运行包。

### `npm run test:scenes -- <本地首页>`

三种尺寸核对六张底图、24 个摆件入口、落座后的猫头与篮沿、减少动态和隔离存档。在两种手机尺寸各用八只猫，点按首页与猫屋，再用局内触控触发对应动作。脚本固定动画时间来取中间帧，对照图集的实际切块与提示、道具使用记录。另用连续闯关与性能脚本测真实时钟。见 [截图索引与结果](../artifacts/scenes/report.json) 和 [原画说明](../concepts/production-v1/rooms-a1/原画说明.md)。

### `node scripts/verify-life.mjs <试玩首页>`

在三种尺寸点按全部摆件、八猫合照和声音开关。核对四首配乐、第 67 关金爪章、回屋追星和取消换猫。见 [结果](../artifacts/life/review.json)。

### `node scripts/verify-travel.mjs <本地首页>`

用独立测试档点完第 12、72、84、140 关最后一对。终局检查 320 × 568、390 × 844、1440 × 900，另测减少动态。核对翻页、换猫、换外观与锁定门槛、刷新、补章、重看烟花、回屋，以及两个预览地址不写入正常进度。[截图和断言](../artifacts/travel/report.json)

`node --test tests/collection.test.ts tests/packed-catalog.test.ts` 另验写入失败重试、换关保护、七张关卡表实际压缩和历史内容签名。

### `node scripts/verify-memories.mjs <试玩首页>`

三尺寸检查迎新、带猫通关、回屋保存与回看，覆盖换猫、旧进行中档、刷新、静音和减少动态。两种手机尺寸额外检查六间房的独立换景与八块窝垫。见 [本地报告](../artifacts/memories/local.json)。

### `node scripts/verify-room-rewards.mjs <试玩首页>`

检查第 9 关花花预告、风铃与台灯、[第 50 关茶笺](../artifacts/room-rewards/tea-note-320.png)和[第 51 关杯垫](../artifacts/room-rewards/coaster-51-320.png)。覆盖三个尺寸、旧档、静音和减少动态。第 12 关 320 宽给存档预置今天过了第 11 关。核对画面、读屏和回屋后重载都增加两张券，其他尺寸未叠加时各一张。

### `node scripts/verify-room-props.mjs <试玩首页>`

核对第 2 至 6 章 20 个精确图集切块的等比绘制，点按笔筒与睡篮，留存第 1 关提示和第 25 关炸弹前后画面。[验收记录](../artifacts/ltc-004/checks.json)

## 操作与性能

### `node scripts/verify-web-startup.mjs <试玩首页>`

查 `early-home-320.png` 与 `play-before-room-art-320.png`。只放行头像和纸张纹理，首页应先画两张金线相连的立体猫牌。其余图片仍被拦住时能从「开始游戏」进入第一关并消一对。用 `tests/campaign-product.test.ts` 中的「首页原画」用例核对切换原画前后的花色和按钮位置，按下到松手之间到图也不应丢掉点击。

模拟启动延迟和断线。检查必要图片重试、过期回调失效，以及屋顶摆件在网络恢复、自动或手动重试后重新可点。额外模拟浏览器缺少位图接口、拒绝解码和解码超时，检查普通图片能接手，迟到的位图已释放。[恢复画面](../artifacts/web-startup/restored-props-320.png)

### `npm run test:browser`

三种尺寸实点前三关、满盘、存档恢复与拒写。第 69 关还会检查消牌后其他按钮保留，桌面键盘焦点落到可选猫牌上。[记录与截图](../artifacts/campaign/browser-checks.json)

### `node scripts/measure-runtime.mjs <试玩首页> --trace`

桌面 Chrome 四倍 CPU 减速，记录首页、两类棋盘连消 12 对、点灯、客厅和屋顶摸猫、切换极光、旅行册翻页换猫、放烟花、选关、图鉴和设置时的帧间隔与按钮增删数。省略 `--trace` 可单测帧间隔，真机表现另验。

单测选关用 `node scripts/measure-runtime.mjs <本地首页> --levels`。五轮各开独立会话，从第一章连续翻到第六章，逐轮核对最慢一帧与超过 50 毫秒的帧数，见[翻章记录](../artifacts/runtime/levels-local.json)。定位卡顿可加 `--trace`，只录一轮，轨迹单独保存在 `artifacts/runtime/`。

### `node scripts/playtest-experience.mjs`

320 小屏按较短路线连牌，清 11 个代表关卡并记录重排、风铃与猫屋往返。可用 `--levels=5-7,9-11` 复玩指定关卡。[试玩问题和复验](../artifacts/experience-review/试玩问题与复测.md) · [剩余 61 关与节奏校准](../artifacts/experience-review/全关复玩与节奏校准.md)

浏览器检查要求先启动本地服务。若用 5191 端口，先设 `$env:LINK_THE_CATS_URL='http://127.0.0.1:5191/'`。测试在独立浏览器上下文运行。

## 待真人验证

- 静音玩前三关，观察第一次连错后如何改选，第三关能否独立找到外圈路线。
- 记录中后期找牌用时、提示和超时位置。排除暂停和后台时间，再对照 4—6 分钟目标。
