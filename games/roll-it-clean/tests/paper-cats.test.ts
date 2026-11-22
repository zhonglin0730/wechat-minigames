import {expect,it,vi} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';
import {CAT_COLLECTION_PLAYTEST_V1_1 as rules} from '../src/core/cat-collection';
import {catPersonalityCopy} from '../src/copy';
import {createCatPerformance,catMotion,catCatchClips,catCatchSprite,catBundlePose,drawCatCatch} from '../src/render/cat-personality';
import {paperCat} from '../src/render/paper';
import {homeOrangeGesture,homeRack} from '../src/render/paper-cut-home';
import {drawOrangeMotion} from '../src/render/orange-motion';
import {createArtAssets,loadArt} from '../src/platform/clay';
import {paperFiles} from '../src/platform/paper';
import type {CanvasContext} from '../src/render/types';
it('首页点小橘先眯眼，再晃动已落位的纸卷，最后回到原位',()=>{
 expect(homeOrangeGesture(-1)).toEqual({blink:0,roll:0});
 expect(homeOrangeGesture(205)).toEqual({blink:1,roll:0});
 expect(homeOrangeGesture(510).roll).toBeGreaterThan(0);
 expect(homeOrangeGesture(740)).toEqual({blink:0,roll:0});
 expect(homeOrangeGesture(205,true)).toEqual({blink:0,roll:0});
});
it('首页前两卷用印刷架图时，第三卷飞入和落位都取同一张原图',()=>{
 const drawImage=vi.fn(),noop=()=>{};
 const ctx={drawImage,save:noop,restore:noop,translate:noop,scale:noop,beginPath:noop,moveTo:noop,lineTo:noop,bezierCurveTo:noop,closePath:noop,clip:noop,fill:noop,fillRect:noop,stroke:noop,ellipse:noop,createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 const rackImage={width:804,height:165};
 const art={images:{homePaperRack:rackImage},failed:[],status:'ready' as const};
 const rack={x:14,y:14,w:332,h:68};
 homeRack(ctx,art,rack,0);
 expect(drawImage).toHaveBeenCalledTimes(2);
 expect(drawImage.mock.calls[1]?.slice(0,5)).toEqual([rackImage,600,17,90,132]);
 for(const time of [700,1200]){
  drawImage.mockClear();
  homeRack(ctx,art,rack,time);
  expect(drawImage).toHaveBeenLastCalledWith(rackImage,115,17,90,132,0,0,90,132);
 }
});
it('已认可小橘在待机、摸头与接包中保持同一形象，不切回旧动作猫',()=>{
 const approved={width:809,height:439},old={width:864,height:576};
 const art={images:{orangeApproved:approved,orangeIdle:old,orangePet:old,orangeWin:old,orangeCatch:old},failed:[],status:'ready' as const};
 const drawImage=vi.fn(),ctx={drawImage,save:vi.fn(),restore:vi.fn(),translate:vi.fn(),scale:vi.fn()} as unknown as CanvasContext;
 const r={x:0,y:0,w:102,h:98};
 for(const moment of ['greeting','pet','catch','win'] as const){
  expect(drawOrangeMotion(ctx,art,r,400,moment,100)).toBe(true);
  expect(drawImage.mock.lastCall?.[0]).toBe(approved);
 }
 expect(catCatchSprite(art,'orange',.8,50)).toBeUndefined();
 expect(paperCat(ctx,art,'orange',r)).toBe(true);expect(drawImage.mock.lastCall?.[0]).toBe(approved);
});
it('构建清单与运行加载完全一致，历史素材不混进试玩包',()=>{
 const {assets}=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
 expect(Object.fromEntries(assets.map((a:{name:string;file:string})=>[a.name,a.file]))).toEqual(paperFiles);
 const music:Record<string,{file:string}>=JSON.parse(readFileSync('assets/paper/music.json','utf8'));
 const files=[...Object.values(paperFiles),...Object.values(music).map(track=>track.file)];
 expect(readdirSync('public/assets/paper').sort()).toEqual(files.sort());
});
it('花花、墨墨接包使用各自图集，按预备、接触、收势取帧',()=>{
 const drawImage=vi.fn(),ctx={drawImage} as unknown as CanvasContext;
 const calicoCatch={width:720,height:480},blackCatch={width:720,height:480};
 const art={images:{calicoCatch,blackCatch},failed:[],status:'ready' as const};
 const rect={x:0,y:0,w:112,h:100};
 expect(catCatchSprite(art,'calico',0,Infinity)).toBeUndefined();
 drawCatCatch(ctx,catCatchSprite(art,'calico',.9,Infinity)!,rect);
 expect(drawImage.mock.lastCall?.slice(0,3)).toEqual([calicoCatch,480,0]);
 drawCatCatch(ctx,catCatchSprite(art,'black',0,0)!,rect);
 expect(drawImage.mock.lastCall?.slice(0,3)).toEqual([blackCatch,0,240]);
 drawCatCatch(ctx,catCatchSprite(art,'black',0,0,true)!,rect);
 expect(drawImage.mock.lastCall?.slice(0,3)).toEqual([blackCatch,480,240]);
 expect(catCatchSprite(art,'black',0,680)).toBeUndefined();
 expect(catCatchSprite({...art,images:{}},'black',.9,0)).toBeUndefined();
 expect(catBundlePose(art,'calico',105).angle).toBeGreaterThan(.2);
 expect(catBundlePose(art,'calico',390)).toEqual({x:4,y:-0,angle:0});
 expect(catBundlePose(art,'black',0)).toEqual({x:-0,y:0,angle:-0});
 expect(catBundlePose(art,'black',340)).toEqual({x:-15,y:5,angle:-.13});
 expect(catBundlePose(art,'black',0,true)).toEqual(catBundlePose(art,'black',340));
});
it('小橘用双爪接包图集，触包后坐并把纸包收向肚前',()=>{
 const orangeCatch={width:720,height:480};
 const art={images:{orangeCatch},failed:[],status:'ready' as const};
 expect(catCatchSprite(art,'orange',.6,Infinity)).toMatchObject({image:orangeCatch,frame:1});
 expect(catCatchSprite(art,'orange',0,95)).toMatchObject({frame:3,shift:-7});
 expect(catCatchSprite(art,'orange',0,360)).toMatchObject({frame:4,shift:0});
 expect(catCatchSprite(art,'orange',0,0,true)).toMatchObject({frame:5,shift:0});
 expect(catBundlePose(art,'orange',95).y).toBeGreaterThan(0);
 expect(catBundlePose(art,'orange',360)).toMatchObject({x:-6,y:-5});
});
it('其余五只猫使用独立图集、接触节奏和纸包落位',()=>{
 const image={width:720,height:480};
 const art={images:{tabbyCatch:image,britishCatch:image,siameseCatch:image,americanCatch:image,ragdollCatch:image},failed:[],status:'ready' as const};
 const cats=['tabby','british','siamese','american','ragdoll'] as const;
 expect(new Set(Object.values(catCatchClips).map(clip=>clip.asset)).size).toBe(8);
 const timings=new Set(),settled=new Set();
 for(const cat of cats){
  const {contact}=catCatchClips[cat];
  timings.add(contact);
  expect(catCatchSprite(art,cat,.95,Infinity)).toMatchObject({image,frame:2});
  expect(catCatchSprite(art,cat,0,contact-1)?.frame).toBe(3);
  expect(catCatchSprite(art,cat,0,contact)?.frame).toBe(4);
  expect(catCatchSprite(art,cat,0,0,true)?.frame).toBe(5);
  expect(catCatchSprite(art,cat,0,680)).toBeUndefined();
  const final=catBundlePose(art,cat,680);
  expect(catBundlePose(art,cat,0,true)).toEqual(final);
  settled.add(JSON.stringify(final));
 }
 expect(timings.size).toBe(5);expect(settled.size).toBe(5);
 expect(catCatchSprite(art,'tabby',.6,Infinity)?.lift).toBeGreaterThan(10);
 expect(catBundlePose(art,'siamese',159)).toEqual({x:0,y:0,angle:0});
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
it('同一只猫被挡后缩、提示时前探、收到纸包时压身，减少动态仍保留台词',()=>{
 const p=createCatPerformance();
 for(const [moment,sign] of [['blocked',-1],['hint',1],['catch',1]] as const){
  p.reset('black',0);p.react('black',moment,0);
  const result=p.view(100);
  expect(Math.sign(result.shift)).toBe(sign);
  if(moment==='catch')expect(result.lift).toBeLessThan(0);
  expect(p.view(100,true)).toMatchObject({shift:0,lean:0,lift:0,squash:0,line:result.line});
  const rest=p.view(1000);
  expect(Math.abs(rest.shift)+Math.abs(rest.lean)+Math.abs(rest.lift)+Math.abs(rest.squash)).toBe(0);
 }
});
it('纸艺资源按清单加载；解码失败不使用旧软陶猫冒充',async()=>{
 const art=createArtAssets(),load=vi.fn(async()=>{throw Error('decode');});await loadArt(art,load,paperFiles);
 expect(load).toHaveBeenCalledTimes(Object.keys(paperFiles).length);expect(load).toHaveBeenCalledWith('cats.webp');expect(load).toHaveBeenCalledWith('materials.webp');expect(art.status).toBe('failed');
 const drawImage=vi.fn();expect(paperCat({drawImage} as unknown as CanvasContext,art,'orange',{x:0,y:0,w:100,h:100})).toBe(false);expect(drawImage).not.toHaveBeenCalled();
});
