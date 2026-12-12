'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {mount} = require('./runtime');
const {createBay} = require('./bay');

function host(t,initial){
  let now=7000, saved=initial, lastModel;
  t.mock.method(Date,'now',()=>now);
  const pending=[], sounds=[];
  const ctx=new Proxy({measureText:()=>({width:180}),createLinearGradient:()=>({addColorStop(){}})},
    {get(obj,k){return obj[k]||(()=>{});}});
  const app=mount({
    canvas:{getContext:()=>ctx}, image:()=>({src:'image',complete:true,naturalWidth:320}),
    load:()=>saved,save:s=>{saved=structuredClone(s);},
    size:()=>({width:390,height:844,ratio:2,top:0,bottom:0}),
    changed:m=>{lastModel=m;},cue:k=>sounds.push(k),frame:f=>pending.push(f)
  });
  const tick=ms=>{now+=ms;pending.splice(0).forEach(f=>f());};
  function center(id,tile=false){
    const h=app.buttons().find(b=>b.id===id && !!b.tile===tile);
    assert.ok(h,'缺少触点 '+id);
    return [h.x+h.w/2,h.y+h.h/2];
  }
  function tap(id,tile=false){
    const xy=center(id,tile);
    app.press(...xy);app.tap(...xy);
    return xy;
  }
  app.paint();
  return {app,tick,tap,center,sounds,read:()=>saved,model:()=>lastModel};
}

test('抢答防连点，揭晓期间按下不能误答下一题。切后台与重新打开保留剩余时间',t=>{
  const {app,tap,tick,read,center}=host(t);
  tap('roll');tick(650);
  const xy=tap('route1');
  app.press(...xy);app.tap(...xy);
  assert.equal(read().bay.phase,'quiz');
  tick(2300);app.hide();tick(90000);app.show();
  assert.equal(read().bay.ms,5700);
  assert.equal(app.model().paused,true);
  tap('resume');tick(800);
  const slot='opt'+read().bay.question.answer;
  const answer=center(slot);
  tap(slot);app.press(...answer);
  tick(700);app.tap(...answer);
  assert.equal(read().bay.phase,'quiz');
  assert.deepEqual(read().bay.results,[true]);
  tick(700);app.hide();
  const next=host(t,read());
  assert.equal(next.app.model().paused,true);
  next.tap('resume');
  assert.equal(next.read().bay.ms,7300);
  assert.deepEqual(next.read().bay.question,read().bay.question);
});

test('两处可点击的科目均与点数对应。落地才记首轮，主动掷骰才记第二次',t=>{
  const {app,tap,tick,read,model,sounds}=host(t);
  tap('roll');tick(650);
  const route=read().bay.routes[0];
  assert.equal(model().actions.filter(a=>a.id==='route0').length,1);
  tap('route0',true);
  assert.equal(read().bay.target.subject,route.subject);
  for(let i=0;i<2;i++){
    tick(220);
    tap('opt'+read().bay.question.answer);
    tick(700);
  }
  assert.equal(read().bay.phase,'walking');
  assert.equal(read().bayLog.firstStop,undefined);
  for(let i=0;i<route.steps;i++)tick(300);
  tick(400);
  assert.equal(read().bay.pos,route.to);
  assert.equal(sounds.filter(n=>n==='step').length,route.steps);
  assert.ok(sounds.includes('double'));
  assert.ok(read().bayLog.firstStop);
  tap('pause');tap('classic');assert.equal(app.model().type,'home');
  tap('bay');assert.equal(read().bayLog.secondRoll,undefined);
  tick(300);tap('roll');
  assert.ok(read().bayLog.secondRoll.at>read().bayLog.firstStop.at);
});

test('海面小景与桥面同科，触摸后直接抢答，落脚后立刻可以再掷',t=>{
  for(const [pos,name,x,y] of [[0,'小鸭湾',292,505],[4,'风帆港',335,372],[8,'鲸鱼湾',195,266]]){
    const game=createBay(null,()=>.99);
    game.state.pos=pos;game.act('roll');game.tick(650);
    const {app,tick,tap,read}=host(t,{version:1,done:{},runs:{},previous:{},tickets:{},marks:{},sessions:0,bay:game.state});
    const routes=app.model().actions.filter(a=>a.id.startsWith('route'));
    assert.equal(routes.length,2);
    assert.ok(routes[0].label.includes(name));
    app.press(x,y);app.tap(x,y);
    assert.equal(read().bay.phase,'quiz');
    assert.equal(read().bay.target.to,pos+2);
    for(let n=0;n<2;n++){
      tick(180);tap('opt'+read().bay.question.answer);tick(700);
    }
    tick(600);assert.deepEqual(read().bay.visits,{});
    tick(400);assert.equal(read().bay.visits[pos+2],1);
    assert.ok(app.model().body.includes(name));
    tap('roll');assert.equal(read().bay.phase,'rolling');
  }
});

