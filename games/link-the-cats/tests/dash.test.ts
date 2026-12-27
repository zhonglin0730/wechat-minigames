import test from 'node:test';
import assert from 'node:assert/strict';
import {dashPose,drawDash,hits,returnAt} from '../src/render/dash.ts';
import type {Art} from '../src/render/types.ts';

const tray={x:24,y:100,w:270,h:360,cell:45};
const cards=[{x:46,y:124},{x:271,y:437}];

test('起扑金圈和边角落爪不盖住盘外提示，猫仍能沿盘外跑动',()=>{
  const art={heads:{width:512,height:256}} as Art;
  for(const narrow of [true,false])for(const age of [Infinity,hits[0]+100]){
    let clipped=false,actor=false,rings=0;
    const bounds:number[]=[],stack:boolean[]=[];
    const ctx=new Proxy({
      globalAlpha:1,save(){stack.push(clipped);},restore(){clipped=stack.pop()!;},
      beginPath(){bounds.length=0;},
      moveTo(_x:number,y:number){bounds.push(y);},lineTo(_x:number,y:number){bounds.push(y);},
      clip(){
        assert.ok(Math.min(...bounds)>=tray.y-6&&Math.max(...bounds)<=tray.y+tray.h+6);
        clipped=true;
      },
      drawImage(){assert.ok(!clipped);actor=true;},
      arc(_x:number,_y:number,radius:number){
        if(radius>20){assert.ok(clipped);rings++;}
      },
      createRadialGradient:()=>({addColorStop(){}}),
    },{get:(t,k)=>Reflect.get(t,k)??(()=>{})}) as unknown as CanvasRenderingContext2D;
    const launch=age===Infinity;
    drawDash(ctx,art,0,tray,launch?220:1200,narrow,8000,age,launch?[]:cards,false);
    assert.ok(actor&&rings);
    assert.equal(clipped,false);
    assert.equal(stack.length,0);
  }
});

test('阿狸分身数跟随实际消牌，活动猫脸留空，画完后跑道仍然可见',()=>{
  const pairs=[...cards,{x:90,y:200},{x:135,y:200},{x:240,y:350},{x:285,y:350}];
  const art={heads:{width:512,height:256}} as Art;
  for(let n=0;n<=3;n++){
    const stack:boolean[]=[],holes:number[][]=[];
    let masked=false,shadows=0,main=0;
    const ctx=new Proxy({
      globalAlpha:1,save(){stack.push(masked);},restore(){masked=stack.pop()!;},
      beginPath(){if(!masked)holes.length=0;},
      rect(x:number,y:number,w:number,h:number){if(w<0)holes.push([x+w/2,y+h/2]);},
      clip(){assert.deepEqual(holes,[[150,300],[220,300]]);masked=true;},
      drawImage(){if(masked)shadows++;else main++;},
      createRadialGradient:()=>({addColorStop(){}}),
    },{get:(t,k)=>Reflect.get(t,k)??(()=>{})}) as unknown as CanvasRenderingContext2D;
    drawDash(ctx,art,3,tray,2500,true,8000,Infinity,[],false,
      {...cards[0],u:290/600,again:false,small:n<=2,points:pairs.slice(0,n*2),faces:[{x:150,y:300},{x:220,y:300}]});
    assert.equal(shadows,n);
    assert.equal(main,1);
    assert.equal(stack.length,0);
  }
});
test('上沿起跑、掉头和退场时，猫耳与翘尾留在连击栏下方',()=>{
  for(let t=0;t<8430;t+=7){
    const p=dashPose(tray,t,false,8000,Infinity,[]);
    assert.ok(p.y-34*p.size>=tray.y-65-1e-6);
  }
});
test('短窗的暴走沿着最后一排和按钮之间跑，扑牌仍是原来的大小',()=>{
  for(const gap of [14,17,33]){
    const rail={...tray,footer:tray.y+tray.h+gap};
    for(let t=600;t<2500;t+=10){
      const p=dashPose(rail,t,true,8000,Infinity,[]);
      assert.ok(p.y>tray.y+tray.h&&p.y+18*p.size<=rail.footer);
    }
    for(const age of hits)assert.deepEqual(dashPose(rail,900+age,true,8000,age,cards),dashPose(tray,900+age,true,8000,age,cards));
  }
});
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
