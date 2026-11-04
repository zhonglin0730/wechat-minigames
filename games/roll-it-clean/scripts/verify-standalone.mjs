import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import {writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,hitRibbon}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))requests.push(r.url());});
 const state=()=>page.evaluate(()=>window.__game),control=id=>page.locator(`#${id}`).tap();
 const ready=()=>page.waitForFunction(()=>window.__game.art.status==='ready');
 await page.goto('file:///workspace/卷个干净-试玩-v11.html');await page.evaluate(()=>localStorage.clear());await page.reload();await ready();
 await control('settings');await control('sound');await control('close');await page.reload();await ready();if((await state()).soundEnabled)throw Error('单文件声音持久化失败');
 await control('start');if(!(await state()).tutorial)throw Error('单文件教学缺失');
 async function clear(){let s=await state();while(s.removed.length<s.ribbons.length){const r=s.ribbons.find(r=>r.id===s.available[0]);let point;for(const u of [.5,.25,.75,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v);if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===r.id)point=p;}if(!point)throw Error('未找到点按位置');const box=await page.locator('#game').boundingBox(),l=s.layout;await page.touchscreen.tap(box.x+l.boardX+point.x*l.boardScale,box.y+l.boardY+point.y*l.boardScale);s=await state();}await page.waitForFunction(()=>window.__game.screen==='win');return state();}
 const a=await clear();await control('next');const c=await clear();if(c.total!==a.score+c.score)throw Error('单文件跨关总分错误');await page.reload();await ready();if((await state()).total!==c.total)throw Error('单文件刷新丢分');await control('start');if((await state()).level!==3||(await state()).tutorial)throw Error('单文件进度或教学恢复错误');await page.screenshot({path:'artifacts/standalone-v11.png'});
 if(errors.length||requests.length)throw Error(JSON.stringify({errors,requests}));writeFileSync('artifacts/standalone-v11-result.json',JSON.stringify({first:a.score,second:c.score,total:c.total,reloadPersists:true,continueLevel:3,tutorialOnce:true,soundReloadPersists:true,externalRequests:requests,pageErrors:errors},null,2));console.log('v11 file:// 首页、教学、两关通关、设置与刷新继续通过',c.total);
}finally{await browser.close();}
