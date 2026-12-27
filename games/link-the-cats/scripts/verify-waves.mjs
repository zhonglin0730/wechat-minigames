import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {legalPairs} from '../src/core/board.ts';

const base=new URL(process.argv[2]);
const folder=(process.argv.includes('--surge')?'artifacts/surge/':'artifacts/waves/')+base.hostname+'/';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:process.argv.includes('--software')?['--disable-gpu']:[]});
const reports=[];
async function play(cat){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().startsWith('canvas:'))console.log(cat,m.text())});
  await page.addInitScript(()=>{
    const create=document.createElement.bind(document);
    const text=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(label,...args){
      if(typeof label==='string'&&label.startsWith('本关帮消 '))window.helpLabel=label;
      return text.call(this,label,...args);
    };
    window.layers=[];
    document.createElement=(tag,...args)=>{
      const el=create(tag,...args);
      if(tag==='canvas')window.layers.push(el);
      if(tag==='canvas')for(const e of ['contextlost','contextrestored']){
        el.addEventListener(e,()=>console.log('canvas:',e,el.width,el.height));
      }
      return el;
    };
  });
  try{
    const [js]=await Promise.all([
      page.waitForResponse(r=>new URL(r.url()).pathname==='/game.js',{timeout:55000}),
      page.goto(new URL('?level=67&cat='+cat,base).href,{timeout:55000})
    ]);
    assert.ok((await js.body()).equals(await readFile('dist/game.js')),'外网脚本版本不同');
    await page.waitForFunction(()=>window.__linkGame?.run?.phase==='playing'&&
      window.__linkGame.controls.some(c=>c.id.startsWith('tile-')&&!c.disabled));
    const read=()=>page.evaluate(()=>window.__linkGame);
    const tap=async(s,i)=>{
      const c=s.controls.find(c=>c.id==='tile-'+i&&!c.disabled);
      await page.touchscreen.tap(c.x+c.w/2,c.y+c.h/2);
    };
    async function match(delay){
      const s=await read();
      const [p]=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      await tap(s,p.a);
      if(delay)await page.waitForTimeout(delay);
      await page.evaluate(()=>new Promise(requestAnimationFrame));
      const held=await read();
      assert.equal(held.run.selected,p.a,'首张 '+cat);
      assert.notEqual(held.run.board.cells[p.b],null);
      await tap(held,p.b);
      await page.evaluate(()=>new Promise(requestAnimationFrame));
      const hand=r=>r.matchCount-(r.rush?.total??0);
      const after=(await read()).run;
      assert.equal(hand(after)-hand(s.run),1);
      if(held.run.rush?.steps===4&&after.rush.steps===5){
        const removed=held.run.board.cells.flatMap((v,i)=>v!==null&&i!==p.a&&i!==p.b&&after.board.cells[i]===null?[i]:[]);
        assert.equal(removed.length,2*(after.rush.total-held.run.rush.total));
        assert.ok(removed.length>=2,'终结技未消牌 '+JSON.stringify({cat,rush:after.rush,left:after.board.cells.filter(v=>v!==null).length/2,phase:after.phase}));
        if(cat===7&&after.rush.rounds===1)assert.equal(new Set(removed.map(i=>held.run.board.cells[i])).size,1);
        if(cat>=6&&after.rush.rounds===2){
          assert.equal(after.rush.assists,1);
          assert.equal(removed.length,6);
          for(const i of removed){
            assert.equal(removed.filter(j=>held.run.board.cells[j]===held.run.board.cells[i]).length%2,0);
          }
        }
        return removed;
      }
    }
    assert.equal((await read()).progress.companion,cat);
    if(cat===4){
      await page.evaluate(()=>{
        const layers=window.layers.filter(el=>el.width>300&&el.height>400);
        if(layers.length<3)throw Error('缺少棋盘缓存');
        for(const layer of layers){
          layer.width=layer.width;
          layer.dispatchEvent(new Event('contextrestored'));
        }
      });
    }
    for(const round of [1,2]){
      while(((await read()).run.rush?.rounds??0)<round)await match(0);
      const init=(await read()).run;
      await page.evaluate(()=>{window.helpLabel=undefined});
      const wait=t=>page.waitForFunction(at=>window.__linkGame.run.elapsedMs>=at,init.rush.until-8000+t);
      let removed;
      for(const t of [800,2160,3500,4850,6290]){
        await wait(t);
        if(t===800)assert.equal(await page.evaluate(()=>window.helpLabel),undefined,'蓄力时不能提前报出上一轮累计');
        removed=await match(280);
      }
      await page.waitForTimeout(180);
      await page.screenshot({path:folder+cat+'-'+round+'.jpg',quality:90});
      const paper=await page.evaluate(()=>{
        const c=document.querySelector('#game'),ctx=c.getContext('2d');
        const data=ctx.getImageData(10,200,370,450).data;
        let count=0;
        for(let i=0;i<data.length;i+=4)if(data[i]>232&&data[i+1]>209&&data[i+2]>164)count++;
        return count;
      });
      if(paper<950)errors.push('猫牌纸面缺失 '+cat+' / '+round+' / '+paper);
      await wait(7500);
      const end=(await read()).run;
      const auto=end.rush.total-init.rush.total;
      const hand=end.matchCount-init.matchCount-auto;
      const report={cat,round,auto,hand,removed,steps:end.rush.steps,left:end.board.cells.filter(x=>x!==null).length/2};
      reports.push(report);console.log(report);
      assert.equal(hand,5);assert.equal(end.rush.steps,5);assert.equal(end.combo,init.combo+5);
      assert.equal(end.finalPairs-(init.finalPairs??0),removed.length/2);
      assert.ok((end.peakReveal??0)>=(init.peakReveal??0));
      assert.equal(end.score-init.score,auto*100+1000*init.combo+3500);
      assert.ok(end.rush.total<=11&&auto<=6&&report.left>=3);
      if(round===2)assert.ok(auto>=3);
      assert.ok(Math.abs(init.remainingMs-end.remainingMs-Math.max(0,end.elapsedMs-init.rush.until))<.01);
      await wait(8200);assert.ok((await read()).run.remainingMs<end.remainingMs);
      report.label=await page.evaluate(()=>window.helpLabel);
      assert.ok(report.label?.startsWith('本关帮消 '+end.rush.total+' 对'),JSON.stringify(report));
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
try{
  if(process.argv.includes('--surge'))for(const cat of [6,7])await play(cat);
  else if(process.argv.includes('--serial'))for(const i of [4,5,6,7,0,1,2,3])await play(i);
  else for(const i of [4,0])await Promise.all([0,1,2,3].map(j=>play(i+j)));
}finally{
  await writeFile(folder+'report.json',JSON.stringify(reports,null,2));
  await browser.close();
}
