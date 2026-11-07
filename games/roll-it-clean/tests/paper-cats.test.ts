import {expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {CAT_COLLECTION_PLAYTEST_V1_1 as rules} from '../src/core/cat-collection';
import {catPersonalityCopy} from '../src/copy';
import {createCatPerformance,catMotion} from '../src/render/cat-personality';
import {paperCat} from '../src/render/paper';
import {createArtAssets,loadArt} from '../src/platform/clay';
import {paperFiles} from '../src/platform/paper';
import type {CanvasContext} from '../src/render/types';
it('构建清单与运行加载完全一致，历史素材不混进试玩包',()=>{
 const {assets}=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
 expect(Object.fromEntries(assets.map((a:{name:string;file:string})=>[a.name,a.file]))).toEqual(paperFiles);
});
it('八只猫有不同剪影格、性格与情境台词，裁切不越过图集',()=>{
 const drawImage=vi.fn(),image={width:1774,height:887};
 rules.cats.forEach((cat,index)=>{
  expect(paperCat({drawImage} as unknown as CanvasContext,{images:{cats:image},failed:[],status:'ready'},cat.id,{x:0,y:0,w:100,h:100})).toBe(true);
  const call=drawImage.mock.lastCall!;expect(call[1]).toBeGreaterThanOrEqual(0);expect(call[1]+call[3]).toBeLessThanOrEqual(image.width);expect(call[2]+call[4]).toBeLessThanOrEqual(image.height);
  expect(call[2]).toBe(Math.floor(index/4)*443.5);
  // 每个角色保持源图比例，不通过横向拉伸把猫变胖；绘制区域不越过目标框。
  expect(call[7]/call[8]).toBeCloseTo(call[3]/call[4]);
  expect(call[5]).toBeGreaterThanOrEqual(0);expect(call[6]).toBeGreaterThanOrEqual(0);
  expect(call[5]+call[7]).toBeCloseTo(100-call[5]);expect(call[6]+call[8]).toBeCloseTo(100);
  for(const event of ['greeting','blocked','combo','win'] as const)expect(catPersonalityCopy[cat.id][event]).toHaveLength(2);
 });
 expect(new Set(Object.values(catPersonalityCopy).map(p=>p.pose)).size).toBe(8);
 expect(catMotion.british.duration).toBeGreaterThan(catMotion.tabby.duration);
 expect(catMotion.orange.duration).toBeGreaterThan(catMotion.siamese.duration);
 expect(catMotion.orange.lift).toBeLessThan(catMotion.tabby.lift);
 for(let i=0;i<8;i++)if(i%4!==3){const current=drawImage.mock.calls[i],next=drawImage.mock.calls[i+1];expect(current[1]+current[3]).toBeLessThanOrEqual(next[1]);}
});
it('猫咪台词节流、过期消失，通关优先；减少动态只停止动作',()=>{
 const p=createCatPerformance();p.reset('black',0);expect(p.react('black','blocked',100)).toBe(true);
 const first=p.view(200);expect(first.line).toBe(catPersonalityCopy.black.blocked[0]);expect(first.lean).not.toBe(0);
 expect(p.react('black','combo',1000)).toBe(false);expect(p.view(3400).line).toBe('');
 expect(p.react('black','blocked',6100)).toBe(true);expect(p.view(6200).line).toBe(catPersonalityCopy.black.blocked[1]);
 expect(p.view(6200,true)).toMatchObject({lean:0,lift:0,line:catPersonalityCopy.black.blocked[1]});
 expect(p.react('black','win',6300)).toBe(true);expect(p.view(6400).line).toBe(catPersonalityCopy.black.win[0]);
 p.reset('ragdoll',0);expect(p.view(10).line).toBe(catPersonalityCopy.ragdoll.greeting[0]);
});
it('纸艺资源按清单加载；解码失败不使用旧软陶猫冒充',async()=>{
 const art=createArtAssets(),load=vi.fn(async()=>{throw Error('decode');});await loadArt(art,load,paperFiles);
 expect(load).toHaveBeenCalledTimes(Object.keys(paperFiles).length);expect(load).toHaveBeenCalledWith('cats.webp');expect(load).toHaveBeenCalledWith('materials.webp');expect(art.status).toBe('failed');
 const drawImage=vi.fn();expect(paperCat({drawImage} as unknown as CanvasContext,art,'orange',{x:0,y:0,w:100,h:100})).toBe(false);expect(drawImage).not.toHaveBeenCalled();
});
