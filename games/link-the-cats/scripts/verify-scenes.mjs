import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {catNames} from '../src/copy.ts';
import {isExposed,findPath,legalPairs} from '../src/core/board.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {ASSET_FILES,roomKeys} from '../src/platform/assets.ts';

const site=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(site.hostname));
const out=resolve(import.meta.dirname,'../artifacts/scenes'),bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
await mkdir(out,{recursive:true});
const report={sha256:createHash('sha256').update(bytes).digest('hex'),rooms:[],reactions:[],screens:[],errors:[]};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const save=JSON.stringify(freshProgress());
const sizes=[[320,568],[390,844],[1440,900]];
async function client(w,h){
  const page=await browser.newPage({hasTouch:true,viewport:{width:w,height:h}});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.addInitScript(({key,save,files})=>{
    if(!sessionStorage.getItem('seeded')){
      localStorage.setItem(key,save);sessionStorage.setItem('seeded','yes');
    }
    window.testAt=1000;
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(()=>cb(window.testAt));
    performance.now=()=>window.testAt;
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.frames=[];window.scenery=[];window.windowParts={};window.shortcuts={};
    CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
      if(img.src){
        const file=img.src.split('/').at(-1);
        if(file==='a1-orange-side-s.webp')window.facing=Math.sign(this.getTransform().a);
        if(file===files.roomTitles)window.titleCell=a[0]/a[2]+2*a[1]/a[3];
        const part=file===files.windowPair?(a[0]===144?'pet':'room-curtain'):
          file===files.roomProps&&a[0]===348&&a[1]===26?'room-chime':null;
        if(part){
          const [u,v]=part==='pet'?[.75,.25]:part==='room-curtain'?[.4,.48]:[.5,.77];
          const matrix=this.getTransform();
          const point=matrix.transformPoint({x:a[4]+u*a[6],y:a[5]+v*a[7]});
          // 同一张原画也用作底部缩略图。取本帧的大图测摆件，另测小图是否落在对应按钮内。
          const height=Math.hypot(matrix.c,matrix.d)*a[7],prev=window.windowParts[part];
          const store=prev?.at===window.testAt&&prev.height>height?window.shortcuts:window.windowParts;
          store[part]={x:point.x,y:point.y,angle:Math.atan2(matrix.b,matrix.a),at:window.testAt,height};
        }
        if(file===files.actions){
          const [sx,sy,sw,sh]=a;
          window.actionDirection=Math.sign(this.getTransform().a);
          window.frames.push([sx/sw+4*sy/sh,window.testAt]);
        }
        if(!window.scenery.includes(file))window.scenery.push(file);
      }
      return draw.call(this,img,...a);
    };
  },{key:SAVE_KEY,save,files:ASSET_FILES});
  const state=()=>page.evaluate(()=>window.__linkGame);
  const step=ms=>page.evaluate(ms=>new Promise(done=>{window.testAt+=ms;requestAnimationFrame(()=>done());}),ms);
  const read=()=>page.evaluate(k=>localStorage.getItem(k),SAVE_KEY);
  async function open(query=''){
    const js=page.waitForResponse(r=>r.url()===site.origin+'/game.js');
    await page.goto(site.origin+'/'+query);
    assert.ok((await (await js).body()).equals(bytes),'当前 HTTP 脚本必须与本机构建一致');
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    await page.waitForLoadState('networkidle');
    await step(0);
  }
  async function tap(id){
    const point=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);
      if(!c)throw Error(id+' 不可点，当前在 '+window.__linkGame.screen);
      const b=document.querySelector('canvas').getBoundingClientRect();
      return [b.x+c.x+c.w/2,b.y+c.y+c.h/2];
    },id);
    await page.touchscreen.tap(...point);await step(0);
  }
  async function shot(name){
    const s=await state();
    for(const c of s.controls){
      assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,name+' '+c.id+' 越界');
      if(!c.id.startsWith('tile-'))assert.ok(c.w>=44&&c.h>=44,name+' '+c.id+' 小于 44');
    }
    const file=name+'-'+w+'.png';
    await page.screenshot({path:resolve(out,file)});
    report.screens.push(file);
  }
  async function pose(id){
    const ids=await page.evaluate(()=>window.frames.filter(([,time])=>time===window.testAt).map(([id])=>id));
    assert.deepEqual([...new Set(ids)],id<0?[]:[id],catNames[id]??'应已恢复站姿');
  }
  return {page,step,tap,shot,state,open,pose,read};
}

