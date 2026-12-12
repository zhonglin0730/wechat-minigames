// Optional browser verification. Install @playwright/test locally or supply it via NODE_PATH.
'use strict';
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {jobs,courses}=require('./content');
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const out=path.join(__dirname,'artifacts');fs.mkdirSync(out,{recursive:true});
  const errors=[];
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname,'play.html')).href+'?trial=classic');
    const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
    async function tap(id,target=page){
      const box=await target.locator('[data-action="'+id+'"]').first().boundingBox();
      assert.ok(box && box.width>5 && box.height>5,id);
      await target.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    }
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quiz-ticket-v1')));
    async function play(lane){
      let r=(await saved()).runs[lane];
      while(!r.finished){
        if(r.picks.length===r.at)await tap('opt'+r.orders[r.at].indexOf(0));
        await tap('next');r=(await saved()).runs[lane];
      }
      assert.ok(r.ok);
    }
    await shot('entry');await tap('school');
    assert.match(await page.locator('#status').textContent(),/18/);
    await tap('opt'+(await saved()).runs.school.orders[0].indexOf(0));
    await shot('first-feedback');await page.reload();await tap('school');
    assert.ok(await page.locator('[data-action="next"]').count());
    await play('school');
    for(const id of ['p3','p2','p4','p5','p6','p7','p8']){
      await tap('take/'+id);await play('school');
    }
    await shot('graduation');await tap('take/j1');await play('school');
    await tap('jobs');await tap('job/venue');
    const j=jobs.venue;
    for(const id of [...j.subjects.slice(0,2),j.exam]){
      await tap('take/'+id);await play('venue');
    }
    assert.equal((await saved()).marks[j.exam].next,undefined);
    await shot('qualification');await tap('home');await page.reload();
    await page.setViewportSize({width:320,height:568});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await tap('jobs');await tap('job/venue');
    await tap('opt'+(await saved()).runs.venue.invite.indexOf(0));
    assert.equal((await saved()).runs.venue.picks.length,1);
    await play('venue');assert.equal((await saved()).marks[j.exam].next,j.follow[0]);
    for(const lane of ['retail','media']){
      await tap('home');await tap('jobs');await tap('job/'+lane);
      const job=jobs[lane];
      for(const id of [...job.subjects.slice(0,2),job.exam]){
        await tap('take/'+id);await play(lane);
      }
      await shot(lane+'-qualification');
      const before=await saved();assert.ok(!before.marks[job.exam].next);
      await tap('opt'+before.runs[lane].invite.indexOf(0));
      assert.equal((await saved()).runs[lane].id,job.follow[0]);
      assert.equal((await saved()).runs[lane].picks.length,1);
      await play(lane);
      if(lane==='retail'){
        await tap('take/retailNeed');
        assert.equal(await page.locator('[data-action^="opt"]').count(),4);
        await play(lane);
        assert.equal((await saved()).done.retailNeed,4);
        assert.equal((await page.getByRole('button').allTextContents()).includes('先收工'),true);
        const offer=(await saved()).buyer;
        // Choose a different umbrella so the receipt cannot pass by always showing the short one.
        await tap('opt'+offer.order.indexOf(1));
        await tap('home');
        await page.reload();await tap('jobs');await tap('job/retail');
        for(let i=0;i<4;i++){
          await tap('take/buyerReview');
          const state=await saved(), lot=state.buyer.lots[i];
          const pick=courses.buyerPick.questions.find(q=>q.id===lot.id);
          const slip=pick.receipts[lot.option];
          if(i===0)assert.equal(lot.option,1);
          assert.ok((await page.locator('#status').textContent()).includes(slip.q));
          assert.deepEqual((await page.locator('[data-action^="opt"]').allTextContents()).sort(),slip.options.slice().sort());
          const review=state.runs.buyerReview;
          await tap('opt'+review.orders[review.at].indexOf(0));
          if(i===3){await tap('next');break;}
          await tap('take/buyerPick');
          const next=(await saved()).runs.buyerPick;
          assert.equal(next.at,i+1);
          await tap('opt'+next.orders[next.at].indexOf(0));
        }
        const completed=await saved();
        assert.equal(completed.done.buyerPick,3);
        assert.equal(completed.done.buyerReview,4);
        assert.ok(completed.buyer.receipt.session>completed.buyer.offDuty.session);
        const earlier=completed.buyer.lots;
        await page.reload();await tap('jobs');await tap('job/retail');await tap('newBatch');
        let returnsSeen=0;
        for(let i=0;i<4;i++){
          const pick=(await saved()).runs.buyerPick;
          const shelf=courses.buyerPick.questions[pick.deck[i]];
          const last=earlier.find(lot=>lot.id===shelf.id);
          await tap('opt'+pick.orders[i].indexOf(last?.option??0));
          await tap('take/buyerReview');
          if(last){
            const previous=shelf.receipts[last.option];
            const printed=await page.locator('#status').innerText();
            assert.ok(printed.includes('回访单') && printed.includes(previous.options[last.decision]));
            assert.ok(!printed.includes(previous.q));
            assert.equal(await page.locator('[data-action^="opt"]').count(),4);
            returnsSeen++;
          }
          const slip=(await saved()).runs.buyerReview;
          await tap('opt'+slip.orders[i].indexOf(0));
          await tap(i===3?'next':'take/buyerPick');
        }
        assert.ok(returnsSeen>0);
      }
    }
    const demo=await page.context().newPage();
    await demo.setViewportSize({width:375,height:667});
    await demo.addInitScript(()=>{
      let seed=18;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    const demoUrl=pathToFileURL(path.join(__dirname,'play.html')).href+'?trial=buyer';
    await demo.goto(demoUrl);
    assert.match(await demo.locator('#status').innerText(),/顾客需求.*试岗单/);
    assert.equal(await demo.locator('[data-action^="opt"]').count(),4);
    const demoState=await demo.evaluate(()=>JSON.parse(localStorage.getItem('quiz-ticket-v1-buyer')));
    assert.ok(!demoState.buyer.trial);
    const demoTap=id=>tap(id,demo);
    const demoSave=()=>demo.evaluate(()=>JSON.parse(localStorage.getItem('quiz-ticket-v1-buyer')));
    for(let batch=0;batch<3;batch++){
      if(batch)await demoTap('newBatch');
      for(let i=0;i<4;i++){
        const state=await demoSave(), pick=state.runs.buyerPick;
        if(batch===2 && i===3){
          assert.match(await demo.locator('#status').innerText(),/翻面姓名牌.*早晚班/);
          await demo.screenshot({path:path.join(out,'stock-choice.png')});
          await demoTap('changeStock');
          assert.match(await demo.locator('#status').innerText(),/烫金名牌 · 试卖回单/);
        }else{
          const order=pick?pick.orders[i]:state.buyer.order;
          await demoTap('opt'+order.indexOf(0));
          await demoTap('take/buyerReview');
        }
        const review=(await demoSave()).runs.buyerReview;
        await demoTap('opt'+review.orders[i].indexOf(0));
        await demoTap(i===3?'next':'take/buyerPick');
      }
    }
    assert.equal((await demoSave()).runs.buyerPick.score,4);
    assert.deepEqual(await demo.locator('button').allTextContents(),['看他最后刻了哪个字','先收工']);
    assert.ok(!(await demo.locator('#status').innerText()).includes('陳'));
    await demoTap('home');
    await demo.reload();
    assert.match(await demo.locator('#status').innerText(),/刻字的客人回来了/);
    await demoTap('newBatch');
    const question=await demo.locator('#status').innerText();
    assert.match(question,/烫金名牌.*圈.*陳/s);
    const keys=await demo.locator('[data-action^="opt"]').allTextContents();
    assert.equal(keys.length,4);
    assert.equal((await demoSave()).runs.buyerReview.picks.length,0);
    await demo.reload();await demoTap('take/buyerReview');
    assert.deepEqual(await demo.locator('[data-action^="opt"]').allTextContents(),keys);
    assert.equal(await demo.locator('#status').innerText(),question);
    await demoTap('opt'+keys.indexOf('把字形放到最终尺寸看'));
    const nextShelf=courses.buyerPick.questions[(await demoSave()).runs.buyerPick.deck[1]];
    const preview=demo.locator('[data-action="take/buyerPick"]');
    assert.equal(await preview.innerText(),nextShelf.visit);
    assert.ok(await preview.getAttribute('aria-description'));
    await demo.screenshot({path:path.join(out,'engraving-next-shelf.png')});
    await demoTap('take/buyerPick');
    for(let i=1;i<4;i++){
      const pick=(await demoSave()).runs.buyerPick;
      if(await demo.locator('[data-action="keepStock"]').count())await demoTap('keepStock');
      else{
        await demoTap('opt'+pick.orders[i].indexOf(0));
        await demoTap('take/buyerReview');
      }
      const review=(await demoSave()).runs.buyerReview;
      await demoTap('opt'+review.orders[i].indexOf(0));
      if(i===1 || i===2){
        const label=await preview.innerText(), detail=await preview.getAttribute('aria-description');
        assert.ok(label!=='挑下一款' && detail);
        await demoTap('home');await demo.reload();
        assert.equal(await preview.innerText(),label);
        assert.equal(await preview.getAttribute('aria-description'),detail);
      }
      await demoTap(i===3?'next':'take/buyerPick');
    }
    const fourth=await demoSave();
    assert.equal(fourth.buyer.lots.length,4);
    assert.equal(fourth.runs.buyerPick.score,4);
    assert.equal(fourth.runs.buyerReview.score,4);
    assert.deepEqual(fourth.buyer.lots[0].prior,{returning:false,action:0});
    assert.match(await demo.locator('[data-action="newBatch"]').innerText(),/再挑一批/);
    assert.equal((await saved()).done.buyerPick,3);
    await demo.close();
    // 用同一条四班路线核对剧场预告，直到真的选茶、交回单、收工。
    const theater=await context.newPage();
    await theater.setViewportSize({width:375,height:667});
    await theater.addInitScript(()=>{
      let seed=4;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    await theater.goto(pathToFileURL(path.join(__dirname,'play.html')).href+'?trial=engraving');
    async function tapLabel(label){
      const button=theater.getByRole('button',{name:label,exact:true});
      await tap(await button.getAttribute('data-action'),theater);
    }
    for(const label of ['看他最后刻了哪个字','把字形放到最终尺寸看','去夜市挑灯','夹在价牌边的充电夹灯',
      '看试卖回单','夹口用的小垫片','去宿舍书车挑灯','窄光夹页灯，光落在书上','看试卖回单','夹着书连翻两页'])await tapLabel(label);
    const theaterDoor=theater.getByRole('button',{name:'去剧场挑饮料',exact:true});
    assert.match(await theaterDoor.getAttribute('aria-description'),/扫完码.*往回走/);
    await tapLabel('去剧场挑饮料');
    assert.match(await theater.locator('#status').innerText(),/付款记录/);
    await tapLabel('可拧紧的小瓶茶');await tapLabel('看试卖回单');
    assert.match(await theater.locator('#status').innerText(),/六个人/);
    await theater.screenshot({path:path.join(out,'theater-queue-receipt.png')});
    await tapLabel('给付完钱的人拿茶');await tapLabel('看成绩');
    assert.match(await theater.locator('#status').innerText(),/拿茶口挪好了/);
    await tapLabel('先收工');await theater.reload();
    await tapLabel('去看第七个人在等什么');
    assert.match(await theater.locator('#status').innerText(),/给我爸/);
    assert.equal(await theater.locator('[data-action^="opt"]').count(),4);
    await tapLabel('给挑口味的人看瓶签');
    assert.match(await theater.locator('#status').innerText(),/答对了/);
    await tap('take/buyerPick',theater);
    const fifth=await theater.evaluate(()=>JSON.parse(localStorage.getItem('quiz-ticket-v1-engraving')));
    assert.equal(fifth.runs.buyerPick.at,1);assert.equal(fifth.runs.buyerReview.picks.length,1);
    await theater.close();
    // Exercise the packaged WeChat entry with its real canvas and touch adapter.
    const wxpage=await browser.newPage({viewport:{width:375,height:667}});
    wxpage.on('pageerror',e=>errors.push(e.message));
    await wxpage.setContent('<canvas></canvas>');
    const wxImages={};
    for(const file of ['bay.jpg','zhou.png']){
      const data=fs.readFileSync(path.join(__dirname,'dist-wechat',file));
      wxImages[file]='data:image/'+(file.endsWith('.jpg')?'jpeg':'png')+';base64,'+data.toString('base64');
    }
    await wxpage.evaluate(images=>{
      const canvas=document.querySelector('canvas');
      window.wxLoaded=new Set();
      window.wx={
        createCanvas:()=>canvas,getStorageSync:()=>window.wxsave,
        createImage(){
          const img=new Image();
          Object.defineProperty(img,'src',{
            set(file){
              const key=file.replace(/^\.\//,'');
              if(!images[key])throw Error('微信包图片缺失 '+file);
              img.addEventListener('load',()=>window.wxLoaded.add(key),{once:true});
              img.setAttribute('src',images[key]);
            },
            get(){return img.getAttribute('src');}
          });
          return img;
        },
        setStorageSync:(_,v)=>{window.wxsave=JSON.parse(JSON.stringify(v));},
        getWindowInfo:()=>({windowWidth:375,windowHeight:667,pixelRatio:1,safeArea:{top:24,bottom:650}}),
        getMenuButtonBoundingClientRect:()=>({bottom:52}),
        onTouchStart:fn=>{window.wxstart=fn;},
        onTouchEnd:fn=>{window.wxtap=(x,y)=>{
          const touch={clientX:x,clientY:y};
          window.wxstart?.({touches:[touch]});
          fn({changedTouches:[touch]});
        };},
        onShow:()=>{},onHide:()=>{},onWindowResize:()=>{}
      };
    },wxImages);
    await wxpage.addScriptTag({path:path.join(__dirname,'dist-wechat','game.js')});
    await wxpage.waitForFunction(()=>window.wxLoaded.size===2 && window.wxtap);
    // 胶囊底边 52，加 8 留白。用触点从海湾暂停菜单进入旧机台。
    await wxpage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const top=60, height=650-top, scale=Math.min(375/390,height/650);
    await wxpage.evaluate(([x,y])=>window.wxtap(x,y),[375/2+(352-195)*scale,top+40*scale]);
    await wxpage.waitForFunction(()=>window.wxsave?.bay?.paused);
    await wxpage.evaluate(([x,y])=>window.wxtap(x,y),[375/2,top+height/2+104*scale]);
    assert.equal(await wxpage.evaluate(()=>window.wxsave?.atCabinet),true);
    await wxpage.evaluate(()=>window.wxtap(187,452)); // 旧机台第二个入口「小学入学」
    assert.equal(await wxpage.evaluate(()=>window.wxsave?.runs?.school?.id),'p1');
    assert.deepEqual(errors,[]);
    console.log('真实 Chrome 触屏输入通过：两条路线、刷新恢复、小屏续玩和本机记录。微信构建入口通过 Canvas 与触摸适配模拟检查。');
  } finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
