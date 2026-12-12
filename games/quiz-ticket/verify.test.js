'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {courses,jobs}=require('./content'), {createGame}=require('./engine');
const button=(g,id)=>{assert.ok(g.model().actions.some(a=>a.id===id),id);g.click(id);};
function solve(g, lane, correct=()=>true){
  while(g.model().type==='quiz'){
    const r=g.state.runs[lane],q=courses[r.id].questions[r.deck[r.at]];
    const m=g.model(),wanted=correct(r.at,q);
    const slot=m.options.findIndex((v,i)=>!m.hidden.includes(i) && (v===q.options[0])===wanted);
    assert.ok(slot>=0);g.click('opt'+slot);
    assert.equal(g.model().type,'feedback');
    g.click('opt'+slot);
    assert.equal(r.picks.length,r.at+1);
    button(g,'next');
  }
  assert.ok(['result','invitation'].includes(g.model().type));
}
test('题库完整，每场均有替换题与唯一正确选项',()=>{
  for(const [id,c] of Object.entries(courses)){
    assert.ok(c.questions.length>c.count,id);assert.ok(c.pass>0 && c.pass<=c.count);
    assert.equal(new Set(c.questions.map(q=>JSON.stringify([q.source?.text,q.q]))).size,c.questions.length);
    for(const q of c.questions){
      assert.ok(q.q && q.why && q.options.every(Boolean),id);
      assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4,q.q);
    }
  }
  assert.equal(Object.keys(jobs).length,3);
});
test('顾客需求每题有客人原话，原话不直接给出完整商品选项',()=>{
  const c=courses.retailNeed;
  assert.equal(c.count,4);assert.equal(c.pass,3);
  for(const q of c.questions){
    assert.ok(q.source?.text,q.q);
    for(const option of q.options)assert.ok(!q.source.text.includes(option),option);
  }
});
function openBuyerInvite(skipped='retailNeed'){
  const g=createGame();
  button(g,'jobs');button(g,'job/retail');
  for(const id of jobs.retail.subjects.filter(id=>id!==skipped)){
    button(g,'take/'+id);solve(g,'retail');
  }
  button(g,'take/retailExam');solve(g,'retail');
  g.click('opt0');button(g,'next');solve(g,'retail');
  if(skipped==='retailNeed'){assert.equal(g.state.buyer,undefined);button(g,'take/'+skipped);solve(g,'retail');}
  assert.equal(g.model().type,'invitation');
  assert.deepEqual(g.model().source,courses.buyerPick.questions[0].source);
  return g;
}
const reopenRetail=g=>{const resumed=createGame(structuredClone(g.state));button(resumed,'jobs');button(resumed,'job/retail');return resumed;};
test('试岗双条件：先修顾客需求保留补选入口，老成绩可进入，单科不能越级',()=>{
  const g=openBuyerInvite('retailStock');
  assert.ok(g.model().actions.some(a=>a.id==='take/retailStock'));
  const s=structuredClone(g.state);delete s.buyer;
  const old=createGame(s);old.click('job/retail');assert.equal(old.model().type,'invitation');
  const card=old.model();const reloaded=reopenRetail(old);assert.deepEqual(reloaded.model().options,card.options);
  button(reloaded,'take/retailStock');solve(reloaded,'retail');assert.equal(reloaded.model().type,'invitation');
  for(const id of ['stockPro','retailNeed']){
    const partial=createGame();partial.state.done[id]=4;partial.click('job/retail');partial.click('take/buyerPick');
    assert.equal(partial.model().type,'menu');assert.equal(partial.state.runs.buyerPick,undefined);
  }
});
function choose(g,id,option=0){
  const r=g.state.runs[id];
  g.click('opt'+r.orders[r.at].indexOf(option));
}
function fillPick(g,option=0){
  const r=g.state.runs.buyerPick;
  while(!r.finished){
    if(r.picks.length===r.at)choose(g,'buyerPick',option);
    if(r.picks.length===4)button(g,'next');
    else button(g,'take/buyerPick');
  }
}
function fillReview(g,option=0){
  const r=g.state.runs.buyerReview;
  while(!r.finished){
    if(r.picks.length===r.at)choose(g,'buyerReview',option);
    if(r.picks.length===4)button(g,'next');
    else button(g,'take/buyerReview');
  }
}
test('每一款试卖商品都有自己的销售记录、四项判断和揭晓',()=>{
  const picks=courses.buyerPick.questions;
  assert.ok(picks.length>=7);assert.equal(new Set(picks.map(q=>q.id)).size,picks.length);
  for(const q of picks){
    assert.ok(q.id);assert.equal(q.receipts.length,4);
    assert.equal(new Set(q.receipts.map(p=>p.product)).size,4);
    assert.equal(new Set(q.receipts.map(p=>p.source.text)).size,4);
    for(const p of q.receipts){
      assert.ok(p.product && p.q && p.why && p.source.label && p.source.text);
      assert.match(p.source.text,/\d+/,p.product);
      assert.equal(p.options.length,4);assert.equal(new Set(p.options).size,4);
      assert.ok(p.options.every(Boolean));
      assert.ok(!p.source.text.includes(p.options[0]),p.product+'的回单原文直接给出了完整答案');
    }
  }
});
test('试岗伞四种选择都实际试卖，收工再开时回单与点击商品相同',()=>{
  const invite=openBuyerInvite();
  for(let i=0;i<4;i++){
    let g=reopenRetail(invite);
    const slot=g.state.buyer.order.indexOf(i);
    g.click('opt'+slot);g.click('opt'+slot);
    const q=courses.buyerPick.questions[0], receipt=q.receipts[i];
    assert.deepEqual(g.state.buyer.lots,[{id:q.id,option:i}]);
    assert.equal(g.model().progress.score,Number(i===0));
    assert.ok(g.model().explanation.includes(receipt.product));
    button(g,'home');g=reopenRetail(g);assert.ok(g.model().body.includes(receipt.product));
    button(g,'take/buyerReview');assert.deepEqual(g.model().source,receipt.source);
    assert.equal(g.model().title,receipt.q);assert.ok(!g.model().actions.some(a=>a.id==='swap'));
    g.click('swap');g.click('swap');assert.deepEqual(g.model().source,receipt.source);
    assert.equal(g.state.buyer.receipt,undefined);choose(g,'buyerReview');
    assert.ok(g.state.buyer.receipt.session>g.state.buyer.offDuty.session);
    g.click('opt0');assert.equal(g.state.runs.buyerReview.picks.length,1);
    assert.ok(!g.model().actions.some(a=>a.id==='take/buyerReview'));
    button(g,'take/buyerPick');assert.equal(g.model().progress.at,2);
    g.click('records');assert.match(g.model().body,/当天重开后答了首张回单/);
    g.state.buyer.offDuty.at-=86400000;assert.match(g.model().body,/另一天答了首张回单/);
  }
});
test('每次上架都依序收回，切卷结算末题、关浏览器可续答，还能另开一批',()=>{
  let g=openBuyerInvite('retailPrice');g.click('opt'+g.state.buyer.order.indexOf(0));
  for(let i=0;i<4;i++){
    if(i>0)choose(g,'buyerPick',i===2?1:0);
    const lot=g.state.buyer.lots[i];
    assert.ok(lot);button(g,'take/buyerReview');
    const receipt=courses.buyerPick.questions.find(q=>q.id===lot.id).receipts[lot.option];
    assert.deepEqual(g.model().source,receipt.source);
    choose(g,'buyerReview');
    if(i===1){g=reopenRetail(g);assert.equal(g.state.runs.buyerReview.at,2);}
    if(i<3)button(g,'take/buyerPick');else button(g,'home');
  }
  assert.equal(g.state.done.buyerPick,3);assert.equal(g.state.done.buyerReview,4);
  g=reopenRetail(g);button(g,'take/retailPrice');solve(g,'retail');button(g,'desk');
  button(g,'newBatch');assert.equal(g.model().type,'quiz');
  assert.equal(g.state.buyer.lots.length,0);assert.equal(g.state.done.buyerPick,3);
  choose(g,'buyerPick');assert.equal(g.state.buyer.lots.length,1);
});
test('选款换题和补考新增回单；重考回单复用原批，待翻的第二批仍按序送达',()=>{
  const g=openBuyerInvite();g.click('opt'+g.state.buyer.order.indexOf(2));
  button(g,'take/buyerPick');const r=g.state.runs.buyerPick;
  const before=r.deck[1];button(g,'swap');button(g,'swap');assert.notEqual(r.deck[1],before);
  fillPick(g,1);const batch=g.state.buyer.lots.slice();
  assert.equal(batch[1].id,courses.buyerPick.questions[r.deck[1]].id);
  button(g,'retry');fillPick(g);assert.equal(g.state.buyer.lots.length,8);
  button(g,'take/buyerReview');fillReview(g,1);assert.equal(g.state.runs.buyerReview.firstLot,0);
  button(g,'retry');fillReview(g);assert.equal(g.state.runs.buyerReview.firstLot,0);
  button(g,'take/buyerReview');assert.equal(g.state.runs.buyerReview.firstLot,4);
  fillReview(g);assert.deepEqual(g.state.buyer.lots.slice(0,4),batch);
  button(g,'desk');button(g,'newBatch');assert.ok(g.state.done.buyerReview);
});
test('旧选款和回单保留原先内容与成绩，两卷完成可进入新版',()=>{
  let g=openBuyerInvite();g.click('opt'+g.state.buyer.order.indexOf(1));
  delete g.state.buyer.lots;g=reopenRetail(g);
  const old=require('./legacy-counterpress').buyerPickV1;
  button(g,'take/buyerPick');const r=g.state.runs.buyerPick;
  assert.deepEqual(g.model().source,old.questions[r.deck[r.at]].source);
  while(!r.finished){choose(g,'buyerPick');button(g,'next');}
  button(g,'take/buyerReview');assert.equal(g.model().title,courses.buyerReview.questions[0].q);
  while(!g.state.runs.buyerReview.finished){choose(g,'buyerReview');button(g,'next');}
  button(g,'desk');button(g,'newBatch');assert.ok(!g.state.runs.buyerPick.legacy);
  choose(g,'buyerPick',2);assert.equal(g.state.buyer.lots[0].option,2);
});
test('姓名牌的第三格可留熟货或试新货：恢复选项、等价计分、按所选款发单',()=>{
  const shelf=courses.buyerPick.questions.find(q=>q.id==='locker-tag');
  const at=courses.buyerPick.questions.indexOf(shelf);
  const initial=openBuyerInvite();initial.click('opt0');button(initial,'take/buyerPick');
  const base=initial.state;
  const pick=base.runs.buyerPick;
  pick.deck[3]=at;pick.at=3;pick.picks=pick.orders.slice(0,3).map(order=>order.indexOf(0));
  base.buyer.lots=[];
  base.buyer.lastActions['locker-tag/0']={returning:false,action:0};
  function open(state){
    const g=createGame(structuredClone(state));g.click('job/retail');button(g,'take/buyerPick');return g;
  }
  assert.equal(open(base).model().type,'quiz');
  const colorAction=require('./returns-retail-a')['locker-tag'][0].options.indexOf('给早晚班各配一种底色');
  base.buyer.lastActions['locker-tag/0']={returning:true,action:colorAction};
  for(const [decision,option] of [['keepStock',0],['changeStock',1]]){
    const g=open(base), offer=g.model();
    assert.equal(offer.type,'menu');assert.equal(offer.actions.length,2);
    assert.match(offer.body,/给早晚班各配一种底色/);
    const h=open(g.state);assert.deepEqual(h.model(),offer);
    h.click('opt0');h.click('swap');assert.deepEqual(h.model(),offer);
    button(h,decision);h.click(decision);
    assert.equal(h.state.buyer.lots.length,1);assert.equal(h.state.buyer.lots[0].option,option);
    assert.equal(h.state.runs.buyerPick.score,4);
    assert.equal(h.model().options.length,4);
    assert.equal(h.model().source.label,shelf.receipts[option].product+(option?' · 试卖回单':' · 回访单'));
    choose(h,'buyerReview');assert.equal(h.state.buyer.lastActions['locker-tag/'+option].returning,!option);
  }
  base.buyer.lots=[{id:'umbrella',option:0}];
  const queued=open(base);button(queued,'changeStock');
  assert.match(queued.model().body,/短柄折伞/);button(queued,'take/buyerReview');
  choose(queued,'buyerReview');button(queued,'take/buyerReview');
  assert.equal(queued.model().source.label,'烫金名牌 · 试卖回单');
  for(const opt of [1,2,3])base.buyer.lastActions['locker-tag/'+opt]={returning:false,action:0};
  assert.match(open(base).model().actions[1].label,/^换款/);
});
test('刻字交班只兑现本班实际圈过的字样，点开和收工不会替玩家答回单',()=>{
  function closeBatch(circled,oldCustomer){
    const g=openBuyerInvite();
    g.click('opt'+g.state.buyer.order.indexOf(0));
    if(oldCustomer)g.state.buyer.lastActions['locker-tag/0']={returning:true,action:0};
    const shelf=courses.buyerPick.questions.findIndex(q=>q.id==='locker-tag');
    g.state.runs.buyerPick.deck=[0,1,2,shelf];
    for(let i=0;i<4;i++){
      if(i===3 && oldCustomer)button(g,'changeStock');
      else{
        if(i)choose(g,'buyerPick',i===3?1:0);
        button(g,'take/buyerReview');
      }
      choose(g,'buyerReview',i===3 && !circled?1:0);
      button(g,i===3?'next':'take/buyerPick');
    }
    return g;
  }
  for(const [circled,old] of [[false,true],[true,false]]){
    const other=closeBatch(circled,old);
    assert.equal(other.model().actions[0].label,'再挑一批');
  }
  const g=closeBatch(true,true);
  assert.deepEqual(g.model().actions.map(a=>a.label),['看他最后刻了哪个字','先收工']);
  button(g,'home');
  const h=reopenRetail(g);button(h,'newBatch');h.click('newBatch');
  assert.deepEqual(h.model().progress,{at:1,total:4,score:0,points:false});
  assert.equal(new Set(h.state.runs.buyerPick.deck).size,4);
  assert.equal(h.state.buyer.lots.length,1);
  const issued=h.model();
  const resumed=reopenRetail(h);button(resumed,'take/buyerReview');
  assert.deepEqual(resumed.model(),issued);
  choose(resumed,'buyerReview',1);resumed.click('opt1');
  assert.equal(resumed.state.runs.buyerReview.picks.length,1);
  assert.equal(resumed.model().progress.score,0);
  const nextShelf=courses.buyerPick.questions[resumed.state.runs.buyerPick.deck[1]];
  const preview=resumed.model().actions[0];
  assert.equal(preview.label,nextShelf.visit);assert.equal(preview.detail,nextShelf.lead);
  button(resumed,'home');
  const desk=reopenRetail(resumed);
  assert.deepEqual(desk.model().actions.find(a=>a.id==='take/buyerPick'),preview);
  button(desk,'take/buyerPick');assert.equal(desk.model().title,nextShelf.q);
  assert.equal(desk.state.buyer.lots.length,1);
  choose(desk,'buyerPick',1);assert.equal(desk.state.buyer.lots[1].id,nextShelf.id);
  assert.ok(!desk.model().actions.some(a=>a.preview));
  button(desk,'take/buyerReview');
  const third=courses.buyerPick.questions[desk.state.runs.buyerPick.deck[2]];
  const alternate=2;
  for(const option of third.receipts.keys())delete desk.state.buyer.lastActions[third.id+'/'+option];
  desk.state.buyer.lastActions[third.id+'/'+alternate]={returning:false,action:2};
  choose(desk,'buyerReview');
  const thirdLead=desk.model().actions.find(a=>a.preview);
  assert.equal(thirdLead.label,third.visit);
  assert.equal(thirdLead.detail,'上回你选了「'+third.receipts[alternate].options[2]+'」');
  button(desk,'home');
  const later=reopenRetail(desk);
  assert.deepEqual(later.model().actions.find(a=>a.preview),thirdLead);
  button(later,'take/buyerPick');assert.equal(later.model().title,third.q);
  choose(later,'buyerPick',0);button(later,'take/buyerReview');
  const fourth=courses.buyerPick.questions[later.state.runs.buyerPick.deck[3]];
  later.state.buyer.lastActions[fourth.id+'/0']={returning:true,action:2};
  choose(later,'buyerReview');
  const fourthLead=later.model().actions.find(a=>a.preview);
  const story={...require('./returns-retail-a'),...require('./returns-retail-b')};
  assert.equal(fourthLead.detail,'上回：'+story[fourth.id][0].options[2]);
  button(later,'take/buyerPick');
  const fork=later.state.runs.buyerPick.stockChoices[3];
  for(const option of [fork.keep,fork.swap])assert.ok(fourthLead.label.includes(fourth.receipts[option].product));
  button(later,'changeStock');choose(later,'buyerReview');button(later,'next');
  assert.ok(!later.model().actions.some(a=>a.preview));
  const repeat=reopenRetail(resumed);
  repeat.state.buyer.lastActions[nextShelf.id+'/0']={returning:true,action:0};
  const repeatLead=repeat.model().actions.find(a=>a.id==='take/buyerPick');
  button(repeat,'take/buyerPick');
  for(const i of [0,1]){
    const product=nextShelf.receipts[i].product;
    assert.ok(repeatLead.detail.includes(product));
    assert.ok(repeat.model().actions[i].label.includes(product));
  }
});
test('剧场队尾收款的后续接到选茶和实际出货的回单',()=>{
  const game=openBuyerInvite();game.click('opt0');
  const pick=game.state.runs.buyerPick;
  pick.carryIn=true;
  const shelves=courses.buyerPick.questions;
  pick.deck=['umbrella','night-market','book-cart','theater-cup'].map(id=>shelves.findIndex(s=>s.id===id));
  for(let i=0;i<3;i++){
    if(i){button(game,'take/buyerPick');choose(game,'buyerPick');}
    button(game,'take/buyerReview');choose(game,'buyerReview');
  }
  const shelf=shelves[pick.deck[3]], scene=require('./content').theaterPickup;
  assert.equal(shelf.receipts[0].options[0],'在队尾另开一处收款');
  for(const previous of [undefined,1,2,3,0]){
    const g=reopenRetail(game);
    if(previous!==undefined)g.state.buyer.lastActions['theater-cup/0']={returning:false,action:previous};
    const lead=g.model().actions.find(a=>a.preview);
    assert.equal(lead.detail===scene.lead,previous===0);
    button(g,'take/buyerPick');
    assert.deepEqual(g.model().source,previous===0?scene.source:shelf.source);
    if(previous!==0)continue;
    const issued=g.model(), h=reopenRetail(g);button(h,'take/buyerPick');
    assert.deepEqual(h.model(),issued);assert.equal(h.state.buyer.lots.length,3);
    for(const option of [0,2]){
      const branch=reopenRetail(h);button(branch,'take/buyerPick');
      choose(branch,'buyerPick',option);button(branch,'take/buyerReview');
      assert.equal(branch.state.buyer.lots[3].option,option);
      if(option===0)assert.match(branch.model().source.text,/钱扫了，茶呢/);
      else assert.deepEqual(branch.model().source,shelf.receipts[option].source);
      for(const answer of [0,1]){
        const end=reopenRetail(branch);button(end,'take/buyerReview');choose(end,'buyerReview',answer);button(end,'next');
        if(option!==0 || answer!==0){
          assert.equal(end.model().actions[0].label,'再挑一批');
          continue;
        }
        assert.equal(end.model().actions[0].label,'去看第七个人在等什么');
        button(end,'home');
        const fifth=reopenRetail(end);button(fifth,'newBatch');fifth.click('newBatch');
        const first=fifth.model();
        assert.match(first.source.text,/第七个/);
        assert.equal(first.options.length,4);assert.equal(first.progress.score,0);
        assert.deepEqual(fifth.state.buyer.lots,[{id:shelf.id,option:0,prior:{returning:true,action:0}}]);
        const again=reopenRetail(fifth);button(again,'take/buyerReview');
        assert.deepEqual(again.model(),first);choose(again,'buyerReview',1);
        assert.equal(again.model().progress.score,0);
        button(again,'take/buyerPick');assert.equal(again.state.runs.buyerPick.at,1);
      }
    }
  }
});
test('28 款商品的二次与后续回访都按上次实际处理出四选一',()=>{
  const stories={...require('./returns-retail-a'),...require('./returns-retail-b')};
  const invite=openBuyerInvite();invite.click('opt0');
  for(const shelf of courses.buyerPick.questions){
    assert.equal(stories[shelf.id].length,4,shelf.id);
    for(const [option,first] of shelf.receipts.entries()){
      const story=stories[shelf.id][option];
      assert.ok(story.q);
      assert.equal(new Set(story.options).size,4);
      assert.ok(story.options.every(Boolean));
      for(const phase of ['next','later']){
        assert.equal(story[phase].length,4);
        assert.equal(new Set(story[phase].map(row=>row[0])).size,4);
        for(const [i,[reaction,best,why]] of story[phase].entries()){
          assert.ok(reaction && why);
          assert.ok(Number.isInteger(best) && best>=0 && best<4);
          const key=shelf.id+'/'+option, s=structuredClone(invite.state);
          s.buyer.lots=[{id:shelf.id,option}];
          Object.assign(s.buyer.lastActions,{[key]:{returning:phase==='later',action:i}});
          const g=createGame(s);g.click('job/retail');button(g,'take/buyerReview');
          const m=g.model(), previous=phase==='next'?first.options[i]:story.options[i];
          assert.ok(m.source.text.includes(previous));
          assert.ok(m.source.text.includes(reaction));
          assert.ok(m.source.label.includes(first.product));
          const chosen=(best+1)%4;
          g.click('opt'+m.options.indexOf(story.options[chosen]));
          assert.equal(g.model().options[g.model().answer],story.options[best]);
          assert.equal(g.model().progress.score,0);
          assert.equal(g.model().explanation,why);
          assert.deepEqual(g.state.buyer.lastActions[key],{returning:true,action:chosen});
          assert.deepEqual(g.model().source,m.source);
        }
      }
    }
  }
});
test('结班留下处理记录，免费重考不改客人已经经历的做法',()=>{
  const g=openBuyerInvite();
  g.click('opt'+g.state.buyer.order.indexOf(0));
  button(g,'take/buyerPick');fillPick(g);
  button(g,'take/buyerReview');fillReview(g,2);
  const firstActions=structuredClone(g.state.buyer.lastActions);
  assert.equal(Object.keys(firstActions).length,4);
  button(g,'retry');fillReview(g);
  assert.deepEqual(g.state.buyer.lastActions,firstActions);
  button(g,'newBatch');fillPick(g);button(g,'take/buyerReview');
  for(let i=0;i<4;i++){
    const lot=g.state.buyer.lots[i], previous=firstActions[lot.id+'/'+lot.option];
    const first=courses.buyerPick.questions.find(q=>q.id===lot.id).receipts[lot.option];
    if(previous)assert.ok(g.model().source.text.includes(first.options[2]));
    else assert.deepEqual(g.model().source,first.source);
    choose(g,'buyerReview');
    button(g,i===3?'next':'take/buyerReview');
  }
});
test('老档恢复现存卷的处理，保留已发题面；同货架不同款各记各的',()=>{
  const g=openBuyerInvite();
  g.click('opt'+g.state.buyer.order.indexOf(0));
  button(g,'take/buyerReview');choose(g,'buyerReview',2);
  const s=structuredClone(g.state);
  delete s.buyer.lastActions;delete s.buyer.lots[0].decision;delete s.buyer.lots[0].prior;
  s.buyer.lots.push({id:'umbrella',option:1},{id:'umbrella',option:0});
  const h=createGame(s);h.click('job/retail');
  assert.deepEqual(h.state.buyer.lastActions['umbrella/0'],{returning:false,action:2});
  button(h,'take/buyerReview');
  assert.deepEqual(h.model().source,courses.buyerPick.questions[0].receipts[1].source);
  choose(h,'buyerReview');button(h,'take/buyerReview');
  const issued=h.model();
  assert.ok(issued.source.text.includes(courses.buyerPick.questions[0].receipts[0].options[2]));
  const resumed=reopenRetail(h);button(resumed,'take/buyerReview');
  assert.deepEqual(resumed.model(),issued);
});
test('小学八关可通，4/6但有零分科时失败，重考后领证，续玩第一题才登记',()=>{
  const g=createGame();button(g,'school');assert.equal(g.state.runs.school.deck[0],0);
  for(let i=1;i<=7;i++){if(i>1)button(g,'take/p'+i);solve(g,'school');}
  button(g,'take/p8');
  solve(g,'school',(_,q)=>q.subject!=='lang');assert.equal(g.state.runs.school.score,4);
  assert.equal(g.state.runs.school.ok,false);button(g,'retry');solve(g,'school');
  assert.equal(g.state.tickets.half,1);button(g,'take/j1');assert.ok(!g.state.marks.p8.next);
  solve(g,'school');assert.equal(g.state.marks.p8.next,'j1');
});
function venueCertificate(){
  const g=createGame();
  button(g,'jobs');button(g,'job/venue');
  for(const id of ['venueGear','venueTime','venueExam']){
    button(g,'take/'+id);
    solve(g,'venue');
  }
  assert.equal(g.model().type,'invitation');
  return g;
}
test('领证后转去小学只记跨线，回场馆实际提交设备岗首题才记进阶',t=>{
  const morning=new Date(2026,2,14,9).getTime();
  t.mock.method(Date,'now',()=>morning);
  let g=venueCertificate();
  button(g,'home');button(g,'school');
  const mark=g.state.marks.venueExam;
  assert.equal(mark.cross,undefined);
  g.click('opt0');
  assert.equal(mark.next,undefined);
  assert.deepEqual(mark.cross,{id:'p1',at:morning,session:mark.session});
  g.click('home');button(g,'records');
  assert.match(g.model().body,/当次跨线.*未答进阶卷/);
  g=createGame(structuredClone(g.state));
  button(g,'jobs');button(g,'job/venue');
  const resumed=g.state.marks.venueExam;
  assert.equal(resumed.next,undefined);
  g.click('opt0');
  assert.equal(resumed.next,'gearLink');
  assert.deepEqual(resumed.cross,mark.cross);
  g.click('home');button(g,'records');
  assert.match(g.model().body,/当次跨线.*当天重开后答了/);
});
test('隔日重开答进阶题计回访，同一局跨午夜不算重开',t=>{
  let now=new Date(2026,2,14,23,59).getTime();
  t.mock.method(Date,'now',()=>now);
  const g=venueCertificate();
  now+=120000;
  const reopened=createGame(structuredClone(g.state));
  button(reopened,'jobs');button(reopened,'job/venue');
  for(const game of [g,reopened]){
    game.click('opt1');
    game.click('home');button(game,'records');
    assert.match(game.model().body,game===g?/跨日继续答了/:/隔日回访答了/);
  }
});
test('补修第一班不算进阶，旧档错记的跨线时间归回原路线，保留真正的首题',()=>{
  const g=venueCertificate();
  g.click('opt0');button(g,'next');solve(g,'venue');
  button(g,'take/venueNote');
  const {earned,session}=g.state.marks.venueExam;
  const old=(next)=>({earned,session,next,answered:earned+10,nextSession:session});
  g.state.marks={venueExam:old('venueNote'),p8:old('venueGear'),mediaExam:old('headlinePro')};
  const restored=createGame(structuredClone(g.state));
  const {venueExam,p8,mediaExam}=restored.state.marks;
  assert.deepEqual(venueExam,{earned,session});
  assert.deepEqual(p8,{earned,session,cross:{id:'venueGear',at:earned+10,session}});
  assert.deepEqual(mediaExam,old('headlinePro'));
  button(restored,'jobs');button(restored,'job/venue');
  solve(restored,'venue');
  assert.deepEqual(venueExam,{earned,session});
  assert.equal(p8.cross.id,'venueGear');
  button(restored,'take/gearFault');
  restored.click('opt1');
  assert.equal(venueExam.next,'gearFault');
  assert.equal(p8.next,undefined);
});
for(const [lane,j] of Object.entries(jobs))for(const skipped of j.subjects)
test(j.name+'任选两科并在资格证直接作答，未选 '+skipped,()=>{
  let g=createGame();button(g,'jobs');button(g,'job/'+lane);
  for(const id of j.subjects.filter(id=>id!==skipped)){
    button(g,'take/'+id);assert.equal(g.state.runs[lane].deck.length,4);solve(g,lane,i=>i<3);
  }
  assert.ok(!g.model().actions.some(a=>a.id==='take/'+skipped));
  button(g,'take/'+j.exam);assert.equal(g.state.runs[lane].deck.length,6);
  solve(g,lane,i=>i<4);const cert=g.model();
  assert.equal(cert.type,'invitation');assert.ok(g.state.marks[j.exam]);
  const first=courses[j.follow[0]].questions[0];
  if(lane!=='venue'){assert.ok(first.source?.text && first.source.label);assert.deepEqual(cert.source,first.source);}
  const right=cert.options.indexOf(first.options[0]);
  button(g,'home');g=createGame(structuredClone(g.state));button(g,'jobs');button(g,'job/'+lane);
  assert.deepEqual(g.model().options,cert.options);assert.ok(!g.state.marks[j.exam].next);
  const pick=skipped===j.subjects[0]?right:(right+1)%4;
  g.click('opt'+pick);g.click('opt'+pick);
  assert.equal(g.model().type,'feedback');assert.equal(g.model().progress.score,Number(pick===right));
  assert.equal(g.model().progress.at,1);assert.deepEqual(g.model().options,cert.options);assert.deepEqual(g.model().source,first.source);
  assert.equal(g.state.marks[j.exam].next,j.follow[0]);assert.equal(g.state.runs[lane].picks.length,1);
  button(g,'next');solve(g,lane);button(g,'take/'+skipped);
});
for(const lane of ['retail','media'])test(lane+'旧卷恢复后按旧题和旧线计分',()=>{
  const s=createGame().state;delete s.counterpressEdition;
  const id=jobs[lane].subjects[0], c=require('./legacy-counterpress')[id];
  s.runs[lane]={id,deck:[0,1,2,3,4,5],orders:Array.from({length:6},()=>[0,1,2,3]),picks:[],at:0,hidden:[],used:false,finished:false};
  const g=createGame(s);g.click('job/'+lane);assert.equal(g.model().title,c.questions[0].q);
  for(let i=0;i<6;i++){g.click(i<4?'opt0':'opt1');button(g,'next');}
  assert.equal(g.state.done[id],4);button(g,'take/'+jobs[lane].subjects[1]);assert.equal(g.model().progress.total,4);
});
test('库存改版时，已答过的题保持原揭晓，重考才发新版单据',()=>{
  const s=createGame().state;
  s.counterpressEdition=2;
  s.runs.retail={id:'stockPro',deck:[0,1,2,3,4,5],orders:Array.from({length:6},()=>[0,1,2,3]),
    picks:[1],at:0,hidden:[],used:false,finished:false};
  const g=createGame(s);g.click('job/retail');
  const old=require('./legacy-counterpress').stockProV2;
  assert.equal(g.model().type,'feedback');
  assert.deepEqual(g.model().source,old.questions[0].source);
  button(g,'next');
  for(let i=1;i<6;i++){g.click('opt1');button(g,'next');}
  button(g,'retry');
  const r=g.state.runs.retail;
  assert.deepEqual(g.model().source,courses.stockPro.questions[r.deck[0]].source);
});
for(const edition of [2,3])test('顾客需求旧档 v'+edition+' 保留上次答案和解析，重考使用新商品',()=>{
  const s=createGame().state;
  s.counterpressEdition=edition;
  s.runs.retail={id:'retailNeed',deck:[0,1,2,3],orders:Array.from({length:4},()=>[0,1,2,3]),
    picks:[1],at:0,hidden:[],used:false,finished:false};
  const g=createGame(s);g.click('job/retail');
  const old=require('./legacy-counterpress').retailNeedV3.questions[0];
  assert.equal(g.model().picked,1);
  assert.equal(g.model().explanation,old.why);
  assert.deepEqual(g.model().options,old.options);
  button(g,'next');
  for(let i=1;i<4;i++){g.click('opt1');button(g,'next');}
  button(g,'retry');
  assert.deepEqual(g.model().source,courses.retailNeed.questions[g.state.runs.retail.deck[0]].source);
});
test('旧场馆在答卷保留题目、原过关线与历史分数',()=>{
  const s=createGame().state;delete s.venueEdition;
  const old=require('./legacy-venue').venueGear;
  s.runs.venue={id:'venueGear',deck:[0,1,2,3,4,5],orders:Array.from({length:6},()=>[0,1,2,3]),picks:[0],at:0,hidden:[],used:false,finished:false};
  const g=createGame(s);g.click('job/venue');assert.equal(g.model().title,old.questions[0].q);
  assert.equal(g.model().progress.total,6);g.click('next');
  for(let i=1;i<6;i++){g.click(i<4?'opt0':'opt1');button(g,'next');}
  assert.equal(g.state.done.venueGear,4);button(g,'take/venueTime');assert.equal(g.model().progress.total,4);
});
test('换题、二选一确认及错题解析断点可恢复，失败可免费换卷',()=>{
  const g=createGame();button(g,'school');const r=g.state.runs.school,first=r.deck[0];
  button(g,'swap');assert.equal(r.deck[0],first);button(g,'swap');assert.ok(r.deck[0]!==first);
  assert.equal(g.state.tickets.swap,0);const old=[...r.deck];
  solve(g,'school',()=>false);button(g,'retry');assert.ok(r!==g.state.runs.school);
  assert.ok(g.state.runs.school.deck.some(n=>!old.includes(n)));
  g.state.tickets.half=1;button(g,'half');button(g,'half');assert.equal(g.model().hidden.length,2);
  const h=g.model().hidden[0];g.click('opt'+h);assert.equal(g.model().type,'quiz');
  const active=g.state.runs.school;g.click('opt'+active.orders[0].indexOf(0));
  const ng=createGame(JSON.parse(JSON.stringify(g.state)));button(ng,'school');
  assert.equal(ng.model().type,'feedback');assert.equal(ng.model().progress.score,1);
});
test('逐卷回放：所有考场差一分可重考，恰好达线可通过',()=>{
  for(const [id,c] of Object.entries(courses)){
    const lane=Object.keys(jobs).find(k=>[...jobs[k].subjects,jobs[k].exam,...jobs[k].follow].includes(id)) || 'school';
    const g=createGame(), indices=[],counts={};
    for(const [i,q] of c.questions.entries()){
      if(id==='p8' && counts[q.subject]>=2)continue;
      indices.push(i);counts[q.subject]=(counts[q.subject]||0)+1;
      if(indices.length===c.count)break;
    }
    g.state.runs[lane]={id,deck:indices,orders:indices.map(()=>[0,1,2,3]),picks:[],at:0,hidden:[],used:false,finished:false};
    g.click(lane==='school'?'school':'job/'+lane);
    solve(g,lane,i=>i<c.pass-1);
    assert.equal(g.state.runs[lane].ok,false,id);
    button(g,'retry');
    const deck=g.state.runs[lane].deck;
    const wins=new Set();
    if(id==='p8')for(const k of ['math','lang','science'])wins.add(deck.findIndex(i=>c.questions[i].subject===k));
    for(let i=0;wins.size<c.pass;i++)wins.add(i);
    solve(g,lane,i=>wins.has(i));
    assert.equal(g.state.runs[lane].ok,true,id);
  }
});
