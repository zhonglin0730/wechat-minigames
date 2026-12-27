import assert from 'node:assert/strict';

export const byHand=run=>run.matchCount-(run.rush?.total??0);

// Inspect the board at the real press. A cat can finish a move between
// choosing a pair and touching it, but must respect the first tile we hold.
export async function pairPlayer(page,touch=true){
  const canvas=await page.locator('canvas').boundingBox();
  await page.evaluate(()=>{
    if(window.recordingPress)return;
    window.recordingPress=true;
    addEventListener('pointerdown',()=>{window.atPress=window.__linkGame.run?.board.cells;},true);
  });
  async function hit(frame,tile){
    const c=frame.controls.find(c=>c.id==='tile-'+tile);
    assert.ok(c&&!c.disabled,'猫片 '+tile+' 应可点');
    const x=canvas.x+c.x+c.w/2,y=canvas.y+c.y+c.h/2;
    if(touch)await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
  }
  const nextFrame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(window.__linkGame))));
  return async(frame,{a,b})=>{
    const before=byHand(frame.run);
    await hit(frame,a);
    const {press,held}=await page.evaluate(()=>({press:window.atPress,held:window.__linkGame}));
    assert.equal(byHand(held.run),before);
    if(press[a]===null||press[b]===null){
      assert.ok(held.run.rush.total>(frame.run.rush?.total??0));
      let current=await nextFrame();
      if(current.run.selected!==null){
        await hit(current,current.run.selected);
        current=await nextFrame();
      }
      assert.equal(current.run.selected,null);
      assert.equal(byHand(current.run),before);
      return {frame:current,replan:true};
    }
    assert.equal(held.run.selected,a,'落指后要保留第一张');
    assert.notEqual(held.run.board.cells[b],null,'选中一张后，猫不能抢走同款');
    await hit(frame,b);
    const current=await nextFrame();
    assert.equal(byHand(current.run),before+1,'两次点按应完成一次手消');
    return {frame:current,replan:false};
  };
}
