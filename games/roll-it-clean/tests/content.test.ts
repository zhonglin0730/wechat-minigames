import { describe,it,expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { levels } from '../src/core/levels';
import { auditOrders,solve,tryRemove,validateLevel } from '../src/core/game';
import { legacyWholeLevels,sampleManifest } from '../src/core/content-catalog';
import { contentSet,defineWholeLevel,fixtureIdentity,legacyIdentity,recordAddress,ribbonAddress,sampleIdentity,validateSampleManifest,validateWholeLevel } from '../src/core/content';
import { twoStageFixture,threeStageFixture,wholeLevelFixtures } from './fixtures/whole-levels';
import baseline from './fixtures/legacy-geometry.json';
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));

describe('P1-05真实单幕规则复用',()=>{
 for(const [i,whole] of wholeLevelFixtures.entries()){
  it(`${whole.stages.length}幕fixture整体结构有效`,()=>{expect(validateWholeLevel(whole)).toEqual([]);expect(whole.stages).toHaveLength(i+2);});
  for(const stage of whole.stages)it(`${whole.stages.length}幕/${stage.stageId}几何、求解及全合法状态均安全`,()=>{
   expect(validateLevel(stage.level)).toEqual([]);const order=solve(stage.level)!;
   expect(order).toHaveLength(stage.level.ribbons.length);let removed=new Set<string>();
   for(const id of order){const next=tryRemove(stage.level,id,removed);expect(next.ok).toBe(true);removed=next.removed;}
   expect(removed.size).toBe(stage.level.ribbons.length);expect(auditOrders(stage.level).safe).toBe(true);
  });
 }
 it('旧20关原定义和包装的几何指纹逐一不变，仍为同一Level/ribbons引用',()=>{
  expect(levels).toHaveLength(20);expect(legacyWholeLevels).toHaveLength(20);
  for(const [i,l] of levels.entries()){
   const whole=legacyWholeLevels[i],stage=whole.stages[0];
   expect(whole.stages).toHaveLength(1);expect(whole.id).toBe(String(l.id));expect(stage.stageId).toBe('stage-1');
   expect(stage.level).toBe(l);expect(stage.level.ribbons).toBe(l.ribbons);expect(validateWholeLevel(whole)).toEqual([]);
   expect({levelId:l.id,ribbons:l.ribbons.length,sha256:createHash('sha256').update(JSON.stringify(l)).digest('hex')}).toEqual(baseline.levels[i]);
  }
 });
});
describe('幕、纸带和成绩身份',()=>{
 it('同一Level对象/同ribbonId跨幕复用有明确归属，不修改源对象',()=>{
  const before=JSON.stringify(levels),a=ribbonAddress(threeStageFixture,'opening','base'),b=ribbonAddress(threeStageFixture,'closing','base');
  expect(threeStageFixture.stages[0].level).toBe(threeStageFixture.stages[2].level);
  expect(a).toMatchObject({levelId:'contract-example',stageId:'opening',ribbonId:'base'});expect(b).toMatchObject({stageId:'closing',ribbonId:'base'});expect(a).not.toEqual(b);
  expect(validateWholeLevel(threeStageFixture)).toEqual([]);expect(JSON.stringify(levels)).toBe(before);
 });
 it('同关重复stageId（含复用同一Stage对象）拒绝，不悄悄覆盖',()=>{for(const stage of [clone(twoStageFixture.stages[0]),twoStageFixture.stages[0]]){const whole=defineWholeLevel(fixtureIdentity,'dup','重复幕',[stage,stage]);expect(validateWholeLevel(whole).join()).toContain('重复stageId');}});
 it('同幕重复ribbonId拒绝，报错带幕路径',()=>{const w=clone(twoStageFixture);w.stages[0].level.ribbons.push(clone(w.stages[0].level.ribbons[0]));expect(validateWholeLevel(w).join()).toContain('stages[0]/opening: 重复 id: base');});
 it('未知幕/纸带不会返回其他幕同名纸带',()=>{expect(ribbonAddress(threeStageFixture,'missing','base')).toBeUndefined();expect(ribbonAddress(threeStageFixture,'opening','missing')).toBeUndefined();expect(ribbonAddress(threeStageFixture,'middle','base')).toBeUndefined();});
 it('contentSet忽略幕顺序、重复布局及名字/颜色，不能代替成绩键',()=>{
  expect(twoStageFixture.contentSet).toEqual(threeStageFixture.contentSet);expect(twoStageFixture.contentSet).toHaveLength(2);
  const renamed=clone(twoStageFixture);renamed.stages.reverse();
  for(const s of renamed.stages){s.stageId+='-renamed';s.level.id=999;s.level.ribbons.reverse();for(const r of s.level.ribbons){r.id+='-renamed';r.color=(r.color+1)%6;}}
  expect(contentSet(renamed.stages)).toEqual(twoStageFixture.contentSet);
  const changed=clone(twoStageFixture);changed.stages[0].level.ribbons[0].x+=1;expect(contentSet(changed.stages)).not.toEqual(twoStageFixture.contentSet);
 });
 it('同ID同名、相同contentSet但2/3幕的最佳分独立，名称变化不另建成绩',()=>{
  expect(twoStageFixture.id).toBe(threeStageFixture.id);expect(twoStageFixture.name).toBe(threeStageFixture.name);
  const a=recordAddress(twoStageFixture),b=recordAddress(threeStageFixture),bests:Record<string,number>={[a.key]:1000,[b.key]:2000};
  expect(a.progressSlot).toBe(b.progressSlot);expect(a.key).not.toBe(b.key);expect(Object.keys(bests)).toHaveLength(2);expect(bests[a.key]).toBe(1000);
  expect(recordAddress({...twoStageFixture,name:'改名'})).toEqual(a);
 });
 it('幕顺序/版本/真实坐标变化改变成绩地址，进度档独立',()=>{
  const original=recordAddress(twoStageFixture),cases=[{...twoStageFixture,stages:[...twoStageFixture.stages].reverse()},{...twoStageFixture,contentVersion:'fixture-v2'},{...twoStageFixture,rulesVersion:'whole-v2'},clone(twoStageFixture)];
  cases[3].stages[0].level.ribbons[0].x+=1;for(const w of cases)expect(recordAddress(w).key).not.toBe(original.key);
  expect(recordAddress({...twoStageFixture,progressSlot:'other'}).progressSlot).not.toBe(original.progressSlot);
 });
 it('legacy/12样板/fixture三种版本和存档槽隔离，legacy仍指向原save:v3',()=>{
  const identities=[legacyIdentity,sampleIdentity,fixtureIdentity];
  for(const key of ['contentVersion','progressSlot'] as const)expect(new Set(identities.map(i=>i[key])).size).toBe(3);
  expect(sampleIdentity.rulesVersion).not.toBe(legacyIdentity.rulesVersion);expect(legacyIdentity.progressSlot).toBe('roll-it-clean:save:v3');
  expect(validateWholeLevel({...twoStageFixture,progressSlot:legacyIdentity.progressSlot}).join()).toContain('不得使用legacy');
 });
});
describe('载入边界与D04样板清单',()=>{
 it('缺坐标的revision/spec简报不能作为可运行整关',()=>{for(const file of ['revision.json','spec.json']){const brief=JSON.parse(readFileSync(`docs/commercial-v1/${file}`,'utf8'));expect(validateWholeLevel(brief).join()).toContain('stages必须');}});
 it.each(['empty','axis','from','color','nan','version','contentSet'] as const)('拒绝%s格式或集合错误',kind=>{
  const w=clone(twoStageFixture);if(kind==='empty')w.stages=[];if(kind==='axis')(w.stages[0].level.ribbons[0] as {axis:string}).axis='diagonal';if(kind==='from')(w.stages[0].level.ribbons[0] as {from:string}).from='other';if(kind==='color')w.stages[0].level.ribbons[0].color=9;if(kind==='nan')w.stages[0].level.ribbons[0].x=NaN;if(kind==='version')(w as {schemaVersion:number}).schemaVersion=2;if(kind==='contentSet')w.contentSet=['fake'];expect(validateWholeLevel(w).length).toBeGreaterThan(0);
 });
 it('几何不合法或互挡环返回带幕归属的真实错误',()=>{
  const w=clone(twoStageFixture);w.stages[0].level.ribbons[0].x=-100;expect(validateWholeLevel(w).join()).toContain('opening: 无效尺寸');
  const a={id:'a',x:40,y:200,length:70,width:24,axis:'h' as const,from:'start' as const,color:0,z:0};
  const cycle=defineWholeLevel(fixtureIdentity,'cycle','互挡',[{stageId:'loop',level:{id:99,ribbons:[a,{...a,id:'b',x:200,from:'end'}]}}]);expect(validateWholeLevel(cycle).join()).toContain('loop: 无法清空');
 });
 it('D04恰好12个跨进度身份，全部planned，不含运行坐标或冒充主线解锁',()=>{
  expect(validateSampleManifest(sampleManifest)).toEqual([]);
  expect(sampleManifest.samples.map(s=>[s.id,s.sourceProgress])).toEqual([['T1',1],['T2',3],['O1',12],['O2',28],['O3',45],['M1',60],['M2',75],['M3',90],['C1',100],['C2',115],['R1',20],['R2',80]]);
  expect(['tutorial','regular','midlate','challenge','calm'].map(c=>sampleManifest.samples.filter(s=>s.category===c).length)).toEqual([2,3,3,2,2]);
  for(const sample of sampleManifest.samples){expect(sample.status).toBe('planned');expect(sample).not.toHaveProperty('stages');expect(sample).not.toHaveProperty('ribbons');}
 });
 it('清单拒绝重复ID/进度、伪ready、错误版本和旧档槽',()=>{
  for(const mutate of [(m:typeof sampleManifest)=>{m.samples[1].id=m.samples[0].id;},(m:typeof sampleManifest)=>{m.samples[1].sourceProgress=m.samples[0].sourceProgress;},(m:typeof sampleManifest)=>{(m.samples[0] as {status:string}).status='ready';},(m:typeof sampleManifest)=>{m.contentVersion='unknown';},(m:typeof sampleManifest)=>{m.progressSlot=legacyIdentity.progressSlot;}]){const m=clone(sampleManifest);mutate(m);expect(validateSampleManifest(m).length).toBeGreaterThan(0);}
 });
 it('交换schema覆盖真实包装/清单字段，明确计划不接受坐标',()=>{
  const schema=JSON.parse(readFileSync('docs/commercial-v1/schemas/content.schema.json','utf8'));
  for(const [name,example] of [['wholeLevel',twoStageFixture],['stage',twoStageFixture.stages[0]],['sampleManifest',sampleManifest],['samplePlan',sampleManifest.samples[0]]] as const){
   const definition=schema.$defs[name];expect(Object.keys(example).sort()).toEqual([...definition.required].sort());expect(Object.keys(definition.properties).filter(k=>name!=='wholeLevel'||k!=='rulesPolicy').sort()).toEqual(Object.keys(example).sort());
  }
  expect(schema.$defs.wholeLevel.properties.rulesPolicy.const).toBe('tutorial-protected');expect(schema.$defs.wholeLevel.required).not.toContain('rulesPolicy');
  expect(schema.$defs.samplePlan.properties.status).toEqual({const:'planned'});expect(schema.$defs.versionEntry.properties.stageCount.type).toEqual(['integer','null']);
  function checkReferences(node:unknown){if(typeof node!=='object'||node===null)return;const row=node as Record<string,unknown>;if(typeof row.$ref==='string'){expect(row.$ref.startsWith('#/$defs/')).toBe(true);expect(schema.$defs).toHaveProperty(row.$ref.slice('#/$defs/'.length));}for(const child of Object.values(row))checkReferences(child);}
  checkReferences(schema);
 });
 it('平台运行时依赖图不包含fixture或测试工具',async()=>{
  for(const entry of ['src/platform/web/index.ts','src/platform/wechat/index.ts']){
   const result=await build({entryPoints:[entry],bundle:true,write:false,metafile:true,platform:'neutral',format:'iife'}),inputs=Object.keys(result.metafile!.inputs);
   expect(inputs.some(i=>i.includes('tests/'))).toBe(false);
   if(entry.includes('wechat'))expect(inputs.some(i=>i.includes('diagnostics/'))).toBe(false);
  }
 });
});
