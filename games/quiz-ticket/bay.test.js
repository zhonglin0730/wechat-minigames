'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createBay, tiles, rewardAt, boostTo, walkPosition } = require('./bay');
const bank = require('./bay-questions');

const clone = s => JSON.parse(JSON.stringify(s));
const restore = game => createBay(clone(game.state), () => 0.42);
const press = (game, id) => assert.equal(game.act(id), true, game.state.phase + ' → ' + id);

function endPhase(game, next) {
  assert.equal(game.tick(game.state.ms), true);
  assert.equal(game.state.phase, next);
}

function roll(game) {
  press(game, 'roll');
  assert.equal(game.act('roll'), false);
  assert.equal(game.state.ms, 650);
  endPhase(game, 'choose');
}

function answer(game, right) {
  const s = game.state;
  assert.equal(s.phase, 'quiz');
  const {answer: correct, hidden} = s.question;
  const visible = [0, 1, 2, 3].filter(i => !hidden.includes(i));
  assert.equal(hidden.length, s.reward === 'half' ? 2 : 0);
  assert.equal(visible.length, 4 - hidden.length);
  assert.ok(visible.includes(correct));
  for (const i of hidden) {
    assert.equal(game.act('opt' + i), false);
    assert.equal(s.phase, 'quiz');
  }
  const slot = right ? correct : visible.find(i => i !== correct);
  press(game, 'opt' + slot);
  assert.equal(s.phase, 'feedback');
  assert.equal(s.picked, slot);
  assert.equal(s.ms, right ? 700 : 1600);
  assert.equal(game.act('opt' + slot), false);
}

function finishPaper(game, sequence, verdict) {
  const { reward } = game.state;
  for (const [i, bit] of Array.from(sequence).entries()) {
    assert.equal(game.state.ms, 8000);
    answer(game, bit === '1');
    assert.equal(game.state.results.length, i + 1);
    assert.equal(game.state.reward, reward);
    assert.equal(game.state.landing, null);
    endPhase(game, i + 1 === sequence.length ? verdict : 'quiz');
  }
}

test('三科短题有解析、四个不同选项，重新出卷优先未见题，答位随洗牌改变', () => {
  for (const subject of ['语文', '数学', '科学']) {
    const questions = bank[subject];
    assert.ok(questions.length >= 6);
    assert.equal(new Set(questions.map(q => q[0])).size, questions.length);
    for (const q of questions) {
      assert.equal(q.length, 6);
      assert.ok(q.every(t => typeof t === 'string' && t.trim()));
      assert.equal(new Set(q.slice(1, 5)).size, 4, q[0]);
    }
    const game = createBay(null, () => subject === '语文' ? 0 : 0.42);
    roll(game);
    const s = game.state;
    press(game, 'route' + s.routes.findIndex(r => r.subject === subject));
    const shown = [];
    for (let i = 0; i < questions.length * 2; i++) {
      const {text, options, answer: correct, hint} = s.question;
      const original = questions.find(q => q[0] === text);
      assert.equal(options[correct], original[1]);
      assert.equal(hint, original[5]);
      assert.notEqual(correct, 0);
      assert.ok(!shown.slice(-5).includes(text));
      shown.push(text);
      answer(game, false);
      if (i % 2) {
        endPhase(game, 'failed');
        press(game, 'retry');
      } else endPhase(game, 'quiz');
    }
    assert.equal(new Set(shown.slice(0, questions.length)).size, questions.length);
  }
});

const rotation = [
  {1: 'shoe', 5: 'lucky', 9: 'half'},
  {1: 'lucky', 5: 'half', 9: 'shoe'},
  {1: 'half', 5: 'shoe', 9: 'lucky'}
];

