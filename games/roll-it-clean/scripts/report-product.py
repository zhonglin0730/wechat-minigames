"""从本轮实际命令输出、截图和数值生成交付及逐项自我验收表。"""
import json,re,html
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
a=root/'artifacts'
read=lambda name:json.loads((a/name).read_text())
validation=read('product-validation-result.json')
assert len(validation)==12 and all(row['exitCode']==0 for row in validation),'命令未全部通过，不能生成完成报告'
checks={row['id']:row for row in validation}
inventory={name:int(count) for name,count in re.findall(r'✓ (tests/[^ ]+) \((\d+) tests?\)',checks['npm-test']['output'])}
assert sum(inventory.values())==125 and len(inventory)==8
assert 'Tests  86 passed (86)' in checks['levels']['output']
ratios=read('product-proportions.json');package=read('clay-package.json');browser=read('browser-result.json');wechat=read('wechat-result.json');standalone=read('standalone-v10-result.json');review=read('product-self-review.json')
assert len(browser['cleared']['current'])==10 and len(browser['cleared']['baseline'])==10 and not browser['pageErrors']
assert len(wechat['stubRuns'])==4 and standalone['total']==1600
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',24)
compare=Image.new('RGB',(804,904),'#f5e1c5');draw=ImageDraw.Draw(compare)
for name,x,label in [('clay-level-10',8,'调整前'),('product-level-10',406,'最终版')]:
 draw.text((x+8,12),label,font=font,fill='#683d26');compare.paste(Image.open(a/f'{name}.png').convert('RGB').resize((390,844),Image.Resampling.LANCZOS),(x,52))
