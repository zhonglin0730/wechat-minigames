import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {legalPairs} from '../src/core/board.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5191').origin;
const output=resolve(import.meta.dirname,'../artifacts/web-startup');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const failures=[];
const core=new Set(['cat-heads-paper-cut.webp','a1-materials.webp']);
const name=url=>new URL(url).pathname.split('/').pop();

async function open(width,height){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,isMobile:width<768});
  const page=await context.newPage();
  const chrome=await context.newCDPSession(page);
  page.on('pageerror',error=>failures.push(error.message));
  const visible=page.locator('#boot');
  const retry=page.getByRole('button',{name:'再试一次'});
  // Capture the painted frame while requests are deliberately held open.
  const capture=async id=>{
    const {data}=await chrome.send('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(output,id+'-'+width+'.png'),Buffer.from(data,'base64'));
  };
  const ready=()=>page.waitForFunction(()=>document.getElementById('boot').hidden&&window.__linkGame?.controls.length);
  const go=()=>page.goto(origin,{waitUntil:'commit'});
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id);
    const c=await page.evaluate(id=>window.__linkGame.controls.find(c=>c.id===id),id);
    const canvas=await page.locator('canvas').boundingBox();
    if(width<768)await page.touchscreen.tap(canvas.x+c.x+c.w/2,canvas.y+c.y+c.h/2);
    else await page.mouse.click(canvas.x+c.x+c.w/2,canvas.y+c.y+c.h/2);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }
  return {context,page,visible,retry,capture,ready,go,tap};
}

async function slowArt(){
  const p=await open(320,568);
  const materials=Promise.withResolvers(),secondary=Promise.withResolvers();
  const requested=new Set(),loaded=new Set();
  p.page.on('response',response=>{if(response.ok())loaded.add(name(response.url()));});
  await p.page.route('**/assets/paper/**',async route=>{
    const file=name(route.request().url());requested.add(file);
    if(file==='a1-materials.webp')await materials.promise;
    else if(!core.has(file))await secondary.promise;
    await route.continue();
  });
  await p.go();
  await p.visible.waitFor();
  assert.equal(await p.page.locator('#boot-status').innerText(),'正在准备棋盘…');
  await p.capture('loading');
  assert.ok([...requested].every(file=>core.has(file)));
  materials.resolve();
  await p.ready();
  await p.capture('early-home');
  await p.tap('start');
  const active=await p.page.evaluate(()=>window.__linkGame.run);
  const [{a,b}]=legalPairs(active.board);
  await p.tap('tile-'+a);await p.tap('tile-'+b);
  assert.equal(await p.page.evaluate(()=>window.__linkGame.run.matchCount),1);
  assert.ok([...loaded].filter(file=>file.endsWith('.webp')).every(file=>core.has(file)));
  await p.capture('play-before-room-art');
  const art=p.page.waitForResponse(response=>name(response.url())==='ch2-6-room-props-atlas.webp'&&response.ok());
  secondary.resolve();await art;
  await p.context.close();
}

async function retryArt(){
  const p=await open(390,844);
  await p.page.route('**/assets/paper/a1-materials.webp*',route=>
    new URL(route.request().url()).searchParams.has('retry')?route.continue():route.abort('failed'));
  await p.go();
  await p.retry.waitFor();
  await p.capture('retry');
  await p.retry.tap();
  await p.ready();
  await p.tap('start');
  assert.equal(await p.page.evaluate(()=>window.__linkGame.run.levelId),'1');
  await p.context.close();
}

async function stalledScript(){
  const p=await open(1440,900);
  const script=Promise.withResolvers();
  await p.page.route('**/game.js',async route=>{await script.promise;await route.abort('failed').catch(()=>{});});
  await p.go();
  await p.retry.waitFor({timeout:12000});
  assert.equal(await p.page.locator('#boot-status').innerText(),'游戏还没加载好');
  await p.capture('script-timeout');
  script.resolve();
  await p.context.close();
}

async function decodeRetry(stall){
  const p=await open(390,844);
  await p.page.addInitScript(stall=>{
    const decode=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(){
      if(this.src.includes('a1-materials.webp')&&!new URL(this.src).searchParams.has('retry')){
        if(stall)return new Promise(resolve=>{window.releaseLateDecode=resolve;});
        return Promise.reject(new Error('decode rejected by test'));
      }
      return decode.call(this);
    };
  },stall);
  await p.go();await p.retry.waitFor({timeout:12000});
  assert.equal(await p.page.locator('#boot-status').innerText(),'棋盘没加载好，请再试一次');
  if(stall){
    await p.page.evaluate(async()=>{window.releaseLateDecode();await new Promise(resolve=>requestAnimationFrame(resolve));});
    assert.equal(await p.page.evaluate(()=>!!window.__linkGame),false,'late decode must not restart or cache failed startup');
  }
  await p.retry.tap();await p.ready();await p.tap('start');
  assert.equal(await p.page.evaluate(()=>window.__linkGame.run.levelId),'1');
  await p.context.close();
}

