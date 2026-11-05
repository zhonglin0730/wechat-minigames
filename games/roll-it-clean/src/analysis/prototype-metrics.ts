import {available, obstruction, validateLevel, type Level} from '../core/game';
import {recordAddress, validateWholeLevel, type WholeLevel} from '../core/content';
import {frame, localPoint, paperPolygon, polygonArea, polygonIntersection, type Point} from '../core/geometry';
import {measureLevel} from '../core/metrics';
import {dependencyAudit, exposureAudit, shapeSummary} from './regular-samples';

export const stateMethod = {
  kind: 'exhaustive-reachable-states',
  estimated: false,
  truncated: false,
  assumptions: '固定真实纸面、z及出口；移除不改变其他纸带位置，当前阻挡严格等于初始obstruction减去removed。缓存选择等价于真实available。',
  distribution: '全部合法可达状态各计一次，含空盘0入口；单入口比例分母排除空盘，不是玩家访问概率。',
  limit: '本导出器穷举1–20条的样板；超出直接报错，不静默截断或改用抽样。',
} as const;

function longestChain(ids: string[], prerequisites: Record<string, string[]>) {
  const cache = new Map<string, string[]>();
  function path(id: string): string[] {
    const old = cache.get(id);
    if (old) return old;
    const prefix = prerequisites[id].map(path).sort((a, b) => b.length - a.length)[0] ?? [];
    const result = [...prefix, id];
    cache.set(id, result);
    return result;
  }
  return ids.map(path).sort((a, b) => b.length - a.length)[0];
}

// 对相交的上层纸面作容斥；仅沿正面积交集递归，复用真实凸多边形运算。
function coveredArea(polygon: Point[], clips: Point[][], start = 0): number {
  let area = 0;
  for (let i = start; i < clips.length; i++) {
    const intersection = polygonIntersection(polygon, clips[i]);
    if (polygonArea(intersection) > 1e-7) area += polygonArea(intersection) - coveredArea(intersection, clips, i + 1);
  }
  return area;
}

export function crossingAudit(level: Level) {
  const pairs = [];
  for (let i = 0; i < level.ribbons.length; i++) for (const b of level.ribbons.slice(i + 1)) {
    const a = level.ribbons[i];
    if (Math.abs(Math.sin(frame(a).angle - frame(b).angle)) <= .15) continue;
    const intersection = polygonIntersection(paperPolygon(a), paperPolygon(b));
    const area = polygonArea(intersection);
    if (area <= 1e-7) continue;
    const [lower, upper] = a.z < b.z ? [a, b] : [b, a];
    const hidden = coveredArea(intersection, level.ribbons.filter(r => r.z > upper.z).map(paperPolygon));
    const visiblePaperArea = Math.max(0, area - hidden);
    pairs.push({lower: lower.id, upper: upper.id, paperArea: area, visiblePaperArea, visible: visiblePaperArea > 1e-7});
  }
  return {
    method: '全在场真实纸面斜交（|sin夹角|>0.15）；交集减去比交叉上条更高的全部纸面联合遮挡，容斥精确计算，无网格或状态抽样。',
    limitation: '可见纸面交叉面积代理，不含卷轴、实体侧沿、阴影或人眼辨认；不等同于可读交界数量，须结合三尺寸截图审阅。',
    geometricPairs: pairs.length, visiblePaperPairs: pairs.filter(p => p.visible).length, pairs,
  };
}

export function occupancyAudit(level: Level) {
  const {bbox} = shapeSummary(level);
  let occupied = 0;
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const px = bbox.x + (x + .5) / 96 * bbox.w, py = bbox.y + (y + .5) / 96 * bbox.h;
    if (level.ribbons.some(r => {const p = localPoint(r, px, py); return p.x >= 0 && p.x <= r.length && p.y >= 0 && p.y <= r.width;})) occupied++;
  }
  return {method: '96×96包围盒中心网格估计联合纸面占用，沿用P1-12/13；非可见层密度，不参与状态分布。', estimated: true, grid: 96, ratio: occupied / (96 * 96)};
}

export function unobservedStage(levelId: string, stageId: string) {
  return {levelId, stageId, status: '待真人观察', firstTouch: null, firstThreeInputs: null, misrolls: null, failureStage: null, continueSources: null, timing: null};
}

