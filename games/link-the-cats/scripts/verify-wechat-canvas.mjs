// Render the actual WeChat build in a browser with a controlled local wx adapter.
// No WeChat account, cloud, live ad or real device is involved.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {SAVE_KEY,freshProgress} from '../src/platform/store.ts';
import {legalPairs} from '../src/core/board.ts';

const pkg=resolve(import.meta.dirname,'../dist-wechat');
const out=resolve(import.meta.dirname,'../artifacts/wechat-canvas');
const bundle=await readFile(resolve(pkg,'game.js'));
const report={scope:'Chrome 加载微信构建包，微信接口模拟，无真机',sha256:createHash('sha256').update(bundle).digest('hex'),checks:[],errors:[]};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--disable-gpu','--no-proxy-server'],executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
  for(const [width,height,top,bottom] of [[320,568,48,8],[390,844,91,34]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    page.on('pageerror',e=>report.errors.push(e.message));
    // Fulfil all requests locally, including the game's runtime assets.
    await page.route('**/*',route=>{
      const {origin,pathname}=new URL(route.request().url());
      assert.equal(origin,'http://127.0.0.1:17422');
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}canvas{width:100%;height:100%;display:block}</style>'});
      if(/^\/paper\/[a-z0-9.-]+\.(webp|mp3)$/.test(pathname))return route.fulfill({path:resolve(pkg,pathname.slice(1))});
      return route.fulfill({status:404});
    });
    async function boot(seed){
      await page.goto('http://127.0.0.1:17422/');
      await page.evaluate(([top,bottom,key,seed])=>{
        const events={},data=new Map();
        if(seed)data.set(key,JSON.stringify(seed));
        let main;
        window.sim={events,data,text:[],art:[]};
        window.wx={
          createCanvas(){
            const el=document.createElement('canvas');
            if(!main){
              main=el;document.body.append(el);
              const c=el.getContext('2d'),paint=c.fillText.bind(c),draw=c.drawImage.bind(c);
              c.fillText=(value,...args)=>{
                if(!sim.text.includes(value))sim.text.push(value);
                if(value.includes('揭开笺印')||value.includes('点选中心'))sim.captionY=args[1];
                paint(value,...args);
              };
              c.drawImage=(a,...args)=>{
                if(a.src&&!sim.art.includes(a.src))sim.art.push(a.src);
                if(a instanceof HTMLCanvasElement&&args.length===2&&a.height>350)sim.trayBottom=args[1]+a.height;
                draw(a,...args);
              };
              for(const [type,key] of [['touchstart','start'],['touchend','end']])el.addEventListener(type,e=>events[key](e));
            }
            return el;
          },
          createImage:()=>new Image(),
          createInnerAudioContext:()=>sim.track=new Audio(),
          loadSubpackage(options){
            if(options.name==='sound'){
              sim.sound=options;queueMicrotask(()=>options.fail(Error('music offline')));return;
            }
            sim.load=options;return {onProgressUpdate(fn){sim.progress=fn;}};},
          getStorageSync:key=>data.get(key)??'',setStorageSync:(key,value)=>data.set(key,value),
          getWindowInfo:()=>({windowWidth:innerWidth,windowHeight:innerHeight,pixelRatio:2,safeArea:{top:20,bottom:innerHeight-bottom}}),
          getMenuButtonBoundingClientRect:()=>({x:innerWidth-95,left:innerWidth-95,right:innerWidth-8,bottom:top-8,top:top-40,width:87,height:32}),
          getPerformance:()=>sim.clock??performance,
          onTouchStart:f=>events.start=f,onTouchEnd:f=>events.end=f,onTouchMove(){},onTouchCancel(){},
          onHide:f=>events.hide=f,onShow:f=>events.show=f,onWindowResize(){},
        };
      },[top,bottom,SAVE_KEY,seed]);
      await page.evaluate(()=>window.GameGlobal={});
      await page.addScriptTag({content:bundle.toString()});
      await page.addScriptTag({content:await readFile(resolve(pkg,'paper/game.js'),'utf8')});
    }
    await boot();
    const read=()=>page.evaluate(key=>JSON.parse(sim.data.get(key)),SAVE_KEY);
    const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const shot=label=>page.screenshot({path:resolve(out,label+'-'+width+'.png')});
    await page.evaluate(()=>sim.progress({progress:45}));await frames();
    assert.ok(await page.evaluate(()=>sim.text.includes('正在铺好猫牌…')));
    await shot('boot');
    await page.evaluate(()=>sim.load.fail(new Error('模拟断线')));await frames();
    assert.ok(await page.evaluate(()=>sim.text.some(s=>s.includes('重试'))));
    await shot('retry');await page.touchscreen.tap(width/2,height/2);await frames();
    await page.evaluate(()=>sim.load.success());
    await page.waitForFunction(()=>sim.art.some(src=>src.endsWith('a1-home-ink.webp')),null,{timeout:6000});
    await shot('home');
    await page.touchscreen.tap(width/2,height-bottom-90);await frames();
    const first=(await read()).active;
    assert.equal(first.levelId,'1');
    await shot('first');
    const {rows,cols,layout}=first.board;
    const cell=Math.max(44,Math.min(56,Math.floor((width-48)/cols),Math.floor((height-top-bottom-193)/rows)));
    const x=(width-cols*cell)/2,minY=top+(height<650?94:105),maxY=height-bottom-(height<650?72:107);
    const y=Math.max(minY,(minY+maxY-rows*cell)/2);
    const pair=legalPairs(first.board)[0];
    for(const i of [pair.a,pair.b])await page.touchscreen.tap(x+(layout[i].x+.5)*cell,y+(layout[i].y+.5)*cell);
    await frames();
    const played=(await read()).active;assert.equal(played.matchCount,1);
    await page.evaluate(()=>sim.events.hide());await frames();
    assert.equal((await read()).active.phase,'paused');
    assert.ok(await page.evaluate(()=>sim.track.paused));
    await page.evaluate(()=>sim.events.show());await frames();
    const saved=(await read()).active;
    assert.equal(saved.runId,played.runId);assert.deepEqual(saved.board,played.board);
    await shot('pause');
    const endgame=freshProgress();endgame.growth.cleared=72;endgame.growth.journeyCleared=67;
    await boot(endgame);await page.evaluate(()=>sim.load.success());
    await page.waitForFunction(()=>sim.art.some(src=>src.endsWith('a1-home-ink.webp')),null,{timeout:10000});
    await page.touchscreen.tap(width/2,height-bottom-90);await frames();
    assert.equal((await read()).active.levelId,'journey-68');
    assert.ok(await page.evaluate(()=>sim.sound?.name==='sound'));
    await shot('dense');await page.touchscreen.tap(110,height-bottom-31);await frames();
    assert.ok(await page.evaluate(()=>sim.text.includes('确认清除')));
    await shot('aim');
    const layoutCheck=await page.evaluate(()=>[sim.captionY,sim.trayBottom]);
    assert.ok(layoutCheck[0]-layoutCheck[1]>=7, 'instruction overlaps the tray: '+layoutCheck);
    // Exercise the paper subpackage with the least room between the board and tools.
    const tea=freshProgress();tea.growth.cleared=51;
    await boot(tea);await page.evaluate(()=>sim.load.success());
    await page.waitForFunction(()=>sim.art.some(src=>src.endsWith('a1-home-ink.webp')));
    await page.evaluate(()=>{sim.at=performance.now();sim.clock={now:()=>sim.at};});
    await page.touchscreen.tap(width/2,height-bottom-90);await frames();
    const board=(await read()).active.board;
    const d=Math.max(44,Math.min(56,Math.floor((width-48)/board.cols),Math.floor((height-top-bottom-193)/board.rows)));
    const latest=height-bottom-(height<650?98:114)-d*board.rows;
    const start=minY>latest?Math.max(top+61,latest):Math.min(latest,Math.max(minY,(minY+maxY-d*board.rows)/2-(height<650?14:0)));
    async function touchTile(index){
      const tile=board.layout[index];
      await page.touchscreen.tap((width-d*board.cols)/2+(tile.x+.5)*d,start+(tile.y+.5)*d);
      await page.evaluate(()=>sim.at+=90);await frames();
    }
    for(const index of [5,59,4,13,8,80])await touchTile(index);
    await page.evaluate(()=>sim.at+=730);await frames();
    const earned=(await read()).active;
    assert.equal(earned.score,900);
    assert.ok(await page.evaluate(()=>sim.text.some(t=>t.includes('回甘茶泡好'))));
    await shot('tea');
    // Keep matching through the tea animation. The first extra hand lifts 48.
    const points=[];
    for(const [a,b,total] of [[9,72,1300],[48,53,1900],[20,73,2700],[16,52,3700],[14,75,4800]]){
      await touchTile(a);await touchTile(b);
      const hand=(await read()).active;
      assert.equal(hand.matchCount,points.length+4);
      assert.equal(hand.score,total);
      points.push(hand.relayPoints??0);
      if(a===48)await shot('relay');
    }
    assert.deepEqual(points,[0,100,300,600,900]);
    assert.ok(await page.evaluate(()=>sim.text.some(t=>/接力.*\+300/.test(t))));
    report.checks.push({width,height,firstPair:true,retry:true,hidePaused:true,originalBoard:true,level140Tools:true,teaAndNextMatch:true,relayPoints:points});
    await page.close();
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await browser.close();
  await writeFile(resolve(out,'checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}
