import {CAT_COLLECTION_V2} from '../src/core/cat-collection';
import {readFileSync} from 'node:fs';
import {describe,it,expect,vi} from 'vitest';
import {SCENES,sceneIsOpen,parseSceneDisplay,ownedDecorIds,selectScene,toggleDecor} from '../src/core/scene-display';
import {DECORATIONS,preparePermanentData,queueMainClear,settlePermanentRewards,parsePermanentData,legacyMainId} from '../src/core/permanent-rewards';
import {emptyRecruitmentData,parseRecruitmentData} from '../src/core/recruitment';
import {parseProgress,type Progress} from '../src/core/progress';
import {createProduct} from '../src/render/product';
import type {ArtAssets,CanvasContext} from '../src/render/types';
import {sceneCopy} from '../src/copy';

function seed(highest=120,clears:number[]=[1,3,...DECORATIONS.map(d=>d.mainLevel)]){
 const p=parseProgress(undefined,{},'off',20);let r=emptyRecruitmentData(CAT_COLLECTION_V2),permanent=preparePermanentData(p,r,[]);
 for(const n of clears)permanent=queueMainClear(permanent,{permanentId:legacyMainId(n),mainLevel:n,recordKey:`offline-contract:${n}`},'whole-completion');
 ({permanent,recruitment:r}=settlePermanentRewards(permanent,r));r.collection.highestMainLevelCleared=highest;
 return {...p,recruitmentData:r,permanentData:permanent};
}
function boot(raw:Progress=seed(),reducedMotion=false){
 let durable=structuredClone(raw),allow=true,now=0;
 const noop=()=>{},texts:string[]=[],ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage'] as const)(ctx[k] as unknown)=noop;
 ctx.fillText=label=>texts.push(label);
 const save=vi.fn((p:Progress)=>{if(!allow)return false;durable=structuredClone(p);return true;}),random=vi.fn(()=>0);
 const art:ArtAssets={status:'failed',failed:[],images:{}},sound=vi.fn();
 const app=createProduct(ctx,{progress:parseProgress(raw,{},'off',20),art,save,random,now:()=>now,serverDay:()=>'2026-11-06',sound:{enabled:false,unlock:noop,play:sound},reducedMotion});
 const tick=(elapsed=500)=>{texts.length=0;now+=elapsed;app.draw(now);};
 const memorial=()=>{app.activate('cats');app.activate('memorial');tick();};
 return {app,save,random,texts,art,sound,tick,memorial,durable:()=>structuredClone(durable),allow:(v:boolean)=>{allow=v;}};
}

function visitScene(app:ReturnType<typeof createProduct>,id:number){for(let step=0;step<6&&app.state().sceneDisplay!.previewSceneId!==id;step++)app.activate('scene-next');expect(app.state().sceneDisplay!.previewSceneId).toBe(id);}

