import test from 'node:test';
import assert from 'node:assert/strict';
import {dashPose,hits,returnAt} from '../src/render/dash.ts';

const tray={x:24,y:100,w:270,h:360,cell:45};
const cards=[{x:46,y:124},{x:271,y:437}];
for(const narrow of [false,true]){
  test('暴走沿边跑动，左右扑击爪尖落在牌心并回到跑道 '+narrow,()=>{
    const pose=(age:number)=>dashPose(tray,900+age,narrow,12000,age,cards);
    assert.ok(Math.abs(pose(-500).x-pose(-1).x)>80);
    for(const [i,t] of hits.entries()){
      const p=pose(t),c=Math.cos(p.tilt),s=Math.sin(p.tilt);
      assert.ok(Math.abs(p.x+p.dir*p.size*(31*c-5*s)-cards[i].x)<.001);
      assert.ok(Math.abs(p.y+p.size*(31*s+5*c)-cards[i].y)<.001);
    }
    assert.deepEqual(pose(returnAt),dashPose(tray,900+returnAt,narrow,12000,Infinity,[]));
  });
}
