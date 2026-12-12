'use strict';
const fs=require('node:fs'), path=require('node:path');
const root=__dirname, wxdir=path.join(root,'dist-wechat');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
// 给网页的选品试玩入口准备一份刚打完「顾客需求」的独立存档。
function buyerCheckpoint(){
  const {createGame}=require('./engine');
  const game=createGame(undefined,()=>0.42);
  game.click('job/retail');
  function finishShift(){
    const run=game.state.runs.retail;
    while(!run.finished){
      if(run.picks.length===run.at)game.click('opt'+run.orders[run.at].indexOf(0));
      game.click('next');
    }
  }
  for(const id of ['retailPrice','retailStock','retailExam']){
    game.click('take/'+id);
    finishShift();
  }
  game.click('opt'+game.state.runs.retail.invite.indexOf(0));
  finishShift();
  game.click('take/retailNeed');
  finishShift();
  if(!game.state.done.retailNeed)throw Error('选品试玩起点缺少顾客需求成绩');
  delete game.state.buyer; // 首次打开时再为这位玩家排试岗单的选项。
  // 示例中前一班的日期固定；此后新答的题按实际时间记录。
  Object.assign(game.state.marks.retailExam,{earned:0,answered:0});
  return JSON.stringify(game.state);
}
function engravingCheckpoint(buyer){
  const {createGame}=require('./engine');
  // 这份独立试玩档走完三班的真实交班流程，最后一格从翻面姓名牌换成烫金名牌。
  let seed=18;
  const game=createGame(JSON.parse(buyer),()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  game.click('job/retail');
  for(let batch=0;batch<3;batch++){
    if(batch)game.click('newBatch');
    for(let i=0;i<4;i++){
      if(batch===2 && i===3){
        game.click('changeStock');
      }else{
        const pick=game.state.runs.buyerPick;
        const order=pick?pick.orders[i]:game.state.buyer.order;
        game.click('opt'+order.indexOf(0));
        game.click('take/buyerReview');
      }
      const review=game.state.runs.buyerReview;
      game.click('opt'+review.orders[i].indexOf(0));
      game.click(i===3?'next':'take/buyerPick');
    }
  }
  if(game.model().title!=='刻字的客人回来了')throw Error('刻字试玩档没有到达交班页');
  game.state.buyer.trial.at=0;
  game.state.buyer.receipt.at=0;
  return JSON.stringify(game.state);
}
function pickupCheckpoint(engraving){
  const {createGame}=require('./engine');
  let seed=4;
  const game=createGame(JSON.parse(engraving),()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  game.click('job/retail');game.click('newBatch');
  for(let i=0;i<4;i++){
    if(i){
      const pick=game.state.runs.buyerPick;
      game.click('opt'+pick.orders[i].indexOf(0));
      game.click('take/buyerReview');
    }
    const review=game.state.runs.buyerReview;
    game.click('opt'+review.orders[i].indexOf(0));
    game.click(i===3?'next':'take/buyerPick');
  }
  if(game.model().title!=='拿茶口挪好了')throw Error('剧场试玩档未到达拿茶口交班页');
  return JSON.stringify(game.state);
}
function bundle(entry){
  const mods=['content','returns-retail-a','returns-retail-b','legacy-venue','legacy-counterpress','engine','cabinet','bay','bay-questions','bay-view','runtime',entry];
  const entries=mods.map(m=>JSON.stringify('./'+m)+':function(module,exports,require){\n'+read(m+'.js')+'\n}');
  if(entry==='wechat'){
    const compatCode=fs.readFileSync(path.resolve(root,'../../shared/wechat-compat.cjs'),'utf8');
    entries.push(JSON.stringify('./wechat-compat')+':function(module,exports,require){\n'+compatCode+'\n}');
  }
  return '(function(){const modules={'+entries.join(',')+
    '};const cache={};function require(k){if(!cache[k]){const m={exports:{}};cache[k]=m;modules[k](m,m.exports,require);}return cache[k].exports;}require("./'+entry+'");})();';
}
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>开卷上场</title><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#132c29}canvas{display:block;width:100%;height:100%;touch-action:none}.sr{position:absolute;top:0;left:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}#controls{position:absolute;inset:0;pointer-events:none}#controls button{position:absolute;opacity:0;pointer-events:none}#controls button:focus-visible{opacity:1;background:transparent;color:transparent;outline:3px solid #ffce56;border:0}#notice{position:absolute;bottom:0;color:white;background:#232}</style><canvas aria-label="开卷上场答题机"></canvas><div id="status" class="sr" aria-live="polite"></div><div id="controls"></div><span id="notice"></span><script>'+bundle('web')+'</script></html>';
const textures={'bay.jpg':'jpeg','zhou.png':'png'};
const images=Object.entries(textures).map(([file,type])=>'<img hidden id="'+file+'" src="data:image/'+type+';base64,'+fs.readFileSync(path.join(root,'art',file)).toString('base64')+'">').join('');
const buyer=buyerCheckpoint();
const engraving=engravingCheckpoint(buyer);
const checkpoint='<script type="application/json" id="buyer-checkpoint">'+buyer+'</script>'+
  '<script type="application/json" id="engraving-checkpoint">'+engraving+'</script>'+
  '<script type="application/json" id="pickup-checkpoint">'+pickupCheckpoint(engraving)+'</script>';
fs.writeFileSync(path.join(root,'play.html'),html.replace('<script>',()=>images+checkpoint+'<script>'));
fs.mkdirSync(wxdir,{recursive:true});
for(const file of Object.keys(textures))fs.copyFileSync(path.join(root,'art',file),path.join(wxdir,file));
fs.writeFileSync(path.join(wxdir,'game.js'),bundle('wechat'));
fs.writeFileSync(path.join(wxdir,'game.json'),JSON.stringify({deviceOrientation:'portrait'}));
function sound(notes){
  const rate=16000, step=1200, len=step*notes.length, out=Buffer.alloc(44+2*len);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);
  out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);
  out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(len*2,40);
  for(let i=0;i<len;i++){const t=i%step;out.writeInt16LE(Math.round(2600*Math.sin(2*Math.PI*notes[Math.floor(i/step)]*t/rate)*Math.min(1,t/60)*(1-t/step)),44+2*i);}
  return out;
}
for(const [k,n] of Object.entries({right:[540,810],wrong:[195,135],finish:[440,550,660,880],
  roll:[320,480,360,560],pick:[660],step:[784],double:[660,880,1100]}))fs.writeFileSync(path.join(wxdir,k+'.wav'),sound(n));
const rootCfg=JSON.parse(read('project.config.json'));
fs.writeFileSync(path.join(wxdir,'project.config.json'),JSON.stringify({
  description:rootCfg.description||'开卷上场 · 微信小游戏',
  projectname:rootCfg.projectname||'quiz-ticket',
  compileType:'game',
  miniprogramRoot:'./',
  appid:process.env.WECHAT_APPID||rootCfg.appid||'touristappid',
  setting:rootCfg.setting||{es6:true},
  packOptions:{ignore:[{type:'glob',value:'**/*.md'}]},
},null,2));
const budget=512*1024;
(async ()=>{
  const {auditWechatPackage}=await import('../../shared/wechat-audit.mjs');
  const report=await auditWechatPackage({
    distDir:wxdir,
    title:'开卷上场',
    gameKey:'quiz-ticket',
    orientation:'portrait',
    mainBudgetBytes:budget,
  });
  console.log('Web 单文件已生成。微信主包 '+report.main.totalBytes+' / '+budget+' 字节');
})().catch(err=>{console.error(err);process.exitCode=1;});
