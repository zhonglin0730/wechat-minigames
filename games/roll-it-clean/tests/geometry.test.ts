import { expect, it } from 'vitest';
import { bounds, obstruction, overlaps, tryRemove, validateLevel, type Ribbon } from '../src/core/game';
import { localPoint, paperPoint } from '../src/core/geometry';
import { hitRibbon } from '../src/render/hit';

for(const angle of [-150,-90,-45,-20,0,25,60,135,180]){
  it(`${angle} 度：坐标往返、纸面命中与边缘接触`,()=>{
    const r:Ribbon={id:'a',x:180,y:300,length:80,width:24,axis:'h',from:'start',color:0,z:0,angle};
    const p=paperPoint(r,3,12),local=localPoint(r,p.x,p.y);
    expect(local.x).toBeCloseTo(3);expect(local.y).toBeCloseTo(12);
    expect(hitRibbon([r],new Set(),p.x,p.y)?.id).toBe('a');
    const outside=paperPoint(r,40,34);
    expect(hitRibbon([r],new Set(),outside.x,outside.y)).toBeUndefined();
    const edge=paperPoint(r,0,24), b={...r,id:'b',x:edge.x,y:edge.y};
    expect(overlaps(r,b)).toBe(false);
    const overlapping=paperPoint(r,0,23.5);
    expect(overlaps(r,{...b,x:overlapping.x,y:overlapping.y})).toBe(true);
  });
  for(const from of ['start','end'] as const)it(`${angle} 度 ${from}：完整出场通道不依赖 z，移除阻挡恢复可卷`,()=>{
    const r:Ribbon={id:'a',x:180,y:300,length:80,width:24,axis:'h',from,color:0,z:2,angle};
    const p=paperPoint(r,from==='start'?110:-60,0);
    const gate={...r,id:'gate',x:p.x,y:p.y,length:30,z:0};
    const level={id:99,ribbons:[r,gate]};
    expect(obstruction(level,'a',new Set()).covered).toEqual([]);
    expect(obstruction(level,'a',new Set()).path.map(r=>r.id)).toEqual(['gate']);
    expect(tryRemove(level,'a',new Set()).ok).toBe(false);
    expect(tryRemove(level,'a',new Set(['gate'])).ok).toBe(true);
  });
}
it('旋转包围盒相交不等于纸面相交，也不能占用包围盒空角命中',()=>{
  const r:Ribbon={id:'a',x:100,y:200,length:160,width:24,axis:'h',from:'start',color:0,z:0,angle:45};
  const p=paperPoint(r,0,50), b={...r,id:'b',x:p.x,y:p.y};
  const aBox=bounds(r),bBox=bounds(b);
  expect(aBox.x+aBox.w).toBeGreaterThan(bBox.x);
  expect(aBox.y+aBox.h).toBeGreaterThan(bBox.y);
  expect(overlaps(r,b)).toBe(false);
  expect(hitRibbon([r],new Set(),aBox.x+2,aBox.y+2)).toBeUndefined();
});
it('斜条交叉真实纸面命中最上层，旋转越界与同层压叠不能通过校验',()=>{
  const low:Ribbon={id:'low',x:100,y:200,length:160,width:30,axis:'h',from:'start',color:0,z:0,angle:25};
  const center=paperPoint(low,80,15);
  const top={...low,id:'top',x:center.x+15,y:center.y-60,angle:90,z:2,length:120};
  expect(hitRibbon([top,low],new Set(),center.x,center.y)).toBeUndefined(); // 上层纸面不是卷端，不能穿透
  expect(validateLevel({id:99,ribbons:[low,{...top,z:0}]})).toContain('重叠层级不明确: low/top');
  expect(validateLevel({id:99,ribbons:[{...low,x:13,angle:90}]})).toContain('无效尺寸: low');
});
