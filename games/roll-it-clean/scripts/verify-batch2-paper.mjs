import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const out=process.env.PAPER_BATCH2_OUT??'artifacts/paper-v1/batch2-six-cats';
const url=pathToFileURL(resolve(out,'play.html')).href;
const {assets}=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
const batch=assets.filter(asset=>asset.source?.startsWith('concepts-cats/paper/batch2-six-cats/'));
assert.equal(batch.length,14);
for(const {file,bytes,sha256} of batch){
 const content=await readFile(`public/assets/paper/${file}`);
 assert.equal(content.length,bytes,file);
 assert.equal(createHash('sha256').update(content).digest('hex'),sha256,file);
}
const {outputFiles:[probe]}=await build({stdin:{contents:`
export {visibleEndPoint} from './src/render/hit';
export {emptyRecruitmentData} from './src/core/recruitment';
export {CAT_COLLECTION_V2} from './src/core/cat-collection';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {visibleEndPoint,emptyRecruitmentData,CAT_COLLECTION_V2}=await import('data:text/javascript;base64,'+Buffer.from(probe.text).toString('base64'));
const cats=['orange','calico','black','tabby','british','siamese','american','ragdoll'];
const recruitmentData=emptyRecruitmentData(CAT_COLLECTION_V2);
Object.assign(recruitmentData.collection,{ownedCats:cats,highestMainLevelCleared:200});
const progress={version:3,bests:{},currentLevel:21,unlockedLevel:21,tutorialDone:true,soundEnabled:false,recruitmentData};
const asData=async file=>'data:image/webp;base64,'+(await readFile(`public/assets/paper/${file}`)).toString('base64');
const evidence=[];
await mkdir(out,{recursive:true});
const previewKey='roll-it-clean:batch2-art-preview:v3';
const normalHtml=await readFile(resolve(out,'play.html'),'utf8');
const seed=`<script>if(!localStorage.getItem(${JSON.stringify(previewKey+':paper-v4')}))localStorage.setItem(${JSON.stringify(previewKey+':paper-v4')},${JSON.stringify(JSON.stringify(progress))});</script>`;
const previewHtml=normalHtml.replaceAll('roll-it-clean:save:v3',previewKey).replace('<body>','<body>'+seed);
assert(previewHtml.includes(seed),'试玩页缺少单独的美术验收存档');
await writeFile(`${out}/all-cats-preview.html`,previewHtml);
const browser=await chromium.launch({channel:'chrome'});

async function touchRibbon(page,id){
 const s=await page.evaluate(()=>window.__game);
 const point=visibleEndPoint(s.ribbons,new Set(s.removed),id);
 const canvas=await page.locator('#game').boundingBox();
 await page.touchscreen.tap(canvas.x+s.layout.boardX+point.x*s.layout.boardScale,canvas.y+s.layout.boardY+point.y*s.layout.boardScale);
 await page.waitForFunction(id=>window.__game.removed.includes(id),id);
}

try{
 for(const [width,height,roster] of [[390,844,cats],[320,568,cats],[1440,900,['calico','british','siamese','ragdoll']]]){
  for(const cat of roster){
   const stem=cat==='calico'?'calico-v2':cat;
   const peekFile=cat==='orange'?'home-hero-composition.webp':cat==='calico'?'home-calico-peek-v2.webp':`home-${cat}-peek.webp`;
   const catchFile=cat==='calico'?'calico-paper-catch-v2.webp':`${cat}-paper-catch.webp`;
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<600});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.addInitScript(({progress,peek,sheet})=>{
    localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify(progress));
    window.evidence={peek:false,frames:{},responseMs:[]};
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     const result=draw.call(this,image,...args);
     if(this.canvas.id==='game'&&image instanceof HTMLImageElement){
      if(image.src===peek)window.evidence.peek=true;
      if(image.src===sheet&&args[2]===384&&args[3]===384){
       const frame=args[0]/384+args[1]/192;
       if(!window.evidence.frames[frame])queueMicrotask(()=>{window.evidence.frames[frame]??=this.canvas.toDataURL();});
      }
     }
     return result;
    };
    document.addEventListener('pointerup',()=>{
     const s=window.__game;
     if(s?.screen!=='playing')return;
     const at=performance.now();
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(window.__game.removed.length>s.removed.length)window.evidence.responseMs.push(performance.now()-at);
     }));
    },true);
   },{progress,peek:await asData(peekFile),sheet:await asData(catchFile)});
   await page.goto(url);
   await page.waitForFunction(()=>window.__game?.art.status==='ready');
   if(cat!=='orange'){
    await page.locator('#cats').tap();
    if(!await page.locator(`#companion-${cat}`).count())await page.locator('#cats-next').tap();
    await page.locator(`#companion-${cat}`).tap();
    await page.locator('#collection-home').tap();
   }
   await page.waitForFunction(cat=>window.__game.companionCat===cat&&window.evidence.peek,cat);
   const name=`${stem}-${width}`;
   await page.screenshot({path:`${out}/home-${name}.png`});
   await page.locator('#pet-cat').tap();
   assert.equal(await page.evaluate(()=>window.__game.catPerformance.moment),'pet');
   await page.locator('#start').tap();
   await page.waitForFunction(()=>window.__game.level===21&&window.__game.screen==='playing');
   for(const id of ['m21-1','m21-2','m21-3'])await touchRibbon(page,id);
   await page.waitForFunction(()=>Object.keys(window.evidence.frames).length===4);
   const {frames,responseMs}=await page.evaluate(()=>window.evidence);
   assert.deepEqual(Object.keys(frames),['0','1','2','3']);
   for(const i of [1,3])await writeFile(`${out}/catch-${name}-${i}.png`,Buffer.from(frames[i].split(',')[1],'base64'));
   assert.equal(await page.evaluate(()=>window.__game.mainTray.packed),1);
   await touchRibbon(page,'m21-5');
   assert.equal(await page.evaluate(()=>window.__game.removed.length),4);
   assert.deepEqual(errors,[]);
   evidence.push({cat,width,height,source:{peekFile,catchFile},frames:[0,1,2,3],responseMs});
   await page.close();
   console.log(cat,`${width}×${height}`, '首页、四格接包、继续点卷通过');
  }
 }
 await writeFile(`${out}/browser-checks.json`,JSON.stringify(evidence,null,2));
}finally{
 await browser.close();
}
