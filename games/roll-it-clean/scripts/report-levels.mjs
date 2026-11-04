import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
const bundle=await build({stdin:{contents:"export { levels } from './src/core/levels';export { baselineLevels } from './src/core/baseline-levels';export { measureLevel } from './src/core/metrics';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {levels,baselineLevels,measureLevel}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const current=levels.map(measureLevel),baseline=baselineLevels.map(measureLevel);
const pct=n=>`${(n*100).toFixed(1)}%`;
const table=(headers,rows)=>`| ${headers.join(' | ')} |\n| ${headers.map(()=> '---').join(' | ')} |\n${rows.map(row=>`| ${row.join(' | ')} |`).join('\n')}\n`;
const summary=table(['关卡','纸带 旧→新','首步 旧→新','入口占比 旧→新','遮挡链深度 旧→新','同处最多层 旧→新','压叠对 旧→新','交叉对 旧→新','最大释放 旧→新','盲点无效均值 旧→新'],current.map((m,i)=>{
 const b=baseline[i],pair=key=>`${b[key]}→${m[key]}`;
 return [m.level,pair('ribbons'),pair('firstChoices'),`${pct(b.initialChoiceRatio)}→${pct(m.initialChoiceRatio)}`,pair('maxOcclusionDepth'),pair('maxStackLayers'),pair('overlapPairs'),pair('crossingPairs'),pair('maxUnlocked'),`${b.blind.meanInvalidClicks}→${m.blind.meanInvalidClicks}`];
}));
const detail=metrics=>table(['关卡','可解','最少步数','合法可达状态','死局数 / 占比','合法随机失败率','目的操作 / 无效','盲点平均操作 / 无效','盲点无效 P95','自由清除尾段'],metrics.map(m=>[m.level,m.solvable?'是':'否',m.minMoves,m.reachableStates,`${m.deadStates} / ${pct(m.deadRatio)}`,pct(m.randomFailureRate),`${m.purposeful.operations} / 0`,`${m.blind.meanOperations} / ${m.blind.meanInvalidClicks}`,m.blind.p95InvalidClicks,`${m.freeTailMoves} / ${m.ribbons}`]));
const curves=metrics=>metrics.map(m=>`### 第 ${m.level} 关\n\n- 典型合法路径：${m.typicalOrder.join(' → ')}。\n- 典型可卷数：${m.typicalCurve.join(' → ')}。\n- 每步新释放数：${m.typicalUnlocks.join('、')}。\n- 首条随机合法路径可卷数：${m.randomCurve.join(' → ')}。\n- 1000 条随机合法路径平均可卷数：${m.randomMeanCurve.join(' → ')}。\n- 初始入口：${m.entries.map(p=>`${p.id}（${p.x}, ${p.y}；格 ${p.cell}）`).join('；')}。占 ${m.entryCells} 个九宫格，入口平均间距 ${m.entrySpread} 设计单位。\n`).join('\n');
const text=`# 关卡指标与新旧布局对比

默认关卡为新版 10 关；浏览器追加 \`?levels=baseline\` 可玩原 10 关。微信默认使用新版。运行 \`npm run report:levels\` 重建本报告及 artifacts/level-metrics.json；\`npm run check:levels\` 验证两套快照与核心规则。快照更新必须审查原因，不能自动接受回归。

## 成功标准与统计口径

- 零死局是设计约束，不是缺陷。不增加收纳槽、掉落、步数上限或其他失败机制；难度只来自布局辨认与出口观察。
- 可达局面从初始状态沿所有合法点击完整枚举、去重，包含完成状态；死局为无法到达清空的非完成局面，另记录无合法动作的终止死局。所有新旧关卡均无两类死局。一步恰好移除一条，所以最少步数等于纸带数。
- 初始入口占比是可卷条数 / 总条数，只是搜索候选的结构代理，不表示入口被画面遮住。可卷数曲线记录初始、每次移除后直至清空（末项 0）。典型路径每步优先最大新释放数，平手按 z 降序、原数组顺序，不等于人类最优视觉路径。
- 遮挡链深度是压叠关系中最长链的边数；同处最多层是旋转纸面多边形交集有正面积时的最大纸带数。长链可以分散在不同位置，不能混同为同一处堆了七八层。新版同处最多层不超过 3，测试设为上限。
- 压叠对是正面积纸面交叠对数（同层交叠禁止），交叉对额外要求方向夹角的正弦绝对值大于 0.15。出场通道不看 z，从纸带末端沿真实角度延伸至画布边缘；矩形包围盒不参与实际阻挡与命中。
- 入口用纸带中心的设计坐标表示，画布 360×620，九宫格列、行从 0 计数；平均间距为所有入口中心对的平均欧氏距离。它衡量空间分散，不表示可见长度或人的注意力。
- 每关每种随机策略独立重置种子 20261104，1000 次，32 位 LCG（1664525、1013904223）。合法随机只点可卷纸带；盲点在全部尚在场纸带中均匀选择，包括被压和出路被挡的纸带，不点击已经消失的条。此为按纸带目标抽样，非画布像素点击模型，不能预测玩家真实误触率。
- 目的策略具有完整规则信息，无效点击为 0、操作量等于纸带数；盲点报告平均无效数、总操作量和最近秩 P95。无合法动作或模拟达到 10000 次仍未清空会计为失败，该上限只存在分析器，不是游戏步数限制；本批两种策略均全部通关。
- 自由清除尾段指典型路径上首次出现“剩下所有条都可卷”之后的步数。这段机械点完是预期爽感，不应把它消除。长时间仅释放一条、找完入口后全程顺点，则需警惕观察单调。

## 新旧关卡摘要

${summary}
## 新版完整安全与策略指标

${detail(current)}
## 基线完整安全与策略指标

${detail(baseline)}
## 新关卡设计与节奏判断

1. 十字与独立斜条：3 条纸带、两入口，先看清最基础的上下层，允许一眼认出。
2. 小斜交与远处出口：4 条纸带，加入顺路释放与一次出路观察，仍偏教学、偏机械清除。
3. 偏心斜叉：短钥匙、主斜梁、两臂；典型曲线从 2 升到 3，出现第一组成对释放。
4. 开口折角：左右斜脚、横梁与右侧竖门，释放发生在不同空间，避免只顺着一根主干走。
5. 双斜梁夹三臂：先清出口，再解开钥匙和桥；主梁一次释放三条，典型可卷数 2→4，末四步自由清除。
6. 横斜双桥：跨位置遮挡链加左竖臂，局部最多三四层以内；多次重新观察，典型峰值 3。
7. 侧向出口串链：入口在上部和中部，保留三条释放时刻；中段连续四步只有一个可卷目标，偏线性跟随，可能成为机械点击，是后续真人试玩重点。
8. 折线编织：不同高度交错，入口分散，链更深；每处交叉仍单独留出端点，成组释放两条。解开后部分阶段仍可能顺着链点击。
9. 三脚回折：将三条底臂置于不同角度，入口分布上、下；前段需逐步解开，后段一次释放三条。
10. 中部突破的长编织：入口不再放在最上方主链端头；中部斜钥匙跨过两条方向不同的梁，遮挡链 7，找到后可卷数从 2 升到 4，底部三臂连续清除。

新版入口占比逐关严格降低；遮挡链深度不回退；固定种子盲点无效点击均值逐关增加。这三项有测试断言，证明布局结构的梯度与观察收益；不能证明主观难度严格单调，也不把误点或失败率当设计目标。第 3 关起每关至少一次释放两条，第 5、7、9、10 关至少三条；典型曲线都出现入口少、解开后选择增加的阶段。两套快照变化来自新布局和新增统计项，基线关卡数据保持原样。

## 哪些关卡偏机械点击

- 基线第 1、2 关都是 3 条教学；第 7～10 关首步有 3～4 个入口，尤其第 9 关平均可卷选择较多、分支自由，容易顺手点完。完整曲线与尾段见下文，不能仅凭关卡号断言体感。
- 新版第 1、2 关明确保留容易观察与快速清除。第 3、4、5、6 关有逐步释放与自由尾段，末段点完属于正向节奏。
- 新版第 7 关中段单选链较长，第 8 关也有沿折线跟随的可能；第 9、10 关的长依赖链同样可能在玩家理解结构后变成顺点。它们增加的是首次观察成本，未加入随机惩罚或阻止连续点击。需真人复玩判断是否烦躁，不用叠乱或制造死局掩盖这一点。

## 新版路径曲线与入口分布

${curves(current)}
## 基线路径曲线与入口分布

${curves(baseline)}
## 构建产物管理建议

建议后续经确认后将 dist-wechat/ 加入 .gitignore 并停止跟踪已有产物，改由锁定依赖的构建或 CI 保存。仅添加忽略规则不会停止跟踪。当前没有改 .gitignore、没有执行任何 Git 写操作。
`;
await writeFile('docs/level-metrics.md',text);
await writeFile('artifacts/level-metrics.json',JSON.stringify({current,baseline},null,2)+'\n');
console.log('已生成新旧各 10 关的指标、曲线与入口分布报告');
