import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {legalPairs,tileCount} from '../src/core/board.ts';
const base=new URL(process.argv[2]),local=base.hostname==='127.0.0.1';
const folder='artifacts/rush/'+(local?'local':'public')+'/';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[],games=[];
async function play(width,levels){
    const page=await browser.newPage({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    const script=await page.request.get(new URL('game.js',base).href);
    assert.deepEqual(await script.body(),await readFile('dist/game.js'));
    await page.addInitScript(()=>{
      window.taps=[];window.audioStarts=[];
      addEventListener('pointerdown',()=>{
        const run=window.__linkGame.run;
        window.down={cells:run.board.cells.slice(),selected:run.selected,time:run.elapsedMs};
      },true);
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.sampleRate===22050)audioStarts.push([performance.now(),this.playbackRate.value,args[0]-this.context.currentTime]);
        return start.call(this,...args);
      };
      addEventListener('pointerup',()=>{const t=performance.now();requestAnimationFrame(()=>taps.push([t,performance.now()-t]))},true);
    });
    for(const n of levels){
      const shot=name=>page.screenshot({path:folder+width+'-'+n+'-'+name+'.jpg',quality:87});
      const state=()=>page.evaluate(()=>window.__linkGame);
      const cat=({12:1,27:2,35:3,67:4,73:5,118:6,140:7})[n]??0;
      await page.goto(new URL('?level='+n+'&cat='+cat,base).href);
      await page.waitForFunction(()=>window.__linkGame?.controls.length);
      let s=await state(),manual=0,auto=0;
      assert.equal(s.run.levelId,n>72?'journey-'+(n-72):String(n));
      const start=tileCount(s.run.board);
      await shot('begin');
      let expired=0;
      turns:while(s.run.phase!=='won'){
        if(s.run.phase==='reshuffling'){
          await page.waitForFunction(()=>window.__linkGame.run.phase==='playing');s=await state();
        }
        if((n===1&&manual===1&&!auto)||s.run.rush?.until-s.run.elapsedMs>=7900&&!auto)await page.waitForTimeout(670);
        else if(manual<12)await page.waitForTimeout(82);
        s=await state();
        const [pair]=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
        assert.ok(pair);
        // The cat keeps playing during the solver's search. Never tap an
        // expired plan, and still check every pair once the first tap lands.
        if(s.run.rush?.until>s.run.elapsedMs){
          const current=await state();
          if(current.run.matchCount!==s.run.matchCount){s=current;continue}
        }
        for(const j of [pair.a,pair.b]){
          const t=s.controls.find(x=>x.id==='tile-'+j&&!x.disabled);assert.ok(t);
          if(manual<12&&j===pair.b)await page.waitForTimeout(82);
          await page.touchscreen.tap(t.x+t.w/2,t.y+t.h/2);
          if(j===pair.a&&s.run.rush?.until>s.run.elapsedMs){
            const down=await page.evaluate(()=>window.down);
            if(down.cells[pair.a]===null||down.cells[pair.b]===null){
              // Only a target already gone BEFORE pointerdown can be replanned.
              expired++;s=await state();
              // The old coordinate can now hit a tile in the layer below.
              assert.equal(down.selected,null);
              assert.equal(s.run.matchCount-s.run.rush.total,manual);
              if(s.run.selected!==null){
                const held=s.controls.find(t=>t.id==='tile-'+s.run.selected&&!t.disabled);
                assert.ok(held);
                await page.touchscreen.tap(held.x+held.w/2,held.y+held.h/2);
                s=await state();
                assert.equal(s.run.selected,null);
                assert.equal(s.run.matchCount-s.run.rush.total,manual);
              }
              continue turns;
            }
            const held=await state();
            assert.equal(held.run.selected,j,JSON.stringify({n,manual,pair,down:down.time,previous:down.selected}));
            assert.notEqual(held.run.board.cells[pair.b],null);
          }
        }
        await page.evaluate(()=>new Promise(requestAnimationFrame));
        s=await state();manual++;
        assert.equal(s.run.matchCount,manual+(s.run.rush?.total??0),JSON.stringify({width,n,manual,auto,selected:s.run.selected,rush:s.run.rush,pair,now:s.run.elapsedMs}));
        if(s.run.rush?.total>auto){
          if(!auto){await shot('help');await page.waitForTimeout(145);await shot('after')}
          auto=s.run.rush.total;
        }
        if([1,8,10].includes(manual))await shot(manual);
      }
      assert.equal(start/2,manual+auto);assert.equal(s.screen,'result');
      assert.ok(s.run.rush);
      assert.equal(s.run.rush.total,auto);
      assert.ok(auto<=Math.min(11,Math.floor(start/8)));
      if(n===1)assert.equal(auto,1);
      else assert.ok(auto>0,'第 '+n+' 关未触发帮消');
      const data=await page.evaluate(()=>({taps,audioStarts}));
      assert.ok(data.audioStarts.length);
      const sorted=data.taps.map(x=>x[1]).sort((a,b)=>a-b);
      const item={width,n,manual,auto,expired,screen:s.screen,p95:sorted[Math.floor(sorted.length*.95)]};
      games.push({...item,...data});console.log(JSON.stringify(item));
    }
    await page.close();
}
try{
  const sets=[[1,4,27,73],[2,5,35,118],[3,12,67,140]];
  for(const width of local?[390,320]:[390]){
    await Promise.all(sets.map(levels=>play(width,levels)));
  }
  games.sort((a,b)=>b.width-a.width||a.n-b.n);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();await writeFile(folder+'report.json',JSON.stringify({errors,games},null,2));
}
