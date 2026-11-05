import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root='artifacts/commercial/P2-B',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const pack=read('wechat-build.json'),runtime=read('runtime/browser-p2-b.json'),acceptance=read('self-acceptance.json');
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<pack.budget);assert.equal(pack.baselineGameJSBytes,71795);
assert(read('protection.json').unchanged);assert.deepEqual(read('bounds.json').map(proof=>proof.maxDraws),[16,10]);
assert(runtime.renders.length>=40);assert.equal(runtime.errors.length,0);assert(acceptance.length>=17);
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const errors=[],network=[],renders=[];
try{
 const page=await browser.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  await page.setViewportSize(viewport);await page.goto(pathToFileURL(resolve(`${root}/index.html`)).href,{waitUntil:'load'});
  const text=await page.locator('body').innerText();
  for(const phrase of ['本地开发随机','poolVersion','prepared','71795','16/10','待真机','未执行git add'])assert(text.includes(phrase),`报告缺少${phrase}`);
  const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,
   textOverflow:[...document.querySelectorAll('p,li')].filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.textContent),
   statusLines:[...document.querySelector('tbody').rows].map(row=>{const range=document.createRange();range.selectNodeContents(row.cells[1]);return range.getClientRects().length;})}));
  assert(layout.documentWidth<=layout.width+1);assert.deepEqual(layout.textOverflow,[]);assert(layout.statusLines.every(n=>n===1));
  for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(node=>node.href))){const url=new URL(href);assert(url.protocol==='file:'&&existsSync(fileURLToPath(url)),`报告断链或外链${href}`);}
  const screenshot=`${root}/report-${viewport.width}.png`;await page.screenshot({path:screenshot});renders.push({viewport,layout,screenshot});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
}finally{await browser.close();writeFileSync(`${root}/report-render.json`,JSON.stringify({renders,errors,network,realDevice:false},null,2)+'\n');}
console.log('P2-B离线HTML三尺寸实渲染、无文字溢出、链接与无联网检查通过。');
