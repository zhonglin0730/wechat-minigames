import test from 'node:test';
import assert from 'node:assert/strict';
import {beforePaceJourney} from '../src/content/journey-levels.ts';
import {beforePaceLevels,campaignLevels,getLevel,journeyLevels} from '../src/content/levels.ts';
import {hasLegalPair,legalPairs,removePair,solve,verifyWitness} from '../src/core/board.ts';
import {COMBO_WINDOW_MS,createGame,stars} from '../src/core/game.ts';
import {CONTENT_SIGNATURE,freshProgress,levelForRun,loadProgress,saveProgress} from '../src/platform/store.ts';
import {dashSound,matchPitch,paperNote,rushNotes} from '../src/platform/paper-sound.ts';
import {watchLight} from '../src/render/room-life.ts';
import {companionGoal} from '../src/core/friends.ts';
import {profile} from '../src/core/orange.ts';
import {comboTier,revealTier} from '../src/core/tempo.ts';
import {blink} from '../src/render/eyelids.ts';
import {coverIdle} from '../src/render/cover-idle.ts';
import {threadPoint} from '../src/render/match-feel.ts';
import {faceColumn} from '../src/render/paint.ts';
import {nextMilestone} from '../src/render/milestone.ts';
import {sealCorner} from '../src/render/reveal.ts';

test('八只猫都能看见光点，减少动态时保持原位，碰爪和进阶只预告真实门槛',()=>{
  for(const id of [0,1,2,3,4,5,6,7] as const){
    const ms=3460+id*135;
    assert.ok(watchLight(id,ms,false)!.lean>0);
    assert.equal(watchLight(id,ms,true),undefined);
    assert.equal(watchLight(id,ms-1800,false),undefined);
  }
  const b=profile({records:{}},0);
  assert.equal(companionGoal(b),'差20点 · 回家碰爪');
  assert.equal(companionGoal({...b,tier:8,skill:12,full:12}),'进阶 · 专长差3关');
  assert.equal(companionGoal({...b,tier:9,skill:20,full:23,evolved:true,left:0,boards:90}),'毕业 · 必杀差1关');
  assert.equal(companionGoal({...b,tier:9,ready:true}),'可参加毕业试炼');
});

test('纸片展开、终结、星星和落印各有独立音色，同类复用缓存且音量留有余地',()=>{
  const samples:Float32Array[]=[],rates:number[]=[];
  const context={createBuffer(_n:number,length:number){
    const sample=new Float32Array(length);samples.push(sample);
    return {getChannelData:()=>sample};
  },createBufferSource(){return {playbackRate:{value:1},connect(){},start(){rates.push(this.playbackRate.value);}};}} as unknown as AudioContext;
  for(const key of ['unfold','finisher','win','star','seal']){
    for(const n of [0,1,2])assert.equal(dashSound(context,key,key==='win'?0:n),key!=='unfold');
  }
  assert.equal(samples.length,5);
  assert.equal(new Set(samples.map(data=>data[200])).size,5);
  for(const data of samples){
    const peak=Math.max(...data.map(Math.abs));
    assert.ok(peak>.04&&peak<.4);
  }
  assert.ok(rates[9]<rates[10]&&rates[10]<rates[11]);
  for(let i=0;i<2;i++)assert.equal(dashSound(context,'finisher',3),true);
  assert.equal(samples.length,6);
  assert.ok(rates.at(-1)!>rates[5]);
  const echo=samples[5];
  assert.ok(echo.length>samples[1].length);
  assert.ok(echo.every(v=>Number.isFinite(v)&&Math.abs(v)<.4));
  assert.ok(echo.slice(4000,4700).some(v=>Math.abs(v)>.11));
});

test('第 7 关同一只小橘可以揭两张或四张，两个开局都可解，读档保留最高揭牌数',()=>{
  const l=getLevel('7')!;
  for(const [b,count] of [[12,2],[40,4]]){
    const g=createGame(l,'ltc-1');
    assert.equal(g.state.board.cells[39],0);
    g.select(39,true);
    const move=g.select(b,true);
    assert.equal(move.revealed?.length,count);
    assert.equal(g.state.score,100);
    assert.equal(g.state.paw,undefined);
    const again=createGame(l,'ltc-1',g.snapshot());
    assert.equal(again.state.peakReveal,count);
    assert.equal(solve(again.state.board,5000).status,'solved');
  }
});

