import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root='artifacts/commercial/P2-C',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const pack=read('wechat-build.json'),runtime=read('runtime/browser-p2-c.json'),acceptance=read('self-acceptance.json');
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<pack.budget);assert.equal(pack.baselineGameJSBytes,85320);
assert(read('protection.json').unchanged);assert.deepEqual(read('bounds.json').map(b=>b.maxDraws),[16,10]);assert.equal(runtime.renders.length,48);assert.deepEqual(runtime.errors,[]);
assert(acceptance.every(i=>i.status==='通过'||i.status==='待真机'),'逐条自验尚有未通过项（含原图目检）');
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}),errors=[],network=[],renders=[];
try{
 const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  await page.setViewportSize(viewport);await page.goto(pathToFileURL(resolve(`${root}/index.html`)).href,{waitUntil:'load'});
  const text=await page.locator('body').innerText();for(const phrase of ['按建议默认，待钟麟确认','联网确认后计入当日','开发占位题','11月4日','11月5日','85320','16/10','prepared','待真机','未执行git add'])assert(text.includes(phrase),`缺${phrase}`);
  const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,textOverflow:[...document.querySelectorAll('p,li')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent),
   statusLines:[...document.querySelector('tbody').rows].map(row=>{const range=document.createRange();range.selectNodeContents(row.cells[1]);return range.getClientRects().length;})}));
  assert(layout.documentWidth<=layout.width+1);assert.deepEqual(layout.textOverflow,[]);assert(layout.statusLines.every(n=>n===1));
  for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.href))){const url=new URL(href);assert(url.protocol==='file:'&&existsSync(fileURLToPath(url)),`断链${href}`);}
  const screenshot=`${root}/report-${viewport.width}.png`;await page.screenshot({path:screenshot});renders.push({viewport,layout,screenshot});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
}finally{await browser.close();writeFileSync(`${root}/report-render.json`,JSON.stringify({renders,errors,network,realDevice:false},null,2)+'\n');}
console.log('P2-C离线HTML三尺寸实渲染、状态单行、无溢出/断链/联网与逐项自验通过。');
