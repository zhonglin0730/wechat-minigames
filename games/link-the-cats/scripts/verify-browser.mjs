import {chromium} from '@playwright/test';
import {pairPlayer} from './replay-pair.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {copyBoard,findPath,isExposed,legalPairs,removePair,tileCount} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {getLevel,campaignLevels} from '../src/content/levels.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {threadColor} from '../src/render/game-table.ts';
const out=resolve(import.meta.dirname,'../artifacts/campaign');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={kind:'real-browser-input-and-solver-replay',humanPlaytest:false,wechatDevice:false,checks:[],screenshots:[],errors:[],levels:[]};
const url=process.env.LINK_THE_CATS_URL??'http://127.0.0.1:5190/';
let context,page,width;
async function start(w,h,fixture,entry=url){
 width=w;context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<768,deviceScaleFactor:1});
 if(fixture)await context.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:SAVE_KEY,value:JSON.stringify(fixture)});
 page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));
 await page.goto(entry);await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
}
async function state(){return page.evaluate(()=>window.__linkGame);}
async function tap(id){
 await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:4000});
 const p=await page.evaluate(id=>{const c=window.__linkGame.controls.find(c=>c.id===id),r=document.querySelector('canvas').getBoundingClientRect();return{x:r.x+c.x+c.w/2,y:r.y+c.y+c.h/2};},id);
 if(width<768)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
}
async function shot(name){await page.screenshot({path:resolve(out,name+'.png')});report.screenshots.push(name+'.png');}
async function verifySharedSave(){
 await start(360,740);
 const old=page;
 const stored=()=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
 async function second(entry='',skipEvent=false){
  page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  if(skipEvent)await page.addInitScript(()=>addEventListener('storage',e=>e.stopImmediatePropagation(),true));
  await page.goto(url+entry);
  await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  return page;
 }
 // Simulate a WebView receiving pagehide before its pending storage event.
 const sleeper=await second('',true);
 await tap('start');
 const first=await second();
 await tap('start');
 const delayed=await second('',true);
 page=first;
 await tap('tile-6');await tap('tile-7');
 await tap('pause');
 const current=(await state()).run;
 assert.equal(current.matchCount,1);
 const stable=await stored();
 page=sleeper;
 const sleeping=await state();
 assert.equal(sleeping.screen,'game');
 assert.equal(sleeping.run.runId,current.runId);
 assert.equal(sleeping.run.matchCount,0);
 await page.evaluate(()=>dispatchEvent(new Event('pagehide')));
 await page.waitForFunction(()=>window.__linkGame.screen==='read-error');
 assert.equal(await stored(),stable);
 // Force the write guard to run even without a storage event.
 page=delayed;
 assert.equal((await state()).screen,'home');
 await tap('start');
 assert.equal((await state()).screen,'read-error');
 assert.deepEqual(JSON.parse(await stored()).active.board,current.board);
 await second('?level=67');
 assert.equal((await state()).run.levelId,'67');
 await tap('hint');
 assert.equal((await state()).run.hintsUsed[0],true);
 assert.equal(JSON.parse(await stored()).active.levelId,'1');
 page=old;
 assert.equal((await state()).screen,'read-error');
 assert.equal(await page.locator('#retry-read').textContent(),'读取新进度');
 await shot('newer-progress');
 await page.evaluate(()=>dispatchEvent(new Event('pagehide')));
 assert.equal(await stored(),stable);
 await tap('retry-read');assert.equal((await state()).screen,'home');
 await tap('start');
 const resumed=(await state()).run,prior=JSON.parse(stable).active;
 assert.equal(resumed.runId,prior.runId);
 assert.equal(resumed.score,prior.score);
 assert.deepEqual(resumed.board,prior.board);
 assert.equal(resumed.matchCount,prior.matchCount);
 assert.equal(resumed.phase,'playing');
 report.checks.push({sameRunNewerBoard:true,lateStorageEvent:true,playingPageHidden:true,oldPageHidden:true,previewIsolated:true});
 await context.close();
}
async function tapCoveredCorner(controls){
 const tiles=controls.filter(c=>c.id.startsWith('tile-')).reverse();
 const canvas=await page.locator('canvas').boundingBox();
 for(const tile of tiles.filter(t=>t.disabled)){
  for(const dx of [.25,.75])for(const dy of [.25,.75]){
   const x=tile.x+dx*tile.w,y=tile.y+dy*tile.h;
   const front=tiles.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h);
   if(front!==tile)continue;
   if(width<768)await page.touchscreen.tap(canvas.x+x,canvas.y+y);else await page.mouse.click(canvas.x+x,canvas.y+y);
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('被压着'));
   return;
  }
 }
 assert.fail('the board must show part of a covered cat');
}
async function checkBounds(){
 const geometry=await page.evaluate(()=>({vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
 assert.ok(geometry.sw<=geometry.vw&&geometry.sh<=geometry.vh,JSON.stringify(geometry));
 const s=await state();for(const control of s.controls){assert.ok(control.x>=-1&&control.y>=-1&&control.x+control.w<=s.width+1&&control.y+control.h<=s.height+1,'control outside: '+control.id);}
}
async function checkOverlay(){
 const ok=await page.evaluate(()=>{
  const controls=window.__linkGame.controls,nodes=document.querySelectorAll('#controls button');
  return controls.length===nodes.length&&controls.every((c,i)=>{
   const node=nodes[i];
   return node.id===c.id&&node.textContent===c.label&&node.disabled===!!c.disabled&&
    node.getAttribute('aria-pressed')===(c.pressed===undefined?null:String(c.pressed))&&
    ['left','top','width','height'].every((k,j)=>Math.abs(parseFloat(node.style[k])-[c.x,c.y,c.w,c.h][j])<.01);
  });
 });
 assert.ok(ok,'buttons must match the visible board in order, position and state');
}
async function choose(id){await tap('levels');
 const chapter=Math.floor((Number(id)-1)/12);
 let current=Math.floor((Number((await state()).controls.find(c=>c.id.startsWith('level:')).id.slice(6))-1)/12);
 while(current!==chapter){await tap(current>chapter?'chapter-prev':'chapter-next');current+=current>chapter?-1:1;}
 await tap('level:'+id);if((await state()).screen==='confirm')await tap('confirm-restart');}
async function replay(){
 const level=getLevel((await state()).run.levelId);
 const limit=level.stages.reduce((sum,s)=>sum+s.witness.length*2+1,2);
 const playPair=await pairPlayer(page,width<768);
 for(let step=0;step<limit;step++){
  let s=await state();if(s.screen==='result')return s;
  assert.equal(s.screen,'game','unexpected screen');
  if(s.run.phase==='transition'||s.run.phase==='reshuffling'){
   await page.waitForFunction(()=>window.__linkGame.run.phase==='playing'||window.__linkGame.screen==='result',{},{timeout:4000});continue;
  }
  assert.equal(s.run.phase,'playing');
  const pair=legalPairs(s.run.board)[0];assert.ok(pair,'no legal pair without recovery');
  const {replan}=await playPair(s,pair);
  if(replan)report.checks.push({level:level.number,replannedBeforePress:[pair.a,pair.b]});
 }
 throw Error('bounded replay exceeded');
}

async function verifyCatMilestones(){
 for(const [level,owned,newCat] of [[20,[0],1],[40,[0,1],2],[60,[0,1,2],3]]){
  const progress=freshProgress();
  progress.growth.cleared=level-1;progress.growth.tickets=4;progress.owned=owned;
  await start(390,844,progress);
  await tap('cats');await tap('recruit');
  assert.equal(await page.locator('#use-ticket').isDisabled(),true);
  await tap('recruit-back');await tap('back');await tap('start');
  assert.equal((await replay()).progress.growth.cleared,level);
  if(level===20){
   assert.equal((await state()).gift,true);
   await shot('first-gift-390');await tap('next');
   assert.equal((await state()).progress.companion,newCat);
  }else{
   await tap('home');await tap('cats');await tap('recruit');
   await page.evaluate(()=>{Math.random=()=>.99;});
   await tap('use-ticket');
   assert.ok((await state()).progress.owned.includes(newCat));
   await shot('recruit-after-'+level+'-390');
  }
  await context.close();
 }
 report.checks.push({catMilestones:[20,40,60],firstGift:20});
}
try{
 if(process.argv.includes('--growth-only'))await verifyCatMilestones();
 else {
 if(!process.argv.includes('--home-only')){
  const roster=freshProgress();roster.owned=[0,1,2,3,4,5,6,7];
  await start(390,844,roster);
  await page.evaluate(()=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...coords){
    if(image.src?.endsWith('/a1-home-cats-s.webp')){
     const cell=image.naturalWidth/4;
     window.__coverCat=Math.round(coords[0]/cell)+Math.round(coords[1]/cell)*4;
    }else if(image.src?.endsWith('/a1-orange-front-s.webp'))window.__coverCat=0;
    return draw.call(this,image,...coords);
   };
  });
  for(let id=0;id<8;id++){
   await tap('cats');await tap('cat:'+id);await tap('back');
   assert.equal((await state()).progress.companion,id);
   await page.waitForFunction(id=>window.__coverCat===id,id);
   await shot('a1-cover-cat-'+id+'-390');
  }
  await context.close();
  await start(320,568,roster);
  for(const id of [1,5]){
   await tap('cats');await tap('cat:'+id);await tap('back');
   assert.equal((await state()).progress.companion,id);
   await checkBounds();await shot('a1-cover-cat-'+id+'-320');
  }
  await context.close();
  report.checks.push({a1CoverRoster:8,companionSwitch:true});
  await start(390,844);
  await shot('a1-home-390');await tap('start');await checkBounds();await shot('a1-game-390');
  for(let level=1;level<=3;level++){
   const result=await replay();
   assert.equal(result.progress.growth.cleared,level);
   if(level<3)await tap('next');
  }
  await checkBounds();await shot('a1-result-390');await tap('curtain-room');
  await page.locator('#room-curtain').waitFor();
  assert.match(await page.locator('#status').innerText(),/阳光窗台.*已摆 1/);
  await tap('room-curtain');await page.waitForTimeout(490);
  assert.equal(await page.locator('#room-curtain').getAttribute('aria-pressed'),'true');
  await shot('a1-room-390');await tap('room-back');
  assert.equal((await state()).screen,'result');
  assert.equal((await state()).progress.growth.cleared,3);await context.close();
  report.checks.push({courtyardLoop:true,startToRoomThroughClear:3,curtainOpenedFromResult:true});
  for(const cleared of [0,3,6,9,12,72]){
   const progress=freshProgress();progress.growth.cleared=cleared;
   await start(390,844,progress);await tap('room');await checkBounds();
   if(cleared>0)await page.locator(cleared===72?'#room-star':'#room-curtain').waitFor();
   assert.match(await page.locator('#status').innerText(),new RegExp('已摆 '+Math.min(4,Math.floor(cleared/3))+' / 4 件'));
   if(cleared<3)assert.equal(await page.locator('#room-curtain').count(),0);
   if(cleared<6)assert.equal(await page.locator('#room-plant').count(),0);
   if(cleared<9)assert.equal(await page.locator('#room-basket').count(),0);
   if(cleared<12)assert.equal(await page.locator('#room-chime').count(),0);
   if(cleared===72){
    for(const [index,name] of ['屋顶星夜','暖灯茶室','绿植阳台','软垫客厅','手作书桌','阳光窗台'].entries()){
     assert.match(await page.locator('#status').innerText(),new RegExp(name));
     await shot('room-chapter-'+(6-index)+'-390');
     if(index<5)await tap('room-prev');
    }
    assert.equal(await page.locator('#room-prev').isDisabled(),true);
    await tap('room-next');assert.match(await page.locator('#status').innerText(),/手作书桌/);
   }else await shot('room-progress-'+cleared+'-390');
   if(cleared===3){
    const curtain=page.locator('#room-curtain');
    await tap('room-item-curtain');
    assert.equal(await curtain.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#room-item-curtain').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#status').innerText(),/阳光照进来了/);
    await page.waitForTimeout(490);
    await shot('curtain-open-390');
    await tap('room-curtain');
    assert.equal(await curtain.getAttribute('aria-pressed'),'false');
    assert.match(await page.locator('#status').innerText(),/窗帘拉回来了/);
   }
   if(cleared===6){
    await tap('room-item-plant');
    assert.match(await page.locator('#status').innerText(),/凑过去闻花盆/);
    await page.waitForTimeout(660);
    await shot('plant-sniff-390');
    await page.waitForFunction(()=>!document.querySelector('#status').textContent.includes('凑过去闻花盆'));
    await tap('room-plant');
    assert.match(await page.locator('#status').innerText(),/凑过去闻花盆/);
   }
   if(cleared===9){
    await tap('room-basket');
    assert.equal(await page.locator('#room-basket').getAttribute('aria-pressed'),'true');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('窝进睡篮了'));
    await shot('basket-resting-390');await tap('room-basket');
    assert.match(await page.locator('#status').innerText(),/窝进睡篮了/);
   }
   if(cleared===12){
    const pixels=()=>page.evaluate(()=>{
     const {x,y,w,h}=window.__linkGame.controls.find(c=>c.id==='room-chime');
     const pet=window.__linkGame.controls.find(c=>c.id==='pet');
     const ctx=document.querySelector('canvas').getContext('2d');
     function region(...rect){
      const data=ctx.getImageData(...rect).data;
      return data.reduce((hash,byte)=>Math.imul(hash^byte,16777619)>>>0,2166136261);
     }
     // Sample the actual cat and bell separately. The empty window between them has moving dust.
     return [region(x-22,y,w+44,h),region(pet.x,pet.y,pet.w,pet.h*.62)];
    });
    // 入场的光点会落在风铃上。先检查它会消退，再用静止的画面检查风铃与猫的复位。
    const onEntry=await pixels();
    await page.waitForTimeout(3300);
    // 小橘每次眨眼持续 345 ms。两帧相隔更久仍逐像素一致才算静止，
    // 避免把电脑快慢造成的采样时差当作猫一直抬头。
    async function restingPixels(){
      let prior=await pixels();
      for(let i=0;i<4;i++){
        await page.waitForTimeout(420);
        const next=await pixels();
        if(next.every((v,j)=>v===prior[j]))return next;
        prior=next;
      }
      assert.fail('风铃和小橘未稳定复位');
    }
    const before=await restingPixels();
    assert.notEqual(onEntry[0],before[0],'风铃入口的金光需在停留后消退');
    await tap('room-chime');
    assert.match(await page.locator('#status').innerText(),/抬头听风铃/);
    await page.waitForTimeout(220);
    const moving=await pixels();
    assert.notEqual(moving[0],before[0]);assert.notEqual(moving[1],before[1]);
    await shot('chime-ringing-390');
    await page.waitForFunction(()=>!document.querySelector('#status').textContent.includes('抬头听风铃'));
    assert.deepEqual(await restingPixels(),before,'风铃和抬头的猫都要回到静止姿势');
    await tap('room-chime');assert.match(await page.locator('#status').innerText(),/抬头听风铃/);
   }
   await tap('room-back');assert.equal((await state()).screen,'home');
   assert.equal((await state()).progress.growth.cleared,cleared);
   await context.close();
  }
  for(const [w,h] of [[320,568],[1440,900]]){
   const progress=freshProgress();progress.growth.cleared=12;progress.reducedMotion=true;
   await start(w,h,progress);await tap('room');await checkBounds();
   const basket=page.locator('#room-basket');
   if(w===1440){await basket.focus();await page.keyboard.press('Enter');}
   else await tap('room-basket');
   assert.match(await page.locator('#status').innerText(),/窝进睡篮了/);
   await shot('basket-resting-'+w);
   const chime=page.locator('#room-chime');
   if(w===1440){await chime.focus();await page.keyboard.press('Enter');}
   else await tap('room-chime');
   assert.match(await page.locator('#status').innerText(),/抬头听风铃/);
   await shot('chime-ringing-'+w);
   await page.waitForFunction(()=>!document.querySelector('#status').textContent.includes('抬头听风铃'));
   await tap('room-curtain');
   assert.equal(await page.locator('#room-curtain').getAttribute('aria-pressed'),'true');
   await tap('room-plant');
   assert.match(await page.locator('#status').innerText(),/凑过去闻花盆/);
   await shot('window-props-'+w);
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('窝进睡篮了'));
   await context.close();
  }
  report.checks.push({roomProgressMilestones:[0,3,6,9,12],roomChapters:6,roomNavigationPreservesProgress:true});
  const lockedDesk=freshProgress();lockedDesk.growth.cleared=14;
  await start(390,844,lockedDesk);await tap('room');await tap('room-next');
  assert.match(await page.locator('#status').innerText(),/手作书桌/);
  assert.equal(await page.locator('#room-pencil').count(),0);
  await context.close();
  for(const [w,h] of [[320,568],[390,844],[1440,900]]){
   const desk=freshProgress();desk.growth.cleared=15;desk.reducedMotion=w===1440;
   await start(w,h,desk);await tap('room');await page.locator('#room-pencil').waitFor();await checkBounds();
   assert.match(await page.locator('#status').innerText(),/手作书桌.*已摆 1/);
   const deskPixels=()=>page.evaluate(()=>{
    const {x,y,w,h}=window.__linkGame.controls.find(c=>c.id==='room-pencil');
    const ctx=document.querySelector('canvas').getContext('2d');
    const region=(left,top,width,height)=>ctx.getImageData(left,top,width,height).data
      .reduce((hash,byte)=>Math.imul(hash^byte,16777619)>>>0,2166136261);
    return [region(x-4,y,w+10,h*.55),region(x+w+12,y-30,w*2,h*1.3)];
   });
   if(w===1440){
    await page.locator('#room-pencil').focus();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
   }
   await page.waitForTimeout(3300); // 同样等笔筒入场的光点退场，再对比拨笔前后。
   const before=await deskPixels();
   if(w===1440)await page.keyboard.press('Enter');
   else await tap('room-pencil');
   assert.match(await page.locator('#status').innerText(),/凑过去拨了拨笔/);
   await page.waitForTimeout(295);
   const active=await deskPixels();
   assert.notEqual(active[0],before[0]);assert.notEqual(active[1],before[1]);
   await shot('desk-pencil-'+w);
   await page.waitForFunction(()=>!document.querySelector('#status').textContent.includes('凑过去拨了拨笔'));
   assert.deepEqual(await deskPixels(),before);
   await tap('room-pencil');
   assert.match(await page.locator('#status').innerText(),/凑过去拨了拨笔/);
   await tap('room-prev');assert.equal(await page.locator('#room-pencil').count(),0);
   await tap('room-next');assert.doesNotMatch(await page.locator('#status').innerText(),/凑过去拨了拨笔/);
   await context.close();
  }
 }
 if(!process.argv.includes('--home-only')){
  for(const [w,h] of [[320,568],[390,844],[1440,900]]){
    for(const [entry,id,cards] of [['reveal','4',32],['rhythm','8',48],['bell','12',60]]){
      await start(w,h,undefined,new URL('?preview='+entry,url).href);await checkBounds();
      const initial=await state();
      const [stage]=getLevel(id).stages;
      assert.equal(initial.run.levelId,id);assert.equal(initial.run.stageIndex,0);
      assert.equal(tileCount(initial.run.board),cards);
      assert.deepEqual(initial.run.board,stage.board);
      assert.ok(initial.controls.some(c=>c.id.startsWith('tile-')&&c.disabled));
      await shot('single-board-'+id+'-'+w);
      const [a,b]=stage.witness[0];
      await tap('tile-'+a);await tap('tile-'+b);
      assert.equal(tileCount((await state()).run.board),cards-2);
      report.checks.push({viewport:[w,h],singleBoard:id,startingTiles:cards,firstMatch:true});
      await context.close();
    }
  }
  const preview=new URL('?preview=piles',url).href;
  for(const [w,h] of [[320,568],[390,844],[1440,900]]){
    await start(w,h,undefined,preview);await checkBounds();
    const initial=await state(),board=initial.run.board;
    assert.equal(initial.screen,'game');assert.equal(initial.run.levelId,'72');
    assert.equal(initial.progress.contentSignature,freshProgress().contentSignature,'the local server must serve the current build');
    assert.deepEqual(board,getLevel('72').stages.at(-1).board);
    assert.ok(tileCount(board)>=80);assert.equal(Math.max(...board.layout.map(p=>p.z)),2);
    assert.ok(board.layout.some(p=>p.z===1 && !Number.isInteger(p.x) && !Number.isInteger(p.y)));
    assert.ok(board.layout.some(p=>board.layout.filter(q=>p.z===q.z+1 && Math.abs(p.x-q.x)<1 && Math.abs(p.y-q.y)<1).length===4));
    assert.ok(initial.controls.some(c=>c.id.startsWith('tile-')&&c.disabled));
    await shot('piles-'+w);
    const pair=legalPairs(board).find(({a,b})=>{
      const next=copyBoard(board);removePair(next,a,b);
      return legalPairs(next).length>0 && board.cells.some((_,i)=>!isExposed(board,i)&&isExposed(next,i));
    });
    assert.ok(pair,'opening move reveals a previously blocked card');
    await tap('tile-'+pair.a);await tapCoveredCorner((await state()).controls);
    assert.equal((await state()).run.selected,pair.a);
    await tap('tile-'+pair.b);
    const after=(await state()).run.board;
    assert.equal(tileCount(after),tileCount(board)-2);
    for(const index of [pair.a,pair.b])assert.equal(after.cells[index],null);
    const freed=board.cells.flatMap((_,i)=>!isExposed(board,i)&&isExposed(after,i)?[i]:[]);
    assert.ok(freed.length>0);
    for(const i of freed)assert.equal((await state()).controls.find(c=>c.id==='tile-'+i).disabled,false);
    if(w===390){await page.waitForTimeout(300);await shot('piles-open-390');}
    if(w===390){const done=await replay();assert.equal(done.screen,'result');}
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),null);
    report.checks.push({viewport:[w,h],pilePreview:true,startingTiles:tileCount(board),newlyExposed:freed.length,coveredCornerIgnored:true,isolated:true});
    await context.close();
  }
 }
 for(const [w,h] of [[320,568],[390,844],[1440,900]]){
  const unlocked=freshProgress();unlocked.growth.cleared=71;unlocked.reducedMotion=true;unlocked.sound=false;
  await start(w,h,process.argv.includes('--home-only')?undefined:unlocked);await shot('home-'+w);await checkBounds();
  if(process.argv.includes('--home-only')){
   if(w>=768){
    await page.keyboard.press('Tab');await page.keyboard.press('Enter');await page.waitForFunction(()=>window.__linkGame.screen==='cats');
    await tap('back');await page.locator('#app').evaluate(el=>{el.style.display='none';});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.locator('#app').evaluate(el=>{el.style.display='';});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await checkBounds();assert.equal((await state()).screen,'home');report.checks.push({keyboardActivation:true,zeroSizeRestore:true});
   }
   report.checks.push({viewport:[w,h],home:true});await context.close();continue;
  }
  await tap('levels');await checkBounds();await shot('levels-'+w);await tap('back');
  await choose('1');await shot('tutorial-'+w);await checkBounds();
  const first=await state(),values=first.run.board.cells;
  const a=values.findIndex((c,i)=>c!==null&&isExposed(first.run.board,i));
  const b=values.findIndex((c,i)=>c!==null&&c!==values[a]&&isExposed(first.run.board,i));
  await tap('tile-'+a);await tap('tile-'+b);assert.equal((await state()).run.selected,b);assert.equal((await state()).run.score,0);
  await tap('pause');await shot('pause-'+w);
  const paused=(await state()).run;await page.waitForTimeout(100);assert.equal((await state()).run.remainingMs,paused.remainingMs);
  await tap('restart');await checkBounds();await shot('confirm-'+w);await tap('cancel');
  assert.equal((await state()).screen,'pause');
  await tap('home');await tap('room');await checkBounds();await shot('room-'+w);await tap('room-back');await choose('8');await shot('playing-'+w);await checkBounds();
  const layout=await state(),tiles=layout.controls.filter(c=>c.id.startsWith('tile-'));assert.equal(tiles.length,tileCount(layout.run.board));assert.ok(tiles.some(c=>c.disabled));assert.ok(tiles.every(c=>c.w>=44&&c.h>=44));
  const board=layout.run.board;
  const blockedA=board.cells.findIndex((cat,a)=>isExposed(board,a)&&board.cells.some((other,b)=>b>a&&other===cat&&isExposed(board,b)&&!findPath(board,a,b)));
  assert.ok(blockedA>=0);
  const blockedB=board.cells.findIndex((cat,b)=>b>blockedA&&cat===board.cells[blockedA]&&isExposed(board,b)&&!findPath(board,blockedA,b));
  await tap('tile-'+blockedA);await tap('tile-'+blockedB);
  assert.equal((await state()).run.selected,blockedA);assert.equal((await state()).run.score,0);
  assert.match(await page.locator('#status').innerText(),/路被挡住了/);
  await shot('blocked-'+w);
  await tap('hint');assert.equal((await state()).run.hintsUsed[0],true);await shot('hint-'+w);
  const match=legalPairs(board)[0];
  // Inspect the actual route painted after a match with motion disabled.
  await page.evaluate(({threadColor,ends})=>{
    const ctx=document.querySelector('canvas').getContext('2d'),original=ctx.stroke;
    window.__routePainted=false;
    ctx.stroke=function(...args){
      // A solid match must reach both tile centers. A dashed hint and a
      // decorative stroke elsewhere on the board must not satisfy this check.
      if(this.strokeStyle===threadColor&&this.globalAlpha>0&&!this.getLineDash().length&&ends.every(p=>{
        const {x,y}=this.getTransform().transformPoint(p);
        return this.isPointInStroke(x,y);
      })){
        window.__routePainted=true;
        ctx.stroke=original;
      }
      return original.apply(this,args);
    };
  },{threadColor,ends:[match.a,match.b].map(i=>{
    const c=tiles.find(t=>t.id==='tile-'+i);
    return {x:c.x+c.w/2,y:c.y+c.h/2};
  })});
  await tap('tile-'+match.a);await tap('tile-'+match.b);
  await page.waitForFunction(()=>window.__routePainted,null,{timeout:1500});
  assert.equal((await state()).run.matchCount,1);
  report.checks.push({viewport:[w,h],mutedBlockedFeedback:true,reducedMotionRoute:true});
  await tap('pause');await tap('home');await choose('69');await shot('dense-'+w);await checkBounds();
  const denseState=await state(),dense=denseState.controls.filter(c=>c.id.startsWith('tile-'));assert.equal(dense.length,tileCount(denseState.run.board));assert.ok(dense.length>48 && dense.some(c=>c.disabled));assert.ok(dense.every(c=>c.w>=44&&c.h>=44));
  const pair=legalPairs(denseState.run.board)[0];
  const kept=await page.locator('#controls button').elementHandles();
  async function playTile(i){
   if(w<768)return tap('tile-'+i);
   await page.locator('#tile-'+i).focus();await page.keyboard.press('Enter');
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }
  await playTile(pair.a);await checkOverlay();
  assert.equal((await state()).run.selected,pair.a);
  assert.equal(await page.locator('#tile-'+pair.a).getAttribute('aria-pressed'),'true');
  if(w>=768)assert.equal(await page.evaluate(()=>document.activeElement.id),'tile-'+pair.a);
  await shot('dense-selected-'+w);
  await playTile(pair.b);await checkOverlay();
  assert.equal((await state()).run.matchCount,1);
  const survivors=await page.evaluate(nodes=>nodes.filter(n=>n.isConnected).length,kept);
  assert.equal(survivors,kept.length-2);
  if(w>=768)assert.ok(await page.evaluate(()=>document.activeElement.matches('#controls button[id^="tile-"]:enabled')));
  report.checks.push({viewport:[w,h],reusedButtons:survivors,keyboardAfterMatch:w>=768});
  await tap('pause');await checkOverlay();await tap('cats');await shot('cats-'+w);await checkBounds();
  await tap('recruit');await shot('recruit-'+w);await checkBounds();await tap('recruit-back');await tap('back');await tap('settings');await shot('settings-'+w);await checkBounds();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('#motion').getAttribute('aria-pressed'),'true');
  await tap('sound');await tap('motion');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#motion').getAttribute('aria-pressed'),'false');
  await tap('back');assert.equal((await state()).screen,'pause');
  report.checks.push({viewport:[w,h],home:true,gameplay:true,wrongCatSwitch:true,hint:true,pause:true,cats:true,settings:true,minTileTarget:Math.min(...tiles.map(t=>t.w))});
  await context.close();
 }
 if(!process.argv.includes('--visual-only')&&!process.argv.includes('--home-only')){
 await verifySharedSave();
 await start(390,844);await tap('levels');assert.equal((await state()).controls.find(c=>c.id==='level:2').disabled,true);await tap('back');await tap('start');
 const before=(await state()).run,control=(await state()).controls.find(c=>c.id.startsWith('tile-'));
 const rectangle=await page.locator('canvas').boundingBox(),x=rectangle.x+control.x+control.w/2,y=rectangle.y+control.y+control.h/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+20,y);await page.mouse.move(x,y);await page.mouse.up();
 assert.equal((await state()).run.selected,before.selected);report.checks.push({dragOutAndBackIgnored:true});
 await replay();assert.deepEqual((await state()).progress.owned,[0]);
 await tap('next');assert.equal((await state()).progress.companion,0);
 await tap('pause');await tap('home');
 for(const level of campaignLevels.slice(0,3)){
  await choose(level.id);if(level.id==='3')await shot('outside-390');
  const done=await replay();
  assert.equal(done.run.phase,'won');assert.equal(done.run.stageIndex,level.stages.length-1);
  assert.equal(done.run.board.cells.filter(c=>c!==null).length,0);
  report.levels.push({id:level.id,stages:level.stages.length,matchedPairs:done.run.matchCount,score:done.run.score,shuffles:done.run.shuffleCount});
  await tap('home');console.log('浏览器通关 '+level.id);
 }
 await tap('cats');await tap('recruit');assert.equal(await page.locator('#use-ticket').isDisabled(),true);
 await tap('recruit-back');await tap('back');await choose('4');await shot('first-piles-390');
 const [lid,otherLid]=getLevel('4').stages[0].witness[0],beforePeel=(await state()).run.board;
 assert.ok(beforePeel.layout[lid].z>0 || beforePeel.layout[otherLid].z>0);
 const boardTiles=(await state()).controls.filter(c=>c.id.startsWith('tile-')),origin=await page.locator('canvas').boundingBox();
 const left=Math.min(...boardTiles.map(t=>t.x))-6,top=Math.min(...boardTiles.map(t=>t.y))-6;
 const clip={x:origin.x+left,y:origin.y+top,width:Math.max(...boardTiles.map(t=>t.x+t.w))-left+6,height:Math.max(...boardTiles.map(t=>t.y+t.h))-top+8};
 const beforeImage=await page.screenshot({clip});
 await tap('tile-'+lid);await tap('tile-'+otherLid);
 const peeled=(await state()).run.board;
 assert.equal(peeled.cells[lid],null);assert.ok(peeled.cells.some((_,i)=>!isExposed(beforePeel,i)&&isExposed(peeled,i)));
 await page.waitForTimeout(300);
 const afterImage=await page.screenshot({clip});
 await tap('pause');
 const proof=await context.newPage();
 const exposedCount=peeled.cells.filter((_,i)=>!isExposed(beforePeel,i)&&isExposed(peeled,i)).length;
 await proof.setViewportSize({width:Math.ceil(clip.width)*2+44,height:Math.ceil(clip.height)+60});
 const panels=[[beforeImage,'上层两张猫片压住牌缝'],[afterImage,'消除后，'+exposedCount+' 张底牌露出']];
 await proof.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#f6efdf;color:#263e38;margin:0;padding:12px 16px;display:flex;gap:12px;font:600 17px "Microsoft YaHei",sans-serif}figure{margin:0}figcaption{margin-bottom:8px}img{display:block}</style>'+panels.map(([png,caption])=>'<figure><figcaption>'+caption+'</figcaption><img src="data:image/png;base64,'+png.toString('base64')+'"></figure>').join(''));
 await proof.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
 await proof.screenshot({path:resolve(out,'overlap-reveal.png')});report.screenshots.push('overlap-reveal.png');await proof.close();
 const saved=(await state()).run;await page.reload();await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
 const restored=(await state()).run;assert.equal(restored.runId,saved.runId);assert.deepEqual(restored.board,saved.board);assert.equal(restored.remainingMs,saved.remainingMs);assert.equal(restored.phase,'paused');
 report.checks.push({refreshOriginalRun:true});await shot('resume-390');
 await tap('start');await tap('pause');await tap('settings');
 const sound=(await state()).progress.sound;await tap('sound');assert.equal((await state()).progress.sound,!sound);
 report.checks.push({settingsPersistence:true});
 await context.close();
 const timeout=freshProgress();timeout.sequence=1;timeout.lastSampleId='4';timeout.active=createGame(getLevel('4'),'ltc-1').snapshot();
 timeout.active.remainingMs=850;timeout.owned=[0,1];timeout.companion=1;
 for(const [w,h] of [[320,568],[390,844],[1440,900]]){
  await start(w,h,timeout);
  await page.evaluate(()=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   window.__companionDraws=[];
   CanvasRenderingContext2D.prototype.drawImage=function(image,...coords){
    if(this.canvas.id==='game'&&image.src?.endsWith('/a1-home-cats-s.webp')&&
      coords[0]===image.width/4&&coords[1]===0)window.__companionDraws.push(coords.slice(4));
    return draw.call(this,image,...coords);
   };
  });
  await tap('start');
  await page.waitForFunction(()=>{
    const c=window.__linkGame.controls.find(c=>c.id==='cats');
    return c&&window.__companionDraws.some(([x,y,w,h])=>
      w===h&&w>=44&&x>=c.x&&x+w<=c.x+c.w&&y+h>c.y&&y+h<=c.y+c.h);
  });
  if(w===320)await shot('a1-play-companion-320');
  await page.waitForFunction(()=>window.__linkGame?.run.phase==='timeout');
  await page.waitForFunction(()=>{
    const c=window.__linkGame.controls.find(c=>c.id==='continue');
    return c&&window.__companionDraws.some(([x,y,w,h])=>
      w===h&&w>=64&&Math.abs(x+w/2-(c.x+c.w/2))<1&&y+h<=c.y&&c.y-y-h<45);
  });
  await checkBounds();
  assert.equal(await page.locator('#continue').textContent(),'再给我两分钟');
  assert.equal(await page.locator('#restart').textContent(),'重来');
  await shot('timeout-fixture-'+w);await tap('continue');
  const continued=await state();assert.equal(continued.run.continued,true);assert.equal(continued.progress.firstContinueUsed,true);assert.ok(continued.run.remainingMs>119000);
  assert.deepEqual(continued.run.board,timeout.active.board);
  report.checks.push({fixture:'near-timeout save',viewport:[w,h],continuedOnOriginalBoard:true});await context.close();
 }
 await start(390,844);await tap('start');
 const raw=await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
 await page.evaluate(()=>{window.__savedWriter=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('fixture storage full');};});
 const savedBoard=(await state()).run.board;
 await tap('tile-'+savedBoard.cells.findIndex((c,i)=>c!==null&&isExposed(savedBoard,i)));
 assert.equal((await state()).screen,'save-error');assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),raw);await shot('save-error-fixture-390');
 await page.evaluate(()=>{Storage.prototype.setItem=window.__savedWriter;});await tap('retry-save');assert.equal((await state()).screen,'pause');
 report.checks.push({fixture:'storage write denial',lastGoodSavePreserved:true,retryWorks:true});await context.close();
 await start(390,844,{...freshProgress(),version:99});assert.equal((await state()).screen,'read-error');
 const protectedRaw=await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);await tap('retry-read');assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),protectedRaw);
 await shot('version-fixture-390');report.checks.push({fixture:'future save',originalNotOverwritten:true});await context.close();
 }
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){report.passed=false;report.failure=error.stack;console.error(error);if(page)await page.screenshot({path:resolve(out,'browser-failure.png')}).catch(()=>{});process.exitCode=1;}
finally{await browser.close();await writeFile(resolve(out,process.argv.includes('--growth-only')?'growth-checks.json':process.argv.includes('--home-only')?'home-checks.json':process.argv.includes('--visual-only')?'visual-checks.json':'browser-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,viewports:process.argv.includes('--growth-only')?1:3,completedSamples:report.levels.length,screenshots:report.screenshots.length,errors:report.errors}));}