test('第 11 关拆盖不等于叫醒，两条起手能分别先叫醒不同的猫，旧档按原盘继续',()=>{
  const l=getLevel('11')!;
  for(const [a,b,target,mate,bit] of [[54,57,27,56,1],[30,58,34,15,2]]){
    const g=createGame(l,'ltc-1');
    g.select(a);const cover=g.select(b);
    assert.ok(cover.revealed?.includes(target));
    assert.equal(g.state.goalMask,undefined);
    g.select(target);assert.equal(g.select(mate).goalAdvanced,true);
    assert.equal(g.state.goalMask,bit);
    g.pause();
    const old=g.snapshot();delete old.goalMask;
    const restored=createGame(l,'ltc-1',old);
    assert.equal(restored.state.goalMask,bit);
    assert.deepEqual(restored.state.board,old.board);
    assert.equal(restored.state.remainingMs,old.remainingMs);
    assert.equal(solve(restored.state.board,5000).status,'solved');
  }
});

test('五档连击与四档揭牌共用音画分界，胜利乐句独立',()=>{
  assert.deepEqual([1,4,5,9,10,19,20,29,30,100].map(comboTier),[0,0,1,1,2,2,3,3,4,4]);
  assert.deepEqual([1,2,3,4,5,7,8].map(revealTier),[0,0,1,1,2,2,3]);
  assert.deepEqual([1,5,10,20,30].map(n=>rushNotes('snap',n)!.length),[1,2,2,3,4]);
  assert.deepEqual([3,5,8].map(n=>rushNotes('unfold',n)!.length),[3,4,5]);
  assert.equal(rushNotes('win',1)!.length,7);
});

test('金线按实际距离拐弯，能沿边框经过零长段并停在末端',()=>{
  const path=[{x:10,y:20},{x:10,y:20},{x:-5,y:20},{x:-5,y:60},{x:15,y:60},{x:15,y:60}];
  assert.deepEqual(threadPoint(path,0),{x:10,y:20,next:2});
  assert.deepEqual(threadPoint(path,15),{x:-5,y:20,next:2});
  assert.deepEqual(threadPoint(path,35),{x:-5,y:40,next:3});
  assert.deepEqual(threadPoint(path,65),{x:5,y:60,next:4});
  assert.deepEqual(threadPoint(path,76),{x:15,y:60,next:6});
  assert.deepEqual(threadPoint(path.slice(0,2),0),{x:10,y:20,next:2});
});
test('底层、浮层及其受压状态取不同烘焙列，选中只取最后一列',()=>{
  assert.deepEqual([false,true].flatMap(open=>[0,2].map(z=>faceColumn(z,open,false))),[0,1,2,3]);
  for(const z of [0,1,3])assert.equal(faceColumn(z,true,true),4);
});
test('首页预告跟随主线，保留提前拥有的猫，区分到家与寻访，重玩不承诺奖励',()=>{
  const preview=(n:number)=>nextMilestone(n,n-1,n<=20?[0]:[0,1]);
  assert.deepEqual(preview(1),{at:3,prop:0,label:'格纹窗帘',when:'再过 3 关'});
  assert.equal(preview(9)?.label,'藤编睡篮');
  assert.equal(preview(12)?.when,'这关过后');
  assert.equal(preview(19)?.label,'花花到家');
  assert.equal(nextMilestone(19,18,[0,1])?.at,21);
  assert.equal(preview(40)?.label,'可寻访墨墨');
  assert.equal(preview(60)?.label,'可寻访阿狸');
  assert.equal(preview(72)?.label,'纸灯串');
  assert.equal(preview(73)?.label,'月下窗影');
  assert.equal(preview(83)?.label,'阳光窗台合影');
  assert.equal(preview(140)?.label,'可寻访糯糯');
  assert.equal(nextMilestone(12,20,[0,1]),undefined);
  assert.equal(nextMilestone(139,140,[0,1]),undefined);
  for(let n=1;n<=140;n++){
    const item=preview(n)!;
    assert.ok(item.at>=n&&item.at<=Math.min(n+5,140));
    assert.ok(item.label.length<=6);
  }
});

test('首页八猫耳朵会回位，只有小橘在打哈欠时闭眼张口',()=>{
  for(const id of [0,1,2,3,4,5,6,7] as const){
    assert.ok(Object.values(coverIdle(id,0)).every(value=>value===0));
    assert.ok(Math.abs(coverIdle(id,845+id*116).ear)>.1);
    assert.ok(coverIdle(id,1290+id*116).ear===0);
    if(id)assert.equal(coverIdle(id,5130).jaw,0);
  }
  assert.ok(coverIdle(0,1250).tail>0&&coverIdle(0,2120).tail<0);
  const peak=coverIdle(0,5130);
  assert.equal(peak.lid,1);assert.equal(peak.jaw,1);
  assert.equal(coverIdle(0,6000).jaw,0);
});