async function bitmapRetry(mode){
  const p=await open(320,568);
  if(mode==='stall')await p.page.clock.install();
  await p.page.addInitScript(mode=>{
    if(mode==='unavailable'){window.createImageBitmap=undefined;return;}
    const original=window.createImageBitmap.bind(window);
    const read=Response.prototype.blob;
    let target;
    Response.prototype.blob=async function(){
      const data=await read.call(this);
      if(this.url.endsWith('/ch2-6-room-props-atlas.webp'))target=data;
      return data;
    };
    window.createImageBitmap=(source,...args)=>{
      if(source!==target)return original(source,...args);
      if(mode==='reject')return Promise.reject(Error('解码失败测试'));
      return new Promise(resolve=>{window.finishLate=async()=>{
        const image=await original(source);
        resolve(image);
        await new Promise(r=>requestAnimationFrame(r));
        return image.width;
      };});
    };
  },mode);
  const atlas='ch2-6-room-props-atlas.webp',loads=[];
  p.page.on('request',r=>{if(name(r.url())===atlas)loads.push(r.resourceType());});
  await p.page.goto(origin+'/?preview=roof');
  await p.ready();
  if(mode==='stall'){
    await p.page.waitForFunction(()=>!!window.finishLate);
    await p.page.clock.fastForward(25001);
  }
  if(mode!=='unavailable')await p.tap('retry-art');
  await p.tap('room-star');
  assert.match(await p.page.locator('#status').innerText(),/追着星光/);
  if(mode==='stall')assert.equal(await p.page.evaluate(()=>window.finishLate()),0,'超时画面须释放，不能覆盖重试成功的图集');
  assert.deepEqual(loads,mode==='unavailable'?['image']:['fetch','image']);
  await p.context.close();
}

async function reconnectArt(width,height,mode){
  const p=await open(width,height);
  const atlas='ch2-6-room-props-atlas.webp';
  let missing=true,attempts=0;
  const requests=[];
  p.page.on('request',r=>{if(r.url().includes('.webp'))requests.push(name(r.url()));});
  await p.page.route('**/'+atlas+'*',route=>{
    attempts++;
    return missing?route.abort('internetdisconnected'):route.continue();
  });
  await p.page.goto(origin+'/?preview=roof');
  await p.ready();await p.page.waitForFunction(()=>window.__linkGame.controls.some(c=>c.id==='retry-art'));
  assert.equal(await p.page.locator('#room-star').count(),0);
  if(mode==='online'){
    await p.context.setOffline(true);
    await p.page.waitForFunction(()=>!navigator.onLine);
  }
  if(mode==='manual'){
    // The automatic retry also fails. Confirm the manual retry needs no reload.
    await p.page.waitForRequest(r=>name(r.url())===atlas&&new URL(r.url()).searchParams.has('retry'),{timeout:5000});
    await p.page.waitForFunction(()=>window.__linkGame.controls.some(c=>c.id==='retry-art'));
  }
  await p.capture('without-props');
  const checkpoint=requests.length;
  missing=false;
  if(mode==='online')await p.context.setOffline(false);
  if(mode==='manual')await p.tap('retry-art');
  await p.page.waitForFunction(()=>window.__linkGame.controls.some(c=>c.id==='room-star'),null,{timeout:6000});
  await p.tap('room-star');
  assert.match(await p.page.locator('#status').innerText(),/追着星光/);
  await p.page.waitForTimeout(370);
  await p.capture('restored-props');
  assert.equal(attempts,mode==='manual'?3:2);
  assert.deepEqual(requests.slice(checkpoint),[atlas]);
  await p.context.close();
}

try{
  await Promise.all(['unavailable','reject','stall'].map(bitmapRetry));
  await Promise.all([reconnectArt(320,568,'online'),reconnectArt(390,844,'manual'),reconnectArt(1440,900,'auto')]);
  await Promise.all([slowArt(),retryArt(),stalledScript(),decodeRetry(false),decodeRetry(true)]);
  assert.deepEqual(failures,[]);
  const report={origin,blockedArtCanStillPlay:true,reconnectedPropsInteractive:true,coreFailureRetries:true,scriptTimeoutHasRetry:true,decodeFailureRetries:true,lateDecodeCannotReviveFailedLoad:true,bitmapFallback:true,lateBitmapReleased:true,errors:failures};
  await writeFile(resolve(output,'checks.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{await browser.close();}
