'use strict';
const { courses, jobs, theaterPickup } = require('./content');
const returns = {...require('./returns-retail-a'), ...require('./returns-retail-b')};
const oldCourses = {...require('./legacy-venue'), ...require('./legacy-counterpress')};
function courseFor(r) {
  if (typeof r.legacy === 'string') return oldCourses[r.legacy];
  return r.legacy ? oldCourses[r.id] : courses[r.id];
}

const schoolGroups = [['p1'], ['p2','p3'], ['p4','p5'], ['p6','p7'], ['p8'], ['j1']];
const stages={p1:'小一',p2:'小二',p3:'小三',p4:'小四',p5:'小五',p6:'小六',p7:'小六',p8:'小升初',j1:'初一'};
const buyerPapers=['buyerReview','buyerPick'];
function continuationKind(exam, paper) {
  if (exam === 'p8') {
    if (paper === 'j1') return 'next';
    return schoolGroups.some(group => group.includes(paper)) ? null : 'cross';
  }
  const job = Object.values(jobs).find(j => j.exam === exam);
  if (job.follow.includes(paper)) return 'next';
  if (job.exam === paper || job.subjects.includes(paper) ||
      (job === jobs.retail && buyerPapers.includes(paper))) return null;
  return 'cross';
}
function visitTime(mark, at, session) {
  const sameDay = new Date(mark.earned).toDateString() === new Date(at).toDateString();
  if (mark.session === session) return sameDay ? '当次' : '跨日继续';
  return sameDay ? '当天重开后' : '隔日回访';
}
const shortUmbrellaHook='短伞一天没卖，明天撤不撤？';
const giltTag={id:'locker-tag',option:1};
const bottledTea={id:'theater-cup',option:0};
const action = (id, label, detail = '') => ({ id, label, detail });
const productKey = lot => lot.id+'/'+lot.option;
const isStockDecision=(r,i)=>Boolean(r.stockChoices?.[i] || (i===0 && r.carryIn));
const earnsPoint=(r,i)=>isStockDecision(r,i) || r.orders[i][r.picks[i]]===0;
function firstReceipt(lot){
  return courses.buyerPick.questions.find(q=>q.id===lot.id).receipts[lot.option];
}
function priorActionLabel(lot, prior){
  const options=prior.returning ? returns[lot.id][lot.option].options : firstReceipt(lot).options;
  return options[prior.action];
}
function receiptFor(lot){
  const first=firstReceipt(lot);
  if(!lot.prior)return first;
  const story=returns[lot.id][lot.option], prior=lot.prior;
  const [reaction,best,why]=(prior.returning?story.later:story.next)[prior.action];
  // 计分沿用首项正确的试卷格式，处理记录则始终用故事中的固定行动序号。
  const actionIds=[best,...[0,1,2,3].filter(i=>i!==best)];
  return {product:first.product,q:story.q,why,actionIds,options:actionIds.map(i=>story.options[i]),
    source:{label:first.product+' · 回访单',text:'上次：'+priorActionLabel(lot,prior)+'\n'+reaction}};
}
function shuffle(items, random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function createGame(saved, random = Math.random) {
  const s = saved || { version: 1, done: {}, runs: {}, previous: {}, tickets: { half: 0, swap: 1 }, marks: {}, sessions: 0 };
  if(!s.venueEdition){
    if(s.runs.venue) s.runs.venue.legacy=true;
    s.venueEdition=2;
  }
  if(!s.counterpressEdition){
    for(const lane of ['retail','media']) if(s.runs[lane])s.runs[lane].legacy=true;
  } else if(s.counterpressEdition===2 && s.runs.retail?.id==='stockPro' && !s.runs.retail.legacy){
    s.runs.retail.legacy='stockProV2';
  } else if([2,3].includes(s.counterpressEdition) && s.runs.retail?.id==='retailNeed' && !s.runs.retail.legacy){
    s.runs.retail.legacy='retailNeedV3';
  }
  s.counterpressEdition=4;
  if(s.buyer && !s.buyer.lots){
    if(!s.buyer.trial)s.buyer.lots=[];
    else if(s.runs.buyerPick)s.runs.buyerPick.legacy='buyerPickV1';
  }
  if(s.buyer?.lots && !s.buyer.lastActions){
    s.buyer.lastActions={};
    // 旧档只保存了仍在卷上的答键。保留已发题面，并恢复可核实的处理。
    const review=s.runs.buyerReview;
    if(review?.firstLot!==undefined){
      review.picks.forEach((slot,i)=>{
        const lot=s.buyer.lots[review.firstLot+i];
        lot.prior=null;
        lot.decision=review.orders[i][slot];
        s.buyer.lastActions[productKey(lot)]={returning:false,action:lot.decision};
      });
      const current=s.buyer.lots[review.firstLot+review.at];
      if(current)current.prior=null;
    }
  }
  // 旧版将领证后任意一道题都记作进阶。只保留原记录能证明的时间和去向。
  for(const [id,m] of Object.entries(s.marks)){
    if(!m.next)continue;
    const kind=continuationKind(id,m.next);
    if(kind==='next')continue;
    if(kind==='cross')m.cross={id:m.next,at:m.answered,session:m.nextSession};
    delete m.next;
    delete m.answered;
    delete m.nextSession;
  }
  s.sessions++;
  let screen = 'home', lane = 'school', prompt = '';
  const job = () => jobs[lane];
  const run = () => s.runs[lane];
  const passed = id => Object.hasOwn(s.done,id);
  const isExam = id => id === 'p8' || Object.values(jobs).some(j => j.exam === id);
  const courseActions = ids => ids.map(id => action('take/'+id,courses[id].name,
    courses[id].count+' 题 · 答对 '+courses[id].pass+' 题'));
  function offerBuyerShift() {
    if(lane==='retail' && passed('stockPro') && passed('retailNeed') && !s.buyer)
      s.buyer={order:shuffle([0,1,2,3],random),lots:[],lastActions:{}};
  }
  const stamp=()=>({at:Date.now(),session:s.sessions});
  const pendingShortUmbrella=r=>r.id==='buyerReview' && r.at===0 && r.deck[0]===0 && !s.buyer?.receipt;
  const linked=()=>Array.isArray(s.buyer?.lots);
  function openCurrentReceipt(){
    const r=run();
    if(r?.firstLot===undefined || screen!=='play')return;
    const lot=s.buyer.lots[r.firstLot+r.at];
    if(lot && !Object.hasOwn(lot,'prior'))lot.prior=s.buyer.lastActions[productKey(lot)] || null;
  }
  function stockChoiceFor(shelf){
    const history=shelf.receipts.map((_,option)=>s.buyer.lastActions[productKey({id:shelf.id,option})]);
    const keep=history.findIndex(prior=>prior?.returning);
    if(keep<0)return;
    const unseen=history.findIndex((prior,option)=>!prior &&
      !s.buyer.lots.some(lot=>lot.id===shelf.id && lot.option===option));
    const swap=unseen>=0?unseen:(keep+1)%history.length;
    return {keep,swap,fresh:unseen>=0,prior:history[keep]};
  }
  function offerStockChoice(){
    const r=run();
    if(r?.id!=='buyerPick' || !linked() || r.legacy || r.picks.length!==r.at || r.hidden.length || r.stockChoices?.[r.at])return;
    const choice=stockChoiceFor(courses.buyerPick.questions[r.deck[r.at]]);
    if(!choice)return;
    r.stockChoices??={};
    r.stockChoices[r.at]=choice;
  }
  function nextReviewLot(){
    const review=s.runs.buyerReview;
    return review ? review.firstLot+review.picks.length : 0;
  }
  function nextShiftVisit(){
    const buyer=s.buyer;
    if(!buyer?.lots)return;
    const last=buyer.lots[buyer.lots.length-1];
    if(s.runs.buyerPick?.carryIn && last?.id===bottledTea.id && last.option===bottledTea.option &&
      last.prior?.returning===false && last.prior.action===0 && last.decision===0){
      return {stock:bottledTea,title:'拿茶口挪好了',body:'你给付过钱的人留了出口。下一场铃响，前六个人顺手拿了茶，第七个却停在架边。',
        label:'去看第七个人在等什么'};
    }
    const reviewed=buyer.lastActions?.[productKey(giltTag)];
    if(reviewed?.returning===false && reviewed.action===0 && buyer.lastActions['locker-tag/0']?.returning &&
      buyer.lots.some(lot=>lot.id===giltTag.id && lot.option===giltTag.option && !lot.prior && lot.decision===0)){
      return {stock:giltTag,title:'刻字的客人回来了',body:'你让他圈的那张字样还夹在单上。他带着刻好的名牌，来取纸样了。',label:'看他最后刻了哪个字'};
    }
  }
  function visitResult(visit){
    return {type:'result',visual:'retail',title:visit.title,kicker:'本班结算 · 回单 '+s.runs.buyerReview.score+'/4',
      body:visit.body,actions:[action('newBatch',visit.label,'下一班 · 第一张回单'),action('home','先收工','回单留在柜台')]};
  }
  function hasTheaterQueue(pick,slot,shelf){
    if(!pick.carryIn || slot<2 || shelf.id!=='theater-cup')return false;
    const prior=s.buyer.lastActions['theater-cup/0'];
    return prior?.returning===false && prior.action===0;
  }
  function nextCounter(pick,slot){
    const shelf=courses.buyerPick.questions[pick.deck[slot]];
    const choice=pick.stockChoices?.[slot] || stockChoiceFor(shelf);
    let label=shelf.visit, detail=shelf.lead;
    if(choice){
      const old=shelf.receipts[choice.keep].product, other=shelf.receipts[choice.swap].product;
      if(slot===1)detail=old+'，要换成'+other+'吗？';
      else{
        label='留'+old+'，还是试'+other+'？';
        detail='上回：'+priorActionLabel({id:shelf.id,option:choice.keep},choice.prior);
      }
    }else if(hasTheaterQueue(pick,slot,shelf)){
      detail=theaterPickup.lead;
    }else if(slot>1){
      const known=shelf.receipts.findIndex((_,option)=>s.buyer.lastActions[productKey({id:shelf.id,option})]);
      if(known>=0){
        const lot={id:shelf.id,option:known};
        detail='上回你选了「'+priorActionLabel(lot,s.buyer.lastActions[productKey(lot)])+'」';
      }
    }
    return {...action('take/buyerPick',label,detail),preview:true};
  }
  function shiftActions(){
    const lots=s.buyer.lots, pick=s.runs.buyerPick, review=s.runs.buyerReview;
    const actions=[];
    const next=nextReviewLot();
    if(next<lots.length)actions.push(action('take/buyerReview','看试卖回单',firstReceipt(lots[next]).product));
    else if(review?.finished && !review.ok)
      actions.push(action('take/buyerReview','重考回单','重看这一批的四张回单'));
    if(pick?.carryIn && pick.picks.length<pick.deck.length && review?.firstLot===0 && next===pick.picks.length){
      actions.push(nextCounter(pick,next));
    }else if(!pick || pick.picks.length<4)
      actions.push(action('take/buyerPick','挑下一款',pick?'已挑 '+pick.picks.length+'/4':'新一班试卖'));
    else if(pick.finished && !pick.ok)
      actions.push(action('take/buyerPick','重考选款','原有回单继续保留'));
    if(pick?.finished && pick.ok && review?.finished && next===lots.length && review.ok)
      actions.push(action('newBatch','再挑一批','另选四款商品试卖'));
    return actions;
  }
  function buyerActions() {
    if(linked())return shiftActions();
    return buyerPapers.filter(id=>!passed(id)).map(id=>{
      const r=s.runs[id], name=courses[id].name;
      if(r?.finished)return action('take/'+id,'重考'+name,'免费换卷');
      if(r)return action('take/'+id,'继续'+name,'已答 '+r.picks.length+'/4');
      return action('take/'+id,name,'4 题 · 答对 3 题');
    });
  }
  function buyerDesk() {
    const [receipt,pick]=buyerPapers;
    let body='两份卷都已通过。';
    if(linked()){
      const visit=nextShiftVisit();
      if(visit && shiftActions().some(a=>a.id==='newBatch'))return visitResult(visit);
      const lot=s.buyer.lots[nextReviewLot()];
      if(lot){
        const name=firstReceipt(lot).product;
        const prior=Object.hasOwn(lot,'prior')?lot.prior:s.buyer.lastActions[productKey(lot)];
        body=prior?'「'+name+'」的客人回来了。上次你选了「'+priorActionLabel(lot,prior)+'」。':'你挑的「'+name+'」交回了试卖单。';
      }
      else if(!s.runs.buyerReview?.finished || !s.runs.buyerPick?.finished)body='挑好下一款，店里就会留下它的试卖回单。';
      else if(!s.runs.buyerReview.ok || !s.runs.buyerPick.ok)body='本批试卖已结束，可免费重考。';
    } else if(!s.buyer.receipt)body=shortUmbrellaHook;
    else if(!passed(receipt) || !passed(pick))body='回单和选款分别记分，随时可以接着上次的题。';
    return {type:'menu',visual:'retail',kicker:'门店选品助理',title:'选品排班',body,
      actions:[...buyerActions(),...(!linked() && buyerPapers.every(passed)?[action('newBatch','再挑一批')]:[]),...courseActions(available()),action('home','先收工')]};
  }
  function openBuyerPaper(id) {
    lane=id;
    const r=run();
    if(linked() && id==='buyerReview' && (!r || r.finished)){
      const next=nextReviewLot();
      start(id,undefined,next<s.buyer.lots.length?next:r.firstLot);
    } else if(!r || r.finished)start(id);
    else {
      if(r.fromInvite && r.at===0 && r.picks.length===1)r.at=1;
      screen='play';prompt='';
    }
    openCurrentReceipt();
    offerStockChoice();
  }
  function available() {
    if (lane === 'school') {
      const group = schoolGroups.find(g => g.some(id => !passed(id)));
      return group ? group.filter(id => !passed(id)) : [];
    }
    const j = job();
    const left = j.subjects.filter(id => !passed(id));
    if(!passed(j.exam))return j.subjects.length-left.length<2 ? left : [j.exam];
    return [...j.follow.filter(id=>!passed(id)),...left];
  }
  function start(id, firstOrder, firstLot, openingQuestion) {
    const c = courses[id];
    let deck;
    if(firstLot!==undefined){
      deck=Array.from({length:c.count},(_,i)=>i);
    }else{
      const last = s.previous[id] || [];
      const indices = shuffle(c.questions.map((_,i) => i),random)
        .sort((a,b) => Number(last.includes(a))-Number(last.includes(b)));
      deck = indices.slice(0,c.count);
      if (id === 'p8') deck = shuffle(['math','lang','science'].flatMap(k =>
        indices.filter(i => c.questions[i].subject === k).slice(0,2)), random);
      const teaser=id==='p1' || id==='j1' || id==='venueGear' || id==='buyerReview' || jobs.venue.follow.includes(id) || Object.values(jobs).some(j=>j.follow[0]===id);
      if (openingQuestion!==undefined || firstOrder || (teaser && !s.previous[id])){
        const first=openingQuestion??0;
        deck=[first,...indices.filter(i=>i!==first).slice(0,c.count-1)];
      }
      s.previous[id] = deck.slice();
    }
    const stage=lane==='school'?(id==='p8'||id==='j1'?stages[id]:stages['p'+(1+Object.keys(s.done).filter(k=>/^p[1-7]$/.test(k)).length)]):'';
    s.runs[lane] = { id, stage, deck, orders:deck.map(()=>shuffle([0,1,2,3],random)), picks:[], at:0,
      hidden:[], used:false, finished:false };
    if(firstOrder)run().orders[0]=firstOrder;
    if(firstLot!==undefined)run().firstLot=firstLot;
    if(id==='buyerPick' && s.buyer?.trial && !linked())run().legacy='buyerPickV1';
    screen = 'play';
    prompt = '';
  }
  function finish(r) {
    const c = courseFor(r);
    const right = r.deck.filter((n,i)=>earnsPoint(r,i));
    r.score = right.length;
    r.ok = right.length >= c.pass && (r.id !== 'p8' ||
      ['math','lang','science'].every(k=>right.some(i=>c.questions[i].subject===k)));
    r.finished = true;
    if(r.ok && r.id===job()?.exam)r.invite=shuffle([0,1,2,3],random);
    if (r.ok && !passed(r.id)) {
      s.done[r.id] = r.score;
      if (isExam(r.id)) {
        r.gift=idIsFirstAward(r.id);
        if(r.gift)s.tickets.half++;
        s.marks[r.id] = { earned:Date.now(), session:s.sessions };
      }
    }
    offerBuyerShift();
    screen = lane==='retail' && r.ok && s.buyer && !s.buyer.trial ? 'buyerInvite' : 'result';
  }
  function idIsFirstAward(id){
    return id==='p8' || !Object.values(jobs).some(j=>s.marks[j.exam]);
  }
  function recordContinuation(r) {
    if(r.id==='buyerPick' && linked()){
      const option=r.orders[r.at][r.picks[r.at]];
      s.buyer.lots.push({id:courseFor(r).questions[r.deck[r.at]].id,option});
    }
    if(r.firstLot!==undefined){
      const lot=s.buyer.lots[r.firstLot+r.at];
      if(!Object.hasOwn(lot,'decision')){
        const choice=r.orders[r.at][r.picks[r.at]], receipt=receiptFor(lot);
        lot.decision=receipt.actionIds ? receipt.actionIds[choice] : choice;
        s.buyer.lastActions[productKey(lot)]={returning:Boolean(lot.prior),action:lot.decision};
      }
    }
    if(r.id==='buyerReview' && r.at===0 && (r.firstLot===0 || r.deck[0]===0) && s.buyer?.trial && !s.buyer.receipt)
      s.buyer.receipt=stamp();
    if(r.carryIn && r.at===0)return;
    for(const [id,m] of Object.entries(s.marks)){
      if(m.next)continue;
      const kind=continuationKind(id,r.id);
      if(kind==='next' && r.at===0){
        m.next=r.id; m.answered=Date.now(); m.nextSession=s.sessions;
      }else if(kind==='cross' && !m.cross){
        m.cross={id:r.id,...stamp()};
      }
    }
  }
  function enter(which) {
    lane=which;
    if(lane==='retail' && linked()){
      // 关闭浏览器可能停在揭晓画面，回到柜台时先把刚答的一题结清。
      for(const id of buyerPapers){
        const paper=s.runs[id];
        if(paper){lane=id;advanceBuyerAnswer(paper);}
      }
      lane=which;
    }
    if(job() && run()?.id===job().exam && run().ok && !run().invite)
      run().invite=shuffle([0,1,2,3],random);
    screen=run() ? (run().finished?'result':'play') : 'select';
    if(lane==='retail'){
      offerBuyerShift();
      if(s.buyer)screen=s.buyer.trial?'buyerDesk':'buyerInvite';
    }
    prompt='';
    if (lane==='school' && !run() && !passed('p1')) start('p1');
  }
  function model() {
    const home = { type:'home',title:'开卷上场',visual:'school',body:'',actions:[
      action('school','小学入学',s.runs.school?'接着上次的课':'从春游点名到初一'),
      action('jobs','高考后上班','体验档 · 8/12，离录取差一题'),
      action('records','试玩手记','本机成绩与续玩记录')] };
    if(screen==='home') return home;
    if(screen==='records') {
      const lines = Object.entries(s.marks).map(([id,m]) => {
        const j=Object.values(jobs).find(j=>j.exam===id);
        const label=j?j.qualification:'小学毕业';
        const cross=m.cross ? visitTime(m,m.cross.at,m.cross.session)+'跨线试了「'+courses[m.cross.id].name+'」，' : '';
        const next=m.next ? visitTime(m,m.answered,m.nextSession)+'答了「'+courses[m.next].name+'」' : '未答进阶卷';
        return label+' · '+cross+next;
      });
      if(s.buyer){
        const {trial,offDuty,receipt}=s.buyer;
        let note='已收到试岗单';
        if(trial)note=offDuty?'伞题已答，已收工':'伞题已答';
        if(receipt){
          const previous=offDuty||trial;
          const differentDay=new Date(receipt.at).toDateString()!==new Date(previous.at).toDateString();
          const when=differentDay?'另一天':receipt.session!==previous.session?'当天重开后':'当次';
          note+='，'+when+'答了首张回单';
        }
        lines.push('门店选品助理 · '+note);
      }
      return {type:'menu',title:'试玩手记',visual:'school',kicker:'本机记录',body:lines.join('。') || '取得毕业证或岗位资格后，这里会记下你是否答了下一卷的第一题。', actions:[action('home','回到机台')]};
    }
    if(screen==='jobs') return {type:'menu',title:'高中毕业，去上班',kicker:'高考体验档　8 / 12',body:'录取线 9 分。挑一份想试的工作。',visual:'venue',actions:Object.entries(jobs).map(([k,j])=>action('job/'+k,j.name,j.subjects.map(x=>courses[x].name).join(' · ')))};
    const r=run(), visual=lane==='school'?'school':(lane==='venue' && r && job().follow.includes(r.id)?'device':lane);
    if(screen==='buyerDesk')return buyerDesk();
    if(screen==='buyerInvite'){
      const first=courses.buyerPick.questions[0];
      const grade=r?.ok?courseFor(r).name+' '+r.score+'/'+r.deck.length:'已完成库存进阶和顾客需求';
      return {type:'invitation',title:'门店选品助理',kicker:grade,invitationLabel:'试岗单 · 挑试卖款 1/4',
        body:first.q,source:first.source,visual:'retail',options:s.buyer.order.map(i=>first.options[i]),hidden:[],
        actions:[...courseActions(available()),action('home','先收工')]};
    }
    if(screen==='select'){
      const ids=available();
      const title=lane==='school'?'选一门课':job().name;
      const guide=job()?'三科任选两科，各答对 3/4 即可考'+job().qualification+'。':'挑选下一门课。';
      return {type:'menu',title,kicker:lane==='school'?'春游课表':'上岗课表',visual,body:ids.length?(lane==='school'?'挑选下一门课。':guide):'这段试玩已完成。',actions:ids.length?courseActions(ids):[action('home','回到机台')]};
    }
    const c=courseFor(r);
    if(screen==='result' && buyerPapers.includes(lane)){
      const actions=buyerActions().filter(a=>a.id!=='take/'+lane ||
        lane==='buyerReview' && linked() && nextReviewLot()<s.buyer.lots.length);
      const visit=nextShiftVisit();
      if(visit && actions.some(a=>a.id==='newBatch'))return visitResult(visit);
      if(!r.ok)actions.unshift(action('retry','免费换卷再考'));
      actions.push(action('desk','回到选品排班'),action('home','先收工'));
      return {type:'result',title:r.ok?'这卷过了':'再试一卷',kicker:c.name,visual:'retail',
        body:r.score+' / '+c.count+'　过关线 '+c.pass+'。'+(buyerPapers.every(passed)?'选款、回单两卷都已通过。':''),
        actions};
    }
    if(screen==='result') {
      const award=r.ok && isExam(r.id);
      const ids=available();
      let title=r.ok?'这卷过了':'再试一卷';
      if(award) title=lane==='school'?'小学毕业':job().qualification;
      if(award && job()){
        const follow=courses[job().follow[0]];
        const first=follow.questions[0];
        const receipt=r.score+'/'+r.deck.length+' · 已获资格'+(r.gift?' · 二选一卡 +1':'');
        return {type:'invitation',title,kicker:receipt,body:first.q,source:first.source,
          invitationLabel:(lane==='venue'?'设备岗':follow.name)+' · 第 1 题',visual:lane==='venue'?'device':lane,
          options:r.invite.map(i=>first.options[i]),hidden:[],actions:[action('home','先收好成绩')]};
      }
      const note=r.id==='p8'?'，三科各须答对至少 1 题':'';
      let body=r.score+' / '+c.count+'　过关线 '+c.pass+note+'。';
      if(r.id==='p8') {
        const labels={math:'数学',lang:'语文',science:'科学'};
        body+=' '+Object.entries(labels).map(([key,name])=>{
          const hits=r.deck.filter((n,i)=>c.questions[n].subject===key && r.orders[i][r.picks[i]]===0);
          return name+' '+hits.length+'/2';
        }).join('　')+'。';
      }
      if(award && r.gift) body+=' 获得二选一卡。';
      if(award && lane==='school') body+=' 两队人数一样，验票怎么会差两分钟？';
      if(lane==='venue' && r.ok && r.id==='gearLink' && ids.includes('gearFault')){
        ids.splice(ids.indexOf('gearFault'),1);
        ids.unshift('gearFault');
        body+=' 故障判断先考：'+courses.gearFault.questions[0].q;
      }
      let actions;
      if(!r.ok) actions=[action('retry','免费换卷再考'),action('home','回到机台')];
      else if(ids.length) actions=[...courseActions(ids),action('home','先收好成绩')];
      else actions=[action(lane==='school'?'jobs':'home',lane==='school'?'试试高考后上班':'回到机台'),action('records','看看试玩手记')];
      if(lane==='retail' && r.ok && s.buyer?.trial)actions.unshift(action('desk','回到选品排班'));
      return {type:'result',title,kicker:c.name,body,visual,actions};
    }
    const lot=r.firstLot===undefined?null:s.buyer.lots[r.firstLot+r.at];
    const q=lot?receiptFor(lot):c.questions[r.deck[r.at]],order=r.orders[r.at];
    const picked=r.picks[r.at], feedback=picked!==undefined;
    const choice=r.stockChoices?.[r.at];
    const scene=!choice && hasTheaterQueue(r,r.at,q)?theaterPickup:q;
    if(choice && !feedback){
      const old=q.receipts[choice.keep].product, other=q.receipts[choice.swap].product;
      const last=priorActionLabel({id:q.id,option:choice.keep},choice.prior);
      return {type:'menu',visual:'retail',equalActions:true,kicker:'挑试卖款 · 第 '+(r.at+1)+' / '+c.count+' 格',title:'这格货架留给谁？',
        body:'上回给「'+old+'」选了「'+last+'」。这班只有一格，选哪款都得一分。',
        actions:[action('keepStock','照旧上'+old,'看老客回来怎么说'),
          action('changeStock',(choice.fresh?'试新货 · ':'换款 · ')+other,choice.fresh?'看它的第一张试卖回单':'接着看这款的回单')]};
    }
    const score=r.picks.filter((v,i)=>earnsPoint(r,i)).length;
    let streak=0;
    for(let i=r.picks.length-1;i>=0 && earnsPoint(r,i);i--) if(!isStockDecision(r,i))streak++;
    const actions=[];
    if(feedback) actions.push(action('next',r.at===r.deck.length-1?'看成绩':'下一题'));
    else if(!r.used && !isExam(r.id)) {
      for(const [k,label] of [['half','二选一卡'],['swap','换题卡']])
        if(s.tickets[k]>0 && (k!=='swap'||(!lot && !pendingShortUmbrella(r) && c.questions.length>r.deck.length)))
          actions.push(action(k,prompt===k?'确认使用'+label:label+' ×'+s.tickets[k]));
    }
    const trialFeedback=feedback && r.fromInvite && r.at===0;
    let explanation=feedback?scene.why:'';
    if(feedback && linked() && buyerPapers.includes(lane)){
      const routes=shiftActions().filter(a=>a.id.startsWith('take/'));
      if(r.at===r.deck.length-1)routes.unshift(action('next','看成绩'));
      actions.splice(0,actions.length,...routes,action('home','先收工'));
      if(lane==='buyerPick'){
        const product=q.receipts[order[picked]].product;
        const lot=s.buyer.lots[s.buyer.lots.length-1], prior=s.buyer.lastActions[productKey(lot)];
        explanation=prior && scene===q?'「'+product+'」又上架了。上回你选了「'+priorActionLabel(lot,prior)+'」。': '你上架了「'+product+'」。'+scene.why;
      }
    } else if(trialFeedback){
      actions.splice(0,1,...buyerActions(),action('home','先收工'));
      explanation='长伞的十二把是一单。门店先试能收进侧袋的短款。'+shortUmbrellaHook;
    }
    return {type:feedback?'feedback':'quiz',title:scene.q,source:scene.source,kicker:(r.stage?r.stage+' · ':'')+c.name+(lot?' · '+q.product:''),visual:buyerPapers.includes(lane)?'retail':visual,
      options:order.map(i=>q.options[i]), picked,answer:feedback?order.indexOf(0):undefined,
      hidden:r.hidden,explanation,streak,
      progress:{at:r.at+1,total:c.count,score,points:Boolean(r.stockChoices || r.carryIn)},actions};
  }
  function advanceBuyerAnswer(r){
    if(r.finished || r.picks.length!==r.at+1)return;
    if(r.picks.length===r.deck.length)finish(r);
    else {r.at++;r.hidden=[];}
  }
  function leaveLinkedAnswer(){
    if(screen==='play' && linked() && buyerPapers.includes(lane))advanceBuyerAnswer(run());
  }
  function click(id) {
    if(id==='home'){
      if((buyerPapers.includes(lane)||screen==='buyerDesk') && s.buyer?.trial && !s.buyer.receipt && !s.buyer.offDuty)
        s.buyer.offDuty=stamp();
      leaveLinkedAnswer();
      screen='home';prompt='';return;
    }
    if(id==='records'){screen='records';return;}
    if(id==='jobs'){screen='jobs';return;}
    if(id==='school'){enter('school');return;}
    if(id.startsWith('job/') && jobs[id.slice(4)]){enter(id.slice(4));return;}
    const r=run();
    if(id==='desk' && screen==='result' && s.buyer?.trial && (buyerPapers.includes(lane)||lane==='retail')){
      lane='retail';screen='buyerDesk';prompt='';return;
    }
    const dest=id.startsWith('take/')?id.slice(5):'';
    if(id==='newBatch' && (screen==='buyerDesk' || screen==='result' && buyerPapers.includes(lane)) && buyerPapers.every(passed) &&
      (!linked() || shiftActions().some(a=>a.id===id))){
      const visit=nextShiftVisit();
      s.buyer.lots=[];s.buyer.lastActions??={};delete s.runs.buyerPick;delete s.runs.buyerReview;
      if(visit){
        lane='buyerPick';
        start(lane,undefined,undefined,courses.buyerPick.questions.findIndex(q=>q.id===visit.stock.id));
        const pick=run();
        pick.carryIn=true;
        pick.picks.push(pick.orders[0].indexOf(visit.stock.option));
        recordContinuation(pick);
        advanceBuyerAnswer(pick);
        openBuyerPaper('buyerReview');
      }else openBuyerPaper('buyerPick');
      return;
    }
    if(linked() && buyerPapers.includes(dest) && s.buyer.trial &&
      (screen==='buyerDesk' || buyerPapers.includes(lane) &&
        (screen==='result' || screen==='play' && r.picks.length===r.at+1)) &&
      shiftActions().some(a=>a.id===id)){
      leaveLinkedAnswer();
      openBuyerPaper(dest);return;
    }
    if(!linked() && buyerPapers.includes(dest) && s.buyer?.trial && !passed(dest) &&
      (screen==='buyerDesk'||(screen==='result' && buyerPapers.includes(lane) && lane!==dest)||
       (screen==='play' && r?.fromInvite && r.at===0 && r.picks.length===1))){
      openBuyerPaper(dest);return;
    }
    if(screen==='buyerInvite' && /^opt[0-3]$/.test(id)){
      lane='buyerPick';
      start(lane,s.buyer.order);
      run().fromInvite=true;
      run().picks.push(Number(id.slice(3)));
      s.buyer.trial=stamp();
      recordContinuation(run());return;
    }
    if(screen==='result' && job() && r?.id===job().exam && r.ok){
      const match=/^opt([0-3])$/.exec(id);
      if(match){
        start(job().follow[0],r.invite);
        const next=run();
        next.picks.push(Number(match[1]));
        recordContinuation(next);
      }
      return;
    }
    if(dest && !buyerPapers.includes(lane) && ['select','result','buyerInvite','buyerDesk'].includes(screen) && available().includes(dest)){
      if(r?.id===dest && !r.finished){screen='play';prompt='';}
      else start(dest);
      return;
    }
    if(screen==='result' && id==='retry' && !r.ok){start(r.id,undefined,r.firstLot);offerStockChoice();return;}
    if(screen!=='play') return;
    if(id==='next' && r.picks.length>r.at) {
      if(linked() && buyerPapers.includes(lane)){
        leaveLinkedAnswer();
        if(!r.finished && r.firstLot!==undefined && !s.buyer.lots[r.firstLot+r.at]){
          lane='retail';screen='buyerDesk';
        }else {openCurrentReceipt();offerStockChoice();}
      }else if(r.fromInvite && r.at===0){
        r.at++;lane='retail';screen='buyerDesk';prompt='';
      } else if(r.at+1===r.deck.length) finish(r);
      else {r.at++; r.hidden=[];}
      return;
    }
    if(r.picks.length>r.at)return;
    const choice=r.stockChoices?.[r.at];
    if(choice){
      if(id!=='keepStock' && id!=='changeStock')return;
      const option=id==='keepStock'?choice.keep:choice.swap;
      r.picks.push(r.orders[r.at].indexOf(option));
      recordContinuation(r);
      advanceBuyerAnswer(r);
      if(nextReviewLot()===s.buyer.lots.length-1)openBuyerPaper('buyerReview');
      else {lane='retail';screen='buyerDesk';}
      return;
    }
    const opt=/^opt([0-3])$/.exec(id);
    if(opt && !r.hidden.includes(+opt[1])) {
      r.picks.push(+opt[1]); recordContinuation(r); prompt=''; return;
    }
    if(['half','swap'].includes(id) && s.tickets[id]>0 && !isExam(r.id) && !r.used) {
      if(id==='swap' && (r.firstLot!==undefined || pendingShortUmbrella(r)))return;
      if(prompt!==id){prompt=id;return;}
      const order=r.orders[r.at];
      if(id==='half') r.hidden=shuffle([0,1,2,3].filter(i=>order[i]!==0),random).slice(0,2);
      else {
        const spare=courseFor(r).questions.map((_,i)=>i).filter(i=>!r.deck.includes(i));
        if(!spare.length)return;
        r.deck[r.at]=shuffle(spare,random)[0];r.orders[r.at]=shuffle([0,1,2,3],random);
        s.previous[r.id]=r.deck.slice();
        offerStockChoice();
      }
      r.used=true;s.tickets[id]--;prompt='';
    }
  }
  return {state:s,model,click};
}
module.exports={createGame};
