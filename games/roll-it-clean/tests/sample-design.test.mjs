import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {validateSamplesDocument,validateReviewMarkdown} from '../scripts/check-samples-v1.mjs';
import {sampleManifest} from '../src/core/content-catalog';
import {validateWholeLevel} from '../src/core/content';
const document=JSON.parse(readFileSync('docs/commercial-v1/samples-v1.json','utf8'));
const markdown=readFileSync('docs/commercial-v1/samples-v1.md','utf8');
const clone=()=>structuredClone(document);

describe('P1-10设计冻结合同',()=>{
 it('12份简报完整，分类与独立身份沿用P1-05且运行清单仍planned',()=>{
  expect(validateSamplesDocument(document)).toEqual([]);
  expect(document.samples.map(s=>[s.id,s.sourceProgress,s.category])).toEqual(sampleManifest.samples.map(s=>[s.id,s.sourceProgress,s.category]));
  for(const key of ['contentVersion','rulesVersion','progressSlot'])expect(document.identity[key]).toBe(sampleManifest[key]);
  expect(sampleManifest.samples.every(s=>s.status==='planned')).toBe(true);
  expect(new Set(document.samples.map(s=>s.id)).size).toBe(12);
 });
 it('候选预算不是坐标或实测，不能当成WholeLevel装载',()=>{
  expect(validateWholeLevel(document).join()).toContain('stages必须包含1至3幕真实坐标');
  expect(document.samples.reduce((n,s)=>n+s.stageCount,0)).toBe(23);
  expect(document.samples.reduce((n,s)=>n+s.candidateTotalRibbons,0)).toBe(333);
 });
 it('A组等幕等量，B组总36但18+18/12+12+12、切幕1/2均披露',()=>{
  const get=id=>document.samples.find(s=>s.id===id),b=document.comparisonGroups.find(g=>g.id==='B');
  expect(get('O1').stages.map(s=>s.candidateRibbons)).toEqual([16,16]);expect(get('O2').stages.map(s=>s.candidateRibbons)).toEqual([16,16]);
  expect(get('M1').candidateTotalRibbons).toBe(get('M2').candidateTotalRibbons);expect(get('M1').candidateTotalRibbons).toBe(36);
  expect(b.disclosures.M1).toEqual({stageRibbons:[18,18],total:36,transitions:1});expect(b.disclosures.M2).toEqual({stageRibbons:[12,12,12],total:36,transitions:2});
 });
 it('可审阅清单包含每份JSON目标、四项观察、逐幕重点与对照正文',()=>expect(validateReviewMarkdown(document,markdown)).toEqual([]));
 it('清单漏写一项观察不能由JSON完整掩盖',()=>{
  const missing=document.samples[0].observations.learningTransfer;
  expect(validateReviewMarkdown(document,markdown.replace(missing,''))).toContain(`T1可审阅清单缺少JSON正文：${missing}`);
 });
 const invalid=[
  ['仅11份',d=>d.samples.pop(),'12个样板'],
  ['重复ID',d=>d.samples[1].id='T1','重复样板ID'],
  ['与旧关数字ID冲突',d=>d.samples[0].id='1','独立样板ID'],
  ['诊断混作正式样板',d=>d.samples[0].id='diagnostic-T1','独立样板ID'],
  ['重复进度档',d=>d.samples[1].sourceProgress=1,'重复进度档'],
  ['错用进度档100',d=>d.samples[0].sourceProgress=100,'不符合D04'],
  ['分类比例错误',d=>d.samples[11].category='challenge','2教学+3常规+3中后期+2挑战+2舒缓'],
  ['缺目标',d=>delete d.samples[0].oneSentenceGoal,'一句话体验目标'],
  ['目标只有条数',d=>d.samples[0].oneSentenceGoal='三条变六条。','一句话体验目标'],
  ['缺自然上手',d=>delete d.samples[0].observations.naturalOnboarding,'四项具体观察'],
  ['缺理解失败',d=>delete d.samples[0].observations.understandFailure,'四项具体观察'],
  ['缺学习迁移',d=>delete d.samples[0].observations.learningTransfer,'四项具体观察'],
  ['缺自愿继续',d=>delete d.samples[0].observations.voluntaryContinuation,'四项具体观察'],
  ['无停止指标',d=>d.samples[0].stopCriteria=[],'停止指标'],
  ['幕数与数组不符',d=>d.samples[2].stageCount=3,'幕数与候选幕不一致'],
  ['增加无目的第三幕',d=>d.samples[2].stages.push({...d.samples[2].stages[1],id:'O1-s3'}),'逐幕观察重点缺失或重复'],
  ['缺逐幕观察',d=>delete d.samples[2].stages[1].observationFocus,'逐幕观察重点缺失或重复'],
  ['无保留条件',d=>delete d.samples[2].stages[1].retentionGate,'每幕必须有结构与保留/删改条件'],
  ['候选预算漂移',d=>{d.samples[2].stages[0].candidateRibbons=17;d.samples[2].candidateTotalRibbons=33;},'冻结候选幕预算漂移'],
  ['A缺混杂',d=>d.comparisonGroups[0].confounders=[],'混杂'],
  ['B缺控制变量',d=>d.comparisonGroups[1].controls=[],'控制变量'],
  ['B未披露单幕规模',d=>delete d.comparisonGroups[1].disclosures,'如实披露'],
  ['B谎称只有一次切幕',d=>d.comparisonGroups[1].disclosures.M2.transitions=1,'切幕数'],
  ['B谎称纯幕数因果',d=>d.comparisonGroups[1].inferenceLimit='由此证明更多幕会让关卡更深。','推断边界'],
  ['遗漏A组',d=>d.comparisonGroups.shift(),'A/B两组对照'],
  ['结构损坏不能抛异常或假通过',d=>d.samples[5].stages='not-an-array','缺少候选幕'],
  ['伪造运行配置',d=>d.runtimeConfig=true,'不是运行时配置'],
  ['伪造已制作完成',d=>d.samples[0].status='ready','未制作/未实测'],
  ['伪造实测',d=>d.measurementStatus='passed','实测完成'],
  ['混入坐标',d=>d.samples[0].stages[0].coordinates={x:20,y:30},'禁止包含坐标'],
  ['混入正式奖励配置',d=>d.samples[0].rewards={cats:1},'正式奖励配置'],
  ['写进正式档',d=>d.identity.progressSlot='roll-it-clean:save:v3','身份或未发布边界'],
  ['舒缓无限机会',d=>d.samples[10].rulesPolicy='unlimited','正式机会合同'],
  ['窗口变动',d=>d.observationProtocol.windowHours=48,'D05'],
  ['闲置门槛变动',d=>d.observationProtocol.idleStopSeconds=60,'D05'],
 ];
 it.each(invalid)('拒绝%s',(_name,mutate,part)=>{const d=clone();mutate(d);expect(validateSamplesDocument(d).join('\n')).toContain(part);});
});
