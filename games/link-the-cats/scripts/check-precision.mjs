// Run actual selections, including both activation waves, without consulting the solution.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {createGame,stars} from '../src/core/game.ts';
import {sealTarget,sealed} from '../src/core/precision.ts';
import {legalPairs,previewPair,coveredTiles,randomFrom} from '../src/core/board.ts';
import {validateRun} from '../src/platform/store.ts';

const before=process.argv.includes('--before')?await import('../.playwright/memory-before/src/core/game.ts'):null;
const boards=Array.from({length:1000},(_,i)=>i+1).filter(sealTarget);
const compare=!!before;
const backup=Math.random;
function trial(n,pace,aim,seed,cat,engine){
  const l=getLevel(travelId(n)),game=engine(l,'ltc-1'),s=game.state,random=randomFrom(seed);
  s.companionAtStart=cat;
  const moves=[];
  Math.random=randomFrom(seed+9000);
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')game.advance(500);
    let ms=Math.round(pace*(.67+.66*random()));
    while(ms>0&&s.phase==='playing'){
      const dt=Math.min(ms,350);game.advance(dt);ms-=dt;game.assist(cat);
    }
    if(s.phase!=='playing')continue;
    const list=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    let index=Math.floor(random()**2*Math.min(list.length,4));
    if(aim==='layer'){
      // A visible heuristic: try a high pair with a short route. No future state.
      const height=p=>s.board.layout[p.a].z+s.board.layout[p.b].z;
      list.sort((a,b)=>height(b)-height(a));
      index=Math.min(index,1);
    }else if(aim){
      const cover=coveredTiles(s.board);
      const ranks=new Map(list.map(p=>[p,previewPair(s.board,p,cover).revealed.length]));
      list.sort((a,b)=>ranks.get(b)-ranks.get(a));
      index=seed>=1000&&random()<.2?Math.min(1,list.length-1):0;
    }
    const {a,b}=list[index];moves.push([a,b]);
    game.select(a,true,cat);assert.equal(game.select(b,true,cat,false,true,false).kind,'matched');
  }
  const rating=stars(l,s);
  if(engine===createGame)validateRun(game.snapshot());
  const {precision,...plain}=s;
  return {moves,plain,rating,won:s.phase==='won',seal:sealed(s,n,rating),peak:precision?.peak};
}
const counts=[],proofs=[];
try{
  for(const [pace,aim] of [[3200,false],[4800,false],[7500,false],[3200,'layer'],[3200,true]]){
    let wins=0,three=0,earned=0;
    for(const [i,n] of boards.entries()){
      const cat=i%8;
      const r=trial(n,pace,aim,i+123,cat,createGame);
      if(compare&&!aim){
        const old=trial(n,pace,aim,i+123,cat,before.createGame);
        assert.deepEqual(r.moves,old.moves);assert.deepEqual(r.plain,old.plain);
        assert.equal(r.rating,before.stars(getLevel(travelId(n)),old.plain));
      }
      wins+=+r.won;three+=+(r.rating===3);earned+=+r.seal;
      if(aim===true){
        let t=0,pass=r;
        while(!pass.seal&&t<32)pass=trial(n,3000,true,1000+t++,cat,createGame);
        assert.ok(pass.seal,'unreachable seal '+n);
        proofs.push({n,cat,peak:pass.peak,attempts:t+1,moves:pass.moves});
      }
    }
    counts.push({pace,aim,wins,three,earned});
  }
}finally{Math.random=backup;}
assert.equal(proofs.length,99);
assert.ok(counts[0].earned<50&&counts.at(-1).earned>counts[0].earned);
await mkdir('artifacts/master',{recursive:true});
await writeFile('artifacts/master/seals.json',JSON.stringify({compare,counts,proofs}));
console.log({counts,compared:compare?boards.length*3:0,proofs:proofs.length,maxAttempts:Math.max(...proofs.map(x=>x.attempts))});
