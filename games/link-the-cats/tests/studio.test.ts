import test from 'node:test';
import assert from 'node:assert/strict';
import {collected,dressed,fit,validWardrobe,type Wardrobe} from '../src/core/studio.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';

const cats=[0,1,2,3,4,5,6,7] as const;

test('八猫集齐才可用券换胸针，三款逐猫收藏，试戴和换回不重复扣券',()=>{
  assert.equal(fit(undefined,0,1,8,false),undefined);
  assert.equal(fit(undefined,0,3,1,true),undefined);
  let wardrobe:Wardrobe|undefined,tickets=48;
  for(const id of cats){
    for(const style of [1,2,3]){
      assert.ok(!collected(wardrobe,id,style));
      const next=fit(wardrobe,id,style,tickets,true)!;
      assert.equal(dressed(wardrobe,id),style-1);
      assert.equal(next.tickets,tickets-2);
      assert.ok(validWardrobe(next.wardrobe));
      ({wardrobe,tickets}=next);
      assert.equal(fit(wardrobe,id,style,tickets,true),undefined);
    }
  }
  assert.equal(tickets,0);
  assert.deepEqual(wardrobe,{box:0xffffff,outfit:0xffff});
  const off=fit(wardrobe,7,0,0,true)!;
  assert.equal(dressed(off.wardrobe,7),0);
  assert.equal(dressed(off.wardrobe,6),3);
  assert.deepEqual(fit(off.wardrobe,7,3,0,true),{wardrobe,tickets});
});

test('读档接受旧档与已持有胸针，拒绝未集齐、越界或戴着未兑换款的存档',()=>{
  const p=freshProgress(),read=()=>loadProgress({read:()=>JSON.stringify(p),write(){}});
  assert.ok(read().ok);
  p.wardrobe={box:1,outfit:1};
  assert.ok(!read().ok);
  p.owned=[...cats];
  assert.ok(read().ok);
  for(const [box,outfit] of [[1,2],[1,4],[1,65536],[1,-1],[1.5,1],[16777216,0]]){
    p.wardrobe={box,outfit};
    assert.ok(!read().ok);
  }
});
