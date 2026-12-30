import test from 'node:test';
import {completed,craftFor,CRAFT_SCORE} from '../src/core/craft.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { campaignLevels, flatCampaignLevels, legacyBalancedCampaignLevels, legacyBellLevel, legacyOffsetCampaignLevels, legacyPileCampaignLevels, sampleLevels, getLevel } from '../src/content/levels.ts';
import { buildCampaignAdditions } from '../src/content/campaign-recipes.ts';
import { offsetPlans } from '../src/content/offset-plans.ts';
import { offsetRecipe } from '../src/content/offset-recipes.ts';
import { layerPlans } from '../src/content/layer-plans.ts';
import { planStage } from '../src/content/layer-recipes.ts';
import { buildSampleDefinitions } from '../src/content/recipes.ts';
import { copyBoard, findPath, isExposed, legalPairs, removePair, tileCount, verifyWitness } from '../src/core/board.ts';
import { createGame, stars } from '../src/core/game.ts';

test('the twelve static samples match the reproducible generation recipes', () => {
  assert.equal(sampleLevels.length, 12);
  assert.deepEqual(sampleLevels, buildSampleDefinitions());
  assert.deepEqual(sampleLevels.map(level => level.id), ['1','2','3','4','8','12','18','30a','30b','48','60','69']);
  assert.equal(getLevel('30a')?.stages.length, 2);
  assert.equal(getLevel('30b')?.stages.length, 3);
  assert.equal(getLevel('missing'), undefined);
});

test('sample pair counts, shared time limits, and chapter positions match the 72-level plan', () => {
  const expected = [
    [[4], null], [[10], null], [[12], null], [[12,16],180_000],
    [[18,24,24],360_000], [[12,18],240_000], [[18,24,24],360_000],
    [[24,24],360_000], [[16,16,16],360_000], [[12,18],240_000],
    [[24,24,24],360_000], [[24,24,24],360_000],
  ];
  sampleLevels.forEach((level, i) => {
    assert.equal(level.chapter, Math.ceil(level.number / 12));
    assert.equal(level.timeLimitMs, expected[i][1]);
    assert.deepEqual(level.stages.map(stage => stage.board.cells.filter(cat => cat !== null).length / 2), expected[i][0]);
  });
});

test('all six chapters contain twelve numbered levels and reproduce the shipped boards', () => {
  assert.deepEqual(campaignLevels.map(level => level.id), Array.from({length:72}, (_, i) => String(i + 1)));
  assert.deepEqual(flatCampaignLevels.filter(level => !sampleLevels.includes(level)), buildCampaignAdditions(sampleLevels));
  assert.equal(new Set(campaignLevels.map(level => level.label)).size, 72);
  assert.deepEqual(campaignLevels.filter(level => level.timeLimitMs === null).map(level => level.number), [1,2,3]);
  for (const level of campaignLevels) {
    assert.equal(level.chapter, Math.ceil(level.number / 12));
    assert.equal(getLevel(level.id), level);
  }
});

test('every stage fits six columns and has even identities and a valid full-clear witness', () => {
  for (const level of new Set([...campaignLevels, ...sampleLevels])) for (const stage of level.stages) {
    assert.equal(stage.board.cols, 6);
    assert.ok(stage.board.rows <= 8 && stage.board.rows >= 1);
    assert.equal(stage.board.cells.length, stage.board.layout?.length ?? stage.board.rows * stage.board.cols);
    const all = [...stage.board.cells, ...(stage.board.hidden?.flat() ?? [])];
    for (let cat = 0; cat < 8; cat++) assert.equal(all.filter(value => value === cat).length % 2, 0);
    assert.ok(verifyWitness(stage.board, stage.witness), stage.id);
  }
});