async function checkCover(w,h){
  const {page,open,shot,tap,step,state,read,pose}=await client(w,h);
  try{
    await open('?preview=roster');
    const controls=(await state()).controls;
    await step(845);await shot('ear');
    await step(405);await shot('tail');
    await step(3880);await shot('yawn');
    assert.deepEqual((await state()).controls,controls,'哈欠中触区不能移动');
    await tap('pet');await step(80);await pose(0);
    await tap('settings');await tap('motion');await tap('back');
    const canvas=page.locator('canvas');
    await step(100);const still=await canvas.screenshot();
    await step(945);assert.ok((await canvas.screenshot()).equals(still),'减动时首页应静止');
    assert.equal(await read(),save);
  }finally{await page.close();}
}

async function checkRooms(w,h){
  const {page,tap,step,shot,state,open,pose,read}=await client(w,h);
  try{
    await open('?preview=rooms');
    for(let n=1;n<=6;n++){
      if(n>1)await tap('room-next');
      const expected=ASSET_FILES[roomKeys[n-1]],room=await state();
      assert.equal(room.screen,'room');
      assert.ok(await page.evaluate(file=>window.scenery.includes(file),expected),expected);
      assert.equal(await page.evaluate(()=>window.titleCell),n-1,'六间房的手写题字应与场景一致');
      assert.equal(room.controls.filter(c=>c.id.startsWith('room-item-')).length,4);
      await shot('room-'+n);
      if(n===1){
        const parts=()=>page.evaluate(()=>window.windowParts);
        async function hitArt(id){
          const p=(await parts())[id],s=await state();
          const hit=s.controls.findLast(r=>!r.disabled&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h);
          assert.equal(hit?.id,id,'摆件本身应可点 '+JSON.stringify({id,p,hit}));
          const box=await page.locator('canvas').boundingBox();
          await page.touchscreen.tap(box.x+p.x,box.y+p.y);await step(0);
        }
        const idle=await parts();
        for(const key of ['curtain','chime']){
          const thumb=await page.evaluate(key=>window.shortcuts['room-'+key],key);
          const item=room.controls.find(c=>c.id==='room-item-'+key);
          assert.ok(thumb&&item&&thumb.x>=item.x&&thumb.x<item.x+item.w&&thumb.y>=item.y&&thumb.y<item.y+item.h,'底栏缩略图 '+key);
        }
        await hitArt('room-chime');await step(235);
        const active=await parts();
        for(const id of ['pet','room-chime']){
          assert.ok(Math.abs(idle[id].angle-active[id].angle)>.02,'拨铃时铃身和头部都要动 '+id);
        }
        await shot('listen');await step(2400);
        const settled=await parts();
        for(const id of ['pet','room-chime'])assert.equal(settled[id].angle,idle[id].angle,'拨铃后复位 '+id);
        await hitArt('pet');await step(600);await pose(0);await step(2400);
        await tap('room-light');await hitArt('room-curtain');await step(550);
        assert.match(await page.locator('#status').textContent(),/月光照进来了/);
        assert.ok((await parts())['room-curtain'].x<idle['room-curtain'].x,'开帘时帘边应退向左侧');
        await hitArt('room-curtain');await step(550);await tap('room-light');
        await tap('room-plant');await step(620);
        assert.ok((await parts()).pet.at<await page.evaluate(()=>window.testAt),'闻花时换回趴姿');
        await shot('sniff');await step(1600);
        assert.equal((await parts()).pet.at,await page.evaluate(()=>window.testAt),'闻花结束恢复坐姿');
        await hitArt('pet');await step(80);await pose(0);
        await tap('room-basket');await step(155);await pose(-1);
        await step(240);await pose(0);
        assert.equal(await page.evaluate(()=>window.actionDirection),-1,'小橘应朝左扑向睡篮');
        await shot('jump');await step(535);await pose(-1);
        assert.match(await page.locator('#status').textContent(),/窝进睡篮/);
        await tap('room-basket');
        assert.match(await page.locator('#status').textContent(),/窝进睡篮/);
        await tap('pet');await step(720);await pose(0);
        await shot('in-basket');await step(2400);await pose(-1);
      }
      if(n===3){
        await tap('room-yarn');
        for(const [delay,facing] of [[175,1],[580,-1],[1400,1]]){
          await step(delay);
          assert.equal(await page.evaluate(()=>window.facing),facing,'猫要看着滚动的毛球');
        }
      }
      report.rooms.push([w,n,expected]);
    }
    await tap('room-back');await tap('settings');await tap('motion');await tap('back');await tap('room');
    const canvas=page.locator('canvas');
    await step(350);const a=await canvas.screenshot();await step(1150);
    assert.ok((await canvas.screenshot()).equals(a),'减少动态后环境应静止');
    await tap('pet');await step(300);await pose(0);
    const b=await canvas.screenshot();await step(610);assert.ok((await canvas.screenshot()).equals(b),'减少动态后只展示静态姿势');
    assert.equal(await read(),save,'预览不落盘');
  }finally{await page.close();}
}
function runCase(id){
  const n=[4,8,4,3,4,25,35,4][id],level=getLevel(String(n)),game=createGame(level,'ltc-1');
  const b=game.state.board,route=level.stages[0].witness;
  let taps=[],found=false;
  if(id===3){
    const {a,b:end}=legalPairs(b).find(({path})=>path.points.some(p=>p.row<0||p.col<0||p.row>=b.rows||p.col>=b.cols));
    taps=[a,end];
  }else if(id===4){
    const ids=b.cells.map((_,i)=>i).filter(i=>isExposed(b,i));
    for(const i of ids){
      const j=ids.find(j=>i!==j&&b.cells[i]===b.cells[j]&&!findPath(b,i,j));
      if(j!==undefined){taps=[i,j,j];break;}
    }
    assert.equal(taps.length,3);
  }else if(id===6||id===7){
    for(const [a,end] of route){
      const test=createGame(level,'ltc-1',game.snapshot());
      test.select(a);const r=test.select(end);
      if(id===6?r.goalAdvanced:test.state.phase==='won'){taps=[a,end];found=true;break;}
      game.select(a);game.select(end);game.advance(380);
    }
    assert.ok(found);
  }else taps=route.slice(0,[3,0,1,0,0,2][id]).flat();
  const p=freshProgress();
  p.owned=[0,1,2,3,4,5,6,7];p.companion=id;p.sequence=1;p.lastSampleId=level.id;
  p.growth.cleared=72;p.growth.journeyCleared=68;
  game.state.companionAtStart=id;p.active=game.snapshot();
  return {n,taps,p};
}
async function checkCats(w,h){
  const {page,tap,step,state,shot,open,pose,read}=await client(w,h);
  try{
    for(let i=0;i<8;i++){
      const {n,taps,p}=runCase(i);
      const query='?preview=rooms&room='+(1+i%6)+'&cat='+i;
      await open(query);
      const old=await read();
      assert.equal((await state()).progress.companion,i);
      await tap('pet');await step(750);await pose(i);
      await shot('pet-'+i);
      await tap('room-back');await step(30);await pose(-1);
      await tap('pet');await step(810);await pose(i);
      await shot('cover-'+i);
      assert.equal(await read(),old);
      await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[SAVE_KEY,JSON.stringify(p)]);
      await open();await tap('start');await step(1);
      assert.equal((await state()).screen,'game');
      await pose(-1);
      for(const j of taps){await tap('tile-'+j);await step(91);}
      if(i===1){await step(8990);await pose(-1);await step(20);}
      await step(i===7?720:340);await pose(i);
      const s=await state();
      assert.equal(s.screen,i===7?'result':'game');
      if(i!==7){
        assert.equal(s.run.matchCount,p.active.matchCount+(i===4?0:taps.length/2));
        assert.deepEqual(s.run.hintsUsed,p.active.hintsUsed);
        assert.equal(s.run.toolUsed,p.active.toolUsed);
      }
      await shot('act-'+i);
      if(i===4){
        assert.equal(s.run.selected,taps[2]);
        const next=legalPairs(s.run.board).find(({a,b})=>a===taps[2]||b===taps[2]);
        assert.ok(next);
        await tap('tile-'+(next.a===taps[2]?next.b:next.a));
        assert.equal((await state()).run.matchCount,s.run.matchCount+1);
        await step(95);await shot('act-4-next');
      }
      await step(2000);await pose(-1);
      report.reactions.push([w,i,catNames[i],n,taps]);
    }
  }finally{await page.close();}
}
try{
  for(const [w,h] of sizes)await checkCover(w,h);
  for(const [w,h] of sizes)await checkRooms(w,h);
  for(const [w,h] of sizes.slice(0,2))await checkCats(w,h);
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await browser.close();
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({passed:!!report.passed,rooms:report.rooms.length,actions:report.reactions.length,pictures:report.screens.length,errors:report.errors}));
}
