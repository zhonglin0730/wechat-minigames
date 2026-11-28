import {expect,it} from 'vitest';
import {trayPlayLayout,productLayout} from '../src/render/layout';
import {packedColors,pileSlot,drawBundlePile,pileSettledAfter} from '../src/render/bundle-pile';
import {trayMainLevels} from '../src/content/tray-main';
import type {ArtAssets,CanvasContext} from '../src/render/types';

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
