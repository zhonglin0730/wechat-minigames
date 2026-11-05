import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import {sha256} from './p1-17-evidence.mjs';
const root='artifacts/commercial/P3-A1',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const pack=read('wechat-build.json'),summary=read('summary.json'),acceptance=read('self-acceptance.json');
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<262144);assert.equal(pack.baseline,'2fca388');assert.equal(pack.baselineGameJSBytes,114922);
assert(read('protection.json').unchanged);assert.equal(summary.oldTests,1327);assert.equal(summary.realIntegrationComplete,false);assert.equal(read('conflict-matrix.json').rows.length,14);
assert(acceptance.every(item=>['通过','未通过','待真机·待开通'].includes(item.status)));assert.equal(read('identity-fixture.json').realIdentity.status,'not-integrated');
assert.equal(read('operations-placeholders.json').costRecord.actualCostCNY,null);
if(process.argv.includes('--require-visual-review')){
 const visual=read('visual-review.json'),render=read('report-render.json');assert.equal(visual.status,'通过');assert.equal(read('validation/result.json').status,'passed');
 assert.deepEqual(visual.screenshots.map(s=>[s.screenshot,s.sha256]),render.renders.map(s=>[s.screenshot,s.sha256]));
 for(const item of visual.screenshots)assert.equal(sha256(readFileSync(item.screenshot)),item.sha256);
 assert.equal(acceptance.find(item=>item.requirement==='Chrome报告三宽度').status,'通过');
 console.log(`P3-A1最终复核通过：${visual.screenshots.length}张Chrome原图sha与目检一致；24步通过，无旧证据变化。`);process.exit(0);
}
mkdirSync(`${root}/screenshots`,{recursive:true});const renders=[],errors=[],network=[];let renderFailure=null;
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  await page.setViewportSize(viewport);
  for(const name of ['index','conflicts','methods']){
   await page.goto(pathToFileURL(resolve(`${root}/${name}.html`)).href,{waitUntil:'load'});await page.evaluate(()=>scrollTo(0,0));
   const body=await page.locator('body').innerText();if(name==='index')for(const phrase of ['真实账户/云档接入未完成','另授权 P3-A2','实际账户接入成功才写完成','D01/D02','未执行git add','114922'])assert(body.includes(phrase),`缺少${phrase}`);
   const layout=await page.evaluate(()=>{
    const lines=node=>{const range=document.createRange();range.selectNodeContents(node);return range.getClientRects().length;};
    return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,headingLines:lines(document.querySelector('h1')),
     textOverflow:[...document.querySelectorAll('p,dd')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent),evidenceWidths:[...document.querySelectorAll('table.columns-4 th:nth-child(3)')].map(n=>n.getBoundingClientRect().width),secondColumnLines:[...document.querySelectorAll('tbody tr')].map(row=>lines(row.cells[1])),tables:[...document.querySelectorAll('.table')].map(n=>({clientWidth:n.clientWidth,scrollWidth:n.scrollWidth}))};
   });
   assert(layout.documentWidth<=viewport.width+1);assert.equal(layout.headingLines,1,'标题不得孤字换行');assert.deepEqual(layout.textOverflow,[]);assert(layout.secondColumnLines.every(n=>n===1),'状态列不得逐字换行');assert(layout.evidenceWidths.every(n=>n>=219),'证据列不得挤成逐字换行');
   for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.href))){const url=new URL(href);assert(url.protocol==='file:'&&existsSync(fileURLToPath(url)),`断链或外链${href}`);}
   for(let i=0;i<await page.locator('.table').count();i++){
    const scroll=await page.locator('.table').nth(i).evaluate(node=>{node.scrollLeft=node.scrollWidth;const actual=node.scrollLeft;node.scrollLeft=0;return {actual,expected:node.scrollWidth-node.clientWidth};});assert(Math.abs(scroll.actual-scroll.expected)<=1,'表格无法完整横向查看');
   }
   async function capture(label){const screenshot=`${root}/screenshots/${label}-${viewport.width}.png`;await page.screenshot({path:screenshot});renders.push({name:label,viewport,layout,screenshot,sha256:sha256(readFileSync(screenshot))});}
   await capture(name);
   if(name==='index')for(const [heading,label]of [['逐条自我验收','acceptance'],['未完成与风险','unverified']]){
    await page.getByRole('heading',{name:heading,exact:true}).evaluate(node=>node.scrollIntoView({block:'start'}));await capture(`index-${label}`);
    const table=page.locator('h2').filter({hasText:heading});await table.evaluate(node=>node.nextElementSibling.scrollLeft=node.nextElementSibling.scrollWidth);await capture(`index-${label}-right`);
   }
   if(name==='conflicts'){await page.locator('.table').evaluate(node=>node.scrollLeft=node.scrollWidth);await capture('conflicts-right');}
   if(name==='methods'){await page.getByRole('heading',{name:'权限、备份与成本',exact:true}).evaluate(node=>node.scrollIntoView({block:'start'}));await capture('methods-limits');}
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
}catch(error){renderFailure=String(error);throw error;}finally{await browser.close();writeFileSync(`${root}/report-render.json`,JSON.stringify({status:renderFailure||errors.length||network.length?'failed':'rendered',failure:renderFailure,renders,errors,network,realDevice:false,newGameUI:false},null,2)+'\n');}
console.log(`P3-A1三页HTML Chrome 320/390/1280实渲染：${renders.length}张截图；标题/状态可读、表格横滑、无页面溢出/外链/联网。原图目检另记visual-review.json。`);
