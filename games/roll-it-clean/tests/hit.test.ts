import {describe,it,expect} from 'vitest';
import {createHitMap,hitRibbon,pickRibbon,visibleEndPoint,contains,PAPER_THICKNESS} from '../src/render/hit';
import {paperPoint,polygonArea} from '../src/core/geometry';
import type {Ribbon} from '../src/core/game';
const bottom:Ribbon={id:'bottom',x:100,y:150,length:160,width:30,axis:'h',from:'start',color:0,z:0};
const none=new Set<string>();
describe('P1-09卷端几何与真实层级',()=>{
 it('只命中卷端，不再点整条纸面/另一端/旧9单位纸面扩展',()=>{
  for(const p of [[150,165],[250,165],[150,145],[150,135]])expect(hitRibbon([bottom],none,...p as [number,number],44)).toBeUndefined();
  expect(pickRibbon([bottom],none,103,165,44)).toMatchObject({ribbon:bottom,kind:'end',confirmed:true});
 });
 it('卷轴伸出纸面的可见部分也能命中，阴影与外接矩形空角不能',()=>{
  expect(hitRibbon([bottom],none,94,165)?.id).toBe('bottom');
  expect(hitRibbon([bottom],none,93,149)).toBeUndefined();
  expect(hitRibbon([bottom],none,103,187)?.id).toBe('bottom');
  expect(hitRibbon([bottom],none,103,190)).toBeUndefined();
 });
 it('目标44按卷轴纵横两轴扩展，唯一扩展明确归属，越界不命中',()=>{
  expect(pickRibbon([bottom],none,82,165,44)).toMatchObject({ribbon:bottom,kind:'expanded'});
  expect(hitRibbon([bottom],none,80,165,44)).toBeUndefined();
  const target=createHitMap([bottom],none,44).targets[0],xs=target.touch.flat().map(p=>p.x),ys=target.touch.flat().map(p=>p.y);
  expect(Math.max(...xs)-Math.min(...xs)).toBeCloseTo(44);expect(Math.max(...ys)-Math.min(...ys)).toBeCloseTo(44);
 });
 it('相邻卷端实际像素各归原主，扩展交集不按z选一个',()=>{
  const other={...bottom,id:'other',y:195,z:3};
  expect(hitRibbon([bottom,other],none,103,165,44)?.id).toBe('bottom');
  expect(hitRibbon([bottom,other],none,103,210,44)?.id).toBe('other');
  const close={...other,y:192};
  expect(hitRibbon([bottom,close],none,103,190,44)).toBeUndefined();
  expect(hitRibbon([close,bottom],none,103,190,44)).toBeUndefined();
 });
 it('上层卷端盖住下层卷端时，实际层级决定归属，与数组顺序无关',()=>{
  const top={...bottom,id:'top',z:2};
  for(const list of [[bottom,top],[top,bottom]]){expect(hitRibbon(list,none,103,165)?.id).toBe('top');expect(createHitMap(list,none,44).targets.find(t=>t.ribbon.id==='bottom')!.exposed).toEqual([]);}
  expect(hitRibbon([bottom,top],new Set(['top']),103,165)?.id).toBe('bottom');
 });
 it('上层纸面盖住卷端时取消，不穿透，也不把上层纸面当成上层卷端',()=>{
  const top={...bottom,id:'top',x:50,y:140,length:100,width:55,z:2};
  expect(hitRibbon([bottom,top],none,103,165,44)).toBeUndefined();
  expect(hitRibbon([bottom,top],none,85,165,44)).toBeUndefined();
  expect(createHitMap([bottom,top],none,44).pick(103,165,true)).toMatchObject({ribbon:top,kind:'body'});
 });
 it.each(['start','end'] as const)('上层%s朝向的薄纸实体侧沿不能穿透，旧厚边之外可见卷端可以点',from=>{
  const top={...bottom,id:'top',x:50,y:from==='start'?120:184,length:100,width:30,z:2,from};
  const y=from==='start'?150+PAPER_THICKNESS/2:184-PAPER_THICKNESS/2;
  // 该点在原纸面矩形外、可见的实体侧沿内，不能落到下层卷轴。
  expect(hitRibbon([bottom,top],none,103,y,44)).toBeUndefined();
  expect(hitRibbon([bottom,top],none,103,from==='start'?152:182,44)?.id).toBe('bottom');
 });
 it('部分暴露只围绕暴露部分扩展，隐藏半边不会凭空长出触区',()=>{
  const top={...bottom,id:'top',x:50,y:168,length:100,width:40,z:2};
  const map=createHitMap([bottom,top],none,44),t=map.targets.find(t=>t.ribbon.id==='bottom')!;
  expect(t.exposed.reduce((s,p)=>s+polygonArea(p),0)).toBeLessThan(t.outline.reduce((s,p)=>s+polygonArea(p),0));
  expect(t.exposed.flat().every(p=>p.y<=168+1e-7)).toBe(true);
  expect(map.pick(103,160)?.ribbon.id).toBe('bottom');expect(map.pick(103,175)).toBeUndefined();
 });
 it('移除不改原数组/集合；全部移除后没有幽灵目标',()=>{
  const removed=new Set(['bottom']);expect(hitRibbon([bottom],removed,103,165,44)).toBeUndefined();expect([...removed]).toEqual(['bottom']);expect(bottom.x).toBe(100);
 });
 for(const angle of [-150,-90,-45,0,25,60,135,180])for(const from of ['start','end'] as const)it(`${angle}度/${from}沿真实旋转卷端，非包围盒`,()=>{
  const r={...bottom,angle,from},p=paperPoint(r,from==='start'?3:r.length-3,r.width/2),q=visibleEndPoint([r],none,r.id);
  expect(hitRibbon([r],none,p.x,p.y)?.id).toBe(r.id);expect(createHitMap([r],none).targets[0].exposed.some(poly=>contains(poly,q.x,q.y))).toBe(true);
  const body=paperPoint(r,r.length/2,r.width/2);expect(hitRibbon([r],none,body.x,body.y,44)).toBeUndefined();
 });
});
