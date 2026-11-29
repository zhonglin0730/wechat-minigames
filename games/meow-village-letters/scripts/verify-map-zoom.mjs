import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

const back = 'map_back_courtyard';
const go = 'map_go_town';
const isMark = b => b.id.startsWith('map_town_') || b.id.startsWith('map_mist_');
const bounds = b => [b.x,b.y,b.w,b.h].map(v=>Math.round(v*100)/100);
const layout = buttons => buttons.filter(isMark).map(b=>[b.id,...bounds(b)]);
const toggle = 'map_toggle_zoom';
const fixed = buttons => [back,go,toggle].map(id=>{
  const b=buttons.find(b=>b.id===id);
  assert.ok(b,'地图固定控件 '+id+' 应始终可用');
  return bounds(b);
});

await runCanvasChecks('map-zoom', async ({base,page,width,height,click,wait,check,shot}) => {
  const origin=process.argv[2] || base;
  const buttons=()=>page.evaluate(()=>window.__MVL_PILOT__.getButtons());
  const button=async id=>(await buttons()).find(b=>b.id===id);
  const currentTown=async ()=>(await button(go))?.label;
  await page.goto(origin+'/?weather=clear&hour=10',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(await button('title_enter_game')) await click('title_enter_game');
  await click('nav_map');
  if(await button('welcome_together')) {
    await click('welcome_together');
    await click('scenic_to_map');
  }
  await wait(go);
  const canvas=await page.locator('#game').boundingBox();
  const center=b=>({x:canvas.x+b.x+b.w/2,y:canvas.y+b.y+b.h/2});
  const all=await buttons(), original=layout(all), hud=fixed(all);
  assert.equal(original.length,9,'概览应能访问六镇和三封风信');
  await shot('overview');
  const chosen=await currentTown();
  await click(toggle);
  assert.notDeepEqual(layout(await buttons()),original,'轻点放大后地图应变化');
  assert.deepEqual(fixed(await buttons()),hud);
  await click(toggle);
  assert.deepEqual(layout(await buttons()),original,'轻点全图应还原九个地标');
  const nearest=(list,point)=>list.toSorted((a,b)=>
    Math.hypot(center(a).x-point.x,center(a).y-point.y)-Math.hypot(center(b).x-point.x,center(b).y-point.y))[0];
  const middle={x:canvas.x+width/2,y:canvas.y+(height-140)/2};
  const focus=nearest(all.filter(b=>b.id.startsWith('map_town_')&&!chosen.includes(b.label.slice(2))),middle);
  const anchor=center(focus);
  const settle=async ()=>{ await page.waitForTimeout(100); await check(); };
  const wheel=async (point,delta)=>{
    await page.mouse.move(point.x,point.y);
    await page.mouse.wheel(0,delta);
    await settle();
  };

  // 双指张开时跨过纸签，收起手指也不能改选目的地。
  const touch=await page.context().newCDPSession(page);
  await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  // 在未选的小镇旁起捏，即使它靠近地图边缘，起手的两根手指也都落在地图上。
  const pinchAnchor={x:Math.max(canvas.x+75,Math.min(canvas.x+width-75,anchor.x)),y:anchor.y};
  const pair=(radius)=>[{id:1,x:pinchAnchor.x-radius,y:pinchAnchor.y},{id:2,x:pinchAnchor.x+radius,y:pinchAnchor.y}];
  const pinch=async (from,to)=>{
    await send('touchStart',pair(from).slice(0,1));
    await send('touchStart',pair(from));
    for(let i=1;i<=5;i++) await send('touchMove',pair(from+(to-from)*i/5));
    await send('touchEnd',[]);
    await settle();
  };
  const drag=async (from,dx,dy)=>{
    await send('touchStart',[{id:1,...from}]);
    for(let i=1;i<=5;i++) await send('touchMove',[{id:1,x:from.x+dx*i/5,y:from.y+dy*i/5}]);
    await send('touchEnd',[]);
    await settle();
  };
  await pinch(32,54);
  const pinched=await buttons();
  assert.notDeepEqual(layout(pinched),original,'双指张开后地图应放大');
  assert.deepEqual(fixed(pinched),hud);
  const touchTarget=nearest(pinched.filter(b=>b.id.startsWith('map_town_')&&!chosen.includes(b.label.slice(2))),middle);
  assert.ok(touchTarget,'放大后仍可拖动可见的小镇');
  const start=center(touchTarget);
  await drag(start,start.x>middle.x?-42:42,start.y>middle.y?-30:30);
  assert.notDeepEqual(layout(await buttons()),layout(pinched),'单指拖动应移动地图');
  assert.equal(await currentTown(),chosen,'从另一座小镇起拖后松手，仍应保留原选择');
  await shot('touch-pan');
  await pinch(72,15);
  assert.deepEqual(layout(await buttons()),original,'双指合拢应回到完整概览');
  await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await touch.detach();

  await wheel(anchor,-150);
  assert.notDeepEqual(layout(await buttons()),original,'鼠标滚轮应缩放地图');
  assert.deepEqual(fixed(await buttons()),hud);
  const beforeDrag=layout(await buttons());
  await page.mouse.down();
  await page.mouse.move(anchor.x+(anchor.x>middle.x?-40:40),anchor.y+22,{steps:6});
  await page.mouse.up();
  await settle();
  assert.notDeepEqual(layout(await buttons()),beforeDrag,'鼠标拖动应移动地图');
  assert.equal(await currentTown(),chosen,'鼠标拖动不应点选途经的纸签');

  // 连续放大再推向地图边缘，继续向同方向拖动应停在相同的画面。
  for(let i=0;i<6;i++) await wheel(middle,-1600);
  const maximum=layout(await buttons());
  await wheel(middle,-1600);
  assert.deepEqual(layout(await buttons()),maximum,'达到缩放上限后滚轮应保持视图');
  const shove=async ()=>{
    await page.mouse.move(middle.x-width*.3,middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x+width*.3,middle.y,{steps:5});
    await page.mouse.up();
    await settle();
  };
  for(let i=0;i<4;i++) await shove();
  const edge=layout(await buttons());
  assert.ok(edge.length,'地图边缘应有可见地标');
  await shove();
  assert.deepEqual(layout(await buttons()),edge,'拖至边缘后应停止平移');
  assert.equal(await currentTown(),chosen);
  for(let i=0;i<6;i++) await wheel(middle,1600);
  assert.deepEqual(layout(await buttons()),original,'缩至下限应恢复六镇与三封风信');

  const mist='map_mist_coral';
  await wheel(center(await button(mist)),-200);
  const beforeLetter=layout(await buttons());
  assert.notDeepEqual(beforeLetter,original);
  await click(mist);
  await wait('map_close_wind');
  await page.mouse.move(middle.x,middle.y);
  await page.mouse.wheel(0,-500);
  await click('map_close_wind');
  assert.deepEqual(layout(await buttons()),beforeLetter,'查看风信时滚轮不应改变背后的地图');
  assert.equal(await currentTown(),chosen);
  const destination=nearest((await buttons()).filter(b=>b.id.startsWith('map_town_')&&!chosen.includes(b.label.slice(2))),middle);
  assert.ok(destination,'缩放后有可选择的小镇');
  await click(destination.id);
  assert.ok((await currentTown()).includes(destination.label.slice(2)),'点放大后的纸签应显示相应小镇');
  await shot('zoomed-town');
  await click(go);
  await wait('scenic_to_map');
  await page.goto(origin+'/?map=1&weather=clear&hour=10',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await wait(go);
  assert.deepEqual(layout(await buttons()),original,'试玩直达链接应打开完整地图');
  await click(back);
  await wait('nav_map');
  console.log(width+'×'+height+' · 双指、滚轮、拖动、上下限、风信、进镇与回院通过');
});