function checkMovement(game, before, to, dest, expectedReward) {
  const s = game.state;
  const steps = to - before.pos;
  assert.equal(s.landing, dest);
  assert.equal(s.ms, steps * 300 + 400 + (dest - to) * 120);
  assert.equal(walkPosition(s), before.pos);
  game.tick(steps * 300);
  assert.equal(walkPosition(s), to);
  if (dest > to) {
    game.tick(60);
    assert.equal(walkPosition(s), to + 0.5);
  }
  assert.equal(game.tick(s.ms - 1), false);
  assert.equal(walkPosition(s), dest);
  assert.equal(s.pos, before.pos);
  assert.equal(s.reward, before.reward);
  assert.equal(s.sprintSteps, before.sprintSteps);
  assert.deepEqual(s.stops, before.stops);
  assert.deepEqual(s.visits, before.visits);
  assert.equal(s.sail, before.sail);
  endPhase(game, dest === 12 ? 'finish' : 'ready');
  assert.equal(s.pos, dest);
  assert.equal(s.landing, null);
  assert.equal(s.sprintSteps, before.sprintSteps + dest - to);
  assert.equal(s.reward, expectedReward);
  assert.deepEqual(s.stops, [...before.stops, dest]);
  assert.equal(game.tick(1000), false);
  const visits = {...before.visits};
  if ([2, 6, 10].includes(dest)) visits[dest] = (visits[dest] ?? 0) + 1;
  assert.deepEqual(s.visits, visits);
  const sail = dest === 6 ? 'waiting' : dest === 10 && before.sail === 'waiting' ? 'chased' : before.sail;
  assert.equal(s.sail, sail);
}

// 通过真实过关取得每个起点的档。礼物仅由最终落点决定，所以每个格子只需展开一次。
for (const [trip, gifts] of rotation.entries()) {
  const count = [65, 67, 65][trip];
  test('第 ' + (trip + 1) + ' 趟穷举 ' + count + ' 条选路和六种胜负顺序，最短 4 轮，最长 12 轮，无死局', () => {
    const saves = [{...createBay().state, trip}];
    const shortest = [0], longest = [0];
    let choices = 0, deadEnds = 0;
    for (let pos = 0; pos < 12; ++pos) {
      const before = saves[pos], reward = gifts[pos] ?? null;
      assert.equal(before.pos, pos);
      assert.equal(before.reward, reward);
      assert.equal(rewardAt(before, pos), reward);
      const pairs = new Set();
      const destinations = new Set();
      for (const random of [0, 0.42, 0.99]) {
        const rolled = createBay(clone(before), () => random);
        roll(rolled);
        const {dice, routes} = rolled.state;
        if (pairs.has(dice.join())) continue;
        pairs.add(dice.join());
        assert.equal(routes.length, dice.length);
        assert.equal(new Set(routes.map(r => r.subject)).size, dice.length);
        assert.equal(rolled.act('route' + routes.length), false);
        if (pos === 4 && random === 0.42) {
          assert.deepEqual(routes, [
            { steps: 1, to: 5, subject: '数学' },
            { steps: 3, to: 7, subject: '科学' }
          ]);
        }
        for (const [i, route] of routes.entries()) {
          const {steps, to, subject} = route;
          assert.equal(to, Math.min(12, pos + dice[i]));
          assert.equal(to, pos + steps);
          if (to < 12) {
            const replacement = reward === 'lucky' && pos === 1 && dice[i] === 3;
            assert.equal(subject, replacement ? '数学' : tiles[to]);
          }
          const sprint = reward === 'shoe' ? Math.min(12, to + 3) : to;
          assert.equal(boostTo(rolled.state, route), sprint);
          for (const sequence of ['11', '011', '101', '00', '100', '010']) {
            const game = restore(rolled), s = game.state;
            press(game, 'route' + i);
            assert.equal(s.pos, pos);
            assert.deepEqual(s.target, route);
            assert.ok(bank[subject].some(q => q[0] === s.question.text));
            if (sequence.endsWith('0')) {
              finishPaper(game, sequence, 'failed');
              assert.equal(s.reward, reward);
              assert.equal(s.pos, pos);
              assert.deepEqual(s.stops, before.stops);
              assert.deepEqual(s.visits, before.visits);
              assert.equal(s.sail, before.sail);
              continue;
            }
            finishPaper(game, sequence, 'walking');
            // 011 虽然后两题连对，也只能走骰子的点数。
            const dest = sequence === '11' ? sprint : to;
            checkMovement(game, before, to, dest, gifts[dest] ?? null);
            if (!saves[dest]) saves[dest] = clone(s);
            destinations.add(dest);
            shortest[dest] = Math.min(shortest[dest] ?? Infinity, shortest[pos] + 1);
            longest[dest] = Math.max(longest[dest] ?? 0, longest[pos] + 1);
          }
          ++choices;
        }
      }
      if (!destinations.size) ++deadEnds;
      const expected = reward === 'lucky' ? ['1,2,3'] :
        pos === 1 || pos === 3 ? ['1,2', '2,3'] : ['1,2', '1,3', '2,3'];
      assert.deepEqual(pairs, new Set(expected));
    }
    assert.equal(choices, count);
    assert.equal(deadEnds, 0);
    assert.equal(shortest[12], 4);
    assert.equal(longest[12], 12);
    const done = createBay(saves[12]);
    assert.equal(done.act('roll'), false);
    const {history, visits, sail} = clone(done.state);
    press(done, 'again');
    assert.deepEqual(done.state, {...createBay().state, trip: trip + 1, history, visits,
      sail: sail === 'waiting' ? 'waiting' : null});
    assert.equal(rewardAt(done.state, 1), rotation[(trip + 1) % 3][1]);
  });
}