test('every level has one staggered pile and the finale uses three populated layers', () => {
  assert.ok(flatCampaignLevels.every(level => level.stages.every(stage => stage.board.hidden === undefined)));
  const lesson = campaignLevels[3].stages[0];
  assert.equal(lesson.board.layout?.filter(p=>p.z===1).length, 4);
  for (const index of lesson.witness[0]) assert.equal(lesson.board.layout?.[index].z, 1);
  for (const level of campaignLevels) {
    assert.equal(level.stages.length,1,level.id);
    const {board}=level.stages[0];
    const layout=board.layout!;
    assert.ok(layout.some((p,i)=>p.z>0&&board.cells[i]!==null&&(p.x%1!==0||p.y%1!==0)),level.id);
    for(const [i,p] of layout.entries()){
      if(board.cells[i]===null)continue;
      assert.ok(Number.isInteger(p.x*2)&&Number.isInteger(p.y*2)&&p.x>=0&&p.x<board.cols&&p.y>=0&&p.y<board.rows,level.id);
      assert.ok(!i||layout[i-1].z<=p.z,level.id);
      const overlap=layout.filter((q,j)=>j!==i&&board.cells[j]!==null&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1);
      assert.ok(!overlap.some(q=>q.z===p.z),level.id);
      if(p.z)assert.ok(overlap.some(q=>q.z===p.z-1&&(q.x!==p.x||q.y!==p.y)),level.id);
    }
  }
  assert.ok(campaignLevels[71].stages.every(stage => stage.board.layout?.some(p => p.z === 2)));
  const final = campaignLevels[71].stages.at(-1)!;
  assert.equal(final.witness.length, 46);
  const layout = final.board.layout!;
  assert.ok(layout.some(p=>p.z===1 && p.x%1===.5 && p.y%1===.5));
  assert.ok(legalPairs(final.board).length>=3);
});

test('the chapter one finale uncovers a unique bell pair within a single three-layer board', () => {
  const level = getLevel('12')!;
  const stage = level.stages.at(-1)!;
  assert.equal(level.stages.length,1);
  assert.equal(level.timeLimitMs,256_000);
  assert.equal(legacyBellLevel.stages.at(-1)!.board.layout, undefined);
  assert.equal(legacyBellLevel.stages.at(-1)!.bellCat, undefined);
  assert.equal(stage.witness.length, 30);
  const bellCat = stage.bellCat!;
  const bellIndices = stage.board.cells.flatMap((cat, i) => cat === bellCat ? [i] : []);
  assert.equal(bellIndices.length, 2);
  assert.ok(bellIndices.every(i => stage.board.layout?.[i].z === 0 && !isExposed(stage.board, i)));
  const game = createGame(level, 'find-the-bell');
  let bellFoundAt = 0;
  stage.witness.forEach(([a, b], index) => {
    game.select(a);
    const action = game.select(b);
    assert.equal(action.kind, 'matched');
    if (action.cat === bellCat) bellFoundAt = index + 1;
  });
  assert.ok(bellFoundAt > stage.witness.length / 2 && bellFoundAt < stage.witness.length);
  assert.equal(game.state.phase, 'won');
});

test('chapter objectives are on authored piles and can finish before the last match',()=>{
  assert.deepEqual(campaignLevels.filter(level=>level.stages[0].goal).map(level=>level.number),[11,24,35,50,67]);
  for(const [number,kind,count] of [[11,'collect',2],[24,'reveal',3],[35,'reveal',3],[50,'collect',2],[67,'dismantle',6]] as const){
    const level=getLevel(String(number))!,stage=level.stages[0],goal=stage.goal!;
    assert.equal(goal.kind,kind);
    assert.equal(new Set(goal.tiles).size,count);
    if(number!==67)assert.ok(goal.tiles.every(id=>stage.board.layout![id].z===0&&!isExposed(stage.board,id)));
    else {
      const layout=stage.board.layout!;
      const targets=goal.tiles.map(id=>layout[id]);
      assert.deepEqual([...new Set(targets.map(tile=>tile.z))].sort(),[1,2]);
      for(const center of layout){
        assert.ok(targets.filter(tile=>Math.abs(tile.x-center.x)<=1&&Math.abs(tile.y-center.y)<=1).length<=2);
      }
    }
    const game=createGame(level,'chapter-goal');
    const all=(1<<count)-1;
    let hitAt=0;
    for(const [index,[a,b]] of stage.witness.entries()){
      const previous=game.state.goalMask??0;
      game.select(a);const result=game.select(b);
      assert.equal(result.kind,'matched');
      assert.equal((game.state.goalMask??0)&previous,previous);
      if(!hitAt&&game.state.goalMask===all){assert.equal(result.goalAdvanced,true);hitAt=index+1;}
    }
    assert.ok(hitAt>1&&hitAt<stage.witness.length,level.id);
    assert.equal(game.state.phase,'won');
  }
  const star=createGame(getLevel('67')!,'star-tool');
  const result=star.useTool('bomb',77);
  assert.equal(result.goalAdvanced,true);
  assert.equal(star.state.goalMask,3);
  assert.equal(star.rush!.skill,undefined);
  assert.equal(result.starCharge,undefined);
});

test('saved chapter objectives keep progress by tile ID after targets move',()=>{
  for(const [number,oldMask,newMask] of [[50,1,2],[67,29,3]]){
    const level=getLevel(String(number))!;
    const snapshot=createGame(level,'old-goal').state;
    delete snapshot.goalRevision;
    snapshot.goalMask=oldMask;
    const updated=createGame(level,snapshot.runId,snapshot).state;
    assert.equal(updated.goalMask,newMask);
    assert.equal(updated.goalRevision,1);
    assert.deepEqual(updated.board,snapshot.board);
    assert.equal(createGame(level,snapshot.runId,updated).state.goalMask,newMask);
  }
});

