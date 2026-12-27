import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';

const rows=[];
for(const ms of [2200,4200]){
  for(const n of [1,2,3,4,5,6,7,8,9,10,11,12,35,50,67,140]){
    const level=getLevel(n>72?'journey-'+(n-72):String(n));
    const row={n,ms,samples:40,activated:0,hit:0,finished:0};
    for(let seed=1;seed<=row.samples;seed++){
      const rng=randomFrom(seed*109),g=createGame(level,'ltc-'+seed),s=g.state;
      for(let k=0;k<45&&s.phase!=='won';k++){
        if(s.phase==='reshuffling')g.advance(600);
        for(let t=0;t<ms-200;t+=100){g.advance(100);g.assist();}
        const opts=legalPairs(s.board);
        if(!opts.length||s.phase!=='playing')break;
        const p=opts[Math.floor(rng()*opts.length)];
        g.select(p.a,true);g.advance(200);g.assist();g.select(p.b,true);
      }
      if(g.rush.rounds)row.activated++;
      if(g.rush.total)row.hit++;
      if(s.finalPairs)row.finished++;
    }
    if([1,4,5,6].includes(n))assert.equal(row.activated,40,JSON.stringify(row));
    if(n===1)assert.equal(row.hit,40);
    if([4,12,35,50,67,140].includes(n))assert.ok(row.finished>=30,JSON.stringify(row));
    rows.push(row);
  }
}
await mkdir('artifacts/rush',{recursive:true});
await writeFile('artifacts/rush/cast-pace.json',JSON.stringify(rows,null,2)+'\n');
console.table(rows);