test('三处景点都能放弃三格走一格，第四趟冲过第 2 格到第 6 格，各处次数独立累计', () => {
  let draw;
  let game = createBay(null, () => draw);
  assert.deepEqual(game.state.visits, {});
  const shortStops = new Set();
  for (const [trip, path] of [
    [2, 5, 6, 9, 10, 12],
    [1, 2, 5, 6, 8, 10, 12],
    [2, 4, 6, 9, 10, 12],
    [1, 6, 8, 10, 12]
  ].entries()) {
    for (const dest of path) {
      const before = clone(game.state);
      // 两步或穿鞋冲五步时掷出 2、3，其余尽量掷出 1、3。
      draw = [2, 5].includes(dest - before.pos) ? 0.99 : 0.42;
      roll(game);
      const {routes} = game.state;
      const index = routes.findIndex(r => boostTo(game.state, r) === dest);
      assert.notEqual(index, -1, before.pos + ' → ' + dest);
      if (dest === before.pos + 1 && [2, 6, 10].includes(dest)) {
        assert.ok(routes.some(r => r.steps === 3));
        shortStops.add(dest);
      }
      press(game, 'route' + index);
      finishPaper(game, '11', 'walking');
      game = createBay(clone(game.state), () => draw);
      checkMovement(game, before, routes[index].to, dest, rewardAt(before, dest));
    }
    const n = trip + 1;
    const visits = trip < 3 ? {2: n, 6: n, 10: n} : {2: 3, 6: 4, 10: 4};
    assert.deepEqual(game.state.visits, visits);
    assert.equal(game.state.sail, 'chased');
    press(game, 'again');
    assert.equal(game.state.sail, null);
    assert.deepEqual(game.state.stops, []);
    assert.deepEqual(game.state.visits, visits);
  }
  assert.deepEqual(shortStops, new Set([2, 6, 10]));
});

test('升帆后错过鲸鱼湾可跨趟追船，追过后只路过风帆港不会再触发', () => {
  let game = createBay(null, () => 0.99);
  assert.equal(game.state.sail, null);
  for (const [path, expected] of [
    [[2, 4, 6, 8, 11, 12], 'waiting'],
    [[2, 4, 7, 10, 12], 'chased'],
    [[2, 4, 7, 10, 12], null]
  ]) {
    for (const dest of path) {
      const before = clone(game.state);
      roll(game);
      const index = game.state.routes.findIndex(r => r.to === dest);
      press(game, 'route' + index);
      if (dest === 10 && before.sail === 'waiting') {
        finishPaper(game, '00', 'failed');
        assert.equal(game.state.sail, 'waiting');
        press(game, 'retry');
      }
      finishPaper(game, '11', 'walking');
      checkMovement(game, before, dest, dest, null);
    }
    assert.equal(game.state.sail, expected);
    press(game, 'again');
    game = createBay(clone(game.state), () => 0.99);
    assert.equal(game.state.sail, expected === 'waiting' ? 'waiting' : null);
  }
});

test('旧档只按本趟已停过的景点恢复，途中读档不会提前或重复记录', () => {
  const game = createBay(null, () => 0.42);
  Object.assign(game.state, {pos: 9, stops: [1, 6, 9], reward: 'half', sprintSteps: 3});
  roll(game);
  press(game, 'route0');
  finishPaper(game, '11', 'walking');
  const old = clone(game.state);
  delete old.visits;
  delete old.sail;
  const resumed = restore(createBay(old));
  assert.deepEqual(resumed.state.visits, {6: 1});
  assert.equal(resumed.state.sail, 'waiting');
  endPhase(resumed, 'ready');
  assert.deepEqual(restore(resumed).state.visits, {6: 1, 10: 1});
  assert.equal(restore(resumed).state.sail, 'chased');
  const priorTrip = {...createBay().state, visits: {6: 1, 10: 1}};
  delete priorTrip.sail;
  assert.equal(createBay(priorTrip).state.sail, 'waiting');
});

