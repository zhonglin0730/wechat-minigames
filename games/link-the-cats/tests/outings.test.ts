import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {travelId,lastStop,stationCount,stampAt} from '../src/core/itinerary.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {outingAt,outingSteps,twinTarget,hideLimit,hidingCat} from '../src/core/outings.ts';
import {landmarkAt} from '../src/core/landmark.ts';
import {postalRoute} from '../src/core/post.ts';
import {pawTask} from '../src/core/paw.ts';
import type {CatId,LegalPair,LevelDefinition,RunState} from '../src/core/types.ts';
import {outingHint,outingResult,relayPartner} from '../src/render/outings.ts';
import {validateRun} from '../src/platform/store.ts';

const level=(n:number)=>getLevel(travelId(n))!;
// One-move lookahead on a copy. The gameplay and its hint button don't use this.
function value(l:LevelDefinition,s:RunState,p:LegalPair){
  const g=createGame(l,s.runId,s);
  g.select(p.a);
  const hit=g.select(p.b);
  return (g.state.outing??0)*10+(hit.revealed?.length??0)*.1-
    Number(outingAt(l.number)===1&&s.outing===1&&g.state.outingCat!==s.outingCat);
}
function play(n:number,target:boolean,pace:number){
  const l=level(n),g=createGame(l,'ltc-1'),s=g.state,k=outingAt(n);
  const rush=pace>0,random=randomFrom(1327+n*71);
  s.companionAtStart=0;
  let hands=0;
  while(s.phase!=='won'&&hands<55){
    if(s.phase==='reshuffling')g.advance(510);
    if(rush){
      let left=target?pace:Math.round(pace*(.65+random()*.7));
      while(left>0&&s.phase==='playing'){
        const dt=target?Math.min(200,left):(s.rush?.until??0)>s.elapsedMs?Math.min(160,left):left;
        g.advance(dt);left-=dt;g.assist(0);
      }
    }
    const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    const casualIndex=rush&&!target?Math.floor(random()**2*Math.min(5,pairs.length)):0;
    const p=target&&s.outing!==outingSteps[k]?
      pairs.map(p=>({p,v:value(l,s,p)})).sort((a,b)=>b.v-a.v)[0]?.p:pairs[casualIndex];
    assert.ok(p,'第 '+n+' 关无可选配对');
    g.select(p.a,rush,0);
    const hit=g.select(p.b,rush,0,false,rush,false);
    assert.equal(hit.kind,'matched');
    hands++;
    if(hands===4)validateRun(g.snapshot());
  }
  assert.equal(s.phase,'won');
  assert.equal(s.matchCount,l.stages[0].witness.length);
  assert.equal(s.matchCount,hands+(s.rush?.total??0));
  assert.ok(hands>=s.matchCount*.75);
  validateRun(g.snapshot());
  return s;
}
test('43 站各一盘自由挑战，不挤占旧目标，纯手消和每四秒一手带猫都能完成',()=>{
  let count=0;
  const missed=new Set<number>();
  for(let n=1;n<=lastStop;n++){
    const k=outingAt(n);if(!k)continue;
    count++;
    assert.ok(n>=141&&!stampAt(n)&&!postalRoute(n)&&!landmarkAt(n)&&!pawTask(level(n))&&!level(n).stages[0].goal);
    for(const pace of [0,4000]){
      const s=play(n,true,pace);
      assert.equal(s.outing,outingSteps[k],'第 '+n+' 关，间隔 '+pace);
      assert.doesNotMatch(outingResult(n,s)!,/下次/);
    }
    const casual=play(n,false,0);
    if(casual.outing!==outingSteps[k]){
      missed.add(k);
      assert.match(outingResult(n,casual)!,/下次/);
    }
  }
  assert.equal(count,stationCount);
  assert.equal(missed.size,4);
});
test('两档偏好短线的固定样本都能清盘，顺手完成远行挑战的少于一半',()=>{
  for(const pace of [4800,6000]){
    let done=0;
    for(let n=1;n<=lastStop;n++){
      const kind=outingAt(n);if(!kind)continue;
      if(play(n,false,pace).outing===outingSteps[kind])done++;
    }
    assert.ok(done<stationCount/2,pace+' 毫秒档顺手完成 '+done+' 盘');
  }
});
test('146 左边连走双生猫，提示与暂停不代做，剩余同款消失后取消过期目标',()=>{
  const l=level(146),g=createGame(l,'ltc-1');
  // The original opening had two right-side twins, but neither was playable.
  g.select(74);g.select(88);
  assert.equal(g.state.outing,undefined);
  g.select(80);g.select(89);
  g.select(65);g.select(75);
  const cat=twinTarget(g.state);
  assert.notEqual(cat,undefined);
  g.hint();g.pause();
  const snap=g.snapshot(),restored=createGame(l,snap.runId,validateRun(snap));
  restored.resume();
  assert.equal(twinTarget(restored.state),cat);
  assert.match(outingHint(146,restored.state)!,/右半边/);
  restored.select(57);restored.select(58);
  assert.equal(restored.state.outing,undefined);
  restored.select(54);restored.select(83);
  assert.notEqual(restored.state.outing,2,'隔一手再连同款不能算连续两手');
  const follow=createGame(l,snap.runId,validateRun(snap));
  follow.resume();follow.select(54);follow.select(83);
  assert.equal(follow.state.outing,2,'暂停和提示不影响连续手消');
  const used=restored.state;
  used.board.cells=used.board.cells.map(c=>c===cat?null:c);
  assert.equal(twinTarget(used),undefined);
  assert.match(outingHint(146,used)!,/先连左/);
  assert.equal(twinTarget(snap),cat);
  for(const patch of [{outing:3},{outingTime:1},{outingCat:8},{hideTries:1}]){
    assert.throws(()=>validateRun({...snap,...patch}));
  }
});
test('毛线每手要在指定半盘揭至少两张，躲猫猫只认拐弯连同款',()=>{
  const yarn=createGame(level(166),'ltc-1');
  yarn.select(80);
  const opened=yarn.select(89).revealed!;
  const board=yarn.state.board;
  assert.equal(opened.filter(i=>board.layout![i].y+.5<board.rows/2).length,1);
  assert.equal(yarn.state.outing,undefined);
  assert.match(outingHint(166,yarn.state)!,/至少 2 张/);
  const hide=createGame(level(186),'ltc-1');
  for(const [a,b] of [[5,78],[79,82]]){hide.select(a);hide.select(b);}
  assert.equal(hide.state.outing,1);
  const target=hidingCat(186,hide.state);
  hide.select(75);const hit=hide.select(83);
  assert.equal(hit.cat,target);
  assert.equal(hit.path!.turns,0);
  assert.equal(hide.state.outing,1);
  assert.equal(hide.state.hideTries,3);
  assert.match(outingHint(186,hide.state)!,/拐弯/);
});
test('606 双猫接力第三手横连重启，竖连传星，两个选择照常消牌',()=>{
  const l=level(606),g=createGame(l,'ltc-1');
  for(const [a,b] of [[81,82],[74,83]]){g.select(a);g.select(b);}
  assert.equal(g.state.outing,2);
  assert.match(outingHint(606,g.state)!,/竖/);
  for(const [a,b,progress] of [[60,61,1],[79,85,3]]){
    const route=createGame(l,'ltc-1',g.snapshot());
    route.select(a);const hit=route.select(b);
    assert.equal(hit.path!.turns,0);
    assert.equal(route.state.matchCount,3);
    assert.equal(route.state.outing,progress);
  }
});
test('旧档不补发旅行事件，初遇、再访和同站其它关均不启用',()=>{
  for(const n of [6,86,126,145,146,206]){
    const l=level(n),g=createGame(l,'ltc-1');
    const [a,b]=l.stages[0].witness[0];g.select(a);g.select(b);
    const old=g.snapshot();delete old.outing;delete old.outingTime;delete old.outingCat;
    const restored=createGame(l,old.runId,validateRun(old));
    assert.deepEqual(restored.state.board,old.board);
    assert.equal(restored.state.outing,undefined);
    if(!outingAt(n)){
      assert.equal(outingHint(n,old),undefined);
      assert.throws(()=>validateRun({...old,outing:1,outingTime:0,outingCat:0}));
    }
  }
});
test('186 躲猫猫只消耗手消次数，206 双猫接力只邀请已到家且不重复的伙伴',()=>{
  const g=createGame(level(186),'ltc-1');
  g.select(74);g.select(87);
  const snap=g.snapshot();
  assert.equal(snap.hideTries,1);
  assert.throws(()=>validateRun({...snap,hideTries:hideLimit+1}));
  assert.equal(outingHint(186,{...snap,hideTries:hideLimit}),undefined);
  assert.equal(relayPartner(206,0,[0]),undefined);
  const owned=[0,1,3,7] as CatId[];
  for(const lead of owned){
    for(let n=206;n<=lastStop;n+=80){
      const guest=relayPartner(n,lead,owned);
      assert.ok(guest!==undefined&&owned.includes(guest)&&lead!==guest);
    }
  }
});
