import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { copyBoard, findPath, isExposed, legalPairs, randomFrom, removePair, shuffleBoard, solve, tileCount, verifyWitness } from '../src/core/board.ts';
import { buildSampleDefinitions, CONTENT_SEED } from '../src/content/recipes.ts';
import { buildCampaignAdditions } from '../src/content/campaign-recipes.ts';
import { flatCatalogSource } from './pack-flat-catalog.ts';
import { boardSilhouette } from '../src/content/single-board-shapes.ts';
import type { LevelDefinition } from '../src/core/types.ts';

const root = new URL('../', import.meta.url);
const generatedPath = new URL('src/content/campaign-generated.ts', root);
const samplePath = new URL('src/content/generated.ts', root);
const outputPath = new URL('artifacts/offset/level-metrics.json', root);
if (process.argv.includes('--generate')) {
  const samples = buildSampleDefinitions();
  const definitions = buildCampaignAdditions(samples);
  await writeFile(samplePath,flatCatalogSource('generatedLevels',samples));
  await writeFile(generatedPath,flatCatalogSource('campaignAdditions',definitions));
  await import('./generate-layer-plans.ts');
  console.log(JSON.stringify({ generatedLevels: definitions.length,
    stages: definitions.reduce((count, level) => count + level.stages.length, 0) }));
}
const { campaignLevels: levels, beforeCampaignBalancingLevels } = await import('../src/content/levels.ts');
const samples = 50;
function checkStage(level: LevelDefinition, stageIndex: number) {
  const stage = level.stages[stageIndex];
  const {layout} = stage.board;
  const exposed = stage.board.cells.filter((cat,i)=>cat!==null && isExposed(stage.board,i)).length;
  const bellIndices = stage.bellCat === undefined ? [] :
    stage.board.cells.flatMap((cat, i) => cat === stage.bellCat ? [i] : []);
  if (stage.bellCat !== undefined && (bellIndices.length !== 2 ||
    bellIndices.some(i => isExposed(stage.board, i)))) {
    throw new Error('Bell pair must start covered: ' + stage.id);
  }
  const liveLayout=layout?.filter((_,i)=>stage.board.cells[i]!==null);
  const supports = liveLayout?.filter(p=>p.z>0).map(p=>liveLayout.filter(q=>q.z===p.z-1 && Math.abs(q.x-p.x)<1 && Math.abs(q.y-p.y)<1).length) ?? [];
  const pairCount = tileCount(stage.board) / 2;
  const opening=legalPairs(stage.board);
  const positions=new Map((layout??stage.board.cells.map((_,i)=>({x:i%stage.board.cols,y:Math.floor(i/stage.board.cols),z:0})))
    .flatMap((p,i)=>stage.board.cells[i]===null?[]:[[p.x+':'+p.y+':'+p.z,{...p,cat:stage.board.cells[i]}] as const]));
  let longestSameRun=1;
  for(const p of positions.values())for(const [dx,dy] of [[1,0],[0,1]]){
    let run=1;
    while(positions.get((p.x+dx*run)+':'+(p.y+dy*run)+':'+p.z)?.cat===p.cat)run++;
    longestSameRun=Math.max(longestSameRun,run);
  }
  const solverBudget = 1500;
  const solution = solve(stage.board, solverBudget);
  if (!verifyWitness(stage.board, stage.witness) || solution.status === 'unsolvable') {
    throw new Error('No verified full solution: ' + stage.id + ' (' + solution.status + ')');
  }
  const replay = copyBoard(stage.board);
  let coverMoves = 0, routedCoverMoves = 0, outerCoverMoves = 0;
  for (const [a,b] of stage.witness) {
    if (layout && (layout[a].z + layout[b].z > 0)) {
      coverMoves++;
      const route = findPath(replay, a, b)!;
      if (route.length > 1) routedCoverMoves++;
      if (route.points.some(p => p.row < 0 || p.row >= replay.rows || p.col < 0 || p.col >= replay.cols)) outerCoverMoves++;
    }
    removePair(replay,a,b);
  }
  let runsNeedingReshuffle = 0, deadEndPositions = 0, completed = 0, depthChoicePositions = 0;
  let crossHeightMatches = 0;
  const sampledBellMoves: number[] = [];
  for (let trial = 0; trial < samples; trial++) {
    let board = copyBoard(stage.board), moves = 0, reshuffles = 0;
    const random = randomFrom(CONTENT_SEED + level.number * 997 + stageIndex * 53 + trial * 31);
    while (board.cells.some(cat => cat !== null)) {
      let candidates = legalPairs(board);
      if (!candidates.length) {
        if (!reshuffles) runsNeedingReshuffle++;
        deadEndPositions++; reshuffles++;
        const recovery = shuffleBoard(board, Math.floor(random() * 4294967296), stage.board,stage.witness);
        if (!verifyWitness(recovery.board, recovery.witness)) throw new Error('Invalid reshuffle witness');
        board = recovery.board;
        candidates = legalPairs(board);
      }
      if (!candidates.length || reshuffles > pairCount || moves >= pairCount) {
        throw new Error('Playout did not make bounded progress: ' + stage.id);
      }
      const depthsToReveal = candidates.map(({a,b}) =>
        (board.layout?.[a].z ?? 0) + (board.layout?.[b].z ?? 0));
      if (Math.max(...depthsToReveal) > Math.min(...depthsToReveal)) depthChoicePositions++;
      const pair = candidates[Math.floor(random() * candidates.length)];
      if(board.layout && board.layout[pair.a].z!==board.layout[pair.b].z)crossHeightMatches++;
      if (board.cells[pair.a] === stage.bellCat) sampledBellMoves.push(moves + 1);
      removePair(board, pair.a, pair.b);
      moves++;
    }
    if (moves !== pairCount) throw new Error('Wrong clear move count');
    completed++;
  }
  if (bellIndices.length && sampledBellMoves.length !== samples) {
    throw new Error('Bell pair lost during simulated play: ' + stage.id);
  }
  return {
    levelId: level.id, stageId: stage.id, rows: stage.board.rows, cols: stage.board.cols,
    geometryHash: createHash('sha256').update(JSON.stringify(stage.board)).digest('hex'),
    strongSolvability: 'solved', witnessVerified: true, independentSolverStatus: solution.status,
    solverBudget, solverStatesExplored: solution.statesExplored,
    exposedTiles: exposed, coveredTiles: pairCount*2-exposed,
    layerTiles: liveLayout ? [0,1,2].map(z=>liveLayout.filter(p=>p.z===z).length) : [pairCount*2,0,0],
    initiallyExposedBase: layout?.filter((p,i)=>!p.z && isExposed(stage.board,i)).length ?? exposed,
    coversTwo: supports.filter(n=>n===2).length, coversFour: supports.filter(n=>n===4).length,
    sampledDepthChoicePositions: depthChoicePositions, sampledCrossHeightMatches:crossHeightMatches,
    coverMoves, routedCoverMoves, outerCoverMoves,
    witnessSteps: stage.witness.length, minimumMoves: pairCount,
    initialLegalPairs: opening.length,
    initialAdjacentPairs: opening.filter(({path})=>path.length===1).length,
    distinctCats: new Set(stage.board.cells.filter(cat=>cat!==null)).size, longestSameRun,
    sampledRuns: samples, runsNeedingReshuffle, deadEndPositions,
    sampledDeadlockRate: runsNeedingReshuffle / samples,
    completedWithFreeReshuffle: completed, completionRateWithFreeReshuffle: completed / samples,
    ...(bellIndices.length ? {
      bell: {
        cat: stage.bellCat,
        witnessMatch: stage.witness.findIndex(([a]) => stage.board.cells[a] === stage.bellCat) + 1,
        earliestSampledMatch: Math.min(...sampledBellMoves),
        latestSampledMatch: Math.max(...sampledBellMoves),
      },
    } : {}),
  };
}
async function checkChapters() {
  const manifests = [[1,2],[3,4],[5,6]];
  return (await Promise.all(manifests.map(chapters => new Promise<ReturnType<typeof checkStage>[]>((resolve,reject)=>{
    const worker = new Worker(new URL(import.meta.url),{workerData:chapters,argv:[]});
    worker.once('message',resolve);
    worker.once('error',reject);
    worker.once('exit',code=>{if(code)reject(Error('Chapter verifier exited '+code));});
  })))).flat();
}
if (!isMainThread) {
  const chapters = workerData as number[];
  parentPort!.postMessage(levels.filter(level=>chapters.includes(level.chapter))
    .flatMap(level=>level.stages.map((_,page)=>checkStage(level,page))));
} else {
const rows = await checkChapters();
const progression=levels.map((level,index)=>{
  const [stage]=level.stages;
  const row=rows[index];
  if(level.stages.length!==1||row.stageId!==stage.id||!row.layerTiles[1]||!row.coveredTiles){
    throw Error('Expected one layered puzzle at level '+level.number);
  }
  if(row.longestSameRun>2||row.initialAdjacentPairs!==0){
    throw Error('Opening contains clustered cards at level '+level.number);
  }
  const pairs=stage.witness.length;
  const seconds=level.timeLimitMs===null?null:level.timeLimitMs/1000;
  return {level:level.number,pairs,seconds,secondsPerPair:seconds===null?null:seconds/pairs,
    layers:row.layerTiles,coveredTiles:row.coveredTiles};
});
for(const [i,current] of progression.entries()){
  const previous=progression[i-1];
  if(previous&&current.pairs<previous.pairs)throw Error('Pair count fell at level '+current.level);
  if(previous?.secondsPerPair&&current.secondsPerPair&&current.secondsPerPair>=previous.secondsPerPair){
    throw Error('Time per pair stops tightening at level '+current.level);
  }
}
const openingSpacing={zeroAdjacentBoards:rows.filter(row=>row.initialAdjacentPairs===0).length,
  adjacentPairs:rows.reduce((total,row)=>total+row.initialAdjacentPairs,0),
  exceptions:rows.filter(row=>row.initialAdjacentPairs>0).map(({levelId,initialAdjacentPairs})=>({levelId,initialAdjacentPairs}))};
function measureSilhouettes(campaign:LevelDefinition[]){
  const silhouettes=campaign.map(level=>boardSilhouette(level.stages[0].board));
  const nearbyRepeats=silhouettes.flatMap((shape,index)=>[1,2,3].flatMap(distance=>
    shape===silhouettes[index-distance]?[[index-distance+1,index+1]]:[]));
  return {unique:new Set(silhouettes).size,nearbyRepeats};
}
const silhouettes={before:measureSilhouettes(beforeCampaignBalancingLevels),current:measureSilhouettes(levels)};
if(silhouettes.current.nearbyRepeats.length)throw Error('Nearby levels reuse a mirrored board silhouette');
const pacingRelief=rows.filter(row=>[14,15,23,26,27,35,48,66,67].includes(Number(row.levelId)))
  .map(({levelId,initialLegalPairs,runsNeedingReshuffle})=>({levelId,initialLegalPairs,runsNeedingReshuffle}));
if(pacingRelief.some(row=>row.runsNeedingReshuffle>12))throw Error('Adjusted level exceeds the playtest deadlock threshold');
if(rows.filter(row=>row.bell).map(row=>row.levelId).join()!=='12')throw Error('Missing or unexpected bell board');
const report = {
  kind: 'link-the-cats-campaign-level-validation',
  contentVersion: 'link-single-campaign-balance-v1', seed: CONTENT_SEED,
  scope: '确定种子随机合法配对抽样，不是所有策略或所有可达局面穷举；不测量人类游玩时长。',
  levels: levels.length, stages: rows.length, totalSampledRuns: rows.length * samples,
  verifiedPairs: rows.reduce((sum, row) => sum + row.witnessSteps, 0),
  progression,
  openingSpacing,
  silhouettes,
  pacingRelief,
  rows, passed: rows.every(row => row.strongSolvability === 'solved' && row.completionRateWithFreeReshuffle === 1),
};
if (process.argv.includes('--write')) {
  await mkdir(new URL('artifacts/offset/', root), { recursive: true });
  await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n');
} else {
  const expected = JSON.parse(await readFile(outputPath, 'utf8'));
  if (JSON.stringify(report) !== JSON.stringify(expected)) throw new Error('Level metrics differ from the approved snapshot');
}
console.log(JSON.stringify({ passed: report.passed, levels: report.levels, stages: report.stages,
  sampledRuns: report.totalSampledRuns, verifiedPairs: report.verifiedPairs,
  openingSpacing,silhouettes,
  runsNeedingReshuffle: rows.reduce((sum, row) => sum + row.runsNeedingReshuffle, 0),
  maxSampledDeadlockRate: Math.max(...rows.map(row => row.sampledDeadlockRate)),
  report: fileURLToPath(outputPath) }));
}

