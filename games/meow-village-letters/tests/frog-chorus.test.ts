import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceFrogChorus, createFrogChorus, showEarlyFrogHint, startFrogChorus, tapFrogBeat } from '../src/core/frog-chorus.ts';

test('等玩家开唱；两声蛙叫各触发一次，第二声的水纹一拍后恰好到边', () => {
  const s = createFrogChorus();
  advanceFrogChorus(s,4);
  assert.equal(s.cueSerial,0);
  assert.equal(tapFrogBeat(s),null);
  startFrogChorus(s);
  advanceFrogChorus(s,s.targetTime-2*s.beat);
  assert.deepEqual([s.lastCall,s.cueSerial,s.ripple],[1,1,0]);
  advanceFrogChorus(s,0.02);
  assert.equal(s.cueSerial,1);
  advanceFrogChorus(s,s.beat-0.02);
  assert.deepEqual([s.lastCall,s.cueSerial],[2,2]);
  advanceFrogChorus(s,s.beat/2);
  assert.ok(Math.abs(s.ripple-0.5)<1e-8);
  advanceFrogChorus(s,s.beat/2);
  assert.ok(Math.abs(s.ripple-1)<1e-8);
  assert.equal(tapFrogBeat(s),'perfect');
  assert.equal(s.phase,'feedback');
});

test('每个判定边界用实时时间裁定，重按同一拍只能留下一个结果', () => {
  const cases = [
    [-0.181,null],[-0.18,'early'],[-0.071,'early'],[-0.07,'perfect'],
    [0.07,'perfect'],[0.071,'late'],[0.18,'late'],[0.181,null],
  ] as const;
  for (const [offset,expected] of cases) {
    const s = createFrogChorus();
    startFrogChorus(s);
    advanceFrogChorus(s,s.targetTime+offset);
    assert.equal(tapFrogBeat(s),expected);
    assert.equal(tapFrogBeat(s),null);
    assert.equal(s.phraseResults.length,expected ? 1 : 0);
    assert.equal(s.phrase,0);
  }
});

test('过早连点、漏掉数遍都留在第一句；下次听清后能接上三句', () => {
  const s = createFrogChorus();
  startFrogChorus(s);
  for (let i = 0; i < 50; i++) {
    assert.equal(tapFrogBeat(s),null);
    assert.equal(s.lastTapTime,s.time);
    advanceFrogChorus(s,0.02);
  }
  advanceFrogChorus(s,7.2);
  assert.equal(s.attempt,4);
  assert.equal(s.phrase,0);
  assert.equal(s.cueSerial,6);
  const tempos = new Set();
  for (const [i,offset] of [-0.12,0.01,0.12].entries()) {
    tempos.add(s.beat);
    advanceFrogChorus(s,s.targetTime-s.time+offset);
    tapFrogBeat(s);
    assert.equal(s.phrase,i);
    assert.equal(s.phase,'feedback');
    advanceFrogChorus(s,0.30);
    assert.ok(Math.abs(s.feedbackTime-0.30)<1e-8);
    advanceFrogChorus(s,0.42);
  }
  assert.equal(tempos.size,3);
  assert.equal(s.phase,'done');
  assert.equal(s.cueSerial,12);
  advanceFrogChorus(s,100);
  startFrogChorus(s);
  assert.equal(tapFrogBeat(s),null);
  assert.deepEqual(s.phraseResults,['early','perfect','late']);
});

test('窗外早拍只轻提示，提示会退去，同一句仍能正好接拍', () => {
  const s=createFrogChorus();
  startFrogChorus(s);
  assert.equal(showEarlyFrogHint(s),false);
  tapFrogBeat(s);
  assert.equal(showEarlyFrogHint(s),true);
  advanceFrogChorus(s,.86);
  assert.equal(showEarlyFrogHint(s),false);
  advanceFrogChorus(s,s.targetTime-s.time-.181);
  assert.equal(tapFrogBeat(s),null);
  assert.equal(showEarlyFrogHint(s),true);
  assert.deepEqual([s.phase,s.phrase,s.attempt,s.phraseResults],['playing',0,1,[]]);
  advanceFrogChorus(s,.181);
  assert.equal(tapFrogBeat(s),'perfect');
  assert.equal(showEarlyFrogHint(s),false);
});

test('同样的时间，无论逐帧、长帧或跨重听边界推进，静音凭水纹均可接拍', () => {
  for (const fps of [20,30,60,120]) {
    const s = createFrogChorus();
    const long = createFrogChorus();
    startFrogChorus(s);
    startFrogChorus(long);
    advanceFrogChorus(long,11);
    for (let i = 0; i < 11*fps; i++) advanceFrogChorus(s,1/fps);
    assert.deepEqual([s.attempt,s.cueSerial,s.lastCall],[long.attempt,long.cueSerial,long.lastCall]);
    assert.ok(Math.abs(s.time-long.time)<1e-8);
    for (let i = 0; i < 15*fps; i++) {
      advanceFrogChorus(s,1/fps);
      if (s.phase === 'playing' && s.ripple >= 0.999999) tapFrogBeat(s);
    }
    assert.deepEqual(s.phraseResults,['perfect','perfect','perfect']);
    assert.equal(s.phase,'done');
  }
});