describe('P2-E 六场景与24固定槽合同',()=>{
 it.each([false,true])('杯垫在摆上后露出爪印，和窗台花瓶分别响应，减少动态=%s',reduced=>{
  const t=boot(seed(),reduced);
  t.art.images.keepsakes={width:640,height:160};t.memorial();
  expect(t.app.state().controls.some(c=>c.id==='room-coaster')).toBe(false);
  t.app.activate('decor-decor_c1_2');t.app.activate('decor-decor_c1_1');t.tick(560);
  expect(t.texts).toContain(sceneCopy.coasterPrint);
  const controls=t.app.state().controls,coaster=controls.find(c=>c.id==='room-coaster')!,vase=controls.find(c=>c.id==='room-vase')!;
  expect(coaster.x).toBeGreaterThan(vase.x+vase.w);
  t.sound.mockClear();t.save.mockClear();t.app.activate('room-vase');t.tick(350);
  expect(t.texts).toContain(sceneCopy.vaseLeaf);expect(t.texts).not.toContain(sceneCopy.coasterPrint);
  t.app.activate('room-coaster');expect(t.sound).toHaveBeenCalledTimes(1);
  t.tick(1000);t.app.activate('room-coaster');t.tick(350);
  expect(t.texts).toContain(sceneCopy.coasterPrint);expect(t.sound).toHaveBeenCalledTimes(2);
  expect(t.save).not.toHaveBeenCalled();
  t.app.activate('decor-decor_c1_1');t.tick(20);
  expect(t.app.state().controls.some(c=>c.id==='room-coaster')).toBe(false);
  expect(t.texts).not.toContain(sceneCopy.coasterPrint);
 });
 it('猫窝缺图保持待机；图集就绪后可摸头、连点、联动并在打盹后唤醒',()=>{
  const t=boot(seed(),true);
  t.memorial();
  expect(t.app.state().controls.some(c=>c.id.startsWith('room-cat-'))).toBe(false);
  t.art.images.keepsakes={width:640,height:160};
  t.art.images['roomCat-orange']={width:960,height:240};
  t.app.activate('decor-decor_c1_2');
  t.save.mockClear();
  t.app.activate('room-cat-0');t.tick(30);expect(t.texts).toContain('耳根最舒服啦。');
  t.app.activate('room-cat-0');t.tick(30);
  t.app.activate('room-cat-0');t.tick(30);expect(t.texts).toContain('让我伸个懒腰。');
  t.tick(8000);expect(t.texts).not.toContain('让我伸个懒腰。');
  t.app.activate('room-cat-1');t.tick(30);expect(t.texts).toContain('好痒，肚皮给你摸。');
  t.app.activate('room-vase');t.tick(450);expect(t.texts).toContain('纸叶飘下来啦');
  expect(t.save).not.toHaveBeenCalled();
 });
 it('窗台花瓶只在摆出后可点，冷却期间不会重启动画或写存档',()=>{
  const t=boot();t.art.images.keepsakes={width:640,height:160};t.memorial();
  expect(t.app.state().controls.some(c=>c.id==='room-vase')).toBe(false);
  t.app.activate('decor-decor_c1_2');t.save.mockClear();
  expect(t.app.state().controls.some(c=>c.id==='room-vase')).toBe(true);
  t.app.activate('room-vase');t.tick(300);
  expect(t.texts).toContain(sceneCopy.vaseLeaf);
  t.app.activate('room-vase');t.tick(1300);
  expect(t.texts).not.toContain(sceneCopy.vaseLeaf);
  expect(t.save).not.toHaveBeenCalled();
  t.tick(200);t.app.activate('room-vase');t.tick(300);
  expect(t.texts).toContain(sceneCopy.vaseLeaf);
  t.app.activate('scene-next');t.tick();
  expect(t.texts).not.toContain(sceneCopy.vaseLeaf);
  expect(t.app.state().controls.some(c=>c.id==='room-vase')).toBe(false);
 });
 it.each([
  [2,4,'keepsakesC2',sceneCopy.lampLit,'flip'],[3,1,'keepsakesC3',sceneCopy.yarnRolled,'flip'],
  [4,2,'keepsakesC4',sceneCopy.chimeRang,'chime'],[5,4,'keepsakesC5',sceneCopy.chairSoft,'flip'],
  [6,4,'keepsakesC6',sceneCopy.tentLit,'flip'],
 ] as const)('第 %i 章使用对应图集，摆件互动受冷却约束并且不写存档',(chapter,slot,asset,line,cue)=>{
  const t=boot(seed(),true),id=`decor-decor_c${chapter}_${slot}`;
  t.memorial();visitScene(t.app,chapter);t.app.activate(id);
  expect(t.app.state().controls.some(c=>c.id==='room-prop')).toBe(false);
  t.art.images[asset]={width:640,height:160};
  expect(t.app.state().sceneDisplay!.scenes[chapter-1].slots.every(s=>!s.placeholder)).toBe(true);
  expect(t.app.state().controls.some(c=>c.id==='room-prop')).toBe(true);
  t.sound.mockClear();t.save.mockClear();t.app.activate('room-prop');t.tick(50);
  expect(t.texts).toContain(line);
  t.app.activate('room-prop');t.tick(1200);
  expect(t.texts).not.toContain(line);
  expect(t.sound).toHaveBeenCalledExactlyOnceWith(cue);
  expect(t.save).not.toHaveBeenCalled();
  t.app.activate(id);
  expect(t.app.state().controls.some(c=>c.id==='room-prop')).toBe(false);
 });
 it('六景、24个ID/名称/scene/slot_index与revision逐一相同，奖励规则源保持不变',()=>{
  const revision=JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json',import.meta.url),'utf8'));
  expect(revision.decorations.fixed_display_slots&&revision.decorations.scene_background_free_on_chapter_open).toBe(true);
  expect(SCENES.map(s=>s.name)).toEqual([...new Set(revision.decorations.items.map((d:{scene:string})=>d.scene))]);
  expect(DECORATIONS.map(d=>({id:d.id,name:d.name,scene:SCENES[d.chapterId-1].name,slot_index:d.slotIndex})))
   .toEqual(revision.decorations.items.map((d:Record<string,unknown>)=>({id:d.id,name:d.name,scene:d.scene,slot_index:d.slot_index})));
  for(const s of SCENES)expect(DECORATIONS.filter(d=>d.chapterId===s.id).map(d=>d.slotIndex)).toEqual([1,2,3,4]);
  expect(revision.reward_consistency.decor_grant_unique_key).toEqual(['account_id','decor_id']);
 });
 it.each([0,1,19,20,21,39,40,59,60,79,80,99,100,120])('完成主线%d，六景随章免费开放且不扣券印',highest=>{
  const t=boot(seed(highest,[]));expect(t.save).not.toHaveBeenCalled();t.memorial();
  expect(t.app.state().sceneDisplay!.scenes.map(s=>s.open)).toEqual(SCENES.map(s=>highest>=s.opensAfter));
  const original=t.app.state().collection!;
  for(const s of SCENES){
   if(s.opensAfter>highest){
    const before=t.app.state().sceneDisplay!.previewSceneId;
    t.app.activate(`scene-preview-${s.id}`);
    expect(t.app.state().sceneDisplay!.previewSceneId).toBe(before);
   }else{
    visitScene(t.app,s.id);t.app.activate('scene-use');
    expect(t.app.state().sceneDisplay!.activeSceneId).toBe(s.id);
   }
  }
  t.app.activate('scene-next');
  expect(t.app.state().sceneDisplay!.previewSceneId).toBe(1);
  t.app.activate('scene-prev');
  expect(t.app.state().sceneDisplay!.previewSceneId).toBe(Math.min(SCENES.length,Math.floor(highest/20)+1));
  expect(t.app.state().collection!.draw_tickets).toBe(original.draw_tickets);expect(t.app.state().collection!.duplicateMarks).toBe(original.duplicateMarks);
 });
 it.each(DECORATIONS)('$id只在对应固定槽展示，重复开关不改所有权、发奖键与幂等',d=>{
  const t=boot();t.memorial();visitScene(t.app,d.chapterId);const before=t.durable(),grants=t.app.state().permanent;
  for(let i=0;i<100;i++)t.app.activate(`decor-${d.id}`);
  expect(t.app.state().sceneDisplay!.enabledDecorIds).toEqual([]);expect(t.app.state().permanent).toEqual(grants);
  t.app.activate(`decor-${d.id}`);t.app.activate('scene-use');const v=t.app.state().sceneDisplay!;
  expect(v.scenes[d.chapterId-1].slots.find(s=>s.enabled)).toMatchObject({id:d.id,slotIndex:d.slotIndex,scene:SCENES[d.chapterId-1].name});
  expect(t.durable().recruitmentData).toEqual(before.recruitmentData);expect(t.durable().permanentData).toEqual(before.permanentData);
  const cold=boot(t.durable());expect(cold.save).not.toHaveBeenCalled();expect(cold.app.state().sceneDisplay!.enabledDecorIds).toEqual([d.id]);
 });
 it('未获得没有可装备控件，伪造ID/跨景/拖动无法修改槽位',()=>{
  const t=boot(seed(0,[]));t.memorial();const original=t.durable();
  expect(t.app.state().controls.some(c=>c.id.startsWith('decor-'))).toBe(false);
  for(const id of ['decor-decor_c1_1','decor-decor_c6_4','decor-unknown','scene-preview-99','scene-use'])t.app.activate(id);
  t.app.pointerDown(1,70,300);t.app.pointerMove(1,250,450);t.app.pointerUp(1,250,450);
  expect(t.durable()).toEqual(original);expect(t.save).not.toHaveBeenCalled();
  const data=parseSceneDisplay(undefined,[]);expect(toggleDecor(data,'decor_c1_1',[],120)).toBeUndefined();expect(toggleDecor(data,'unknown',['unknown'],120)).toBeUndefined();expect(selectScene(data,99,120)).toBeUndefined();
 });
 it('未开放章保留已拥有装饰和保存的选择，只禁止使用与装备',()=>{
  const raw=seed(80);raw.sceneDisplayData={version:1,selectedSceneId:6,enabledDecorIds:['decor_c6_4']};const t=boot(raw);t.memorial();
  expect(t.app.state().sceneDisplay).toMatchObject({selectedSceneId:6,activeSceneId:1,previewSceneId:1,enabledDecorIds:['decor_c6_4']});
  const s=t.app.state().sceneDisplay!.scenes[5];expect(s.open).toBe(false);expect(s.slots[3]).toMatchObject({owned:true,enabled:true});
  const before=t.durable();t.app.activate('scene-use');t.app.activate('decor-decor_c6_4');expect(t.durable()).toEqual(before);expect(t.save).not.toHaveBeenCalled();
  t.app.activate('cats');t.app.activate('collection-home');t.app.activate('settings');t.app.activate('sound');expect(t.durable().sceneDisplayData).toEqual(raw.sceneDisplayData);
 });
 it('无价格/商城/自由拖动入口，界面只暴露固定场景与开关',()=>{
  const t=boot();t.memorial();const view=JSON.stringify(t.app.state().sceneDisplay);
  expect(view).not.toMatch(/price|currency|shop|drag|position|offset|cost/i);
  const sources=['src/core/scene-display.ts','src/render/product.ts'].map(p=>readFileSync(p,'utf8')).join('\n');
  expect(sources).not.toMatch(/商城|金币|buyDecor|decorationPrice|dragDecor/);
  for(const scene of SCENES){visitScene(t.app,scene.id);expect(t.app.state().controls.filter(c=>c.id.startsWith('decor-'))).toHaveLength(4);}
 });
});