export function prototypeStage(stage: WholeLevel['stages'][number]) {
  const {level, stageId} = stage, N = level.ribbons.length;
  if (N < 1 || N > 20) throw Error(`${stageId}：${stateMethod.limit}`);
  const errors = validateLevel(level);
  if (errors.length) throw Error(`${stageId}：${errors.join('；')}`);
  const dependencies = dependencyAudit(level), metrics = measureLevel(level);
  const ids = level.ribbons.map(r => r.id);
  const reasons = Object.fromEntries(ids.map(id => [id, obstruction(level, id, new Set())]));
  const coverage = Object.fromEntries(ids.map(id => [id, reasons[id].covered.map(r => r.id)]));
  const chain = longestChain(ids, dependencies.dependencies), coverChain = longestChain(ids, coverage);
  const edges = ids.flatMap(id => dependencies.dependencies[id].map(prerequisite => ({
    prerequisite, dependent: id,
    covered: reasons[id].covered.some(r => r.id === prerequisite),
    exit: reasons[id].path.some(r => r.id === prerequisite),
  })));
  const initialEntries = available(level, new Set()).map(r => r.id);
  return {
    stageId, N,
    dependencies: {
      nodes: ids, edges, edgeCount: edges.length, nodeCount: ids.length,
      direction: 'prerequisite必须先移除，dependent随后才可能available；保留全部直接几何边，不做传递约简。',
      depthEdges: dependencies.depthEdges, depthNodes: chain.length, longestChain: chain,
      coverDepthEdges: metrics.maxOcclusionDepth, coverDepthNodes: coverChain.length, longestCoverChain: coverChain,
    },
    entries: {
      initialEntries, initialAvailableRatio: initialEntries.length / N,
      histogram: dependencies.entryHistogram,
      reachableStates: dependencies.reachableStates,
      nonemptyStates: dependencies.reachableStates - 1,
      singleEntryStates: dependencies.entryHistogram[1] ?? 0,
      singleEntryStateRatio: dependencies.singleEntryStateRatio,
      maxRelease: dependencies.maxRelease, method: stateMethod,
    },
    solution: {solvable: metrics.solvable, minMoves: metrics.minMoves, deadStates: metrics.deadStates, terminalDeadStates: metrics.terminalDeadStates},
    shape: {...shapeSummary(level), maxStackLayers: metrics.maxStackLayers, occupancy: occupancyAudit(level)},
    crossings: crossingAudit(level),
    exposure: {
      method: '复用P1-12 exposureAudit/createHitMap；全在场、固定fitBoard的卷端暴露下界，移除只减少上层实体裁切。不是逐状态几何穷举。',
      thresholds: {alongCssPx: 12, acrossCssPx: 24, visibleFraction: .5, status: '推荐值，待样板审阅固化'},
      viewports: [{width: 320, height: 844}, {width: 390, height: 844}, {width: 1280, height: 900}].map(viewport => {
        const audit = exposureAudit(level, Math.min(viewport.width, 460), viewport.height);
        return {viewport, canvasWidth: audit.width, scale: audit.scale, minAlongCssPx: audit.minAlongCssPx,
          minAcrossCssPx: audit.minAcrossCssPx, minVisibleFraction: audit.minVisibleFraction,
          targets: audit.targets.map(({id, alongCssPx, acrossCssPx, visibleFraction, point, ownsPoint}) => ({id, alongCssPx, acrossCssPx, visibleFraction, point, ownsPoint}))};
      }),
    },
  };
}

export function prototypeLevel(level: WholeLevel) {
  const errors = validateWholeLevel(level);
  if (errors.length) throw Error(`${level.id}：${errors.join('；')}`);
  const stages = level.stages.map(stage => ({...prototypeStage(stage), playtest: unobservedStage(level.id, stage.stageId)}));
  return {
    id: level.id, name: level.name, contentVersion: level.contentVersion, rulesVersion: level.rulesVersion,
    progressSlot: level.progressSlot, address: recordAddress(level), entry: `?sample=${level.id}`,
    totalN: stages.reduce((sum, stage) => sum + stage.N, 0), stageCount: stages.length,
    stageDependencyDepthEdges: stages.map(s => s.dependencies.depthEdges),
    depthScope: '按幕独立；幕切换是流程先后，不生成跨幕依赖边或整关相加深度。',
    stages,
  };
}
