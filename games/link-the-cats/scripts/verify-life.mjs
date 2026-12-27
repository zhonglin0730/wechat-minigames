import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {getLevel} from '../src/content/levels.ts';
const out=resolve(import.meta.dirname,'../artifacts/life');
await mkdir(out,{recursive:true});
const url=process.argv[2]||'http://127.0.0.1:5190/';
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={inputs:[],errors:[],tracks:[],sizes:[]};
try{
for(const [width,height] of [[390,844],[320,568],[1440,900]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<768});
 const s=freshProgress();s.growth.cleared=72;s.growth.journeyCleared=68;s.owned=[0,1,2,3,4,5,6,7];
 await p.addInitScript(([key,s])=>{
   localStorage.setItem(key,JSON.stringify(s));
   window.tracks=[];
   const Audio=window.Audio;
   window.Audio=class extends Audio {constructor(){super();window.tracks.push(this)}};
   window.events=[];
   document.addEventListener('pointerup',()=>{const t=performance.now();requestAnimationFrame(()=>window.events.push(performance.now()-t))});
 },[SAVE_KEY,s]);
 p.on('pageerror',e=>report.errors.push(e.message));
 const load=async(path='')=>{await p.goto(url+path);await p.waitForFunction(()=>window.__linkGame?.controls.length);await p.waitForLoadState('networkidle')};
 const state=()=>p.evaluate(()=>window.__linkGame);
 const shot=async label=>p.screenshot({path:resolve(out,label+'-'+width+'.png')});
 const tap=async id=>{
   const {x,y}=await p.evaluate(id=>{
     const s=window.__linkGame,c=s.controls.find(c=>c.id===id&&!c.disabled);
     if(!c)throw Error(s.screen+' missing '+id);
     const r=document.querySelector('canvas').getBoundingClientRect();
     return {x:r.x+c.x+c.w/2,y:r.y+c.y+c.h/2};
   },id);
   if(width<768)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const status=()=>p.locator('#status').textContent();
 await load();await tap('room');
 for(let n=6;n>=1;n--){
   await shot('room-'+n);
   const {controls,width:w,height:h}=await state();
   const actions=controls.filter(c=>c.id.startsWith('room-item-'));
   assert.equal(actions.length,4);
   for(const c of controls)assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=w+1&&c.y+c.h<=h+1,JSON.stringify(c));
   await tap('pet');assert.match(await status(),/小橘/);
   for(const c of actions){
     const id=c.id.replace('item-','');
     await tap(id);
     const after=await status();
     report.inputs.push([width,id,after]);
     if(n>=3)assert.match(after,new RegExp({
       'room-star':'星光','room-moon':'月牙','room-blanket':'流星','room-lights':'灯',
       'room-mat':'杯垫','room-tea':'热气','room-cake':'点心','room-glow':'灯',
       'room-mint':'薄荷','room-water':'水珠','room-fern':'吊兰','room-trellis':'躲猫猫',
       'room-pad':'软垫','room-rug':'地毯','room-yarn':'毛球','room-nest':'靠好'
     }[id]));
     if([3,4,5,6].includes(n)&&['room-yarn','room-water','room-tea','room-star'].includes(id)){
       await p.waitForTimeout(790);await shot(id);
     }
     if(id==='room-trellis'){
       await p.waitForTimeout(460);await shot('trellis-hide');
       await p.waitForTimeout(430);await shot('trellis-peek');
     }
     if(n===1&&id==='room-basket')await p.waitForTimeout(840);
   }
   const track=await p.evaluate(()=>window.tracks.map(a=>[a.src.split('/').at(-1),a.paused,a.readyState,a.currentTime]));
   report.tracks.push([width,n,track]);
   assert.equal(track.length,1);assert.equal(track[0][1],false);
   assert.ok(track[0][0].startsWith('bgm-tier'+[0,1,2,2,3,3,4][n]+'-'));
   if(n>1)await tap('room-prev');
 }
 await tap('room-back');await tap('cats');await tap('recruit');
 for(let id=0;id<8;id++){await tap('portrait:'+id);await p.waitForTimeout(60);}
 await shot('portrait');await tap('recruit-back');await tap('back');await tap('settings');await shot('settings');
 await tap('music');assert.ok(await p.evaluate(()=>window.tracks[0].paused));
 await tap('music');await tap('sound');assert.ok(await p.evaluate(()=>window.tracks[0].paused));
 await tap('motion');await tap('back');await tap('room');await tap('room-star');await shot('still');
 const delays=await p.evaluate(()=>window.events.sort((a,b)=>a-b));
 report.sizes.push([width,delays.length,delays[Math.floor(delays.length*.95)]]);
 await load('?preview=roof');assert.equal((await state()).screen,'room');await tap('room-star');
 await load('?preview=portrait');await tap('portrait:4');await tap('recruit-back');await tap('memories');
 for(let i=0;i<8;i++){
   await tap('memory-pet');assert.ok((await status()).length>2);
   if(i===7)await shot('memory-pet');
   await tap('memory-next');
 }
 assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY),s);
 for(const n of (width===390?[30,67,73,74,84,96,108,120,132,140]:[67,84,140])){
   await load('?level='+n);const st=await state();
   const hasBomb=st.controls.some(c=>c.id==='tool-bomb'&&!c.disabled);
   if(!hasBomb)assert.doesNotMatch(await status(),/炸弹/);
   await shot('board-'+n);
   if(n===67&&width===390){
     const route=getLevel('67').stages[0].witness;
     let hand=0,skipped=0;
     for(const [a,b] of route){
       const {board,rush}=(await state()).run;
       // On this fixed route pounces and finishers can only take whole later pairs.
       if(board.cells[a]===null){
         assert.equal(board.cells[b],null);
         assert.ok(++skipped<=(rush?.total??0));
         continue;
       }
       await tap('tile-'+a);
       const held=(await state()).run;
       assert.equal(held.selected,a);
       assert.notEqual(held.board.cells[b],null);
       await tap('tile-'+b);
       const after=(await state()).run;
       assert.equal(after.matchCount-(after.rush?.total??0),++hand);
       assert.equal(after.shuffleCount,0);
     }
     assert.equal(skipped,(await state()).run.rush.total);
     assert.equal(hand+skipped,route.length);
     report.starRoute={hand,skipped};
     assert.equal((await state()).progress.records['67'].paw,true);await shot('paw');
     await tap('reward-play');assert.match(await status(),/追着星光/);await p.waitForTimeout(860);await shot('earned-night');
   }
 }
 if(width===390){
   await load();await tap('levels');await tap('levels-main');
   await tap('chapter-next');await tap('chapter-next');await tap('level:25');
   for(const i of getLevel('25').stages[0].witness[0])await tap('tile-'+i);
   for(const id of ['pause','cats','memories','memory-next','memory:1','cancel','memories-back'])await tap(id);
   assert.equal((await state()).progress.companion,0);assert.equal((await state()).run.matchCount,1);
 }
 await p.close();
}
assert.deepEqual(report.errors,[]);
console.log(JSON.stringify({count:report.inputs.length,sizes:report.sizes,tracks:report.tracks.slice(0,6)}));
}finally{await writeFile(resolve(out,'review.json'),JSON.stringify(report,null,2));await b.close()}
