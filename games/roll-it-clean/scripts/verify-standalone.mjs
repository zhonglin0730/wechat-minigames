import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import {writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,hitRibbon,boardPoint,stageUnit}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))requests.push(r.url());});
 const state=()=>page.evaluate(()=>window.__game);
 await page.goto('file:///workspace/卷个干净-试玩-v9.html');await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__game.art.status==='ready');
 await page.locator('#sound').click();if(await page.locator('#sound').textContent()!=='声音关')throw Error('单文件声音关闭失败');
 await page.reload();await page.waitForFunction(()=>window.__game.art.status==='ready');if(await page.locator('#sound').textContent()!=='声音关')throw Error('单文件刷新丢失声音状态');
 await page.locator('#sound').click();if(await page.locator('#sound').textContent()!=='声音开')throw Error('单文件声音开启失败');
 const soundBox=await page.locator('#sound').boundingBox(),restartBox=await page.locator('#restart').boundingBox();if(soundBox.height<44||Math.abs(soundBox.width-restartBox.width)>1)throw Error('单文件声音按钮尺寸未更新');
 async function clear(){let s=await state();while(s.removed.length<s.ribbons.length){const r=s.ribbons.find(r=>r.id===s.available[0]);let point;for(const u of [.5,.25,.75,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v);if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===r.id)point=p;}if(!point)throw Error('未找到点按位置');const box=await page.locator('#game').boundingBox(),scale=stageUnit(box.width,box.height),display=boardPoint(point.x,point.y);await page.touchscreen.tap(box.x+(box.width-360*scale)/2+display.x*scale,box.y+(box.height-700*scale)/2+display.y*scale);s=await state();}await page.locator('#win').waitFor({state:'visible'});return state();}
 const a=await clear();await page.locator('#next').click();const c=await clear();if(c.total!==a.score+c.score)throw Error('单文件跨关总分错误');await page.reload();await page.waitForFunction(()=>window.__game.art.status==='ready');if((await state()).total!==c.total)throw Error('单文件刷新丢分');await page.screenshot({path:'artifacts/standalone-v9.png'});
 if(errors.length||requests.length)throw Error(JSON.stringify({errors,requests}));writeFileSync('artifacts/standalone-v9-result.json',JSON.stringify({first:a.score,second:c.score,total:c.total,reloadPersists:true,soundButtonChecked:true,soundReloadPersists:true,externalRequests:requests,pageErrors:errors},null,2));console.log('v9 file:// 两关总分、声音开关与刷新保留通过',c.total);
}finally{await browser.close();}
