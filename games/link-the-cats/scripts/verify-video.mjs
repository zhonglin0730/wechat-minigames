// 本地合成广告回调。只在测试包给 Web 宿主注入微信适配器，正常 Web 不提供广告。
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {SAVE_KEY,freshProgress} from '../src/platform/store.ts';
import {packedCatalog} from './pack-catalog.mjs';

const root=resolve(import.meta.dirname,'..'),out=resolve(root,'artifacts/rewards');
const url=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
await mkdir(out,{recursive:true});
const report={scope:'本地 Chrome 触屏，模拟 SDK 与额度回调，无网络广告。各分支由脚本指定，比例不代表实际用户。',cases:[],pictures:[],errors:[],passed:false};
const bundle=await build({
  entryPoints:[resolve(root,'src/platform/web.ts')],target:'es2020',bundle:true,write:false,charset:'utf8',
  plugins:[packedCatalog,{name:'local-video',setup(b){
    b.onLoad({filter:/[\\/]platform[\\/]web\.ts$/},async({path})=>{
      const src=await readFile(path,'utf8');
      assert.ok(src.includes('storage:webStorage(),'));
      return {loader:'ts',contents:"import {createWechatVideo} from './wechat-ads.ts';\n"+
        src.replace('storage:webStorage(),','storage:webStorage(),rewardedVideo:createWechatVideo(()=>window.fake,window.fake),')};
    });
  }}],
});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
function seed(n){
  const p=freshProgress();p.growth.cleared=Math.min(n,72);p.growth.journeyCleared=Math.max(0,n-72);
  p.owned=n>=60?[0,1,2]:n>=20?[0,1]:[0];p.growth.tickets=3;
  if(n===3){
    p.firstContinueUsed=true;p.sequence=1;
    const g=createGame(getLevel('4'),'ltc-1');g.advance(g.state.remainingMs);p.active=g.snapshot();
  }
  return p;
}
async function test(w,h){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
  page.on('pageerror',err=>report.errors.push(String(err)));
  await page.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:bundle.outputFiles[0].text}));
  await page.addInitScript(()=>{
    window.fake={
      mode:'complete',counts:[],shows:0,requests:0,
      load(){return new Promise((ok,no)=>{
        if(this.mode==='load')this.release=ok;
        else if(this.mode==='unavailable')no(Error('模拟无填充'));
        else ok();
      });},
      async reserve(){return 'local'+(++this.requests);},
      async settle(token,shown){this.counts.push([token,shown]);},
      onClose(cb){this.close=cb;},offClose(){this.close=null;},onError(){},offError(){},
      async show(){this.shows++;},
    };
  });
  const state=()=>page.evaluate(()=>window.__linkGame);
  const frame=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  const has=async id=>page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:8000});
  async function tap(id){
    await has(id);
    const pos=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id),r=document.getElementById('game').getBoundingClientRect();
      return [r.x+c.x+c.w/2,r.y+c.y+c.h/2];
    },id);
    await page.touchscreen.tap(...pos);await frame();
  }
  async function shot(key){
    const file=key+'-'+w+'.png',s=await state();
    for(const a of s.controls){
      if(a.id.startsWith('tile-'))continue;
      assert.ok(a.x>=-1&&a.y>=-1&&a.x+a.w<=s.width+1&&a.y+a.h<=s.height+1,key+' '+a.id);
    }
    await page.screenshot({path:resolve(out,file)});report.pictures.push(file);
  }
  async function reset(n){
    await page.goto(url.origin+'/?preview=album',{waitUntil:'domcontentloaded',timeout:60000});
    await has('album-back');
    await page.evaluate(([key,p])=>localStorage.setItem(key,JSON.stringify(p)),[SAVE_KEY,seed(n)]);
    await page.goto(url.origin+'/',{waitUntil:'domcontentloaded'});
    await has('start');
    if(w===320)await page.evaluate(()=>{document.documentElement.style.setProperty('--safe-top','48px');window.dispatchEvent(new Event('resize'));});
    await frame();
    if(n===3)await tap('start');else await tap('cats');
  }
  async function finish(id,complete){
    await tap(id);
    await page.waitForFunction(()=>fake.close);
    await page.evaluate(complete=>{const close=fake.close;Math.random=()=>.03;close({isEnded:complete});close({isEnded:true});},complete);
    await frame();
  }
  async function record(name,which){
    const s=await state(),stats=s.videos[which];
    const sdk=await page.evaluate(()=>({shown:fake.shows,settled:fake.counts.length}));
    assert.equal(stats.shown,sdk.shown);
    assert.equal(stats.shown,sdk.settled);
    assert.equal(stats.completed,stats.granted);
    assert.equal(stats.requested,stats.completed+stats.cancelled+stats.aborted+stats.unavailable);
    report.cases.push({width:w,name,which,stats});
  }
  try{
    await reset(3);await shot('timeout');
    await page.evaluate(()=>fake.mode='load');
    await tap('continue');await has('video-cancel');await shot('loading');
    await tap('video-cancel');await page.evaluate(()=>fake.release());await has('continue');
    assert.equal((await state()).videos.continue.aborted,1);
    assert.equal(await page.evaluate(()=>fake.requests),0);
    await page.evaluate(()=>fake.mode='complete');
    await finish('continue',false);await shot('closed');
    const declined=await state();
    assert.ok(!declined.run.continued&&!declined.controls.some(c=>c.id==='continue'));
    await record('加载时撤回，重试后中途关闭','continue');
    await reset(3);await page.evaluate(()=>fake.mode='unavailable');
    await tap('continue');await has('continue');await shot('emergency');
    await tap('continue');assert.ok((await state()).progress.emergencyDay);
    await record('无填充，改用当日应急','continue');
    await reset(3);const board=(await state()).run.board;
    await finish('continue',true);
    const resumed=await state();assert.ok(resumed.run.continued);assert.deepEqual(resumed.run.board,board);
    assert.ok(resumed.run.remainingMs<=120000&&resumed.run.remainingMs>114000);
    await record('完播后在原盘继续','continue');
    await reset(60);await tap('recruit');await shot('visit');
    await finish('recruit-video',true);await has('album');
    const duplicate=await state();
    assert.equal(duplicate.progress.growth.paws,1);assert.equal(duplicate.progress.lantern,true);
    assert.equal(duplicate.progress.growth.tickets,3);assert.equal(duplicate.progress.growth.recruitViews,1);
    assert.ok(duplicate.controls.find(c=>c.id==='recruit-video').disabled);
    await shot('duplicate');await record('重复猫，保留券并拿到爪印和相纸','recruit');
    await tap('album');await shot('present');await tap('lantern');assert.equal((await state()).progress.lantern,false);
    await tap('album-back');assert.equal((await state()).screen,'recruit');
    await reset(40);await tap('recruit');await finish('recruit-video',true);
    await has('greet');await shot('welcome');assert.ok((await state()).progress.owned.includes(2));
    await record('新猫和相纸一起到家','recruit');
    await tap('album');await tap('album-back');await tap('greet');
    assert.equal((await state()).screen,'room');
    await reset(60);await tap('recruit');await finish('recruit-video',false);
    const cancelled=await state();
    assert.equal(cancelled.progress.lantern,undefined);assert.equal(cancelled.progress.growth.paws,0);
    assert.equal(cancelled.progress.growth.tickets,3);await record('寻访中途关闭','recruit');
    await reset(120);await tap('album');await has('lantern');await tap('lantern');
    for(let i=0;i<6;i++){
      await tap('page:'+i);
      if(w===390||i===0||i===3||i===5)await shot('lantern-'+i);
    }
    assert.equal((await state()).videos.recruit.requested,0);
    await page.reload();await has('cats');await tap('cats');await tap('album');
    assert.equal((await state()).progress.lantern,true);
    assert.match((await state()).controls.find(c=>c.id==='lantern').label,/收起/);
    console.log('通过',w);
  }finally{await page.close();}
}
try{
  for(const [w,h] of [[320,568],[390,844],[1440,900]])await test(w,h);
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await writeFile(resolve(out,'checks.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
