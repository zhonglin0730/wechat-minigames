import {expect,it} from 'vitest';
import {trayPlayLayout,productLayout} from '../src/render/layout';
import {catchLift,clearMoment,packedColors,pileSlot,drawBundlePile,pileSettledAfter} from '../src/render/bundle-pile';
import {campaignRounds} from '../src/content/campaign-rounds';
import {emptyStorageBoard,storageStep,type StorageEvent} from '../src/core/storage-game';
import {trayMainLevels} from '../src/content/tray-main';
import type {ArtAssets,CanvasContext} from '../src/render/types';

it('连收印章按成包顺序保留三色，点到被压的纸会中断连收',()=>{
 const level=campaignRounds(7)[0];
 const events:StorageEvent[]=[9,21,23,24,22,11,8,13,15].map(i=>({kind:'take',id:level.ribbons[i-1].id}));
 const play=()=>events.reduce((b,event)=>storageStep(level,b,event),emptyStorageBoard());
 const three=play();
 expect(three.tray).toHaveLength(0);
 expect(clearMoment(level,three,events,6)).toEqual({kind:'streak',colors:packedColors(level,three.removed)});
 events.splice(7,0,{kind:'blocked',id:level.ribbons[0].id});
 expect(clearMoment(level,play(),events,6)).toEqual({kind:'rescue'});
});

it('连收接包先压爪再弹起，第三包更高，归位后不影响下一次接包',()=>{
 expect(catchLift(175,1)).toBe(0);
 expect(catchLift(40,2)).toBeLessThan(0);
 expect(catchLift(175,2)).toBeGreaterThan(0);
 expect(catchLift(175,3)).toBeGreaterThan(catchLift(175,2));
 expect(catchLift(270,3)).toBe(0);
});

it.each([[320,568],[390,844],[1440,900]])('两摞各四包，停在猫脚边，不挤到收纳架与操作区 %i×%i',(w,h)=>{
 const v=productLayout(w,h),layout=trayPlayLayout(v.height,v.top,v.bottom);
 const slots=Array.from({length:8},(_,i)=>pileSlot(layout.companion,i));
 expect(slots[4].y).toBeGreaterThan(slots[3].y);
 expect(slots[4].x).toBeGreaterThan(slots[3].x);
 for(const s of slots){
  expect(s.x).toBeGreaterThan(0);
  expect(s.y).toBeGreaterThan(layout.rack.y+layout.rack.h);
  expect(s.x+s.w).toBeLessThan(layout.companion.x+layout.companion.w/2);
  expect(s.y+s.h).toBeLessThan(v.height-v.bottom);
 }
});

it('第三卷入架时记下包的颜色，后续洗牌仅改变未收纸条',()=>{
 const level=trayMainLevels[19],groups=Array.from({length:6},(_,color)=>level.ribbons.filter(r=>r.color===color));
 const [a,b]=groups.filter(rs=>rs.length>=3);
 const ordered=[a[0],b[0],b[1],a[1],b[2],a[2]].map(r=>r.id);
 expect(packedColors(level,ordered)).toEqual([b[0].color,a[0].color]);
 const shuffled={...level,ribbons:level.ribbons.map(r=>ordered.includes(r.id)?r:{...r,color:(r.color+1)%6})};
 expect(packedColors(shuffled,ordered)).toEqual(packedColors(level,ordered));
});

it('五个同时到达队列中的包保留各自颜色，减少动态直接显示最终两个纸摞',()=>{
 const colors=[4,6,5,1,3],at=1000,hold=300,cat={x:27,y:500,w:90,h:82};
 const draws:number[][]=[],image={width:1981,height:213};
 const ctx={drawImage:(_:unknown,...args:number[])=>draws.push(args)} as unknown as CanvasContext;
 const art:ArtAssets={status:'ready',failed:[],images:{packedBundles:image}};
 for(const reduced of [false,true]){
  draws.length=0;
  drawBundlePile(ctx,art,cat,'orange',colors.map(color=>({color,at,hold})),
   at+(reduced?0:pileSettledAfter(hold)),()=>{throw Error('settled bundle revisited paws');},{w:46,h:33},reduced);
  expect(draws.map(a=>a[0]/283)).toEqual(colors);
  expect(draws.map(a=>a.slice(4))).toEqual(colors.map((_,i)=>Object.values(pileSlot(cat,i))));
 }
});
