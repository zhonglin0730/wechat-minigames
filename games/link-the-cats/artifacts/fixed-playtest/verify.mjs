import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {legalPairs} from '../../src/core/board.ts';
import {SAVE_KEY} from '../../src/platform/store.ts';

const [mode,origin,oldOrigin,revision='stable']=process.argv.slice(2);
const path=name=>resolve(import.meta.dirname,name+'.json');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu','--no-proxy-server']});
const mobile={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
const navigate={waitUntil:'domcontentloaded',timeout:60000};
const gameReady=page=>page.waitForFunction(()=>window.__linkGame?.controls.length>0);
const run=page=>page.evaluate(()=>window.__linkGame.run);
const stored=page=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);

async function tap(page,id){
  const control=await page.evaluate(id=>window.__linkGame.controls.find(c=>c.id===id&&!c.disabled),id);
  assert.ok(control,id);
  const canvas=await page.locator('canvas').boundingBox();
  await page.touchscreen.tap(canvas.x+control.x+control.w/2,canvas.y+control.y+control.h/2);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
}

async function makeProgress(page,url){
  assert.equal((await page.goto(url,navigate)).status(),200);
  await gameReady(page);
  await tap(page,'start');
  const pair=legalPairs((await run(page)).board)[0];
  await tap(page,'tile-'+pair.a);
  await tap(page,'tile-'+pair.b);
  // The first cat can catch a pair while the next navigation is in flight.
  // Freeze the exact position used to check the transfer and its resume.
  await tap(page,'pause');
  const raw=await stored(page);
  assert.ok(raw);
  const saved=JSON.parse(raw).active;
  assert.equal(saved.phase,'paused');
  assert.equal(saved.matchCount-(saved.rush?.total??0),1);
  return saved;
}

async function verifyResume(page,expected){
  await gameReady(page);
  await tap(page,'start');
  const resumed=await run(page);
  assert.equal(resumed.runId,expected.runId);
  assert.equal(resumed.matchCount,expected.matchCount);
  assert.deepEqual(resumed.board,expected.board);
}

try{
  if(mode==='before'){
    const context=await browser.newContext(mobile);
    const page=await context.newPage();
    const saved=await makeProgress(page,origin);
    await context.storageState({path:path('synthetic-browser')});
    await writeFile(path('synthetic-run'),JSON.stringify(saved));
    console.log(JSON.stringify({phase:'before',origin,matchCount:saved.matchCount}));
  }else{
    const expected=JSON.parse(await readFile(path('synthetic-run'),'utf8'));
    const context=await browser.newContext({...mobile,storageState:path('synthetic-browser')});
    const page=await context.newPage();
    const resumeOrigin=mode==='migrate'?oldOrigin:origin;
    await page.goto(resumeOrigin,navigate);
    await verifyResume(page,expected);
    if(mode==='migrate')await makeProgress(page,origin);
    const release=await (await page.request.get(origin+'/release.json')).json();
    assert.equal(release.revision,revision);
    const migration=await browser.newContext(mobile);
    const legacy=await migration.newPage();
    const legacyRun=await makeProgress(legacy,oldOrigin);
    await legacy.goto(oldOrigin+'/transfer',navigate);
    const oldRaw=await stored(legacy);
    assert.deepEqual(JSON.parse(oldRaw).active.board,legacyRun.board);
    await legacy.getByRole('button',{name:'带进度去新地址'}).click();
    await legacy.getByRole('button',{name:'导入进度'}).waitFor();
    assert.equal(new URL(legacy.url()).origin,origin);
    assert.equal(new URL(legacy.url()).hash,'');
    await legacy.getByRole('button',{name:'导入进度'}).click();
    await legacy.waitForURL(origin+'/',navigate);
    assert.equal(await stored(legacy),oldRaw);
    await verifyResume(legacy,legacyRun);

    if(mode!=='migrate')await tap(page,'pause');
    const protectedRaw=await stored(page);
    const differentSave=JSON.parse(oldRaw);
    differentSave.sound=!JSON.parse(protectedRaw).sound;
    await context.addInitScript(({key,value,from})=>{
      if(location.origin===from)localStorage.setItem(key,value);
    },{key:SAVE_KEY,value:JSON.stringify(differentSave),from:oldOrigin});
    await page.goto(oldOrigin+'/transfer',navigate);
    await page.getByRole('button',{name:'带进度去新地址'}).click();
    await page.getByText('新地址已有进度，已保留。').waitFor();
    assert.equal(await stored(page),protectedRaw);
    const report={origin,oldOrigin,resumeOrigin,release:release.revision,resumedAfterRedeploy:true,
      migratedActiveBoard:true,existingProgressPreserved:true};
    await writeFile(path('verification'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report));
  }
}finally{
  await browser.close();
}
