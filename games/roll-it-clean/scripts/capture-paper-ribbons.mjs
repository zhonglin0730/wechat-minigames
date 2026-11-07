import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
const result=await build({stdin:{contents:"export {parseProgress} from './src/core/progress';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {parseProgress}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const progress={...parseProgress(undefined,{},'off',20),unlockedLevel:20,currentLevel:5,tutorialDone:true,mistakeRuleSeen:true};
 await page.addInitScript(p=>localStorage.setItem('roll-it-clean:save:v3:paper-v2',JSON.stringify(p)),progress);
 await page.goto('http://127.0.0.1:4173');await page.waitForFunction(()=>window.__game?.art.status==='ready');
 await page.locator('#start').click();await page.waitForFunction(()=>window.__game?.screen==='playing');
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await mkdir('artifacts/paper-v1',{recursive:true});await page.screenshot({path:'artifacts/paper-v1/paper-ribbons-level5-fixture.png'});
}finally{await browser.close();}
