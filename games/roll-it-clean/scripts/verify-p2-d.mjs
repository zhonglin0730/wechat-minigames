import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root='artifacts/commercial/P2-D',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const pack=read('wechat-build.json'),items=read('self-acceptance.json');
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<pack.budget);assert.equal(pack.baselineGameJSBytes,98716);
assert(read('protection.json').unchanged);assert.deepEqual(read('bounds.json').map(b=>b.maxDraws),[16,10]);assert(items.every(i=>i.status==='通过'||i.status==='待真机'));
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}),errors=[],network=[],renders=[];
try{
 const page=await browser.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  await page.setViewportSize(viewport);await page.goto(pathToFileURL(resolve(`${root}/index.html`)).href,{waitUntil:'load'});
  const text=await page.locator('body').innerText();for(const phrase of ['按建议默认，待钟麟确认','24件','98716','16/10','prepared','待真机','未执行git add','不是120关正式内容','不1:1转重复印'])assert(text.includes(phrase),`缺${phrase}`);
  const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,
   headingLines:(()=>{const range=document.createRange();range.selectNodeContents(document.querySelector('h1'));return range.getClientRects().length;})(),
   textOverflow:[...document.querySelectorAll('p,li')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent),
   statusLines:[...document.querySelectorAll('tbody tr')].map(row=>{const range=document.createRange();range.selectNodeContents(row.cells[1]);return range.getClientRects().length;})}));
  assert(layout.documentWidth<=layout.width+1);assert.equal(layout.headingLines,1,'报告标题不得孤字换行');assert.deepEqual(layout.textOverflow,[]);assert(layout.statusLines.every(n=>n===1));
  for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.href))){const url=new URL(href);assert(url.protocol==='file:'&&existsSync(fileURLToPath(url)),`断链或外链${href}`);}
  const screenshot=`${root}/report-${viewport.width}.png`;await page.screenshot({path:screenshot});renders.push({viewport,layout,screenshot});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
}finally{await browser.close();writeFileSync(`${root}/report-render.json`,JSON.stringify({renders,errors,network,realDevice:false,newGameUI:false},null,2)+'\n');}
console.log('P2-D离线HTML Chrome 320/390/1280真实渲染通过：状态/所有权单行、无横向溢出/断链/联网。');
