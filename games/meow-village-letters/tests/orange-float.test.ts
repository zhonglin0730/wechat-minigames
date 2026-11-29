import assert from 'node:assert/strict';
import test from 'node:test';
import { ORANGE_POOL, createOrangeFloat, launchOrangeFloat, nudgeOrange, resetOrangeFloat,
  stepOrangeFloat, turnOrangeWood } from '../src/core/orange-float.ts';
import type { OrangeFloatState } from '../src/core/orange-float.ts';

function advance(s: OrangeFloatState, seconds: number, fps = 60) {
  for (let i = 0; i < Math.round(seconds * fps); i++) stepOrangeFloat(s, 1 / fps);
}

test('按钮放橘首帧沿木片方向滑出；手势放橘仍按手指方向起步', () => {
  const s = createOrangeFloat();
  launchOrangeFloat(s);
  assert.ok(s.vx > .3 && s.vy < -.3);
  advance(s,1/60);
  assert.ok(s.x - ORANGE_POOL.start.x > .005);
  advance(s,0.25);
  assert.ok(Math.hypot(s.x - ORANGE_POOL.start.x,s.y - ORANGE_POOL.start.y) > .08);
  resetOrangeFloat(s);
  launchOrangeFloat(s,-0.1,0.02);
  assert.ok(s.vx < 0 && s.vy > 0);
});

test('右上斜拨擦过第一片木板，越线即顺当前板向前进，全程不回吸找板心', () => {
  for (const correct of [true,false]) {
    const s = createOrangeFloat();
    s.woods = [correct,true];
    launchOrangeFloat(s,.25,-.04);
    advance(s,.25);
    nudgeOrange(s,.34,-.08);
    while (s.destination === 'first' && s.phaseTime < 4) stepOrangeFloat(s,1/120);
    const wood = ORANGE_POOL.woods[0];
    assert.ok(Math.hypot(s.x-wood.x,s.y-wood.y) > .07);
    assert.equal(s.destination,correct ? 'second' : 'whirlpool');
    const x = s.x;
    advance(s,.35);
    assert.ok(s.x > x + .025);
    advance(s,10);
    assert.equal(s.phase,correct ? 'caught' : 'whirlpool');
  }
});

test('四种板向逐一试放：每个开局均有解、无死局、最少转板数为错板数', () => {
  for (const first of [false,true]) for (const second of [false,true]) {
    const wins = [];
    for (let mask = 0; mask < 4; mask++) {
      const s = createOrangeFloat();
      s.woods = [first,second];
      if (mask & 1) turnOrangeWood(s,0);
      if (mask & 2) turnOrangeWood(s,1);
      launchOrangeFloat(s);
      advance(s,12);
      if (s.phase === 'caught') wins.push(mask);
      else assert.equal(s.phase,'whirlpool');
    }
    assert.deepEqual(wins,[(first ? 0 : 1) + (second ? 0 : 2)]);
  }
  assert.deepEqual(createOrangeFloat().woods,[true,false]);
});

test('免费捞回保留板向，重放后猫接住并把橘子拨回池中', () => {
  const s = createOrangeFloat();
  advance(s,3);
  assert.equal(s.phase,'ready');
  launchOrangeFloat(s);
  advance(s,10);
  assert.equal(s.phase,'whirlpool');
  const nearWhirl = Math.hypot(s.x - ORANGE_POOL.whirlpool.x,s.y - ORANGE_POOL.whirlpool.y);
  assert.ok(nearWhirl < 0.03);
  turnOrangeWood(s,1);
  resetOrangeFloat(s);
  assert.deepEqual([s.phase,s.x,s.y,s.woods],['ready',ORANGE_POOL.start.x,ORANGE_POOL.start.y,[true,true]]);
  launchOrangeFloat(s);
  for (let i = 0; i < 1200 && s.phase !== 'returning'; i++) stepOrangeFloat(s,1/120);
  assert.equal(s.phase,'returning');
  advance(s,0.6);
  assert.ok(s.x < ORANGE_POOL.cat.x && s.x > ORANGE_POOL.returnSpot.x);
  advance(s,2);
  assert.equal(s.phase,'caught');
  assert.ok(Math.hypot(s.x-ORANGE_POOL.returnSpot.x,s.y-ORANGE_POOL.returnSpot.y) < 1e-8);
});

test('轻拨松手立即滑行、受水阻回流，反复猛拨仍留在池内', () => {
  const s = createOrangeFloat();
  nudgeOrange(s,0.2,0);
  const initialSpeed = s.vx;
  advance(s,1/60);
  assert.equal(s.phase,'drifting');
  assert.ok(s.x > ORANGE_POOL.start.x + 0.005);
  assert.ok(s.vx < initialSpeed);
  for (let i = 0; i < 60; i++) {
    nudgeOrange(s,-1,1);
    stepOrangeFloat(s,1/30);
    assert.ok(s.x >= 0 && s.y <= 1);
    assert.ok(Math.hypot(s.vx,s.vy) <= 0.85);
  }
  turnOrangeWood(s,1);
  advance(s,15);
  assert.equal(s.phase,'caught');
});

test('入涡和接橘逐帧衔接，涡中有效轻拨保留位置与初速并可救到猫爪', () => {
  const s = createOrangeFloat();
  launchOrangeFloat(s);
  function stepWithoutJump() {
    const x = s.x, y = s.y;
    stepOrangeFloat(s,1/120);
    assert.ok(Math.hypot(s.x-x,s.y-y) < 0.008);
  }
  for (let i = 0; i < 1200; i++) stepWithoutJump();
  assert.equal(s.phase,'whirlpool');
  nudgeOrange(s,0.001,0);
  assert.equal(s.phase,'whirlpool');
  turnOrangeWood(s,1);
  const x = s.x, y = s.y, vy = s.vy;
  nudgeOrange(s,-0.03,-0.08);
  assert.deepEqual([s.x,s.y,s.phase,s.destination],[x,y,'drifting','second']);
  assert.ok(s.vy < vy - 0.20);
  for (let i = 0; i < 1200; i++) stepWithoutJump();
  assert.equal(s.phase,'caught');
});

test('20～120 帧以及帧间隔交替时，等时输入产生相同的漂流轨迹', () => {
  function play(fps: number, jitter = false) {
    const s = createOrangeFloat();
    launchOrangeFloat(s,0.03,0.02);
    const trace = [];
    for (let sec = 0; sec < 9; sec++) {
      if (sec === 1) turnOrangeWood(s,1);
      if (sec === 2) nudgeOrange(s,-0.03,0.02);
      for (let i = 0; i < fps; i++) stepOrangeFloat(s,(jitter ? (i % 2 ? 1.4 : 0.6) : 1) / fps);
      trace.push([s.x,s.y,s.phase]);
    }
    return trace;
  }
  const target = play(60);
  assert.equal(target.at(-1)![2],'caught');
  for (const fps of [20,30,60,120]) {
    assert.deepEqual(play(fps),target);
    assert.deepEqual(play(fps,true),target);
  }
});
