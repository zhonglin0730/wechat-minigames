import {chromium} from '@playwright/test';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs,randomFrom,tileCount} from '../src/core/board.ts';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [tag,origin]=process.argv.slice(2),dir='artifacts/rush/pace-'+tag+'/';
await mkdir(dir,{recursive:true});
const ids=process.argv[4]?process.argv[4].split(',').map(Number):[4,35,67,140];
const browser=origin?await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}):null;
async function play(n,seed,rate){
  const level=getLevel(n>72?'journey-'+(n-72):String(n));
  const game=createGame(level,'ltc-1'),rng=randomFrom(seed+n*379);
  const page=await browser?.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[],rounds=[],moves=[];
  const shot=label=>page?.screenshot({path:dir+n+'-'+label+'.jpg',quality:85});
  const get=()=>page?page.evaluate(()=>window.__linkGame):{run:game.snapshot()};
  const cat=n===35?1:n===67?2:0;
  const wait=async ms=>{
    if(page)return page.waitForTimeout(ms);
    while(ms>0){
      const dt=Math.min(ms,100);game.advance(dt);game.assist(cat);ms-=dt;
    }
  };
  if(page){
    page.on('pageerror',e=>errors.push(e.message));
    const status=await page.goto(new URL('?level='+n+'&cat='+cat,origin).href,{timeout:55000});
    console.log(n,status.status(),await page.title());
    assert.equal(status.status(),200);
    await page.waitForFunction(()=>window.__linkGame?.run?.phase==='playing');
  }
  let s=await get(),previous=0,round;
  while(s.run.phase!=='won'&&s.run.phase!=='timeout'){
    if(s.run.phase==='reshuffling'){await wait(600);s=await get()}
    const options=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    let pair=options[Math.floor(rng()**2*Math.min(5,options.length))];
    const gap=Math.round(300+350*rng());
    const delay=Math.round(rate*(1150+1550*rng()+pair.path.turns*570+(options.length<=3?860:0)+(rng()<.17?2500:0)));
    const before=s.run.matchCount;
    await wait(delay);
    s=await get();
    if(s.run.phase==='timeout')break;
    if(s.run.board.cells[pair.a]===null||s.run.board.cells[pair.b]===null)pair=legalPairs(s.run.board)[0];
    for(const id of [pair.a,pair.b]){
      if(id===pair.b)await wait(gap);
      if(page){
        const c=s.controls.find(x=>x.id==='tile-'+id&&!x.disabled);
        await page.touchscreen.tap(c.x+c.w/2,c.y+c.h/2);
      }else game.select(id,true,cat);
    }
    s=await get();
    if(s.run.phase==='timeout')break;
    const {rush,matchCount,lastMatchAt:now,combo}=s.run;
    assert.equal(matchCount,moves.length+1+(rush?.total??0));
    const active=rush.until>now,help=matchCount-before-1;
    if(round&&round.until<=now){
      if(help)round.helps.push(now-round.at);
      round=undefined;
    }
    if(!round&&active){
      round={at:now,until:rush.until,helps:[],remaining:tileCount(s.run.board)/2};rounds.push(round);
      if(rounds.length===1)await shot('start');
    }
    if(round){
      round.until=rush.until;
      if(help&&now!==round.at){
        round.helps.push(now-round.at);
        if(rounds.length===1&&round.helps.length===1){await shot('paw');await wait(140);await shot('after')}
      }
    }
    moves.push({now,gap:now-previous,options:options.length,combo,help,charge:rush.charge,left:Math.max(0,rush.until-now)});
    previous=now;
    if(page)await writeFile(dir+n+'.json',JSON.stringify({rounds,moves,errors}));
  }
  const end=s.run.elapsedMs;
  const summary={n,cat,rate,won:s.run.phase==='won',seconds:Math.round(end/1000),manual:moves.length,rounds:rounds.length,empty:rounds.filter(r=>!r.helps.length).length,helps:s.run.rush?.total??0,details:rounds.map(r=>[r.remaining,Math.round((Math.min(end,r.until)-r.at)/100)/10,...r.helps.map(t=>Math.round(t/100)/10)])};
  if(page){console.log(summary);assert.deepEqual(errors,[]);await page.close()}
  return summary;
}
try{
 const reports=[];
 if(browser){
   const response=await browser.newPage();
   const js=await response.request.get(new URL('game.js',origin).href,{timeout:50000});
   console.log(js.status());assert.equal(js.status(),200);
   assert.deepEqual(await js.body(),await readFile('dist/game.js'));
   await response.close();
   reports.push(...await Promise.all(ids.map(n=>play(n,732,1))));
 }
 else for(const rate of [.6,1,1.35])for(const n of ids){
   const rows=[];for(let i=0;i<50;i++)rows.push(await play(n,732+i*17,rate));
   const sum=k=>rows.reduce((s,x)=>s+Number(x[k]),0);
   console.log(rate,n,'win',sum('won'),'rounds',sum('rounds'),'empty',sum('empty'),'helps',sum('helps'),'secs',Math.round(sum('seconds')/50));
   if(rate===1)console.log(rows[0].details);
   reports.push(...rows);
 }
 await writeFile(dir+'report.json',JSON.stringify({hash:createHash('sha256').update(await readFile('dist/game.js')).digest('hex'),reports},null,2));
}finally{await browser?.close()}
