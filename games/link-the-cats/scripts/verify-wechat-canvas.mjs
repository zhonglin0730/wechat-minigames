// Render the actual WeChat build in a browser with a controlled local wx adapter.
// No WeChat account, cloud, live ad or real device is involved.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {SAVE_KEY,freshProgress} from '../src/platform/store.ts';
import {legalPairs} from '../src/core/board.ts';

import {wechatImages,roomKeys} from '../src/platform/assets.ts';
const files=Object.values(wechatImages);
const pkg=resolve(import.meta.dirname,'../dist-wechat');
const out=resolve(import.meta.dirname,'../artifacts/wechat-canvas');
const bundle=await readFile(resolve(pkg,'game.js'));
const report={scope:'Chrome 加载微信构建包，微信接口模拟，无真机',sha256:createHash('sha256').update(bundle).digest('hex'),checks:[],errors:[]};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--disable-gpu','--no-proxy-server'],executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
  for(const [width,height,top,bottom] of [[320,568,48,8],[390,844,91,34]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    page.on('pageerror',e=>report.errors.push(e.message));
    // Fulfil all requests locally, including the game's runtime assets.
    let blockPaths=false;
    await page.exposeFunction('readPackageImage',async path=>{
      assert.ok(files.includes(path));
      return (await readFile(resolve(pkg,path))).toString('base64');
    });
    await page.route('**/*',route=>{
      const {origin,pathname}=new URL(route.request().url());
      assert.equal(origin,'http://127.0.0.1:17422');
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}canvas{width:100%;height:100%;display:block}</style>'});
      if(pathname.endsWith('.webp'))report.errors.push(pathname);
      if(blockPaths&&files.includes(pathname.slice(1)))return route.fulfill({status:404});
      if(files.includes(pathname.slice(1))||pathname.endsWith('.mp3')&&pathname.startsWith('/paper/'))
        return route.fulfill({path:resolve(pkg,pathname.slice(1))});
      return route.fulfill({status:404});
    });
    async function boot(seed){
      await page.goto('http://127.0.0.1:17422/');
      await page.evaluate(([top,bottom,key,seed])=>{
        const events={},data=new Map();
        if(seed)data.set(key,JSON.stringify(seed));
        let main;
        window.sim={events,data,text:[],art:[],decoded:[],sources:new Map()};
        const src=img=>sim.sources.get(img.src)||new URL(img.src).pathname.slice(1);
        const nativeDraw=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(img.src&&!sim.art.includes(src(img)))sim.art.push(src(img));
          return nativeDraw.call(this,img,...args);
        };
        window.wx={
          shareAppMessage:card=>{sim.shared=card;},
          createCanvas(){
            const el=document.createElement('canvas');
            el.toTempFilePathSync=({fileType})=>{
              sim.photo=[el.width,el.height,fileType];
              sim.picture=el.toDataURL('image/jpeg',.94).split(',')[1];
              return 'wxfile://mock-card.jpg';
            };
            if(!main){
              main=el;document.body.append(el);
              const c=el.getContext('2d'),paint=c.fillText.bind(c),draw=c.drawImage.bind(c);
              c.fillText=(value,...args)=>{
                if(!sim.text.includes(value))sim.text.push(value);
                if(value.includes('揭开笺印')||value.includes('点选中心'))sim.captionY=args[1];
                paint(value,...args);
              };
              c.drawImage=(a,...args)=>{
                if(a instanceof HTMLCanvasElement&&args.length===2&&a.height>350)sim.trayBottom=args[1]+a.height;
                draw(a,...args);
              };
              for(const [type,key] of [['touchstart','start'],['touchend','end']])el.addEventListener(type,e=>events[key](e));
            }
            return el;
          },
          createImage:()=>{
            const img=new Image();
            img.addEventListener('load',()=>sim.decoded.push(src(img)));
            return img;
          },
          getFileSystemManager:()=>({async readFile({filePath,success,encoding}){
            if(encoding!=='base64')throw Error('unexpected encoding');
            const data=await window.readPackageImage(filePath);
            sim.sources.set('data:image/'+(filePath.endsWith('.png')?'png':'jpeg')+';base64,'+data,filePath);
            success({data});
          }}),
          createInnerAudioContext:()=>sim.track=new Audio(),
          loadSubpackage(options){
            if(options.name==='rooms'){queueMicrotask(options.success);return;}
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
    const completeHome=async(id=0)=>{
      const expected=['courtyard','courtyardWordmark','homeInk',id?'courtyardCats':'courtyardOrange'].map(k=>wechatImages[k]);
      await page.waitForFunction(paths=>paths.every(p=>sim.art.includes(p)),expected,{timeout:10000});
    };
    const allDecoded=()=>page.waitForFunction(paths=>paths.every(p=>sim.decoded.includes(p)),files,{timeout:12000});
    const shot=label=>page.screenshot({path:resolve(out,label+'-'+width+'.png')});
    await page.evaluate(()=>sim.progress({progress:45}));await frames();
    assert.ok(await page.evaluate(()=>sim.text.includes('正在铺好猫牌…')));
    await shot('boot');
    await page.evaluate(()=>sim.load.fail(new Error('模拟断线')));await frames();
    assert.ok(await page.evaluate(()=>sim.text.some(s=>s.includes('重试'))));
    await shot('retry');await page.touchscreen.tap(width/2,height/2);await frames();
    await page.evaluate(()=>sim.load.success());
    await completeHome();
    await shot('home');
    await page.touchscreen.tap(width/2,height-bottom-90);await frames();
    const first=(await read()).active;
    assert.equal(first.levelId,'1');
    await shot('first');
    const {rows,cols,layout}=first.board;
    // 第一关画幅收至 4.5 × 3，逻辑原点仍按六列四行居中。点击新牌心，避免误用旧的窄间距。
    const cell=Math.max(44,Math.min(80,Math.floor((width-48)/4.5),Math.floor((height-top-bottom-193)/3)));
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
    await completeHome();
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
    await completeHome();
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
    for(let id=0;id<8;id++){
      const p=freshProgress();
      p.growth.cleared=72;p.growth.journeyCleared=68;
      p.owned=[0,1,2,3,4,5,6,7];p.companion=id;
      await boot(p);await page.evaluate(()=>sim.load.success());
      await completeHome(id);await allDecoded();await shot('cat-'+id);
      if(id!==0)continue;
      await page.touchscreen.tap(width/2,height-bottom-26);
      for(let n=5;n>=0;n--){
        await page.waitForFunction(paths=>paths.every(p=>sim.art.includes(p)),
          [wechatImages[roomKeys[n]],wechatImages[n===0?'roomProps':'laterRoomProps']],{timeout:4500});
        await frames();await shot('room-'+(n+1));
        if(n>0)await page.touchscreen.tap(57,height-bottom-31);
      }
      await page.touchscreen.tap(width-35,top+31);await frames();await shot('studio');
      assert.ok(await page.evaluate(()=>sim.text.includes('分享照片')&&!sim.shared&&!sim.photo));
      await page.touchscreen.tap(width*.7,height-bottom-33);await frames();
      const card=await page.evaluate(()=>[sim.photo,sim.shared]);
      assert.deepEqual(card[0],[1000,800,'jpg']);
      assert.equal(card[1]?.imageUrl,'wxfile://mock-card.jpg');
      assert.match(card[1]?.title,/连个喵喵.*小橘.*阳光窗台/);
    }
    const patio=freshProgress();
    patio.growth.cleared=20;patio.owned=[0,1];
    patio.yard={task:{cat:0,slot:3,mate:1,when:'2020-01-01'}};
    await boot(patio);await page.evaluate(()=>sim.load.success());
    await completeHome();await allDecoded();
    await page.touchscreen.tap(width/2,height-bottom-26);await frames();
    await page.touchscreen.tap(width*.34,height-bottom-30);await frames();
    assert.ok(await page.evaluate(()=>sim.text.includes('有新变化')));
    await page.touchscreen.tap(width*.83,height-bottom-28);await frames();
    assert.equal((await read()).yard.last.slot,3);
    assert.equal((await read()).yard.visits['01'].days,1);
    await shot('patio');
    await page.touchscreen.tap(width*.378,top+23);await frames();
    assert.ok(await page.evaluate(()=>sim.text.includes('一起玩')));
    await shot('pair');
    await page.touchscreen.tap(width*.62,top+23);await frames();
    const seasonLines=await page.evaluate(()=>sim.text.filter(s=>s.includes(' · ')&&/^(春樱|夏萤|秋桂|冬雪)/.test(s)));
    assert.ok(seasonLines.length>=2);
    const [label,goal]=seasonLines;
    const expected={春樱:'折纸花',夏萤:'找风铃',秋桂:'秋日练手',冬雪:'暖冬练手'};
    assert.ok(goal.includes(expected[label.slice(0,2)]),goal+' in '+label);
    await shot('season');
    blockPaths=true;
    await boot();await page.evaluate(()=>sim.load.success());
    await completeHome();await allDecoded();
    await shot('fallback-home');
    await page.touchscreen.tap(width/2,height-bottom-90);await frames();
    assert.equal((await read()).active.levelId,'1');
    await shot('fallback-game');
    const fallback=(await read()).active;
    const chosen=legalPairs(fallback.board)[0];
    for(const i of [chosen.a,chosen.b]){
      const tile=fallback.board.layout[i];
      await page.touchscreen.tap(x+(tile.x+.5)*cell,y+(tile.y+.5)*cell);
    }
    await frames();assert.equal((await read()).active.matchCount,1);
    for(let turn=0;turn<12;turn++){
      const run=(await read()).active;
      if(run.phase==='won')break;
      const move=legalPairs(run.board)[0];
      for(const index of [move.a,move.b]){
        const tile=run.board.layout[index];
        await page.touchscreen.tap(x+(tile.x+.5)*cell,y+(tile.y+.5)*cell);
      }
      await frames();
    }
    const won=await read();
    assert.equal(won.active.phase,'won');
    assert.equal(won.comboBest,won.active.peakCombo);
    assert.ok(await page.evaluate(()=>!sim.shared&&!sim.photo));
    await shot('result');
    await page.touchscreen.tap(width-32,top+37);await frames();
    const [photo,share]=await page.evaluate(()=>[sim.photo,sim.shared]);
    assert.deepEqual(photo,[1000,800,'jpg']);
    assert.deepEqual(Object.keys(share).sort(),['imageUrl','title']);
    assert.equal(share.imageUrl,'wxfile://mock-card.jpg');
    assert.match(share.title,/小橘.*第1关/);
    assert.doesNotMatch(share.title,/新纪录/);
    await writeFile(resolve(out,'share-'+width+'.jpg'),Buffer.from(await page.evaluate(()=>sim.picture),'base64'));
    await page.evaluate(()=>{sim.events.hide();sim.events.show();});await frames();
    assert.deepEqual(await read(),won);
    await shot('share-return');
    report.checks.push({width,height,firstPair:true,retry:true,hidePaused:true,originalBoard:true,patio:true,level140Tools:true,teaAndNextMatch:true,relayPoints:points,noWebP:true,cats:8,rooms:6,photoOnTap:true,decoded:files.length,filesystemHome:true,fallbackFirstPair:true,resultShare:share.title});
    await page.close();
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await browser.close();
  await writeFile(resolve(out,'checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}
