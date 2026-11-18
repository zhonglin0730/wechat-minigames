import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const output='artifacts/paper-v1/mainline/home-motion';
await mkdir(output,{recursive:true});
const preview=process.env.PAPER_URL??pathToFileURL(resolve('artifacts/paper-v1/play.html')).href;
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const [width,height] of [[390,844],[320,568]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto(preview);
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  // Re-enter home to start the animation only after images have decoded.
  await page.locator('#settings').click();
  const now=await page.evaluate(()=>Date.now());
  await page.clock.pauseAt(new Date(now+250));
  await page.locator('#close').click({force:true});
  const take=async(label,elapsed)=>{
   await page.clock.runFor(elapsed);
   await page.screenshot({path:`${output}/${label}-${width}.png`});
   return page.locator('#game').evaluate(canvas=>{
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    const fixedEnd=Math.floor(canvas.height*.53)*canvas.width*4;
    let fixed=2166136261,moving=2166136261;
    for(let i=0;i<fixedEnd;i++)fixed=Math.imul(fixed^pixels[i],16777619);
    for(let i=fixedEnd;i<pixels.length;i++)moving=Math.imul(moving^pixels[i],16777619);
    return {fixed,moving};
   });
  };
  const start=await take('entry',80),mid=await take('in-flight',680),end=await take('settled',650);
  assert(start.fixed===mid.fixed&&start.fixed===end.fixed,'The illustration and background must stay still');
  assert.notEqual(start.moving,mid.moving,'Third roll must visibly move');
  assert.notEqual(mid.moving,end.moving,'Third roll must reach the rack');
  console.log(`${width}×${height}: fixed hero with moving and settled third roll`);
  await page.close();
 }
}finally{await browser.close();}
