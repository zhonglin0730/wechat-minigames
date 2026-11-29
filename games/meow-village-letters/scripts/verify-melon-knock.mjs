import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

async function tracePixels(page) {
  return page.evaluate(() => {
    const canvas=document.querySelector('#game'), ctx=window.melonProbe.snapshot();
    const scale=canvas.width/canvas.clientWidth;
    return window.__MVL_PILOT__.getButtons().filter(b=>b.id.startsWith('melon_knock_')).map(b=>{
      const radius=(b.w-10)/2, x=b.x+b.w/2, y=b.y+6+radius;
      return [3,7,11].map(offset=>[-1,1].flatMap(side=>{
        const column=Math.round((x+side*(radius+offset))*scale);
        return Array.from(ctx.getImageData(column,Math.round(y*scale)-1,1,3).data);
      }));
    });
  });
}

function countTraces(before,after) {
  return after.map((pixels,i) =>
    pixels.filter((p,j)=>p.some((v,k)=>Math.abs(v-before[i][j][k])>8)).length);
}

// 对比开敲前后的真实像素，蟹钳周围、瓜缝和板外都应保留原来的画面。
async function checkClearance(page) {
  return page.evaluate(() => {
    const canvas=document.querySelector('#game'), ctx=window.melonProbe.snapshot();
    const scale=canvas.width/canvas.clientWidth;
    const before=window.melonProbe.unplayed;
    function maxDifference(x,y,w,h) {
      const region=[x,y,w,h].map(n=>Math.round(n*scale));
      const original=before.getImageData(...region).data, current=ctx.getImageData(...region).data;
      return current.reduce((max,v,i)=>Math.max(max,Math.abs(v-original[i])),0);
    }
    const buttons=window.__MVL_PILOT__.getButtons();
    const guide=buttons.find(b=>b.id==='melon_guide');
    const fruit=buttons.filter(b=>b.id.startsWith('melon_knock_'));
    const radius=(fruit[0].w-10)/2;
    const leftRind=guide.x+guide.w-5-2*radius*.72;
    const y=fruit[0].y+6+radius;
    const gaps=fruit.slice(1).map((b,i)=>(fruit[i].x+fruit[i].w+b.x)/2);
    return [
      maxDifference(guide.x,guide.y+radius*1.05-12,leftRind-2-guide.x,24),
      ...gaps.map(x=>maxDifference(x-4,y-6,8,12)),
      maxDifference(0,y-6,10,12), maxDifference(canvas.clientWidth-10,y-6,10,12),
    ];
  });
}