test('抢答六种胜负顺序，第二次答对才允许移动，第二次答错可原路补考', () => {
  for (const sequence of ['11', '00', '101', '011', '100', '010']) {
    const game = createBay(null, () => 0.42);
    roll(game);
    press(game, 'route0');
    finishPaper(game, sequence, sequence.endsWith('1') ? 'walking' : 'failed');
    assert.equal(game.state.pos, 0);
    if (game.state.phase === 'failed') {
      const before = clone(game.state);
      press(game, 'retry');
      assert.deepEqual(game.state.results, []);
      assert.deepEqual(game.state.target, before.target);
      assert.notEqual(game.state.question.text, before.question.text);
    }
  }
});

test('连玩三趟，每趟拿齐三种奖励，冲刺中途读档只结一次，到校清空奖励', () => {
  let game = createBay(null, () => 0.42);
  const shown = new Set();
  for (const [trip, path] of [
    [1, 5, 8, 9, 12],
    [1, 4, 5, 8, 9, 12],
    [1, 3, 5, 9, 12]
  ].entries()) {
    const stops = [], picked = [];
    for (const dest of path) {
      roll(game);
      const before = game.state.reward;
      const route = game.state.routes.findIndex(r => boostTo(game.state, r) === dest);
      press(game, 'route' + route);
      for (const next of ['quiz','walking']) {
        const q = game.state.question;
        assert.ok(!shown.has(q.text), '跨趟重复出题 ' + q.text);
        shown.add(q.text);
        answer(game,true);
        endPhase(game,next);
      }
      assert.equal(game.state.landing, dest);
      game.tick(360);
      assert.equal(game.state.reward, before);
      const saved = clone(game.state);
      game = restore(game);
      assert.deepEqual(game.state, saved);
      assert.equal(game.tick(60000), true);
      stops.push(dest);
      assert.deepEqual(game.state.stops, stops);
      assert.equal(game.state.reward, rotation[trip][dest] ?? null);
      if (game.state.reward) picked.push(game.state.reward);
      assert.equal(game.tick(60000), false);
      game = restore(game);
    }
    assert.deepEqual(picked, Object.values(rotation[trip]));
    const history = clone(game.state.history);
    press(game, 'again');
    assert.deepEqual(game.state, {...createBay().state, trip: trip+1, history});
  }
  assert.equal(shown.size, 2 * (5 + 6 + 5));
  assert.equal(rewardAt(game.state, 1), 'shoe');
});

test('三种奖励中途读档、超时、重试、换科均保留，冲过礼盒不领取', () => {
  for (const [trip, gifts] of rotation.entries()) {
    let game = createBay(null, () => 0.42);
    game.state.trip = trip;
    roll(game);
    press(game, 'route0');
    finishPaper(game, '11', 'walking');
    endPhase(game, 'ready');
    roll(game);
    const routes = clone(game.state.routes);
    press(game, 'route0');
    game.tick(2355);
    if (gifts[1] === 'half') {
      const blocked = game.state.question.hidden;
      assert.equal(blocked.length, 2);
      for (const i of blocked) {
        const before = clone(game.state);
        assert.equal(game.act('opt' + i), false);
        assert.deepEqual(game.state, before);
      }
    }
    press(game, 'pause');
    const paused = clone(game.state);
    game = restore(game);
    assert.deepEqual(game.state, paused);
    press(game, 'resume');
    assert.equal(game.state.ms, 5645);
    assert.equal(game.tick(60000), true);
    assert.equal(game.state.picked, -1);
    endPhase(game, 'quiz');
    answer(game, false);
    endPhase(game, 'failed');
    game = restore(game);
    assert.equal(game.state.reward, gifts[1]);
    press(game, 'retry');
    finishPaper(game, '010', 'failed');
    press(game, 'choose');
    assert.deepEqual(game.state.routes, routes);
    assert.equal(game.state.reward, gifts[1]);
    press(game, 'route1');
    finishPaper(game, '11', 'walking');
    endPhase(game, 'ready');
    assert.deepEqual(game.state.stops, [1, gifts[1] === 'shoe' ? 6 : 3]);
    assert.equal(game.state.reward, null);
    roll(game);
    assert.equal(game.state.routes.length, 2);
    press(game, 'route0');
    assert.deepEqual(game.state.question.hidden, []);
  }
});

