import { describe, expect, it } from 'vitest';
import { hitRibbon } from '../src/render/hit';
import type { Ribbon } from '../src/core/game';
const bottom:Ribbon={id:'bottom',x:40,y:100,length:180,width:24,axis:'h',from:'start',color:0,z:0};
const top:Ribbon={id:'top',x:100,y:60,length:150,width:24,axis:'v',from:'end',color:1,z:2};
const ribbons=[bottom,top],none=new Set<string>();
describe('触摸命中',()=>{
 it('交叉实际纸面优先命中 z 最大的纸带，与数组顺序无关',()=>{
  expect(hitRibbon(ribbons,none,110,110)?.id).toBe('top');
  expect(hitRibbon([...ribbons].reverse(),none,110,110)?.id).toBe('top');
 });
 it('上层的扩展触区不能抢走下层实际可见纸面',()=>{
  expect(hitRibbon(ribbons,none,95,110)?.id).toBe('bottom');
 });
 it('细纸带空白处扩展 9 单位，超过边界不命中',()=>{
  expect(hitRibbon([bottom],none,70,92)?.id).toBe('bottom');
  expect(hitRibbon([bottom],none,70,90)).toBeUndefined();
 });
 it('多个扩展触区重合时优先上层',()=>{
  expect(hitRibbon(ribbons,none,95,95)?.id).toBe('top');
 });
 it('移除上层后露出下层，移除对象不能再次命中',()=>{
  expect(hitRibbon(ribbons,new Set(['top']),110,110)?.id).toBe('bottom');
  expect(hitRibbon(ribbons,new Set(['top','bottom']),110,110)).toBeUndefined();
 });
 it('支持竖条、起止方向与纸面边缘；纯函数不修改原数组',()=>{
  expect(hitRibbon(ribbons,none,124,210)?.id).toBe('top');
  expect(ribbons.map(r=>r.id)).toEqual(['bottom','top']);expect(none.size).toBe(0);
 });
});

it('细纸带可按实际显示比例扩到44像素，仍优先真实纸面',()=>{
 const ribbons:Ribbon[]=[{id:'thin',x:100,y:100,length:100,width:10,axis:'h',from:'start',z:0,color:0}];
 expect(hitRibbon(ribbons,new Set(),150,80,44)?.id).toBeUndefined();
 expect(hitRibbon(ribbons,new Set(),150,84,44)?.id).toBe('thin');
});