test('level 8 can reveal either side of its single three-layer board first', () => {
  const level = getLevel('8')!;
  assert.equal(level.stages.length, 1);
  assert.equal(level.timeLimitMs, 248_000);
  const [stage] = level.stages;
  assert.equal(tileCount(stage.board), 48);
  const [left, right, ...rest] = stage.witness;
  const layout = stage.board.layout!;
  const areas = [left, right].map(([a,b]) => {
    assert.ok(findPath(stage.board,a,b));
    assert.equal(layout[a].z,2);
    assert.equal(layout[b].z,2);
    const after = copyBoard(stage.board);
    removePair(after,a,b);
    return after.cells.flatMap((_,i) => isExposed(after,i) && !isExposed(stage.board,i) ? [i] : []);
  });
  assert.deepEqual(areas.map(area=>area.length), [4,4]);
  assert.ok(areas[0].every(i=>!areas[1].includes(i)));
  assert.ok(verifyWitness(stage.board,[right,left,...rest]));
});

test('the three single-board trials rise in workload and reduce time per pair', () => {
  const pilotLevels = [4,8,12].map(number=>campaignLevels[number-1]);
  assert.deepEqual(pilotLevels.map(level=>level.stages.length),[1,1,1]);
  const boards = pilotLevels.map(level=>level.stages[0].board);
  assert.deepEqual(boards.map(tileCount), [32,48,60]);
  assert.deepEqual(boards.map(board=>legalPairs(board).filter(({path})=>path.length===1).length),[0,0,0]);
  const paces = pilotLevels.map((level,i)=>level.timeLimitMs!/(tileCount(boards[i])/2));
  assert.ok(paces[0]>paces[1] && paces[1]>paces[2]);
  const old = legacyOffsetCampaignLevels[3].stages[0].board;
  assert.ok(legalPairs(old).some(({path})=>path.length===1));
});

test('the campaign increases pair count or tightens timing and has no adjacent opening pair', () => {
  let previousPairs=0,previousTimedPace=Infinity;
  for(const level of campaignLevels){
    const [stage]=level.stages;
    assert.ok(stage.witness.length>=previousPairs,level.id);
    if(level.timeLimitMs===null)assert.ok(stage.witness.length>previousPairs,level.id);
    else{
      const pace=level.timeLimitMs/stage.witness.length;
      assert.ok(pace<previousTimedPace,level.id);
      previousTimedPace=pace;
    }
    previousPairs=stage.witness.length;
    const adjacent=legalPairs(stage.board).filter(({path})=>path.length===1).length;
    assert.equal(adjacent,0,level.id);
  }
});

test('the half-grid deals reproduce the offline planner and preserve the v3 signature', () => {
  const catalog=JSON.stringify(legacyPileCampaignLevels.map(l=>[l.id,l.timeLimitMs,l.stages.map(s=>s.board)]));
  let hash=2166136261;
  for(let i=0;i<catalog.length;i++) hash=Math.imul(hash^catalog.charCodeAt(i),16777619)>>>0;
  assert.equal(hash.toString(16),'5d832188');
  for (const level of flatCampaignLevels) for (const [page, stage] of level.stages.entries()) {
    assert.deepEqual(layerPlans[stage.id]??[],planStage(level,stage,page),stage.id);
    assert.equal(offsetPlans[stage.id],offsetRecipe(level,stage,legacyPileCampaignLevels[level.number-1].stages[page],page),stage.id);
    const layout=legacyBalancedCampaignLevels[level.number-1].stages[page].board.layout;
    if(!layout)continue;
    for(const [i,p] of layout.entries()){
      assert.ok(Number.isInteger(p.x*2) && Number.isInteger(p.y*2) && p.x>=0 && p.x<=5 && p.y>=0 && p.y<=7);
      assert.ok(!i || layout[i-1].z<=p.z);
      const overlapping=layout.filter(q=>q!==p && Math.abs(q.x-p.x)<1 && Math.abs(q.y-p.y)<1);
      assert.ok(!overlapping.some(q=>q.z===p.z));
      if(p.z){
        const under=overlapping.filter(q=>q.z===p.z-1);
        assert.ok(under.length===2 || under.length===4,stage.id);
        assert.ok(under.every(q=>q.x!==p.x || q.y!==p.y));
      }
    }
  }
});