test('首次接入礼物以前的行走存档仍到原落点，领取新奖励且不追溯路过格', () => {
  const game = createBay(null, () => 0.42);
  roll(game);
  press(game, 'route0');
  finishPaper(game, '11', 'walking');
  const old = clone(game.state);
  delete old.reward;
  delete old.trip;
  delete old.question.hidden;
  delete old.landing;
  delete old.sprintSteps;
  const resumed = createBay(old);
  endPhase(resumed, 'ready');
  assert.deepEqual(resumed.state.stops, [1]);
  assert.equal(resumed.state.sprintSteps, 0);
  assert.equal(resumed.state.reward, 'shoe');
});

test('旧档第 5 格的鞋和在答试卷保留，不能因新轮换位置而被改成幸运骰子', () => {
  const game = createBay(null, () => 0.42);
  game.state.pos = 5;
  roll(game);
  press(game, 'route0');
  answer(game, true);
  endPhase(game, 'quiz');
  game.tick(1250);
  const old = clone(game.state);
  delete old.trip;
  delete old.reward;
  delete old.question.hidden;
  old.boost = true;
  const resumed = restore(createBay(old));
  assert.equal(resumed.state.reward, 'shoe');
  assert.deepEqual(resumed.state.question, game.state.question);
  assert.deepEqual(resumed.state.results, [true]);
  assert.equal(resumed.state.ms, 6750);
  answer(resumed, true);
  endPhase(resumed, 'walking');
  endPhase(resumed, 'ready');
  assert.equal(resumed.state.pos, 9);
  assert.equal(resumed.state.sprintSteps, 3);
  assert.equal(resumed.state.reward, 'half');
  const noShoe = clone(game.state);
  delete noShoe.reward;
  delete noShoe.trip;
  noShoe.boost = false;
  assert.equal(createBay(noShoe).state.reward, null);
});

test('超时只记一次，失利后能原地换科，第三题翻盘，重开后只落位一次', () => {
  let game = createBay(null, () => 0.42);
  roll(game);
  press(game, 'route1');
  assert.equal(game.act('opt4'), false);
  assert.equal(game.tick(7999), false);
  assert.equal(game.state.ms, 1);
  press(game, 'pause');
  game = restore(game);
  assert.equal(game.tick(99999), false);
  assert.equal(game.act('opt0'), false);
  assert.equal(game.state.ms, 1);
  press(game, 'resume');
  endPhase(game, 'feedback');
  assert.equal(game.state.picked, -1);
  assert.equal(game.act('opt0'), false);
  assert.equal(game.tick(99999), true);
  assert.equal(game.state.ms, 8000);
  answer(game, false);
  assert.deepEqual(game.state.results, [false, false]);
  endPhase(game, 'failed');
  assert.equal(game.state.pos, 0);
  assert.equal(game.act('roll'), false);
  press(game, 'choose');
  assert.deepEqual(game.state.dice, [1, 3]);
  press(game, 'route0');
  assert.deepEqual(game.state.results, []);
  answer(game, false);
  endPhase(game, 'quiz');
  answer(game, true);
  endPhase(game, 'quiz');
  answer(game, true);
  assert.deepEqual(game.state.results, [false, true, true]);
  endPhase(game, 'walking');
  game.tick(100);
  game = restore(game);
  endPhase(game, 'ready');
  assert.deepEqual(game.state.stops, [1]);
  roll(game);
  assert.deepEqual(game.state.stops, [1]);
  assert.deepEqual(game.state.results, []);
});

test('掷骰、答题、揭晓、移动均可中途暂停并恢复同一局面', () => {
  let game = createBay();
  function interrupted() {
    const before = clone(game.state);
    press(game, 'pause');
    game = restore(game);
    assert.equal(game.tick(300000), false);
    press(game, 'resume');
    assert.deepEqual(game.state, before);
  }
  press(game, 'roll');
  interrupted();
  endPhase(game, 'choose');
  interrupted();
  press(game, 'route1');
  for (let i = 0; i < 2; ++i) {
    game.tick(4400);
    interrupted();
    answer(game, true);
    interrupted();
    endPhase(game, i ? 'walking' : 'quiz');
  }
  interrupted();
  endPhase(game, 'ready');
});
