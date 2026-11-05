import {describe, expect, it} from 'vitest';
import {available, blockers, type Level} from '../src/core/game';
import {defineWholeLevel, sampleIdentity} from '../src/core/content';
import {playableSamples} from '../src/content/playable-samples';
import {tutorialSamples} from '../src/content/tutorial-samples';
import {regularSamples} from '../src/content/regular-samples';
import {prototypeLevel, prototypeStage, crossingAudit, occupancyAudit, stateMethod} from '../src/analysis/prototype-metrics';
import {dependencyAudit} from '../src/analysis/regular-samples';

it('每幕合同含N、完整节点/边、覆盖链、入口分布、可见交叉、卷端和未观察字段', () => {
  const level = prototypeLevel(tutorialSamples[0]), stage = level.stages[0];
  expect(level).toMatchObject({id: 'T1', totalN: 3, stageCount: 1, contentVersion: sampleIdentity.contentVersion});
  expect(stage.dependencies).toMatchObject({nodeCount: 3, depthEdges: 1, depthNodes: 2, coverDepthEdges: 1, coverDepthNodes: 2});
  expect(stage.dependencies.nodes).toEqual(tutorialSamples[0].stages[0].level.ribbons.map(r => r.id));
  expect(stage.dependencies.edges).toEqual([{prerequisite: 'cover', dependent: 'lower', covered: true, exit: false}]);
  expect(stage.entries).toMatchObject({reachableStates: 6, nonemptyStates: 5, histogram: {0: 1, 1: 3, 2: 2}, singleEntryStates: 3, singleEntryStateRatio: .6});
  expect(stage.crossings).toHaveProperty('visiblePaperPairs');
  expect(stage.exposure.viewports.map(v => v.viewport.width)).toEqual([320, 390, 1280]);
  expect(stage.exposure.viewports.every(v => v.targets.length === stage.N && v.targets.every(t => t.ownsPoint))).toBe(true);
  expect(stage.playtest).toEqual({levelId: 'T1', stageId: 'T1-s1', status: '待真人观察', firstTouch: null, firstThreeInputs: null, misrolls: null, failureStage: null, continueSources: null, timing: null});
});

it('同名纸带跨幕复用也独立计算，整关没有相加的伪深度', () => {
  const board = tutorialSamples[0].stages[0].level;
  const level = defineWholeLevel(sampleIdentity, 'cross-stage-test', '跨幕检查', [{stageId: 'a', level: board}, {stageId: 'b', level: board}, {stageId: 'c', level: board}]);
  const report = prototypeLevel(level);
  expect(report).toMatchObject({totalN: 9, stageCount: 3, stageDependencyDepthEdges: [1, 1, 1]});
  expect(report).not.toHaveProperty('dependencyDepthEdges');
  expect(report.stages.every(s => s.dependencies.edges.length === 1 && s.dependencies.depthNodes === 2)).toBe(true);
});

it('完整依赖含出口，O1第一幕深度6与覆盖链4分开且有实际链证据', () => {
  const stage = prototypeStage(regularSamples[0].stages[0]), deps = stage.dependencies;
  expect(deps).toMatchObject({depthEdges: 6, depthNodes: 7, coverDepthEdges: 4, coverDepthNodes: 5});
  expect(deps.edges.some(e => e.exit && !e.covered)).toBe(true);
  for (let i = 1; i < deps.longestChain.length; i++) expect(deps.edges).toContainEqual(expect.objectContaining({prerequisite: deps.longestChain[i - 1], dependent: deps.longestChain[i]}));
});

describe.each(playableSamples)('$id精确状态分布', sample => {
  it('穷举全部合法状态逐一对照原available，分母不混入玩家访问概率', () => {
    for (const stage of sample.stages) {
      const board = stage.level, ids = board.ribbons.map(r => r.id), deps = new Map(ids.map(id => [id, blockers(board, id, new Set()).map(b => b.id)]));
      const seen = new Set<string>(), histogram: Record<number, number> = {};
      function visit(removed: Set<string>) {
        const key = ids.map(id => removed.has(id) ? '1' : '0').join('');
        if (seen.has(key)) return;
        seen.add(key);
        const real = available(board, removed).map(r => r.id);
        expect(ids.filter(id => !removed.has(id) && deps.get(id)!.every(d => removed.has(d)))).toEqual(real);
        histogram[real.length] = (histogram[real.length] ?? 0) + 1;
        expect(real.length > 0 || removed.size === ids.length).toBe(true);
        for (const id of real) visit(new Set(removed).add(id));
      }
      visit(new Set());
      const report = dependencyAudit(board);
      expect(report.reachableStates).toBe(seen.size);
      expect(report.entryHistogram).toEqual(histogram);
      expect(report.singleEntryStateRatio).toBe((histogram[1] ?? 0) / (seen.size - 1));
    }
  });
});

it('三层交叉不会把完全被更高纸面盖住的交集算作可见', () => {
  const board: Level = {id: 1, ribbons: [
    {id: 'lower', x: 100, y: 150, length: 100, width: 30, z: 0, axis: 'h', from: 'start', color: 0},
    {id: 'upper', x: 130, y: 120, length: 100, width: 30, z: 1, axis: 'v', from: 'end', color: 1},
    {id: 'top', x: 120, y: 145, length: 60, width: 40, z: 2, axis: 'h', from: 'start', color: 2},
  ]};
  const pair = crossingAudit(board).pairs.find(p => p.lower === 'lower' && p.upper === 'upper')!;
  expect(pair.paperArea).toBe(900); expect(pair.visiblePaperArea).toBe(0); expect(pair.visible).toBe(false);
  expect(crossingAudit({...board, ribbons: board.ribbons.slice(0, 2)}).pairs[0].visible).toBe(true);
});

it('状态无抽样/截断，96网格纸面占用单独标为估计；过大幕不静默降级', () => {
  expect(stateMethod).toMatchObject({kind: 'exhaustive-reachable-states', estimated: false, truncated: false});
  expect(stateMethod.assumptions).toContain('真实available');
  expect(occupancyAudit(tutorialSamples[0].stages[0].level)).toMatchObject({estimated: true, grid: 96});
  const ribbon = tutorialSamples[0].stages[0].level.ribbons[0];
  expect(() => prototypeStage({stageId: 'too-large', level: {id: 1, ribbons: Array.from({length: 21}, (_, i) => ({...ribbon, id: `r-${i}`}))}})).toThrow('不静默截断或改用抽样');
});