test('the three layered tutorial boards really contain straight, one-bend, and exterior two-bend examples', () => {
  for (const [index, bends] of [[0, 0], [1, 1], [2, 2]]) {
    const stage = campaignLevels[index].stages[0];
    const path = findPath(stage.board, ...stage.witness[0]);
    assert.equal(path?.turns, bends);
    if (index === 2) assert.ok(path?.points.some(point =>
      point.col < 0 || point.col >= stage.board.cols || point.row < 0 || point.row >= stage.board.rows));
  }
});

test('all 72 challenges and both archived comparison variants replay through the real game', () => {
  for (const level of new Set([...campaignLevels, ...sampleLevels])) {
    const game = createGame(level, 'replay-' + level.id);
    let totalPairs = 0;
    for (let index = 0; index < level.stages.length; index++) {
      assert.equal(game.state.stageIndex, index);
      assert.equal(game.hint().kind, 'hint');
      for (const [a, b] of level.stages[index].witness) {
        game.advance(10);
        assert.equal(game.select(a).kind, 'selected');
        assert.equal(game.select(b).kind, 'matched');
        totalPairs++;
      }
      if (index < level.stages.length - 1) {
        assert.equal(game.state.phase, 'transition');
        game.advance(800);
      }
    }
    assert.equal(game.state.phase, 'won', level.id);
    assert.equal(game.state.matchCount, totalPairs);
    const bonus=completed(craftFor(level),game.state.craft?.marks??0)?CRAFT_SCORE:0;
    assert.equal(game.state.score, 100 * totalPairs * (totalPairs + 1) / 2+bonus);
    assert.equal(game.state.shuffleCount, 0);
    // The original 68 witness clears the board but misses the second moon cat.
    // Moving the same calico match into hand four also proves the full three-star path.
    if(level.number===68&&game.state.shortVisit){
      assert.equal(stars(level,game.state),2);
      const full=createGame(level,'ltc-1'),pairs=[...level.stages[0].witness];
      pairs.splice(3,0,...pairs.splice(16,1));
      for(const [a,b] of pairs){full.select(a);assert.equal(full.select(b).kind,'matched');}
      assert.equal(full.state.shuffleCount,0);
      assert.equal(stars(level,full.state),3);
    }else assert.equal(stars(level, game.state), 3);
  }
});

test('geometry and difficulty evidence are locked to the tested metric snapshot', () => {
  const report = JSON.parse(readFileSync(new URL('../artifacts/offset/level-metrics.json', import.meta.url), 'utf8'));
  assert.equal(report.passed, true);
  assert.equal(report.levels, 72);
  assert.equal(report.stages, campaignLevels.reduce((sum, level) => sum + level.stages.length, 0));
  assert.equal(report.totalSampledRuns, report.stages * 50);
  assert.equal(report.stages, 72);
  assert.equal(report.openingSpacing.zeroAdjacentBoards,72);
  assert.deepEqual(report.silhouettes.current.nearbyRepeats,[]);
  assert.equal(report.silhouettes.current.unique,72);
  assert.equal(report.verifiedPairs, campaignLevels.flatMap(level => level.stages).reduce((sum, stage) => sum + stage.witness.length, 0));
  assert.equal(new Set(report.rows.map((entry: {geometryHash:string}) => entry.geometryHash)).size, report.stages);
  for (const level of campaignLevels) for (const stage of level.stages) {
    const row = report.rows.find((entry: { stageId: string }) => entry.stageId === stage.id);
    assert.ok(row, stage.id);
    assert.equal(row.geometryHash, createHash('sha256').update(JSON.stringify(stage.board)).digest('hex'));
    assert.equal(row.minimumMoves, stage.witness.length);
    assert.equal(row.witnessSteps, stage.witness.length);
    assert.equal(row.exposedTiles + row.coveredTiles, row.minimumMoves * 2);
    assert.equal(row.coversTwo+row.coversFour, row.layerTiles[1]+row.layerTiles[2]);
    assert.ok(row.longestSameRun<=2,stage.id);
    assert.ok(row.witnessVerified);
    if (row.layerTiles[2]) assert.ok(row.sampledDepthChoicePositions > 0);
    assert.equal(row.initialLegalPairs, legalPairs(stage.board).length);
    assert.equal(row.strongSolvability, 'solved');
    assert.equal(row.sampledRuns, 50);
    assert.equal(row.completionRateWithFreeReshuffle, 1);
    assert.equal(row.completedWithFreeReshuffle, 50);
    assert.ok(row.deadEndPositions >= row.runsNeedingReshuffle);
    assert.equal(row.sampledDeadlockRate, row.runsNeedingReshuffle / 50);
  }
});

