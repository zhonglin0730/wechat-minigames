import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
const evidence=JSON.parse(readFileSync('artifacts/browser-result.json','utf8')),rows=JSON.parse(readFileSync('artifacts/level-metrics.json','utf8')).current;
if(!evidence.difficulty?.all20Touched||evidence.cleared.current.length!==20)throw Error('需要实际20关清空证据后再复核');
const bests=Object.fromEntries(rows.map(m=>[m.level,100*m.ribbons*(m.ribbons+1)/2]));
if(Object.values(bests).reduce((a,b)=>a+b,0)!==evidence.difficulty.perfectTotal)throw Error('真实清关纪录与复核数据不符');
const progress={version:3,bests,currentLevel:20,unlockedLevel:20,tutorialDone:true,soundEnabled:false,freeContinueUsed:false,failureStreaks:{},mistakeRuleSeen:true};
const b=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,hitRibbon}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true,isMobile:false}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///workspace/卷个干净-试玩-v11.html');await page.evaluate(p=>localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(p)),progress);await page.reload();
 await page.waitForFunction(()=>window.__game.art.status==='ready');const state=()=>page.evaluate(()=>window.__game),control=id=>page.locator('#'+id).tap();
 await control('start');await page.waitForTimeout(50);await page.screenshot({path:'artifacts/diff-desktop-level-20.png'});
 const initial=await state();if(initial.level!==20||initial.mistakes.remaining!==4)throw Error('桌面20关规则错误');
 async function blocked(){const s=await state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id)))for(const u of [.5,.25,.75,.1,.9]){const p=paperPoint(r,r.length*u,r.width/2);if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===r.id){const box=await page.locator('#game').boundingBox();await page.touchscreen.tap(box.x+s.layout.boardX+p.x*s.layout.boardScale,box.y+s.layout.boardY+p.y*s.layout.boardScale);return;}}throw Error('没有受阻目标');}
 for(let i=0;i<4;i++){await page.waitForTimeout(700);await blocked();}
 await page.waitForFunction(()=>window.__game.screen==='failure');await page.screenshot({path:'artifacts/diff-desktop-fail.png'});await control('free-continue');const continued=await state();if(!continued.available.includes(continued.continueHint)||continued.combo!==0)throw Error('桌面恢复错误');
 await page.screenshot({path:'artifacts/diff-desktop-continue.png'});await control('pause');await control('home');await control('levels');await page.screenshot({path:'artifacts/diff-desktop-select.png'});
 // 第二轮手机检查复用实际通过的纪录，不改产品数据或几何。
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);const select=await state();for(const c of select.controls){if(c.x<0||c.y<0||(c.x+c.w)*select.viewport.unit>390||(c.y+c.h)*select.viewport.unit>844)throw Error('选关控件越界');}
 await control('level-20');await page.waitForTimeout(100);await page.screenshot({path:'artifacts/diff-review-mobile-20.png'});
 if(errors.length)throw Error(errors.join('\n'));
 writeFileSync('artifacts/difficulty-visual-review.json',JSON.stringify({source:'真实20关通关证据中的最佳分；恢复状态为测试场景初始化，未写入产品',mobile:'390×844',desktop:'1280×900',desktopLevel20:true,desktopFailure:true,desktopContinue:true,desktopSelect20:true,mobileSelectWithinViewport:true,mobileLevel20Rechecked:true,pageErrors:errors},null,2));console.log('第二轮手机/桌面20关、失败、恢复、选关真实渲染复核通过');
}finally{await browser.close();}