describe('P2-E 持久化、占位与既有合同共存',()=>{
 it('缺图及加载失败画开发占位，刷新不丢所有权和槽选择',()=>{
  const t=boot();t.memorial();t.app.activate('decor-decor_c1_1');t.tick();expect(t.texts).toContain('摆件图片暂未加载');
  const saved=t.durable(),cold=boot(saved);cold.memorial();expect(cold.durable()).toEqual(saved);expect(cold.app.state().sceneDisplay!.scenes[0].slots[0]).toMatchObject({owned:true,enabled:true,placeholder:true});
  expect(cold.texts).toContain('猫爪杯垫');expect(cold.texts).toContain('摆件图片暂未加载');expect(cold.save).not.toHaveBeenCalled();
 });
 it('拒写不生效、不改最近全档，重试同次保存且冷恢复保留',()=>{
  const t=boot();t.memorial();const before=t.durable();t.allow(false);t.app.activate('decor-decor_c1_1');t.tick();
  expect(t.texts).toContain('暂时没能保存，请重试');expect(t.durable()).toEqual(before);expect(t.app.state().sceneDisplay!.enabledDecorIds).toEqual([]);
  visitScene(t.app,6);t.app.activate('scene-use');expect(t.app.state().sceneDisplay!.activeSceneId).toBe(1);
  t.allow(true);t.app.activate('scene-use');t.app.activate('decor-decor_c6_4');
  const cold=boot(t.durable());expect(cold.app.state().sceneDisplay).toMatchObject({activeSceneId:6,enabledDecorIds:['decor_c6_4']});
 });
 it('prepared中改外观不露候选、不变池/保底/券/日券/唯一回执，100次终态仍幂等',()=>{
  const t=boot();t.app.recruitment!.beginDraw('scene-busy','ticket');const before=t.durable();t.memorial();visitScene(t.app,2);t.app.activate('scene-use');t.app.activate('decor-decor_c2_2');
  const next=t.durable();expect(next.recruitmentData).toEqual(before.recruitmentData);expect(next.permanentData).toEqual(before.permanentData);expect(next.dailyData).toEqual(before.dailyData);
  expect(t.app.state().recruitment!.data.draws['scene-busy']).not.toHaveProperty('catId');
  const cold=boot(next);for(let i=0;i<100;i++)cold.app.recruitment!.resolveDraw('scene-busy','rewarded');
  expect(cold.random).not.toHaveBeenCalled();expect(cold.app.state().sceneDisplay).toMatchObject({activeSceneId:2,enabledDecorIds:['decor_c2_2']});
  expect((cold.durable().recruitmentData as {draws:Record<string,{phase:string}>}).draws['scene-busy'].phase).toBe('granted');
 });
 it.each([null,{},[],{version:2,selectedSceneId:1,enabledDecorIds:[]},{version:1,selectedSceneId:7,enabledDecorIds:[]},
  {version:1,selectedSceneId:1,enabledDecorIds:['unknown']},{version:1,selectedSceneId:1,enabledDecorIds:['decor_c1_1','decor_c1_1']},
  {version:1,selectedSceneId:1,enabledDecorIds:null}])('坏档/未知schema拒绝全部写入：%j',sceneDisplayData=>{
  const raw={...seed(),sceneDisplayData},t=boot(raw);expect(t.app.state().snapshotDiagnostic.writeBlocked).toBe(true);
  t.app.activate('cats');t.app.activate('settings');t.app.activate('sound');t.app.activate('start');t.app.pause();
  expect(t.save).not.toHaveBeenCalled();expect(t.durable()).toEqual(raw);
 });
 it('已知ID但未获所有权的存档仍拒写；旧档缺字段只读默认',()=>{
  const raw=seed(0,[]);raw.sceneDisplayData={version:1,selectedSceneId:1,enabledDecorIds:['decor_c1_1']};const bad=boot(raw);
  expect(bad.app.state().snapshotDiagnostic.writeBlocked).toBe(true);bad.app.pause();expect(bad.save).not.toHaveBeenCalled();
  const old=boot(seed(0,[]));expect(old.app.state().sceneDisplay).toMatchObject({activeSceneId:1,enabledDecorIds:[]});expect(old.save).not.toHaveBeenCalled();
 });
 it('纪念页三尺寸控件完整可点、不越界；关内一只猫，装饰与卷端不相交',()=>{
  const t=boot();
  for(const [w,h,top,bottom] of [[320,844,8,8],[390,844,62,34],[460,900,8,8]]){
   t.app.resize(w,h,top,bottom);t.memorial();t.app.activate('decor-decor_c1_1');t.tick();
   const s=t.app.state();for(const c of s.controls){expect(c.x).toBeGreaterThanOrEqual(0);expect(c.x+c.w).toBeLessThanOrEqual(360);expect(c.y*s.viewport.unit).toBeGreaterThanOrEqual(top);expect((c.y+c.h)*s.viewport.unit).toBeLessThanOrEqual(h-bottom);}
   t.app.activate('cats');t.app.activate('collection-home');t.app.activate('start');t.tick();
   const p=t.app.state();expect(p.displayedCats).toEqual(['orange']);expect(p.viewport.decoration.y).toBeGreaterThan(p.viewport.board.y+p.viewport.board.h);
   t.app.pause();t.app.activate('home');
  }
 });
 it('外观全开与全关不改变可卷集合、分数、主线进度和日券状态',()=>{
  const p=seed(),a=boot(p);p.sceneDisplayData={version:1,selectedSceneId:6,enabledDecorIds:DECORATIONS.map(d=>d.id)};const b=boot(p);
  a.app.activate('start');b.app.activate('start');const x=a.app.state(),y=b.app.state();
  expect({available:x.available,score:x.score,progress:x.progress,daily:x.daily}).toEqual({available:y.available,score:y.score,progress:y.progress,daily:y.daily});
  expect(parsePermanentData(b.durable().permanentData,parseRecruitmentData(b.durable().recruitmentData))).toEqual(p.permanentData);
  expect(ownedDecorIds(p.permanentData)).toHaveLength(24);
 });
});
