import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {catNames} from '../src/copy.ts';
import {legalPairs,isExposed} from '../src/core/board.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(origin.hostname));
const puzzles=[...campaignLevels,...journeyLevels].filter(l=>l.stages[0].board.puzzle);
const out=resolve(import.meta.dirname,'../artifacts/puzzles');
await mkdir(out,{recursive:true});
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
const report={sha256:createHash('sha256').update(bytes).digest('hex'),levels:[],screens:[],errors:[]};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({hasTouch:true,viewport:{width:320,height:568}});
page.on('pageerror',e=>report.errors.push(e.message));
const info=()=>page.evaluate(()=>window.__linkGame);
const caption=()=>page.locator('#status').textContent();
async function open(n){
  const script=page.waitForResponse(r=>r.url()===origin.origin+'/game.js');
  await page.goto(origin.origin+'/'+(n?'?level='+n:''));
  assert.ok((await (await script).body()).equals(bytes),'浏览器与本地构建一致');
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  if(n)assert.equal((await info()).screen,'game');
}
async function tap(id,locked=false){
  const point=await page.evaluate(({id,locked})=>{
    const c=window.__linkGame.controls.find(c=>c.id===id);
    if(!c||!!c.disabled!==locked)throw Error('无法操作 '+id+' '+c?.label);
    const box=document.querySelector('canvas').getBoundingClientRect();
    return [box.x+c.x+c.w/2,box.y+c.y+c.h/2];
  },{id,locked});
  await page.touchscreen.tap(...point);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
}
const tile=(i,locked)=>tap('tile-'+i,locked);
const control=(state,i)=>state.controls.find(c=>c.id==='tile-'+i);
async function shot(name){
  const s=await info();
  for(const c of s.controls){
    assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,c.id+' 越界');
    if(!c.id.startsWith('tile-'))assert.ok(c.w>=44&&c.h>=44,c.id+' 触区过小');
  }
  await page.screenshot({path:resolve(out,name+'.png')});
  report.screens.push([name,await caption()]);
}
async function play(level){
  const {number:n}=level,{board,witness}=level.stages[0],{groups,kind}=board.puzzle;
  await open(n);
  assert.deepEqual((await info()).run.board,board);
  const starting=await caption();
  const first=groups[0][0];
  if(kind==='bag'){
    assert.ok(control(await info(),first).label.startsWith('纸袋'));
    await tile(first);
    const peek=await info();
    assert.equal(peek.run.selected,first);
    assert.ok(!control(peek,first).label.startsWith('纸袋'));
    if(n===33)await shot('peek');
    const next=board.cells.findIndex((v,i)=>isExposed(board,i)&&v!==board.cells[first]&&!groups.some(g=>g[0]===i));
    await tile(next);
    assert.ok(control(await info(),first).label.startsWith('纸袋'));
    await tile(next);
  }else{
    const [a]=witness[0];
    await tile(a);await tile(first,true);
    const state=await info();
    assert.equal(state.run.selected,a);
    assert.equal(state.run.matchCount,0);
    assert.ok(control(state,first).label.includes('未解开'));
    assert.equal(await caption(),starting);
    if(n===78)await shot('yarn-focus');
    await tile(a);
  }
  await tap('hint');
  if(n===33)await shot('hint');
  if(n===46||n===86){
    await tap(n===46?'tool-bomb':'tool-cat-clear');
    if(n===46)await tile(first,true);
    await tile(n===46?groups[0][1]:first);
    await shot('tool-'+n);
    await tap('tool-cancel');
    assert.deepEqual((await info()).run.board,board);
  }
  const changes=[];
  let previous=starting.split('，')[0];
  let manual=0;
  for(const [i,[a,b]] of witness.entries()){
    const before=(await info()).run;
    if(before.board.cells[a]===null){
      assert.equal(before.board.cells[b],null);
      assert.ok(before.rush.total);
      continue;
    }
    await tile(a);await tile(b);
    const state=await info();
    assert.equal(state.run.matchCount,++manual+state.run.rush.total,'第 '+n+' 关第 '+(i+1)+' 对');
    assert.equal(state.run.shuffleCount,0);
    if(state.screen==='result')break;
    for(const [slot] of groups){
      if(state.run.board.cells[slot]!==null)assert.equal(!control(state,slot).disabled,isExposed(state.run.board,slot));
    }
    const progress=(await caption()).split('，')[0];
    if(progress!==previous){
      changes.push([i+1,progress]);previous=progress;
      if([27,39,46,78].includes(n))await shot('open-'+n+'-'+changes.length);
    }
  }
  await page.waitForFunction(()=>window.__linkGame.screen==='result');
  assert.ok(changes.length>0);
  report.levels.push({n,kind,starting,changes,pairs:witness.length});
  console.log(n,kind,witness.length);
}

