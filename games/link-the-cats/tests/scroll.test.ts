import assert from 'node:assert/strict';
import test from 'node:test';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';
import {createGame,stars} from '../src/core/game.ts';
import {beginSky,stargazing,complete,fitsStroke,nextSky,scenes,skyMotif,strokeAt,validSky,validThread,weave,type Sky} from '../src/core/scroll.ts';
import {cutTarget} from '../src/core/flair.ts';
import {chaptersAt,leaves,painted,storyLine,tales,volumeCount} from '../src/core/letters.ts';
import type {CatId} from '../src/core/types.ts';
import {freshProgress,loadProgress,validateRun} from '../src/platform/store.ts';

test('不用道具，手动跨层揭两张，慢手也能拿三星，续玩和旧档沿用旧规则',()=>{
  const l=getLevel(travelId(143))!,g=createGame(l,'ltc-1'),s=g.state;
  assert.equal(s.cuts,0);
  const at=cutTarget(l);let cuts=0;
  while(s.phase!=='won'){
    if(s.phase==='reshuffling')g.advance(500);
    const p=legalPairs(s.board).find(p=>fitsStroke(s.board,p,3))??legalPairs(s.board)[0];
    g.select(p.a);
    const hit=g.select(p.b);
    if(fitsStroke(s.board,p,3)&&(hit.revealed?.length??0)>=2)cuts++;
    assert.equal(s.cuts,cuts);
  }
  assert.ok(cuts>0);
  const slow={...s,remainingMs:1,cuts:at};
  assert.equal(stars(l,slow),3);
  assert.equal(stars(l,{...slow,cuts:at-1}),2);
  assert.equal(stars(l,{...slow,toolUsed:'bomb'}),2);
  assert.equal(stars(l,{...slow,continued:true}),1);
  assert.equal(stars(l,{...slow,cuts:undefined}),2);
  assert.equal(createGame(getLevel('12')!,'ltc-1').state.cuts,undefined);
});

test('八猫各六页，画卷从过关数还原，99 到 110 关之间不会提前画下一卷',()=>{
  assert.equal(new Set(tales.flat()).size,56);
  for(let i=0;i<8;i++)for(const [j,n] of chaptersAt.entries()){
    assert.equal(leaves(n-1),j);
    assert.equal(storyLine(i as CatId,n),tales[i][j+1]);
  }
  assert.deepEqual([0,9,10,99,100,109,110,1000].map(volumeCount),[0,0,1,1,1,1,2,10]);
  assert.deepEqual([99,100,109,110].map(n=>[painted(n,0),painted(n,1)]),[[9,0],[10,0],[10,0],[10,1]]);
});

test('十个百关各有可完成的连续四笔，漏画不影响胜利，金印本身不加分或消牌',()=>{
  const paths=new Set<string>();
  for(let i=0;i<scenes.length;i++){
    const l=getLevel(travelId(100*(i+1)))!;
    let won=0,lit=0;
    for(let j=0;j<6;j++){
      const g=createGame(l,'ltc-1'),s=g.state,rand=randomFrom(200+i*10+j);
      assert.equal(s.motif,i);
      paths.add([0,1,2,3].map(k=>strokeAt(s,k)).join(','));
      while(s.phase!=='won'){
        if(s.phase==='reshuffling')g.advance(500);
        const ps=legalPairs(s.board);
        const p=(j>0&&!complete(s)&&ps.find(p=>fitsStroke(s.board,p,strokeAt(s))))||ps[Math.floor(rand()*ps.length)];
        const before=structuredClone(s);
        delete before.motif;delete before.thread;
        const ref=createGame(l,'ltc-1',before);
        g.select(p.a);ref.select(p.a);
        const hit=g.select(p.b);ref.select(p.b);
        assert.equal(hit.kind,'matched');
        assert.equal(ref.state.score,s.score);
        assert.deepEqual(ref.state.board.cells,s.board.cells);
        assert.ok(validThread(l.number,s,s.matchCount));
        if(s.thread===1)validateRun(g.snapshot());
      }
      won++;if(complete(s))lit++;
    }
    assert.ok(lit>0&&won===6,l.id);
  }
  assert.equal(paths.size,10);
});

test('星河断线保留前两手，只留在本盘。百关金印仍须连续四手',()=>{
  const l=getLevel(travelId(200))!,s=createGame(l,'ltc-1').state;
  s.dailyReview=true;
  assert.ok(!stargazing(s));
  const pair=legalPairs(s.board).find(p=>!fitsStroke(s.board,p,strokeAt(s,2)))!;
  assert.ok(pair);
  s.thread=2;
  weave(s,{kind:'matched',...pair});
  assert.ok((s.thread??0)<2);
  const v=createGame(getLevel(travelId(143))!,'ltc-1').state;
  const sky={lights:3,stops:[]};
  v.dailyReview=true;beginSky(v,143,sky);assert.ok(stargazing(v));
  const miss=legalPairs(v.board).find(p=>!fitsStroke(v.board,p,strokeAt(v,2)))!;
  assert.ok(miss);
  v.thread=2;weave(v,{kind:'matched',...miss});
  assert.equal(v.thread,2);
  v.phase='won';assert.equal(nextSky(sky,143,v),sky);
  const retry=createGame(getLevel(travelId(143))!,'ltc-2').state;
  retry.dailyReview=true;beginSky(retry,143,sky);assert.equal(retry.thread,undefined);
});

test('千关后才可跨天续画，自动消牌与失败不计星，同幅不可重复同一关',()=>{
  let sky:Sky|undefined;
  const p=freshProgress();
  p.sequence=1000;Object.assign(p.growth,{cleared:72,journeyCleared:68,voyage:860});
  for(let n=1;n<=1000;n++)p.records[travelId(n)]={score:100,clears:1,stars:2,lastRunId:'ltc-'+n};
  for(let k=0;k<7;k++){
    const n=145+k,l=getLevel(travelId(n))!,s=createGame(l,'ltc-1001').state;
    beginSky(s,n,sky);assert.equal(s.motif,undefined);
    s.dailyReview=true;beginSky(s,n,sky);
    assert.equal(s.motif,skyMotif(sky));
    weave(s,{kind:'selected'});assert.equal(s.thread,undefined);
    s.thread=4;assert.equal(nextSky(sky,n,s),sky);
    s.phase='won';sky=nextSky(sky,n,s)!;
    assert.equal(nextSky(sky,n,s),sky);assert.equal(sky.lights,k+1);
    assert.equal(sky.stops.length,(k+1)%3);
    delete s.motif;beginSky(s,n,sky);assert.equal(s.motif===undefined,(k+1)%3!==0);
    const copy=loadProgress({read:()=>JSON.stringify({...p,sky})});
    assert.ok(copy.ok);assert.deepEqual(copy.progress.sky,sky);
  }
  assert.ok(!validSky({lights:2,stops:[145,145]}));
  assert.ok(!validSky({lights:1,stops:[200]}));
  assert.ok(!loadProgress({read:()=>JSON.stringify({...freshProgress(),sky})}).ok);
});