test('八猫闭眼后会睁开，花花与点点连眨，进篮后延长闭眼时间',()=>{
  for(const id of [0,1,2,3,4,5,6,7] as const){
    let count=0,open=true;
    for(let ms=0;ms<4500;ms+=10){
      const lid=blink(id,ms);
      assert.ok(lid>=0&&lid<=1);
      if(lid===1&&open){count++;open=false;}
      if(lid===0)open=true;
    }
    assert.ok(open);assert.equal(count,id===1||id===5?2:1);
    assert.equal(blink(id,3500,true),1);
    assert.equal(blink(id,0),0);
  }
});

test('new timers fit four to six minutes, and paired swaps keep published geometry, goals and a clear witness',()=>{
  for(const old of [...beforePaceLevels,...beforePaceJourney]){
    const level=getLevel(old.id)!;
    const stage=level.stages[0],prior=old.stages[0];
    if(level.number<=3)assert.equal(level.timeLimitMs,null);
    else assert.ok(level.timeLimitMs!>=240000&&level.timeLimitMs!<=360000,old.id);
    if(level.number>=24)assert.equal(level.timeLimitMs,old.timeLimitMs);
    assert.deepEqual(stage.board.layout,prior.board.layout);
    assert.deepEqual(stage.board.cells.map(c=>c===null),prior.board.cells.map(c=>c===null));
    assert.deepEqual(stage.board.cells.slice().sort(),prior.board.cells.slice().sort());
    assert.deepEqual(stage.goal,prior.goal);
    for(const id of stage.goal?.tiles??[])assert.equal(stage.board.cells[id],prior.board.cells[id]);
    assert.ok(verifyWitness(stage.board,stage.witness));
  }
});

test('f242138e saves on all 140 boards keep their cards, active timer, score and hints through a second load',()=>{
  for(const old of [...beforePaceLevels,...beforePaceJourney]){
    const g=createGame(old,'ltc-8');
    for(const [a,b] of old.stages[0].witness.slice(0,2)){g.select(a);g.select(b);}
    g.advance(3111);g.hint();g.pause();
    const saved={...freshProgress(),sequence:8,contentSignature:'f242138e',active:g.snapshot()};
    saved.growth.cleared=72;saved.growth.journeyCleared=68;
    let raw=JSON.stringify(saved);
    const port={read:()=>raw,write:(v:string)=>{raw=v;}};
    const result=loadProgress(port);
    assert.ok(result.ok,old.id);
    assert.equal(result.progress.contentSignature,CONTENT_SIGNATURE);
    const active=result.progress.active!;
    const {originalClock,...rest}=active;
    assert.deepEqual(rest,saved.active);
    assert.equal(!!originalClock,old.timeLimitMs!==getLevel(old.id)!.timeLimitMs);
    assert.equal(levelForRun(active)!.timeLimitMs,old.timeLimitMs);
    assert.ok(saveProgress(port,result.progress));
    assert.deepEqual(loadProgress(port),result);
  }
});

test('an old four-minute upgrade does not grant new seconds or demote a three-star result',()=>{
  const old=beforePaceLevels[3];
  const original=createGame(old,'ltc-1');
  original.advance(old.timeLimitMs!*.79);
  const raw=JSON.stringify({...freshProgress(),sequence:1,contentSignature:'f242138e',active:original.snapshot()});
  const loaded=loadProgress({read:()=>raw,write(){}});
  assert.ok(loaded.ok);
  const s=loaded.progress.active!,level=levelForRun(s)!;
  const g=createGame(level,s.runId,s);
  for(const [a,b] of old.stages[0].witness){g.select(a);g.select(b);}
  assert.equal(stars(level,g.state),3);
  assert.equal(createGame(getLevel('4')!,'ltc-2').state.remainingMs,240000);
});

test('第 2 关同一张墨墨换个配对，揭开四张或八张，后者能沿上沿连新露出的小橘',()=>{
  const level=getLevel('2')!;
  for(const partner of [5,19]){
    const game=createGame(level,'ltc-1');
    game.select(18);
    const first=game.select(partner);
    assert.equal(first.kind,'matched');
    assert.equal(first.cat,2);
    assert.equal(first.shuffled,false);
    assert.equal(first.revealed.length,partner===5?4:8);
    const next=legalPairs(game.state.board).find(p=>p.a===0&&p.b===2);
    assert.equal(!!next,partner===19);
    if(next){
      assert.equal(next.path.turns,2);
      assert.ok(next.path.points.some(p=>p.row<0));
      game.select(0);
      assert.equal(game.select(2).kind,'matched');
    }
    const board=game.snapshot().board;
    const result=solve(board);
    assert.equal(result.status,'solved');
    assert.ok(verifyWitness(board,result.moves));
  }
});

