import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {createGame,rushRules,visibleGoalMask} from '../src/core/game.ts';
import {legalPairs,randomFrom,tileCount,isExposed} from '../src/core/board.ts';
const levels=[...campaignLevels,...journeyLevels],rows=[];
assert.equal(levels.length,140);
const withLines=!process.argv.includes('--no-lines');
const pace=process.argv.includes('--sprint')?[.24]:[.6,1,1.35];
function trial(l,seed,speed,on,cat,habit,mastered=false){
  const rng=randomFrom(seed),g=createGame(l,'compare-'+seed),s=g.state;
  const {board,goal,bellCat,witness}=l.stages[0];
  const reserved=new Set([...(board.puzzle?.groups.flat()??[]),...(goal?.tiles??[])]);
  assert.ok(g.rush);
  const rounds=[0,0],finals=[null,null],full=[false,false];
  let sparks=0,burstsLit=0,extras=0,combos=0,manual=0,help=0,bursts=0,empty=0,assisted=false,forced=0,guards=0;
  function check(before,{a,b},extra=false){
    help++;
    if(!extra){assisted=true;rounds[bursts-1]++;}
    assert.equal(before.cells[a],before.cells[b]);
    assert.ok(isExposed(before,a)&&isExposed(before,b));
    if(extra||cat!==2)assert.ok(legalPairs(before).some(x=>x.a===a&&x.b===b));
    assert.ok(!reserved.has(a)&&!reserved.has(b)&&before.cells[a]!==bellCat);
    for(const i of reserved)assert.equal(isExposed(before,i),isExposed(s.board,i));
    if(goal)assert.equal(visibleGoalMask(before,goal),visibleGoalMask(s.board,goal));
    assert.ok(tileCount(s.board)>=(l.number===1?4:6)&&legalPairs(s.board).length);
    assert.equal(s.rush.total,help);
  }
  function checkVolley(before,result){
    const batch=result.finishes??[];
    finals[bursts-1]=batch.length;
    if(result.full){
      assert.ok(s.elapsedMs<s.rush.until&&s.rush.steps>=2);
      assert.ok(s.rush.steps===5||s.rush.primed);
      full[bursts-1]=batch.length>0;
    }
    for(const {a,b,cat:kind} of batch){
      assert.ok(isExposed(before,a)&&isExposed(before,b));
      assert.equal(before.cells[a],kind);assert.equal(before.cells[b],kind);
      assert.ok(!reserved.has(a)&&!reserved.has(b)&&kind!==bellCat);
      if(cat===7&&bursts===1)assert.equal(kind,batch[0].cat);
      if(cat>=6&&bursts===2)assert.ok(batch.length<=3&&s.rush.assists<=1&&rounds[1]<4);
      for(const i of reserved)assert.equal(isExposed(before,i),isExposed(s.board,i));
      before.cells[a]=before.cells[b]=null;
      assisted=true;help++;rounds[bursts-1]++;
    }
    if(batch.length){
      assert.deepEqual(before.cells,s.board.cells);
      assert.ok(tileCount(s.board)>=6&&legalPairs(s.board).length);
    }
  }
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')g.advance(600);
    const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    if(pairs.length===1&&tileCount(s.board)>6)forced++;
    const p=pairs[Math.floor(rng()**2*Math.min(5,pairs.length))];
    const delay=300+350*rng()+speed*(1150+1550*rng()+p.path.turns*570+(pairs.length<=3?860:0)+(rng()<.17?2500:0));
    let left=delay;
    while(on&&left>0&&g.rush.until>s.elapsedMs){
      const dt=Math.min(135,left);
      g.advance(dt);left-=dt;
      const before={...s.board,cells:s.board.cells.slice()};
      const hit=g.assist(cat,undefined,habit,mastered);
      if(hit?.assist)check(before,hit.assist);
      if(hit?.finishes){
        assert.ok(hit.full&&s.rush.primed&&hit.finishes.length<=2);
        checkVolley(before,hit);
      }
    }
    if(left)g.advance(left);
    if(g.state.phase==='timeout')break;
    const before=on?{...s.board,cells:s.board.cells.slice()}:null;
    const choice=s.board.cells[p.a]!==null&&s.board.cells[p.b]!==null?p:legalPairs(s.board)[0];
    const guard=s.rush?.guard==='ready',combo=s.combo,priorScore=s.score;
    g.select(choice.a,on,cat);
    const result=g.select(choice.b,on,cat,mastered,withLines);manual++;
    assert.equal(result.kind,'matched');
    if(result.lit){assert.ok(withLines&&!goal&&bellCat===undefined&&l.number>=8);sparks++;}
    if(result.burst){
      burstsLit++;
      if(result.burst.combo)combos++;
      if(result.burst.hit){
        before.cells[choice.a]=before.cells[choice.b]=null;
        check(before,result.burst.hit,true);
        assert.equal(++extras,1);
      }
    }
    assert.equal(!!result.guarded,guard);
    if(guard){
      assert.equal(s.combo,combo+1);
      assert.equal(s.score-priorScore,s.combo*100+200+(result.burst?(result.burst.combo?400:200):0)+(result.crafted?300:0));
      assert.equal(assisted,false);
      guards++;
    }
    if(result.frenzy){
      if(bursts&&!assisted)empty++;
      assisted=false;bursts++;
    }
    if(result.blast){
      before.cells[choice.a]=before.cells[choice.b]=null;
      checkVolley(before,result);
    }
    assert.equal(s.matchCount,manual+help);
    assert.ok(manual+help<=witness.length);
  }
  if(bursts&&!assisted&&l.number!==1)empty++;
  if(s.phase==='won'){
    assert.equal(manual+help,witness.length);
    if(goal)assert.equal(s.goalMask,(1<<goal.tiles.length)-1);
  }
  assert.ok(help<=rushRules(l).limit);
  return {sparks,burstsLit,extras,combos,rounds,finals,full,won:s.phase==='won',seconds:Math.round(s.elapsedMs/1000),manual,help,bursts,empty,guards,marks:s.craft?.marks,shuffles:s.shuffleCount,forced};
}
if(process.argv.includes('--orange')){
  for(const speed of pace){
    const runs=levels.map(l=>[undefined,undefined,'peel','relay'].map((way,i)=>trial(l,l.number*379+732,speed,true,0,way,i>0)));
    const stats=runs[0].map((_,i)=>{
      const group=runs.map(r=>r[i]);
      assert.ok(group.every((r,j)=>r.won&&r.help<=levels[j].stages[0].witness.length/4));
      const auto=group.reduce((n,r)=>n+r.help,0),hand=group.reduce((n,r)=>n+r.manual,0);
      return {speed,habit:['base','free','peel','relay'][i],auto,hand,share:auto/(hand+auto),full:group.filter(r=>r.full.some(Boolean)).length};
    });
    console.table(stats);
    assert.ok(stats.every(r=>r.share<=stats[0].share+.015),'满级帮消占比增幅不超过 1.5 个百分点');
  }
  process.exit(0);
}
for(const l of levels){
  const n=l.number,pairs=l.stages[0].witness.length;
  for(const speed of pace)for(let i=0;i<8;i++){
    const seed=n*379+Number(process.argv[2]??732)+i*17;
    rows.push({n,pairs,speed,seed,cat:i,off:trial(l,seed,speed,false,i),on:trial(l,seed,speed,true,i)});
  }
}
const totals=(r,k)=>['won','manual','help','bursts','empty','seconds','shuffles','forced'].map(f=>r.reduce((v,x)=>v+Number(x[k][f]),0));
for(const speed of pace){
 const group=rows.filter(x=>x.speed===speed);
 console.log(speed,JSON.stringify(totals(group,'off')),JSON.stringify(totals(group,'on')));
 if(withLines)console.log('lit / triggered / combos / extra',...['sparks','burstsLit','combos','extras'].map(k=>group.reduce((n,x)=>n+x.on[k],0)));
 const regular=group.filter(x=>x.n>=4);
 const casts=regular.flatMap(x=>x.on.full.flatMap((v,i)=>v?[x.on.finals[i]]:[]));
 if(speed===1){
   assert.ok(regular.filter(x=>x.on.full.some(Boolean)).length>=regular.length*.5,'常速样本至少半数要打出实际消牌的完整必杀');
   assert.ok(casts.filter(h=>h>=2).length>=casts.length*.9,'完整必杀至少九成打中两对以上');
 }
 console.log('full',regular.filter(x=>x.on.full.some(Boolean)).length,'of',regular.length,
   'runs, hits',casts.length,'multi',casts.filter(h=>h>=2).length);
}
console.log('never trigger',levels.filter(l=>!rows.some(x=>x.n===l.number&&x.on.bursts)).map(l=>l.number));
console.log('no assist',levels.filter(l=>!rows.some(x=>x.n===l.number&&x.on.help)).map(l=>l.number));
console.log('max share',Math.max(...rows.map(x=>x.on.help/x.pairs)));
console.log('guarded',rows.reduce((sum,x)=>sum+x.on.guards,0));
assert.ok(rows.every(x=>x.on.guards<=x.on.empty),'帮消和护连不能在同一轮重复发放');
await mkdir('artifacts/rush',{recursive:true});
await writeFile('artifacts/rush/balance'+(process.argv[3]??'')+'.json',JSON.stringify(rows));
assert.ok(rows.every(x=>x.on.help<=x.pairs/4&&x.on.won&&x.off.won));
assert.ok(levels.every(l=>rows.some(x=>x.n===l.number&&x.on.bursts&&(l.number===1||x.on.help))));