// For this route read identities from the controls only, never from the solver's deal.
async function playFromLabels(n){
  await open(n);
  const memory=new Map();
  let shuffles=0,looks=0,pairs=0;
  for(;;){
    const s=await info();
    if(s.screen==='result')break;
    if(s.run.phase==='reshuffling'){
      await page.waitForFunction(()=>window.__linkGame.run.phase==='playing');
      continue;
    }
    if(shuffles!==s.run.shuffleCount){memory.clear();shuffles=s.run.shuffleCount;}
    const layout=s.run.board.layout;
    const board={cols:s.run.board.cols,rows:s.run.board.rows,layout,cells:layout.map(()=>null)};
    for(const c of s.controls){
      if(!c.id.startsWith('tile-'))continue;
      const i=Number(c.id.slice(5));
      // Unknown cards occupy space. Disabled ones can never be endpoints.
      if(c.disabled){board.cells[i]=0;continue;}
      let name=c.label.split('，')[0];
      if(name==='纸袋'){
        if(!memory.has(i)){
          await tile(i);looks++;
          const exposed=control(await info(),i);
          assert.ok(exposed.pressed);
          memory.set(i,exposed.label.split('，')[0]);
          await tile(i);
          assert.ok(control(await info(),i).label.startsWith('纸袋'));
        }
        name=memory.get(i);
      }
      assert.ok(catNames.includes(name));
      board.cells[i]=catNames.indexOf(name);
    }
    const [pair]=legalPairs(board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    assert.ok(pair,'纸袋未翻开时仍可按所见信息找到路线');
    await tile(pair.a);await tile(pair.b);
    const run=(await info()).run;
    assert.equal(run.matchCount,++pairs+run.rush.total);
  }
  assert.ok(looks>=4);
  return {n,pairs,looks,shuffles};
}

async function restore(legacy){
  // Leave the old session before seeding. Its pagehide writes the active run.
  await open(46);
  const level=puzzles.find(l=>l.number===46),p=freshProgress(),g=createGame(level,'ltc-1');
  p.growth.cleared=45;p.owned=[0,1];p.sequence=1;p.lastSampleId=level.id;
  if(legacy)delete g.state.board.puzzle;
  for(const slot of level.stages[0].witness[0])g.select(slot);
  p.active=g.snapshot();
  await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:JSON.stringify(p)});
  await open();
  assert.deepEqual((await info()).run.board,p.active.board);
  await tap('start');
  const state=await info();
  assert.deepEqual(state.run.board,p.active.board);
  assert.equal((await caption()).includes('钥匙'),!legacy);
  await tap('pause');await tap('home');await open();await tap('start');
  assert.deepEqual((await info()).run.board,p.active.board);
}
try{
  for(const [width,height] of [[320,568],[390,844],[1440,900]]){
    await page.setViewportSize({width,height});
    for(const n of [27,33,39,46,62,70,78,94,110,118,126,134]){
      await open(n);
      await shot('level-'+n+'-'+width);
    }
  }
  await page.setViewportSize({width:320,height:568});
  for(const l of puzzles)await play(l);
  report.fromLabels=[];
  for(const n of [33,56,86,118])report.fromLabels.push(await playFromLabels(n));
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
  await restore(true);await restore(false);
  assert.equal(report.levels.length,16);assert.deepEqual(report.errors,[]);
  report.passed=true;
  console.log('通过',report.levels.length,'关',report.screens.length,'张截图，新旧存档复核完成');
}finally{
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