await runCanvasChecks('melon-knock', async ({base,page,width,state,wait,check,click,shot}) => {
  const origin = process.argv[2] || base;
  // 只观测实际提交给画布的文字与送往声卡的声音。判瓜不读游戏规则或摆盘。
  await page.addInitScript(() => {
    const probe = window.melonProbe = {sounds:[], text:[], press:null, paintMs:null};
    // 在副本上取像素，避免连续读回让 Chrome 中途切换游戏画布的光栅化方式。
    probe.snapshot = () => {
      const source=document.querySelector('#game'), copy=document.createElement('canvas');
      copy.width=source.width;
      copy.height=source.height;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(source,0,0);
      return ctx;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      start.apply(this,args);
      if (this.buffer) probe.sounds.push({buffer:this.buffer,context:this.context});
    };
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function(...args) {
      if (this.canvas.id === 'game') probe.text = [];
      return clear.apply(this,args);
    };
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(word,x,y,...args) {
      if (this.canvas.id === 'game') {
        probe.text.push({word,x,y});
        if (word === '已选' && probe.press && Math.abs(x-probe.press.x)<3 && probe.paintMs === null) {
          probe.paintMs = performance.now() - probe.press.time;
        }
      }
      return draw.call(this,word,x,y,...args);
    };
    window.addEventListener('pointerdown', event => {
      const canvas = document.querySelector('#game').getBoundingClientRect();
      probe.press = {x:event.clientX - canvas.x,time:performance.now()};
      probe.paintMs = null;
    },true);
  });
  await page.goto(origin + '/?island=coral&play=melon');
  await wait('melon_guide');
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  if (width === 320) {
    let pictured=false;
    for (let basket=0;basket<6;basket++) {
      await page.evaluate(() => new Promise(done=>requestAnimationFrame(()=>{
        window.melonProbe.unplayed=window.melonProbe.snapshot();
        done();
      })));
      await click('melon_guide');
      await wait('melon_knock_0');
      const blank=await tracePixels(page);
      for(let i=0;i<3;i++) await click('melon_knock_'+i);
      await page.waitForTimeout(1200);
      const counts=countTraces(blank,await tracePixels(page));
      assert.deepEqual([...counts].sort(),[1,2,3],'窄屏无纸签时可单看余纹分辨三颗瓜');
      const differences=await checkClearance(page);
      assert.ok(differences.every(d=>d<=8),'蟹钳、两处瓜缝和左右板沿应保持留白，像素差 '+differences);
      const ripe=counts.indexOf(3);
      if (counts[1]===2 && ripe===2) {
        await shot('quiet-traces');
        pictured=true;
      }
      await click('melon_knock_'+ripe);
      await click('melon_pick');
      await wait('melon_again');
      if (basket<5) await click('melon_again');
    }
    assert.ok(pictured,'覆盖中瓜双短弧紧邻右瓜三长弧的摆盘');
    await page.goto(origin + '/?hour=8&weather=clear');
    await click('title_open_settings');
    await click('set_toggle_sfx');
    await click('set_toggle_motion');
    await click('close_settings_modal');
    await click('title_enter_game');
    await click('nav_map');
    if (await page.evaluate(() => window.__MVL_PILOT__.getButtons().some(b => b.id === 'welcome_together'))) {
      await click('welcome_together');
      await click('scenic_to_map');
    }
    for (const id of ['map_town_breezeport','map_go_town','scenic_spot_bp_pier','pier_buy_ticket','pier_board','island_melon_knock']) await click(id);
    assert.equal((await state()).settings.muted,true);
    assert.equal((await state()).settings.reducedMotion,true);
  }
  const muted = width === 320;
  const touch = muted ? await page.context().newCDPSession(page) : null;
  const has = id => page.evaluate(id => window.__MVL_PILOT__.getButtons().some(b => b.id === id),id);
  const resetSound = () => page.evaluate(() => { window.melonProbe.sounds.length = 0; });
  const describeSound = () => page.evaluate(() => {
    const sounds = window.melonProbe.sounds;
    if (sounds.length !== 1) throw new Error('敲一次实际播放了 '+sounds.length+' 个采样');
    const {buffer,context} = sounds[0];
    if (context.state !== 'running') throw new Error('敲瓜音频尚未解锁');
    const data = buffer.getChannelData(0), rate = buffer.sampleRate;
    function energy(from,to) {
      let sum=0;
      for(let i=Math.floor(from*rate);i<to*rate;i++) sum+=(data[i] || 0)**2;
      return Math.sqrt(sum/((to-from)*rate));
    }
    // 搜索起音的主频，并量出 110 毫秒后还剩多少共鸣。
    let pitch=0, best=0;
    for(let f=90;f<=540;f+=5) {
      let re=0, im=0;
      for(let i=0;i<rate*.05;i+=4) {
        const angle=2*Math.PI*f*i/rate;
        re+=data[i]*Math.cos(angle);
        im+=data[i]*Math.sin(angle);
      }
      const power=re*re+im*im;
      if(power>best) {best=power;pitch=f;}
    }
    // 取尾段的 407 Hz 分量；用 Hann 窗隔开 181 Hz 瓜腔。
    let re=0, im=0, weight=0;
    const length=Math.round(.04*rate), offset=Math.round(.11*rate);
    for(let i=0;i<length;i++) {
      const w=.5-.5*Math.cos(2*Math.PI*i/(length-1));
      const phase=2*Math.PI*407*i/rate;
      const sample=(data[offset+i] || 0)*w;
      re+=sample*Math.cos(phase);
      im+=sample*Math.sin(phase);
      weight+=w;
    }
    return {pitch,tail:energy(.11,.15)/energy(.008,.04),midTail:2*Math.hypot(re,im)/weight};
  });
  const knocks = [];
  const listen = async index => {
    const id = 'melon_knock_'+index;
    await wait(id);
    await check();
    const b = await page.evaluate(id => window.__MVL_PILOT__.getButtons().find(b => b.id===id),id);
    const box = await page.locator('#game').boundingBox();
    const x = b.x+b.w/2, y = b.y+b.h/2;
    const point = {x:box.x+x,y:box.y+y};
    await resetSound();
    if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    else { await page.mouse.move(point.x,point.y); await page.mouse.down(); }
    await page.waitForFunction(x => window.melonProbe.text.some(t => t.word==='已选' && Math.abs(t.x-x)<3),x);
    const word = await page.evaluate(({x,y}) => window.melonProbe.text.find(t =>
      ['嗒','咚——','噗'].includes(t.word) && Math.abs(t.x-x)<3 && t.y>y)?.word,{x,y});
    if (muted) assert.ok(word);
    else assert.equal(word,undefined,'有声试玩靠瓜音挑选，画面不标出音色');
    const sound = muted ? null : await describeSound();
    await page.waitForTimeout(110);
    if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await page.mouse.up();
    assert.equal(await page.evaluate(() => window.melonProbe.sounds.length),muted ? 0 : 1);
    const latency=await page.evaluate(() => window.melonProbe.paintMs);
    assert.notEqual(latency,null);
    knocks.push(latency);
    return {word,sound};
  };
  await shot('shore');
  assert.equal(await has('melon_pick'),false);
  const visit = (await state()).world.islands.day.visits;
  let lastRipe;
  for (let basket=0;basket<2;basket++) {
    await resetSound();
    if (!muted && basket===0) {
      // 新标签的首个动作也是触摸，确认移动浏览器音频能随示范手势启动。
      const entryTouch=await page.context().newCDPSession(page);
      await entryTouch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
      const guide=await page.evaluate(() => window.__MVL_PILOT__.getButtons().find(b=>b.id==='melon_guide'));
      const game=await page.locator('#game').boundingBox();
      const point={x:game.x+guide.x+guide.w/2,y:game.y+guide.y+guide.h/2};
      await entryTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await entryTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await entryTouch.send('Emulation.setTouchEmulationEnabled',{enabled:false});
      await entryTouch.detach();
      await wait('melon_knock_0');
    } else await click('melon_guide');
    const reference = muted ? null : await describeSound();
    if (touch) await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    const unknocked = muted ? null : await tracePixels(page);
    const samples=[];
    for (let i=0;i<3;i++) {
      samples.push(await listen(i));
      if (unknocked && i===0) assert.deepEqual(countTraces(unknocked,await tracePixels(page)).slice(1),[0,0],'未敲的瓜不显示线索');
    }
    if (touch) await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    if (muted) assert.deepEqual(samples.map(s=>s.word).sort(),['嗒','咚——','噗'].sort());
    const ripe = samples.findIndex(s => muted ? s.word==='咚——' : s.sound.pitch===reference.pitch && s.sound.tail===reference.tail);
    assert.ok(ripe>=0 && ripe!==lastRipe);
    if (!muted) {
      const [low,hollow,high]=samples.map(s=>s.sound).sort((a,b)=>a.pitch-b.pitch);
      assert.ok(high.pitch>1.8*hollow.pitch && hollow.pitch>1.18*low.pitch);
      assert.ok(hollow.tail>.15 && low.tail<.06 && high.tail<.06);
      assert.ok(hollow.midTail>.027,'熟瓜衰减 110–150 ms 后仍应听得见中频');
      await page.waitForTimeout(1150);
      const marks=await tracePixels(page);
      const counts=countTraces(unknocked,marks);
      assert.deepEqual([...counts].sort(),[1,2,3],'敲过的三种声纹退为可比较的淡痕');
      assert.equal(counts.indexOf(3),ripe);
      console.log('音频主频及余响比',JSON.stringify([low,hollow,high]));
    }
    if (!basket) {
      await shot('compare');
      await click('melon_knock_'+((ripe+1)%3));
      await click('melon_pick');
      assert.equal(await has('melon_again'),false);
      assert.ok(!(await state()).world.islands.coralClawStamp);
      await shot('retry');
    }
    await click('melon_knock_'+ripe);
    await click('melon_guide');
    await click('melon_pick');
    await wait('melon_again');
    assert.equal((await state()).world.islands.coralClawStamp,true);
    if (!basket) {
      await shot('opened');
      await click('melon_again');
      assert.equal(await has('melon_pick'),false);
    }
    lastRipe=ripe;
  }
  await click('melon_back');
  await page.waitForFunction(label=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='island_story' && b.label===label),'看蟹钳印');
  await shot('shore-stamp');
  const stamped=await state();
  await click('island_story');await shot('shore-entry');await click('island_story_close');
  assert.deepEqual((await state()).world.inventory,stamped.world.inventory);
  await click('island_melon_knock');
  await wait('melon_guide');
  assert.equal((await state()).world.islands.day.visits,visit);
  await click('melon_back');
  await click('island_return');
  await click('scenic_spot_bp_pier');
  await click('pier_journal');
  await shot('journal');
  assert.deepEqual((await state()).world.islands.stories,['island_coral']);
  console.log(width+'px · 六次按下到选中首帧 '+knocks.map(n=>n.toFixed(1)).join(' / ')+' ms');
});
