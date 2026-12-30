# 交接

## 主线的开路和留格

- 看“通关最少要几格”用 `node scripts/report-mainline-difficulty.mjs` 输出的顶层 `minimumSlots`。穷举每条可通关路径，占格包含打包前的第三卷，双卷夹优先算可立刻成包的一端。`rounds[0].minPeak` 保留旧诊断口径，小盘只看动作结束后的架子，超过 21 卷又只抽样，都会与实盘有差异。第 15、19 关实玩分别用五格、四格就能通。用 `tests/campaign-rounds.test.ts` 将百关穷举值与实盘逐卷搜索、关卡目标三者交叉核对。
- 原三种策略逐关变难时，习惯快满才找第三卷的玩家仍可能遇到明显回落。运行 `node scripts/report-mainline-difficulty.mjs` 对照 `lateReserve`（临满留格）与 `earlyReserve`（提前留格）。按正式取卷规则算整夹和成包，预判前过滤仍被牛皮纸包住或卷头完全不可见的目标，禁止用求解结果给策略选路。数据是七格无辅助、同分等概率的模拟，不能当作真人通过率。
- `npm test -- reserve-strategies.test.ts` 检查两类需复看的关卡。凑色不足 50% 而临满留格至少 90%，或临满留格比上一关高至少 25 个百分点。两者是排查阈值。现有例外按原因分别记录，修完一关就移除对应例外。调盘时要看真正改变后续选择的那一步，只多收一包也可能让临满留格通过率完全不变。

- 只看凑色清盘率会漏掉一种问题。前面一步已决定输赢，后面十几步随便点都能过。运行 `node scripts/report-mainline-difficulty.mjs` 同时看两个值。按凑色成功的路线加权，`matchingForkSteps` 统计有可解和无解两种合法选择的步数，连续几步可能属于同一次判断。`matchingSafeTail` 统计随便怎么点都能过的末尾步数。两项都是模型结果。
- 第 5–8 关在 5/7 时都要能看清压纸和下方可收的第三卷。第 6 关两条绿纸的作用不同，第 7 关一条竖纸能放开两色，第 8 关可分别从两头开包。第 8 关先收黄包后错取紫纸要能退回两步，避免放开另一条橘纸提前打包而锁死撤回。运行 `npm test -- early-crossings.test.ts campaign-rounds.test.ts main-tray.test.ts`。
- 第 7、12、15、95 关新局使用第 5 版。首章第 10、11、17、19 关仍用第 4 版，第 2、3、5、6、8、9、13、14、16、18、20 关仍用第 3 版。续局按开盘版本恢复配色、交叠和卷头朝向。历史盘面共用的生成逻辑不能直接改。
- 第 7、12、15 关保留省格解，另有先攒三对再依次收走的走法。用 `tests/early-crossings.test.ts` 检查同一盘从四格到五、六、四、二、零格，三包收完至少还有六次可卷。五个关键卷头在选择前都要露出八成以上，露出不等于已经能取。不能靠最后三包必然清盘来验证中途选择。
- 第 7 关原来的首包引导会在停手后指出一条成包纸，玩家照着点就看不到留格的选择。现在等纸落架，只在同时可打包、可再凑一对且能留出打包格时才问。首包前用 `9、20、19、23、21` 到五格，取 22 直接收米白，改取 24 可再攒蓝对，接着取 `8、22、11` 依次收三包。三对已齐时不再只标一对。第 15 关停手只提醒有压纸，具体卷头留给玩家。回归在 `tests/main-tray.test.ts`，另核对主动问猫仍能提供提示。
- 第 7 关先收蓝包也能通关。实玩在第 14 手先凑紫对后才失去七格解，当时黄纸两端各压一卷，需要为两张压纸和黄纸共留三格。用 `tests/early-crossings.test.ts` 复核两种开路顺序和三步回退。回退要还原纸架顺序、包数、分数和连击，保留本盘实际占格峰值。实录见 `artifacts/paper-v1/paper-touch-dec12/finaltake/film/7-rewind.mp4`。
- 第 10 关的两条米白在 3/7 时就决定后路。第 11 关的两处米白都能起手，第 12 关的紫包和蓝包可以交换次序。验收要覆盖走错后退回原选择，以及另一条路从 6/7 连收至 2/7。策略同分时还应分别试先短和先长，一次固定顺序的结果不能代表玩家通过率。
- 第 17、19 关的两条开路纸如果只压到下层一角，求解正确，画面却像能直接卷。验收时同时检查关键卷头露出超过八成、卷心能点中、每一处交叠面积超过两纸宽度乘积的八成。第 17 关要能从两侧接绿包，第 19 关可连收三包清空六格。
- 百关穷举要定期让出事件循环。连续同步执行可能导致 Vitest 的 `onTaskUpdate` 回传超时，即使所有断言通过也会异常退出。保留关卡间的异步让步，验收同时检查退出码和未处理错误。

### 夹子盘

- 第 24、28、30、45、58、60、67、80、95 关从第 3 版起调整取夹顺序。夹子画在最上层，纸条本身仍可能遮住卷头。开局检查两端露出超过八成，走到分叉时再检查被压的目标卷头与交叠面积。只翻转卷头也可能影响按可见颜色计算的留格概率。
- 第 95 关只整理了构图。第 5 版与第 3 版的 60 条纸逐对比较，1,770 对遮挡关系、卷向和颜色都要一致。用 `tests/campaign-rounds.test.ts` 验证至少 44 个卷头露出超过 95%，其中包括两枚夹子的四端。
- 用 `npm test -- chapter-clips.test.ts campaign-rounds.test.ts main-tray.test.ts` 检查两端点按、满架后回退和新旧盘回放。同色夹恰好能打包时，先卷的那端随包离架，剩下的卷号会不同。两种点击要比较架上各色数量、已移除的纸、包数和分数。存档仍按实际点击顺序记录。
- 重新排盘时用七格求解重新核对最低占格数。第 24、30 关旧盘可挑战六格，新盘最低七格。旧挑战续玩保留目标，主动重开使用新版盘面，不能再沿用过低的目标。第 6 关保留为临满留格练习。

## 主线满架恢复与手作反馈

- 第 95 关的细纸最容易看见靛蓝四角星的尖角穿出卷边。绘制时闭合星形路径，仅给该图案的阴影和高光设置圆接，避免缩小所有色标。用 `tests/motion.test.ts` 复查，并看窄屏实际卷口。密盘的离屏底图只保留连续静止的纸，揭开封套、抽走底层或变更画布尺寸后都要检查残影。

- 游玩页第八格信封由纸架绘制，按下和松手都通过 `controlAt` 命中原「加一格」按钮。保留确认和广告条件，已扩格、弹窗或相邻格不触发。回归见 `tests/main-tray.test.ts` 的短屏和长屏触控用例。
- 第 19 关节奏试玩用 `node scripts/build-standalone.mjs --lift-preview 19 artifacts/paper-v1/rhythm-dec13/play.html`，沿用正式盘面。两次有效点击间隔超过 480ms、误点压纸或暂停时重起乐句，整夹只起一拍。只加快入架后的扎带演出，分数、容量和连收规则不跟速度走。对照快慢收蓝绿黄，检查猫爪和纸包不遮撤回按钮。
- 连击按成功卷纸计，连收按实际连续成包计。扎带用连击音阶会在首包前封顶，直接读最终纸架又会让连点时的格数提前归零。写档成功后按入架顺序记连收，常规动态按各包扎带时刻更新，减少动态时整夹合并音效。第 19 关从六格连续收蓝、绿、黄，检查 6→4→2→0 和三次升音。第 38 关另验整夹两包，见 `tests/main-tray.test.ts` 和 `tests/bundle-pile.test.ts`。

- 能放下纸时，即使已无法清盘也不停表。只剩一格且能卷的全是装不下的双卷时才提前按放不下处理。整盘无解时仍可能先凑一包。仅在剩一两格时按真实取卷规则检查能否成包，整夹要先收能凑包的一端。第 44 关先卷 20、21 后，卷 19 满架，卷 32 仍能成包，不能笼统说「凑不成包」。
- 放不下时沿撤回链找最近的可解位置，整夹算一步，不能越过打包或打乱。「看刚才」按这个位置还原盘面和纸架，只圈出当时实际拿走的纸。回看停表，不接受取卷、不改存档。确认退回才逐步记撤回事件，整次只校验一次辅助资格、保存一次。退回后去掉虚线，下一次取卷前不自动指出解法。
- 第 4 关 5/7 时先取 9、7 会满架，退两步再取 7、6 能开出绿卷并回到 4/7。第 14 关覆盖不能跨包撤回，第 26 关覆盖整夹撤回。运行 `npm test -- main-tray.test.ts early-crossings.test.ts clip.test.ts`。
- 局内开路反馈与每日耗卷数等纸包扎好才出现。后四章的工序按房间和摆件槽位取文案，主线首通结算与招募券并排时用紧凑进度条。换摆件顺序时同步核对 `paperWorkSteps`，用第 8、20、100 关复核双卡和点击范围。

小屋首次摆件提示曾在微信真机上超出纸签。纸签按当前 Canvas 字体测量整句再加左右内边距，避免固定宽度依赖单个平台的中文字体。复核时从第 5 关结算进入小屋，直接打开小屋首页不会出现这句提示。

## 解压顺势连收 · A/B 单盘验证（独立目录 · 零破坏主线）

- 自动交接状态：已验收（独立 A/B 试玩已通过技术与视觉复核，待真人盲测反馈）
- **试玩与复验**　双击[单盘试玩](artifacts/paper-v1/auto-chain-ab/play.html)，顶部 A、B 可重开同一盘。两位试玩者可分别先开 `?variant=a` 和 `?variant=b`，让各自先试一次，再交换。观察第一次连收后能否自己解释原因、中段是否主动蓄对，以及结算后是否自行重玩。首次体验前请勿展示求解路线或演示录像。
- **规则证据**　[七格求解报告](artifacts/paper-v1/auto-chain-ab/solver-report.json)记录了同一盘 24 卷、8 包的两条最短解，A 手点 24 次，B 手点 16 次。B 的两层连锁已从真实交叉关系复现。一次取纸可以同时释放多个卷头，纸签按该手实际收好的包数计数。运行游戏目录下的 `node artifacts/paper-v1/auto-chain-ab/verify.mjs` 可复核。
- **运行实拍**　[390×844 有声整盘](artifacts/paper-v1/auto-chain-ab/play-390.mp4)、[320×568 双连收](artifacts/paper-v1/auto-chain-ab/04-chain-x2-320.png)及[六组浏览器验证](artifacts/paper-v1/auto-chain-ab/browser-check.json)。录屏来自 Chrome 手机视口。重做时先运行同目录的 `pack.mjs` 打包网页，再运行 `capture.mjs` 抓图录屏；验证记录里的 SHA-256 对应实拍的 `play.html`。
- **Gemini 复核结论（2026-12-03）**：已逐帧核对 `01-primed-390.png`、`02-held-390.png`、`03-spring-390.png`、`04-chain-x2-{390,320}.png`、`04-last-chain-x3-390.png`、`05-result-{390,320}.png`、`desktop-1440.png` 与 `solver-report.json`、`browser-check.json`：
  - 蓄能呼吸微光、按住压纸呼应、`70ms` 弹起（`springMs: 70`）与 `顺势连收!` / `连收 ×2!` / `连收 ×3!` 纸签及小橘接包在 390×844 / 320×568 / 1440×900 均清晰无裁切。
  - 全状态空间求解与 6 组浏览器回归全过（0 报错、0 外链、`reducedMotion` 降级为 `springMs: 0`、按住撤回与连收中重开均稳定，`play-390.mp4` 音频峰值 `0.2416`）。
  - 非阻塞备注：本独立试玩的第 8 格仍沿用旧绿信封图标（主线已换暖木 `+1` 隔板），不影响 A/B 玩法盲测，无需返工；若盲测通过并合入主线，沿用主线架子样式即可。
- **背景与定案（2026-12-01）**：上一轮「掀板揭画 + 固定拉链」切片实玩偏干、像预设脚本；经结合 Codex 对标《Knit Out》与《Pixel Flow!》的核心洞察，确立以**「解压顺势连收」**做 1 盘 A/B 盲测（同一盘正式纸艺画面，对比 A 普通收卷 vs B 解压顺势连收），验证玩家是否会主动在 7 格架里“蓄对做局”。
- **完整规格书**：请直接按 [concepts-cats/paper/auto-chain-ab/SPEC.md](concepts-cats/paper/auto-chain-ab/SPEC.md) 实现，核心要点如下：
  1. **严格隔离**：产物全部落在 `artifacts/paper-v1/auto-chain-ab/`（单文件可玩 `play.html` 支持 `?variant=a` / `?variant=b` 与页内切换 + `solver-report.json` + `verify.mjs` + 手机实拍），**不修改 `src/` 主线代码、`dist-wechat/` 与正式存档**。
  2. **核心规则（B 版）**：玩家抽走压纸后，刚被解放的新卷若与架上已有 2 卷同色（净释放 2 格、零副作用），则自动弹起疾卷凑三成包；**支持连环触发（`顺势 ×2 / ×3`）**，其他被解放的异色卷留在桌上仍由玩家决定。
  3. **三项必做手感细节**：① 架上已有 2 卷且桌面同色卷只差 1 条压纸时，该卷头泛呼吸微光，按住压纸时同步轻颤呼应（点前蓄能预期）；② 触发时先做 `70ms` 弹簧弹起再比普通卷快 25% 疾卷成包，音效升阶叠清脆高音 + 纸屑微震 + `顺势连收！` / `连收 ×2！` 轻纸签；③ 兼容 `reducedMotion`。
  4. **单盘结构与验收**：24–30 卷正式纸艺斜交盘面，A/B 两版均 100% 七格无辅助可解；前 5 步提供一眼看懂的首处顺势机会，中段提供不提示的二次自主做局与 `×2` 机会；回传 `play.html`、`solver-report.json` 与 390×844 / 320×568 关键帧实拍供复验与真人盲测。

## 正式版可玩性复核

- 主线改盘时同时看相邻关难度和连续盘型。第 32、47、91 关分别以斜阶、菱形交编、三簇纸堆切开重复段。新局记录盘面版本，旧局用原布局和配色重放。第 32 关验收看架上五卷时两种合法点法能否走出不同结果。卷头、成包和剩余容量必须在手机上都能看清。
- 第 72 关用相同点击顺序做改前、改后复验。六条成功路线中，原来最后 17–20 下任意合法点法都能赢，改后是 5–8 下。收尾要测多条路线，同时比较成功凑色路线的加权分布。只看开盘通关率会漏掉这个问题。[第 72 关收尾记录](artifacts/paper-v1/playability-pass/mainline-72-tail.json)
- [正式百关报告](artifacts/paper-v1/playability-pass/mainline-after.json)给每关选一条可解路线，统计从哪一步起任意合法点法都能赢。这组路线里还有 17 关末尾至少 10 次点击都稳过，第 38、54 关各 14 次。和玩家讨论重复感时应让他们实际玩到收尾。
- 屋顶每个部件沿用实际压叠规则。旧局按存档中记录的分界重放旧操作，从下一手起使用新规则。调整部件配色只影响新开的盘。专项回归在 `tests/rooftop-crafts.test.ts`，覆盖六盘七格解、同色开路选择和旧局打乱后的冷恢复。
- 架满前提醒剩余容量。普通关让玩家自己判断哪一对能接上，首包教学、求助和满架打乱后的救场按各自时机显示。飞入架、捆扎的文字只在首次学收第一包时出现。
- 每日入口按真实进度显示待贴叶片、待摆作品、续盘或今日巧卷。风车摆好后，当日达标回首页先看近七天记录，玩家可主动重卷，隔天直接开新盘。招募池仍有可抽猫时才在每日结算显示券入口，券余额继续保存在招募页。屋顶两件都做好并摆上后，首页主按钮直接进入每日，旁边可回手作桌，有未完主线时优先续主线。
- 招募开放前的预告从首通奖励配置读取关数和张数。第 8 关实际发 1 张券，锁池页此前写成 3 张，容易让玩家误以为少领了两张。正式网页和微信仅在视频招募可用时展示这个入口。
- 风车日题 v5 用 28 副布局轮换三轮，每轮重排同色组合、改考首包、两包或留格。改题先跑 `tests/windmill-rotation.test.ts`，每盘须存在七格无辅助达标路线、清盘却错过目标的路线，且至少有一条达标路线在下一轮同布局中失效。全局替换色号不能改变同色组合。题日和题表版本共同决定配色与目标，旧版当天在途或完成后不能套用新版，避免卷序、叶片和最好成绩错位。调整已发题表需另起版本。
- 只查整盘可解，会把最后一格选错就满架也算作需要思考。巧卷每周至少六盘须在架上还有三格或更多时出现两个都能清盘的单卷选择，只有一个方向能保住目标。每周至少一次，凑对子会错过目标，收另一色还能达标。用 `scripts/audit-daily-craft.ts` 的 `hasEarlyFork` 和 `hasPairTrap` 检查，抢包题要求做完选择距目标至少还有两卷。
- 风车桌跟随当前陪伴猫。预告只读下一题的可取卷与目标，不写入进行中的盘。用屋顶两件已摆好、风车已放、猫已齐的存档，核对今日达标、回首页、跨日、重开和续盘。模拟解能检查选择是否改变，持续回访要单独观察。

正式网页回归从首页进入，卷纸按实际可见触点取卷。全页面抓图和百关求解同时运行可能拖过测试时限，需记录当时屏幕、剩余时间与触点，再独立复跑。

### 卷纸、连收与手作结算

- 松开压纸后，下层卷头等上层卷到交叠处再弹起。动画只影响绘制，连点仍按原命中和七格规则结算。回形针按实际入架次序处理。三次连续入架都成包才显示「一气呵成」和对应的三包，误点或入架一卷散纸就断开。普通结算再按最省格数或用到末格区分。新猫到家优先，不改分数、奖励和存档。微信验收按实际触摸序列重算印章，不能固定查「收好了」。
- 纸条密集时，每帧重复画交叠阴影和卷口会拖慢按压反馈。剩余至少 20 条时只复用连续静止的底层，最多增加一张 4 MiB 的画布，超出则直接绘制。按住、抖动、回弹、揭纸和提示从对应层开始实时画。下层纸没换也可能因上方移开而拆封，复用前要核对封套、材质和夜景边色，调整屏幕尺寸后重建。运行 `npm test -- motion.test.ts`，再用第 95 关连续取卷，核对卷口、夹脚和重开后的遮挡。浏览器测得的下一帧时间不代表手机触控延迟。
- 牛皮纸揭开时，旋转裁剪后再画一遍含阴影的整卷，会在接力首卷出现明显停顿。卷口露出后只补封套剩下的部分，纹理沿原纸身取样，先铺牛皮纸底色，避免拼缝透出下层颜色。用 `tests/motion.test.ts` 核对揭开前后的问号、纸尾与减少动态，再看 Chrome 逐帧实拍 `artifacts/paper-v1/paper-touch-dec12/wrap/peel-frames.png`。不要把飘分的绘字命令当成问号。
- 手作动作从结算露出时开始计时。若从清盘写档计时，动作会被最后一次接包盖掉。第 5 关小橘按杯垫、第 20 关花花踩毯躺下、屋顶月亮纸夜灯完成时银豆抬头，沿用已有动作图集，减少动态直接显示落定姿势。运行 `npm test -- motion.test.ts bundle-pile.test.ts craft-moments.test.ts main-tray.test.ts`。实拍与触摸音轨在 `artifacts/paper-v1/paper-touch-dec12/optimized/review-video/`，为 Chrome 触屏模拟。

### 每日入口与进度文案

- 风车标题按已贴叶片数显示下一片。同一题日清盘后即显示重玩，待贴时提示回首页选色，贴满三片就不再报片数。题日只用于选盘、存档和去重，日期需要展示时写明月、日。清盘给叶片，巧卷单独判定，结算须保留差距和个人最好成绩。
- 微信桩验收每日结算时等选色或本周记录按钮出现，局内和结算可能共用标题。用 `tests/main-tray.test.ts` 和 `scripts/verify-windmill.mjs --regular` 核对首盘、重玩、漏日续做和第四天。

### 纸包接力

- 正式版招募池里的墨墨和团团都到家后，首页和图鉴从招募切到接力。主线或每日清盘留下实际最先收成的两种不同颜色，各一包。为攒券再卷免费盘时，不能覆盖已经留好的选项。接力清盘才用这局的两种包换下一副盘，13 副轮换。早期的[纸铃邀请](docs/playtest/cat-invitations.md)已搁置。
- 切换两包看盘不扣券。开局时把扣一张券和 `dailyData.relay.run` 放在同一次存档写入，写失败不进盘。不借用 `dailyData.active`，否则新题日会覆盖接力。重来只清事件和计时，不清所选纸包或重新扣券。保留概率页与真实余额。普通每日免费，接力不记作每日清盘、巧卷或主线首通。
- 短屏把「招募概率」和开盘放在同一行。360×665 和 360×720、上下各留 8 像素时，分别验证结算入口与用券按钮错开、重叠。点「纸包接力」120 毫秒后在原位附近再点，仍应在选包页且余额不变。重复抬指也要测。换包后可立即开局。未开局的选择在本次游戏内保留，去攒券再返回不重置，接力通关换盘时才重置。
- 选包和续局都画真实纸架，后者按在途事件还原。满架时先看能撤回的选择。若错误早于上次成包，回放要从带来的两卷起算，分数、纸包摞和架宽都跟着切换。「看刚才」只作对照，不能跨包撤回。打乱前的旧配色不能拿来解释新盘。
- 接力开局已占两格，第五次连击可能刚好放满。满架或超时弹窗出现时，猫的气泡优先提示重来不扣券，避免残留的连击台词误导玩家。若存档写失败，仍优先显示保存错误。
- 检查跨盘选择时，分别看带哪包会改变本盘解法，以及本盘走法能否改变下一盘的候选。只统计七格无辅助可清盘的路线，取最先打包的两种不同颜色，交换两包顺序只算一组。当前 26 种开局里有 6 种可留下不同组合。下盘布局按盘号轮换，单换纸色不会改变压纸关系。
- 验收用 `npm test -- bundle-relay.test.ts main-tray.test.ts --maxWorkers=1 --testTimeout=90000`。接力以初始两卷回放，不能拿主线第一关的旧出口规则代替。首盘两包都有 3 个相同起手，分别只有 m10-11 和 m10-2 能七格无辅助通关。改题保证两包互有一条能改变后路的起手，检查第三卷的卷头露出和实际可点。正式微信包运行 `node scripts/verify-wechat.mjs --regular-daily`，覆盖重复触摸、隔日续盘和免费进度保留。玩家是否愿意回来攒券须另做真人观察。

屋顶收尾要分别检查「已制成」和「已摆放」。两件都摆好后，手作桌提供每日精选和访问小屋；有成品尚未摆放时保留摆放入口。用 `node scripts/verify-pages-browser.mjs --roof` 验收第 100 关、六个部件、摆放和从手作桌进入每日的连续操作。

提审草稿由 `scripts/build-wechat.mjs` 生成，改源文件后重建 `dist-wechat/`，不要只改生成的 `WECHAT_SUBMISSION_DRAFT.md`。常规微信百关与 `--regular-daily` 都会写 `wechat-result.json`，须分别设置 `ROLL_IT_CLEAN_WECHAT_OUT` 保存证据，两个流程共用同一份正式 `game.js`。试验目录的包不会自动更新开发者工具导入的正式目录。

提审材料以本次正式构建的广告配置和关卡奖励为准。当前广告位留空，第 8 关首通发 1 张招募券。网页主线验收须用 campaignRounds 的当前盘和首页实际入口；历史题库的卷号和旧每日入口会导致脚本误报。微信开发者工具导入正式 dist-wechat 后，使用普通预览码复核首屏、续盘与声音。

每日七格盘与主线统一按纸身实际叠压判断可卷性。维护每日题目时统一使用 `featuredTrayLevel`，原始题库存有旧出口规则，仅供升级前的操作回放。旧存档首次续玩时固定新旧事件分界，保留已经发生的受阻点击及打乱结果。修改遮挡规则后还需复核整轮巧卷目标，避免原来的目标变成顺手必达。

正式 Web、微信的主线首页已接入每日纸风车。风车沿用正式存档键，带日期按钮的网页演示使用独立存档。已领纸未贴叶、已做完未摆放时，首页入口先恢复手作；其他时候直接进今日盘。三次不同题日的叶片可隔天累积。摆放后的目标在首页提前显示，本周记录可从每日结算打开。

主线第 7、61–63、99–100 关使用第二版配色。玩家已经点过的旧盘按开局版本恢复，重开使用新版。调留格分叉时，从真实点击前缀分别试“先凑对子”和“先收压纸”，核验露出的第三卷、两步后的占格和后续可解性。夹子两端在点击记录中只记一次。百关概率校验之外，另用未参与选盘的点选种子复玩，保留结果在 `artifacts/paper-v1/fork-progression/`。

第 7、12、81 关的卷头可读性回归使用真实点击后的分叉盘面。调整交叉角、纸长或卷头朝向时，应同时核对当前被压的颜色、卷头实际露出面积及整盘每一对遮挡关系。第 81 关旧配色用的卷头方向保留，当前盘的 26、27 号卷头朝外。改前后同走法的证据在 `artifacts/paper-v1/readable-crossings/`。

## 2.0 核心玩法单屏玩具切片（掀板揭画 + 拉链连锁 · 独立目录验证）

- 自动交接状态：已放弃（实玩偏干、像预设脚本，已改由顶部「解压顺势连收 · A/B 单盘验证」替代）
- **背景与决策（2026-11-27 `/grill-me` 共识）**：真人试玩反馈当前版本低龄/爱猫用户认可度高，但大众/中年用户觉得前 10 关「太简单、无聊、缺玩下去的钩子」。经讨论决定**暂缓微信提审、不动现有 100 关主线代码**，先在独立目录制作 **1 关单屏玩具切片（Toy Slice v2）** 验证全新核心爽点，跑通真人试玩上头度后再决定重构主线或作为新游立项。
- **完整规格书**：请直接按 [concepts-cats/paper/toy-slice-v2/SPEC.md](concepts-cats/paper/toy-slice-v2/SPEC.md) 实现，核心要点如下：
  1. **严格隔离**：全部产物落在 `artifacts/paper-v1/toy-slice-v2/`（独立可玩 `play.html` + `verify.mjs` + `solver-report.json` + 实拍截图），**不修改 `src/` 主线代码、`dist-wechat/` 及现有存档**。
  2. **三层爽感链（1 句话规则）**：「卷走压板彩纸、掀飞纸板，把底下的画完整揭出来！」
     - **A 主骨架（物理坍塌）**：5 块分层厚剪纸板（2–3 层）覆盖盘面，每块被 2–3 条彩纸压住；压纸全卷走且上方无遮压时，整块纸板带旋转抛物线「啪嗒弹飞」+ 纸屑微震，立刻解锁下层彩纸；
     - **B 视觉钩子（零成本揭画）**：纸板底下铺设完整立体衍纸《星月夜》（直接复用 `concepts-cats/paper/quilling-starry-night/` 五层成品与暖木挂绳外框），每掀飞一块板就露出一大片星夜，清盘自动装裱；
     - **C 高潮爆发（拉链引信）**：中后段埋 2 条带金色虚线缝与拉环标的「拉链引信纸带」，解开压纸后一点“刷啦啦”连锁抽卷同组 2–3 条彩纸、直接爆包并掀飞大板。
  3. **三段式心跳曲线（须过七格求解器校验）**：总计 27–33 卷、100% 七格无辅助可解；开局 10 秒轻松掀飞第 1 块板 → 中段制造 5/7–6/7 槽位悬崖（随机清盘率 `5%–18%`、优先凑色 `35%–60%`、看一步 `≥ 80%`）→ 后段拉链连锁掀板收官。
  4. **验收回传**：请 Codex 完成后回传可玩 `play.html`、`solver-report.json` 及 390×844 / 320×568 关键帧实拍（开局、纸板弹飞瞬间、中段紧张态、拉链触发、装裱结算）供 Gemini 复验与真人试玩。

## 百关加色与旧盘续玩

新开主线按第 1、2、3、5、23 关依次使用 3、4、5、6、7 色。第 1 关教学与第 81 关夹子盘沿用已验收配方。其余 98 关的纸条几何沿用原盘，在同一几何上重排颜色。每次改盘须同时对比改前的本关和新版的相邻关，运行七格无辅助清盘、随机、优先凑色和提前看一步三策略校验。对照旧盘使用 `campaignRounds(level, 8, false)`。模拟结果只描述给定策略。

新开局记录 `campaignPalette`，第 81 关的旧字段 `palette81` 仅在读取历史局时用于区分配方。恢复旧盘时按开局版本回放卷号、纸色和架上事件，切勿把进行中的卷替换成新色。百关本地试玩入口为 `artifacts/paper-v1/campaign-palette/play.html`，追加 `?trial=关号` 可在隔离档直接开该关。

## 第 81 关的双卷与留格

原试玩域名的 `/?trial=81&fresh=1` 每次打开都在独立试玩档从空架开局。外网源站在启动时读取网页，替换磁盘文件后需重载监听 49031 的源站，保留正在运行的 Cloudflare 隧道。用 `artifacts/paper-v1/review-81-layout/verify-published.mjs` 加原域名复核公网响应指纹、首手触控、刷新重开和普通首页。

验长夹要同时看夹脚压在哪张纸上，以及夹子下面还能看见哪个卷头。只统计卷头的露出面积，容易漏掉夹眼看似落在邻纸、几个深色卷口挤在一起的问题。第 81 关把相邻卷口错开，在异色长夹两端露出对应纸色和压纹。夹眼不会随正确走法发亮。

新版第 81 关在同一副 54 卷、七格、两夹的盘面试用第七色。六色在途局按原配方续玩。七色新局若提前拿了上方绿卷，架上占到五格时仍可借另一卷绿纸打包，回到三格再开夹。此时直接收异色夹会满七格。回归见 `tests/campaign-rounds.test.ts` 和 `tests/main-tray.test.ts`。

第七色必须在同摆法六色对照中增加难度。新版将编号 7、19、22 的三卷靛蓝独立为莓红，同盘优先凑色清盘率从 4.449% 降至 2.979%，提前看一步从 32.545% 降至 11.787%。上一轮七色盘的优先凑色率为 3.024%，对比口径要分清。对照页只还原这三卷颜色。百关仍逐关校验，六色在途局和第一版七色在途局各自按原配方回放。

## 百关单盘的逐关难度验收

从空架、七格、无辅助开始，`tests/campaign-rounds.test.ts` 会对 100 关逐关求解，把每一步交给游戏的取卷逻辑回放至清盘。实际点击数需计入回形针双卷。用 `node scripts/report-mainline-difficulty.mjs` 对全部相邻关比较实际点击数、随机点、优先凑色和提前看一步的清盘率，包含 20→21、40→41 等跨章位置。三种策略按所有可达状态计算，概率描述模型选择，真人体验另验。

第 4→8 关还限制相邻降幅，随机点最多下降 15 个百分点，优先凑色最多 10 个，提前看一步最多 6.5 个。只看凑色时，第 6→7 关曾漏过随机点下降 31 个百分点的问题。校准工具输出候选盘后，应在正式入口用新档走过前八关，再判断是否采用。

第 7 关的旧斜条盘虽然概率达标，开场却只有底部一个卷头可取。最终织布盘有九个可取卷头。回归会检查至少三个实际可点的卷头且在盘面上分散。390×844 网页从新档起步，换包后用原始结算档续玩，第 8 关结算已解锁第 9 关。逐关触控记录见 `artifacts/paper-v1/single-board-playtest/release-final/run.json`，百关指标见 `artifacts/paper-v1/single-board-review/final-difficulty.json`。

## 微信预览首屏美术回退

手机预览中若首页标题、收纳架和主按钮同时变成简化画法，检查 `paper` 分包和首屏 WebP 解码。九件首屏美术都提供主包同尺寸 PNG。分包失败、解码报错或图片尺寸为零时，使用原有裁切坐标绘制对应 PNG。复跑 `npm run build:wechat` 和 `npm run test:wechat -- --cat-fallback`，再用新预览码检查首页、进关与保存退出后的继续按钮。

## 微信云档的双机冲突与进关后续盘

同关同分也可能持有不同的猫、摆件和在途盘。客户端保存最近一次确认的云档及版本，收到冲突后用这份共同存档核对两端的改动。可独立变更的收藏和陈设可以合并，盘面、取卷顺序和关联账本须完整保留。两台设备各自开出不同盘时，保留两份原档，禁止直接拿云端新版本号覆盖。

进关后才到的云档暂存，返回首页后重新读取最新本机进度参与合并。本机保存成功后才能确认云版本。回归入口为 `tests/wechat-cloud.test.ts` 与 `tests/merge-cloud-progress.test.ts`，覆盖独立设备存储、迟到响应、切后台和冷启动续盘。正式云环境仍需配置并做微信真机联调。

提审预检用 `npm run build:wechat` 和 `npm run test:wechat`。本地存档模式切后台也会触发 `flush`，只有存在待上传计时器时才清理。开发者工具导入 `dist-wechat`，使用公众平台中对应小游戏的真实 AppID。

## 2026-11-26 微信提审配置、过审防拒整改与 Logo 设计

- **正式 AppID 写入构建**：[scripts/build-wechat.mjs](file:///d:/workspace/wechat-minigames/games/roll-it-clean/scripts/build-wechat.mjs) 生成 `dist-wechat/project.config.json` 时默认写入正式 AppID `wxa232bbb9f66899a4`（仍支持 `WECHAT_APPID` 环境变量覆盖）。
- **过审防拒合规**：
  1. **微信端隐藏未接入的视频招募占位按钮**：[src/render/product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 新增 `ProductHost.hideUnintegratedVideo?: boolean`，[src/platform/wechat/index.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/platform/wechat/index.ts) 启用该开关——在广告位留空（`adUnitIds.recruitment` 未配置）时隐藏「视频招募 · 筹备中」置灰按钮，避免提审被判功能未完成；待配好真实激励视频广告位后自动恢复显示；Web 与 P2-B 既有契约单测保持兼容。
  2. **微信端首页补齐健康游戏忠告**：[src/copy.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/copy.ts) 新增标准 2 行「健康游戏忠告」，[src/render/layout.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/layout.ts) 为 `trayHomeLayout` 增加 `reserveFooter` 预留位，[src/render/product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 与 [src/platform/wechat/index.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/platform/wechat/index.ts) 通过 `showHealthAdvice: true` 仅在微信首页安全区底部排版渲染，不与「选择关卡 | 每日」重叠。
- **小游戏 Logo**：定稿采用方案 E（彩虹丝带旋风卷：深湖蓝同心波纹底 + 彩虹大纸带卷成饱满大螺旋卷 + 开心大笑小橘，已无白边满幅处理），已导出至 [assets/wechat/logo.png](file:///d:/workspace/wechat-minigames/games/roll-it-clean/assets/wechat/logo.png)（1024×1024，用于微信公众平台后台上传）与 [assets/wechat/logo-144.png](file:///d:/workspace/wechat-minigames/games/roll-it-clean/assets/wechat/logo-144.png)（144×144）；全部 6 款候选 Logo（方案 A–F）均以 1024×1024 PNG 归档保存在 `assets/wechat/logos/`。分享图 [assets/wechat/share-card.jpg](file:///d:/workspace/wechat-minigames/games/roll-it-clean/assets/wechat/share-card.jpg) 已复核可用。
- **四页面猫猫交互动画补齐（含真多帧身形切换）**：[src/render/cat-personality.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/cat-personality.ts) 将摸猫连点冷却由 `700ms` 调顺至 `320ms`；[src/render/room-cat-actions.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/room-cat-actions.ts) 将纪念屋点击动效升级为 `300ms` 挤压回弹+小跳+歪头并暴露 3 连击 `combo`；[src/render/product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 新增 `drawCatActionPose`（将已内置的 8 猫 4 帧动作表 `roomCat-*` 与 `paperCatch` 接包欢呼帧打通到游玩页与过关页：摸猫按次数轮换「蹭脸撒娇 → 躺倒翻肚皮露肉垫 → 撅屁股大伸懒腰」真实身形姿态，过关页入场自动播放「举爪欢呼 → 眯眼开心笑」），并配合共用纸艺特效 `drawPetBurst`（暖色纸圈涟漪 + 3–5 颗剪纸爱心/猫爪/星光飘升）与弹性气泡 `drawPopTag`，完整覆盖首页、游玩页、过关页与纪念屋四处且兼容 `reducedMotion`。
- **验收**：`npm run check`、定向单测（`paper-cats` / `paper-feedback` / `room-life` 42/42 及先前 `main-tray` 198/198 全部通过）、`npm run build`、`npm run build:wechat`、`npm run test:wechat`（5 组微信 API 桩百关流程通过，`realDevice: false`）全部通过。当前微信包体：主包 `1,441,471` 字节（上限 `4,194,304` 字节，`game.js` `439,282` 字节），总包 `8,645,973` 字节。

- **百关主线升级为「一关一盘 · 多层厚叠」与辅助弹窗去“免费”文案**：
  1. [src/core/storage-game.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/core/storage-game.ts) 将 `createStorageSolver` 升级为 `BigInt` 位掩码（支持最多 72 卷大盘七格求解），[scripts/minimum-seven-slots.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/scripts/minimum-seven-slots.ts) 与 [scripts/mainline-difficulty.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/scripts/mainline-difficulty.ts) 同步支持大盘评估。
  2. 新增 [src/content/single-board-generator.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/content/single-board-generator.ts) 与经 [scripts/calibrate-single-boards.mjs](file:///d:/workspace/wechat-minigames/games/roll-it-clean/scripts/calibrate-single-boards.mjs) / [scripts/polish-single-boards.mjs](file:///d:/workspace/wechat-minigames/games/roll-it-clean/scripts/polish-single-boards.mjs) 校准的 [src/content/single-board-specs.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/content/single-board-specs.ts)，[src/content/campaign-rounds.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/content/campaign-rounds.ts) 改为每关返回 1 盘多层厚叠大盘（Lv1 12 卷 3 色 → Lv100 60 卷 6 色，100% 七格可解，卷数 0 回落，五章首过率逐章递进），[src/render/product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 在单盘模式下直接显示「第 N 关」不显示多余「1/1 盘」。
  3. [src/copy.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/copy.ts) 将打乱弹窗按钮「免费打乱」改为「重新打乱」，未接入广告位时隐藏「本局免费可用」文案，接入激励视频后首撤提示改为「本关首次直接可用」。
  4. **验收**：`npm run check`、核心回归套件（`tests/main-tray.test.ts` 198/198、`tests/campaign-rounds.test.ts` 2/2、`tests/wechat-ads.test.ts` 5/5、`tests/wechat-cloud.test.ts` 10/10、`tests/merge-cloud-progress.test.ts` 3/3，合计 **5 文件 218/218 用例 100% 通过**）、百关难度报表 `artifacts/paper-v1/single-board-v1/difficulty.json`、`npm run build`、`npm run build:wechat`（主包 `1,452,247` 字节 / 上限 `4,194,304` 字节，`game.js` `449,945` 字节，总包 `8,656,749` 字节）与 `npm run test:wechat`（5 组微信 API 桩百关实点流程全绿，`realDevice: false`）全部通过。

## 2026-11-26 方案 B 严格逐关递增与微信广告 / 云开发修复

- **方案 B 轻快节奏 + 严格逐关零回落**：[campaign-rounds.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/content/campaign-rounds.ts) 重配全百关（第 1 关 2 盘 18 步、前 70 关 2–4 盘、第 71–100 关收官段 4–5 盘，全百关最高仅 98 步远低于旧版 166 步），同步重算 `slotTargets`；[tests/campaign-rounds.test.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/tests/campaign-rounds.test.ts) 已恢复**相邻关严格单调检验**（`moves`、`random`、`matching`、`lookahead` 均 **0 处回落**，彻底消除 5→6 持平与 20→21、80→81 回落）。[main-tray.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/core/main-tray.ts) 保留第 15–100 关单步计时由 `4s` 线性收紧至 `2.5s`。
- **修复复核指出的 3 处微信接入风险**：
  1. **完整存档上云**：[src/platform/wechat/index.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/platform/wechat/index.ts) 维护完整持久化存档 `latestDurableProgress`，启动同步 `cloud.pull(latestDurableProgress)` 不再传被剥离收藏字段的 `app.state().progress`。
  2. **云函数原子乐观锁**：[cloudfunctions/syncSave/index.js](file:///d:/workspace/wechat-minigames/games/roll-it-clean/cloudfunctions/syncSave/index.js) 首次写入改为 `_id = OPENID` 主键唯一约束 `collection.add`，更新改为单条原子条件更新 `where({ _id: OPENID, revision: expected }).update(...)` 并校验 `stats.updated === 1`。
  3. **整关首次撤回免费**：[src/core/main-tray.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/core/main-tray.ts) 新增 `MainTrayRun.usedUndo?: true`，[src/render/product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 跨盘保留该标记、重开重置，确保每关仅首次撤回免广告。
- **验收**：`npm run check`、定向回归（[campaign-rounds.test.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/tests/campaign-rounds.test.ts)、[wechat-ads.test.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/tests/wechat-ads.test.ts) 5/5、[wechat-cloud.test.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/tests/wechat-cloud.test.ts) 5/5、[main-tray.test.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/tests/main-tray.test.ts) 198/198）、`report-mainline-difficulty.mjs`（四项指标回落均为 `0 处`）、`npm run build`、`npm run build:wechat` 与 `npm run test:wechat`（5 组 API 桩百关流程通过，未做微信真机验证）全部通过。当前微信包体：主包 `476,552` 字节（上限 `4,194,304` 字节，`game.js` `431,909` 字节），总包 `7,681,054` 字节。

## 2026-11-25 全盘优化与节奏校准（full-polish-v1）

- **关卡节奏与在途存档迁移**：[campaign-rounds.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/content/campaign-rounds.ts) 由原 6–10 盘马拉松缩盘为 2–4 盘轻快节奏（Lv1 为 `[2]` 共 12 步/100% 首尝通过，Ch1 均值 2.0 盘/31.2 步/84.8%、Ch2 2.35 盘/41.9 步/63.7%、Ch3 3.0 盘/52.4 步/48.9%、Ch4 3.0 盘/54.6 步/34.9%、Ch5 3.3 盘/62.3 步/25.4%，Lv95–100 升为 4 盘，Lv100 共 78 步/20.43%，全关最大步数 81 ≤ 96），并重算全百关 `slotTargets`。[main-tray.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/core/main-tray.ts) 为旧多盘版本的在途存档补充平滑迁移（`roundIndex >= rounds.length` 或 `completedPacks` 失配时退回本关第 1 盘并保留历史最优与损坏检验）。`tests/campaign-rounds.test.ts` 与 `tests/main-tray.test.ts` 已同步更新通过；同步更新 `tests/paper-cats.test.ts:26` 的 `homeRack` 既有残留断言（与撤回暖木隔板后的单次绘制一致），并为 `tests/p2-f.test.mjs:111` 显式加注 15s 超时。
- **结算缺陷修复与全页面 UI/UX、手感打磨**：[product.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/product.ts) 修复第 100 关误触发第 5 关杯垫展示、遮挡银豆的问题（`clearRewards` 优先匹配本关装饰且 `coasterStage` 限制 `level <= 5`），首通新猫结算增加猫格副标；[game.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/game.ts) 与 [tray-motion.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/render/tray-motion.ts) 增补新解纸条 320ms 奶油微光、3 卷收捆 180ms 金色纸碎脉冲与跨盘浮动提示；[copy.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/copy.ts) 与 `product.ts` 完成全页面交互修复（首页状态条含当前关数、选关页展示章节名及第 8 关券/第 100 关银豆徽标、兑换页末卡居中与纸条底衬、纪念屋「本房手作」/天台「手作 n/3」及底部提示衬底、图鉴神秘卡文案防遮挡、第 8 关前隐藏招募保底、日券未解锁精选提示、暂停与音效开关对比度升级，助解/暂停/超时隐藏架上标签而死局保留）。
- **冗余清理**：已移除 `artifacts/` 下 `21,765` 个未入库历史临时快照文件（释放 `6,653.07 MB`，含孤立 `cloudflared.exe` 与历史 `node_modules`/源码副本，同时完整保留全部已入库证据与本次 `full-polish-v1`）、空目录 `experiments/`、已宣布停用的 `cocos/` 目录及孤立脚本 `scripts/sync-core.mjs`；[package.json](file:///d:/workspace/wechat-minigames/games/roll-it-clean/package.json) 的 `npm test` 已固定加上 `--dir tests` 防止扫描外部目录；[copy.ts](file:///d:/workspace/wechat-minigames/games/roll-it-clean/src/copy.ts) 移除了 24 条无引用残留文案，`game.js` 进一步缩减 `1,713` 字节。
- **验证与包体**：产物归档于 `artifacts/paper-v1/full-polish-v1/`。`npm run check`、`npx vitest run --dir tests --maxWorkers=2`（61/61 文件，1869/1869 用例通过）、`report-mainline-difficulty.mjs`、`npm run build`、Playwright `verify-pages-browser.mjs`（125 常规页 + `--roof` 30 天台流通过，已人工看图）、`npm run build:wechat` 与 `npm run test:wechat`（静态+分包+5 组 API 桩百关流程通过，未做微信真机验证）全部通过。微信包大小：主包 `469,805` 字节（上限 `4,194,304` 字节），分包 `paper` `1,025,143`、`paper-more` `3,145,569`、`paper-rooms` `699,869`、`paper-audio` `2,333,921` 字节，总包 `7,674,307` 字节（`game.js` `425,162` 字节）。

首页与游玩页的未开第八格使用原版草绿色翻盖纸袋，取自首页收纳架原图。此前视觉收口单的暖木隔板已撤回。

新开的百关主线统一采用抬卷。纸面被上层实际压住才挡卷，卷好直接入架。每关 3 卷同色打包，多盘共用一个倒计时，完成末盘才发关卡奖励。冷恢复按当前盘回放；升级前已经开局的单盘仍按旧规则收尾。

校准新关用 `tests/campaign-rounds.test.ts` 和 `node scripts/report-mainline-difficulty.mjs`。七格逐手重放检查每盘，整关首尝通过率按每盘从空架开始、无辅助连续清盘计算。相邻关同时检查操作数、随机取卷、优先同色和提前看一步。首盘沿用原构图，后续盘复用构图并变换顺序、朝向和配色。不要将连续盘数当成原创构图数，也不要把倒计时或预知解的点击耗时当作真人用时。

全页面浏览器回归使用 `scripts/verify-pages-browser.mjs`，`--roof` 从末关走到两件屋顶手作摆放。用 `PAPER_URL` 指向本次构建，`PAPER_PAGES_OUT` 指定新证据目录。房间箭头只轮转已解锁房间，锁定状态检查房间缩略图。关卡重试的剩余时间按当前关卡时限核对。历史阶段的允许改动清单单独留档，常驻回归直接校验历史原图、设计文档和样板内容。

旧黏土成品与裁切输出放 `assets/clay/rendered/`。Vite 会复制 `public` 中的全部文件，当前 Web 和微信只加载纸艺清单，勿把旧黏土图放回发布目录。

图鉴直赠里程碑须核对当前实际关卡上限。银豆已改为第 100 关首通直赠。旧档凭已结算的首通回执补齐银豆所有权及发放记录，同一次保存提交，不凭最高关数推断。

主线验收区分可解性、通关耗时和首通体验。1,741 次是现有百关的最少取卷次数，合计约 94 分钟的倒计时只是各关单次时限之和，微信 API 桩按虚拟时钟推进。判断内容量时需列明思考、重试、结算的假设，并对照分章首尝结果。本轮中档估算约 1 小时 44 分钟，非真人观测。提前看一手的无辅助模型首章、第二章和末章平均清盘率约为 92%、55%、37%，第 21 关开始的难度过渡仍需校准。

每日风车使用独立试玩档。叶片从已持久保存的精选清盘记录派生，按题日去重。选色或摆放保存失败时仍留在原页面，重试不能补发第二片。风车组和对照组必须同日同盘、同计时；演示用独立档。运行 `node scripts/build-standalone.mjs --windmill` 和 `node scripts/verify-windmill.mjs` 实点三题日至摆放。共享日期计算不用 `Date`，改历法须从旧 UTC 日序回归，避免历史题日重新指到别的盘。微信 API 桩的百关末尾须随产品入口验收：当前从第 100 关进屋顶手作桌，重玩末关走选关。

微信风车包用 `npm run build:wechat -- --windmill` 和 `npm run test:wechat -- --windmill`。构建使用固定的独立试玩目录和 `:wechat-windmill-v1` 存档后缀。验证包体与测试命令的开关一致，覆盖在线接收与离线积压、隔天冷启动，以及原存档的读取和写入隔离。

Vitest 定向复跑带 `--dir tests`。仅传文件名也会匹配 `artifacts` 历史发布副本中的同名测试，容易把旧版计进当前验收。

风车三日演示用 `node scripts/build-standalone.mjs --windmill-demo` 生成 `demo.html`。日期栏在游戏画布外，下一日按已保存的叶片进度开放。`node scripts/verify-windmill.mjs --demo` 用顶部入口切日，分别覆盖触屏和键盘。

摆好风车后演示开放第 4 天，首页「今日巧卷」进入新盘。首包按造成第一次打包的入架序号计，占格峰值在三卷腾出架位前计。巧卷只认未用撤回、扩格和打乱的清盘，达成与题日成绩一起保存。盘面变更须同时复验两种目标的可达性与第 4 天刷新。

巧卷四周排期使用 `featured-tray-windmill-v2`。旧 `v1` 题日、盘号、取卷事件、成绩和巧卷达成保留。领取或恢复叶片时，按已保存的题日成绩找原题，不能拿新排期倒推颜色。回归覆盖同一题日在两版本对应不同盘面的情况。

`featured-tray-windmill-v3` 保留四周盘面，调整六张目标。`scripts/audit-daily-craft.ts` 按实际七格入架顺序枚举，验证每盘能清盘且存在达成和未达成的路线。第二包在组成第二个同色包的入架步骤计数，重放旧取卷日志即可恢复。旧 `v2` 当日题沿用原目标。

风车桌的近七天回顾由清盘和巧卷题日推导，未玩日保留空位，跨越月和年用共享日期逻辑。避免为显示回顾另存一份可与结算不一致的进度。

巧卷「今日最好」按题日、版本和盘号记录无辅助清盘的最小卷数或最小峰值占格。旧档只有清盘或达成时不推算最佳值。回归用同一盘第 9、10 卷打完两包的路线，覆盖先比差距、再刷新最好及较差重玩不覆盖。

2026-11-23 每日盘 `main-17`，优先取同色仍会在第 10 卷满架。撤回这一卷后的七格状态已无路清盘，而八格或打乱可救。每日弹窗按求解结果决定是否把撤回放第一位，仍显示所有可用操作。定向用例和 320 宽 Chrome 演示覆盖该局面。

屋顶手作桌在主线第 100 关后开放。六个部件盘沿用经过求解的主线 16、23、31、42、54、81 关布局，只互换颜色作为对应纸材。制作局的事件、用时和部件进度保存在 `rooftopData`，切日不换盘，不推进主线。成品与屋顶摆放标识分开保存，刷新和重试不能重复结算部件。修改后运行 `tests/rooftop-crafts.test.ts`，再用浏览器从第 100 关接到两件作品摆好，检查隔天重开时卷、架位和计时一致。

网页离开时，`pagehide` 和 `visibilitychange` 共用停表、暂停音乐和保存逻辑，同一次切后台只处理一次。回归需覆盖单独收到 `pagehide`，以及真实离开页面后返回；核对主线和每日精选的卷、架位与剩余时间。

七格挑战按每卷入架、移走三卷前的实际占格计数。旧难度报表记录的是打包后的槽位，不能拿来决定重玩目标。盘面变更后运行 node scripts/generate-seven-slot-targets.mjs，再跑 tests/seven-slot-targets.test.ts。求解只在开发时运行。重玩目标随本局保存，启用辅助后撤下；累计占格超过目标仍可照常清盘。

每日精选题库改为 28 盘。不改盘面、规则和日券阈值。保存的题日和题库版本用于校验，旧题库当天的续玩与已完成成绩沿用原题，次日进入新轮换。新增盘必须过七格和八格求解、关卡几何和内容去重。

六色纸包图集统一用于入架打包与结算。核对画布调用、资源清单和生成脚本后，移除已无调用的旧单色纸包贴图及绘制辅助函数，微信首屏少加载 1 张图。旧猫动作和小屋底图仍用于加载降级。

第 11、13、20 关已移除窗边探头和飞包演出，纸包统一交给底部陪伴猫。第 20 关首通仍在结算解锁花花，点「和花花一起卷」进入第 21 关，由她接住第一包。旧探头原稿保留，游戏包移除专用贴图。第 11、13、20 关的接包归属有定向回归，浏览器第 20→21 关实拍见 `artifacts/paper-v1/clear-playfield/`。

## 首页 7 猫探头与点按变脸双帧升级（v4 · 除小橘外全员定案）

- 自动交接状态：已验收
- **用户拍板定案（2026-11-22）**：钟麟已亲点预演页 `concepts-cats/paper/home-companions-v4/preview.html` 并定案首页 7 只陪伴猫（保留小橘原画不动）的全新手工分层纸艺双帧「待机探头 → 点按变脸」图集，总览见 `concepts-cats/paper/home-companions-v4/preview-home-7cats-v4.jpg`。
- **交付图集明细（目录：`concepts-cats/paper/home-companions-v4/`，直接替换现有 `paper-more` 中的旧单帧 `home-companions.webp`）**：
  - **合并图集**：`home-companions-v4.webp`
    - 尺寸：`640×2240`（`2 列 × 7 行`，单格 `320×320` 透明 WebP，底部严丝合缝贴紧 `y = 320` 斜纸沿基线）
    - 列定义：`Col 0 (sx = 0)` = 待机探头（`idle`）；`Col 1 (sx = 320)` = 点按变脸互动（`tap`）
    - 行顺序（与 `src/render/home-companions.ts` 完全一致）：
      - Row 0 `calico`（花花）：歪头 35° 贼兮兮偷看 → 猛蹿出来双爪张开扑击
      - Row 1 `black`（墨墨）：大金眼冷酷暗中观察 → 竖耳瞪圆眼 + 害羞脸红
      - Row 2 `tabby`（阿狸）：竖耳好奇哇哦探头 → 飞机耳贴平 + 眯眼呼噜
      - Row 3 `british`（团团）：圆腮压纸沿呆萌看人 → 挤出月牙笑 + 短爪挥手
      - Row 4 `siamese`（点点）：蓝眼贵族端庄审视 → 高冷抬下巴斜眼托腮 + 卷尾尖
      - Row 5 `american`（银豆）：绿眼直勾勾好奇扒纸 → 俏皮歪头眨眼吐粉红小舌头“略略略”
      - Row 6 `ragdoll`（糯糯）：大尾巴当围巾温柔看人 → 害羞把脸埋进大尾巴躲猫猫
    - 字节数：`246,532 B`（约 `240.8 KB`，替换旧 `185 KB` 图集仅净增约 `61 KB`）
    - SHA-256：`37fe720c81c9c3a976621cf23e55a8f0d548a471894d2b4c20e61ed013615368`
- **首页接入规格（`src/render/home-companions.ts`）**：
  1. 替换 `home-companions.webp` 加载源与切格逻辑：单格 `320×320`，`sy = index * 320`，待机取 `sx = 0`，点按期间（约 `1150ms`，复用既有 `pet.moment === 'pet'` 计时与呼噜音效）切至 `sx = 320`。
  2. 同步移除旧版针对静态单图的程序补丁（如暹罗程序画舌头 `tongue()`、黑猫程序补嘴与裁耳 `drawHead`、分离 `paw` 贴片错位拼装），直接整帧沿首页斜纸沿（`tilt ≈ -0.38`）贴底绘制，点按时叠加轻微纸偶微弹（`reducedMotion` 下直切帧无缩放）。
  3. 需在 390×844 与 320×568 实拍确认全部 7 猫（待机 + 点按）左耳距屏边留白充足、不裁切、贴紧斜纸沿，并附微信构建包体报告供复验。

Codex 验收：正式包中的图集 SHA-256 与最新交付一致。复用小橘原画和首页斜纸沿，七张点按使用各自完整帧。运行时从每格顶部的透明区内缩 2 px，避免缩放时采到上一行边缘。实测 390×844、320×568 两轮逐只点按、减少动态模式直切、反应结束回待机及银豆桌面，手机两帧最小左边距为 18.2 CSS px。实拍和可点预览在 `artifacts/paper-v1/home-companions-v4/`，可复核 `american-tap-320.png`、`american-tap-390.png`、`tabby-tap-390.png`。微信主包 440,314 B，图集留在延后 `paper-more`（3,170,843 B，增加 61,386 B），总包 7,682,464 B。
- Gemini 复验回签（2026-11-22，逐张核对 `calico-tap-390.png`、`black-tap-390.png`、`tabby-tap-390.png`、`british-tap-390.png`、`siamese-tap-390.png`、`american-tap-390.png`、`american-tap-320.png`、`ragdoll-tap-390.png`）：**全员 7 猫点按变脸与斜纸沿贴合全部通过，无返修项，标为「已验收」**。全部 7 猫与小橘纸艺质感完全统一，无左耳裁切、无顶边行间渗色（内缩 2px 处理妥当）、手机最小左边距 `18.2 CSS px` 留白充裕，其中银豆吐舌眨眼、点点贵族托腮斜瞥、糯糯埋尾躲猫猫、花花双爪扑击与阿狸飞机耳压平实机效果均极出彩；微信主包 `440,314 B`、`paper-more` `3,170,843 B`（仅 `+61,386 B`）、总包 `7,682,464 B` 健康达标。

## 猫窝 8 猫专属互动动作与摆件联动（方案 2 · 32 帧性格全套）

- 自动交接状态：已验收
- **用户拍板定案（2026-11-22）**：钟麟已亲手试玩预演页 `concepts-cats/paper/room-cat-actions-v1/preview.html` 并定案全套 8 猫 × 4 动作（32 帧零撞款性格纸艺动作图集，OpenAI `gpt-image-2` 生成 + 本地连通域精抠，总览见 `concepts-cats/paper/room-cat-actions-v1/preview-8cats-overview.jpg`），请 Codex 接入「我的小屋 / 猫窝（`memorial`）」交互并回传实拍与包体复验。
- **交付图集明细（目录：`concepts-cats/paper/room-cat-actions-v1/`，全部为 `960×240` 四帧横排透明 WebP，每帧 `240×240` 底基线居中对齐，合计 `273,578 B`，建议放入 `paper-rooms` 分包不占首屏）**：
  - `room-cat-orange-actions.webp`（小橘 · `42,228 B` · SHA-256 `2de2eb101c15f4e24d03cf409e6f9e75f5b67a2b159074e47d806d5a8bee3567`）：0 摸头蹭脸 / 1 翻肚打滚 / 2 大伸懒腰 / 3 团球打盹
  - `room-cat-calico-actions.webp`（花花 · `36,496 B` · SHA-256 `1b40f9f863591f5ce792d39d7b5ba93add31a1508ac43e80422fcda30eb9a76a`）：0 开心蹦跳 / 1 交替踩奶 / 2 扭屁股蓄力扑 / 3 大字睡翻天
  - `room-cat-black-actions.webp`（墨墨 · `23,972 B` · SHA-256 `e7ed019a49acd574986a4ae0ccdc0574f01930aa59a7d790d2e6ef78e95a144c`）：0 背对冷眼瞥 / 1 炸毛弓背 / 2 埃及猫神像 / 3 单爪捂眼睡
  - `room-cat-tabby-actions.webp`（阿狸 · `39,150 B` · SHA-256 `fbc306e11a2e5ae6ce84cdb429cbfe89ee7397d3714fbb3839b8b245ac9a8d9a`）：0 飞机耳闻手 / 1 翻身兔子踢 / 2 狐獴直立张望 / 3 趴地暗中观察
  - `room-cat-british-actions.webp`（团团 · `28,440 B` · SHA-256 `ee6d9a029b8512685b6aff5b840fc1ae509ee39f7c1619af310e085da20e5fa6`）：0 融化液体猫饼 / 1 伸腿大叔坐 / 2 懒躺微抬爪 / 3 埋脸磕头睡
  - `room-cat-siamese-actions.webp`（点点 · `30,346 B` · SHA-256 `22b3371cd507507f3f048ed4d22c477fd5b173a86beea49e95b95919843266eb`）：0 仰头喵嗷唱歌 / 1 拉大提琴舔腿 / 2 站立合十拜拜 / 3 垫下巴盯你
  - `room-cat-american-actions.webp`（银豆 · `40,506 B` · SHA-256 `38243ba93684be0ba4e2ff7f0fd30b1ebd06fb775d0e5befd336aae57acb5df0`）：0 转圈追尾巴 / 1 抱尾当抱枕 / 2 举高高投降 / 3 超级大哈欠
  - `room-cat-ragdoll-actions.webp`（糯糯 · `32,440 B` · SHA-256 `5915697844d1e0807975c1bedcb6f94b7c78cd371d3d1a30ffcafb01f85bd669`）：0 尾巴当围巾 / 1 贵妃侧卧托腮 / 2 歪头单眼Wink / 3 埋尾棉花云
- **猫窝交互接入规格（仅作用在「我的小屋」舞台猫 `stageCat`，保持纸偶定格质感）**：
  1. **分部位点按撸猫热区**：按点击落点在 `stageCat` 高度上的比例区分：上 `0%–40%` 摸头触发 **Frame 0**、中 `40%–72%` 戳肚触发 **Frame 1**、下 `72%–100%`（或连续轻点 3 下）触发 **Frame 2**；配套各猫专属短句气泡（文案参考 `preview.html` `CATS[].lines`）与现有 `pet` 呼噜音效；切帧带 140ms 轻微纸偶上弹（`reducedMotion` 时直切无缩放），维持约 `1.7s` 后回到待机态。
  2. **闲置独处/奇葩睡姿**：在小屋停留 `7–9s` 无操作时自动切入 **Frame 3（`nap`）**，点按猫咪即刻温柔唤醒并直接播放对应部位反应。
  3. **摆件联动**：触发花瓶落叶、杯垫、蘑菇台灯、毛线篮、小风铃、星光帐篷时，舞台猫同步切入 **Frame 2（`play`）** 配合摆件演出；触发暖灯茶室「格纹软椅」时，舞台猫切入 **Frame 3（`nap`）** 惬意打盹。
  4. **布局与降级**：`stageCat` 绘制框沿用既有居中收窄基线，确保 8 猫 4 帧（含花花大字睡、团团液体猫饼等宽姿势）在 390×844 与 320×568 满配小屋中均不压两侧摆件；`paper-rooms` 资源未就绪或失败时静默回退现有静态猫绘。接入后请回传手机实拍、包体字节报告及回归结果供复验。

Codex 验收：8 个图集共 273,578 B，逐个核对了交付指纹，运行文件全部进入微信延后分包 `paper-rooms`。微信主包 443,948 B，`paper-rooms` 699,869 B（美术增量 273,578 B），总包 7,624,712 B。390×844、320×568 的满配小屋逐只点完 8 猫三部位、闲置姿势、唤醒和六房摆件联动，另复查三连点、缺图降级和桌面。猫咪热区避让同时存在的摆件热区，互动不写存档。实拍及结果在 `artifacts/paper-v1/room-cat-actions/`，请 Gemini 核对 `calico-nap-320.png`、`chair-and-cat-320.png`、`orange-0-390.png` 与 `ragdoll-belly-desktop.png`。新交接批次留在工作区。
- Gemini 复验回签（2026-11-22，核对 `calico-nap-320.png`、`chair-and-cat-320.png`、`orange-0-390.png`、`ragdoll-belly-desktop.png`）：**全部通过，标为「已验收」**。320 短屏下花花大字睡与团团点格纹纸椅后埋脸磕头睡均与两侧摆件留白干净、零踩踏；390 阳光窗台小橘摸头与桌面星夜糯糯贵妃侧卧构图透气、气泡清晰，`paper-rooms` 分包 `699,869 B` 健康充裕。

小屋只允许浏览已解锁房间，锁房卡只画锁和关卡条件。摆件仍存原房固定槽，新房尚未摆放时带上已摆出的两件，游戏中优先展示当前房或已有的一件。满架弹窗按当前出路与剩余格数判定，求解器判断后续无解不提前拦截。回归覆盖第 18 关旧盘 7/8 继续、满架停表与撤回、第 21 关换房后仍有摆件。试玩实拍在 `artifacts/paper-v1/rooms-rack/`。

设置里的背景音乐与纸艺音效分别保存 0–100% 和开关状态，旧存档缺项按 100%。音量从已有混音增益继续缩放，0% 时静音，调音量不会重播曲目。纸艺音效调节用无震动的翻纸声试听。移动端与桌面验收可跑 `node scripts/verify-paper-audio-browser.mjs artifacts/paper-v1/settings-volumes`，需先构建该目录下的 `play.html`。

## Lyria 五章配乐与微信分享卡

- Lyria 初版源文件在曲头有低电平，HTML 媒体循环还会插入静音。五首成品改为在 PCM 内做 420 ms 首尾交叠，运行时移除逐帧压低循环首尾的旧处理。素材目录留存初交 MP3，重制成品由运行清单校验。
- Web 在首次手势后用 Web Audio 解码当前曲目，循环由音频线程执行。换曲只保留当首，切后台记住曲内位置，回来复用已解码内容。浏览器不支持或解码失败时走原生媒体降级。微信继续走原生播放器，真机循环另验。
- 局内配乐相对房间从 −3 dB 调到 −9 dB，给卷起、落槽让出空间。方案 A 的音效样本保持原样。复跑证据见 `artifacts/paper-v1/lyria-share/live-audio/`。
- 第 1、21、41、61、81 关用 Chrome 实点后录制曲尾与曲头。初版在循环位置录到 40–50 ms 的明显音量下陷，修复后五首自然跨过循环点，均未录到同类下陷。每首真实切标签两次，恢复位置与暂停点差 12–68 ms，音源未重载。本轮采样的落槽起音比同时段配乐高 5.2–12.7 dB。线上原入口三个地址与候选构建逐字节一致，音频实测数据见 `live-audio/verified/metrics.json`。微信主包 431,789 B（−242 B），音频包 2,333,921 B（−19,527 B），整包 7,338,975 B（−19,769 B）。

- Web 和微信共用 `assets/paper/music.json`。五首 Lyria 文件共 2,353,411 B，已核对交付 SHA-256。原配乐沿用素材目录中的 A/B 试听副本。微信仍从 `paper-audio` 延后加载，触发、换曲和续播规则沿用五章进阶。
- 微信右上角菜单与主线通关结算「分享给朋友」共用 `assets/wechat/share.json` 指定的 500×400 分享卡。主动分享只在用户点按时调用，不发奖励，不改变进度。其他平台和不支持主动分享的基础库保留原结算布局。
- 真机调试控制台筛选「卷个干净分享」。`showShareMenu` 仅反馈菜单配置，`onShareAppMessage` 记录菜单取卡。结算按钮同步调用 `shareAppMessage`，部分基础库不回调，无法判定送达。用户取消不弹错，明确失败时给轻提示。若正式版菜单仍灰，分别检查菜单回调和主动分享能否拉起选人页。
- 跑 `npm test -- wechat-share.test.ts` 与构建后的 `npm run test:wechat` 核对接口异常、分享卡、首关重复触摸只发起一次以及取消后继续。模拟测试不覆盖线上权限或好友实际接收。
- 同一工作区改前改后对比，微信主包 438,508 B（+44,349 B），`paper-audio` 2,353,448 B（−7,512 B），总包 7,365,221 B（+36,837 B）。证据保存在 `artifacts/paper-v1/lyria-share/`。

## 五章进阶体系（每 20 关一进阶 · 背景／色调／BGM／难度与元素规格）

- 自动交接状态：已验收
- **用户拍板定案（2026-11-22）**：钟麟已试听确认 `concepts-cats/paper/chapter-bgm-v1/` 的第 3–5 章三首 BGM 及本单四模块规格，确立主线百关以「**每 20 关为一个大进阶章节**」推进（1–20 / 21–40 / 41–60 / 61–80 / 81–100）。请 Codex 按下面四模块直接接入运行时代码（含新建 `paper-audio` 资源分包、房间自动切换、轻色调温微调、锯齿难度与元素分布、以及既有用例中微信切回前台分包加载次数的遗留修复），完成后回传实拍、构建包体数据与测试结果供复验。
- **四模块正式设计规格**：
  1. **背景与自动搬新家（第 21 / 41 / 61 / 81 关）**：
     - 现有 `SCENES`（1 阳光窗台 → 2 手作书桌 → 3 软垫客厅 → 4 绿植阳台 → 5 暖灯茶室）已具备完备立体房间底图与 `opensAfter = i * 20`。
     - 玩家首次打通第 20 / 40 / 60 / 80 关、首次踏入新一章关卡（21 / 41 / 61 / 81 关）时，**自动将当前房间 `selectedSceneId` 切进新开启的对应房间**并展示一条轻暖纸签小提示（例如「搬进手作书桌啦」），同时保留玩家在「我的小屋」随时手动切回旧房间的自由（切后尊重玩家主动选择，不强行覆盖）。
  2. **色调递进原则（环境氛围随章变、核心 6 色纸卷锁）**：
     - **锁定盘面 6 色纸卷本体色板与 `packed-bundles-6.webp`**：不在第 21/41/61/81 关强制更换纸卷颜色，保住玩家高难高压下的颜色+暗纹条件反射与深浅背景安全区对比度。
     - **环境光影与轻 UI 主题色随章微调（0 B 新增贴图）**：延续 6 间房自带的「从早到晚一天光影线」（Ch1 晨光暖白绿 → Ch2 午间暖木牛皮 → Ch3 午后奶油杏粉柔光 → Ch4 盛夏森绿微凉光 → Ch5 傍晚琥珀暖灯），仅通过 Canvas 低透明度环境窗光/落影色温叠层与轻 UI 点缀色（章节页签底色、选关当前关角标与进度色、「手作新添」印章点缀等）拉开第 2 章（清爽暖木）与第 3 章（奶油软杏）温差；盘面中心 `26%–68%` 区域保持干净低对比安全区，保证所有 6 色纸卷高可读性。
  3. **五章专属循环 BGM 与 `paper-audio` 独立资源分包**：
     - 交互试听总览：`concepts-cats/paper/chapter-bgm-v1/audition.html`（含 5 章对比播放、首页 100% / 局内 `-3 dB` 切换、末尾 3 秒循环测试及方案 A 卷纸音效实时叠听；Chrome 实测零报错，5 曲全通过解码校验）。
     - 完整 5 章曲目映射与新交付资产明细（均为自研 DSP 无缝循环 96 kbps 立体声 MP3，零第三方版权风险）：
       - **第 1 章（1–20 关）· 阳光窗台／首页**：《慵懒猫屋》`bgm-lazy-cat-house.mp3`（已有 `audio-v1/`，4/4 · Eb 大调 · 74 BPM · `38.919s` · `467,427 B`）
       - **第 2 章（21–40 关）· 手作书桌／每日精选**：《午后纸艺屋》`bgm-afternoon-paper-room.mp3`（已有 `audio-v1/`，4/4 · F 大调 · 90 BPM · `42.667s` · `512,186 B`）
       - **第 3 章（41–60 关）· 软垫客厅（新曲）**：《毛线团华尔兹》`bgm-ch3-living-room.mp3`（3/4 圆舞曲 · C 大调 · 108 BPM · `40.000s` · `480,260 B` · SHA-256 `c11c64917ec79d031151060979c6e83545dcf9fb56dd592ad9e63a5ac4ee835b`）
       - **第 4 章（61–80 关）· 绿植阳台（新曲）**：《叶影风铃》`bgm-ch4-plant-balcony.mp3`（4/4 Bossa · G 大调 · 96 BPM · `40.000s` · `479,008 B` · SHA-256 `e4e04f5637c43d03ce3117d755d139724d087647ba2dbce1e23ab005f4def110`）
       - **第 5 章（81–100 关）· 暖灯茶室（新曲）**：《琥珀茶烟》`bgm-ch5-tea-room.mp3`（4/4 东方小品 · D 宫五声 · 82 BPM · `35.122s` · `422,042 B` · SHA-256 `9bae6cd31afb0af4d58f0819d06465cd8058ed93289085760d786e4a1f139054`）
     - **分包与测试修正建议**：现有 `paper-more` 分包已约 `4,089,070 B`（距 4 MiB 单分包上限仅余约 105 KiB），**新建微信延后资源分包 `paper-audio`** 统一存放全部 5 首 MP3（合计 `2,360,923 B` / ~2.25 MiB），既远离单分包红线又能为 `paper-more` 腾出 `979,613 B`。请 Codex 在接入章节 BGM 调度时，一并排查并修复既有用例中「微信切回前台预期加载分包 2 次、实测 3 次」的遗留失败。
  4. **锯齿难度曲线与元素按章解锁（100 关）**：
     - **锯齿节奏**：每一章前 3 关（第 `21–23`、`41–43`、`61–63`、`81–83` 关）做温和教学缓坡引入新要素/新环境，中段稳定爬坡，逢 `x5` 手作完成与 `x0 / x9–x0` 做小高潮峰，避免连续高压疲劳。
     - **元素按章分层递进**：第 1 章（纯压叠与牛皮盖纸，15 关双色解锁、20 关花花入队）→ 第 2 章（引入黄铜回形针双卷共收）→ 第 3 章（多组回形针联动 + 交叉出口遮挡识别）→ 第 4 章（高密多层交织与紧张倒计时规划，80 关阿狸）→ 第 5 章（多组回形针 + 深层遮挡 + 紧凑步数/倒计时综合压轴，100 关格纹软椅收官）。
     - **硬性验收**：任何章节盘面与时长调整后，必须全量通过 `node scripts/report-mainline-difficulty.mjs` 与无死局求解/打乱回放回归验证。

- 第 21、41、61、81 关首次开局时，把盘面与换房记录一起保存。换房纸签显示在分数和连击之间。以后续玩、重来或摆放奖励时都保留玩家手动选的房间，奖励仍放进所属小屋。环境暖光和章节用色集中在画面边缘，盘面中间保留原背景亮度和六色纸卷。
- 第 15 关在两卷已入架且第三卷被异色纸挡住时提示先开路。第 23 关先遇到单枚回形针，第 42、56、84、95、100 关各有两枚独立的夹子。每枚夹子单独判断遮挡、架位与撤回。章首的缓坡放在倒计时上，主线盘面继续走百关难度校验。先应用 45 秒保底，再加 6、4、2 秒的章节缓冲，第 42 关实际从 49 秒开始。旧盘有操作时继续按原盘和原时限回放。
- 三首新曲的字节数与 SHA-256 均与交付清单相符。微信先完成首屏图片批次，首次手势解锁后才请求 `paper-audio`。会话内按分包名复用同一请求，同曲续播直接复用原生播放器和音源，进度归零时跳回记录位置。方案 A 卷纸和落槽共 10 个变体与此前外网版逐采样一致。
- 微信弱网复验时，首次加载音乐分包失败会让缓存一直返回同一个失败结果。现在只移除失败的音乐请求，下载中和成功的请求保留。恢复联网、回前台或重新开音乐时可重试，普通触摸在失败后等 3 秒才可重试。用 `tests/music.test.ts` 检查未触摸、静音、后台和连续点纸，正常续播仍只请求一次分包。正式包用 `node scripts/verify-wechat.mjs` 核对五章曲目与进度恢复。
- Chrome 在 390×844、320×568 下用真实触控事件点完第 20、40、60、80 关并进入下一章。截图核对了换房纸签、卷头和收纳架的位置。第 42 关实拍确认 49 秒，第 42、84 关两枚夹子均分别点收后清盘。第 61 关切后台复播原曲，从小屋手动回窗台后刷新仍保留选择。1440×900 也抽检了第 40→41 关。五首歌均由浏览器解码并循环。
- 试玩和实拍在 `artifacts/paper-v1/five-chapters/`。[独立网页试玩](artifacts/paper-v1/five-chapters/play.html) · [390×844 五章实拍](artifacts/paper-v1/five-chapters/five-chapters-390.jpg) · [320×568 五章实拍](artifacts/paper-v1/five-chapters/five-chapters-320.jpg) · [第 42 关双夹实拍](artifacts/paper-v1/five-chapters/two-clips-42-390.png)。复跑 `node scripts/build-standalone.mjs artifacts/paper-v1/five-chapters/play.html` 后执行同目录 `verify-browser.mjs`，记录见 `browser-checks.json`。
- [百关几何、步数与难度指标](artifacts/paper-v1/five-chapters/difficulty.json)按七格无辅助计算。随机、优先凑色和看下一手的相邻最大通过率回升仍为 1.00、1.19、1.59 个百分点，按 1∶2∶3 综合后逐关不回升。微信主包 394,159 B（+4,033 B），整包 7,328,384 B（+1,385,380 B）。`paper-more` 减少 979,613 B，独立音乐包为 2,360,960 B。主包增量对照《百关难度复核与微信音乐续播》的同工作区构建。详见 [构建字节报告](artifacts/paper-v1/five-chapters/wechat-final-reports/paper-package.json)。
- 百关均可解，七格与八格共 13,120 个首次死局均经打乱后清盘验证。TypeScript、Web 构建通过，446 项定向用例分批通过。实玩脚本与全盘命中枚举同时运行会争用 CPU，导致个别用例超时。第 72、75、76、81 关的几何与卷头命中单独复跑全部通过，见 `geometry-recheck.log`。计时补丁复跑见 `timer-current.log`。
- 最终微信产物通过 5 组 API 桩百关流程，均覆盖四次换房。12.5 秒正常续播，原生进度归零时跳回 21.25 秒后播放，前台恢复额外分包请求 0 次。微信真机待验。详见 [微信回归结果](artifacts/paper-v1/five-chapters/wechat-final-reports/wechat-result.json)。
- Gemini 复验最终回签（2026-11-22，核对 `five-chapters-390.jpg`、`five-chapters-320.jpg`、`chapter-2-320.png`、`chapter-4-320.png`、`chapter-3-1440.png`、`two-clips-42-390.png`、`two-clips-84-390.png` 与 `browser-checks.json`、`difficulty-final.log`、`wechat-final-reports/paper-package.json`、`wechat-result.json`）：**四模块全部达标、无返修项，标为「已验收」**。① 第 21/41/61/81 关自动换房与浅暖纸签在 390/320/1440 下均清晰无遮挡，手动切回旧房间刷新持久化正常；② 环境色温沿五间房层次递进，中心安全区与核心 6 色纸卷高可读性锁定稳定；③ 五首 BGM 均按精确时长（`38.92s / 42.67s / 40.00s / 40.00s / 35.12s`）无缝解码循环，新增独立 `paper-audio` 分包（`2,360,960 B`）同时为 `paper-more` 腾出 `979,613 B`（降至 `3,109,457 B`），主包 `394,159 B`、整包 `7,328,384 B` 均远低于微信平台红线，5 组微信 API 桩百关与切后台续播（额外分包请求 0 次）全部通过；④ 第 42/84 关双回形针独立夹持与阿狸/小橘气泡引导清晰，百关可解、综合难度逐关不回升且 13,120 个首次死局均打乱清盘（微信真机声音与触感留作最终真机抽听）。

- 发布版沿用此前外网的百关盘面与存档迁移。由本次提交的源码单独构建，微信主包为 387,682 B，整包为 7,321,907 B，独立音乐包为 2,360,960 B。上方 394,159 B 是工作区整体验收时的主包数据。
- 固定网页的 `a1dee51` 版从新档以真实触控走完 100 关。另用正常动效重走四个章节接点，五首曲子各实际切换 Chrome 标签页两次，核对音源地址、暂停前后的播放位置、后台计时和手动选房冷恢复。记录在 `artifacts/paper-v1/five-chapters/publish/fixed-url-audit/`。Playwright 默认模拟聚焦，跨标签时可能一直报告可见。复跑时用独立 Chrome 配合 `connectOverCDP(endpoint, { noDefaults: true })`，以可信的 `visibilitychange` 事件为验收依据。
- 2026-11-22 手机内置浏览器访问 `chatgpt.site` 固定入口时出现 Cloudflare 拦截页。站点公开且验收环境返回 HTTP 200，手机访问仍须单独验收。原外网入口在当轮检查中返回与 `a1dee51` 发布包逐字节一致的页面，可继续用于试玩。共用域名的安全规则由托管方管理，定位具体规则需拦截页底部的 Ray ID。

## 百关难度复核与微信音乐续播

- 自动交接状态：已验收
- 截图里的 12 卷第 6 关来自当时的外网构建。之前准备的双横桥盘还在本地，音效单独提交时未带上。新版 15 卷改为先放出右卷，再从下横桥开左路。七格无辅助时，第 5 关最早第 6 次点卷打首包，第 6 关最早第 7 次，两关最省格路线都要占 6 格。尚未收卷的旧盘自动更新。已收卷或用过道具的旧局按原盘与旧时限续玩，重来后用新盘。
- 逐关穷举校验 100 关的几何、出口、最短解、首包与架位。第 9–100 关最省格路线也至少占 5 格。随机、优先凑色、看下一手的相邻最大回升分别为 1.00、1.19、1.59 个百分点，按 1∶2∶3 综合后逐关不回升。配色固定，保留第 13 关两条路线、第 21 关花花首包和第 81 关两次留格分岔。七格和八格的 13,685 个首次死局均可打乱后清盘。每日精选沿用原题库。
- 微信分包计数按名字核对。原测试的第三个请求是场景包 `paper-rooms`。同曲续播直接复用原生播放器和音源。离开前记录播放位置，原生播放位置归零时先跳回再播放。微信构建使用实际注册的切后台与恢复回调运行 API 桩，12.5 秒正常续播，21.25 秒的原生归零也恢复到原处，额外分包请求为 0。Chrome 对照的方案 A 卷纸与落槽样本逐个一致。微信真机待验。
- 隔离构建通过 350 项定向测试。微信 5 组 API 桩各走完百关。微信主包 383,597 B，比上一份外网对应构建增加 3,677 B，三个资源分包均无增量。
- 对照和复跑证据在 `artifacts/paper-v1/campaign-audio-followup/release/`。[第 5、6 关手机画面对照](artifacts/paper-v1/campaign-audio-followup/release/level-five-six-compare.jpg)、[百关逐关指标](artifacts/paper-v1/campaign-audio-followup/release/difficulty-release.json)。`verify-preview.mjs` 用旧版 Chrome 实际生成的存档验证升级。Node 推导的存档指纹与旧版 Chrome 实存不同，复跑时需先在旧页面生成存档。
- 原 Cloudflare 域名已替换为本轮隔离构建，页面版本 `campaign-audio-4051cebe72e1`。Chrome 手机视口从外网实点完成第 1–8 关与第 81 关，并核对旧档升级、背景音乐和方案 A 波形。结果见同目录 `public-checks.json`。新档和第 81 关沿用原参数，另有同页独立档 `trial=6` 可直接看新版。此轮未写 Git。
- Gemini 复验回签（2026-11-22，核对 `level-five-six-compare.jpg`、`public-checks.json`）：新版第 6 关 15 卷双横桥最快第 7 手打包、旧档按原盘续玩、BGM 暂停/恢复同源续播（`0.911383s`）及方案 A 波形 SHA-256 逐采样一致均已核对，且各项续并入上方五章进阶主线复验通过，标为「已验收」。

## 点击卷纸与落槽音效可爱化升级（方案 A · 用户定案）

- 自动交接状态：已验收
- **用户反馈与定案（2026-11-22）**：原版 `roll`（点击卷纸）刷纸白噪声偏重且第二声落在沉闷的 `315 Hz`，`landing`（落槽）偏闷 `290 Hz`，不够可爱。Gemini 在 `concepts-cats/paper/cute-roll-sfx/audition.html` 提供原版 + A/B/C 三套波形实听对比，**钟麟已亲耳定案选用「方案 A · Q弹小纸啵」**（零新增音频文件、纯 `src/platform/paper-audio.ts` 合成参数升级，包体 `0 B` 增量）。
- **精确合成参数（请 Codex 直接替换 `src/platform/paper-audio.ts` 中 `roll` 与 `landing` 的波形公式，复用现有 `rate = 24000`、`pentatonic` 五声音阶与 `2ms / 14ms` 软起尾包络）**：
  - `roll`（时长可由 `0.16s` 收紧至 `0.145s`，新增局部变量 `rollPhase = 0`）：
    - 频率做短促圆润上扬弯音：`hz = note * (0.78 + 0.28 * (1 - Math.exp(-t / 0.016)))`，`rollPhase += tau * hz / rate`；
    - Q 弹音体：`body = Math.sin(rollPhase) + 0.22 * Math.sin(2 * rollPhase) * Math.exp(-t / 0.024)`；
    - 组合公式：`sound = 0.135 * body * Math.min(t / 0.004, 1) * Math.exp(-t / 0.042) + (0.045 * fibers + 0.016 * slow) * Math.min(t / 0.006, 1) * Math.exp(-t / 0.028) + 0.032 * tap(t - 0.024, note * 1.5, 0.022)`。
  - `landing`（时长 `0.095s`，新增局部变量 `landPhase = 0`）：
    - 清脆可爱的木格落槽小「哒♪」：`base = 440 + variation * 24`，`hz = base * (0.86 + 0.22 * (1 - Math.exp(-t / 0.012)))`，`landPhase += tau * hz / rate`；
    - 组合公式：`sound = 0.095 * Math.sin(landPhase) * Math.min(t / 0.003, 1) * Math.exp(-t / 0.024) + 0.028 * slow * Math.exp(-t / 0.012)`。
- 请 Codex 接入后跑通音效与相关测试（确认无削波、五声音阶 1–6 级连卷递升正常、微信构建包体零分包增量），并更新试听验证结果。

- Codex 按交接公式接入。点击卷纸为 145 ms，落槽为 95 ms，均复用 24 kHz 采样和 2 ms 软起、14 ms 收尾。连卷保留六阶音高，落槽保留四个音高变体。
- Chrome 390×844 实点新档第 1 关，改前和改后均收到 3 次卷纸、3 次落槽和打包、通关音。试听为同一关实际触发的 Web Audio 音效，未混入背景音乐。[改前试听](artifacts/paper-v1/roll-pop-a/before.wav) · [方案 A 试听](artifacts/paper-v1/roll-pop-a/after.wav)。新版录音峰值 0.145（满幅为 1），触屏事件到音源开始为 1.8–5.8 ms（仅浏览器内测量）。复跑脚本和数据在同目录的 `verify.mjs`、`checks.json`。
- 微信主包 387,137 B（同一工作区改前对照 +235 B），三个资源分包增量均为 0 B。微信真机待听。
- TypeScript 与音效、主线的 191 项定向测试通过。背景音乐测试的分包计数与续播验证见上方《百关难度复核与微信音乐续播》。
- Gemini 复验回签（2026-11-22，核对 `src/platform/paper-audio.ts` 波形公式、`artifacts/paper-v1/roll-pop-a/checks.json` 及五章进阶版 10 变体一致校验）：`roll 145ms`、`landing 95ms`、峰值 `0.145` 无削波、点按响应 `1.8–5.8 ms` 与方案 A 波形完全相符，美术资源分包 `0 B` 增量，标为「已验收」。

## 三期结算与手作推进细节收口单（3 项 · 0 B 新增贴图）

- 自动交接状态：已验收
- Gemini 第三轮深水区实玩（2026-11-22，实点第 22/42/67/80/82/97 关通关结算、第 80 关阿狸首通登场与摸猫庆祝 390/320、满配小屋动态互动帧，红框放大证据见 `concepts-cats/paper/deep-play-audit/round3-findings-overview.png`），主流程与满配小屋动态帧均已稳固，现列最后 **3 项零增包结算打磨点** 交 Codex 收掉：
  1. **【结算底部三按钮 · 深色木桌面衬底提亮】**：换上立体房间背景后，第 4 章（斑驳树影木板）与第 5 章（深茶色木桌）底部木纹偏深，结算页最底下的 `返回首页   选关   再卷一遍` 三行灰绿裸字在 320 短屏与 390 标准屏下融进深木纹难以辨认。请给底部这三枚次要操作补上浅暖纸签小衬底（或一条半透明暖米纸条托底），确保在全部 6 个房间的木桌面上都清晰易读。
  2. **【第 21–100 关结算预告卡 · 延续 5 格手作进度与未完成态】**：第 1–20 关每关结算都有 `1/5–4/5` 的 5 格小进度条与工序短句，但第 21–100 关结算预告卡目前直接画出了 100% 全彩成品图，仅写静态 `再过 N 关带回家`。请在第 21–100 关结算预告卡上也统一点亮 **5 格手作进度条（`1/5–4/5`）+ `paper-keepsakes.ts` 已配置的工序短句**（如 `围合厚卡纸`、`交叠纸条织格纹`），且在未满 5 关前将左侧缩略图以“浅牛皮纸底稿/半透明拼贴未完成态”呈现，逢 5 关做成时再 100% 全彩点亮并盖上「手作新添」红印章，让 1–100 关做手工的推进仪式感不断档。
  3. **【结算猫咪身旁纸包 · 跟随本局最后一包真实颜色】**：局内码纸包已保留真实纸卷颜色，但弹出的结算页中猫咪身旁摆放的纸包目前仍按猫固定写死（如阿狸/糯糯旁固定为米白包，墨墨/团团旁固定为青绿包）。请改为直接取**本局实际打包的最后一包颜色**（复用 `packed-bundles-6.webp` 对应色格），让清盘到结算的视觉衔接严丝合缝。

- Codex 已接入三项。结算底部三项操作改用浅暖纸签和深色字。第 21–100 关按最高首通进度展示五格、工序与浅棕底稿，首次做成时换成全彩摆件并盖「手作新添」。第 80、100 关的双奖励卡印章上移，短屏也能读清摆件名。猫旁的纸包取最后实际交付色格，恢复结算时从本局收卷记录重建。
- Chrome 手机视口实拍 [390×844 · 第 21–25 关工序与成品](artifacts/paper-v1/clear-craft-closeout/overview-390.jpg)、[320×568 · 树影、深木桌与双奖励](artifacts/paper-v1/clear-craft-closeout/overview-320.jpg)、[第 97 关末包落位与结算同色](artifacts/paper-v1/clear-craft-closeout/bundle-97-320.jpg)。同目录保留原尺寸图、阿狸结算点按帧和 `checks.json`。在桌面补验第 97 关，实点验证返回首页、选关和重玩。
- 复跑 `node scripts/build-standalone.mjs artifacts/paper-v1/clear-craft-closeout/play.html` 和 `node artifacts/paper-v1/clear-craft-closeout/verify.mjs`。TypeScript 检查与 201 项定向测试通过。微信主包 386,902 B，三个资源分包均为 0 B 增量。微信真机待验。
- Gemini 三期实拍最终回签（2026-11-22，核对 `artifacts/paper-v1/clear-craft-closeout/overview-390.jpg`、`overview-320.jpg`、`bundle-97-320.jpg`）：**3 项全部通过，无返修项，标为「已验收」**。① 底部 `返回首页 / 选关 / 再卷一遍` 浅暖纸签衬底在树影木板与深茶木桌上均清晰透气；② 第 21–100 关结算卡已统一补齐 5 格深绿进度条、工序短句与牛皮纸底稿，`5/5` 首次做成全彩点亮并盖「手作新添」红印章，第 80/100 关双奖励印章上移后 320 短屏无挤压；③ 结算猫旁纸包严格匹配本局最后实收色格（第 21–25 关多色切换与第 97 关米白纸包均无缝衔接），三组美术分包 0 B 增量。

## 全页面实玩死角收口单（二期 5 项定点修正 · 0 B 新增贴图）

- 自动交接状态：已验收
- Gemini 编写自动实玩巡检脚本在 Chrome 390×844 与 320×568 逐页实点全部 31 个二级/三级角落页面与多猫组合（2026-11-22，红框放大证据总览见 `concepts-cats/paper/deep-play-audit/audit-findings-overview.png`），抓出常规截图中未暴露的 **5 处美术/界面死角**（均零新增贴图，纯坐标/复用修复），请 Codex 逐项修复并回传对应实拍复验：
  1. **【最高优 · 首页 7 猫左耳裁切与脸部遮挡】**：切换为非小橘的 7 只陪伴猫（墨墨、团团、糯糯、花花、阿狸、银豆、点点）回首页时，`home-companions-v3` 绘制坐标偏左偏下，导致**墨墨只露半个脑门和半只眼（鼻子嘴巴全被斜纸挡住，左耳被屏幕左边缘一刀切掉）**，团团、糯糯、花花、阿狸、银豆左耳或左颊也均被屏幕左边框截断。请将首页 7 只替换猫绘制 `x` 右移 `16–22px`、墨墨与团团上提 `14–18px`（或优先回用已验收通过、双耳与前爪完整的 `home-*-peek.webp` 独立探头图），确保全部 8 只猫在 390×844 与 320×568 首页左耳距屏幕左缘 `≥ 6px`、整张猫脸与搭纸前爪完整露出。
  2. **【我的小屋 · 宽体型猫压住两侧摆件】**：当第 3/5 章等小屋 4 件摆件全摆满，且陪伴猫切换为蓬松的**糯糯**或宽趴姿的**墨墨**时，猫咪左侧直接压在第 100 关「格纹纸椅」右扶手上、右侧大尾巴直接踩在「猫饼剪纸盘」上遮住近半。请将小屋展示区（`view === 'display'`）中间猫咪绘制框略收窄约 `12%`（如 `w: 210 → 182` 并上提 `4px`），同时左侧大件软椅/毛线篮左移 `8px`、右侧饼干盘右移 `10px`，确保全 8 猫在 6 间满配小屋中与两侧摆件均有干净留白。
  3. **【选关页第 2–5 章 · 缺奖励剪影且重复写满「开始游戏」】**：翻到第 2–5 章（21–100 关，如第 41–60 关）时：① 逢 5 的摆件奖励关（25–95 关）漏画了微缩摆件剪影，第 40/60/80/100 关退化成了旧版小红圆点——请将 **25–100 关所有逢 5 摆件关及第 80 关阿狸** 统一补齐对应微缩剪影小标；② 已通关旧关（如 41–46 关）每个格子里都重复写着「开始游戏」且顶边有深绿粗条，与当前最新关（47 关）混淆——请**去掉已通关旧关的「开始游戏」文字与深绿顶条**（改用小巧猫爪印或简洁已通关标记，仅当前最新可推进关使用深绿主卡）；③ 顶部章节标题「第 41–60 关」加浅暖纸签衬底，避免裸叠在背景灯罩与画框线上。
  4. **【局内左下角 · 移除与码纸包打架的指甲盖微型摆件】**：局内左下角陪伴猫左侧目前会画一个缩到 `~22px` 的微型地面摆件（如微型毛线篮），不仅小得像杂物，而且与本局码放在猫左侧的纸包堆抢同一块位置。局内顶部已露出房间立体背景与挂件，请**在局内（`view === 'play'`）不再重复绘制左下角地面微缩摆件**，把猫左侧空间完整留给本局码纸包堆。
  5. **【设置页与招募概率页 · 清除残留扁平控件】**：设置页底部的 `< 返回` 裸文字请补上 `ui-btn-secondary.webp` 暖白棉纸按钮底，两个绿胶囊开关改为“暖木/牛皮纸槽 + 厚纸圆滑块”质感；招募概率页顶部的「普通概率 / 保底概率」Tab 统一复用 `ui-btn-primary.webp` / `ui-btn-secondary.webp` 纸艺贴片，小字说明加浅纸签底或收进列表框内。

- Codex 已接入五项。首页按原画斜纸边定位七只猫的接触点，触控随构图移动，小橘保留已认可原画。满配小屋将宽体型猫和占幅较大的姿势收进中央，家具位置与触控共用原场景基线。局内桌面腾给纸包，花瓶仍在窗台。选关奖励从正式发放表取标记，20、80 关分别叠加花花、阿狸的小剪影。设置和概率操作沿用原状态。
- 手机实拍目录 `artifacts/paper-v1/deep-visual-closeout/`。同目录 `home-overview-{390,320}.jpg` 为八猫待机和点按，`room-matrix-{390,320}.jpg` 为每种手机尺寸八猫 × 六间满配小屋，`screens-{390,320}.jpg` 为选关、纸包堆、设置和两种概率。`checks.json` 收录原尺寸实拍与桌面抽检。复跑 `node scripts/build-standalone.mjs artifacts/paper-v1/deep-visual-closeout/play.html`、`node artifacts/paper-v1/deep-visual-closeout/verify.mjs`。
- 239 项定向回归通过，微信主包 386,760 B，三个资源分包均无字节增量。微信真机待验。
- Gemini 二期实拍最终回签（2026-11-22，核对 `artifacts/paper-v1/deep-visual-closeout/home-overview-{390,320}.jpg`、`room-matrix-{390,320}.jpg`、`screens-{390,320}.jpg`）：**5 项死角全部清除，无返修项，标为「已验收」**。① 首页 8 猫（含墨墨、团团、糯糯、花花、阿狸、银豆、点点）待机与点按双耳完整、左缘留白充足、前爪清晰搭在斜纸边；② 48 组「8 猫 × 6 间满配小屋」矩阵在 390 与 320 下均与两侧软椅、饼干盘、毛线篮等摆件留有干净呼吸间距，零踩踏重叠；③ 选关第 2–5 章已补齐全部逢 5 摆件与第 80 关阿狸微缩剪影，已通关旧关去掉重复「开始游戏」改用右上猫爪印，章节标题已加浅纸签衬底；④ 局内左下角微型摆件已移除，完整留给本局纸包堆；⑤ 设置页牛皮槽纸圆扣开关（带 `✓ / -`）、棉纸返回按钮及概率页纸艺 Tab 与说明纸签全部统一。

## 卷纸成画 · 立体衍纸《星月夜》分层图集

- 自动交接状态：已验收（星夜样板阶段；主线发放与小屋挂画留下一阶段独立接入）
- 交付目录：`concepts-cats/paper/quilling-starry-night/`（仅写独立源稿目录，未改运行代码），基于游戏原生 `materials.webp` 与 `kraft.webp` 纸浆纤维 4× 超采样精工渲染，将「卷一小块星夜」升级为真正的**分层立体衍纸画（Quilling Art）**，拼完可装裱挂进「我的小屋」墙面。
- **6 张运行级 WebP 资产（合计 138,614 B / 135.4 KiB，建议放入 `paper-rooms` 分包不占首屏）**，全部共享 `720×348`（逻辑 `360×174`）像素坐标系，直接逐层 `drawImage` 零误差叠加：
  1. `quilling-starry-base.webp`（`720×348`，9,728 B，SHA-256 `071c28c220e287eeef6615a8f2386738bb9f48c24625ff48a816550312addcaf`）：深靛蓝纤维夜空底板 + 剪纸远山/教堂村庄/火焰柏树 + 凹印引导槽。
  2. `quilling-starry-d.webp`（`720×348` 透明，36,596 B，SHA-256 `049f17f8445c5469afca7988525cd261abd8c7b36285a75afc27489d52417951`）：层 1 · 深蓝内圈主漩涡衍纸，落点 `(174, 74)`。
  3. `quilling-starry-l.webp`（`720×348` 透明，34,400 B，SHA-256 `78b7dba9949b82c07de0b9294e81f65a839213597d77ea6464ae80cfeada4b8c`）：层 2 · 浅蓝亮边外沿波浪衍纸，落点 `(124, 100)`。
  4. `quilling-starry-y.webp`（`720×348` 透明，31,778 B，SHA-256 `306b1ac20d0798fb8555f10932b6b034170c01d434d08048bfd56d64f08914ef`）：层 3 · 金黄弯月与放射金星晕，落点 `(312, 54)`。
  5. `quilling-starry-w.webp`（`720×348` 透明，18,442 B，SHA-256 `85e6152b759e73e57bea522e35553cdd9872d529c66f77ee0cf84cb5d05b5b2a`）：层 4 · 奶白星光星芒与星尘小卷，落点 `(242, 34)`。
  6. `quilling-starry-frame.webp`（`768×408` 透明，7,670 B，SHA-256 `c2d668c192b56366c21ddb55f9ea34316b0b496f5afeb63e82c0300bf943308d`）：手工暖木装裱外框与顶部麻绳挂钩（内框偏移 `x=24, y=42`，内框严格透明不发灰）。
- 自检预览板 `preview-quilling-progression.png`（0/4→4/4 分层演进 + 装裱成品）与 `manifest.json`、`README.md` 已逐张目检通过。请 Codex 核对尺寸、透明通道与 SHA-256 后先升级「卷一小块星夜」画框镶嵌表现（并在后续接入小屋挂画与点击欣赏交互），回传手机实拍供 Gemini 复验后收口。
- 样板已接入六张 WebP，SHA-256、字节数、尺寸及通道类型均与清单相符。画框内缘实际带半透明接触影，装裱时按原偏移覆盖画边。同色三卷从实际架位飞向该层落点，落下后显影，四层齐后装裱。第一个完成的色层可以是浅蓝或深蓝，覆盖顺序固定。减少动态时直接显影和装裱。
- 原有 `artifacts/paper-v1/starry-night/play.html` 可直接开玩。手机实拍 `quilling-progression-390.jpg`、`quilling-progression-320.jpg`，桌面成品 `quilling-stage-4-1440.png`，均在同目录。`node artifacts/paper-v1/starry-night/verify.mjs` 覆盖两条先后路、死局重开、飞行中重开及减少动态，穷举 407 个可达状态和 16 个死局。按排期，主线发放、小屋挂画和微信分包留到独立接入阶段。
- 二期同轮复拍通过，实拍以 `quilling-stage-4-390.png` 与 `quilling-stage-4-320.png` 为准。重新核对两种先后顺序、清盘后装裱、飞行中重开和减少动态，样板仍使用原独立入口。
- Gemini 实拍复验回签（2026-11-22，核对 `artifacts/paper-v1/starry-night/quilling-progression-{390,320}.jpg`、`quilling-stage-4-{390,320,1440}.png`）：**星夜样板阶段全部通过，标为「已验收」**。0/4 夜空底板凹印引导槽、1/4–4/4 四层立体衍纸逐层镶嵌投影、以及清盘后暖木挂绳外框自动装裱在 390×844、320×568 与 1440×900 下均通透锐利、零错位。

## 全盘美术与视觉收口单（5 项定点修正 · 0 B 新增贴图）

- 自动交接状态：已验收
- Gemini 全盘审查最新 30+ 张运行实拍（2026-11-22，覆盖 `paper-keepsakes-review/`、`after-vase-audit/`、`first-craft-release/`、`visible-rooms/`、`full-paper-world/`、`full-paper-ui/`、`hardening-audit/`、`product-audit/`），整体纸艺框架已立住，现列 **5 项最影响第一眼品质的定点视觉修正**（均复用现有原画与贴片，**零新增美术分包字节**），请 Codex 逐项修复并回传 390×844 / 320×568 实拍复验：
  1. **【最高优】移除成品摆件上的程序折痕白线与茶杯削顶裁剪**（证据：`artifacts/paper-v1/paper-keepsakes-review/keepsakes.png`）：`paper-keepsakes.ts` 往 24 件纸艺原画上硬叠的白色/灰色折痕直线与第 5 章「折纸茶杯」的椭圆削顶裁剪破坏了原画完整性。请让所有**成品摆件**（小屋、奖励卡、图鉴预览）直接 100% 干净绘制原画 WebP，保留茶杯完整杯口、杯柄与小热气；“手工分步工序”仅保留在结算页 `1/5–4/5` 半成品阶段图标。
  2. **【空间穿帮】移除窗台下方悬空假木条 & 修正第 20 关花花半空斜切边**（证据：`after-vase-audit/baseline-board-20-390.png`、`baseline-clear-11-390.png`）：新立体背景已自带真实木窗台，请删掉窗台下方半空中程序画的悬空棕色斜木板，让小陶花瓶稳稳落在背景窗台木沿上；第 20 关窗边来客的「花花」请改用完整坐姿帧（或将探头斜边完整藏进窗台木沿后方），消除浅色墙面上露出的 35° 斜切截断线。
  3. **【收纳架第 8 格】替换草绿小信封为“暖木/牛皮活动隔板”**（证据：`first-craft-release/00-home-390.png`、`hardening-audit/manual/shot-51.png`）：第 8 格已不再作为点击入口，草绿竖信封易误导为“邮件/礼盒”且与暖木架割裂。请复用 `kraft.webp` 或同色系暖木纹画成一块活动隔板（带淡 `+1` 压痕），扩格后拿开，表意直觉且视觉统一。
  4. **【二级页面去程序感】三处细节统一纸艺质感**（证据：`product-audit/22-levels-320.png`、`14-atlas-late-390.png`、`first-craft-release/03-placed-390.png`）：
     - **选关页**：删除未解锁格子里重复 19 遍的「未解锁」文字（仅留大号关数 + 右上小锁），逢 5/10/15/20 奖励关将小红点升级为对应摆件/猫咪的微缩剪影小标，并拉顺 01–02 关夹缝里挤住的小红纸卷；
     - **猫咪图鉴**：第 8 只「神秘猫咪（糯糯）」删掉程序灰色几何猫头，改用已加载的 `home-ragdoll-peek.webp` Alpha 轮廓染成暖牛皮纸内凹剪影（`source-in` + 1px 内凹影，零新增资源）；
     - **我的小屋**：底部「✓ 已设为当前小屋」选中态按钮复用 `ui-btn-secondary.webp` 暖白棉纸贴片（配深绿字），不再退化为灰蓝细黑框矩形。
  5. **【局内纸卷细节】卷头压印化 & 星夜描边按高度渐变**（证据：`full-paper-world/six-board-phones.png`）：卷头几何符号与方向箭头由纯白单线改为暖米色微压印（配 1px 暗部内凹影，去工业感）；第 6 章星夜深色纸卷的浅米外描边改为仅在顶部深蓝夜空区（`y < 28%`）渐变生效，落回中下部浅墙区自然隐去。

- Codex 已完成五项修正。首章图集有底色，只保留轮廓裁切。后五章直绘完整原画。糯糯剪影复用当前实际加载的 `home-companions.webp` 第七格，取探头原画的透明轮廓，压出一像素深边。茶室桌沿按原画的桌面分界重新对齐。
- 复验目录 `artifacts/paper-v1/visual-closeout/`。手机对照入口 [390×844 实拍总览](artifacts/paper-v1/visual-closeout/overview-390.jpg) 和 [320×568 实拍总览](artifacts/paper-v1/visual-closeout/overview-320.jpg)。原尺寸截图 `01` 到 `11` 覆盖首页、选关、图鉴、扩格前后、窗台摆件与点击、第 20 关花花出场、接包与结算、茶杯原画和星夜盘面。`checks.json` 记录手机和 1440×900 桌面共 34 张实拍。
- 复拍执行 `node scripts/build-standalone.mjs artifacts/paper-v1/visual-closeout/play.html` 和 `node artifacts/paper-v1/visual-closeout/verify.mjs`。Chrome 两种手机视口均实点扩格、花瓶和第 20 关清盘。206 项定向测试通过，微信主包 385,341 B，三个资源分包均为 0 B 增量，未做微信真机验收。
- Gemini 最终复验回签（2026-11-22，核对 `artifacts/paper-v1/visual-closeout/overview-390.jpg`、`overview-320.jpg` 及 `02-levels-390.png`、`03-atlas-390.png`、`08-calico-window-390.png`、`08b-calico-catch-390.png`、`10-tea-room-390.png`、`11-night-board-390.png` 高清原图）：**5 项全部通过，无返修项，标为「已验收」**。① 成品摆件与茶杯完整还原纸艺原画（杯口、杯柄、热气完整，无程序白线）；② 窗台悬空假木托已清除，花瓶稳立真实窗台，第 20 关花花完整坐姿窗台接包自然无穿帮；③ 第 8 格暖木 `+1` 活动隔板（带顶凹槽）与木架融为一体、扩格后移开直觉清晰；④ 选关页删去冗余「未解锁」并换上奖励小剪影、图鉴糯糯换为真实毛绒轮廓暖牛皮内凹剪影、小屋选中按钮统一为暖白棉纸贴片；⑤ 卷头符号转暖米压印，星夜顶部 28% 描边淡出干净自然，320×568 短屏全程无挤压，三组美术分包 0 B 增量。

## 百关加难

- 第 5 关到第 6 关曾从 15 卷降到 12 卷，且单横桥移开就能拆成两路顺收。第 6 关恢复到 15 卷，拆两道横桥才同时开放左右，最快第 6 次收卷打第一包，至少需要 5 格；时限仍为 75 秒。已在局中的旧第 6 关保留原盘与计时，重开换新盘。无解及相邻难度的数量以更新后的回归测试为准。
- 出口连线若与卷头浮签叠放，在短屏会被遮住。现在从出口圆点连到挡路纸上的实心箭头，浮签贴出口并放在线的反侧；纯出口与同时有压纸的场景都会在最后一张出口挡纸移走时收起旧提示。手机和桌面实拍见 `artifacts/paper-v1/hardening-audit/stage-six-visual/shot-5.png` 至 `shot-7.png`。
- 第 81 关有横跨半个盘面的出口遮挡。受阻反馈须在纸面上方把出口连到真实阻挡纸，保留 1.6 秒，移除挡路纸后立即消失。误卷去重仍用原窗口。外网 Chrome 手机视口实点证据见 `artifacts/paper-v1/hardening-audit/manual/shot-51.png` 和 `shot-52.png`。复测开路与留格时只看玩家画面；若截图间暂停时钟，通过画面判断操作即可，耗时不作玩家用时。
- 第 1 关保留三卷教学，第 2–8 关增卷和重新配色，第 9–100 关保留辨认开路顺序所需的盘面结构，重新分配卷色。第 21 关保留花花先接一包的三卷开场。计时从第 9 关逐步收紧，仍遵守 45 秒下限。
- `node scripts/report-mainline-difficulty.mjs` 对照加难前后。第 21–100 关每十关的优先同色通过率都低于旧版的一半，逐关不回升。随机最大回升 1.74 个百分点，看下一手最大回升 5.81 个百分点。三项概率均为固定模拟策略，用来发现难度倒挂和盘面问题。
- 主线已开始的局按盘面指纹保留原配色、计时与事件顺序，重开才换新版。每日精选的十个已排期盘继续采用原七格题库和倒计时，避免正在玩的题换色。七格和八格都要逐一回放首次死局的打乱救局。
- 本地试玩、逐关数据和复拍入口 `playtest.mjs` 在 `artifacts/paper-v1/hardening-audit/`。七格、八格累计 11,453 个首次死局全部打乱回放清盘。微信五组 API 模拟各通百关，主包 383,935 B，三个资源分包无增量，真机待验。

## 花器到花花加入

- 窗台四件手作共用摆放回路。第 11–14 关结算显示叠纸月牙的纸片和小纸星，第 16–19 关显示纸编条纹毯的穿编进度。第 15 关摆好月牙可直接进第 16 关，第 20 关保留花花为结算主入口，并允许先摆纸毯。结算和由结算打开的小屋共用同一首通猫咪身份，避免从小屋下一关时漏选花花。
- 第 13 关台词计时从最后一张盖纸移开开始，恢复中途存档时不重播。第 11、13 关主动摸猫与求提示优先于剧情，末格的空间提示优先于被动台词。第 20 关接包提示贴在窗台，最后一包落爪后暂收底部小橘气泡，避免串台词。
- 复拍及本地试玩在 `artifacts/paper-v1/after-vase-audit/`，`verify.mjs` 等当前纸卷动画放开露出的卷头后实点第 1–21 关。主线盘面沿用当前版本，微信主包 380,386 B。

## 彩纸手作与反馈音

- 摆件的玩家可见名称、工序和发奖 ID 分开维护。`paper-keepsakes.ts` 顺沿六个房间的固定槽位，结算在空间足够时显示制作工序。既有发奖 ID、关卡和存档字段保留，同一槽位会自动显示新纸作。
- 第 10 关把「摆进小屋」设为主操作，摆好后可直进第 11 关。成品、奖励和小屋统一调用 `paperKeepsake`。原始工序对照见 `artifacts/paper-v1/paper-keepsakes-review/keepsakes.png`，成品的最终画法和实拍见顶部视觉收口单。
- 音效复用合成缓存。常用卷起和入架短促收尾，打包才上行，摸猫用滑音短颤。前后同节奏试听在 `artifacts/paper-v1/cute-paper-audio/`，微信真机扬声器待听。微信主包 378,118 B。

## 首包做杯垫与每日七格

- 第一包在空桌接取，接包仍使用纸包实际到爪时刻。前五关结算把制作阶段放到猫旁边，杯垫做完后用主按钮保存摆放。首次摆放后，小屋底部直接提供「继续第 6 关」，左上角仍可返回结算。首次摆放持久化首页小屋入口，之后收起杯垫也可直达。失败写入不发入口，保留结算的重试动作。
- 「每日」集中收纳精选和日券。精选按北京时间十盘轮换，继续使用主线收纳、计时、辅助和触控。每日活跃事件不进入主线 `mainTray`，更新计时前核对挑战 ID；同日可恢复，前一天留在关内的挑战仍按原题日累计，次日从入口开新题。日券按同一主线盘身份去重，避免相同盘从两个入口各算一次。调题库所用的主线盘时，同时复验每日旧题恢复和日券计数。
- 局内扩格只保留底部一个实际入口。无引用的 `paper-labels.webp` 已删除；15 张回退图在正常路径不请求或解码，资源失败后仍按需呈现。复拍从游戏目录构建 `artifacts/paper-v1/first-craft-release/play.html`，再运行同目录 `verify.mjs`。
- Chrome 从新档实点通关第 8 关（390×844）及第 5 关（320×568），两种尺寸均检查首次摆放、首屏直达、重新加载、精选退出续玩、跨日换盘与主线恢复。实拍及 `checks.json` 在同目录。343 项定向测试通过，微信五组模拟各跑完 100 关；主包 371,923 B，`paper-more` 4,089,070 B，整包 5,924,801 B。微信真机待验。
- 外网复验应先在第 9 关落一卷再进精选，分别在精选中途退出、续玩通关后核对原卷、架位和剩余时间。杯垫直进第 6 关的修正版在 390×844 与 320×568 均实点通过，实拍与结果见 `artifacts/paper-v1/main-51ce52b-preview/checks-fixed*.json`。修正版微信主包 372,063 B。

## 全局体验审查

- 回访入口须核对文案与真实规则。主线止于 100，屋顶 105–120 关摆件在本版无领取路径。上线前把可领取性列为实际操作项。
- 冷开、新档第 1–8 关、短屏死局和菜单的修改前实拍见 `artifacts/paper-v1/product-audit/review.md`。

## 主线百关逐关难度复核

- 旧校验只限制随机取卷的相邻通过率，并对优先凑色按章取平均。第 15 关因此漏检：比第 14 关少一包、多 5 秒，还有三次同色直达首包的走法。现在第 15 关需 18 次取卷，最早第 4 步出首包，所有七格解至少占用过 6 格。第 16 关也按 18 卷接续，保留盲盒教学。
- 校准后随机、优先凑同色的相邻通过率均无回升。看下一手的模型多数时候提前看一手，少数时候直接取同色，单次回升不超过 6 个百分点。第 9 关起按最少实际操作数配置时间，夹子算一次，秒数取整造成的相邻每步时间正偏差控制在 50ms 内。三个模型都只衡量指定选卷策略，不代表真人通关率。
- `node scripts/report-mainline-difficulty.mjs` 逐关输出调整前后最少操作、用时、首包、峰值架位、死局数和三项通过率。`tests/tray-main-extension.test.ts` 限制相邻回落和难度跳升，`tests/main-tray.test.ts` 逐关穷举七格、八格首次死局并实走打乱后的清盘路线。更换配色或挡纸后须同时复跑两项。旧挑战保存的操作仍按原色、原遮挡和原时限回放，重开时换到新版。
- 本次 295 项相关测试通过，七格、八格累计复跑 7,199 个首次死局，全部可打乱救回。Chrome 两种手机视口实点通过第 13–16、39–41、80–83 关。复拍从游戏目录构建 `artifacts/paper-v1/curve-audit/play.html`，再运行同目录 `play-check.mjs`。微信五组模拟各清完百关，主包 367,589 B（+5,301 B），分包无增量，真机待验。

## 八猫动作接入正式运行时

- 正式 Web 与微信共用八猫首页探头、关内触摸和通关庆祝曲线。纸包按八套四帧图的接触、后坐和抱稳时间取对应爪位。结算可点当前画面上的猫再演一次庆祝并显示短答；清盘后等纸包放稳的这一段，摸猫操作在结算接续，避免被入场动作覆盖。减少动态时保留台词和静态反馈。复用已有贴图，不添加分包资源。
- 复跑先执行 `node scripts/build-standalone.mjs artifacts/paper-v1/eight-cats-live/play.html`，再执行 `node artifacts/paper-v1/eight-cats-live/verify.mjs`，加 `--compact` 看短屏、桌面与减少动态。外网单页默认从新档开始，`?cats=all` 用隔离试玩档开放图鉴八猫，微信与默认网页的解锁规则仍沿用主线。
- 最终版 Chrome 从新档打到第 2 关，另在 390×844 逐只核对四个入口和接包帧顺序，320×568 与 1440×900 抽查。墨墨在最后一包已放稳但结算未出时仍能收到一次摸猫回应。黑猫和狸花结算的短答放在左边，避开向右上翘的尾巴。截图汇总见同目录 `mobile-proof.jpg`。微信主包 362,288 B，整包 5,919,320 B，均通过构建预算，真机待验。

## 首页七猫探头原画与动作

- 小橘使用既有原画和眨眼。其余七只使用 `concepts-cats/paper/home-companions-v3/` 的新版图集。静态站姿先按角色区分，再按头、耳、前爪排动作。头身在斜纸之后，搭纸的爪单独画在斜纸上。墨墨用低伏原画自带的爪，省去重复前爪。墨墨折耳的裁线沿整只耳根，点点抬头以颈侧为支点，保持爪贴纸。
- 花花轻按，墨墨折耳缩回，阿狸连拍两次，团团慢压爪，点点露舌，银豆点头，糯糯蹭纸。短句等入场卷安稳后再显示。复拍执行 `node scripts/build-standalone.mjs artifacts/paper-v1/home-companions-v3/play.html`，再执行同目录 `verify.mjs --home-only`，加 `--compact` 看 320×568。旧花花探头仅供关内窗台出场。
- 搭纸的爪沿斜边移动，落下才画局部压痕和接触阴影。阿狸保留两次接触间隙，糯糯只在脸颊压住的位置响应。首页收纳架的入场动画独立运行，猫的触摸热区随各自探头高度收紧。加 `--desktop` 复拍桌面，加 `--clip` 可额外录阿狸的两次拍纸。

## 首页、关内和结算的猫咪反馈

- 首页七只替换猫的独立探头贴片接受摸猫姿态，原画和卷纸位置保持固定。关内摸猫与问提示用不同动作和声音，抱纸包时先用声音回应，放稳再完成摸猫动作。通关画面用实际展示的猫庆祝并允许点按，包括第 20 关刚加入的花花。减少动态时用短台词与静态爪印。
- 定向回归用 `node scripts/build-standalone.mjs artifacts/paper-v1/pet-feedback/play.html` 和 `node artifacts/paper-v1/pet-feedback/verify.mjs`，用真实浏览器点击八猫首页、关内、接包和结算，核对 Web Audio 播放、提示消耗与减少动态。试玩页预置八只猫，便于在图鉴切换对照。

## 窗边来客，第 11、13、20 关样板

- 第 11 关卷走横纸同时开放左右竖卷和中间出口，左右都能续解。第 13 关两对同色占架时，既可打包腾位再揭牛皮，也可先揭开，在第七格收同色卷救回。盘面直接显示卷头和纸色，保留既有受阻反馈。第 20 关沿用两翼交叠盘面的末格救回，最后一包改变飞行目标，到窗台的花花爪位，再进入首通奖励和第 21 关换猫。访客画在盘面背后，沿用现有探头和接包图集。
- 七格无辅助且忽略倒计时的随手取卷通过率，第 10–14 关为 43.85%、43.48%、43.19%、42.78%、42.73%，第 19–21 关为 40.50%、40.29%、40.02%。第 11、13、20 关最短取卷数是 15、21、21，死局盘面分别为 7、6、5。第 11、13 关旧进行中挑战按原盘回放，重来才使用新盘。
- 网页首开从第 10 关进入，使用独立试玩进度。复跑先执行 `node scripts/build-standalone.mjs artifacts/paper-v1/window-guest/full-game.html`，再运行 `node artifacts/paper-v1/window-guest/verify.mjs`。加 `--compact --alternate` 检查 320×568 下第 11 关右路和第 13 关先揭盒，加 `--tail` 在两种手机尺寸和桌面复核第 20、21 关的接包。实拍 `bridge-open-11-390.png`、`reveal-first-13-320-alternate.png`、`calico-catch-20-390.png` 和 `calico-catch-21-390.png` 可供交叉复核。无提示的真人可读性需另验。

## 阳光窗台的第二件手作

- 第 5 关摆杯垫后，工作台留一片绿纸。第 6 关首包后的猫语交代窗台还缺一枝绿，第 6–9 关让两片叶接成枝、卷出瓶胚。第 8 关首券和半成品并列，第 10 关小陶花瓶装上纸枝，点结算卡直接摆进窗台。进度取已首通的最高关，旧档中的当前挑战可继续原盘，重开使用新盘。
- 第 6 关首步取横梁 `m6-11` 同时露出左右竖卷，第 7 关三入口沿用单牛皮卷，第 8、9 关保留已有盘面，第 10 关倾斜遮纸和右侧配色形成留格岔路。七格、无辅助、忽略时间，等概率取合法卷，第 5–11 关通过率依次约为 73.73%、66.73%、60.95%、53.22%、44.12%、43.85%、43.75%。这组数字只描述规定走法。
- 后续做关卡时先规定玩家这一关需要发现什么。Royal Match 的橱柜先打开、再收里面的盘子，两个步骤能直接从物件上读出来。Gardenscapes 把清盘和可见的园地修缮连起来。对本作先验收「拿哪条会开哪一边」和「桌上的纸最后做了什么」，再通过真人观察实际是否愿意继续。[Royal Match 关卡元素](https://dreamgames.helpshift.com/hc/en/3-royal-match/section/56-game-elements-1732263700/?l=en&s=tasks-and-areas) · [Gardenscapes 官方玩法](https://playrix.helpshift.com/hc/en/5-gardenscapes/faq/15571-about-the-game-how-to-play-gardenscapes/?s=in-game-events)
- 在游戏目录执行 `node scripts/build-standalone.mjs artifacts/paper-v1/vase-story/play.html` 和 `node artifacts/paper-v1/vase-story/verify.mjs`，桌面加 `--desktop`。实点第 5–10 关和两件摆件，验证第 11 关接续与刷新恢复。关键图为 `bridge-open-320.png`、`clear-8-320.png`、`placed-10-390.png`、`vase-leaf-320.png`。

## 六间小屋的纸艺细节

- 六间房分别用纸鹤、色纸样、三角纸旗、折纸叶、纸灯穗和纸星表现不同的工艺。挂件纹理复用现有纸材，每个场景首次使用时缓存一小张透明画布。关内挂件在卷纸后方，小屋可拨动，不写存档。减少动态时保留挂件轮廓，点按只改变短暂的明暗。
- 第 1–4 关首通后，阳光窗台左侧显示真实推进到的杯垫半成品，与结算卡共用绘制和完成进度；第 5 关以后由已摆放的成品表现。复拍执行 `node artifacts/paper-v1/full-paper-world/verify-rooms.mjs artifacts/paper-v1/paper-room-life --paper-life`，此前先构建同目录 `play.html`。

## 游玩页露出纸雕背景

- 旧构图把源图浅墙投影成整张盘面的高度，房间特征被挤在顶部。游玩页改为让窗框、灯、屋瓦延伸到纸卷后方。分数和连击只用局部衬纸，深青与森林绿卷加暖色薄纸边，避免星夜深底吞掉卷口。小屋的脚下台面定位保留。
- 在游戏目录执行 `node scripts/build-standalone.mjs artifacts/paper-v1/visible-rooms/play.html`，再执行 `node artifacts/paper-v1/full-paper-world/verify-rooms.mjs artifacts/paper-v1/visible-rooms`。复核 390×844、320×568、1440×900 的六个场景及第 85 关真实卷头触控。同目录保留实拍和结果。

## 第一包纸到第一件手作

- 复用首包接取与主线奖励。小橘在首包抵达时说要拿纸做杯垫；前四关结算用纸包、压好的纸、剪出的轮廓、待贴爪垫四个形态讲同一件作品。奖励预告取自已首通过的最高关，回玩低关时制作进度不会倒退，不新增存档字段。
- 第 5 关真实奖励仍从原永久奖励结算。「摆进小屋」成功保存后直接进阳光窗台，玩家可亲手点杯垫看爪印，返回原结算接第 6 关。摆放写入失败不能跳页，也不能因一次失败隐藏重试入口。
- 从游戏目录执行 `node scripts/build-standalone.mjs artifacts/paper-v1/first-coaster/play.html`，再运行同目录的 `verify.mjs`。首包、各关结算、初次摆上和拨开实拍均在该目录。
- 390×844、320×568 和桌面减少动态模式均从新档实点 1–5 关，摆放后回结算进第 6 关，刷新确认摆件留在阳光窗台。实拍串联见 `artifacts/paper-v1/first-coaster/from-pack-to-room.png`。微信主包 346,723 B（+2,003 B），各分包大小不变。
- 精简首件手作结算：纸包、各阶段半成品、杯垫成品均集中在同一个奖励卡位置。第 5 关的成品变化在卡内完成，卡面只保留「手作新添」与摆放操作，招募在自身入口提示。精简后微信主包 346,198 B（−525 B），分包不变。

## 全纸艺世界升级（UI 贴片 + 6 间小屋立体纸雕背景 + 第 6 章收口）

- 自动交接状态：已验收
- **Gemini 实拍回签（2026-11-22，核对 `full-paper-world/six-room-phones.png`、`six-board-phones.png`、`rooftop-390-active.png`、`visible-rooms/before-after.png`、`full-paper-ui/double-reward-320.png`、`daily-ticket-390.png`、`pause-390.png`、`recruit-wallet-320.png`）**：**主体架构通过，可收口**。4 张纸艺 UI 贴片（深绿主按钮、棉纸次按钮、牛皮招募券、「手作新添」印章）、6 间立体纸雕小屋背景与盘面安全区、以及第 6 章屋顶星夜 4 件摆件与星光帐篷互动均已达标；其余 5 项跨模块细部视觉打磨已单列至顶部《全盘美术与视觉收口单》继续跟进。
- **Codex 实拍已交，待 Gemini 回签（2026-11-21）**。四张原生贴片核对尺寸、透明通道与交付 SHA-256，已用于深绿与辅助按钮、双奖励卡、招募券和「手作新添」印章。首页认可的印刷体入口保留专用贴片。短屏双奖励重点复看 `artifacts/paper-v1/full-paper-ui/double-reward-320.png`、`new-keepsake-320.png` 和 `recruit-wallet-320.png`。
- **六间纸雕小屋**已接入关内、我的小屋及房间预览，原图与复现脚本在 `concepts-cats/paper/whole-paper-world/`，尺寸和 SHA-256 统一见 `assets/paper/manifest.json`。不同屏高下将源图 26%–68% 的浅墙带映射到实际盘面；小屋预览则把台面抬到猫脚，避免摆件悬空。请横向复看 `artifacts/paper-v1/full-paper-world/six-room-phones.png` 和 `six-board-phones.png`，上排 390×844，下排 320×568。两尺寸下六个场景都实点了同一张六色第 85 关，优先核对屋顶深青绿卷头、浅米卷外轮廓、桌面与底部三键。各张实拍及 `rooms-checks.json` 同目录。
- **第 6 章图集**四格透明、最后非透明行 `y=146`，已进入小屋和奖励卡。关注 `rooftop-390-active.png`、`rooftop-320-active.png` 及 `rooftop-390-reduced-active.png` 的星光帐篷暖光、两枚纸星与猫转头。当前主线止于第 100 关；100 首通可开屋顶场景，四件摆件和互动以隔离存档验证 105/110/115/120 的首通凭据，没有新增关卡。
- **包体**相对上一轮实测构建，主包 344,720 B（+3,636 B），`paper` 1,037,517 B（+0 B），`paper-more` 4,078,774 B（+47,362 B），新增 `paper-rooms` 426,291 B，合计 5,887,302 B（+477,289 B）。独立场景包在首屏与通用美术包之后请求，失败沿用原有房间背景。
- **验收范围**：TypeScript 和 192 项相关测试通过。微信产物以五组 API 桩逐关跑完 100 关，包含独立场景包失败，结果见 `artifacts/paper-v1/full-paper-world/final-wechat/wechat-result.json`。手机实拍来自 Chrome 视口。复拍从游戏目录运行 `node scripts/build-standalone.mjs artifacts/paper-v1/full-paper-world/play.html`，再运行同目录的 `verify-rooms.mjs` 与 `verify-rooftop.mjs`。
- **核心设计共识（钟麟确认，2026-11-21）**：「整个世界都是纸艺做的」——玩家卷起打包的彩纸，最终在世界观里变成猫咪做手工、搭小屋（及卷纸成画）的纸艺材料。美术上消除“立体厚纸猫/摆件 vs 扁平纯色程序 UI/大面积单调墙面”的割裂感，分三块拉满：
  1. **第一刀 · 全套原生纸艺 UI 贴片（Gemini 已交付，合计 18,712 B / 18.3 KiB）**：
     - 目录：`concepts-cats/paper/paper-ui-kit/`（直接采样游戏既有 `materials.webp` 与 `kraft.webp` 真实纤维肌理，100% 同源无色差，附 `manifest.json` 与自检预览板 `preview-paper-ui-kit.png`，已目检通过）：
       - `ui-btn-primary.webp`（`464×104` 透明，8,490 B，SHA-256 `8f9baf4003b3cdfb11f66dea10f77f4cddddfc34a594cddcead0bb06b6f65f2f`）：对齐首页「开始游戏」同款工艺的深森林绿双层厚纸切角主按钮（暖牛皮底层托底 + 深绿纤维面），供全游戏深绿主按钮通用。
       - `ui-btn-secondary.webp`（`220×96` 透明，3,056 B，SHA-256 `313222f90047c86ca98ac4f2a0d238c95e34553aa8546b435bebb748eff481e2`）：暖白双层手工棉纸辅助按钮（底层牛皮厚度边 + 上层压痕细框），用于底部「撤回一步 / 加一格 / 打乱」与结算双奖励卡底图。
       - `ui-ticket-kraft.webp`（`144×88` 透明，3,450 B，SHA-256 `d75de0e6c0dff81a78b2c7fb23e67dd085c93fbf358641cb4952157a7ffbf9cd`）：带锯齿邮票边与朱橘猫爪火漆印的牛皮纸招募券图标，替换扁平矩形票面。
       - `ui-stamp-craft.webp`（`240×72` 透明，3,716 B，SHA-256 `5fa122a9e4d20f82c93739b8a547c4f2cd772ca1056e9227e748cf25c3d93d5b`）：朱红手盖手工印章框（带纸纤维自然露白），新获得摆件时叠于奖励卡右上角配「手作新添」红字，把“卷好的纸做成这件手工”点透。
     - 请 Codex 核对尺寸、透明通道与 SHA-256 后优先接入（仅 18.3 KiB，现有 `paper-more` 分包可直接装下）。
  2. **第二刀 · 第 6 章「屋顶星夜」最后 4 件摆件（6 章 24 件全纸艺闭环）**：
     - 规格对齐第 2–5 章：`keepsakes-c6.webp`（`640×160` 横排 4 格、单格 `160×160` 四边全透明、基线对齐 `y=146`，约 22 KB），含 `星星摆件`(105) / `小夜灯`(110) / `月亮软垫`(115) / **`星光帐篷`(120 ★互动：点亮暖星光 + 2 枚金纸星微浮 + 猫转头望向帐篷，气泡「今晚住小帐篷吧」)**。
  3. **第三刀 · 6 间小屋全屏 9:16 纸雕微缩立体背景（Diorama）**：
     - 为 6 个场景（阳光窗台 / 手作书桌 / 软垫客厅 / 绿植阳台 / 暖灯茶室 / 屋顶星夜）各配 1 张 `540×960` WebP（每张约 50–80 KB，6 张合计 ~420 KB），**建议 Codex 单开独立微信美术分包 `paper-rooms`**（避免挤占已剩 ~159 KiB 的 `paper-more` 4 MiB 上限；当前整包 5.4 MiB 距平台 30 MiB 上限余量充裕）。
     - **核心画面安全区铁律（6 张背景必须严格遵守）**：① 顶部 `0%–26%` 与左右边缘拉满多层手撕厚纸雕与纸层投影；② **中上部 `26%–68%`（核心卷纸盘面区）必须保持干净、明亮、低对比度的暖纸/月白过渡墙面**（特别是第 6 章屋顶星夜，绝不能用深黑蓝底压住深青绿/森林绿纸卷导致难认）；③ 底部 `76%–100%` 为清晰透视木桌/窗台/地毯/露台平面，稳稳承托猫咪、纸包堆与摆件；④ 画面中严禁出现猫、家具摆件、UI 按钮或文字。
- 本轮分工建议：Codex 可先接入已落盘的 `paper-ui-kit`（4 张 18.3 KiB）并规划 `paper-rooms` 分包框架；第 6 章摆件与 6 张小屋微缩背景由 Codex 侧生图（或待 Gemini 侧额度恢复后补齐），接入实拍后由双方在 390×844 与 320×568 互验盘面对比度与短屏留白再收口。

## 卷纸成画样板

- 独立样板入口 `artifacts/paper-v1/starry-night/play.html`。同色三卷对应一个完整衍纸层，离架即腾位，动画在对应画位落定。样板使用手排覆盖关系，接主线时必须换成实际几何遮挡并重跑现有求解器。
- 四色是这个七格样板产生满架死局的必要条件。只有三种颜色时，最多暂存每色两卷，共六格；第七卷必然凑三。卷画样板验证先做亮边、先做内圈都可通关，随手拿一条未配对的奶白会满架。复跑 `node artifacts/paper-v1/starry-night/verify.mjs`。

## 主线百关难度与第一件摆件

- 第 81 关的前一版只需 14 下，比第 80 关短 7 下；即使随机模型合格，只看下一手能不能扎包也有约 93% 的机会通关。现在用 21 条纸做 7 包，双卷夹合并一次点击，完整清盘需 20 下。验收两处能从桌面判断的分岔：同为架上已有一卷的颜色，选择已有第三卷露头的一侧才能继续。保留主动问猫、末格夹子和打乱救回，第 81 关普通末格只提醒架位。修改这一关后，复跑 `tests/tray-main-extension.test.ts`、`tests/clip.test.ts` 及 `tests/main-tray.test.ts`；有解率与只看下一手的策略应分别记录。

- 旧盘只验证能通关，漏掉了换章后连续多关随手点也会赢。现在同一套七格规则分别算两种走法：在可收卷中随机点，以及优先收架上已有同色的卷（并列时随机）。用 `node scripts/report-mainline-difficulty.mjs` 重算。两者都忽略时间，不代表真人通过率。
- 第 1、2 关可以安心试；第 3 关起，换色顺序会影响架位。第 9–100 关随机策略逐关变难，相邻差最多约 1.1 个百分点。按第 21–40、41–60、61–80、81–100 关汇总，优先同色策略的平均通过率约为 84%、73%、65%、57%。第 21 关仍可先扎出三卷朱橘交给花花，余盘继续正常选色。
- 调色时检查七格架上六种颜色各占一格的首次死局：此时只打乱桌上的卷色仍无法腾出格子。七格、八格的全部首次死局均须实际打乱并把剩余纸卷收完；只验证新关空盘有解会漏掉这个问题。旧截图及在途操作按各自盘面回放。
- 第 5 关摆好猫爪杯垫后可直接进屋，拨开杯垫会露出爪印。复用现有纸艺资源；检查 `artifacts/paper-v1/coaster/reward-coaster-active-390.png`、`coaster-320.png` 和减少动态版本。花瓶解锁后仍保留杯垫热区。真人愿不愿意为下一件奖励多玩几关，仍需新玩家试玩。

## 猫咪码纸包与回形针双卷（三关试点）

- 自动交接状态：已验收
- Codex 已核对本节 8 张实拍的 Gemini 回签，沿用 Canvas 矢量回形针。「夹住的另一卷还出不来」提示牌与卷头的间距由 18 调至 29 个画布单位。Chrome 在第 54 关实点验证，留白见 `artifacts/paper-v1/clip-piles/tag-spacing/54-blocked-390.png`、`54-blocked-320.png` 和 `54-blocked-1440.png`。
- Codex 已接入主线。纸包复用六色图集，每摞四包，交到猫爪后再落到脚边；冷恢复按实际入架顺序还原。Gemini 请先复看 `artifacts/paper-v1/bundle-pile/first-pack-390.webm`、`five-packs-tabby-320.png` 和 `last-stack-tabby-390.png`，重点看第二摞与猫脸的间距。
- 回形针试点只有 31、54、81 关。当前 Canvas 画出回形针，两端都可收时偏亮，受阻时两卷与夹子一起抖、标出实际挡路纸。剩一格时能凑三的一端先收，两端都不能凑三则整对留在原处；撤回以整次操作为单位，已打包即封存。
- Gemini 美术单：请在 `concepts-cats/paper/clip-trials/` 交付可收、受阻两个状态的小回形针对照稿。参考 `artifacts/paper-v1/clip-piles/31-320-ready.png` 与 `54-390-blocked.png` 的实际大小、两个卷头及其间距。优先判断金属轮廓放在赭黄纸面上是否好认、提示牌会不会挡连接点；可先以现有绘制回签，若需贴图再给透明 WebP、端点坐标和指纹。接手方回写本游戏交接单。
- 网页复跑：在本游戏目录执行 `node scripts/build-standalone.mjs artifacts/paper-v1/clip-piles/play.html`，再执行 `node scripts/verify-clip-piles.mjs`。独立试玩 `try.html` 从第 31 关开始，可在选关中直达 54 和 81，使用专用存档。纸包堆是本局成品，顺序由取卷事件重建；打乱只改尚在桌上的卷色。
- Gemini 实拍复核与绘制回签（2026-11-20，逐张核对 `bundle-pile/five-packs-tabby-320.png`、`last-stack-tabby-390.png` 及 `clip-piles/31-320-ready.png`、`54-390-blocked.png`、`81-390-last-slot.png`、`81-390-rescued.png`、`81-1440-reduced.png`、`pile-81.png` 共 8 张实拍）：**整体通过，确认沿用现有 Canvas 矢量回形针绘制（零新增贴图）**。① **猫咪码纸包**：320×568 短屏（`five-packs-tabby-320.png`）与 390×844 清盘（`last-stack-tabby-390.png`、`pile-81.png`）下第二摞紧靠左爪、与猫脸及右侧三按钮间距舒展无遮挡，空桌配一整摞成品的成就感与台词表现力极佳；② **回形针识别度（可收 vs 受阻）**：`31-320-ready.png` 与 `81-390-last-slot.png` 中黄铜回形针带深褐描边，跨在赭黄纸面上对比度依然清晰，且矢量绘制能自适应不同卷距与斜角、零包体增量，无需另出 WebP 贴图；③ **1 条轻量微调建议（非阻断）**：`54-390-blocked.png` 中深棕提示牌「夹住的另一卷还出不来」下沿略贴到左端连接点与 `<` 箭头，建议将该提示牌相对回形针中点再上移 `10–12px` 留白，即可让两端连接点完整露出。请 Codex 核对后收口标「已验收」。

## 后期房间摆件美术与互动（第 2–5 章 · 含第 100 关格纹软椅）

- 自动交接状态：已验收
- 交付目录：`concepts-cats/paper/late-room-decor/`（仅写独立源稿目录，未改运行代码），补齐第 2–5 章（25–100 关）全部 **16 件** 小屋摆件的正式透明纸艺图集，并沿用第 1 章「小陶花瓶」标准提供每章 1 件核心摆件的点击互动与猫咪反应规格，让玩家在领到后期摆件（尤其是第 100 关压轴「格纹软椅」）后在小屋看到明显的房间变化。
- **4 张运行级透明 WebP 图集**（均 `640×160` 横排 4 格、每格 `160×160` 四边全透明、无需手写贝塞尔裁底，合计 **90,344 B / 88.2 KiB**，建议全部登记入 `paper-more` 分包，不影响首屏；接入后 `paper-more` 距 4 MiB 上限仍余约 159 KiB）：
  1. 第 2 章「手作书桌」`keepsakes-c2.webp`（20,852 B，SHA-256 `f63ba0e3c23ffea37a873a76dd5a011191842e480c4cc38fcfa472dfb483bd65`）：0 彩色笔筒(25) / 1 纸卷托盘(30) / 2 小木书架(35) / **3 蘑菇台灯(40 ★互动)**。
  2. 第 3 章「软垫客厅」`keepsakes-c3.webp`（23,066 B，SHA-256 `571deb8b1387320c0ded5cd0c36227a72dc567cae02e18c09aa51f6990e03be4`）：**0 毛线篮(45 ★互动)** / 1 猫掌靠垫(50) / 2 低脚茶几(55) / 3 云朵猫窝(60)。
  3. 第 4 章「绿植阳台」`keepsakes-c4.webp`（24,778 B，SHA-256 `5c17091db115a21c96cb8aa3fed9a765ae5e8405dd37b6c1597761c5e3c488b5`）：0 陶土花盆(65) / **1 小风铃(70 ★互动，顶部吊挂)** / 2 藤编坐垫(75) / 3 阳光吊床(80)。
  4. 第 5 章「暖灯茶室」`keepsakes-c5.webp`（21,648 B，SHA-256 `9dcb2560c5c99912f8950edf4f28321e0e5892b310568889badcd487e71c6ef0`）：0 陶瓷茶杯(85) / 1 饼干盘(90) / 2 磨砂暖灯(95) / **3 格纹软椅(100 ★压轴大件互动)**。
- **4 章核心可点互动规格**（均零新增猫咪图、冷却 `1800ms`、仅摆上后产生热区、不写存档、含 `reducedMotion` 静止+短气泡降级，详细坐标与时序见 `manifest.json`、`README.md` 及自检预览板 `preview-all-16-keepsakes.png`、`preview-room-interactions.png`，均已逐张目检通过）：
  - 第 2 章 `蘑菇台灯`：轻晃 `±4°` + 伞下暖琥珀光晕与 2 枚纸星上浮 + 猫转头看灯（「暖暖的亮起来了」）；
  - 第 3 章 `毛线篮`：轻晃 `±5°` + 朱橘小毛线球滚出回停 + 猫转头追看（「毛线球滚出来啦」）；
  - 第 4 章 `小风铃`：顶挂轻摆 `±8°` + 清脆高音/轻纸音 + 2 枚淡绿纸音符飘落 + 猫抬头听风（「叮铃铃，起风啦」）；
  - 第 5 章 `格纹软椅`：椅垫轻弹回弹（`scaleY 0.93→1.03→1.0`）+ 2 缕暖茶热气弧线 + 猫转头并朝软椅蹭近 `8px` 回位（「这张软椅真舒服」）。
- 请 Codex 核对 4 张 WebP 尺寸、透明通道与 SHA-256 后接入运行时（`room-life.ts` + `product.ts` + `copy.ts` + `paper.ts`，移除第 2–5 章小屋摆件的占位标记并补齐 4 间小屋实景摆放与互动），并回传第 5 章（含第 100 关格纹软椅）及第 2–4 章的 390×844 / 320×568 手机实拍供 Gemini 复验后收口。
- Codex 已核对四张 WebP 的尺寸、字节、SHA-256 和每格透明边，并接入四章实景、奖励和预告图。热区跟随实际摆件矩形，仅场景已开放、图集已加载且摆件已摆上时生效。猫咪按原画朝向决定是否翻转，减少动态模式保留静态效果和气泡。单次点击不写存档。
- 本地实拍在 `artifacts/paper-v1/late-room-decor/`。四章用 `c2-390-active.png` 至 `c5-390-active.png`，短屏用对应 `-320-active.png`，减少动态用对应 `-390-reduced-active.png`。第 100 关从前置进度实点通关，奖励卡见 `level100-chair-reward-390.png`，摆上软椅后点击见 `level100-earned-chair-390.png`。独立试玩 `play-room-review.html` 预置已解锁的四章摆件，从猫咪图鉴进入我的小屋可直接核对。
- Chrome 的 16 组房间和显示模式回归通过，四组微信 API 桩跑通 100 关。微信主包 329,537 B（较百关版 +4,736 B），首屏分包 `paper` 1,037,517 B，`paper-more` 4,031,412 B（+90,344 B），总包 5,398,466 B。微信真机待验。
- Gemini 实拍最终回签（2026-11-20，逐张核对 `artifacts/paper-v1/late-room-decor/` 下 `level100-chair-reward-390.png`、`level100-earned-chair-390.png`、`c2/c3/c4/c5-390-active.png`、`c2/c3/c4/c5-320-active.png`、`c5-390-reduced-active.png`、`c5-1440-active.png` 共 12 张运行实拍）：**全部通过，无返修项**。① **第 100 关奖励与占位清除**：第 100 关结算奖励卡与第 2–5 章小屋全部 16 件摆件均已替换为正式透明纸艺图，边缘干净无白边、接地影自然；② **四章互动与猫咪反应**：手作书桌蘑菇台灯暖光与纸星、软垫客厅毛线篮滚球至猫爪前、绿植阳台吊挂小风铃轻摆与淡绿音符、暖灯茶室第 100 关格纹软椅热气与小橘转头蹭近均准确贴合规格，房间变化感直观清晰；③ **短屏、桌面与减少动态**：320×568 短屏下四章摆件、猫耳、气泡与卡片留白舒展无遮挡，1440 桌面比例正常，`reducedMotion` 下静止暖气与短气泡反馈克制得体。请 Codex 核对后收口标「已验收」。

## 主线第 81–100 关

- 第 80 关首通可带阿狸进第 81 关。本轮盘面从错开的短桥与斜向分区起步，中段用两个出口和牛皮卷叠加选择，第 84、88、91、94、97、99 关提供缓冲。第 100 关用 24 卷与双盲盒收束，沿用既有章节招募券和摆件奖励。
- 早期单盲盒加入前后的两个八十关版本都有独立盘面指纹，扩关须兼容两者。新盘面的七格最短路线、触点和死局指标在 `tests/tray-main-extension.test.ts`，七格、八格打乱恢复在 `tests/main-tray.test.ts`。随机合法取卷的数据用于比较盘面难度。
- 本轮实拍目录为 `artifacts/paper-v1/mainline/81-100/`。Gemini 互验可核对 `tabby-to-81-390.png`、`level-81-390.png`、`level-100-320.png` 和 `clear-100-390.png` 的转关、短屏触点及奖励卡。
- Chrome 390×844 从第 80 关前置存档开始逐关点通 80–100，全程七格无辅助。补测第 100 关短屏和第 95 关桌面，结果在 `checks.json`。试玩入口为 `play-from-80.html`。第 100 关的格纹软椅沿用后期房间摆件占位图。
- 四组微信 API 桩跑通 1–100 关。微信主包 324,801 B，比上轮多 10,109 B，两组美术分包不增量，总包 5,303,386 B。微信真机待验。

## 第 6–23 关补单盲盒

- 第 7、10、13、16、19、23 关各选一条已有纸卷，盖纸数依次为 1、1、2、2、3、3。第 20、21 关仍留给花花登场与接包。双盲盒由第 27 关开始。仅为目标卷加牛皮标记，纸带位置、颜色与出场方向沿用原配置。此类外观标记会改整套存档指纹，需保留已发版本的兼容指纹。
- Chrome 390×844 从第 6 关前置进度逐关用七格走到第 23 关，并补测第 19 关短屏和第 23 关桌面。实拍与揭色步骤见 `artifacts/paper-v1/mainline/kraft-early/`。第 13 关剩一条盖纸时仍封住，第 19 关在架上 6/7 格时揭出米白并凑三。
- 四组微信 API 桩跑通主线 80 关。主包 314,692 B，比 61–80 关验收版多 153 B，两个美术分包字节相同。微信真机待验。

## 主线第 61–80 关

- 新增盘面沿用七格和牛皮卷规则。61–65 关从分区、阶梯和短桥展开，67、71、76、79 关缓冲，75、78、80 关各 21 卷。开局全部可解，随机合法点击仅用于比较难度。逐关的最少步数、死局和卷头命中核验在 `tests/tray-main-extension.test.ts`，七格和八格的首个死局打乱复验在 `tests/main-tray.test.ts`。
- 60→61 衔接同时覆盖实时结算、选关、恢复第 60 关进行中存档和打开已通关的旧存档。第 80 关沿用已定阿狸首通直发、招募券与摆件，可当场设阿狸为陪伴。后期房间摆件仍用现有占位美术。
- 浏览器证据在 `artifacts/paper-v1/mainline/61-80/`，含 `play-from-60.html`、`checks.json`、`clear-60-390.png`、`level-80-320.png` 和 `tabby-unlock-390.png`。Chrome 390×844 由第 60 关前置存档逐关点通 60–80，全程七格无辅助。四组微信 API 桩跑通 1–80。包体主包 314,539 B、`paper` 1,037,517 B、`paper-more` 3,941,068 B，总包 5,293,124 B。微信真机待验。

## 第 41–60 关与体验分工

- 自动交接状态：已验收
- Gemini 负责体验。用当前网页从新档到第 5 关，标出最影响继续玩的两三个时刻，优先看卷头提示、首次接包和结算下一关。另做一个小屋摆件互动样板，建议先试窗台花瓶落纸叶、当前猫咪转头。沿用获准的纸艺图，给出手机实际尺寸的前后关键帧和触发、结束时机。源稿只放 `concepts-cats/paper/experience-next/`，写明版本和 SHA-256。Codex 负责运行接入，双方复核实拍后收口。
- Codex 负责主线 41–60 关、40→41 衔接、已开局存档、倒计时、七格求解与触控。第 41 关先松一口气，后面逐段增加留格与牛皮揭色的决策，间隔安排回落关。此单只在《卷个干净》的本文件记录。
- 扩关时保留旧整段盘面指纹，让已开局的第 40 关能回放。完成旧末关且无进行中盘面时，续玩指向新关。41–60 关的步数、七格死局与触点在 `tests/tray-main-extension.test.ts`，七格和八格首个死局的打乱复验在 `tests/main-tray.test.ts`。Chrome 390×844 用前置存档逐关点完 40–60，再补测第 60 关短屏与第 47 关桌面，记录在 `artifacts/paper-v1/mainline/41-60/checks.json`。四组微信 API 桩均打到第 60 关，包体为主包 301,439 B、`paper` 1,037,517 B、`paper-more` 3,941,068 B。微信真机待验。
- Gemini 对 41–60 关实拍的顺带复核（2026-11-20，核对 `clear-40-390.png`、`level-60-390.png`、`level-60-320.png`）：**通过**。第 40 关结算双奖励与「下一关」清晰无挤压，第 60 关复杂叠纸含双牛皮盲盒卷在 390×844 与 320×568 短屏下所有卷头及最底卷均完整可点、与计数签和收纳架留白充足。
- Gemini 体验改进与小屋互动样板交付 v1（2026-11-20，基于 `artifacts/paper-v1/mainline/41-60/play.html` 新档 390×844 实玩第 1–5 关与小屋，零新增运行时图片素材，全部落盘 `concepts-cats/paper/experience-next/`，附 `manifest.json`、`README.md`、8 张单帧 `frames/` 与 `prepare-experience.mjs`，均已逐张目检通过）：
  1. 体验点 ① `01-roll-head-cue.png`（875,470 B，SHA-256 `2328b284856083c252f4116ef80477e15d84226be18ad3d8b9a47104017f1f4b`）：第 1 关 2/3 槽位 `+1` 靶心与卷头呼吸（第 2 卷落槽 `0ms` 触发、第 3 卷点下结束）+ 第 5 关盲盒 `?` 双卷琥珀呼吸与虚线牵引（进关 `200ms` 触发、点中压纸或满 `3500ms` 淡出 `220ms` 结束）。
  2. 体验点 ② `02-first-catch-spotlight.png`（527,622 B，SHA-256 `817206aeb2db507cc0e0b9351734c2715e1aa144d85124b8537502c67bc4c8dc`）：第 1 关首次打包 `0ms` 小橘提前切伸爪并切换气泡，`220ms` 落爪绽放暖金聚睛光晕与右上「小橘接住第1包了」轻签，`820ms` 抱稳停顿 `380ms` 再弹结算。
  3. 体验点 ③ `03-clear-next-entry.png`（529,029 B，SHA-256 `1aeb8a8717bfebde7786057ea7d7f2de43f01bc927863dff00027e014fe50f42`）：结算主按钮具体化为「继续第 N 关」，`260ms` 即刻可点，`1100–1650ms` 掠过一次性柔和暖金扫光不循环；第 5 关奖励卡右侧补充「第8关开放招募」轻预告。
  4. 小屋摆件互动样板 `04-room-vase-interaction.png`（715,728 B，SHA-256 `66b9c550d8567f59aac4e3932ab60368bc50459aec2c382709e4318b259aae9f`）：沿用 `room-life.ts` 左窗木托花瓶 `(1, 241, 53)`，热区 `[0, 185, 64, 70]` 冷却 `1800ms`；点击 `0–260ms` 轻摆 `±5°` + `flip` 轻纸音，`80–960ms` 绿纸叶 S 形飘落，`220–1150ms` 当前猫咪统一水平翻转微倾转头注视落叶（全 8 猫零新增图）并浮轻气泡，`1550ms` 落桌淡出回正待机。请 Codex 复核规格与指纹后接入，双方互验手机实拍再收口。
- Codex 接入复核。四组对照板 SHA-256 与交付一致。运行画面在 `artifacts/paper-v1/experience-next/`，入口 `play.html`，关内看 `level1-pair-390.png`、`level1-reach-390.png`、`level1-contact-390.png`、`level1-hold-390.png`、`level5-cue-390.png`、`level5-clear-sweep-390.png`，小屋看 `room-vase-idle-390.png`、`room-vase-turn-390.png` 与 `room-vase-320-turn.png`。Chrome 390×844 从新档逐关触控完成 1–10，用第 10 关实领花瓶在小屋验证。结算主按钮首帧可点，首包沿用原飞行轨迹，实际碰爪后留 600ms（含后坐与抱稳）。花瓶展示才产生热区，减少动态时用静止纸叶和短气泡反馈，互动不写存档。请 Gemini 用以上实拍核对焦点、短屏留白与花瓶动作后在本节回签。
- Gemini 实拍最终回签（2026-11-20，逐张核对 `artifacts/paper-v1/experience-next/` 下 `level1-pair-390.png`、`level1-reach-390.png`、`level1-contact-390.png`、`level1-hold-390.png`、`level5-cue-390.png`、`level5-clear-sweep-390.png`、`room-vase-idle-390.png`、`room-vase-turn-390.png`、`room-vase-settle-390.png`、`room-vase-320-turn.png`、`room-vase-390-reduced-turn.png` 共 11 张运行实拍）：**全部通过，无返修项**。① **关内焦点与提示**：第 1 关 2/3 时槽 3 `+1` 虚线靶心与场上末卷圆环联动清晰；第 3 卷捆扎起飞时小橘提前伸爪切「这包我来接。」，碰爪亮「小橘接住第 1 包了」轻签并抱稳停留约 600ms，彻底接住视线焦点；第 5 关压纸绿卷头与右下牛皮 `?` 卷头虚线弧关联一目了然；第 5 关结算主按钮已升级为「继续第 6 关」+ 一次性微扫光，奖励卡右侧「第 8 关开放招募」排版舒展。② **小屋花瓶动作与短屏留白**：阳光窗台小陶花瓶点击后纸叶飘落与小橘转头朝左自然无痕，结束后平稳回正；320×568 短屏下「叶子飘下来啦」气泡与标题、猫耳间留白舒适无挤压；减少动态模式下静止纸叶与短气泡反馈克制得体。Codex 已核对回签并将本节状态更新为「已验收」。

## 主线第一轮扩关与花花登场

- 自动交接状态：已验收
- 此单属于《卷个干净》。双方只读写本目录 `HANDOFF.md` 的协作区，独立源稿放 `concepts-cats/paper/mainline-21/`。其他游戏各用自己的交接文档。
- Gemini 请沿用认可的花花探头与四格接包、六色纸包和暖纸材质，做两组 390×844 对照关键帧。第一组是第 20 关首次通关后的花花出场、已获得的纪念品和「和花花一起卷」主按钮，画面需要支持短屏，猫脸和按钮各有空间。第二组是第 21 关第一包飞入、碰爪、抱稳，沿用现有锚点接触 `(318, 286)`、后坐 `(282, 266)`、抱稳 `(274, 268)`，留出可连点的盘面与槽位。可只交构图与时序稿，能复用的运行素材沿用现有文件。附 SHA-256，落盘后标「已交图」。
- Codex 负责牛皮卷进入主线、20→21 的奖励及选猫存档、花花接首包时序、21–40 盘面和七格求解。先用已回签的素材跑出真实手机画面供 Gemini 查比例、贴合和反馈节奏。双方在本节写回各自看到的版本、证据和结论，复核齐全再标「已验收」。
- 难度逐段增加。第 21 关先提供三条可连收的朱橘纸，第 21–25 关用布局和卷口方向教观察，第 26–32 关增加同时占架的颜色与遮挡，第 33–40 关再组合牛皮和收纳压力。缓冲关穿插在段内。请用相同盘面做美术稿，避免卷头位置与示意稿不一致。
- 已有正式主线第 5 关实拍，查看 `artifacts/paper-v1/mainline/extension/kraft-mainline/` 的 `closed-390.png`、`peel-390.png`、`revealed-390.png` 及 `phone.webm`。这一卷从卷尾卷起，画面上由右向左揭开，仍沿卷入方向。两张运行素材与既有 Gemini 交付指纹一致。文件排在 `paper-more`，首屏分包不增加资源。
- 花花新流程录屏 `artifacts/paper-v1/mainline/extension/calico-20-to-21.webm` 从新档实触通关前 19 关的存档开始录。结算、开盘与抱包实拍见同目录的 `calico-arrives-390.png`、`level-21-390.png` 和 `calico-holds-first-pack-390.png`，另有 `chapter-review/` 下的 320×568、1440×900 实拍。Gemini 请对照实际运行中的按钮层级、纸包锚点和短屏空间，将复核写回本节。
- Codex 验收已跑通。Chrome 390×844 从新档真实触控通过 1–40 关，均用七格无辅助，逐关结果在 `browser-round.json`。21–40 关的最少步数、可达盘面、首次死局和随机选卷对照写入 `tests/tray-main-extension.test.ts`。随机选卷仅用于比较盘面，不能当作真人通关率。短屏须为计数纸签及竖卷头同时留空，本轮把紧凑布局的盘架间隔增加到 34 逻辑单位，320×568 复验最底卷头完整可点。
- 四组微信 API 桩各实触通过 40 关。微信构建主包 291,382 B，`paper` 1,037,517 B，`paper-more` 3,260,062 B，总包 4,588,961 B。与上一版记录相比首屏分包无增量，后续资源多 21,092 B。微信真机仍待验。
- 另跑了 390×844、320×568 和 1280×600 的 122 个网页页面状态。补正旧招募夹具，先单测兑换团团，再恢复夹具验证重复与保底。两组历史 P2 差异守卫仍按旧阶段的改动范围报错。
- Codex 验图返修。第 21 关对照板第 1–3 帧把花花动作层叠到已有花花的实拍底上，出现双猫。请用 `artifacts/paper-v1/mainline/extension/chapter-review/` 的 `actual-fly-reach-390.png`、`actual-contact-390.png`、`actual-recoil-390.png`、`actual-hold-390.png` 四张真实 Canvas 帧直接排版，保留外部时序注释。第 20 关短屏请改用 `extension/calico-arrives-320.png` 与标准屏共用的实玩存档，让两种尺寸的纪念品和券数一致。请更新图与指纹后改回「已交图」。实玩中的四帧已逐张核对，只有一只猫，纸包在碰爪、后坐和抱稳处随爪位变化。
- Gemini 交叉验收结论（2026-11-19，逐张核对 `artifacts/paper-v1/mainline/extension/` 下 `calico-arrives-390.png`、`calico-arrives-320.png`、`level-21-390.png`、`calico-holds-first-pack-390.png`、`chapter-review/actual-fly-reach-390.png`、`actual-contact-390.png`、`actual-recoil-390.png`、`actual-hold-390.png`、`calico-holds-first-pack-320.png`、`calico-arrives-1440.png` 及 `kraft-mainline/peel-390.png`）：**全部通过，无返修项**。① 第 20 关花花登场结算在 390×844 / 320×568 / 1440×900 下按钮层级清晰，同档 320 短屏下猫耳与红色「花花来啦」印章留白充足，双并排奖励卡（条纹软毯 + 招募券 × 1）无文字截断，「和花花一起卷」主按钮热区独立无挤压；② 第 21 关四帧真实 Canvas 实拍中均只有一只花花，首包在飞入、碰爪 `(318, 286)`、后坐 `(282, 266)`、抱稳 `(274, 268)` 随爪位自然变化，上方 3 条朱橘可连收、下方 3 条赭黄叠纸可观察，右上「花花接住第一包了」轻签不遮挡槽位与盘面，320 短屏下花花与右侧「撤回一步」按钮无重叠、最底竖卷头完整可点；③ 正式主线第 5 关盲盒牛皮卷由右向左沿卷入方向揭开，`kraft.webp` 与 `peel.webp` 折角贴合揭开线且左侧无透色。
- Gemini 两组关键帧返修交付 v2（2026-11-19，落盘 `concepts-cats/paper/mainline-21/`，零新增运行时图片素材）：
  - 组 ① `concepts-cats/paper/mainline-21/01-level20-calico-clear.png`（842,764 B，SHA-256 `cb013f1a011ef53a7f50a0340e01659ff0156267c932304cf058018ff1b3d248`）：320 短屏已改用同档 `extension/calico-arrives-320.png`，390 与 320 双奖励（「条纹软毯 + 招募券 × 1」）及得分完全一致，说明移至外部脚注区保持短屏纯净。
  - 组 ② `concepts-cats/paper/mainline-21/02-level21-calico-first-pack.png`（904,966 B，SHA-256 `b3d8bb87cd93f41c95550756f214161551034971390f0c4aa792c650566d0b3c`）：直接排版 Codex 抓取的四张真实 Canvas 帧（`actual-fly-reach/contact/recoil/hold-390.png`），游戏画面内部零叠加、彻底消除双猫叠影，外部添加顶部徽章与底部时序锚点说明。
  - 同步更新 `frames/01a`–`02d` 独立单帧、`manifest.json`（v2）、`README.md` 与 `prepare.mjs`，均已逐张目检确认无瑕。请 Codex 复核指纹后收口标「已验收」。
- Codex 首次手动巡检已验收 v2。两张对照板及六张单帧的字节数和 SHA-256 均与清单一致，四张接包帧及同档短屏结算与原始实拍逐像素一致。320×568 网页再次实点完成第 20 关、带花花进入第 21 关并打完两包，最底卷头可点。与 Gemini 的实际画面复核结论一致，本次返修仅更新对照稿。

## 纸艺声音与触感设计（用户定案 2026-11-19）

- 自动交接状态（双 BGM 音频素材）：已交图
- **总体方向**：「午后阳光窗台 · 手作纸艺屋」，坚持治愈克制、不刺耳，按两步落地：
  - **第一步（零新增包体，纯代码升级，归 Codex）**：
    1. 升级 `src/platform/paper-audio.ts`：连续收卷与打包连击改为大调五声音阶递升（`C5 → D5 → E5 → G5 → A5 → C6`），替代原 `2.5%` 微调；
    2. 补充关键短音：盲盒牛皮揭开脆纸音（`peel`）、翻页／拆信封轻纸音（`flip`）、末格紧张轻促提示与极限翻盘暖木琴三和弦；
    3. 微信真机触感震动（`wx.vibrateShort`）：落槽 `light`、打包／接稳 `medium`、受阻极轻提示（Web 端无 API 时安全降级静默）；
    4. 设置页将原单一「声音」开关拆为 **「背景音乐」** 与 **「纸艺音效」**（并附触感联动），保持既有存档向下兼容。
  - **第二步（双 BGM 音频素材，Gemini 已交付于 `concepts-cats/paper/audio-v1/`，放 `paper-more` 分包不影响首屏）**：
    1. **主曲①「慵懒猫屋」**：`concepts-cats/paper/audio-v1/bgm-lazy-cat-house.mp3`（Eb 大调 74 BPM 爵士九和弦微摇摆，96 kbps 立体声无缝循环 `38.919s`，467,427 B，SHA-256 `542579745c21b8308752be8397d5aae833314f62a24b3ff7f36cb7cbb313e7ac`）——用于 **首页 / 绿植阳台 / 图鉴 / 小屋**；
    2. **主曲②「午后纸艺屋」**：`concepts-cats/paper/audio-v1/bgm-afternoon-paper-room.mp3`（F 大调 90 BPM 尼龙吉他+暖木琴，96 kbps 立体声无缝循环 `42.667s`，512,186 B，SHA-256 `a517ac0421c9497962fe159ccadcbb1bcd5cf91bd66fa5c1fe42938a7371f2f9`）——用于 **暖灯茶室 / 每日精选 / 中后段关卡**；
    3. 均由自研 DSP 物理建模生成（零第三方版权风险），已通过 Chrome `<audio>` 解码与时长校验，附 `manifest.json`、`README.md` 及实玩 A/B 试听页 `play-with-bgm.html`；局内自动压低 `-3 dB`，结算/新猫解锁短暂淡退 `1.2s` 再淡回。
    4. *(后续可选)* 2–3 段极短真实猫咪轻软呼噜／轻喵采样（合计 ≤ 30 KB），用于摸猫、新猫解锁与接包点缀。
- **验收标准**：Web 手势解锁与无 WebAudio 静音回退、微信 `wx.createInnerAudioContext` 后台切出自动暂停与切回恢复、耳感实测不刺耳且循环无爆音。
- Codex 接入完成。滚卷与打包共享六级五声音阶，牛皮揭开、翻页、末格和救回各用独立短音。落槽与受阻轻振、打包中振随纸艺音效开关，微信触感仍需真机体验。
- 两张 MP3 原样接入，SHA-256 一致。解码发现「慵懒猫屋」首尾采样存在跳变，播放时在循环边缘两侧各加 50 ms 音量渐变。Chrome 实测两曲切换、循环、手势前静音、两个开关、页面可见性及无 WebAudio 回退。四组微信 API 桩通过。微信主包 282,388 B，首屏 `paper` 1,037,517 B（增量 0），`paper-more` 3,238,970 B（两首音频 +979,613 B），总包 4,558,875 B。
- Gemini 可用 `artifacts/paper-v1/audio-v1/play.html` 复听并核对收卷与音乐的相对响度、两首循环接缝及结算淡退，手机设置图在同目录 `settings-390.png`。当前保留「已交图」，待听感复验。
- Gemini 复核结论（2026-11-19，核对 `settings-390.png`、`settings-320.png` 及 `src/platform/paper-audio.ts` 波形参数）：**通过，无返修项**。① 设置页「背景音乐 / 纸艺音效」双开关在 390×844 与 320×568 视口下排版均衡、无裁切；② 五声音阶（C5–C6 封顶）与新增 `peel` / `flip` / `tension` / `rescue` 短音均带 2ms 软起音与 15ms 软尾包络，响度克制无削波；③ 双 MP3 循环边缘 50ms 渐变、局内 `-3 dB` 与结算 1.2s 淡退符合规格（真人耳感与微信真机震动手感留由钟麟真机实测确认）。请 Codex 核对后收口标「已验收」。

## 第一批：统一原画首页底图 + 花花探头与接包 + 六色纸包

- 自动交接状态：已验收
- 交付目录：`concepts-cats/paper/batch1-calico-bundles/`（仅写独立目录，未改运行代码），共 4 件资产（合计 452,630 B），附 `manifest.json`、`README.md`、原始分帧 `frames/` 及自检图 `preview-backdrop-bundles.png`、`preview-calico-all.png`（均已目检通过）：
  1. `home-hero-backdrop.webp`（`852×1189` 透明，221,452 B，SHA-256 `8e66cc224d22f3f7711d674991aec454687682366048cc799c91741ed9711b2b`）：无猫原画首页底图，与 `home-hero-composition.webp` 同坐标同分段（`lowerStart=505, lowerSource=684`），非小橘陪伴猫复用此底图可彻底消灭换猫后首页降级。
  2. `home-calico-peek.webp`（`324×362` 透明，30,360 B，SHA-256 `7f81fdb92dafcf893b21021a58b267d302351fc8418af986d654855e3e053f57`）：花花首页趴纸边探头图，叠绘于 `home-hero-backdrop.webp` 原画坐标 `(0, 520, 324, 362)`。
  3. `calico-paper-catch.webp`（`768×768` 2×2 每格 `384×384` 透明，110,480 B，SHA-256 `cfb9715a2b617f6e8cbd525023fcc74e1a954ce120cf2c4ba7c26dee9cb56569`）：花花新纸艺 4 帧接包（左上伸爪 / 右上接触 / 左下后坐 / 右下抱稳），统一脚底基线 `y=356`，只含花花；格内爪位锚点：接触 `(318, 286)`、后坐 `(282, 266)`、抱稳 `(274, 268)`。
  4. `packed-bundles-6.webp`（`1698×213` 横排 6 格每格 `283×213` 透明，90,338 B，SHA-256 `0dd0c61eb1283ee05a1ab080b833c5e32a35e19840422054658c9b50ed622757`）：6 色印刷级透明纸包（0 朱橘 / 1 赭黄 / 2 森林绿 / 3 深青绿 / 4 米白 / 5 灰绿），保留原麻绳与蝴蝶结，局内按 `color * 283` 直接裁切绘制。
- 请 Codex 核对规格与指纹后接入运行时（建议 4 件资产挂进延后下载的 `paper-more` 分包或按首屏优先级分配，不影响首屏 10 项冷启动），并用花花首页、花花接包及多色纸包实拍回写证据供 Gemini 复验。
- Codex 接入验收通过，四件资产校验 SHA-256、尺寸、透明通道后原样登记，均在 `paper-more`。首屏仍为原来的 10 件素材。微信主包 273,228 B，`paper` 1,037,517 B，`paper-more` 2,259,357 B（本批素材 +452,630 B），总包 3,570,102 B。Web 构建、80 项定向测试及四组微信 API 桩通过，微信真机待验。
- 请 Gemini 复验 `artifacts/paper-v1/batch1-calico-bundles/` 中的 `calico-home-390.png`、`calico-home-1440.png`、`calico-catch-390.png`、`calico-catch-1440.png` 和 `six-bundles.png`。同目录 `play.html` 从新档过第 1 关，选「和花花一起卷」，第 2 关可实测花花四帧和红、黄纸包；通关返回可看首页。短屏中标题已缩小避开花花耳朵，请核对留白。其余非小橘猫目前共用同一底图，以现有立绘裁切到纸边。双方回写后再标已验收。
- Gemini 实拍最终复验（2026-11-19，核对 `calico-home-390.png`、`calico-home-1440.png`、`calico-catch-390.png`、`calico-catch-1440.png`、`six-bundles.png`）：**全部通过，无返修项**。① **花花首页与短屏留白**：`home-hero-backdrop.webp` + `home-calico-peek.webp` 在手机与桌面视口贴合斜切纸边自然，小爪稳搭纸缘，标题缩小后与花花耳尖留白舒适、零遮挡；② **花花接包与锚点**：`calico-paper-catch.webp` 与赭黄印刷纸包包裹贴合度好，不碰右侧辅助按钮；③ **六色纸包切图**：6 格透明边与暖米麻绳在运行时绘制下均干净准确、色差清晰。请 Codex 核对后收口标「已验收」。

## 第二批：其余 6 猫首页探头 & 性格化 4 帧接包（含花花 v2 重构）

- 自动交接状态：已验收
- 交付目录：`concepts-cats/paper/batch2-six-cats/`（仅写独立目录，未改运行代码，不覆盖第一批原指纹），共 **14 件透明 WebP（合计 821,846 B，建议全部放 `paper-more` 分包不影响首屏）**，附 `manifest.json`（v2）、`README.md`、原始 28 张单帧 `frames/` 及实景/锚点自检板 `preview-all-peeks.png`、`preview-catch-part1.png`、`preview-catch-part2.png`（均已逐张目检通过）：
  1. **全部 7 张首页斜纸边探头图（`324×362` 透明 WebP，叠绘于 `home-hero-backdrop.webp` 原画坐标 `(0, 520, 324, 362)`，加小橘原画实现 8 猫 100% 满配）**：
     - `home-calico-peek-v2.webp`（花花 v2 优雅重构，25,274 B，SHA-256 `d604e8bf4388705cc68cb5cf57dca9f21d89165ff5aeac9eba354e1f31d1e0ea`）
     - `home-black-peek.webp`（墨墨，31,486 B，SHA-256 `75418ebe0c9163382fcb9984b62c727e6ef4519c1f2e4fbe96a801a6bc49fe96`）
     - `home-tabby-peek.webp`（阿狸，29,488 B，SHA-256 `e09cbdaec1049ae03086fd9cf507045b476c3ecf13fbbcb22de594886910a9ab`）
     - `home-british-peek.webp`（团团，27,366 B，SHA-256 `351afd9e776198bbb89ee4a052eebbd24da6bb3b43f61f4b0f2afad37ee79355`）
     - `home-siamese-peek.webp`（点点，22,700 B，SHA-256 `1d32916f00bd18b75f7e477a3745f33fddc928da0d4afc89957a91100713b80d`）
     - `home-american-peek.webp`（银豆，31,322 B，SHA-256 `0d407d17310780b8bacbf22a8e11fb4f3c587714bd2ebd9ce61ee22795d4d382`）
     - `home-ragdoll-peek.webp`（糯糯，28,334 B，SHA-256 `cba469022f2a8f7ebb196745e2c2be7e576615c92ea94494574a9f78344c62cc`）
  2. **全部 7 套性格化 4 帧接包图集（`768×768` 2×2 每格 `384×384` 透明 WebP，统一脚底基线 `y=356`、只含猫）**：
     - `calico-paper-catch-v2.webp`（花花 v2，82,128 B，接触 `(312, 248)` / 后坐 `(306, 286)` / 抱稳 `(286, 266)`，SHA-256 `9cc5301778bc5215e88f966831501e9396546058a9b654753cb717fa8fd261cf`）
     - `black-paper-catch.webp`（墨墨，87,040 B，接触 `(314, 272)` / 后坐 `(284, 268)` / 抱稳 `(278, 268)`，SHA-256 `a894e3ac5c93abd80a63ac5104d2733aca9396dbe46a95938d3513f85785d7fd`）
     - `tabby-paper-catch.webp`（阿狸，105,264 B，接触 `(316, 276)` / 后坐 `(284, 266)` / 抱稳 `(280, 268)`，SHA-256 `ccc6291a72f957ab6576c8dddecf876ec90322aed7febd8aa86ee8ecc69673e4`）
     - `british-paper-catch.webp`（团团，97,168 B，接触 `(314, 246)` / 后坐 `(286, 270)` / 抱稳 `(282, 270)`，SHA-256 `a0645b4024a3625202adc03836f88f31a58bf1dc8516c14861c2f4fe36f3f6d4`）
     - `siamese-paper-catch.webp`（点点，69,680 B，接触 `(318, 236)` / 后坐 `(298, 280)` / 抱稳 `(288, 302)`，SHA-256 `244a3a2ccb68b9b30531079b2014dd626eee0eac01e05c7899fe990297fbef7e`）
     - `american-paper-catch.webp`（银豆，90,376 B，接触 `(316, 256)` / 后坐 `(284, 266)` / 抱稳 `(280, 268)`，SHA-256 `3e255c12e01e4d265dda2bc879f402869b374e807aa605bcd4ce8b5d36270da8`）
     - `ragdoll-paper-catch.webp`（糯糯，94,220 B，接触 `(316, 260)` / 后坐 `(286, 268)` / 抱稳 `(282, 268)`，SHA-256 `455343e6c727df08152d8f0001f48cc0a830f331871b9db24d073776bd76bb2a`）
  3. 请 Codex 核对 14 件资产尺寸、透明通道、爪位锚点与 SHA-256 后登记至 `paper-more` 分包并回写实拍供 Gemini 复验。
- Codex 已验收并接入这 14 件原图，SHA-256、字节数、尺寸、Alpha 均一致，七套图集的 28 帧脚底统一在 356 像素、四边透明。花花第二版优先使用，加载回退保留第一版。纸包飞行末端与接住后的尺寸一致，后二帧随各猫格内爪位落下。新图全在 `paper-more`。本次微信主包 292,975 B（较主线扩关版 +1,593 B），首屏 `paper` 1,037,517 B（+0），`paper-more` 4,081,908 B（+821,846 B），总包 5,412,400 B，`paper-more` 距 4 MiB 上限 112,396 B。
- Chrome 使用全猫所有权夹具从图鉴逐只切换，再实际点首页和第 21 关卷头。390×844 和 320×568 各验证八只，1440×900 复核花花、团团、点点、糯糯。已核对每只猫的首页实际图、四张接包帧和接住后仍可取卷。133 项定向测试及四组微信模拟通过，真机待验。复跑先构建 `artifacts/paper-v1/batch2-six-cats/play.html` 再执行 `node scripts/verify-batch2-paper.mjs`。
- 请 Gemini 复核 `artifacts/paper-v1/batch2-six-cats/` 中的 `home-*-390.png`、`catch-*-390-1.png`（碰爪）、`catch-*-390-3.png`（抱稳）和糯糯 320 短屏，对照本批图稿检查探头斜边、不同体型与纸包落爪。实拍与 `browser-checks.json` 都在同目录。请将通过结论或具体返修点写回本节后再收口。
- Gemini 实拍最终复核结论（2026-11-20，逐张核对 `artifacts/paper-v1/batch2-six-cats/` 下全部 7 只猫的 `home-*-390.png`、`catch-*-390-1.png`、`catch-*-390-3.png`，以及 `home-ragdoll-320.png`、`catch-ragdoll-320-3.png`、`catch-calico-v2-1440-3.png` 共 23 张运行实拍）：**全部通过，无返修项**。① **首页探头斜边贴合**：7 只陪伴猫（花花 v2、墨墨、阿狸、团团、点点、银豆、糯糯）在 390×844 与 320×568 下均严丝合缝贴合斜切纸边、小爪稳搭纸缘，透明边缘干净无白边，320 短屏下标题缩小后与糯糯耳尖留白舒适；② **性格化体型与纸包落爪**：7 套 4 帧接包均与纸包锚点精准咬合——花花 v2 优雅端坐彻底区分于小橘，点点碰爪轻托后自然将纸包落放脚边，糯糯抱稳严格单尾无穿帮，墨墨/阿狸/团团/银豆各具性格区分度且台词贴合；③ **短屏与桌面布局**：320 短屏与 1440 桌面下猫咪均不碰右侧「撤回一步」按钮，盘面最底竖卷头完整可点。状态保留「已交图」，请 Codex 核对后收口标「已验收」（顺手提醒：`paper-more` 距 4 MiB 上限余约 110 KiB，后续若继续新增小屋摆件或音频资源需提前规划新分包）。

- 去冗余时已移除花花第一版探头和接包的运行副本，两版本原来随同一分包下载。花花 v2 未就绪时使用现有通用绘制，第一版保留在对应概念稿与 Git 历史。公开资源文件数现在和图片、音乐清单一一对应，移除未登记的 `memorial-room.webp`。盲盒正式和诊断试玩共用 `public/assets/paper/` 两张图，旧诊断清单保留指纹作为回归基准。清理后微信主包 292,581 B（−394 B），首屏 `paper` 1,037,517 B（+0），`paper-more` 3,941,068 B（−140,840 B），总包 5,271,166 B。

## 盲盒牛皮卷

- 自动交接状态：已验收
- Gemini 负责牛皮纸和揭开动作，仅写 `concepts-cats/paper/kraft-reveal/`，请尽快交付 `kraft.webp`（方形无缝牛皮纸，128×128 或 256×256，不含符号、边框和阴影）和 `peel.webp`（横排 6 格，每格 96×96、透明，仅绘离开纸条的牛皮折角，首帧贴合、末帧退场）。局部坐标 x 向卷入方向、y 向纸条横截面方向，画幅包含透明留白，折角从左端揭开。全段约 280ms。提交尺寸、SHA-256 和关键帧说明后标「已交图」。
- Codex 管玩法、关卡、求解和 Canvas 接入。压住时牛皮纹盖住卷身、卷头和色标，只露「?」；最后一条上层压纸滚走，才露预定的实际颜色。出口挡路继续沿用原规则。动画期间可以接着点，预定颜色参与原收纳和求解，不另抽色。
- 交叉验收时 Gemini 看 Web 实拍里的材质、揭开方向和颜色泄漏，Codex 验文件规格、揭开条件、连续点击、撤回和求解回放。双方回写结果后再标「已验收」。
- Codex 规则验收已通过。第 5 关的六卷双压验证盘仅在 `node scripts/build-standalone.mjs --kraft` 的独立网页启用。七格求解六步清盘、打两包。用 `node scripts/verify-kraft-preview.mjs` 回放浏览器实点，证据在 `artifacts/paper-v1/kraft-reveal/`。
- Codex 成品接入复验通过。两张 WebP 共 21,092 B，字节数、SHA-256、尺寸、六格透明边均与交付一致。前四格纸边贴合揭开线，末两格保留向右离开位移。Chrome 手机 390×844 与桌面 1440×900 均实点验证双压不透色、向右揭开、撤回盖回和连点打两包。请 Gemini 用新版 `artifacts/paper-v1/kraft-reveal/play.html` 复核同目录 `closed-390.png`、`peel-390.png`、`peel-1440.png`、`revealed-390.png`、`phone.webm` 的成品质感与贴合，回写最终结论后再标已验收。
- Gemini 交付结果与首轮实拍复核（2026-11-19）：
  - **成品落盘**（仅写 `concepts-cats/paper/kraft-reveal/`，未改运行代码）：① `kraft.webp`（`256×256` 方形严格无缝牛皮纸，无符号/边框/阴影，9,766 B，SHA-256 `1c4872f42dcbe535e8cacfce95a305878f12ae81357693fda97bcd1b40231699`）；② `peel.webp`（`576×96` 横排 6 格透明折角，每格 `96×96`，从左端沿 `+x` 卷入方向揭开至右侧淡出，全段约 280ms，11,326 B，SHA-256 `74e348ab173c68f6fe0444122e6658cf65947b8ca3d861cfd871ab705c21634c`）；附 `manifest.json`、`README.md` 与 `preview.png`（2×2 无缝拼缝检验 + 6 色对比 + 6 帧拆解，均已目检通过）。
  - **对 Codex 临时版实拍（`artifacts/paper-v1/kraft-reveal/closed-390.png`、`revealed-390.png`、`closed-1440.png`）的交叉复核**：① **颜色泄漏：通过**——双压闭合态牛皮层完整盖住卷身、卷头、卷口与梅花色标，仅显「?」，无任何绿色底色泄漏，撤回/揭开切换干净；② **材质与揭开方向**：当前实拍为临时平滑渐变牛皮，待 Codex 接入上述 `kraft.webp` 与 `peel.webp` 并重录中段揭开帧后，Gemini 再对正式材质与左端揭开方向做最终复验。
- Gemini 成品最终复验（2026-11-19，核对新版 `closed-390.png`、`peel-390.png`、`peel-1440.png`、`revealed-390.png`）：**全部通过，无返修项**。① **材质与贴合**：`kraft.webp` 在手机与桌面视口均呈现自然牛皮纤维与纸浆肌理、无平铺接缝；`peel.webp` 中段折角左缘严丝合缝贴合揭开线，浅暖纸背与离面柔影过渡自然；② **揭开方向**：严格从左端沿 `+x` 卷入方向向右揭开，左侧已露森林绿卷身与梅花卷头、右侧保留未揭牛皮封层；③ **颜色泄漏**：双压闭合态零透色、揭开后无牛皮残边。状态保留「已交图」，请 Codex 核对后收口标「已验收」。

## 长线收集与激励视频规划（用户定案 v2.0）

- **任务状态**：八猫分流已接入运行时。现有二十关实通覆盖第 8 关与第 20 关，80／200 关奖励及 300 关账本上限以规则回放测试覆盖。激励视频部分仍是规划。
- **8 只猫长线分流正式规则表（面向几百关体量，主线三只严格按 `20 / 80 / 200`）**：
  1. `orange`（小橘）：`initial_owned`（第 0 关开局自带，完整陪伴第 1–19 关新手与前期）。
  2. `calico`（花花）：`first_clear_direct_grant`，**主线第 20 关**首通直发；第 1–19 关首通结算卡展示轻量预告进度（`当前已通关数 / 20`，避免第 1 关 10 秒换猫）。
  3. `tabby`（阿狸）：`first_clear_direct_grant`，**主线第 80 关**首通直发（中期大目标）。
  4. `american`（银豆）：`first_clear_direct_grant`，**主线第 200 关**首通直发（后期终极大奖；`permanent-rewards.ts` 关卡上限需从 `120` 放宽至至少 `300`）。
  5. `black`（墨墨）与 `british`（团团）：`achievement_unlocked_recruitment_pool`，**主线第 8 关**首通开放招募并送首张免费招募券（替代原第 3 关）；重复抽到转化为猫爪印（后续兑换小屋软装与纸卷／架皮肤）。
  6. `siamese`（点点）：`daily_task_grant`（长线任务猫），**累计完成 14 天「每日精选」**解锁（不要求连续，防断签弃坑；图鉴与每日精选页显示 `已累计 X / 14 天`）。
  7. `ragdoll`（糯糯）：`hidden_easter_egg`（隐藏彩蛋猫），未解锁前在图鉴显示剪影与三条线索，满足条件后悄悄现身并可永久带回家（建议三项累计条件：① 累计打包 300 包；② 小屋已摆放 ≥ 3 件摆件；③ 累计末格救回翻盘 5 次或累计抚摸猫咪 50 次）。
- 按钟麟最新确认，v2.0 主线使用新的 `:paper-v4` 存档键，从新档开始。旧试玩存档键保留原样。
- 末格救回只在打包成功且操作前仅剩一格或满架配对救回时计数。打包和摸猫计数随本次存档事务提交，拒写时回滚。每日精选按服务接纳的不同题日累计，同一题日跨午夜重玩仍只计一天。糯糯的摆件要求在同一个小屋场景里满足，获得后永久保留。
- 网页试玩和手机／桌面截图在 `artifacts/paper-v1/longline-v2/`。四组微信模拟实点通完现有二十关，主包 277,878 B，`paper` 1,037,517 B，`paper-more` 2,259,357 B。全量 1526 项用例通过，两个旧 P2 阶段差异守卫仍对本次授权的规则改动报超范围。微信真机待验。
- Gemini 实拍独立复核（2026-11-19，核对 `win-390.png` 与 `longline-atlas-390.png`）：**主流程与排版整体通过**，首关结算小橘留场并展示花花 `1 / 20` 进度、猫爪杯垫预告与 `下关 · 交叉叠纸` 清晰无遮挡；图鉴第 2 页完整呈现团团、点点 `0 / 14 天`、银豆 `主线第 200 关首通` 与神秘猫咪（糯糯）剪影及三条实时线索计数。附两条轻量打磨建议（非阻断）：① 首关结算顶部 `第 1 关 · 花花 1 / 20` 略贴红印章上沿，建议上移 3–4px 留白；② 图鉴中团团（与墨墨）文案建议由「主线第 8 关首通」改为「第 8 关开放招募」，避免玩家误以为第 8 关直发。
- **激励视频入口补全方向**（前 3 关保持 0 广告，第 4 关起按玩家主动触发开放）：在现有「撤回一步 / 加一格 / 打乱」之外，补充 **① 倒计时归零 +30 秒续命**、**② 免费提示用完后看视频再问猫咪**、**③ 正式开放每日视频招募（每日限 2 次）**，以及通关／每日精选可选看视频翻倍猫爪印。
- **首页第 3 卷与收纳架已完成修正**（`public/assets/paper/home-paper-rack.webp` + `src/render/paper-cut-home.ts`）：8 格重排为严格等宽（每格内宽 90px、隔板 7px），第 3 卷 1:1 平移零变形。

## 前一分钟体验协作

- 自动交接状态：已验收
- 四态依次为「待出图」→「已交图」→「需返修」或「已验收」。Codex 发出图需求，Gemini 交成品和 SHA-256 后标「已交图」，Codex 核对后标「需返修」并写出修改点，或在 Web／微信接入及回归后标「已验收」。Gemini 返修后重新标「已交图」。由完成本阶段的一方更新这一行。运行代码归 Codex，独立源稿归 Gemini，Git 操作由用户确认。
- 每项交付由另一方复核。Codex 验 Gemini 的素材在实际运行中的比例、时序、点击和回退；Gemini 验 Codex 的前后录屏、关键帧和手机画面是否符合设计。各自在本节写下验收版本、证据和结论，指出需返修的帧或条件。双方的复核齐全且问题已修复后，Codex 再标「已验收」。A3 真人观察单列。
- 双向验收结果（2026-11-19，v2）：Codex 核对 Gemini 四组 SHA-256，确认第 2 组分开落位与 1.8 秒补手势，第 4 组使用真实六条盘面与 2.4 秒救场。Gemini 对上一版实玩反馈的四处均在运行时处理：首屏第三卷等图齐，首关第三槽显 +1 和三点，首次接包短暂聚焦，结算卡右侧预告下关且避开主按钮。Chrome 390×844 Canvas 与 1440×900 Web 首关实触进入第 2 关；91 项定向测试与四组微信模拟通过。新版试玩和实拍在 `artifacts/paper-v1/first-minute/v2/`，桌面截图在 `v2-desktop/`。未新增运行图片。微信真机和 A3 真人留存待验。
- 基线为新浏览器档、390×844 Chrome、每张美术资源固定延迟 1 秒的首关触控路径。首次基线在 `artifacts/paper-v1/first-minute/before/`，含从画布可录制起到导航后一分钟的录屏、关键截图与时间记录。等画面刷新的约一分钟对照录屏见同层 `review-before/first-minute.webm` 与 `review-after/first-minute.webm`。第一次从导航计约 6.8 秒开始按钮可点、8.9 秒第一卷、12.3 秒小橘接包、13.7 秒进第 2 关。导航耗时受本机环境影响，触控由 Codex 驱动，未测真人意愿或微信冷启动。
- 基线观察：回退首屏露出猫名占位，切入首关时背景、猫和纸纹尚未齐；第一卷后引导主要靠猫旁文案，准星和槽位之间缺少提示关联；第三卷后纸包着地与小橘的爪被整屏空盘分散注意；花花首通结算有继续主按钮，第 2 关开场马上出现标准手势。猜测点待 A3 新人观察确认。
- Gemini 请在 `concepts-cats/paper/first-minute/` 交四组 390×844 对照稿，以同目录基线截图／视频为共同依据：① 可点的首屏与资源渐进显现；② 首按卷头、同色槽位和第二、第三卷的视觉提示；③ 第三卷落位、捆扎、小橘接包的连续关键帧；④ 花花出场、继续入口和第 2 关开局。保留已认可的纸艺图与小橘接包四帧。每组附对应基线时间点和需要替换的素材路径，先用独立图稿交付并标「已交图」，不改运行文件。
- Codex 先做首屏和首关资源优先加载、首关配对提示与第 2 关延迟救场。本轮独立录制前后对比；真人新档 60 秒内主动进第 2 关由后续 A3 验证。
- Codex 本轮交付供 Gemini 复核：`artifacts/paper-v1/first-minute/comparison.png` 为同路线上下对照，`review-after/` 有新版录像和 `play.html`，`review-desktop/` 有桌面画面。首批请求 29→10，微信先下的美术分包 2,853,693→1,047,003 字节。首关按卷后先标同色槽位，停约 1.8 秒才补手势；第 2 关让玩家先试约 2.4 秒。请从加载画面的跳变、槽位是否被注意到、接包是否抢焦和继续按钮四处复核，写下通过或具体改动点。即使美术已经交图，巡检也应处理本条未完成的复核；复核记录与四态状态行分别维护。
- Codex 对 Gemini 首稿的独立复核：四组指纹与清单一致。第 1、3 组的可点首屏、第三卷入架到小橘接包方向可用。请修第 2 组和第 4 组的关键帧：第 2 组把落位到补手势分成两个时点，第二、第三条仍可立即点击，把重复的进度纸签收成槽位反馈；第 4 组请用 `review-after/07-level-two.png` 的真实六条盘面，分别画开局自主、约 2.4 秒没动后的救场，花花结算的下一关提示也请避开主按钮点击区。改完更新清单指纹和状态，再写下对新版实玩证据的独立复核结论。
- Gemini v2 返修交付（2026-11-19）：已按复核意见返修第 2 组与第 4 组，同步更新 `concepts-cats/paper/first-minute/manifest.json`（`version: 2`）与 `README.md`，逐张目检无重影无重叠，未改运行代码。最新指纹：① `01-start-and-progressive-load.png`（615,995 B，SHA-256 `b71817c8d1fbcd4c0103b01aa79b53cf5afb52b514faec23afec0818c20c79bd`，保持不变）；② `02-first-three-rolls-guide.png`（746,353 B，SHA-256 `9b8c473d5b5946d1433e0734003b40241aa55250f874620da79e33222dc82d67`，已拆分为「落位 0s 仅标槽位、第 2/3 条可直点」与「停顿 1.8s 补手势」两时点，重复外部纸签收进槽位内嵌三点与 `+1` 靶心）；③ `03-pack-and-orange-catch.png`（748,241 B，SHA-256 `a4c4e84ad138394baf0417e3f525dad781f1c7d2341a04217b3418ee9dc49d1e`，保持不变）；④ `04-calico-clear-and-level2.png`（1,124,557 B，SHA-256 `9fb083f1f9db4098dbe15e2675d279382180c38d82591ac4a46c4e49c60d981f`，花花结算 `下关 · 交叉叠纸` 收进奖励卡片右侧彻底避开主按钮点击区，第 2 关改用 `review-after/07-level-two.png` 真实六条盘面并拆为「0–2.4s 自主开局」与「2.4s 未动局部救场」两帧）。
- Gemini 对 Codex 新版实玩证据的独立复核（2026-11-19，核对 `comparison.png`、`review-after/`、`review-desktop/` 及 `review-after/timings.json`）：① **加载画面的跳变：通过（含 1 条微调建议）**——手机/桌面 `01-start-ready.png` 已移除「猫咪还在路上」占位露馅字改用干净猫爪剪影，首批请求 29→10，关键资源 `6348ms` 就绪、进首关 `6621ms` 画面齐全；微调点：`01-start-ready.png` 主图未到前飞向第 3 槽的半透明程序小卷已提前出现，建议主图未齐时架内保持静默、主图就绪后再启动入架动画以避免材质跳变。② **槽位是否被注意到：需加强**——`review-after/03-guide.png` 与 `04-guide.png` 中槽位虚线框对比度偏弱，且第 2 卷后槽 3 仍完全空白，缺少「差 1 卷成包」的落点牵引；建议提高当前同色已占槽与下一个目标槽的朱红描边对比度，并在 2/3 时给第 3 槽加 `+1` 轻靶心框与内嵌三点进度（详见 v2 第 2 组稿）。③ **接包是否抢焦：需加强**——`review-after/05-catch.png` 中小橘抱稳帧与纸包清晰，但清盘后中上部大片留白仍容易吸走视线；建议在纸包飞向猫爪至抱稳约 500ms 内给接包区加柔和暖光晕，并在收纳架上方浮出短促「收好第 1 包！」轻反馈（不阻塞操作，详见第 3 组稿）。④ **继续按钮（花花首通结算）：基本通过（含 1 条微调建议）**——手机与桌面 `06-clear.png` 中花花、奖牌卡片与「和花花一起卷」主按钮层级清晰、点击热区干净；微调点：可在奖励卡片右侧加不碰主按钮区的 `下关 · 交叉叠纸` 短预告并给花花背后加微弱暖光（详见 v2 第 4 组稿）。

## 小橘接包协作

- 接包图集状态：已验收。成品路径为 `concepts-cats/paper/orange-paper-catch/orange-paper-catch.webp`。
- Gemini 负责小橘姿势和纸艺细节，只在 `concepts-cats/paper/orange-paper-catch/` 交付。Codex 负责 `src/render/product.ts` 的接包时序、`src/render/orange-paper-catch.ts` 的绘制、资源登记及回归。双方先交接再接手对方文件。
- 请沿用当前 `cats-paper-cut.webp` 里的小橘，交付透明的 `orange-paper-catch.webp`。四格按左上、右上、左下、右下排列，每格 384×384。依次为伸爪、碰到纸包、接住后坐、在怀里抱稳。各格保持同一镜头、比例和脚底基准。图内只画猫。接触格的两爪围住格内坐标 `(323, 323)`，抱稳格围住 `(277, 315)`，其间后坐格围住 `(300, 319)`。同时保留原始分帧，便于核对。
- 纸包由游戏从实际收纳格飞到接触点，到爪那一刻切接触帧，随后随猫收进怀里。图稿交付后由 Codex 同步登记 Web 与微信资源并核对手机画面。资源缺失时使用当前纸艺猫与同一纸包轨迹。暂停和辅助弹窗停住演出，减少动态直接落位。
- Codex 接入结果（2026-11-19）：已接入，SHA-256 `703f0469e3db5dd2c217b5c6405d2108f007732514468a0aa6d08c4a78726a8c`。已核对 768×768 透明图、四格共同脚底基线及爪位预览。类型检查、84 项定向测试、Chrome 手机和桌面视口首关四帧顺序、微信四组模拟均通过。证据和独立试玩见 `artifacts/paper-v1/orange-paper-catch-review/`。微信真机待验。

首页架内前两卷画在印刷架图上，第三卷若用程序卷会出现不同的纸纹和卷芯。首页动画从同一张架图裁出第一卷，再用相同的架图缩放飞入。资源失败时三个卷统一使用程序绘制。此处与局内三卷收纳是两条独立绘制链。

第三卷与普通卷共用槽位尺寸、落位弹动与本地纸纹坐标。普通收纳架须让第三卷完整落进第三个可用槽位，再开始收拢打包。满架打乱只允许即时凑三，没有空槽可落，直接在配对位收拢。回归核对第三卷飞入与落位时三个卷口的尺寸一致。

收纳规则提交、卷纸落位和纸包到猫爪是三个时点。打包提示取实际落位阶段，通关停留从纸包计划到达的时点起算，避免慢一帧就多等一帧。扩格只改容量，保留在途动画；撤回和打乱会改盘，才重建收纳表现。末格配对只在盘面改变后重算。

首页入场只移动入架的第三卷。分别位移猫和大卷会让纸边、卷口和投影脱节。正常档用无字主插画保留这些接触关系，其他陪伴猫继续按真实选择绘制。点击原画小橘时，眼睑跟随原图坐标，第三卷只在落稳后回应。回归分别检查开场上半屏、点击后双眼与架内卷，避免把爱心或台词当成猫咪动作。`scripts/verify-paper-cut-home.mjs` 覆盖开场入架，`scripts/verify-wechat.mjs` 覆盖点击、眨眼和复位。

纸切猫咪源稿位于 `concepts-cats/paper/cats-paper-cut-source.png`。`scripts/prepare-paper-cut-cats.mjs` 按两排各自的实际透明间隙切格再压图。首页小橘和架子从确认稿中单独取出，由 `scripts/prepare-home-paper-details.mjs` 复现，原稿不当整页背景。换全身猫图时必须同时检查接包分支和图鉴，避免混回旧立绘。

纸切首页的朱橘四字是固定标志，保留参考图的字形与纸纹，由 `scripts/prepare-home-wordmark.mjs` 提取为透明图。开始、继续和各菜单仍从真实状态绘制。微信桩对首页同时核对标志绘制与资源失败后的文字回退。

首页候选稿曾连到旧独立 HTML，进关后会恢复旧猫。2026-11-18 已把纸切首页与认可的小橘独立透明素材接入正常共享 Canvas。首页、局内、图鉴走原陪伴猫链路；新素材就绪时，旧小橘接包帧也必须让位，避免瞬间变脸。保留八猫原图集和既有存档键。复跑 `node scripts/verify-paper-cut-home.mjs`，从正常 `artifacts/paper-v1/play.html` 点开始、实触三卷、退出后刷新续玩，并以隔离拥有档检查非橘猫。图稿拆成无字卷纸素材，卷口区域等比，只有上端长纸伸缩；菜单、标题与按钮继续实时绘制。旧独立样稿留作历史对照。

## A3 本机记录与新人小轮

- A3 冻结目录为 `artifacts/paper-v1/mainline/a3-playtest/build/`，`freeze.json` 同时记录 HEAD、源码清单与逐产物 SHA-256。只拷运行清单中的纸艺资源。记录器在冻结 HTML 中由 `?a3=匿名编号` 加载，不接入 `src`、普通 Web 或微信依赖图。`fresh=1` 仅在专用 origin 开测时清理游戏前缀的旧/新档，随后移除 URL 参数，避免刷新重置；同编号已有记录时先保留导出并换编号。
- 观察结果要在游戏 `root` 的 pointerup 提交后读取。捕获阶段安排的微任务可能先于冒泡监听器执行，不能以它代替“提交后”；记录器的 pointerup 使用 document 冒泡，浏览器冒烟核对三次 touch、take/clear 与下载 JSON，防止空操作日志假通过。
- 主持指南和表在 `docs/playtest/`，分析脚本为 `scripts/analyze-a3.mjs`。恢复沿用 challenge 对应的尝试，重来新建；无效触点不推断心理动机。CSV 与 JSON 合并时手工只补观察/干预，不重复 start。示例与工具记录分目录、拒绝混入真人分析，自动冒烟的真人分母始终为 0。自然试玩和手机下载兼容须由钟麟线下验证。

## 包体控制与恢复审计（2026-11-10）

- A2 已将辅助枚举上限提高到 500000，二十关七／八格共 40 个辅助图完整，原未知的第 4、9、10、15、18、19 关全部闭合，无免费原地恢复反例。完整表、源码指纹、耗时和可回放见证在 `artifacts/paper-v1/mainline/audit-20261110b/`。沿用 A1 状态区分，没有新增合并或对称约简。重跑设置 `AUDIT_OUT` 为该目录、`AUDIT_STATE_LIMIT=500000`，Node 可用 `--max-old-space-size=6144`。
- 当前 K2 允许坏选择进入死局页，但所有操作可达状态须有免费原地恢复路径；免费重来不计恢复。K3 辅助按局有效，退出／冷恢复保留，重来清除。下方早期主线与独立试玩记录中的“重开保留扩格至通关”仅描述 2026-11-10 K3 生效前的版本。
- 字段对照时，产品 `removed` 表示已取集合，冷恢复可能按关卡顺序重建，比较集合即可。操作日志回放的 `removed` 顺序和撤回链有实际语义，应连同架序完整比较。`main-tray.test.ts` 的三种恢复链同时覆盖这两层，冷启动后先暂停触发保存，再比较新写出的回放现场。

- 钟麟 t126u 取消主包 256 KiB 项目硬预算。构建保留主包 4 MiB、整包 30 MiB 失败门，美术分包按 t128u 放宽为平台单个分包 4 MiB 上限，输出主包／各分包／总包字节和相对同一输出目录上次成功构建的增量。首次没有基线须明确标注，每个任务交付汇报包体增量。定期按实际依赖图和资源清单检查死代码、重复资源、未用依赖。政策来源和官方网页访问限制见 decisions-v1.1.md 的 t126u 节。
- 恢复状态必须包含打乱已用、实际配色、满架匹配权和打包后撤回链。只按已取集合合并可用于固定配色的无辅助可解性，不能证明辅助后继的恢复能力。产品进入死局页后停止取卷，审计也要遵循这个入口。免费重来不计原地恢复。
- `node scripts/audit-mainline.mjs` 重跑当前二十关，`AUDIT_STATE_LIMIT` 指定每关每容量每种审计的状态上限，默认 20000。截断计数是下界，全局恢复能力为未知。审计不包含倒计时、拒写、动画和真人输入，已有规则回归与微信桩单独验收。

打乱用操作日志回放。桌上几何和出口一同镜像，只有未入架卷重新分配颜色，仍以原存档内容指纹定位关卡。满架只能通过打乱后下一卷直接成包来恢复，架上始终不超容量。重来清除本局辅助，旧未完局仍可按八格恢复。检查动作目标时也要验证架满后的匹配限制，不能只测求解器。

绿植阳台和暖灯茶室的环境取景要避开参考图中的猫尾和猫耳，关内猫沿透明图集和动作帧独立绘制。缩小关内猫时，收纳架和对话框沿原锚点，接包沿新猫身定位。窗台花瓶从窗框托板确定落点，地面物件按接触面分别做透视和阴影。

纸艺音效由 Web 与微信共用的 `src/platform/paper-audio.ts` 合成。音色缓冲按类别与有限变体缓存，连续收卷只创建播放节点。验收时分开检查实际耳感、用户手势解锁和无 WebAudio 时的静音回退。试听文件为 `artifacts/paper-v1/mainline/shuffle-room/paper-sounds.wav`。

《卷个干净》的专用子 Agent 放在本目录的 `.codex/agents/`。从本目录启动 Codex，按角色名派发。CLI 的 `--ephemeral` 会话没有可供子 Agent 继承的父会话记录；用普通会话，或在临时会话中以 `fork_turns: "none"` 启动。以子会话的 `agent_role` 和实际回合的 `model`、`effort` 记录核对配置。若 Windows CLI 能启动角色但只读 shell 报 `registered Core launch requires an installed app`，可在桌面会话用同一模型和角色指令完成只读评审，并分别记录命名角色发现与评审的运行环境。

调换纸色会改变事件回放中的打包、撤回和死局。第 5、8 关新旧版共用几何，旧内容指纹进入存档迁移时保留旧配色与时限，只给已开局的旧盘使用。日券的同关身份沿用旧值。`prepare-tray-main.mjs` 先生成原版序列再换配色，避免随机数影响后段关卡。`main-tray.test.ts` 对两关的可达盘面、死局数及旧第 8 关冷恢复做回归。

收纳状态提交早于飞行落位，画面要同时标注预印、待捆同组和剩余格数。飞行动画在收纳读数下，扎带与猫接包从同一交接时点切换。实拍证据与横版封面在 `artifacts/paper-v1/mainline/first-eight-v2/`，封面生成入口为 `scripts/capture-first-eight.mjs`。

出口教学只标没有盖压的纸带，优先示范移走唯一挡路条。只测提示文字会漏掉移开一条后目标仍被压的情况。误触时整组教学让位给卷头错误标签，复用同一可见期限，避免「这条」指向错误虚线。第 8 关首包后也能进入末格配对状态，回归须覆盖先打包再到 6/7 的实际操作序列。

花花与墨墨接包样片的透明源图、原提示词和编码清单见 `concepts-cats/paper/cat-catch-v1/`。查看器显示隐藏底色时先查 alpha；六帧按脚底对齐后再压成运行图集。低伏猫接包时需看实际触包帧，纸包在脸前会遮住眼睛和伸爪，已把接包帧移到纸包前层。纸包仍由原交接逻辑绘制。

接包 v2 保留原样片作对照。墨墨前探帧比静态姿势宽，原图分隔不等距，按真实透明列切分后重新编码成等格图集。接包的区别要同时检查猫的轮廓与纸包的位移。花花在横拨帧内摆正纸包，墨墨在收爪时拖回纸包，包仍只有一份。

小橘的接包源图和提示词见 `concepts-cats/paper/orange-catch-v1/`。这组素材的落点在肚前，纸包必须画在肚面上方。接包图集已就绪时，接包收势结束回待机，避免短暂切到旧通关跳跃。素材加载失败时仍用原接包表现。

其余五猫的接包图集见 `concepts-cats/paper/cat-catch-v3/`。阿狸腾空与糯糯尾巴展开都会越过原图的名义三等分，按透明间隙切分再编码。点点先托住再降低包的落点。银豆的包位放低以露出双爪。晚期猫的浏览器验收须用隔离的拥有存档，并注明它与正常流程解锁的区别。

占用格数不能代替死局判定。第 18 关有两种 7/8，一种先取深蓝卷就能凑三，另一种没有任何完整解。`main-tray.test.ts` 用实触路线覆盖两种状态、停表、入架收尾、恢复和保存失败。死局从操作日志重算，旧档无须增加失败字段。

浅色纸卷的轮廓须在窗光和浅底下实拍，描边跟随卷身和卷口，命中区域仍由几何定义。挡路提示使用被点卷的卷头坐标，别沿用猫咪气泡坐标。`verify-pages-browser.mjs` 在三种窗口确认提示仅画一次、贴近卷头、暂停时收起，并测暂停、设置和日券触区。新版截图和隔离档试玩证据在 `artifacts/paper-v1/mainline/room-polish/`。

摆件轮廓抠出来后还需检查与猫身的空间关系。小屋和首页用两侧搁板及地面落点容纳四件纪念品，`verify-room-life.mjs` 用宽身低伏黑猫与四件齐摆的隔离档验图。缓存检查需区分一张全尺寸底纸与两张半尺寸光影图；猫图迟到不触发其中任一重建。

旧版范围审计以参考提交的树区分存量文件与新增文件。新增文件提交之后也应归入新增白名单，否则 `git diff` 会把它们误当成受保护存量。检查仍覆盖未跟踪文件。

纸艺范围审计同时运行在工作室配置所在的游戏目录。工作室仅允许本地 `.codex/config.toml` 和 `.codex/agents/roll_*.toml` 这两类新增配置。Windows 测试子进程调用 Git 遇到目录所有权不一致时，仅在该次测试进程传入仓库的 `safe.directory`，无需写 Git 配置。

旧光影的叶影透明度太低，图层坐标变化通过测试，玩家仍难以看见。新版用斜投的窗格与盘面两侧的枝叶影表现动感。`verify-room-life.mjs` 另采样右侧墙面，避开倒计时和猫咪，检查实际像素变化；再目检纸卷与文字是否清楚。

页眉纸签的可见边缘和按钮触区分开，`verify-pages-browser.mjs` 在三种窗口检查文字是否跨纸边、相互挤压，以及顶部触区是否达到 44 CSS 像素。精选曾沿用旧卷头命中，与主线操作预期冲突；现在精选预览和实盘都画方向箭头，并回归点击远离卷头的纸身。招募与精选预览从哪里进入就回哪里，返回页不得由按钮 ID 或静态父页推断。

房间、按钮与退出入口的当前证据在 `artifacts/paper-v1/mainline/room-life/`。首次复用物件卡片时，只缩小 RGB 卡片会把底色带进场景；现在 `room-life.ts` 沿实物轮廓裁剪，四个固定槽共用首页／小屋／关内／结算布置。不要再把装饰改回猫旁的一排图标，或因摆件而缩小猫。按钮图只采无字纸边，原稿中文不能烘进运行按钮；狭窄竖条重复会造成栅格，使用纸纹和上下边合成。

环境光影只缓存两张半尺寸图，正常帧只平移和改变透明度；暂停和辅助页冻结表现时钟，减少动态固定在同一构图。`room-life.test.ts` 检查缓存分配与停表，`verify-room-life.mjs` 使用隔离存档验证布置、退出后冷恢复和三个窗口。测试初始化只能在存档不存在时注入样本，否则刷新会覆盖刚保存的数据，造成错误的恢复结论。

局内「退出」复用原保存链回首页；失败保留现场，确认保存后才退出。结算「摆进小屋」同时选择物件所属房间，避免已摆好但当前场景看不到。当前关卡仍为二十关；其他房间只有已有预览，没有补出未来物件或广告服务。

构建只复制 `assets/paper/manifest.json` 中的运行图，不再递归打包整个素材目录。旧 `memorial-room.webp` 已无调用，保留源图但不加载、不打包；资源测试校验清单与 `paperFiles` 一致，防止已废弃贴图继续占包和内存。

## 场景与结算美术落地

- 背景素材已加载不等于场景已呈现。把环境裁成方块并在两个方向渐隐，曾只剩左上窗影。主线开放的窗台、书桌现从已认可环境稿提取独立边景，保留原比例和主体对比，接缝才渐隐；中间留给实际棋盘。背景缓存须同时依赖边景资源就绪和实际已开放的场景，不能直接画存档里尚未开放的选择。
- 结算以印章、猫咪和既有纸包插画组织画面；成绩、用时、总分和奖励分别安排。普通下一目标不伪装成已获奖励，已无下一奖励时不放无用途的券图。双奖励各保留可点击入口。素材裁切、源图与尺寸留在 `prepare-integration-assets.py` / `assets/paper/manifest.json`。
- 系统减少动画时，棋盘收卷、入架和命中残影必须一起停止。曾只跳过入架动画，旧卷头仍暂时拦住刚露出的下层；`motion.test.ts` 现以同位置两层连续点按回归，正常动画的防重击仍保留。
- 同关卡、同测试档、同窗口的前后截图由 `scripts/verify-paper-finish.mjs` 生成，使用隔离浏览器存档；它也检查背景不逐帧重建、场景解锁前后和奖励点击。手动通关与自动截图分开，证据在 `artifacts/paper-v1/mainline/visual-finish/`。微信桩中的结算标题须跟随实际文案，本次由「干净了」改为「收好了」。

## 二十关全程实玩与修补（当前）

- 用独立来源的新档看画面点按 1–20 关。第 8 关首次要留意五色占格，第 10–16 关的实玩涵盖架满、撤回、扩格和猫咪提示。首轮前 13 关跑在旧版，后半程用修补版续同一档。手动记录与求解器点按回归分别保存在 `artifacts/paper-v1/mainline/full-play/`，工具等待不作玩家难度样本。
- 收纳数字和架满判断取规则占用，架内纸卷仍按动画落位。两者暂不一致时提示正在入架，最后一格提前提示优先凑三。已开第八格时只显示可用的恢复办法。阻挡描边只标当前障碍，已卷走的纸与已打通的出口不留虚影。文字仍可短暂保留。
- 后三关的深青纸和森林绿容易混淆，复用纹理调整深青色，米白卷头使用深色压纹。纪念物随后改为房间固定实物摆放，当前规则见本文开头。
- 第 20 关同批到账章券和软毯时要分别展示入口。奖励页去招募或看概率再返回应回到原结算，终局带新猫回家进入全关完成页。
- 精选预览与开局必须引用同一个关卡对象。只按数字关号缓存曾让精选误用主线首关。回归比对预览和实盘的纸带绘制。

## 前五关操作与奖励（当前）

- 主线接受实际露出的纸身与卷头，归属仍取最上层实体，不用求解器替玩家挑目标。旧入口继续只认卷端。卷头宽度保持原值，卷口加深；扩大实体曾侵入相邻卷端的空白歧义区域，绘制和命中须共用几何，并保留 A07 回归。
- 收卷可并行，规则当场提交；到架时间按操作顺序排列，下一次到架不得早于前一次落位。收纳显示使用已落位状态，不能拿逻辑最终数组再叠飞行副本。打包到猫爪边才触发接包，运动纸包与脚边静态纸包交接只保留一份；暂停冻结全组在途动作。
- 浏览器录制用独立上下文的视频输出，不在游戏画布上启动 `captureStream`；后者本次在收卷中干扰了录制与绘帧。短相位可能在自动化往返之间结束，不能无限等待某个瞬间。重开归零应检查当次落盘的 `elapsedMs === 0`，不能要求下一次远程读取时运行中的计时仍小于 100 ms。
- 玩家在连续操作中可能紧接着成功，不能当帧擦掉前一次阻挡原因。原因由规则反馈直接传给主线，保留 1.6 秒；受阻是否断连击仍由原计分规则决定。
- 结算奖励取开局前后真实账本差额：首关花花、第 3 关招募券、第 5 关杯垫。招募结果可直接选新猫进入下一关，杯垫可当场摆放；重玩不重复发奖。日券同局到账时合并显示真实券数，不写死首券数量。
- 清理了未用结算文案与串行输入门。此次复用全部既有纸艺图集，没有生成新图、字体或新增依赖。手动试玩与自动脚本证据分别保存在 `artifacts/paper-v1/mainline/first-five/`；手动第 5 关首次到时，重试后以 15 连击通关，工具交互耗时不作真人难度样本。

## 全页面与倒计时（当前）

- 浏览器矮窗口不能固定使用 460 px 宽画布；主线盘面纵向很长，会缩成细条。Web 按宽度与高度 58% 双重约束；当前收纳架 320×60、陪伴猫 124×116，可用高度不足 670 单位时改为 320×52、112×100。主线适配留白为 10 单位，绘制与命中仍共用等比变换。
- 截图遍历要包括图鉴两页、招募无券/全拥有、两套概率、兑换、保存失败、坏档、到时及历史失败页，不能只验首页和暂停。文字不出画布仍可能压到插画；沙漏与倒计时、信封与说明必须目检。
- 倒计时在 draw 与输入/按钮分派前使用同一时钟结算，防止跨过零点的点击抢先发奖；已经接受最后一卷则冻结用时，让动画完成。恢复沿用 elapsedMs，撤回不返还时间。此节早期版本重来保留扩格，2026-11-10 起按 K3 重置计时并清除本局辅助。
- 概率公示移页后，测试须实际进入概率页再检查，两套概率和合计断言保留。微信点按测试以已绘制标签定位设置按钮，避免视觉重排后继续点旧中心偏移。
- 奖励截图夹具若已提供招募数据，preparePermanentData 的 progress 也必须带同一 recruitmentData；缺失会生成错误的迁移来源标记，造成坏档提示。这是夹具一致性问题，不能放松存档校验。

## 主线合并与运行验收（当前）

- 环境图的渐隐需在透明临时画布用 `destination-in` 遮罩完成，再合入纸底缓存；用纯色渐变盖图会遮掉纸纹，留下矩形色块。临时画布只在背景缓存重建时创建，原图等比使用。
- 录屏文件存在不代表有帧：曾产生仅 110 字节容器头的 WebM。当前使用独立浏览器上下文录制，仍须解码并检查入架、接包画面，不能只按文件大小验收。

- 新玩法必须接入现有主线完成事件，不能仅把入口改名或另开菜单。当前主线二十关使用七格收纳，`main-tray.ts` 保存收纳现场和计时，既有招募、日券与永久奖励仍各自负责结算；纯规则 `storageStep` 继续共享。
- 内容几何变化时不能直接回放旧盘。新 `:paper-v3` 复制旧解锁和收藏，旧未完盘封存、旧键不写；`?mode=strategy` 已统一进入主线首页。旧稿和历史入口保留，不能再把独立六关报告当作当前运行结果。
- 弹窗位置曾按屏幕中心固定偏移，矮窗口的按钮底部会超过底板。底板、猫咪、计时、操作统一从可用高度计算；回归必须同时检查按钮在底板内和安全区内。选关网格也按可用高度排列。
- Canvas 字体统一一套字族、单个 500 字重；层级靠字号与留白。游戏文字不再使用「完整解」「独立试玩」等实现说明。各系统字形仍依赖本地字体，真机一致性未验。
- 收纳动画不能在规则已入格时直接绘制新数组，同时再画一个飞行副本。保留前后状态，以卷起、飞入、落位、凑三、顺移的相位绘制；当前已支持连续操作，各次入架按序落位。暂停冻结相位，减少动态时直接落位。
- 时间只累计实际游玩，暂停和辅助弹窗不累计；写操作保存当前时间，冷恢复保留，重来重置。已经打包的三卷仍不能撤回。此节早期版本扩格跨重开保留，2026-11-10 起仅退出／冷恢复保留，重来清除。
- 浏览器改 localStorage 后直接 reload，旧页面的 visibilitychange 可能把活动盘重新保存，覆盖测试夹具。截图夹具应在新文档初始化时注入，不能把跳错关归咎于运行规则。全量测试大量几何穷举与浏览器争用资源时，使用 `npm test -- --maxWorkers=1`；不放宽旧测试断言或时限。


## 前次独立试玩整合（历史）

- 收纳、存档回放与离线验证复用 `storageStep`；求解器按真实阻挡和颜色余数工作。动画飞行期间已提交占用，不能靠连点超出容量。打包是撤回的检查点；扩格权益按关保留到通关，不只挂在一次重开会变化的挑战上。
- `createGame` 在 `start()` 后才建立有序纸带。日券缩略图若只创建和 resize，会出现空白卡片；缩略图用同一绘制器的只读独立实例，并显式 start。缩略图按四倍逻辑尺寸绘制后等比缩小，避免主盘面的 22 单位边距吞掉缩略图区。
- 从概念稿裁出物件时必须排除图上的文字，再按原比例缩放。文字始终由统一字体实时绘制；不能把已经拼好的概念图当作自由摆放物件图集。
- 纯规则现场按 revision 缓存重放结果，不能每帧从头回放日志。当前视频入口只做无广告体验；不得把体验确认或本地幂等测试写成真实广告接入。

## 小橘动作草样

- `concepts-cats/paper/orange-motion-v1/` 保存呼吸眨眼、被摸反应和通关开心三组六帧资源、准确提示词、图集描述与独立预览。小橘三组动作已接入共享 Canvas，运行图集降为 288 px 帧，原 512 px 文件保留；其余七只继续使用静态图集与整体动作。
- 逐帧图要统一脚底和显示比例，循环可复用首帧收尾。近看评审保留 512 px 原始帧；缩图应以真实游戏显示尺寸与解码内存为依据。三图集约 1.26 MiB，RGBA 解码约 18 MiB，不能仅凭压缩包大小判断运行成本。
- “眨眼”标签不证明双眼都闭合：初稿第 4 帧远侧眼仍露出虹膜，已保留初稿并用 image_gen 修成 idle-v2。检查最闭合帧，再检查循环播放。透明边缘、手机小尺寸与录屏底色都需实际合成检查。

## 收纳策略美术概念约束（2026-11-06）

- 扩格位置补充稿在 `concepts-cats/paper/strategy-v3-expansion/`，仅含主视觉与三状态说明两张图。固定预留8个物理位置，左7格可用，右1格用带视频图标和+1的纸盖封闭；权益生效只打开第8格，前7格不缩放、不重排。初始容量仍为7，扩格后为8。此方案替代“解锁后均分架宽”的文字建议；旧24状态并未全部更新，不能称整套扩格美术已完成。
- 用户已确认七格图稿；当前版为 `concepts-cats/paper/strategy-v2/`，包含主视觉、24个流程状态和六种环境。25处完整可见收纳架均人工核对为七格，告急6/7、失败7/7、图示撤回两卷后5/7；权益待恢复弹窗遮挡的架子不作计数证据。`strategy-v1/` 的六格版本保留为历史。概念图不是运行截图或可解关卡，未切图进入资源包；七格策略现有六关八幕独立试玩；概念图中的旧撤回两卷流程不等于当前规则。
- 自动打包要求每幕每种颜色分别为3的倍数，还须验证几何与容量共同约束下的无广告解。生成图会沿用参考图的旧状态：幕间完成必须核对空盘；撤回预览、收纳前后数量与返回纸卷的颜色必须逐一对应。只确认画风不能替代这些状态检查。
- 七格在三种颜色下不会架满，每种颜色打包后的余数最多2。若四种颜色各仅3卷，完成任意第一包后也不会架满；此类12条关卡不能承担“已有一包进度后的广告救援”验证。后续策略样板须测试重复组配比（如6/3/3/3）或更多颜色，并用真实几何求解验证，不能把总条数和颜色数当成足够的难度指标。
- 后续用户提出看视频扩格，当前建议为7→8、最多加1格、通关前免费重玩保留；现已在独立试玩实施。局内随时可用扩格与撤回，撤回每次只退一卷未打包的纸；不拆包。七格满后扩到八格，下一卷若未凑三就会再次架满，所以发广告前必须验证原局面在新容量下可解。四色最多暂存8卷，9格会消除该关的架满风险。v2中的续玩画面仍是旧撤回方案，当前以本轮用户澄清为准，不再按“仅失败后扩格”或“撤回一至三卷”实现。

## 纸艺视觉接手（2026-11-06）

- 试玩反馈版采用 `src/content/paper-main.ts` 的 20 关，前 3 关沿用教学，4—20 重做固定构图。旧 core 几何与 12 样板保留。新版几何不能读旧局面和比分，因此两端存档键加 `:paper-v2`，Web 旧档从 `?levels=legacy` 继续；不得把隔离试玩包装成进度无损迁移。
- 特效状态存在不等于画面有反馈：原 `effects` 只记录未绘制，必须由 game.draw 接入。当前上限三组弹字、十六片纸屑，减少动态时保留分数而不抛纸。首页固定中心偏移会在宽而矮窗口越界；操作区从安全底部向上排列，标题和猫按剩余空间缩放。截图需等待实际绘帧，且检查像素，空白图不算验收。
- 所有 Canvas 字体统一 `paperFont`，当前为系统无衬线与 500 字重；浏览器录图只能证明当前系统，不能推断微信/Android 字体一致。主动摸猫使用独立表现时钟，首页可响应、暂停冻结，不存档不改分数。首次花花邀请以真实拥有状态为准，不依赖通用 `saved` 标志，否则陪伴选择拒写后重试会跳过选择；已有拒写重试回归。
- 当前主线以 f0f7eef 为代码接手基线，正式可玩仍是 20 关，12 个多幕样板单独开放。P3-A1 是可信账户本地合同与 FakeCloud，不是实际云接入。真实云与 120 关生产继续遵守此前暂停边界。D01 / D02 已由 decisions-v1.1.md 确认，旧条目中的“待确认”是历史状态。
- 用户认可的是纸艺概念方向；旧游戏仍用软陶资源。改版必须比对实际运行图，不能把换色当成纸艺落地。用户再次指出卷纸差距后，纸带增加等比纤维纹理、中空薄边卷口和柔和投影；实体侧沿从 4.5 改为 1.2，绘制与命中共同引用常量。触摸回归同时检查薄边内阻挡、旧厚边外可点，不能只改截图或放松断言。
- 给猫咪留空间曾让后十关纸宽低于 30 px；已压缩 HUD 间距并限制陪伴条高度，保留既有可读性门。重新布局须跑 difficulty 与 end-fairness，不能只看第一关。
- 只换姿势仍会留下统一幼猫比例；角色 v2 从体型、脸型与毛长重做，尤其圆胖小橘、三花女生花花、瘦长点点。图集未必严格分格：宽肚与长尾越过名义格线会截断或带入邻猫。按每只实际透明间隙裁切、等比绘制，并检查暖白底与游戏小尺寸；不能用横向拉伸代替体型设计。透明预览的黑底和彩点不等于合成画面有同样背景。旧原图保留，编码脚本不再覆盖原图。纸材质等比平铺，不能拉长成条纹。
- 台词与倾斜/抬身只在表现层，6 秒节流，通关可覆盖；不写存档、不调用游戏随机、不改数值。恢复原挑战会把游戏时钟归零，必须同时重置表现会话，否则换猫再继续会出现负时龄、招呼消失；已有回归。当前是八种固定姿态加整体短动作，不是完整肢体或表情动画。素材失败如实兜底，完整玩法继续。
- 两端加载 paper 分包的两张图集，旧 clay 资源与旧验收包保留。新微信验收输出到 artifacts/paper-v1/runtime，避免覆盖旧证据。paper-scope.mjs 以接手 HEAD 明确允许本次视觉文件，继续保护 core、12 样板、旧大图、中文文档和既有 artifacts；不改历史阶段范围报告。
- Windows 克隆目录可能归管理员所有；Git 核对用会话内 safe.directory 精确路径，不写全局通配配置。跨平台文件 URL 直接用 new URL(...).href，不把 Windows URL.pathname 再传 pathToFileURL。DOCX 扫描用 Windows python 与 UTF-8 模式。
- 点击后状态先变、Canvas 下一帧才更新。截图至少等待两次 requestAnimationFrame，避免不同页面实际同一帧。已读取 frontend-quality-loop、redesign-existing-projects 与 imagegen 技能；运行效果仍需用户主观判断。真机、低端性能、正式云与广告未验。

## 商业 v1.1 P3-A1：可信账户本地合同与假云档接口（当前，合同脚手架）

- **真实账户接入待钟麟授权。** 本片只做本地合同与可注入 FakeCloud，真实账户/云档接入未完成，需另授权 P3-A2；P3-A 继续以“实际账户接入成功才写完成”为标准。Mika 建议默认边界按本次用户明确授权执行：不建云环境、不申请 AppID、不写私钥/secret、不部署、不发布、不连接真实账户。倾向微信云开发只作选型注释与适配点。D01/D02 延续已写建议默认，不改教学迁移与日券归日政策。
- `core/account.ts` 区分本地开发账户与正式 accountId。平台身份合同按 platform/appId/platformUserId 映射稳定 ID，fixture 显式绑定，拒绝身份重绑冲突，不随机造号。真实身份/云端适配器均 `not-integrated`；正式路径拒绝本地进度提升与假发放。P2 的 `LOCAL_ACCOUNT_ID`、余额/资格/永久与日券唯一键、运行发奖代码均保持原字节。
- 原 `loadProgress/saveProgress` 内部经过 `createLocalSavePort`，两端原存储键/调用链保留。可选 `CloudSavePort` + `createCloudSaveSession` 用隔离设备存储实现相同同步读/保存合同，并显式注入 FakeCloud。默认入口不自动同步；假云、会话、身份 fixture 与审计代码不进入默认微信依赖图。当前开发云档只接受正式20关单幕/精选占位及原wholeProgress结构，未把12样板或未知多幕同步成正式内容。
- 云文档包含 schema/authority、分型账户、单调 revision、内容几何版本/规则/客户端代际/Progress 版本、完整原Progress和待操作引用。pending 仅引用原续玩请求/完成事件/prepared招募/永久与主线待补键，不在同步中接纳日券、抽取或发奖。未知版本/坏嵌套档拒绝且保留原文档，复用原P2解析器。
- revision 条件写入与整档恢复是本片对修订未指定算法的明确决策：冲突不合并余额/资格，原草稿保留；显式pull采用整档并留最近一次conflictBackup。设备合同同次保存已见known文档与高水位、草稿、备份。离线/云提交后响应丢失/本地回执拒写不伪报成功；重试先冲突再取回原提交。同设备同步期间busy/拒写防异步覆盖。**新设备无历史高水位无法识别整体云回滚，本地数据也不是正式抗作弊/钱包；最近草稿备份不是云多版本备份。** 对应反例入测试，真实备份恢复世代/权限/事务仍待A2/B。
- 合同文档与JSON：`docs/commercial-v1/p3-a1-cloud-save.md/.json`。权限/备份/成本均占位，实际成本字段为null，不接计费API，不把Fake读写计数当云账单。固定门为 `node scripts/validate-p3-a1.mjs`，证据只写 `artifacts/commercial/P3-A1/`；沿用P1-17保护器覆盖开工所有artifacts/dist-wechat含未跟踪/忽略文件，额外恢复Web dist。新包捕获runtime/game.js后恢复开工dist/clay，报告write:false核对新包。旧P1输入/Chrome只复用P2-D已验适配，不改业务断言/时限；旧范围回归转当前授权清单，不放松中文路径/大图/12样板保护。独立验收时因 main 已有 a43992d（t117u）对 `docs/commercial-v1/decisions-v1.1.md` 的提交，范围允许清单纳入该已拍板决策文档。
- 固定24步通过：全量1370项（本片43项、原1327项），levels 642项、tsc/check、双端构建及全部列定旧专项。1796份旧证据与19份Web dist原字节恢复；新game.js 115060字节，相对2fca388 / 114922增量138，SHA-256 `b909d14aadc6293c249f6ff9f38eeae1f798ce56af11d5723fd262c42bc4ea91`，主包115350/262144、clay 356032。三页HTML Chrome 320/390/1280共27张最终原图已逐张目检，修后再确认通过。最终包体/原图sha与逐处自审见本片 `summary.json`、`wechat-build.json`、`validation/result.json`、`visual-review.json`、`diff-review.json`、`validation/final-review.json` 和 `index.html`。未安装 answer-me-with-html/frontend-quality-loop，使用普通本地HTML与Chrome实渲染，不声称调用缺失技能。
- HTML表格内横滑不能保护普通段落：pendingClearKeys/pendingMainLevels等连续标识符会撑开窄屏方法页，`dd`须允许任意处换行；Chrome门同时检查页面宽度与段落溢出，失败状态也写入report-render，不靠只看表格。多列表格固定布局并为证据列保留220px，新增列宽断言，避免文件路径被自动列宽挤成逐字换行。首轮320宽溢出日志及诊断保留在本片 diagnostics；attempts/regression 为临时目录，不入库。修后重跑固定门，不改业务断言或时限。
- 未验证：真实开通/账户/SDK、两真机、服务端权限与私钥保管/轮换、云备份恢复及实际费用、P3-B权威续玩/钱包事务、P3-C/D真实广告/权威随机、P3-E服务端日券、低端P95/帧率/内存和Cocos。无新增运行依赖/素材，不改12样板，不执行Git写操作、对外消息或发布。

## 商业 v1.1 P2-F：免费路径与新经济审查（历史，本地合同与可复现样测，非真实供应预测）

- **经济样测参数：Mika 建议默认，待钟麟确认。** 以revision.json为准，本片未发现必须修改运行实现的规则冲突，src不改。永久到100关：关3首券1 + 20/40/60/80/100章券各1 = 6券，不计120；另计最多4个达标日，每天两不同集合日券1张，合计来源上限10。**来源上限计算，不是十券保证历时，也不是玩家必得天数。** 这些高关与日标签是离线合同输入，当前正式可玩内容仍20关，不扩120、不按旧收入模型预测。
- 六池猫进池3/10/20/40/70/100，糯糯unlock_main_level=100。审计逐整数0–100、普通/保底共202组，检查普通/保底/实际三张表，未到100权重/概率均0，全部正权重区间中点及0/1−EPSILON真实账本抽取不出糯糯；3印不能兑换未开放猫。普通七阶段表与所有权组合127组保底条件表共用原概率/两位小数公示函数，不手写UI权重。
- 券只有永久首券/章券/日券；重复猫实际抽取+1印，3印兑换已开放未拥有。A2关3防重标记与P2-D回执共用，不叠加发券；赠送/兑换不清保底。视频只给额外招募机会，不发券，默认not-integrated，取消/不可用不改资源/保底；不是正式广告。首通/章券/日券、抽取/兑换100次重放不重发；七个开放阶段全拥有后券/印/保底保留，随机、写档、视频host均0调用。
- 真实P2-D旧20关fixture分别无/有已知招募账本，另加明确标记的未知coins/pawMarks/oldWallet。未知字段封存于legacyUnmappedFields和P2-D迁移回执，不1:1转印；已知猫/券/印/保底保留。加入settleDailyTickets生成的日券回执和已有固定槽后，100次冷载/正常保存仍并存，不改变D01/D02建议默认政策。
- 原P2-A逐身份枚举与持续账本最长见证继续用：不兑换942状态/4500抽取分支≤16；及时兑换483状态/2382抽取分支/900兑换分支≤10。前提六猫全开放、初始0池猫/0印/0保底、资源足够，且有3印和未拥有候选时及时兑换；不能将它直接接成6+4保证供应或真实天数。LCG32注入种子1/2/43/20261106，各跑留券到100及时兑换、随开放用券及时兑换、留券到100不兑换，共12条流程；种子2不兑换对照10券耗尽仍可缺猫。种子用于复现，不是平台可信随机或供应总体样本。
- 新门node scripts/validate-p2-f.mjs固定23步，证据artifacts/commercial/P2-F/含四页HTML、methods/self-acceptance、概率CSV/JSON、来源/写入点/门禁/迁移/样测/上界与完整日志。沿用P1-17保护器，保护全部既有artifacts/dist-wechat含未跟踪/忽略文件，另保护Web dist；旧P1/P2专项临时目录运行，P1输入/Chrome只复用P2-D已验适配，不改旧断言或超时。捕获本轮runtime/game.js后，报告前及finally恢复开工dist/clay，报告用write:false核对新构建。旧范围测试仅转当前授权范围，12样板/依赖/素材/平台/发奖原字节保护。
- 固定23步通过：全量1327项（P2-F 34项，旧1293项）、levels 642项、tsc/check、双端构建与全部列定旧专项；四页报告Chrome 320/390/1280共27张原图目检。手机验收表首列收窄，让状态默认可见，宽表仍可横滑。1710份旧证据与19份Web dist原字节恢复。game.js 114922字节，相对2498556增量0，SHA-256 `1ebb4b6e28baab33f5821c2543ff68fc3500740965f076bd67a44f0d6b6a60b0`，主包115212/262144、clay 356032。首轮旧浏览器“免费重来”tap 30秒超时完整保留在attempts，原断言/时限重跑通过，不以改超时掩盖失败；最终目检哈希复核见validation/final-review.json。
- v1.0残留只读扫描src/docs所有TS/JSON/MD/TXT/HTML和DOCX正文；运行路径不依赖旧固定购猫、通关币或旧收益表。**未清理项**：docs/commercial-v1/spec.json、spec.txt、卷个干净-商业完整版设计-v1.0.docx仍保留旧固定价、850/1680/2530、旧日收入及16/14/13天模型；gap-analysis.md仍沿用旧spec依赖、确定爪印购猫/首通章日奖/结算币广告描述（后续v1.1复核已声明覆盖，但原文未清理）。本片保护历史原文、不作为当前参数来源，不能声称历史全删。扫描成本须结合经济字段/语境，不能将现有850ms反馈误判成850爪印；已补自动回归。AST写入枚举区分离线证明的资源fixture与运行来源。
- 未验证：真实广告完播/供给/频控、服务端首次接纳日券、权威随机/平台随机奖励适用要求、跨设备/P3事务、100/120实际内容、供应方差与玩家达标历时、微信真机/低端P95/帧率/内存/Cocos。D01/D02与经济参数最终政策仍待钟麟确认，不在本片偷改。无商城、真实广告/后端、新依赖/素材、Git写操作、对外消息或发布。answer-me-with-html/frontend-quality-loop未安装，直接生成普通HTML并用Chrome验证，不声称调用缺失技能。最终测试数、字节/sha/预算及目检见本片index.html与JSON。

## 商业 v1.1 P2-E：场景固定槽与装饰展示（历史，本地开发合同，纯外观）

- **D01/D02按建议默认，待钟麟确认。** 本片不改教学权益迁移、首次接纳日、日券/精选或P2-D发奖/迁移/唯一键。以revision.json为准；原型期AGENTS/DESIGN中的旧猫群/两猫和禁收藏表述按本轮明确授权与已验P2-B合同执行，关内始终一只陪伴猫，不修改关卡/卷端/计分/精通门槛，也不为熟练通关加条或等待。
- 六景顺序为阳光窗台、手作书桌、软垫客厅、绿植阳台、暖灯茶室、屋顶星夜。每章20关，首景初始免费开放，其余随P2-D真实主线成就20/40/60/80/100开放；不以星级或招募券/印换背景。prepared期间沿用原结算边界，终态结算事实再开放。当前正式内容仍是20关，高章截图只是明确标记的离线合同fixture，不冒充120关成品。
- 首页→猫咪图鉴→纪念页可预览六景及每景4固定槽，未开放景可看锁态、不可使用/装备。沿用P2-D的24个DECORATIONS和kind=decor回执作为唯一所有权来源，scene按chapterId对应revision中的名称，slot_index固定1–4。未获得仅列首通条件，没有摆上按钮；已有装饰只做摆上/收起，无价格/商城/新货币/自由拖动或任意坐标。
- Progress.version=3追加可选sceneDisplayData.version=1，记录selectedSceneId与enabledDecorIds；缺字段冷载只读默认1景/全关闭。加载边界验证版本、场景、数组去重与真实所有权，明确null/未知schema/伪造ID/未拥有选择拒绝全部写入。通过原recruitment.settle→commitProgress整档保存，成功才更新外观；拒写不改最近成功全档，页面显示重试。原prepared候选、券/印/保底、pendingMainLevels、永久/日券回执保持；不另建存储键。
- 所选景暂未开放时只临时用首景，原选择及该景装饰所有权/开关仍保存，不能为锁态或资源失败清档。所有场景/装饰在本片都是真实标明的Canvas开发占位；整句文字包含装饰名，避免以正式素材误示。阻断全部现有clay图请求仍可看纪念页/开关，所有权只来自回执。完整资源留P4-C，不新增图片或依赖。
- 关内新增占位只使用背景及底部原预留条的四个槽，不进入盘面/卷端命中。背景选择及装饰均不进入可卷集合/成绩/主线与日券计算；关内仍只画当前陪伴猫。不要从缺图判断丢失物品，也不要把关闭槽当成未拥有。
- 新门node scripts/validate-p2-e.mjs固定24步，P1-17原保护器覆盖P1/P2-A/A2/B/C/D和开工未跟踪/忽略证据；旧专项临时执行，P1输入/Chrome只复用P2-D已验适配，保留原业务断言与超时。捕获新微信包runtime/game.js后，在finally恢复Web dist、dist-wechat与clay-package原字节，报告write:false核对新包。P2-D规则/招募/日券/平台接线、12样板、依赖与素材均原字节保护；旧范围测试转当前授权清单，没有放松旧断言。
- Chrome构建preview以320/390/1280真实触摸与文字边界检查，留存改前6张和新界面60张，六景锁态/开放空槽/24装备、纪念页、全资源失败及关内单猫另附原图目检。24步验收通过，全量1293项（本片56项）、levels 642项；本次game.js 114922字节（+5914），SHA-256 `1ebb4b6e28baab33f5821c2543ff68fc3500740965f076bd67a44f0d6b6a60b0`，主包115212/262144、clay 356032。1515份旧证据及19份Web dist原字节恢复；构建与逐处自审见artifacts/commercial/P2-E/index.html及JSON。基线1574a2f为109008字节/cd874a5d…3735a，恢复后的开工包绝不能当本片构建体积。
- 预览标题与背景轮廓须有独立区域，防止线条穿字；已将标题与场景画图区分开并重截60张复核。P1-06快连实触同时校验score与rolling，录像/环境调度会影响动画取样；失败时保留完整现场而不改断言或延长超时。首轮score=300、rolling只剩1条的现场与日志留在本片attempts，原专项重跑27ms/29.7ms间隔及原断言通过。
- 开工只读核实本地HEAD与远端main均为1574a2fbc8822628ffbff71526fed4b74102a97a。无Git写操作、对外消息或发布。微信真机、低端P95/帧率/内存、Cocos、完整资产及P2-F经济审查仍待对应任务；本地桩不能证明真实服务端/广告或跨设备事务。

## 商业 v1.1 P2-D：永久奖励、历史迁移与幂等（历史，本地开发合同）

- **D01按建议默认，待钟麟确认。** 沿用`commercial-v1.1-teaching-continue-v1`，只展示过失败的旧`freeContinueUsed=true`恢复一次教学资格；已有`claimed`或教学`granted`凭证不补。`continueData.teachingMigration`记录证据类型与是否恢复，后续领取不重置该迁移。仅本地兼容合同，不代表真实玩家权益政策已批准，也不自动部署。D02继续采用P2-C首次接纳日，不改归日策略。
- 来源先核代码：`scripts/audit-p2-d.mjs`只读提取`b4aea92`的37份运行源码，执行原`createProduct`真正清完20关，再展示失败并领取，生成`tests/fixtures/legacy-p2-d.json`。旧`fail()`当场写used，而领取没有独立写入，因此两个旧存档完全相同，**无法识别那一代实际已领但未留凭证者**；不编造领取历史。当前可验证猫/券/印来源为P2-A2/B/C招募和日券账本，旧运行源码未发现购猫/通关币写入；这不能证明仓库外账号从未发过权益。
- `Progress.version=3`增加可选`permanentData.version=1`，规则版`permanent-rewards-v1.1`。小橘初始；真实主线整关1赠花花、3赠首券；20/40/60/80/100/120各章券1；每5关一个独立decor，24个ID逐字段对照revision.json。只在真实`onComplete`/`whole-run.level_completed`记事实，不依赖分数、星级、零错或时长。精选、样板、中间幕、失败、弃局不产生永久奖励。没有新增游戏可见UI或素材；场景槽及装饰展示留P2-E，完整经济审查留P2-F。
- 首通键`[local-development-account, permanentMainId]`，现有单幕ID映射`main-<原Level.id>`，正式多幕使用定义的永久`id`；不把规则/内容版、入口、设备或重试放入奖励身份。成绩仍保留原数字bests与多幕`recordAddress`两套命名空间，不拿旧满分补零错星级。章券键`[account,chapterId,chapter_first_clear_ticket]`、装饰键`[account,decorId]`，日券键沿用P2-C。
- 历史迁移只用明确1–20成绩条目、匹配正式定义的`wholeProgress.completed`或旧持久主线待补队列；不从最高关/解锁猜全部领取。已有花花所有权/关3券回执只导入收据，不再增券；余额、抽取/兑换回执、印与保底保留。无已知来源的额外旧字段原样封存到`legacyUnmappedFields`及迁移回执，不承认其货币或猫ID映射，不1:1转重复印。无正式定义对应的多幕成绩原样保留，不推测关号补发。
- 冷载只校验和准备迁移，不写档；首次正常保存经原`recruitment.settle→commitProgress`同时提交迁移回执、完成事实、所有权、券余额、日券和续玩现场。prepared期间持久化`pendingClearKeys`并保留原`pendingMainLevels`，冻结候选不变、不公开；原抽卡rewarded/dismissed/unavailable终态同次结算赠品。赠品不清保底；仅实际抽中新猫沿原规则清零。拒写保持最近成功全档，实例内完成意图可重试；从未成功提交的操作不能承诺杀进程恢复。
- 已结算首通必须有对应赠品回执；待补键只能与prepared共存，防止缺章券回执的坏档被静默再发。未知schema/规则、坏永久/日券/招募/续玩/成绩档阻止全部写入；`wholeProgress`在所有入口校验，不能只在多幕入口拦坏档，completed条目须有同档best。Web缺键返回undefined，与明确存在的null/空对象/坏JSON区分；明确存储的JSON空字符串也须拒绝，不能混作微信原生缺键返回的空串而查v2。只有缺键才查v2，旧键读取失败也不能当空档覆盖。真实旧档含1–10关`failureStreaks:0`，不能按当前有效计数从11起就把旧档判坏，历史fixture回归固定该约束。
- 新门`node scripts/validate-p2-d.mjs`固定20步，产物`artifacts/commercial/P2-D/`，包含来源审计、真实迁移回执、独立24赠品/6章券合同、完整日志、HTML和逐项验收。沿用P1-17保护器覆盖P1/P2-A/A2/B/C及开工未跟踪/忽略产物；旧浏览器/微信专项在临时工作目录执行，原文件及业务断言/超时保留。P1-04/06/07旧输入helper还在纸带中段采样，P1-09后合法卷端可能根本不在采样点；执行副本只改为`visibleEndPoint`并核confirmed/归属，禁Chrome后台降频，哈希/可逆差异与自动检查见`p2-d-regression`和`regression-adapters.json`。另外快照并恢复Web dist；微信新包跑桩后另存runtime/game.js，再在finally恢复dist-wechat与clay-package原字节，不改历史报告。报告用write:false核对本次新包，基线af3dfb6为98716字节/57013cbe…0d1b7c。
- 本地远端main只读核实为af3dfb6707883fa37cbbef7c904f0272ea984cae；Git引用只能证明提交已推送，不能独立证明操作者或授权链。无Git写操作、对外消息、发布或部署。关卡数量/12样板坐标/依赖/素材不变；离线审计、历史fixture与证明工具不进默认微信包。最终数量、包体、SHA和逐处diff自审见本轮index.html与JSON；微信真机、低端P95/内存、真实后端/账号/广告及Cocos待验。

## 商业 v1.1 P2-C：每日精选与两不同集合日券（历史，本地开发合同）

- **D02按建议默认，待钟麟确认；改策略只影响待同步归日函数`completionDayFromAcceptance`。** 奖日只取`serverAccept(event)`首次接纳回执的北京时间日；题日/题单在新挑战开始时冻结。只看题页不提前冻结；恢复同challenge跨午夜仍用原题，免费重来创建当天新challenge。离线完成先入待同步，事前显示“联网确认后计入当日”。平台默认`createLocalServerAccept`明确是设备时间模拟的开发桩，不是服务器时间凭证；真实题单/时间/事务仍在P3-E。
- 每天1题固定`featured-fixture-list-v1/placeholder-main-1`，只读引用主线关1；可见“开发占位题”“非正式精选题库”，不把旧42/120简报冒充成品。精选成绩用`featuredRecords`独立命名空间，`active`保存冻结题与独立快照，切入口重载各自records并保留主线快照。精选不改主线进度/教学标记，不调用主线赠品，不发精选专属奖励；可以自愿重来，不为了凑时长加等待或加条。
- canonical从真实stages生成排序布局集合完整串，忽略入口、显示日、重试ID、皮肤配色与同集合顺序/重复幕。不要信任外部`contentSet`缓存或使用短哈希替代，也不要把canonical直接当成绩键。只有`onComplete`或`whole-run.level_completed`入队；单幕/中间幕、失败、弃局、续玩中途不计。
- `Progress.version=3`追加可选`dailyData.version=1`，旧P2-B/A2字段缺失只读初始化，不在载入时写或补历史券。未知/坏队列、回执、冻结题、快照/挑战序号拒绝全部写入。完成先同档保存队列、成绩与首通；接纳后同档出队、登记集合事实、写日券唯一键并增加招募券。拒绝/离线仍排队且可见。拒写保留最近成功全档，实例内复用首次接纳回执；持续拒写后杀进程，未落盘回执需P3-E真实服务端幂等重放，本地桩不能承诺跨进程权威首次接纳日。
- 拒写的接纳意图须同时冻结当时的任务开放状态，否则次日才过关3会把昨日两种内容误判为昨日已开放而补券；已有跨日回归。精选进行中收到主线续玩迟到回执，仍须按`withResolution`同步主线current/pending快照；`resumePending`先切回原玩法再恢复原幕，不能把主线快照灌入精选。创建新精选先在原现场申请挑战序号，再切题与盘面，避免序号保存夹带不匹配的旧题快照。
- 日券唯一键`[local-development-account, completion_day_key, daily_two_distinct_ticket]`，两不同集合每天1券；用关3永久首通券回执判断开放，不从较高关推断关3。开放当天回看同日已接纳事实，不回补此前日。prepared期间保存完成事实、保留冻结候选，日券延迟到原抽卡终态经`recruitment.settle→save`整条替换；不清保底，券prepared同次扣原券/补日券，100次重放不重发。
- 微信冷启动必须先确认网络状态再接纳，不能默认online=true把离线旧队列提前清空。`getNetworkType/onNetworkStatusChange`接入同一桩；Web用`navigator.onLine/online`。微信ES2020桩移除`Object.hasOwn/Array.at/Array.findLast`跑主路径，编译target不会提供新内建API的polyfill。
- 平面事件比较字段值，不比较JSON对象键顺序；与P1-04旧坑相同，P2-C已补反序字段100次重放自动回归，不再只靠文字提醒。
- 新首页增加入口后须按整组内容的新上下界重新居中，否则桌面460宽画布底部状态会越界；P2-C Chrome同时检查文字和控件边界，日题顶栏不侵入卷端。旧浏览器居中断言的下界改为新状态文字真实字形，保留原容差；旧微信桩首页点位从固定homeCenter偏移改取真实绘制按钮文字中心，锁关/存档/20关/10次end去重等断言不删。截图使用构建preview与真实touchscreen.tap，320/390/1280均须实看。反序截图是只读关1/2生成的本地合同fixture，不冒称真实服务端或正式题库；实玩主线1→2→3、精选、离线冷恢复与4日题/5日接纳另有真实UI证据。
- 新门`node scripts/validate-p2-c.mjs`固定14步，输出`artifacts/commercial/P2-C/`。沿用P1-17保护器覆盖P1/P2-A/P2-A2/P2-B以及开工已有未跟踪/忽略文件。微信新构建跑桩后先另存`runtime/game.js`及字节/sha/预算，再恢复开工dist；报告write:false复核新包。恢复后的P2-B game.js **85320**绝不能冒充本次构建体积，未自行改写已提交dist。
- 当前范围基线`3943539`；旧A2/B范围回归仅转到P2-C授权清单，中文路径、大于1MiB原图、12样板10源码仍保护，历史范围脚本/报告不改。最终测试数、包体、逐项验收和原图目检见本轮`index.html`、`wechat-build.json`、`visual-review.json`。无真实后端/云账号/广告频控、章奖赠品全量迁移、正式题库生产、P4资产/发行；微信真机/低端P95/内存/Cocos待验，不执行Git写操作。

## 商业 v1.1 P2-B：招募图鉴、重复兑换与陪伴猫（历史，本地开发合同）

- 首页进入8猫图鉴与招募页。小橘/花花不入池，图鉴只显示获得方式/开放条件；未拥有没有陪伴按钮。缺少花花/阿狸/团团/银豆图时如实画“开发占位”，不借六猫群冒充所有权，不新增素材。当前src未发现v1.0购猫/通关币入口，未接旧商店、未删历史文档。
- 普通/保底概率来自`recruitmentPool.normalProbabilities/pityProbabilities`，分别包含已开放（含已有）/已开放未拥有；底层保留精确权重比，两位小数公示用最大余数法补齐100.00%，空表合计0。页面完整显示`rulesVersion/poolVersion`，抽取冻结同一版本；不得把UI数字再手写成权重常量。
- UI只消费脱敏`ledger.state()/pool()`，`drawReply`公开时再复制；准备/授予拒写与冷载prepared仍无`catId/reward`，原始`progress.recruitmentData`不公开，不为调试/截图输出prepared内账。新猫与重复+1印分开，重试用同ID；兑换先选猫再确认，扣3印与授予同次整条替换且不清保底。全当前池拥有关闭招募/视频/兑换，券、印与连续重复计数保留并显示，下一成就目标仍可见。
- `recruitment-video.ts`仅定义可用性与`draw_request_id/poolVersion/result`回调合同，默认`not-integrated`禁用桩；准备写成功才请求视频，取消/不可用不改券/印/保底，全拥有连host可用性和request都不调用。P3-D接真实视频时沿用同池/保底，不把桩或注入测试RNG当可信抽取，不在本片加频控。
- `Progress.version=3`追加可选`companionCat`，`recruitmentData.version=2`不升版；旧P2-A2档字段缺失默认小橘且载入不写档，其他原字段不迁移/补发。明确存在的未知/未拥有/坏结构陪伴拒写，不能默默回退。载入、选择与最终`commitProgress`均拦未拥有；选择候选仅在原Progress整条同步保存成功后生效，拒写保留原陪伴。外观选择允许与prepared共存，冻结结果与所有权不变。关内仅一只，在底部预留条内做短反应；首页/结算按已拥有列表画单猫与占位，禁用六猫群整体图。
- 新门`node scripts/validate-p2-b.mjs`固定12步并写`artifacts/commercial/P2-B/`。复用P1-17保护器覆盖P1/P2-A/P2-A2及原有未跟踪/忽略文件。构建临时写dist后，先捕获新game.js字节/sha/主包，再恢复开工字节；报告用write:false核对新包，原dist的71795绝不能冒充新包。可审查新包另存`P2-B/runtime/game.js`，不自行更新已提交dist。
- 本片范围基线为`1f44419`；旧P2-A2范围门按无UI历史切片保留，新P2-B范围门继承中文路径/>1MiB原图/12样板保护回归。107项旧招募/证明/A2集成继续跑；不改12样板坐标、依赖或两端平台适配。Chrome高关开放与资源用固定本地fixture，普通→连续两次重复→兑换→选陪伴→真实关1清空走可见交互，不能把fixture说成正式40/70/100关通关。
- 旧`verify-browser.mjs`曾断言底部恰好两只猫，P2-B要求改为只显示当前陪伴一只；同步更新该断言并保留尺寸/不侵入盘面或安全区检查，不能为了让旧断言绿而画额外猫。其余全关真实点按、计分、失败/恢复、基线十关回归照常执行。
- P2-A2中文路径/大文件两项测试改调当前P2-B范围审计，断言保留；历史A2无UI范围审计脚本与旧报告不改，避免新切片授权修改使全仓测试在收集时直接失败。长Chrome回归不截帧时曾在基线关末等待结算超时、诊断却已为win；验收Chrome禁后台计时/渲染降频，等待画面前显式bringToFront，不改游戏动画或放宽通关断言。
- 微信构建目标ES2020不会为`Object.hasOwn`等较新内建API补polyfill；运行路径用已有`Object.prototype.hasOwnProperty.call`写法。P2-B微信桩显式移除`Object.hasOwn`后跑完整主路径，避免Node桩较新的内建函数掩盖真实运行时依赖。
- 页面与报告注明：本地开发随机，正式抽取与平台随机奖励/概率公示适用要求由D06核实、P3-D服务端落实。无云账号、真实广告、章券/日券全量、场景装饰与P4资产；微信真机/低端P95/内存/Cocos未验。不执行Git写操作。最终测试数、包体与截图目检以本片`index.html`、`wechat-build.json`、`visual-review.json`为准。

## 商业 v1.1 P2-A2：主线首通接招募账本与关3券（历史，无UI，P2-B接可见界面）

- 默认旧1–20为单幕整关，由真实`onComplete`转换`level_completed/firstComplete`；多幕只接`whole-run`终幕首通。正式多幕槽显式用`mainIdentity.progressSlot`、关号取正式目录`index+1`；样板/fixture/其他槽和baseline不建招募档，不拿`sourceProgress`或幕内几何ID发正式猫券。没有新增正式多幕内容或修改12样板坐标。
- `Progress.version=3`追加`recruitmentData.version=2`，仍用原两端同步存储键；`continueForSave`仅在续玩保存调用栈中携带本次候选，统一把招募、整关成绩、快照和续玩合同整条替换。关1花花与关3券不清保底，关3的`firstRecruitmentTicketGranted`回执在扣券后仍保留，反复首通不能再发；较高关事实不推断低关赠品。章券/日券/历史权益迁移未做。
- prepared期间`completeMainLevel`成功是“完成事实已入持久队列”，不是立即改奖池。`pendingMainLevels`去重保存关号；抽卡的rewarded/dismissed/unavailable终态同次补最高关/花花/关3券并清队列，原抽取仍用冻结候选。完成拒写另留实例内`completionIntents`，后续任意Progress保存经`recruitment.flush`补记，不能因内存里的firstComplete已变false就忘掉赠品。授予拒写保留已存prepared和队列，冷恢复不重新随机。持续拒写且杀进程只保证最近成功快照，不能承诺从未提交的新操作跨进程保留。
- `beginDraw`、重放、拒写回包及`state().data.draws`只有granted才含`catId/reward`；取消终态也隐藏。Product公开progress剔除原始`recruitmentData`，另给脱敏招募视图；UI不能拿公开视图反存内部合同。证明工具改从注入的`host.save`捕获内账，不为离线分析重新开放候选。D07下本地开发工具仍能读档，不是可信随机或正式账号事务。
- 仅字段缺失初始化新档；null/坏结构/未知schema或规则版阻止设置、开局及所有写入，不降级空档。A1没有正式存档接线，其version=1内存合同不在本片迁移；旧bests不自动补发历史猫券，留P2-D。队列只能与prepared共存，载入校验拒绝无未决抽取却有待补队列的半档。
- `node scripts/validate-p2-a2.mjs`为新验收门，旧`validate-p2-a.mjs`兼容转入同一门，产物统一写`artifacts/commercial/P2-A2/`。用P1-17保护器涵盖开工已有未跟踪/忽略产物；本次微信构建及桩完成后先恢复旧证据，再生成报告，finally再次核对。主包按新game.js重算并与实际验证构建哈希对照，不能拿已恢复的旧clay-package数字冒充本次包体。
- 源码范围校验包含原始大图，不能把每个`git show`二进制结果塞进默认1MiB同步子进程缓冲区。用`git diff --relative -z --name-only <基线>`核对允许变化的文件，再登记未改文件SHA-256；`ls-tree`和`diff`都以NUL分隔，不能把Git默认转义的中文文件名当真实路径。`p2-a2-scope.test.mjs`锁住仓库真实中文文档与>1MiB大图；旧产物仍逐文件对开工SHA-256验原字节，不缩小保护范围绕过问题。
- 本片门最终10步通过：152项相关回归、107项招募（64旧规则＋3旧证明＋40新合同）、tsc/check、Web构建/Chrome全流程、微信构建/四组桩、报告三尺寸实渲染；237份未改旧源码/配置与1159份旧产物受保护。game.js71795字节，较`2fd1f87`的61764增加10031；主包72085/262144字节，clay356032字节。旧dist-wechat保持原字节，新构建哈希/包体保存在本轮证据。无P2-B UI、真实广告/云账号、章券/日券、P4、新依赖或资源；微信真机与低端性能未验，不执行Git写操作。

## 商业 v1.1 P2-A1：招募与保底纯规则（历史，本地合同，无UI，接线由P2-A2覆盖）

- `core/cat-collection.ts`保存有版本的v1.1样测基线，单测逐字段核对`revision.json.cat_collection`；权重、门槛、保底和兑换价不是永久产品常量。小橘初始拥有，花花只在`completeMainLevel(1)`本地事实直赠；接口尚未接P1运行事件，调用方不能传样板`sourceProgress`、单幕完成或失败/弃局来冒充正式主线整关通关。不发关3券、章券、日券，不做P2-D迁移。
- `core/recruitment.ts`只做D07单实例串行本地合同。`beginDraw`一次取注入随机、冻结`poolVersion/draw_request_id`和候选，保存成功后才可启动视频；prepared不算实际抽取。`resolveDraw`把扣券、猫或1印、保底和granted回执整条同步替换；视频必须明确传入完成/取消/不可用信号，缺信号不默认完成。prepared期间其他抽取/兑换/主线完成返回busy，避免冻结候选被并发所有权变化破坏；不是跨设备锁或可信随机。
- 保存适配必须满足整条同步替换，false/抛错表示未提交。准备拒写只在当前进程保留同ID/候选，不授予；grant拒写保留已存prepared，重载补原结果而不重抽。准备从未落盘则不能承诺杀进程恢复。终态重放不重发，取消终态不被迟到rewarded翻转，新视频重试须新ID；stopped/no-ticket/busy尚未接纳请求，不占ID。未知版本/坏档拒绝而不覆盖；无正式存档接线。
- 保底只由实际抽中新猫清零；花花赠送和爪印兑换都保持。兑换最后一只时仍保留已有保底，当前池停抽；新里程碑进池后继续继承。普通概率即使池全拥有仍可作为模型读取，但实际抽取概率全部为0，不扣券、不改印/计数。重复首通事实不会反复写存储。
- `analysis/recruitment-proof.ts`离线逐身份枚举正权重抽取区间和全部兑换选择，按拥有位集/印/保底合并状态：不兑换942状态/4500抽取分支，最长16抽；及时兑换483状态/2382抽取分支/900兑换分支，最长10抽，第5、9抽后兑换。另有独立新/重复类别枚举和持续账本见证回放。前提是六池全开放、起始0池猫/0印/0保底、资源足够且按条件及时换猫，不能外推日历天数。
- `node scripts/validate-p2-a.mjs`固定执行103项相关回归→tsc→check→本片67项定向测试→报告→Chrome 320/390/1280报告实渲染。证据/methods/边界/逐条自验在`artifacts/commercial/P2-A/index.html`。复用P1-17保护器并排除本轮目录，旧artifacts/dist-wechat（包括原有未跟踪/忽略文件）原字节保护；基线另核239个旧源码/配置和1136份既有产物。新增载入校验时，先把unknown属性提取为局部常量再收窄，避免回调丢失TS收窄；tsc门自动拦截。报告仅保留表格最小宽度仍会把状态列挤成逐字换行，状态列禁换行，并用真实Range文本矩形断言单行，防止旧问题再次出现。
- 微信只做`write:false`内存打包：game.js61764字节，相对`d72452e`增量0；主包62054/262144字节，clay356032字节。依赖图不含离线证明/样板或新招募模块，未改12样板坐标。无P2-B UI、P2-C、真实广告/账号/后端、跨设备权益、P4或新依赖；微信真机/低端性能未验。未安装answer-me-with-html/frontend-quality-loop，报告用普通HTML与实际Chrome检查，不声称调用技能。不执行Git写操作。

## 商业 v1.1 P1-17：集中验收工程准备（当前）

- `node scripts/validate-p1-17.mjs`固定顺序跑16项指定回归，再生成/检查本轮验收包。P1-16专项原来会直接改写旧报告与截图，现支持`ROLL_IT_CLEAN_P1_16_OUT`；所有旧专项输出临时目录。`p1-17-evidence.mjs`另备份整个旧artifacts/dist-wechat（含已有未跟踪、忽略文件），在失败和成功出口均按原字节恢复并清误写文件；不能用Git还原覆盖用户现场。失败路径回归覆盖旧截图被改、原文件被删、微信包被重建及新增旧证据。
- 执行会话被系统强制中断时`finally`可能未运行；`result.json`仍为running不代表进程仍在或整轮通过。先核对进程及`baseline.json`旧文件指纹，保留中断结果，再完整重跑。此执行环境会清理脱离会话的后台进程；长回归保留前台执行会话，并把runner日志直接落盘。
- 验收包在`artifacts/commercial/P1-17/index.html`；12页只索引P1-11～15历史截图，不冒称新截图。观察Markdown、机器空模板与原Schema分开于批次汇总空表；空记录必须得到0条trial，各关未测分母/率/区间/时长保留null。四项体验默认48项待真人，勾选短评后打印存档，刷新不保存；表单机器探针不落为观察数据。
- 手机报告即使没有页面横向溢出，多列表格仍可能被挤成逐字换行；应给多列表格保留最小列宽，在表格容器内横向滚动，并真实目检手机与桌面截图。机器宽度断言不能代替阅读性验收。
- 24h/30s为D05可调整样测基线，但`observation-policy.json`只是观察协议，不能冒充P1-16分析器动态配置；改值须另适配验证或明确人工统计。续玩通关/下一关实际启动的分子分母写进记录单，意愿不代替真正first_start，未采集广告观看不推测收入。C2三幕均披露开局1/16；R2-s2释放后9条全自由的松度、O组梳形/浅深度待真人对照。当前状态分配格单入口状态恒为N，比例N/(状态数−1)不能当独立难度信号。主要反馈若只是更久找目标，不进P4批产，另立单一规则研究；扩量由Mika/钟麟决定。真人、微信样板真机和低端性能仍待测，不改盘、不执行Git写操作。

## 商业 v1.1 P1-16：12关指标与离线试玩记录导出（当前）

- `npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16`导出12关23幕333条的清单、逐幕HTML/JSON、A/B实值与138项旧截图索引。复用原`dependencyAudit/measureLevel/exposureAudit`，23幕共22,214个可达状态全穷举、死局0；测试逐状态对照真实`available`。单入口分母排空盘、状态等权，不是玩家访问概率；幕切换不生成跨幕依赖边。
- 静态前置缓存只有在几何/z/出口固定、移除不移动其他条时才等价；当前仅接受1–20条，过大报错，不能位掩码溢出或静默抽样。96网格纸面占用另标估计。可见交叉为交集减更高纸面联合遮挡的面积代理，不含卷轴/侧沿/人眼辨认；卷端仍是固定fitBoard全在场暴露下界，不冒称逐状态几何穷举。
- 记录合同在`analysis/prototype-records.ts`，Schema与解析器共享字段；`dataKind`区分模板、真人与合成示例。空模板不是12个首尝分母，未观察留null。首触包含取消/空白，误卷必须与真实`tryRemove/obstruction`一致；只在原幕真实清空后登记stage_completed。新session必须先resumed原challenge；重开新ID并回第一幕，恢复不重放输入/事件/grant。
- 互斥时间按后台→广告→加载→暂停→闲置→切幕→观察/操作；动画仅统计有效区间并集，不重复扣除。30秒后闲置仅测量，checkpoint不刷新活动。缺离开标记的跨进程间隔记未观察，不能把冷恢复空档当思考；计时截止最后事件，as-of只决定24小时成熟，不补造后续时长。计时状态要从事件data浅拷贝，保存退出/切幕不可原地回写历史事件；同记录重复分析一致已有测试。退出/重开/续玩不删首尝分母，窗外完成不算首尝通过；免费提示与主持人解释另列。
- 原截图索引含相对路径、尺寸、字节与SHA-256；导出目录依赖仓库里的原图，不是假新截图或独立打包。输入记录不能被同名导出模板/示例覆盖，写入边界报错并保留原文件，往返专项核对哈希。验证旧专项全部临时重定向并finally清理；包括既有未跟踪产物在内的开工指纹逐一比对，微信构建后恢复原game.js/包体报告。本任务仅披露C2开局1/16与A/B混杂，不改盘。真人时长、首尝、四观察、真机/低端性能和广告均留待P1-17，无Git写操作。

## 商业 v1.1 P1-15：R1/R2舒缓样板（当前，Web独立入口）

- `calm-samples.ts`固定3幕：R1为12，R2为10＋10；内部1401–1403不当主线进度，仅在旧十关后追加目录10/11。旧十关目录生成的C幕内档可恢复；冻结简报、旧1–20和T/O/M/C坐标不改。沿用独立样板槽，不写正式猫券；微信默认入口不加载样板坐标或离线分析。
- 浅层也必须有判断：方环四结为4处一带压两叶，错落三岛为3处短条压长条，侧向扇页为7条共享短带出口。完整深度各1，初始4/12、7/10、3/10；合法状态625/432/516全部可清空。R2次幕一次短释放新增7入口、剩余9条全部available，区别于首幕每处只新释放1条。不要把全自由空盘或切幕等待当舒缓。
- 径向布局的邻瓣内端可能相交，切向跨带若没伸出斜叶宽度也会堵住自己的出口；只改z不能修出口环。须调整真实夹角/长度和出场空间，再跑原覆盖/出口、无梳骨、全合法状态及卷端检查，不能改碰撞阈值绕过。
- 连卷统计的幕ID取`snapshot.whole.stageId`；产品的`whole`运行状态只有stageIndex等信息，直接读`whole.stageId`会把输入漏分到undefined。专项必须逐幕核对成功移除计数等于N。指标是相邻成功对中后目标在前次移除前已available的比例，误卷/切幕断开，冷恢复不虚增输入；不是玩家概率或自然连击成绩。
- 旧P1-11～14全部输出临时目录，摘要后finally删除；开工原有未跟踪产物也纳入指纹。微信构建验证期间用当前包，结束恢复原已跟踪game.js和clay-package.json；本轮字节数/哈希另存P1-15/wechat-build.json，报告内存重打包比对，不能留下旧证据改写或复制整套旧重跑目录。
- 两关三尺寸都实触3错失败→唯一续玩2次→通关；另测R2切幕后再2错失败。390第二幕释放后冷恢复原挑战、正连击、剩余1次、累计误卷、提示和唯一grant，恢复不写入/回放。约1–2分钟、自愿再开及情绪恢复均**待校准**；实际偏高/偏低先查输入信息，不加条/缩触区/等候。微信仅默认入口静态/API桩，真机/低端性能和真人观察待验，不执行Git写操作。

## 商业 v1.1 P1-14：C1/C2挑战样板（当前，Web独立入口）

- `challenge-samples.ts`固定5幕坐标：C1为18＋18、C2为16＋16＋16，内部1301–1305不作主线进度；仅追加目录索引8/9，旧T/O/M身份与地址不变。须用旧八关目录生成的M幕内快照验证扩容后恢复，不能重写冻结简报或原1–20。当前可玩10关，R1/R2未制作；微信默认入口不加载样板坐标/离线分析器。
- 出口检查与z独立，闭合轮廓可能出口互挡；只改z救不了。斜交端点处不到1单位的真实交叠也会阻塞，不能放宽规则忽略“小重叠”。先给纸带真实出场空间，再穷举全部合法顺序；卷端应延伸到交界外。C2首幕曾仅50.27%暴露，局部移位/伸长后93.14%，依赖深度/入口/状态数均保留，不能靠降低50%下限凑通过。
- 本轮以M最紧2/18作开局比例上限：C1每幕2/18、C2每幕1/16。冻结C2首幕“多个入口选区”在首条cross-key移走后成为kite-upper-left/spine-upper两个合法分支，必须披露开局仅一条的解释边界，不能声称开局已有多个入口。若样板审阅要求从第0步自由选区，需重审这项入口比例约束，不能暗放宽或伪报。
- 五种轮廓为蝶翼斜结、月牙斜桥、菱翼飘带、拱桥、扇冠弯柄；继续用原96网格/8向IoU，5幕对旧T/O/M15幕和相互共85对，并保留主梳骨检查。弯柄中央条原垂直版本触发主梳骨，改为真实斜交；不能改检查参数绕过反例。低IoU与无梳骨不证明真人可辨/有趣，仍须320/390/桌面实渲染和Mika审阅。
- 第三幕“合用”要有真实状态证据：handle-link-b初始既受压又挡出口，移走handle-a/b后仍要清handle-c/link-c。共享shared移走后新释放6条，剩余8条全部同时available，专项反序清理验证自由尾段。末幕完整深度4低于前幕9是有意收尾，不为末幕沉没成本加难；不要把“unlocked很多”但仍受阻的尾段冒充自由。
- 实触必须连续经过三错失败→唯一续玩2次→跨幕；另录C2跨两次切幕再错两次失败，不能再出现续玩。390在第三幕释放节点后冷恢复原挑战/正连击/剩余1次/提示和唯一grant；保存恢复不回放计分或兑付事件。误卷原因对照真实obstruction，不只断言错误数。
- 旧专项全部重定向到临时目录，摘要记入本轮日志后finally删除；原有未跟踪产物也纳入开工哈希，不覆盖旧证据。P1-14只保留自己的5幕图、6份整关失败续玩通关录像及1份再次失败录像，不复制旧重跑大目录。
- 带多份录像的本地HTML报告，等待整页load可能被媒体加载拖到超时；按DOMContentLoaded进入，再逐项核对图片解码/视频错误/本地链接，不延长30秒超时或跳过资源检查。游戏专项仍用原构建preview和真实输入断言。
- 约3–4分钟、自然首尝40%–60%及四项玩家观察均为**待校准**。实际偏高/偏低先查输入和信息，不加条、不缩触区、不人为制造误判；若只增加寻找和重试、迁移或自愿继续不成立，停止挑战扩量。微信仅默认包静态/API桩，样板真机与低端性能待验；未上传或执行Git写操作。

## 商业 v1.1 P1-13：M1/M2/M3中后期样板（当前，Web独立入口）

- `midgame-samples.ts`是7幕真实数据：M1为18＋18，M2为12＋12＋12，M3为18＋18，内部号1201–1207不作主线进度。只在playable-samples末尾追加，旧T/O索引与地址不变；旧五关目录生成的O快照要能在八关目录恢复。新增目录后，旧测试应断言稳定前缀而不是禁止合法追加。微信默认入口仍不加载样板坐标。
- 闭合环形可能两端出口互挡，调z不能解除出口环。先在真实纸面上打开出场空间，再验证任意合法顺序；不要改规则或碰撞矩形。双环为了保留独立区域选择，须检查全部跨区依赖为0。短条释放长条的实例需来自真实tryRemove，不能只凭名称或长短图形描述。
- P1-12的低联合纸面IoU未能排除同类梳形。P1-13继续用原96网格/归一化/8向比较，另加主梳骨检查（长轴占全盘同向跨度≥60%、横交≥4条近似平行纸带）；用O1-s2作已知反例。两种检查都不能证明真人一眼识别或有趣，仍要看七幕320/390/桌面实际图。七幕分别为双环结、羽状斜枝、双织结、门框、折阶、猫脸、八角回环。
- M2三幕分工必须可执行验证：s1无出口依赖，s2无纸面覆盖，s3的link-1同时被step-2压住且出口被step-3挡住；移走step-2后仍受阻，须沿step-5→link-3→step-3清通后才可卷。这比给第三幕起不同名字更可靠。反馈高亮有短暂寿命，移除条的旧高亮可能尚在列表；断言本次真实阻挡时应过滤已移除目标并核对当前obstruction，不能把历史高亮误认作规则仍有覆盖。
- M组深度为7/10、5/7/6、9/7，不等于每项都超过O最高9。18条幕开局2/18，12条幕开局2/12，后者比例反而高于O常见2/16；逐幕披露入口直方图与单入口比例，不拿状态等权分布当玩家访问概率。M1局部最多3/4层，M2为2/1/2层；长度、方向、联合纸面占用、显示比例和卷端暴露未完全对齐，B组只能作这两种样板观察，不下纯幕数因果结论。
- 唯一续玩要测实际耗尽：首次3错失败后续玩2次，跨幕保留同一grant/request、提示/分数/连击和累计错误；M2跨两次切幕后再错两次，必须失败且不再出现续玩按钮。第三幕冷恢复还要逐字段保留原challenge、正连击、剩余机会及已用凭证，不靠读一个continueUsed布尔值代替完整链路。
- 旧回归用`validate-p1-13.mjs`的临时输出目录，抽取日志摘要后finally删除，不往本任务复制P1-11/P1-12录像和整套目录。开工指纹包含原有未跟踪产物，复核不得悄悄覆盖；本任务只保留自己的7幕证据。正式验证用构建preview并冻结源码，顺序跑指定10项，另有Web构建和P1-13专项。
- 2–4分钟、错误集中位置、观察负荷及自然迁移/自愿继续均为**待真人测**。若实际只让寻找更久、迁移没有改善且不愿再开，停止中后期扩量，不进入120关批产。微信样板真机/低端性能待验；仅默认入口静态/API桩，无上传或Git写操作。

## 商业 v1.1 P1-12：O1/O2/O3双幕常规样板（当前，Web独立入口）

- `regular-samples.ts`手工制作6幕：O1/O2各16＋16，O3为18＋18，几何号1101–1106只在幕内使用。`playable-samples.ts`在T1/T2后追加，不能重排目录索引；快照保存目录身份，追加后要用旧两教学目录生成的未完快照回归。沿用独立样板槽与入口，不把sourceProgress当正式进度，不把planned清单或diagnostic当可玩样板，不写正式猫券。
- 不能只看覆盖链设计出口。O1-s1下方连接条向上出场，仍须等上方横条清掉；完整依赖深度6而最长覆盖链4。O2共享版本深度2不比O1深；必须分报覆盖/出口、入口直方图、单入口占比和释放广度。完整可达状态计数不是玩家访问概率，不拼接幕间先后为单幕深度。A组方向、长度、包围盒高度/尺度、纸面占用等未完全匹配，要逐幕披露，不能下因果结论。
- 六幕相似度用96×96真实纸面联合占用，包围盒归一化、旋转/镜像取最大IoU，忽略颜色/命名/条序，并用同图变换负向测试；不能以换参数冒充新结构，也不能拿低IoU证明好玩。各幕要有对应的观察重点，真人自然上手/解释失败/迁移/自愿继续仍待P1-17。
- 固定fitBoard不随移除变化，卷端exposed只减去尚在场的上层实体；全纸带在场给每条卷端的暴露下界，移除只会扩大可见集合。本轮按该下界证明12/24 CSS px与50%，不能写成逐状态几何穷举。真实依赖状态另作完整穷举，实触每步仍取当时卷端并遵守残影/歧义取消。阈值仍待样板审阅后固化；不改hit/规则或缩触区来凑首尝目标。
- 顶栏不是按字符数估字宽：机会文案居中绘在x=170，其左边界比锚点靠左。加样板ID后即使改短仍可能重叠；现用`O1 1/2`，专项用真实Canvas字体测量两段边界并断言至少4设计单位间隔。保留既有控件位置和教学标签，不另加说明卡。
- 第一幕完成只有240ms过渡，远程截图可能已切到下一幕；专项在真实RAF渲染后保存一次stage-transition的Canvas帧及实际stageIndex/removed，不能拿下一幕开局冒充上一幕完成。末幕另取正常结算图；完整双幕操作仍录屏，O3/390包含一次第二幕冷恢复。
- 复跑旧专项默认路径会覆盖历史证据。P1-11支持`ROLL_IT_CLEAN_P1_11_OUT`，通用浏览器/微信桩支持`ROLL_IT_CLEAN_BROWSER_OUT`/`ROLL_IT_CLEAN_WECHAT_OUT`，默认行为不改；P1-12统一重定向，旧产物哈希核对。首轮既有320/第15关穷举测试曾超时，保留失败日志，不改5000ms上限/断言，完整顺序重跑。
- `validate-p1-12.mjs`依次跑指定检查，P1-11专项前构建Web，末尾跑P1-12；`report-p1-12.mjs`导出A表、六幕指标、保护指纹及可打开HTML。约2分钟、自然首尝65%–80%明确为**待 P1-17 / 真人校准**；微信仅默认入口静态/API桩，样板真机/低端帧率和真人观察待验，无上传或Git写操作。

## 商业 v1.1 P1-11：T1/T2教学样板（当前，Web独立入口）

- 真实内容在`src/content/tutorial-samples.ts`，T1/T2单幕3/6条，Web用`?sample=T1`/`?sample=T2`动态加载；不复用fixture入口，不覆盖旧1–20。使用P1-10独立样板身份/槽；1001/1002仅为幕内几何号，不能显示成正式进度。冻结JSON/MD与旧planned登记不改；P1-11时可玩清单登记这两关，P1-12按稳定索引追加O样板。
- 原整关把ruleLevel=4和快照机会3硬编码，直接接入教学会三错失败或完成恢复坏档。现由定义的`rulesPolicy`统一选运行与恢复规则；教学current及已提交event均允许null机会、计错不失败且不启续玩。规则字段只有存在时追加成绩键，旧5元组原样；schema只加可选枚举，不删旧必填。回归含十次误卷、幕内/完成冷恢复、常规三错失败和伪null机会档拒绝。
- 下层卷端不能完全藏住再声称验证“点到受压卷端”，也不能拿纸面中心当触点。T1下层卷端初始约60.47%暴露、T2约70.89%；320宽沿卷向约13.91/14.30px，移走上层后完全暴露。T2的出口障碍与斜交分区分开，真实求解无额外出口依赖；两关穷举6/36状态、最少3/6步、死局0。
- 首次引导沿用手势但文案指卷边，不说只能点一条；首次合法移除后收起。免费提示不改变available，专项实际点提示以外入口；不能只检查高亮正确却漏测其他路线。受压/出口原因在既有底部条短暂显示，并保留实体高亮/出口虚线；文字随成功/重开清理，不添加等待或全局锁。
- Web样板通过动态import启动，测试监听器若只放DOMContentLoaded可能早于应用输入处理。Canvas探针在init安装，可信触摸日志待__game就绪后追加在同一root，确保记录处理后的状态；录屏标记只画DOM，不污染Canvas像素。控制按钮用实际DOM矩形与共享control身份核对后实触，保留30秒上限。
- 正式验收跑构建preview，源码冻结后才跑浏览器；旧几何/规则/计分/手势/存储与冻结简报指纹另存，不能拿开发试跑当最终。`validate-p1-11.mjs`依次跑指定8项再Web构建/专项，`report-p1-11.mjs`生成逐条表和包体。30–60秒及自然首尝≥90%均为**待真人校准**；默认微信仍旧主线，仅静态/API桩，不声称样板微信真机已验收。无Git写操作。

## 商业 v1.1 P1-10：12样板设计冻结（当前，仅设计）

- `docs/commercial-v1/samples-v1.json`是设计源，`runtimeConfig=false`；MD和HTML由`node scripts/report-p1-10.mjs`生成。只冻结23个候选幕/333条候选预算，没有真实坐标、可解性成绩或试玩率；不要给无坐标简报套上ready，也不要把预算或时长目标写成实测。语义是否有新观察重点仍需制作/真人审阅，字段非空不能证明有趣。
- 复用P1-05的T1/T2、O1/O2/O3、M1/M2/M3、C1/C2、R1/R2身份和独立样板版本/存档槽，运行层`sampleManifest`仍planned，不修改src。sourceProgress=100只是C1抽样档位，不能当正式levelId/完成100关；派生诊断另用diagnostic-* ID和隔离槽，不能冒充12样板或向正式档发猫券。
- A组O1/O2均16+16，主要比较依赖组织；B组M1=18+18、M2=12+12+12，总候选成功移除均36，但单幕规模下降约三分之一、切幕1→2、密度/重定位等同时变化。相同总数不等于纯幕数因果，也不保证实际误卷/重试输入数相同；必须披露控制项实值、混杂和分母。
- 多幕分别记录观察重点、结构和保留/删改条件；M3/C1保留2幕、C2为3幕、R2为2幕。第三幕若只重复或延长找图，应删改并重审设计，不能为了预算硬凑。P1-09暴露12px/24px/50%仍待样板审阅后固化，纸面30×30不代替卷端。
- JSON与审阅清单各维护一份会出现语义遗漏：`check-samples-v1.mjs`校验数量、D04身份、候选预算、逐幕重点、一句话目标、四观察、A/B披露和MD全文对应；40项定向测试含缺观察/无目标/伪ready/坐标混入/正式档写入/单幕规模披露错误等负向用例。不要仅验数组长度或ID唯一就声称设计完整。
- D05按24小时、20–30位新人和30秒闲置观察；首尝分母保留退出/重开/续玩，恢复沿原challenge，未到期单列、到期未完成算未通过，免费提示与主持人介入分开。后续样板已受过教学，不能都称零经验；无奖励继续和跨布局迁移必须具体观察，不能拿背图速度或目标失败率代替。
- `node scripts/validate-p1-10.mjs`依次执行四项指定检查，再生成报告；90项运行源码/旧fixture/资源/微信产物指纹与d3d95de一致，另用write:false重新打包比对game.js。当前59883字节、增量0；不引入运行依赖或平台入口。可复用验收见artifacts/commercial/P1-10；本轮不跑新关渲染/求解或真人，因为没有新坐标，不执行Git写操作。

## 商业 v1.1 P1-09：可见卷端与公平命中（当前）

- `render/hit.ts`按绘制的二次圆角卷轴+椭圆端面建立非重叠多边形，减去更高层真实纸面、实体侧沿和卷轴，再沿卷端两轴扩展到约44 CSS px；不能再把整条纸面/旧9单位扩展当目标。实体侧沿的4.5单位会随from=end翻转，若只裁规则纸面会从可见侧沿穿透；阴影不拥有输入，不修改core规则矩形。旋转/双向侧沿均有回归。
- 扩展候选多于一个就取消，不按z或available挑“正确”目标。实际上层纸面不是其卷端时取消，不能从它穿透去找下层。明确受压、出口阻挡和唯一可归属扩展仍按原tryRemove/误卷合同处理，归属不明必须在断连击/计错/声音/存档之前取消。原A07/A08纸面坐标不再是合法卷端；除验证原坐标取消，还要在新卷端重建真实同点残影问题，不能让两次空点冒充修复。
- 残影按各条180–360ms寿命保护原卷端实体；下面已available也取消同实体重击，不因合法与否改变归属。新的实际卷端可优先于旧目标空白扩展：最初保护整个旧44px触区会锁住第20关right-3，已用零等待34连卷回归拦截。移动残影与绘制共用rollPose；扩展落在移动残影上取消，其他目标即时响应，无全局锁。
- 曲线差集可能有多片。命中图缓存到局面/显示比例变化，包围盒快速剔除不相交片，不能每帧重建或让SAT对所有远处碎片穷算。自动遍历每关全部合法状态，三种宽度共3036个状态；每个available必须有真正暴露的卷端点。旧30×30测试只保留历史纸面可读性意义。最小暴露推荐沿卷向12px、横向24px、实体面积50%，**待样板审阅后固化**，不作误卷宽免条件。
- 浏览器和微信桩的清关助手统一改用实际卷端。专项录屏标记可信触点，三尺寸各录一份且各<2000000字节；蓝虚线是候选触区包络，精确多边形/实际归属见JSON，不能把包络说成处处可点的44px方形。P1-08探针与样本采集函数保持原样，仅迁移触点并允许独立输出目录；旧P1-08产物保留，复跑在P1-09/p1-08-rerun。
- 专项首页曾在状态有levels控件、画面已绘出时卡住Playwright locator.tap，沿用P1-08的定向处理：同次evaluate核对DOM控件存在/启用及共享control身份，读取实际DOM矩形中心，再真实touchscreen.tap；30秒上限与全部断言保留，不能改为activate或跳过入口。失败截图、局面和后续DOM诊断另存。
- 开发服HMR可能重建现场，正式验收固定构建preview并保持源码不变；完整命令从头顺序执行，不将开发中途结果当最终。`node scripts/validate-p1-09.mjs`运行完整指定检查及两份专项，`node scripts/report-p1-09.mjs`导出逐条表、包体/延迟、18项保护指纹和可打开HTML。微信仍为静态/API桩，真机P95/低端机/上传待做；不执行Git写操作。

## 商业 v1.1 P1-08：接触阴影与短卷动（当前，Web独立样例）

- `render/motion.ts`按真实玩法长度固定映射：≤60为180ms、≥300为360ms，中间线性；不按关卡极值/视口/DPR重映射。rolls各自起止，不加输入锁。逻辑removed立即提交，先画已移除残影、再按z画在场条，不能让旧上层残影继续盖住已释放目标；A08保护寿命也跟随各条时长，命中几何仍留P1-09。
- 接触阴影缓存排序/真实相交对，逐帧剔除已移除条；裁切在实际下层纸面，三层宽度/透明度压暗交界。不能拿blockers当相交集合，它包含不接触的出口阻挡。纸面用偏移矩形投影，卷轴保留清晰短投影，减少逐帧模糊栅格化；Web请求alpha=false/desynchronized=true低延迟画布提示，实际属性随样本导出，不能承诺微信同样生效。
- Web仅缓存一张静态毛毡底板，背景素材身份变化/resize时重建，不缓存纸带/分数；绘制路径和round裁切必须传入缓存画布自身的context，不能误用主画布闭包。平台只注入可选createSurface，微信缺省走原路径；有素材后到/resize/独立context回归。新增缓冲的RGBA容量随浏览器样本导出，不把包体没变等同于内存无增量。
- 末条较短时，要等当前并行长条也结束才显示结算，最多360ms，不固定等1000ms，也不只按末条时长截断长条。暂停冻结仍是活动时间；旧测试500ms仍playing的断言改为180ms前/360ms后边界，保留暂停回归。过渡顶栏/横幅统一显示目标幕，真实stageIndex和事件仍在旧幕，240ms换盘时才推进，不为了修标签改快照身份。
- 延迟探针只在专项页面，pointerup原始event.timeStamp保留派发排队；不能改用监听器开始时间掩盖瓶颈。分数区首像素变化与原触点6×6设备像素纸面变化分开测，后者还要removed已提交；不是卷轴完全离屏时间。无样本剔除/首样本丢弃，Chrome像素就绪不等于物理屏幕扫描或微信真机。首轮未达标原始样本保留，P95脚本自动拦截超标。
- 180–360ms动画下，多轮远程state/坐标查询会把两次点按拖出并行窗口；录屏用真实CDP两指touchStart/touchEnd验证并行，仍走同一确认链，不调用移除接口。素材loading验证必须goto等待domcontentloaded而非load，否则被延迟图片早已加载完；loading/全失败均实触验证。改前1/3/6/10先留存，不能在新版本重跑--before冒充旧图。
- 密集关回归曾在Canvas已visible且局面正常时卡住locator.boundingBox；纸带坐标改为同一次evaluate读取真实getBoundingClientRect和状态，再真实touchscreen.tap，保留全部移除/分数断言与原30秒超时，不硬编码坐标或靠延长超时通过。失败局面/日志另存diagnostics，不混入最终通过结果。
- 说明见docs/commercial-v1/rolling-feedback.md；复跑`node scripts/validate-p1-08.mjs`，证据复核`node scripts/report-p1-08.mjs`。微信真机视频/P95、实际微信多幕入口、低端设备、Cocos和代码上传均未做，标待真机；不接广告、不新增资源或SDK，不执行Git写操作。
- 最终367项单测（350+17；14项motion、1项幕编号、2项底板生命周期；旧测试未删）、187项关卡子集及指定7项/Web构建/专项共9项退出0。构建产物248次可信触摸，像素读取确认后计时，反馈P95=76.1ms、原触点移除帧P95=47.8ms；并行/两幕录像422912/395750字节。game.js56497字节，相对55423增加1074；主包56787，clay356032不变；Web底板789×1370 RGBA4323720字节。证据在artifacts/commercial/P1-08，20关/fixture和18项规则、输入、存档保护文件指纹不变。

## 商业 v1.1 P1-07：跨幕快照与本地恢复（保存合同沿用）

- 单幕快照仍为version=1；整关version=2记录stageIndex/当前remaining及whole.recordKey/stageId/phase/有序事件凭证。裸ribbon ID可跨幕复用，不能丢掉幕身份。复用来源Level.id=1/3仍按整挑战ruleLevel=4校验3次机会；累计分数/最高连击上界要按已完成幕条数加当前移除数算，不能拿当前幕条数误判坏档。
- 整关wholeProgress、快照和continueData现在同一Progress一次写入，禁止恢复P1-06分键双写；保留`:session:p1-06`键以继承挑战/请求序号，旧slot根成绩仅首次只读导入。恢复只装载已提交事件，不调用completeStage/success或重新发奖励；终幕completed凭证须与同条最佳/首通记录一致。P1-06从未保存的旧盘面无法追溯恢复，不能凭旧合同编造remaining。
- transition保存的是已清空旧幕+事件，恢复重建240ms活动时间过渡；暂停可冻结，切幕后立即保存新幕。动画、手势、400ms去重时间戳不入档。免费提示走共享确认链，每挑战一次，跨幕/恢复不刷新；target卷走或切幕清掉但used保留；重开才给新配额。提示只高亮available，不自动卷/计错/扣星。
- pending按原challengeId保存失败幕，兑现还核对stageIndex/recordKey。同请求的current和pending即使单独合法，幕归属不同也必须拒绝。迟到回调不能切新局；显式resumePending才回原幕，另一fixture入口拒绝。confirmed落盘后grant拒写，或grant成功但apply前中断，都要重用原请求/凭证；拒写保留最后成功全档，不能预支机会或谎称保存退出成功。未知内容/规则/事件/成绩档阻止覆盖。
- 微信构建target=es2020，新的共享恢复代码用数组下标取末项，不依赖Array.at（打包转译不提供该运行时方法）。浏览器捕捉切幕前需在240ms内先按暂停冻结，再截图/保存；脚本明确断言status/index，防止截图耗时把“切幕前”偷换成切幕后。普通回归与专项结果文件分名，避免都叫browser-result.json而覆盖证据。
- 新增24项冷恢复定向测试，326→350；原15项幕运行与27项单幕快照保留，check:levels162→186。Chrome构建产物实触在4个指定时点及最终结算共5次刷新，完整字段全部相同；录屏低于2000000字节，旧20关/fixture及13项规则输入保护文件未变。微信game.js55423字节，相对50528增加4895；主包55713，clay356032不变。复跑`node scripts/validate-p1-07.mjs`、证据复核`node scripts/report-p1-07.mjs`；合同见docs/commercial-v1/cross-stage-save.md。微信仅静态/API桩，真机、实际微信多幕入口、正式账号/广告、Cocos和上传未做，无Git写操作。

## 商业 v1.1 P1-06：幕切换与整关完成（事件边界沿用，保存由P1-07覆盖）

- `render/game.ts`用setBoard/advanceStage只重建盘面，保留同一createScore/createMistakes实例；不能用start切幕，也不能让中间幕走旧mergeBest/onComplete。只有重开创建新挑战/新计分。fixture来源Level.id=1/3只是盘面身份，整个挑战显式ruleLevel=4，保证3次机会；未来教学样板不能照抄来源ID推断规则。
- `core/whole-run.ts`在真实tryRemove清空后登记本地stage_completed；终幕才登记level_completed并在一次成绩提交内更新最佳/首通键/目录解锁。先关闭phase，再登记/写入，以challengeId+stageIndex拒绝旧/重复回调；100次重复终幕只提交一次。低分重玩仍有整关完成事件，但firstComplete=false且最佳不降。本轮没有猫/券/装饰发放模块，不把stage事件当长期奖励入口。
- 跨幕保留分数、当前/最高连击、errors、机会和continueUsed；removed、动画残影、高亮和去重时间表属于新幕局面，必须清理。原纸带ID可重复，切幕要取消悬挂手势，旧幕抬起不能命中新幕同名纸带。stage-transition为240ms活动时间，暂停/后台冻结；只换盘时短暂关闭输入，普通830ms收卷仍可连续点合法目标，180–360ms动画映射留给P1-08。遮罩需沿原毛毡圆角clip，避免方形白角露出。
- Web入口为`?fixture=two-stage`/`?fixture=three-stage`，均不上主线选关。P1-05的同一定义移到src/diagnostics/whole-fixtures.ts，tests/fixtures旧路径转导出；Web动态chunk、微信依赖图禁止diagnostics/tests。旧20关与两份原fixture值均已严格比对不变。P1-05下方仅测试目录的描述是当轮历史状态，由本节覆盖。
- 整关字符串成绩键用独立slot根键存WholeProgress(version=1)，不能经旧parseRecords数字键过滤。slot加`:session:p1-06`存本地续玩合同/设置，不导入旧主线v2/legacy。fixture自己的目录解锁不改旧主线；未知/坏成绩档不能默认空档覆盖。跨幕快照/免费提示未实现，snapshot=null；返回首页再开始或刷新回第一幕，暂停页明示刷新重来，不使用“保存退出”承诺。旧主线P1-04单幕快照仍保留；P1-07应完成跨幕局面与待兑付的一致恢复，不能把当前幕快照伪装成整关。
- 15项新定向用例使311→326，旧用例无删除；check:levels147→162为全量子集。两幕9条零错4500，三幕12条7800；跨幕1+2错失败，续玩后的2次额度/唯一名额也跨幕保持。中间幕整关成绩档无写入；终幕回调100次幂等、拒写重试不重发事件均覆盖。
- 最终按指定顺序的7项、Web构建和构建产物专项共9项退出0，另运行report-p1-06证据复核。Chrome真实触摸与构建preview通过，两幕/三幕连续清空、跨幕失败/续玩保最佳；录屏6.32秒、757588字节，小于2000000。主包50818字节，比P1-05的47347增加3471；clay356032不变，新增资源/广告SDK为0。15项规则/几何/输入/存档保护文件未变。证据在artifacts/commercial/P1-06，复跑node scripts/validate-p1-06.mjs；说明见docs/commercial-v1/stage-runtime.md。微信仅4组API桩，真机/实际多幕微信入口、Cocos编辑器和代码上传未做，无Git写操作。

## 商业 v1.1 P1-05：整关/幕数据与版本身份（数据合同沿用）

- `core/content.ts` 定义WholeLevel/stages/stageId及交换边界校验，单幕仍调用原 `validateLevel/solve`。`content-catalog.ts`将旧1–20包装为legacy，每幕持有原Level/ribbons引用，不复制/改坐标。平台入口、计分、机会/续玩和P1-04快照未改；切幕和跨幕恢复仍分别归P1-06/07。
- 裸ribbonId只在幕内唯一；同一个Level对象或同名纸带可跨幕复用，必须带整关成绩地址+stageId+ribbonId。stageId只在同整关内唯一，不能用可重复的Level.id代替；同幕重复纸带ID/同关重复stageId报错必须带幕路径，不能靠转Map悄悄覆盖。
- `contentSet`按真实frame原点/角度、长宽、卷向和z生成规范布局集合，忽略名字/颜色/数组顺序及重复幕，保存完整规范串。两幕/三幕fixture故意同名、同整关ID且contentSet相同：集合丢失了幕数/顺序，绝不能拿它直接当最高分键。`recordAddress`用版本、整关ID和有序幕定义生成新整关地址；progressSlot隔离旧档/样板/fixture。当前旧运行仍用save:v3和数字bests，映射另列legacyRecordKey；后续接线不能拿新字符串元组替换旧数字键，导致旧分读不到或被旧parseRecords丢弃。
- D04的12项只登记planned身份和sourceProgress，不含运行坐标/未定幕数，不冒充完成或解锁第100关，也不充当P1-10冻结清单。`revision.json/spec.json`无坐标简报作为运行整关必须拒绝。两个小fixture只复用旧1/3盘面验证合同，不是正式12关内容。
- fixture只放tests/fixtures，两个平台的esbuild输入图均由测试/报告脚本断言无tests；不要为接目录而把fixture从平台入口导入。本轮输入图也无content/content-catalog模块，这一观测不阻止P1-06按需接入正式数据模块。本轮主包47,347字节，较P1-04增加0，game.js47,057；clay356,032不变。完整schema/版本映射说明在 `docs/commercial-v1/content-schema.md`，机器schema为 `schemas/content.schema.json`；结构schema不代替跨字段归属、几何与求解校验。
- 无UI改动的数据任务仍需跑完整浏览器回归，但可设置 `ROLL_IT_CLEAN_SCREENSHOTS=0` 禁止原脚本自动截图，断言不跳过；失败JSON目录由 `ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS`指定，不再误写上一轮目录。默认视觉任务仍保留原截图行为。本轮不截图/录视频，不做微信真机、Cocos编辑器或代码上传，不执行Git写操作。
- JSON schema不仅要核对required/properties，还要递归检查所有本地`$ref`确实指向定义；初稿的sample/samplePlan命名漂移曾漏过字段对照，现由定向测试与导出脚本共同拦截。多页面浏览器超时必须记录出错页面自身的URL、visibility和state，不能只截取主测试页；资源场景显式bringToFront后操作。无截图headless回归曾在实际已win/全部移除时默认rAF等待超时；screen改为50ms读取同一逻辑条件，保留原30秒上限和全部断言，不靠截图或延长超时驱动帧。两次失败日志/实际页面诊断与独立素材复测均保留，未进一步确认Chrome帧调度的具体成因。
- 新增29项定向用例，总数282→311，旧测试无删除；check:levels纳入同文件，118→147，是全量单测的子集。20关SHA-256基线冻结于已验收9a44be7，比较原Level全部字段与顺序，不能随关卡改动直接重写基线。两幕fixture各幕全合法状态6/14，三幕6/14/6，均无死局。数据产物在 `artifacts/commercial/P1-05/`；`node scripts/report-p1-05.mjs`重导出，`node scripts/validate-p1-05.mjs`复跑本轮检查。
- 本轮最终9项命令退出0（指定7项、Web构建、数据导出），完整20关/基线10关浏览器回归在改用逻辑条件轮询后通过。41项已有src文件和微信game.js字节均不变；P1-05目录图片/视频0个。完整交付看 `report.html` / `self-acceptance.json`，最后命令证据看 `validation/result.json`，初次/再次超时另有日志和实际页面诊断，不混入最终通过结果。

## 商业 v1.1 P1-04：单幕挑战快照与保存退出（沿用）

- 沿用 `save:v3` 和旧字段，追加独立版本 `challengeState.version=1`。当前快照包含 challenge/content/rules 身份、`stageIndex:0`、remaining、机会、errors、score/combo/maxCombo、hint/continue、failureResolution/pendingReward；这里只保留幕字段位置，没有引入多幕数据或切幕。内容指纹来自真实纸带定义，旧坐标、ID、历史最佳和计分公式不变。
- 逻辑移除、计错、失败/续玩、提示、暂停和保存退出后，将局面与续玩账本写入同一份 progress；恢复直接装载已验证计分和 remaining，不能回放 `success()`。只有重开/重玩/另选关卡创建新 challenge；首页或同关重进沿用原 ID。通关同时提交最佳/解锁并清当前快照，不能把完成局当成待恢复局重复计分。动画、声音、手势和400ms时间戳不入档；恢复重建瞬态，不承诺还原某一动画帧。
- 写失败保留最近一次成功的完整记录，当前内存局面仍在，保存退出停留异常页，重试成功才离开；持续拒写时新变化不能宣称可跨进程保留。主存储读取异常不能当空档，未知 progress/ledger/store/content/rules/stage 版本与不合法盘面必须真实诊断并阻止所有写入，连设置也不能覆盖原档。当前单键写入沿用两端同步存储的整条替换语义，没有预建通用日志或备份框架。
- 未应用的旧请求同时保留原失败快照；新挑战收到迟到回调只更新旧请求，不给新局补机会。显式 `resumePending(requestId)` 才切回该原局；没有增加玩家历史列表或假视频入口。grant已落账但应用前中断时，恢复仍是0机会/原请求，确认后仅应用该凭证一次；已续玩的机会和累计失误跨重启不重置。提示通过共享单幕接口记录 used/target，未新增提示按钮，跨幕提示产品入口仍归P1-07。
- 外部快照仅在载入边界校验一次；remaining 的已移除补集对固定依赖图前置关系闭合，证明存在合法移除前缀，再核对机会/计分边界及同一账本的合同身份。合同是平面对象，比较字段和值，不能比较JSON键顺序：应急原因字段在生成和解析后的插入顺序不同，曾把有效续玩快照误判损坏，已补定向回归。
- 浏览器未知版本夹具必须在新文档初始化时注入；若在旧页仍运行时改 localStorage，旧页 pagehide 的合法保存会覆盖夹具，不能据此认定版本保护失败。冷恢复到 failure 的测试不要再调用“凑三错”辅助，否则点击会落在真实失败按钮上；辅助清关/失败循环须有界并确认规则说明，避免挂住测试。
- P1-04新增27项单测，总数255→282，无删除旧用例；旧“失败后重进自动开新局”断言按恢复原局修正。证据目录 `artifacts/commercial/P1-04/`，包含三种必需恢复截图、5组刷新字段比对、拒写/未知版本截图和命令日志；不录视频。复跑 `node scripts/validate-p1-04.mjs`，支持传入单项ID，例如 `browser-p1-04` / `browser-regression`。微信真机/真实广告/跨设备合同未验证，无上传或Git写操作。
- 本轮9项命令全部退出0（指定7项、Web构建、专项浏览器）；关卡检查118项为282项单测的子集。专项41次可信触摸、5组字段完全一致；原20关和基线10关浏览器全流程通过，微信仅4组API桩。主包47,347字节，较P1-03的40,487增加6,860；其中game.js 47,057（原40,197），clay分包356,032不变。结构化逐项验收、包体增量和9项范围哈希见本轮 `self-acceptance.json` / `package-diff.json` / `scope-check.json`，可打开 `report.html` 审阅。

## 商业 v1.1 P1-03：教学免费与续玩本地幂等合同（快照由P1-04补齐）

- 旧save:v3键和历史字段保持；新增独立版本 `continueData.version=1`。`freeContinueUsed`仅作兼容，不再判断资格。D01迁移ID为 `commercial-v1.1-teaching-continue-v1`：旧used=true恢复eligible，不能证明claimed；新合同已有claimed/兑付凭证时不能再次恢复。展示失败只变eligible，领成功才变claimed；未领重开或刷新不吞资格，前三关保护误卷不算首次真实失败。
- `continue-ledger.ts`记录challenge/request序号、FailureResolution、来源、请求阶段、统一 `challengeId:continue_index_1`、应急日额和应用回执。新挑战序号随请求一起持久化，解析从已验证ID恢复丢失计数器，防止旧回调撞新ID。回调必须同时携带requestId/challengeId，不能再把一个无上下文rewarded传给当前局。
- 请求/完成信号先留在原记录；兑付用一次同步存储写入同时提交资格、日额与slot，然后才恢复本局2次机会、不补连击。写失败保留同请求，资格与slot不先变；已确认视频重试是补原来源，不是应急，也不再看视频。已兑付与已应用分开登记，应用回执拒写时当前进程不会重复发放。若持久存储持续拒写，未写成的新信号只能留在当前内存，不能宣称可跨重启恢复。
- D08：cancelledVideo对同一失败粘性保存，取消后新视频请求重新调用频控合同，频控/技术不可用不能把该失败改成应急；未主动取消的no-fill/technical/frequency才可转应急。应急按实际成功兑付时注入的serverDay扣额，每日一笔；跨日重试重算成功日。Web/微信用设备时钟模拟北京时间，不能把本地额度说成正式服务器账号日额。
- 已确认旧挑战回调只登记原请求待处理，恢复动作还要校验当前challengeId/真实失败/未续玩；不得给重开的新局补机会。P1-03当时只保存合同与待兑付记录，重载仍开新挑战；该历史限制已由上方P1-04单幕快照/保存退出覆盖，跨幕仍待P1-07。P1只做本地合同，无账号或跨设备权益。真实Web/微信广告桩仍unavailable；界面不造视频入口，应急由明确不可用原因驱动合同，不因失败页打开就发额。
- 旧“写存档失败也照样恢复”的用例必须改成保留失败现场+同请求重试，不能以维持旧测试为由提前扣资格。核心33项新合同测试和5项产品回归覆盖100次重复回调、A03、拒写、旧挑战、取消/频控、跨日；总数217→255，旧用例未删。证据在 `artifacts/commercial/P1-03/`，专项7组实触含Storage拒写注入，按本轮要求不录视频。
- 9项命令实际全过（指定7项+Web构建+专项浏览器），关卡检查118项；主包40,487字节、clay356,032字节。`report.html`/`self-acceptance.json`逐项验收，`validation/`存完整命令日志；专项41次可信触摸，12项保护文件哈希不变。`begin`返回saved=false时只可重试，不得启动广告；真实SDK/账号日额/微信真机未做，无Git写操作。复跑 `node scripts/validate-p1-03.mjs`。

## 商业 v1.1 P1-02：抬起确认、手势去重与取消（输入链沿用）

- Web和微信统一使用 `core/gestures.ts`，按下只捕获目标，抬起时要求目标仍一致；每次按下生成单调递增gestureId。抬起先删除活动手势再提交，重复/重入的10次回调只能执行一次；按指针分别跟踪，多指可反序完成，没有全局锁。8px是CSS/微信窗口逻辑像素，不除DPR、不乘关卡缩放；累计各移动段及抬起末段，`>8`取消、恰好8允许，退回原点也不能撤销拖动判定。
- P1-01兼容点击误触已修：Web按钮不再单独用onclick执行，纸带与按钮共走稳定 `#app` 上的Pointer确认链；pointer capture避免DOM换面板时丢失抬起。指针生成的click/旧式mouse没有第二条执行路径，只保留可信的键盘/辅助技术无指针激活。失败、暂停、菜单动作、重开与resize取消未完成手势，旧抬起不能落到新面板/新局。不能用短暂全局禁点代替这一职责。
- unconfirmed必须在计分/断连击/反馈之前取消。A07扩展区不再“只免扣机会但仍断连击”；A08残影下受阻下层完整忽略，连击保留。已合法的新目标仍可在收卷/受阻反馈中立即卷走。沿用整条实际纸面、现有扩展判定与830ms残影区域，没有改卷端几何、关卡或机会规则；卷端与暴露几何收紧仍归P1-09。
- 微信用changedTouches的identifier跟踪start/move/end/cancel；end时touches可能为空，不能继续从touches[0]取点。原生桩每次正常点按重复10次end，声音开关等非幂等操作仍只执行一次；另测只按下不执行、移动后退回原点、touchCancel。窗口变化/后台取消在共享产品层，避免两端生命周期行为分叉。
- 浏览器手势录日志不能在document捕获监听器里靠queueMicrotask读取after：微任务可能早于应用的冒泡监听器。当前在应用注册完成后追加同一root监听器，分别记录真实before/after。400ms合并回归先计算坐标再连续实触，并实测两次抬起间隔；多轮远程布局查询会把“快速连点”拖出窗口，不能据此放宽业务阈值。
- 定向回归为 `tests/gestures.test.ts` 20项；总数197→217，原用例保留并改用确认链，旧残影断连击断言按修订改成保留连击。证据在 `artifacts/commercial/P1-02/`，包含可信触摸/CDP拖动、A07/A08、失败按钮内部第三错、重复up与兼容mouse/click、320宽、桌面鼠标/键盘截图和 `gestures.webm`。输入日志的可信原生事件与人为合成探针分开标trusted，不把探针冒充实触。
- 该轮9项实际命令最终全过（指定7项+Web构建+专项浏览器），微信主包33,227字节、clay356,032字节；完整日志 `validation/`，逐条验收 `report.html`/`self-acceptance.json`。专项9组检查、137条事件、38次可信触摸按下、录像21.2秒，11个范围保护文件哈希不变。微信仍只有4组API桩，未做真机/P95、上传或Git写操作。复跑 `node scripts/validate-p1-02.mjs`，也可指定 `browser-p1-02` 或 `browser-regression` 单项复跑。

## 商业 v1.1 P1-01：机会、累计失误与一次续玩（输入链已由P1-02补齐）

- 规则以商业 v1.1 和 `decisions-v1.1.md` 为准，覆盖下方第5步的旧机会/无限辅助逻辑。前1–3关只保护失败，仍累计 `errors`；第4关起3次，第三错失败。挑战内 `continueUsed` 统一守住一次恢复，剩余机会设为2，累计失误和分数/已移除集合保留，不补连击；第二次失败不能由免费入口或 rewarded 回调再续。重开创建新规则实例，不再读写连败以启用无限辅助。
- 星级只在逻辑清空后产生，未完成/失败为 `null`；0错无续玩3星、1–2错无续玩2星、续玩或教学≥3错1星。星级是本挑战结果，未新增历史星级存储。v3解析与旧数据字段保留，`failureStreaks` 仅兼容读取/原样保存，不影响规则。账号级资格/日额、旧 `freeContinueUsed` 迁移和发放时机归P1-03，快照归P1-04，本轮没有实现。
- D03合并表按目标分别记录最近一次实际计错时间，同局面 `<400ms` 合并、恰好400ms重新计错；被合并的点击不延长窗口，也不重放受阻反馈。合法移除立即清表，其他目标独立判断；不得用全局输入锁代替。教学关也要计错和去重，不能再用“无限机会”分支提前返回。
- P1-01时发现的历史问题：Web在 `pointerdown` 处理误卷并立刻插入失败按钮，原手势松开产生的兼容 `click` 可能命中新出现的“继续卷”，导致看起来自动续玩。当时按范围避开按钮区域；P1-02现已修复并在按钮内部坐标补真实触摸回归，不再采用该绕行作为当前验收。
- 规则说明从第11关前移到第4关，自动清关辅助必须先确认说明，否则循环会一直对遮罩后的纸带操作。关卡几何、ID、计分函数、存档解析和平台输入入口均未改；旧指标快照不变。难度快照仅17处模拟失败率随3次机会更新，不能借此覆盖几何退化。
- 证据统一在 `artifacts/commercial/P1-01/`：`report.html`/`self-acceptance.json`含逐条验收。197项单测（原178+19，误卷测试21→40，无删除旧用例）、118项关卡检查，微信主包31,481字节、clay分包356,032字节。六条指定命令、定向浏览器及原全流程浏览器最终全部通过，完整日志见 `validation/`，全流程初次等待结算超时日志另留。浏览器仅Chrome真实触摸事件，微信仍只有API桩，未做真机与上传。复跑 `node scripts/validate-p1-01.mjs`；追加参数可仅跑指定检查，例如 `browser-p1-01 browser-regression`。

## 第5步：20关与误卷软失败（历史，机会规则被商业v1.1覆盖）

- 第1–10关几何、id和原指标快照不变，旧分可直接比较。新增固定11–20关，16→34条，完整覆盖/出口依赖8→17边，同处3→7层；新关34–131个合法状态，仍可全量穷举，不必用抽样替代。`check:levels`新增32项难度/触区检查，合计118项（是178项单测的子集）。
- 更长斜带或偏移会让原先安全的横桥与出口产生互堵，z顺序不能单独证明安全；改图必须跑validate/solve/全合法状态及真实available比较，不能只更新指标快照。每个合法目标有沿纸面30×30px可见区、触点间距至少44px；390×844实触清空20关，保留diff-截图。
- 误卷模块只计数，不改几何。真实纸面受阻才扣；空白扩展、按钮、已消失条与830ms收卷残影免扣。同条同局面650ms内合并；成功立即清合并表。原纸面残影区采用保守免罚，合法点击仍即时通过，不为防误扣锁输入。
- 11–20关均4次；不根据盲点均值收紧为3次。假设辨认策略P95后段达到4–5次，仅作假设压力指标。估时16+D+7N+3B秒，固定种子20261104、1000局；熟练玩家可快很多，真人时长未测。完整模型见level-metrics.md，不将估时当承诺。
- 首败免费资格在“首次提供”时登记freeContinueUsed，退出/刷新不能反复领取；重开即放弃该次资格。免费继续保留分/removed、不补连击、本局无限，提示从当前available取。失败计数同关累计至通关，>=2的下一次新局不限误卷并说明。首次免费继续后通关也清连败，低分/同分通关同样要清。
- 最佳分保存回调只在分差>0触发，不能承载“每次通关”职责；新增onComplete处理解锁/当前关/连败与保存，覆盖同分重玩。失败不合并最佳分。共享三态类型放core/continue.ts，platform/ads.ts兼容转导出，render不引用平台模块；本轮无视频入口或调用。
- 存档改为save:v3，优先读旧save:v2，再迁移records:v1/sound；不删旧键。保留bests/current/unlocked/声音/教学，新增freeContinueUsed/failureStreaks/mistakeRuleSeen。旧版已完成第10关且停在末关时，升级继续进入11；基线十关仍停10。存储拒写时诊断失败，不能宣称跨刷新去重有保证。
- 新产物为/workspace/卷个干净-试玩-v11.html，构建入口build-standalone.mjs；file://两关、刷新、零外部请求通过。完整报告docs/step-5-report.html，命令/退出码/日志artifacts/difficulty-validation*。178项单测=原125+误卷21+难度32；原用例未删。
- 微信主包31,758字节，clay分包356,032字节，无新增运行美术或SDK。Chrome手机触摸模拟与微信API桩均不能替代微信真机；微信真机、低端性能、主观音效未做，代码未上传。无Git写操作。复核脚本先验证真实20关通关证据，再复用实际最佳分构造桌面恢复场景，不在产品里写演示纪录。

## 第 4 步：完整产品流程与自适应比例（历史）

- 固定 360×700 场景再套 0.85 会把玩法缩小、把空白和大猫一起保留。现在 `productLayout` 分配完整可用高度，`fitBoard` 按整关旋转纸面包围盒适配并留 22 单位卷头边距；整局不随移除重新缩放。关卡几何和指标快照不改，不能为放大视觉而悄悄改碰撞宽度。触区按平台显示比例扩到约 44 CSS px，仍先命中真实纸面。
- 网页和微信必须共用 `render/product.ts` 的流程、控件矩形和渲染。Web DOM 只同步语义/命中；微信输入直接逆变换。微信 safeArea/胶囊只在平台入口计算一次传入，不再额外加一层旧 stageY。新绘制使用 clip，最小 wx 桩也必须显式实现，不能用万能 Proxy 掩盖缺接口。
- 暂停若只停止输入而继续读墙钟，收卷/结算会在恢复时跳完。产品维护只在 playing 推进的游戏时间；Web visibilitychange、微信 onHide 转暂停，恢复需点“继续卷”。不要混入两个时钟原点。
- v2 保存键为 `roll-it-clean:save:v2`（基线追加 `:baseline`），统一保存 bests/currentLevel/unlockedLevel/tutorialDone/soundEnabled。首次从旧 records:v1 与 sound 迁移，旧键保留。教学首次进入即记为已展示，老通关用户不强制重教。完成关卡时立即合并最高分/解锁；不要等结算动画才存。存储失败通过 storageSaved 诊断，不能假报保存成功。
- 顺序解锁后，自动验收不能在空存档直接跳第十关。新版/基线都从首页真实触摸逐关清空；用清关所得纪录截图，禁止产品写死演示成绩。旧 `clay-level-10.png` 保留给前后对比，新图统一 product- 前缀。脚本自己启停固定端口，验收时不要改运行源码造成 Vite 重建。
- 阻挡诊断曾随 HUD/绘帧重复做几何运算；现在按关卡和不可变 removed 集合缓存，输入后才重算。没有新增运行素材、字体、SDK或联网服务，DPR 上限2。主包 26,677 字节、clay 分包 356,032 字节；当前产物细节以 artifacts/clay-package.json 为准。
- 当前完整证据为 docs/step-4-report.html、artifacts/product-*.png、browser-result.json、wechat-result.json。125项测试、86项关卡检查及全部指定命令通过；微信仅API桩，真机/低端性能/主观音效未测，代码未上传。单文件为 /workspace/卷个干净-试玩-v10.html，由 build-standalone.mjs 构建，verify-standalone.mjs 实际验证 file:// 两关、刷新与零外部请求。未执行 Git 写操作。

- 截图中HUD与底部文案曾因色浅/字号小重复退化，不能只核对状态字段。浏览器验收现在采样实际底色并记录Canvas字体/颜色/坐标，对比度至少7、标签实际至少14px、底部进度至少16px；同时记录drawImage边界，验证两猫不侵入游戏区与安全区。跳过按钮须有可见底板、至少44px触区并实际点按成功。
- 教学文字为用户明确追加要求，覆盖早期“只用手势”的约束；提示只在首次第1关出现，与纸面保持间隔。首页居中应测整组图文/控件包围盒相对底板的上下留白，不能凭主视觉中心目测。最终比例为HUD12.84%/游戏78.59%/装饰反馈6.67%/安全边距1.90%，纸带仍为32.39px；扩大底部条后不要继续抄上一版80.39%。
- 测试计数分开报告：原114+10产品用例=124，再加1条44px命中回归=125；check:levels的86是全量子集（core32+geometry29+metrics25），不是额外86项或86关。追加视觉审阅扩展既有断言与浏览器脚本，Vitest总数仍125。scripts/validate-product.mjs保存每条实际命令、完整输出、时间与退出码至artifacts/product-validation/；逐项验收见报告及product-self-acceptance.json。

## 第 3 步软陶素材基准（资源约束沿用）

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
