// Local Chromium touch play, separate in-memory saves. No wall-clock overrides.
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {chooseEvening} from './evening-play.ts';
import {stars} from '../src/core/game.ts';
import {evenings,shortEvenings,eveningProgress,eveningGoal} from '../src/core/evenings.ts';
import assert from 'node:assert/strict';

const intro=process.argv.includes('--intro'),picks=intro?shortEvenings:evenings;
const out='artifacts/evenings',origin='https://localhost/',errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-proxy-server']});
async function play(n,pace){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const k=picks.indexOf(n),level=getLevel(travelId(n));
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    return u.origin+'/'===origin&&(p==='/'||p==='/game.js'||p.startsWith('/assets/paper/'))?
      r.fulfill({path:'dist'+(p==='/'?'/index.html':p)}):r.abort();
  });
  const read=()=>page.evaluate(()=>window.__linkGame);
  await page.goto(origin+'?level='+n+'&cat='+(intro?0:[2,1,6,0][k]));
  await page.waitForFunction(()=>window.__linkGame?.run?.phase==='playing');
  const start=Date.now(),box=await page.locator('canvas').boundingBox();
  const snap=id=>page.locator('canvas').screenshot({path:out+'/'+n+'-'+id+'.png'});
  async function hit(s,i){
    const r=s.controls.find(c=>c.id==='tile-'+i);
    assert.ok(r,'tile missing '+i);
    await page.touchscreen.tap(box.x+r.x+r.w/2,box.y+r.y+r.h/2);
  }
  let hands=0,miss=0,previous=start,done=0,second=false;
  let s=await read();
  const pairs=s.run.board.cells.filter(x=>x!==null).length/2;
  await page.waitForTimeout(750);await snap('start');
  while(hands+miss<pairs+3){
    const delay=pace*[.84,1.19,.98,1.08,.91][hands%5]+previous-Date.now()-210;
    if(delay>0)await page.waitForTimeout(delay);
    s=await read();
    if(s.run.phase==='reshuffling'){await page.waitForTimeout(700);s=await read();}
    if(s.run.phase!=='playing')break;
    const p=chooseEvening(level,s.run);
    await hit(s,p.a);
    await page.waitForTimeout(195);
    const held=await read();
    if(held.run.selected!==p.a){miss++;console.log('selection changed before hold',n,hands,p.a);continue;}
    assert.equal(held.run.board.cells[p.b],s.run.board.cells[p.a],'reserved partner changed');
    await hit(held,p.b);previous=Date.now();await page.waitForTimeout(125);
    const after=await read();
    if(after.run.matchCount-(after.run.rush?.total??0)===hands){miss++;console.log('miss',n,hands);continue;}
    hands++;s=after;
    assert.equal(s.run.matchCount,hands+(s.run.rush?.total??0));
    const marks=eveningProgress(k,s.run);
    if(hands===2)await snap('playing');
    if(s.run.rush?.rounds===2&&s.run.rush.until>s.run.elapsedMs&&!second){
      second=true;await snap('again');
    }
    if(!done&&marks===eveningGoal(k,s.run)){done=hands;await page.waitForTimeout(540);await snap('target');}
    if(['won','timeout'].includes(s.run.phase))break;
  }
  const row={n,pace,hands,miss,done,auto:s.run.rush?.total,full:s.run.fullHit||false,stars:stars(level,s.run),phase:s.run.phase,seconds:Math.round((Date.now()-start)/1000)};
  console.log(row);
  await page.waitForTimeout(1900);await snap('result');
  await page.close();return row;
}
try{
  const tests=await Promise.allSettled(picks.map((n,i)=>play(n,[6000,4800,7500,3200][i])));
  const rows=tests.map(v=>v.status==='fulfilled'?v.value:{error:String(v.reason?.stack)});
  await writeFile(out+(intro?'/intro-wall.json':'/wall.json'),JSON.stringify({rows,errors},null,2));
  assert.deepEqual(errors,[]);
  for(const t of tests)if(t.status==='rejected')throw t.reason;
  assert.ok(rows.every(r=>!r.miss&&r.done&&r.phase==='won'));
}finally{await browser.close()}