compare.save(a/'product-before-after.png')
link=lambda name,label:f'<a href="../artifacts/{name}">{html.escape(label)}</a>'
shot=lambda name:link(name+'.png','artifacts/'+name+'.png')
command=lambda id:link('product-validation/'+id+'.log',checks[id]['command']+'（退出码0）')
metrics=link('product-self-review.json','实际绘字/像素/坐标数据')
width_before=ratios['before']['averageRibbonPx'];width_after=ratios['after']['averageRibbonPx']
footer=review['footer'];cats=footer['cats'];home=review['home'];tutorial=review['tutorial'];label=review['mobileLevel10Hud']['labels'][1]
rows=[]
def row(id,requirement,evidence,commands):rows.append({'id':id,'requirement':requirement,'status':'已达成','evidence':evidence,'commands':commands})
row('A1','纸带体量、材质、卷头、包围盒自适应与触区',f'{shot("product-level-10")}；第十关平均宽 {width_before:.2f} → {width_after:.2f} CSS px；厚度3.2→4.5、卷头半径6.5→10玩法单位；整关边距≥22，触区目标≥44 CSS px，纸面优先。',f'{command("npm-test")}：125项；{command("levels")}：86项。')
row('A2','小猫移出玩法，不遮挡或抢点击',f'{shot("product-level-10")}；游戏区底边 y={footer["boardBottomPx"]:.2f}px，橘猫顶部 y={cats[0]["y"]:.2f}px、黑猫顶部 y={cats[1]["y"]:.2f}px；两只猫均在安全区内且与跳过按钮分离。',command('browser')+'：真实触摸与绘图边界断言通过。')
row('A3','紧凑HUD，游戏优先',f'{shot("product-before-after")}；HUD 21.33%→{ratios["after"]["hudPercent"]:.2f}%，游戏区57.80%→{ratios["after"]["gamePercent"]:.2f}%，装饰/反馈18.97%→{ratios["after"]["decorationPercent"]:.2f}%；安全边距1.90%。',command('browser')+'：区域数值由实际布局计算。')
row('A4','连击反馈短时且不遮挡下一次点击',f'{shot("product-combo")}；反馈基线y={review["combo"]["y"]:.2f}px，完全在游戏区外；显示850ms，900ms后已消失，显示期间下一条触摸成功。',command('browser')+'：outsideBoard、nextTapDuringFeedbackRemoved、hiddenAfter900ms均为true。')
row('A5','减少空白与椭圆浪费，统一间距/字号/描边',f'{shot("product-level-10")}、{shot("product-desktop")}；圆角矩形游戏区，面板圆角20、描边2逻辑单位；标签14、数字26逻辑单位，普通/主操作各使用固定字号，整局缩放不随清除跳动。',command('npm-test')+'：包围盒、边距、安全区约束通过；'+command('browser')+'：手机/桌面绘字检查通过。')
row('A6','胜利页比例统一，新纪录归入成绩',f'{shot("product-win")}；“新纪录 +9100”居中x={review["winRecord"]["x"]:.2f}px，本关9100、最高连击13、总分43600。',command('browser')+'：实际Canvas绘字与居中断言通过。')
row('A适配','1280×900桌面与微信安全区/胶囊',f'{shot("product-desktop")}；手机390×844；微信新API安全顶边62px、首个控件顶部{wechat["stubRuns"][0]["controlTop"]:.2f}px，旧API回退安全顶边30px。',command('browser')+'与'+command('wechat')+'：4组桩通过；真机未做。')
row('B1','首页标题、继续/开始、选关、设置与总分',f'{shot("product-home")}；刷新可继续当前关；单文件连通两关600+1000=1600，刷新继续第3关。',command('browser')+'；'+command('standalone')+'：continueLevel=3，reloadPersists=true。')
row('B2','10关、最佳成绩/通关标记、顺序解锁、返回',f'{shot("product-levels-locked")}、{shot("product-levels")}；新用户只开放第1关，第一关通过只再解锁第2关；十关全部显示实际最佳分与勾选。',command('browser')+'：sequentialUnlock=true，锁关禁用与返回通过。')
row('B3','首次点按教学、可跳过、仅一次、存档记录',f'{shot("product-tutorial")}；手势和短句同屏；跳过实际可点，刷新不再出现，老通关用户迁移后不重教。',command('npm-test')+'与'+command('browser')+'：tutorialOnce/skippedTutorialPersists通过。')
row('B4-局内','暂停/继续、音效开关、返回首页、重来',f'{shot("product-pause")}；暂停5000ms不推进收卷/结算；切后台自动暂停；音效设置刷新保留。',command('npm-test')+'与'+command('wechat')+'：完整流程、音效与重启存储通过。')
row('B4-胜利','下一关、选关、重玩',f'{shot("product-win")}；真实触摸逐关清空；同分重玩delta=0，总分仍43600。',command('browser')+'：replayDoesNotInflateTotal=true。')
row('B4-完结','第10关后感谢/总分，流程可继续操作',f'{shot("product-end")}；“完成”进入完结页，总分43600，可选关/返回首页；没有越界第11关或页面异常。',command('browser')+'：pageErrors=[]；'+command('wechat')+'：completeFlow=true。')
row('B5','进度/总分/设置/教学持久化与旧纪录迁移',f'v2复用原Web/微信存储适配，保留v1旧键；旧1关600+2关1000迁移总分1600并继续第3关；最终总分43600重启保留。{link("standalone-v10-result.json","file://存档证据")}。',command('npm-test')+'：4项产品迁移用例；'+command('wechat')+'：migratedLegacyRecords=true。')
row('B6','微信共用功能、主包<256KiB、软陶素材分包',f'主包{package["mainBytes"]:,}字节 <262,144；clay分包{package["subpackages"][0]["bytes"]:,}字节，总包{package["totalBytes"]:,}字节；复用13张原软陶资源，未新增素材。{link("clay-package.json","字节数据")}。',command('build-wechat')+'与'+command('wechat')+'：4组构建产物API桩通过；微信真机未做。')
row('审阅1','HUD文字可读，有底板或加深',f'{shot("product-level-10")}；实际像素底色#fff0d6，关卡号对比度10.33:1，三标签9.56:1，标签实际{label["fontPx"]:.2f}px。',command('browser')+'：手机/桌面实际Canvas字号、颜色和背景像素检查；'+metrics+'。')
row('审阅2','底部进度变大加深，跳过教学做按钮',f'{shot("product-tutorial")}、{shot("product-level-10")}；进度{footer["progress"]["fontPx"]:.2f}px、对比度9.56:1；跳过按钮{tutorial["skipButton"]["width"]:.2f}×{tutorial["skipButton"]["height"]:.2f}px，使用可见软陶底板。',command('browser')+'：实际底板绘制、DOM命中尺寸和真实点按通过。')
row('审阅3','教学增加一句文字提示',f'{shot("product-tutorial")}；“{tutorial["text"]}”，实际{tutorial["fontPx"]:.2f}px；文字下边到最近纸面间隔{tutorial["paperGapPx"]:.2f}px。',command('browser')+'与'+command('wechat')+'：确实绘出该句且不挡纸带。')
row('审阅4','首页整组内容居中或下移',f'{shot("product-home")}；内容相对底板上下留白{home["topGapPx"]:.2f}/{home["bottomGapPx"]:.2f}px，中心偏差{home["centerErrorPx"]:.3f}px；整组下移{home["previousOffsetPx"]:.2f}px，按内容包围盒居中。',command('browser')+'：真实标题图片位置、按钮DOM位置与底板边界测量通过。')
row('审阅5','底部两猫适当放大，仍不进游戏区',f'{shot("product-level-10")}；橘猫实际{cats[0]["w"]:.2f}×{cats[0]["h"]:.2f}px，黑猫{cats[1]["w"]:.2f}×{cats[1]["h"]:.2f}px；距游戏区至少{min(c["y"] for c in cats)-footer["boardBottomPx"]:.2f}px。',command('browser')+'：两张实际drawImage边界通过；'+command('wechat')+'：footerCatsOutsideBoard=true。')
row('范围约束','不做猫收集、广告、软失败，保持原广告三态接口',f'没有新增入口、SDK或机制；广告接口、两套关卡源与指标快照相对HEAD无差异。',command('scope-check')+'：无差异输出；'+command('diff-check')+'：无空白错误。')
(a/'product-self-acceptance.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
ratio_rows=''.join(f'<tr><td>{label}</td><td>{ratios["before"][key+"Percent"]:.2f}%</td><td>{ratios["after"][key+"Percent"]:.2f}%</td></tr>' for key,label in [('hud','HUD与间距'),('game','游戏区'),('decoration','装饰/反馈及预留'),('safe','安全边距')])
acceptance=''.join(f'<tr><td>{r["id"]} {r["requirement"]}</td><td class="status">{r["status"]}</td><td>{r["evidence"]}</td><td>{r["commands"]}</td></tr>' for r in rows)
commands=''.join(f'<tr><td>{command(r["id"])}</td><td>退出码 {r["exitCode"]}</td><td>{html.escape(next((line.strip() for line in r["output"].splitlines() if "Tests  " in line),"通过；完整输出见日志"))}</td></tr>' for r in validation)
count_rows=''.join(f'<tr><td>{name}</td><td>{count}</td></tr>' for name,count in sorted(inventory.items()))
shots=[('product-home','首页'),('product-levels-locked','未解锁选关'),('product-levels','通关选关'),('product-tutorial','首次教学'),('product-level-10','第十关'),('product-combo','连击'),('product-win','胜利'),('product-end','完结'),('product-pause','暂停')]
gallery=''.join(f'<figure><a href="../artifacts/{name}.png"><img src="../artifacts/{name}.png" alt="{label}" loading="lazy"></a><figcaption>{label}</figcaption></figure>' for name,label in shots)
standalone_bytes=Path('/workspace/卷个干净-试玩-v10.html').stat().st_size
report=f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>《卷个干净》第4步最终自我验收</title><style>
body{{margin:0;background:#f7efdf;color:#593c2a;font:16px/1.7 system-ui,sans-serif}}main{{max-width:1280px;margin:auto;padding:28px}}h1{{font-size:28px}}h2{{font-size:21px;margin-top:32px}}a{{color:#87351e;overflow-wrap:anywhere}}table{{border-collapse:collapse;width:100%}}td,th{{text-align:left;padding:9px 12px;border-bottom:1px solid #d7bfa0;vertical-align:top;overflow-wrap:anywhere}}th{{background:#f0dfc4}}td.status{{white-space:nowrap;color:#45652e}}.scroll{{overflow-x:auto}}.acceptance{{min-width:850px}}.gallery{{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:20px}}figure{{margin:0}}img{{max-width:100%;height:auto;border-radius:12px}}.compare{{width:804px}}code{{overflow-wrap:anywhere}}li{{margin:6px 0}}@media(max-width:520px){{main{{padding:16px}}h1{{font-size:24px}}.gallery{{grid-template-columns:1fr 1fr;gap:10px}}}}
</style><main><h1>《卷个干净》第4步：最终自我验收</h1>
<p>已修完追加的5条审阅意见，并逐条核对 <a href="../../../../roll-it-clean-prompt15.md">/workspace/roll-it-clean-prompt15.md</a>。下表各项均有实际截图、运行数值和本轮命令输出；微信真机与上传单独列明未做。</p>
<p><a href="../../../../卷个干净-试玩-v10.html">打开单文件试玩 v10</a>（/workspace/卷个干净-试玩-v10.html，{standalone_bytes:,}字节）。</p>
<h2>自我验收表</h2><p>所有像素数值均为CSS像素，手机截图DPR=2。状态“已达成”表示功能实现及所列验证已通过；微信API桩不等于微信真机验证。</p>
<div class="scroll"><table class="acceptance"><thead><tr><th>要求</th><th>状态</th><th>截图与实际数值</th><th>测试命令与输出</th></tr></thead><tbody>{acceptance}</tbody></table></div>
<p>{link("product-self-acceptance.json","机器可读验收表")} · {metrics}</p>
<h2>测试数量与口径</h2><p><strong>124 = 原有114 + 新增10项产品测试。</strong>此前124是在增加 tests/product.test.ts 后的一次全量运行；随后 tests/hit.test.ts 新增“细纸带可按实际显示比例扩到44像素，仍优先真实纸面”这一项，命中测试6→7，所以<strong>125 = 124 + 1</strong>。没有删掉测试或修改统计范围。</p>
<p><strong>86是125的子集</strong>：npm run check:levels只运行core（32）+ geometry（29）+ metrics（25）三个文件，合计86；全量npm test同时包含这三个文件，不能相加为211。关卡仍是新版10关与基线10关，并非86关。</p>
<p>本次追加审阅扩展了既有布局用例的断言，并增加浏览器对比度、绘字大小、图片/按钮位置及反馈时长检查；没有增加Vitest用例，所以本轮全量仍为125。浏览器脚本场景、4组微信API桩，以及npm run check里的AST/无DOM编译/包体预算检查，分别报告，不混入125或86。</p>
<table><tr><th>全量8个测试文件</th><th>用例数</th></tr>{count_rows}<tr><th>合计</th><th>125</th></tr></table>
<h2>本轮命令原始输出</h2><p>以下日志由 scripts/validate-product.mjs 在本轮逐条实际执行后保存；各命令退出码均为0，tsc无诊断输出。{link("product-validation-result.json","完整命令、输出与时间记录")}。</p><table><tr><th>命令/原始日志</th><th>结果</th><th>输出摘要</th></tr>{commands}</table>
<h2>最终比例与前后对比</h2><table><tr><th>390×844</th><th>原demo</th><th>最终版</th></tr>{ratio_rows}</table>
<p>按互不重叠的纵向区域分配统计，装饰含预留间距，安全边距单列；不是纸带实色面积。第十关平均纸面宽度{width_before:.2f}→{width_after:.2f}px，+{(width_after/width_before-1)*100:.1f}%。上一版交付的游戏区80.39%、装饰4.36%被最终版78.59%、6.67%覆盖：底部增加18逻辑单位容纳更大的猫和44高按钮，同时压缩HUD后间距4单位；纸带仍受宽度约束，平均宽度保持32.39px。{link("product-proportions.json","比例原始数据")}。</p>
<a href="../artifacts/product-before-after.png"><img class="compare" src="../artifacts/product-before-after.png" alt="原clay第十关与最终第十关对比"></a>
<h2>浏览器验证</h2><p>Chrome手机模拟390×844，实际触摸事件走通：首页→教学→第1关通关→选关→顺序解锁第2—10关→完结；新版/基线各10关清关，1280×900桌面第十关清关。锁关、暂停/继续/重来/回首页、设置/纪录刷新、跳过教学且仅一次、重玩不重复累计、资源延迟/失败兜底均通过。pageErrors=[]。</p>
<p>复核了全部最终截图，HUD有实心浅底，底部按钮与猫在游戏区外，教学短句不挡纸面，首页整体居中。连击显示期间可点下一条，850ms到期，900ms后检查已消失。单文件file://两关600+1000=1600，刷新继续第3关，设置/教学保留，externalRequests=[]。{link("browser-result.json","浏览器结果")} · {link("standalone-v10-result.json","单文件结果")}。</p>
<div class="gallery">{gallery}</div><figure><a href="../artifacts/product-desktop.png"><img src="../artifacts/product-desktop.png" alt="1280×900桌面"></a><figcaption>1280×900桌面</figcaption></figure>
<h2>微信产物与性能</h2><p>主包{package['mainBytes']:,}字节 / 262,144预算；clay分包{package['subpackages'][0]['bytes']:,}字节；总计{package['totalBytes']:,}字节。仍为13张资源、355,995字节，未新增图片、字体、SDK或广告。4组微信API桩运行{', '.join(str(r['frames']) for r in wechat['stubRuns'])}帧，覆盖新/旧窗口API、胶囊、安全区、旧纪录迁移、音效/静音、图片部分失败/分包失败、完整通关完结、重启恢复。{link("clay-package.json","包体")} · {link("wechat-result.json","微信桩结果")}。</p>
<p>DPR上限2；整关包围盒只在切关/尺寸变化时计算，阻挡诊断按切关/移除缓存，不随HUD每帧重复计算。图片解码就绪后才绘制；未新增素材，仍约7.53MiB RGBA解码量，画布/GPU/平台缓存另计。未测低端真机功耗/帧率。</p>
<h2>微信真机验证</h2><p>未做。未运行微信开发者工具或真机；Chrome触摸模拟和Node VM API桩不能替代微信真机。iOS Safari、主观音效和低端设备性能未验证。</p>
<h2>代码上传</h2><p>未做。未执行git add、commit、push或其他Git写操作。已有docs/rewarded-ads-plan.md与概念图改动保留。DESIGN.md与HANDOFF.md已同步最终约束；广告三态接口、关卡及快照无差异。</p>
<p>环境缺少frontend-quality-loop和answer-me-with-html；本报告为本地HTML，没有声称调用这些技能。</p>
<p>建议commit message：<code>feat(roll-it-clean): 完善产品流程并优化软陶画面比例</code></p></main></html>'''
(root/'docs'/'step-4-report.html').write_text(report)
print('逐项验收表、最终前后对比与HTML报告已生成')