test('the short-path strategy never needs two consecutive forced shuffles',()=>{
  let previous=false,affected=0;
  for(const l of [...campaignLevels,...journeyLevels]){
    const board={...l.stages[0].board,cells:l.stages[0].board.cells.slice()};
    let dead=false;
    for(let i=0;i<l.stages[0].witness.length;i++){
      const [p]=legalPairs(board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      assert.equal(hasLegalPair(board),!!p);
      if(!p){dead=true;break;}
      removePair(board,p.a,p.b);
    }
    if(dead)affected++;
    assert.ok(!(dead&&previous),'consecutive stalls at '+l.number);
    previous=dead;
  }
  assert.ok(affected<=14,'short-route reshuffles: '+affected);
});

test('角标放在实际露出的牌角，全压住才隐藏，拆开盖牌后能重新出现',()=>{
  for(const l of [...campaignLevels,...journeyLevels]){
    const {board,goal,bellCat,witness}=l.stages[0];
    if(!goal&&bellCat===undefined)continue;
    const ids=goal?.tiles??board.cells.flatMap((v,i)=>v===bellCat?[i]:[]);
    const b={...board,cells:board.cells.slice()},layout=b.layout!;
    for(const [a,d] of witness){
      for(const i of ids){
        if(b.cells[i]===null)continue;
        const t=layout[i],seal=sealCorner(b,i);
        const open=[0,1,2,3].filter(j=>{
          const left=t.x+(j%2)*.5,top=t.y+Math.floor(j/2)*.5;
          return !layout.some((q,index)=>b.cells[index]!==null&&q.z>t.z&&q.x<left+.5&&q.x+1>left&&q.y<top+.5&&q.y+1>top);
        });
        if(seal)assert.ok(open.includes(seal.y*2+seal.x),l.id+' #'+i);
        else assert.equal(open.length,0,l.id+' #'+i);
      }
      removePair(b,a,d);
    }
  }
});

test('a hint works towards the stars, then checks the last five pairs for a complete continuation',()=>{
  const level=getLevel('67')!,stage=level.stages[0];
  const g=createGame(level,'ltc-1'),hint=g.hint();
  assert.ok(stage.goal!.tiles.includes(hint.a!)||stage.goal!.tiles.includes(hint.b!));
  const end=createGame(level,'ltc-2');
  for(const [a,b] of stage.witness.slice(0,-5)){end.select(a);end.select(b);}
  const trap=end.snapshot().board;
  removePair(trap,41,56);
  assert.ok(legalPairs(trap).length>0);assert.equal(solve(trap).status,'unsolvable');
  for(const start of [41,56]){
    const guided=createGame(level,end.state.runId,end.snapshot());
    guided.select(start);
    const hint=guided.hint();
    assert.equal(guided.state.selected,start);
    assert.deepEqual([hint.a,hint.b],[start,73]);
    assert.equal(guided.select(73).kind,'matched');
    assert.equal(solve(guided.state.board).status,'solved');
  }
  const p=end.hint();
  end.select(p.a!);assert.ok(!end.select(p.b!).shuffled);
  assert.equal(solve(end.state.board).status,'solved');
});

test('the sixth note follows the score window, and an expired combo vanishes before the next tap',()=>{
  const level=getLevel('4')!;
  for(let trial=0;trial<10;trial++){
    const g=createGame(level,'ltc-'+trial);
    for(const [i,[a,b]] of level.stages[0].witness.slice(0,6).entries()){
      g.advance(35);
      g.select(a);g.select(b);assert.equal(g.state.combo,i+1);
    }
    g.advance(COMBO_WINDOW_MS);
    assert.equal(g.state.combo,6);g.advance(1);
    assert.equal(g.state.combo,0);assert.equal(g.state.score,2100);
  }
  const samples=new Float32Array(4000);
  const audio={createBuffer:()=>({getChannelData:()=>samples})} as unknown as AudioContext;
  for(let i=1;i<=6;i++){
    if(i>1)assert.ok(matchPitch(i)>matchPitch(i-1));
    paperNote(audio,matchPitch(i));
    assert.ok(samples.some(v=>Math.abs(v)>.02));
    assert.ok(samples.every(v=>Math.abs(v)<.12));
    assert.ok(samples.slice(-300).every(v=>Math.abs(v)<.001));
  }
});
