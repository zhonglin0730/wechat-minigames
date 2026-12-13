import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5191').origin;
const output=resolve(import.meta.dirname,'../artifacts/ltc-004');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[],rooms=[],boards=[];

async function fixture(width,height,url,progress){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768});
  await context.addInitScript(({key,raw})=>{
    if(raw)localStorage.setItem(key,raw);
    window.propDraws={};
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src?.endsWith('/ch2-6-room-props-atlas.webp')&&args.length===8){
        const key=args[0]+':'+args[1],p=this.getTransform().transformPoint({x:args[4]+args[6]/2,y:args[5]+args[7]/2});
        const group=window.propDraws[key]??={};
        const point={x:p.x,y:p.y,args};
        if(!group.scene||point.y<group.scene.y)group.scene=point;
        if(!group.button||point.y>group.button.y)group.button=point;
      }
      return draw.call(this,image,...args);
    };
  },{key:SAVE_KEY,raw:progress&&JSON.stringify(progress)});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  assert.equal((await page.goto(origin+url)).status(),200);
  await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  const canvas=await page.locator('canvas').boundingBox();
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:4000});
    const c=await page.evaluate(id=>window.__linkGame.controls.find(c=>c.id===id),id);
    assert.ok(c.x>=0&&c.y>=0&&c.x+c.w<=canvas.width+1&&c.y+c.h<=canvas.height+1,id);
    if(width<768)await page.touchscreen.tap(canvas.x+c.x+c.w/2,canvas.y+c.y+c.h/2);
    else await page.mouse.click(canvas.x+c.x+c.w/2,canvas.y+c.y+c.h/2);
  }
  const shot=name=>page.screenshot({path:resolve(output,name+'-'+width+'.png')});
  const waitForStatus=text=>page.waitForFunction(text=>document.querySelector('#status').textContent.includes(text),text,{timeout:4000});
  return {page,tap,shot,waitForStatus,close:()=>context.close()};
}

try{
  for(const [width,height] of [[320,568],[390,844],[1440,900]]){
    const progress=freshProgress();
    progress.growth.cleared=72;
    const f=await fixture(width,height,'/',progress);
    await f.tap('room');
    const titles=['阳光窗台','手作书桌','软垫客厅','绿植阳台','暖灯茶室','屋顶星夜'];
    for(let chapter=6;chapter>=2;chapter--){
      await f.waitForStatus(titles[chapter-1]);
      const sy=(chapter-2)*128;
      await f.page.waitForFunction(y=>Object.values(window.propDraws).filter(d=>d.scene.args[1]===y).length===4,sy);
      const row=await f.page.evaluate(y=>Object.values(window.propDraws).filter(d=>d.scene.args[1]===y),sy);
      const items=await f.page.evaluate(()=>window.__linkGame.controls.filter(c=>c.id.startsWith('room-item-')));
      assert.deepEqual(row.map(d=>d.scene.args[0]).sort((a,b)=>a-b),[0,200,400,600]);
      for(const {scene,button} of row){
        const item=items[scene.args[0]/200];
        assert.ok(scene.y<item.y,'摆件必须在场景内');
        assert.ok(button.y>=item.y&&button.y<=item.y+item.h&&button.x>=item.x&&button.x<=item.x+item.w,'缩略图必须落在本摆件按钮内');
        for(const {args:[, ,sw,sh, , ,dw,dh]} of [scene,button]){
          assert.equal(sw,200);assert.equal(sh,128);
          assert.ok(Math.abs(dw/dh-200/128)<.001);
        }
      }
      await f.shot('room-'+chapter);
      rooms.push({chapter,viewport:[width,height],props:row.length});
      if(chapter===2){
        await f.tap('room-pencil');
        await f.waitForStatus('凑过去拨了拨笔');
        await f.page.waitForTimeout(360);
        await f.shot('room-2-pencil');
      }
      await f.tap('room-prev');
    }
    await f.waitForStatus('阳光窗台');
    await f.tap('room-basket');
    await f.waitForStatus('窝进睡篮了');
    await f.shot('room-1-basket');
    await f.close();
  }

  for(const [width,height] of [[320,568],[390,844]]){
    const first=await fixture(width,height,'/?level=1');
    await first.shot('level-1');
    await first.tap('hint');
    await first.page.waitForFunction(()=>window.__linkGame.run.hintsUsed[0]);
    await first.shot('level-1-hint');
    await first.close();

    const bomb=await fixture(width,height,'/?level=25');
    await bomb.shot('level-25');
    const before=await bomb.page.evaluate(()=>window.__linkGame.run);
    const game=createGame(getLevel('25'),before.runId,before);
    const target=before.board.cells.map((_,id)=>({id,tiles:game.toolTargets('bomb',id)}))
      .sort((a,b)=>b.tiles.length-a.tiles.length)[0];
    assert.ok(target.tiles.length>0);
    await bomb.tap('tool-bomb');
    await bomb.tap('tile-'+target.id);
    await bomb.waitForStatus('清除 '+target.tiles.length+' 张');
    await bomb.shot('level-25-bomb');
    await bomb.tap('tool-confirm');
    await bomb.page.waitForFunction(()=>window.__linkGame.run.toolUsed);
    await bomb.shot('level-25-spent');
    await bomb.close();
    boards.push({viewport:[width,height],hint:true,bombTargets:target.tiles.length});
  }
  assert.deepEqual(errors,[]);
  const report={passed:true,origin,rooms,boards,errors};
  await writeFile(resolve(output,'checks.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{
  await browser.close();
}
