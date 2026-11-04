import { chromium } from '@playwright/test';
import { writeFileSync, mkdirSync, renameSync } from 'node:fs';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({recordVideo:{dir:'artifacts/video',size:{width:390,height:844}},viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>window.__game);
function assert(value,message){if(!value)throw Error(message);}
async function tap(x,y){const b=await page.locator('canvas').boundingBox();const s=Math.min(b.width/360,b.height/620);await page.touchscreen.tap(b.x+(b.width-360*s)/2+x*s,b.y+(b.height-620*s)/2+y*s);}
async function choose(n){await page.locator('#levels').click();await page.locator('#picker button').nth(n-1).click();}
async function clear(){while(true){const s=await state();if(s.removed.length===s.ribbons.length)break;const id=s.available[0];assert(id,'无合法操作');const r=s.ribbons.find(r=>r.id===id);await tap(r.x+(r.axis==='h'?r.length:r.width)/2,r.y+(r.axis==='v'?r.length:r.width)/2);assert((await state()).removed.includes(id),`真实点击未移除 ${id}`);}await page.locator('#win').waitFor({state:'visible'});}
await page.goto('http://localhost:5173');await page.waitForTimeout(1600);await page.screenshot({path:'artifacts/level-01.png'});
await tap(150,289);await page.waitForTimeout(130);let s=await state();assert(!s.removed.length&&s.feedback.highlighted.includes('b'),'压住反馈错误');await page.screenshot({path:'artifacts/blocked.png'});
await clear();await page.screenshot({path:'artifacts/clear.png'});
await choose(2);await page.waitForTimeout(1600);await page.screenshot({path:'artifacts/level-02.png'});
await tap(150,294);await page.waitForTimeout(180);s=await state();assert(!s.removed.length&&s.feedback.path==='a'&&s.feedback.highlighted.includes('gate'),'挡路反馈错误');await page.screenshot({path:'artifacts/path-blocked.png'});
await clear();await page.screenshot({path:'artifacts/level-02-clear.png'});
await choose(3);await page.screenshot({path:'artifacts/level-03.png'});await tap(84,280);assert((await state()).available.includes('long'),'短条未释放长条');await tap(150,314);await page.waitForTimeout(410);await page.screenshot({path:'artifacts/roll.png'});assert((await state()).available.length===3,'长条未释放双向分支');await page.waitForTimeout(650);await page.screenshot({path:'artifacts/unlocked.png'});
await choose(6);await page.screenshot({path:'artifacts/level-06.png'});await clear();
await choose(10);await page.screenshot({path:'artifacts/level-10.png'});await clear();
await choose(8);await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(200);await page.screenshot({path:'artifacts/desktop.png'});
// 固定时间逐帧采集收卷，真实触摸触发，不通过状态钩子移除。
mkdirSync('artifacts/roll-sequence',{recursive:true});
const sequence=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
sequence.on('pageerror',e=>errors.push(e.message));
await sequence.clock.install({time:new Date('2026-11-04T12:00:00Z')});
await sequence.goto('http://localhost:5173');
await sequence.clock.pauseAt(new Date('2026-11-04T12:00:01Z'));
await sequence.locator('#levels').click();await sequence.locator('#picker button').nth(2).click();
async function sequenceTap(x,y){const b=await sequence.locator('canvas').boundingBox(),s=Math.min(b.width/360,b.height/620);await sequence.touchscreen.tap(b.x+(b.width-360*s)/2+x*s,b.y+(b.height-620*s)/2+y*s);}
await sequenceTap(84,280);await sequence.clock.runFor(900);
await sequence.screenshot({path:'artifacts/roll-sequence/before.png'});
await sequenceTap(150,314);
let previous=0;
for(const ms of [16,100,200,300,400,500,600,680,740,800,860]){await sequence.clock.runFor(ms-previous);previous=ms;await sequence.screenshot({path:`artifacts/roll-sequence/${String(ms).padStart(3,'0')}ms.png`});}
await sequence.close();
await context.close();renameSync(await page.video().path(),'artifacts/roll.webm');
writeFileSync('artifacts/browser-result.json',JSON.stringify({chrome:'/usr/bin/google-chrome',viewport:'390x844',firstLevelCleared:true,secondLevelCleared:true,tenthLevelCleared:true,coveredTapRejected:true,pathBlockedTapRejected:true,blockersHighlighted:true,pathTraceShown:true,longRibbonUnlockedBranches:true,sixthLevelCleared:true,desktopChecked:true,rollSequenceFrames:12,video:'artifacts/roll.webm',pageErrors:errors},null,2));
await browser.close();assert(!errors.length,errors.join('\n'));console.log('手机压住、挡路反馈、1/2/6/10 关真实点击清空、爆点和桌面验收通过');
