'use strict';
const bank = require('./bay-questions');

const tiles = ['家', '数学', '语文', '科学', '语文', '数学', '语文', '科学', '数学', '语文', '科学', '数学', '校门'];
const gate = tiles.length - 1;
const pairs = [[1, 2], [1, 3], [2, 3]];
const gifts = [1, 5, 9];
const places = [2, 6, 10];
const rewards = ['shoe', 'lucky', 'half'];
function rewardAt(s, pos) {
  const slot = gifts.indexOf(pos);
  return slot < 0 ? null : rewards[(s.trip + slot) % rewards.length];
}
const boostTo = (s, r) => Math.min(gate, r.to + (s.reward === 'shoe' ? 3 : 0));

// 先按骰子走，再用更短的步点冲刺。读档与绘制共用一条时间线。
const normalMs = 300, fastMs = 120, settleMs = 400;
function walkPosition(s) {
  const remaining = Math.max(0, s.ms - settleMs);
  const sprintMs = (s.landing - s.target.to) * fastMs;
  return remaining > sprintMs
    ? s.target.to - (remaining - sprintMs) / normalMs
    : s.landing - remaining / fastMs;
}

function route(pos, die) {
  const raw = pos + die;
  const to = Math.min(gate, raw);
  // 校门前可能两个点数都能到校。保留两门不同的考题，只走实际剩余格数。
  const subject = raw < gate ? tiles[raw] : ['语文', '科学', '数学'][raw - gate];
  return { steps: to - pos, to, subject };
}

function initialState(trip = 0, history = {}, visits = {}, sail = null) {
  return {
    phase: 'ready', pos: 0, stops: [], dice: [], routes: [], target: null,
    trip, visits, sail, reward: null, landing: null, sprintSteps: 0,
    results: [], picked: -1, question: null, history, ms: 0, paused: false
  };
}

function createBay(saved, random = Math.random) {
  const s = saved || initialState();
  // 旧档的鞋跟着玩家走，不用新地图反推当前持有物或重抽已发的题。
  s.trip ??= 0;
  // 旧档只留有这一趟的落点，路过的地方不算到访。
  s.visits ??= Object.fromEntries(places.filter(i => s.stops.includes(i)).map(i => [i, 1]));
  // 旧档升过帆的玩家还没看过追船，给下一次靠岸留一艘船。
  if (s.sail === undefined) s.sail = s.visits[6] ? 'waiting' : null;
  s.reward ??= s.boost ? 'shoe' : null;
  delete s.boost;
  if (s.question) s.question.hidden ??= [];
  s.sprintSteps ??= 0;
  s.landing ??= s.phase === 'walking' ? s.target.to : null;
  const sample = items => items[Math.floor(random() * items.length)];

  function enter(phase, ms = 0) {
    s.phase = phase;
    s.ms = ms;
    return true;
  }

  function clearRun() {
    s.target = null;
    s.results = [];
    s.question = null;
    s.picked = -1;
  }

  function roll() {
    clearRun();
    if (s.reward === 'lucky') s.dice = [1, 2, 3];
    else {
      const allowed = pairs.filter(([a, b]) => route(s.pos, a).subject !== route(s.pos, b).subject);
      s.dice = sample(allowed).slice();
    }
    s.routes = s.dice.map(die => route(s.pos, die));
    // 第 1 格前方的第 2、4 格都是语文，幸运骰的第三条路补上缺的那科。
    if (s.routes.length === 3) {
      const seen = new Set(s.routes.map(r => r.subject));
      if (seen.size < 3) s.routes[2].subject = Object.keys(bank).find(name => !seen.has(name));
    }
    return enter('rolling', 650);
  }

  function ask() {
    const subject = s.target.subject;
    const questions = bank[subject];
    const recent = s.history[subject] || (s.history[subject] = []);
    // 每科未见题优先。题库用完，从最久没见的几道里抽，补考不复读上一卷。
    const unseen = questions.map((_, i) => i).filter(i => !recent.includes(i));
    const index = sample(unseen.length ? unseen : recent.slice(0, Math.max(1, recent.length - 5)));
    if (!unseen.length) recent.splice(recent.indexOf(index), 1);
    recent.push(index);

    const [text, correct, b, c, d, hint] = questions[index];
    const options = [correct, b, c, d];
    for (let i = options.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    const answer = options.indexOf(correct);
    const hidden = [];
    if (s.reward === 'half') {
      const keep = sample(options.filter(o => o !== correct));
      options.forEach((o,i) => { if (o !== correct && o !== keep) hidden.push(i); });
    }
    s.question = { text, options, answer, hint, hidden };
    s.picked = -1;
    return enter('quiz', 8000);
  }

  function submit(picked) {
    const right = picked === s.question.answer;
    s.picked = picked;
    s.results.push(right);
    return enter('feedback', right ? 700 : 1600);
  }

  function act(id) {
    if (s.paused) {
      if (id !== 'resume') return false;
      s.paused = false;
      return true;
    }
    if (id === 'pause') {
      s.paused = true;
      return true;
    }
    if (s.phase === 'ready' && id === 'roll') return roll();
    if (s.phase === 'choose' && /^route[0-2]$/.test(id) && s.routes[id[5]]) {
      s.target = s.routes[id[5]];
      return ask();
    }
    if (s.phase === 'quiz' && /^opt[0-3]$/.test(id)) {
      const slot = Number(id[3]);
      return !s.question.hidden.includes(slot) && submit(slot);
    }
    if (s.phase === 'failed' && id === 'retry') {
      s.results = [];
      return ask();
    }
    if (s.phase === 'failed' && id === 'choose') {
      clearRun();
      return enter('choose');
    }
    if (s.phase === 'finish' && id === 'again') {
      // 连玩时换奖励，保留各科已出过的题号，题库用完再轮换。
      Object.assign(s, initialState(s.trip + 1, s.history, s.visits, s.sail === 'waiting' ? s.sail : null));
      return true;
    }
    return false;
  }

  function tick(ms) {
    if (s.paused || !s.ms || !Number.isFinite(ms) || ms <= 0) return false;
    s.ms = Math.max(0, s.ms - ms);
    if (s.ms > 0) return false;
    // 一帧只跨一个阶段。即使上一帧卡顿，下一题显示后仍有完整的作答时间。
    switch (s.phase) {
      case 'rolling': return enter('choose');
      case 'quiz': return submit(-1);
      case 'feedback': {
        const right = s.results.filter(Boolean).length;
        if (right === 2) {
          s.landing = s.results.length === 2 ? boostTo(s, s.target) : s.target.to;
          const bonus = s.landing - s.target.to;
          return enter('walking', s.target.steps * normalMs + bonus * fastMs + settleMs);
        }
        if (s.results.length - right === 2) return enter('failed');
        return ask();
      }
      case 'walking':
        s.sprintSteps += s.landing - s.target.to;
        s.pos = s.landing;
        s.landing = null;
        s.reward = rewardAt(s, s.pos);
        s.stops.push(s.pos);
        if (places.includes(s.pos)) s.visits[s.pos] = (s.visits[s.pos] || 0) + 1;
        if (s.pos === 6) s.sail = 'waiting';
        if (s.pos === 10 && s.sail === 'waiting') s.sail = 'chased';
        return enter(s.pos === gate ? 'finish' : 'ready');
    }
    return false;
  }

  return { state: s, act, tick };
}

module.exports = { createBay, tiles, gifts, places, rewardAt, boostTo, walkPosition, settleMs };