test('等船时失败不丢机会，追船不用确认，马上再掷仍按原时长出下一科',t=>{
  const game=createBay(null,()=>.99);
  Object.assign(game.state,{pos:8,stops:[2,4,6,8],visits:{2:1,6:2},sail:'waiting'});
  game.act('roll');game.tick(650);
  const {app,tick,tap,read}=host(t,{version:1,done:{},runs:{},previous:{},tickets:{},marks:{},sessions:0,bay:game.state});
  assert.match(app.model().actions.find(a=>a.id==='route0').label,/鲸宝宝追金帆船/);
  app.tap(195,266);
  for(let i=0;i<2;i++){
    tick(200);tap('opt'+((read().bay.question.answer+1)%4));tick(1600);
  }
  assert.equal(read().bay.sail,'waiting');
  tap('retry');
  for(let i=0;i<2;i++){
    tick(200);tap('opt'+read().bay.question.answer);tick(700);
  }
  tick(780);
  assert.equal(read().bay.sail,'waiting');
  tick(220);
  assert.match(app.model().body,/鲸宝宝追上金帆船/);
  tap('roll');
  assert.equal(read().bay.phase,'rolling');
  tick(650);
  assert.equal(read().bay.phase,'choose');
  tap('route1');
  assert.equal(read().bay.ms,8000);
  assert.equal(read().bay.sail,'chased');
  assert.equal(read().bay.visits[10],1);
});

test('冲刺预告和普通落点分开，第一题答错后照常落在原格',t=>{
  const game=createBay(null,()=>0);
  game.state.pos=1;game.state.reward='shoe';game.act('roll');game.tick(650);
  const {app,tick,tap,read}=host(t,{version:1,done:{},runs:{},previous:{},tickets:{},marks:{},sessions:0,bay:game.state});
  const routes=app.model().actions.filter(a=>a.id.startsWith('route'));
  assert.ok(!routes[0].label.includes('小鸭湾'));
  assert.match(routes[1].label,/前两题全对冲刺到第 6 格，风帆港/);
  app.tap(335,372);
  assert.equal(read().bay.target.to,3);
  tick(210);tap('opt'+((read().bay.question.answer+1)%4));tick(1600);
  for(let n=0;n<2;n++){
    tick(180);tap('opt'+read().bay.question.answer);tick(700);
  }
  tick(1000);assert.equal(read().bay.pos,3);
  assert.deepEqual(read().bay.visits,{});
});

test('丢帧后先判超时，过期答案不生效，最后一格仍需作答，到校可重开',t=>{
  const bay=createBay(null,()=>0.42);
  bay.state.pos=11;bay.act('roll');bay.tick(650);
  const {app,tap,tick,read}=host(t,{version:1,done:{},runs:{},previous:{},tickets:{},marks:{},sessions:0,bay:bay.state});
  assert.equal(app.buttons().filter(h=>h.tile).length,0);
  tap('route1');
  const answer='opt'+read().bay.question.answer;
  t.mock.method(Date,'now',()=>15001);
  app.activate(answer);
  assert.equal(read().bay.picked,-1);
  Date.now.mock.restore();
  tick(9601);
  for(let i=0;i<2;i++){
    tick(230);tap('opt'+read().bay.question.answer);tick(700);
  }
  tick(700);
  assert.equal(read().bay.phase,'finish');
  tap('again');
  assert.equal(read().bay.pos,0);
  assert.equal(read().bay.phase,'ready');
});

test('直接点弯道礼盒，落地后再掷。选一格冲到下一份礼物，没有领取弹窗或额外操作',t=>{
  const game=createBay(null,()=>.42);
  game.state.trip=2;game.state.pos=4;game.act('roll');game.tick(650);
  t.mock.method(Math,'random',()=>.42);
  const {app,tap,tick,read,sounds}=host(t,{version:1,done:{},runs:{},previous:{},tickets:{},marks:{},sessions:0,bay:game.state});
  const gift=app.buttons().find(h=>h.id==='route0'&&h.tile&&h.x<200);
  assert.ok(gift);
  assert.match(app.model().actions.find(a=>a.id==='route0').label,/送冲刺鞋/);
  app.tap(215,370);
  function win(){
    for(let i=0;i<2;i++){
      tick(330);tap('opt'+read().bay.question.answer);tick(700);
    }
    assert.equal(read().bay.phase,'walking');
  }
  win();tick(300);tick(400);
  assert.equal(read().bay.pos,5);
  assert.equal(read().bay.reward,'shoe');
  tap('roll');tick(650);
  assert.deepEqual(read().bay.dice,[1,3]);
  assert.match(app.model().actions.find(a=>a.id==='route0').label,/冲刺到第 9 格并得幸运骰子/);
  tap('route0');win();
  tick(300);tick(120);tick(120);tick(120);tick(400);
  assert.equal(sounds.filter(n=>n==='step').length,5);
  assert.equal(read().bay.pos,9);
  assert.equal(read().bay.reward,'lucky');
  assert.equal(app.model().phase,'ready');
  tap('roll');tick(650);
  assert.equal(app.model().actions.filter(h=>h.id.startsWith('route')).length,3);
  tap('route2',true);
  assert.equal(read().bay.target.to,12);
  win();tick(1300);
  assert.equal(app.model().phase,'finish');
});
