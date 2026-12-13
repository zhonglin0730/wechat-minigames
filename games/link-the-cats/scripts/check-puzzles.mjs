import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {copyBoard,legalPairs,puzzleTargets,randomFrom,removePair} from '../src/core/board.ts';
import {describePuzzle} from '../src/render/board-puzzles.ts';

const puzzles=[...campaignLevels,...journeyLevels].filter(l=>l.stages[0].board.puzzle);
const seed=317011,runs=80;
function play(level,trial,strategy){
  const {board:initial,witness}=level.stages[0];
  const board=copyBoard(initial),p=board.puzzle;
  if(strategy==='plain')delete board.puzzle;
  const random=randomFrom(seed+trial*1777+level.number*11087);
  let cleared=0,step=0;
  while(step<witness.length){
    const pairs=legalPairs(board);
    if(!pairs.length)break;
    const pick=random();
    let candidates=pairs;
    if(strategy==='marked'){
      const marks=puzzleTargets(board);
      const direct=pairs.filter(({a,b})=>marks.has(a)||marks.has(b));
      if(direct.length)candidates=direct;
    }
    const {a,b}=candidates[Math.floor(pick*candidates.length)];
    removePair(board,a,b);step++;
    if(!cleared&&strategy!=='plain'&&describePuzzle(board,p).marks.size===0)cleared=step;
  }
  return {stalled:Number(step<witness.length),cleared};
}
const strategies=['plain','free','marked'];
const rows=puzzles.map(l=>{
  const row={level:l.number,kind:l.stages[0].board.puzzle.kind,pairs:l.stages[0].witness.length};
  for(const strategy of strategies){
    const games=Array.from({length:runs},(_,i)=>play(l,i,strategy));
    const steps=games.map(g=>g.cleared).filter(Boolean).sort((a,b)=>a-b);
    row[strategy]={stalled:games.reduce((n,g)=>n+g.stalled,0),median:steps[Math.floor(steps.length/2)]??null};
  }
  if(row.kind==='bag')assert.equal(row.plain.stalled,row.free.stalled);
  return row;
});
const totals=Object.fromEntries(strategies.map(s=>[s,rows.reduce((n,r)=>n+r[s].stalled,0)]));
const out=new URL('../artifacts/puzzles/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('strategies.json',out),JSON.stringify({
  scope:'同一批种子每关 80 轮。原盘、加机关后任选、优先连标记。都知道牌面，首次无路即止。每列为触发重排局数及已完成机关的局中完成步数中位数。',runs,seed,totals,rows
},null,2)+'\n');
console.table(rows.map(r=>[r.level,...strategies.map(s=>r[s].stalled),r.free.median,r.marked.median]));
console.log(totals);
