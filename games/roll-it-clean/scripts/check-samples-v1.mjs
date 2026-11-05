import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const expectedSamples=[
 ['T1',1,'tutorial',[3]],['T2',3,'tutorial',[6]],
 ['O1',12,'regular',[16,16]],['O2',28,'regular',[16,16]],['O3',45,'regular',[18,18]],
 ['M1',60,'midlate',[18,18]],['M2',75,'midlate',[12,12,12]],['M3',90,'midlate',[18,18]],
 ['C1',100,'challenge',[18,18]],['C2',115,'challenge',[16,16,16]],
 ['R1',20,'calm',[12]],['R2',80,'calm',[10,10]],
];
export const observationKeys=['naturalOnboarding','understandFailure','learningTransfer','voluntaryContinuation'];
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const text=value=>typeof value==='string'&&value.trim().length>0;
const texts=value=>Array.isArray(value)&&value.length>0&&value.every(text);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

/** 仅校验设计文件；不生成坐标、不导入运行入口，也不改变已有planned身份。 */
export function validateSamplesDocument(doc){
 const errors=[],require=(ok,message)=>{if(!ok)errors.push(message);};
 if(!isObject(doc))return ['样板设计必须是对象'];
 require(doc.schemaVersion===1&&doc.documentVersion==='samples-v1.1-design-1','设计文档版本不匹配');
 require(doc.purpose==='design-freeze-not-runtime'&&doc.runtimeConfig===false,'必须声明不是运行时配置');
 require(doc.designStatus==='frozen'&&doc.coordinateStatus==='not-produced'&&doc.measurementStatus==='not-measured','仅冻结设计，不能冒充坐标或实测完成');
 require(doc.approval?.owner==='Mika'&&doc.approval?.budgetStatus==='approved'&&text(doc.approval?.source),'缺少Mika预算确认依据');
 const identity=doc.identity;
 require(isObject(identity)&&identity.contentVersion==='commercial-samples-v1.1'&&identity.rulesVersion==='whole-v1.1'&&identity.progressSlot==='roll-it-clean:save:samples:v1.1'&&identity.legacyProgressSlot==='roll-it-clean:save:v3'&&identity.diagnosticNamespace==='p1-10-diagnostics'&&identity.formalMappingStatus==='not-published'&&texts(identity.policy),'样板/legacy/诊断身份或未发布边界不完整');
 require(texts(doc.constraints),'缺少共用规则与公平性约束');
 const protocol=doc.observationProtocol;
 require(isObject(protocol)&&protocol.windowHours===24&&protocol.idleStopSeconds===30&&protocol.newcomersMin===20&&protocol.newcomersMax===30&&protocol.status==='planned-not-run'&&texts(protocol.rules),'D05观察窗、闲置、受试者或未实测状态不匹配');
 for(const category of ['tutorial','regular','midlate','challenge','calm']){const target=doc.categoryTargets?.[category];require(isObject(target)&&text(target.label)&&text(target.duration)&&text(target.naturalFirstPass)&&target.status==='hypothesis-not-measured',`${category}目标必须注明待测`);}
 if(!Array.isArray(doc.samples))return [...errors,'必须包含12个样板'];
 require(doc.samples.length===12,'必须包含12个样板');
 const ids=new Set(),progress=new Set(),categories={tutorial:0,regular:0,midlate:0,challenge:0,calm:0};
 for(const [i,s] of doc.samples.entries()){
  const path=`samples[${i}]`;
  if(!isObject(s)){errors.push(`${path}必须是对象`);continue;}
  require(text(s.id)&&/^(T[12]|O[123]|M[123]|C[12]|R[12])$/.test(s.id),`${path} ID必须是独立样板ID，不能使用1–20或诊断ID`);
  require(!ids.has(s.id),`${path}重复样板ID`);ids.add(s.id);
  require(!progress.has(s.sourceProgress),`${path}重复进度档`);progress.add(s.sourceProgress);
  const expected=expectedSamples.find(([id])=>id===s.id);
  require(!!expected&&s.sourceProgress===expected[1]&&s.category===expected[2],`${path}进度档/类型不符合D04`);
  if(Object.hasOwn(categories,s.category))categories[s.category]++;
  require(text(s.name)&&s.status==='design-frozen-unbuilt'&&s.measurementStatus==='not-measured',`${path}名称或未制作/未实测状态不完整`);
  require(s.rulesPolicy===(s.category==='tutorial'?'tutorial-protected':'standard-three-opportunities'),`${path}不能改变教学保护/正式机会合同`);
  require(text(s.oneSentenceGoal)&&!s.oneSentenceGoal.includes('\n')&&/发现|练习|享受/.test(s.oneSentenceGoal)&&s.oneSentenceGoal.endsWith('。')&&s.oneSentenceGoal.split('。').length===2,`${path}缺少一句话体验目标，不能只写条数`);
  require(texts(s.structureGoals)&&texts(s.successCriteria)&&texts(s.stopCriteria),`${path}缺少结构目标/成功指标/停止指标`);
  require(isObject(s.observations)&&observationKeys.every(key=>text(s.observations[key])),`${path}缺少四项具体观察`);
  const group=['O1','O2'].includes(s.id)?'A':['M1','M2'].includes(s.id)?'B':null;
  require(s.contrastGroup===group,`${path}对照组归属错误`);
  if(!Array.isArray(s.stages)){errors.push(`${path}缺少候选幕`);continue;}
  require(Number.isInteger(s.stageCount)&&s.stageCount>=1&&s.stageCount<=3&&s.stageCount===s.stages.length,`${path}幕数与候选幕不一致`);
  const stageIds=new Set(),focuses=new Set();let total=0;
  for(const [j,stage] of s.stages.entries()){
   if(!isObject(stage)){errors.push(`${path}.stages[${j}]必须是对象`);continue;}
   require(stage.id===`${s.id}-s${j+1}`&&!stageIds.has(stage.id),`${path}幕ID必须带样板身份且有序唯一`);stageIds.add(stage.id);
   require(Number.isInteger(stage.candidateRibbons)&&stage.candidateRibbons>0,`${path}候选条数必须为正整数`);total+=stage.candidateRibbons;
   require(text(stage.observationFocus)&&!focuses.has(stage.observationFocus),`${path}逐幕观察重点缺失或重复`);focuses.add(stage.observationFocus);
   require(text(stage.structureGoal)&&text(stage.retentionGate),`${path}每幕必须有结构与保留/删改条件`);
  }
  require(s.candidateTotalRibbons===total,`${path}整关候选条数与逐幕合计不符`);
  require(!!expected&&same(s.stages.map(stage=>stage?.candidateRibbons),expected[3]),`${path}冻结候选幕预算漂移，调整须重新审阅`);
 }
 require(same(categories,{tutorial:2,regular:3,midlate:3,challenge:2,calm:2}),'数量须满足2教学+3常规+3中后期+2挑战+2舒缓');
 const groups=doc.comparisonGroups;
 if(!Array.isArray(groups))errors.push('缺少A/B两组对照');
 else{
  require(groups.length===2&&same(groups.map(g=>g?.id),['A','B']),'必须有且仅有A/B两组对照');
  for(const group of groups){
   if(!isObject(group)){errors.push('对照组必须是对象');continue;}
   require(same(group.members,group.id==='A'?['O1','O2']:['M1','M2']),`${group.id}对照成员错误`);
   require(text(group.plannedFactor)&&texts(group.controls)&&texts(group.confounders)&&texts(group.measures),`${group.id}缺少比较因素、控制变量、混杂或观察指标`);
   require(text(group.inferenceLimit)&&(group.inferenceLimit.includes('不声称')||group.inferenceLimit.includes('不能')),`${group.id}必须明确推断边界，不能声称因果`);
   if(group.id==='B')for(const id of ['M1','M2']){
    const s=doc.samples.find(s=>s?.id===id),d=group.disclosures?.[id];
    require(!!s&&Array.isArray(s.stages)&&isObject(d)&&same(d.stageRibbons,s.stages.map(t=>t?.candidateRibbons))&&d.total===s.candidateTotalRibbons&&d.total===36&&d.transitions===s.stageCount-1,`B组${id}必须如实披露36总条数、每幕规模和切幕数`);
   }
   if(group.id==='B')require(text(group.disclosures?.perStageScaleChange),'B组缺少每幕规模变化披露');
  }
 }
 // 设计JSON不能夹带坐标、运行局面或正式奖励写入配置。
 const forbidden=new Set(['coordinates','ribbons','level','x','y','length','width','angle','z','removed','available','recordKey','unlockedLevel','bests','rewards']);
 function noRuntime(node,path){if(!isObject(node)&&!Array.isArray(node))return;for(const [key,value] of Object.entries(node)){require(!forbidden.has(key),`${path}.${key}禁止包含坐标、运行局面或正式奖励配置`);noRuntime(value,`${path}.${key}`);}}
 noRuntime(doc,'document');return errors;
}

export function validateReviewMarkdown(doc,markdown){
 const errors=[];
 for(const sample of doc.samples){
  const required=[sample.oneSentenceGoal,...sample.structureGoals,...Object.values(sample.observations),...sample.successCriteria,...sample.stopCriteria,...sample.stages.flatMap(s=>[s.observationFocus,s.structureGoal,s.retentionGate])];
  for(const value of required)if(!markdown.includes(value))errors.push(`${sample.id}可审阅清单缺少JSON正文：${value}`);
 }
 for(const group of doc.comparisonGroups)for(const value of [group.plannedFactor,group.inferenceLimit,...group.controls,...group.confounders,...group.measures])if(!markdown.includes(value))errors.push(`${group.id}可审阅清单缺少对照说明：${value}`);
 return errors;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const doc=JSON.parse(readFileSync('docs/commercial-v1/samples-v1.json','utf8')),errors=validateSamplesDocument(doc);
 if(!errors.length)errors.push(...validateReviewMarkdown(doc,readFileSync('docs/commercial-v1/samples-v1.md','utf8')));
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
 else console.log('P1-10设计校验通过：12个独立样板，2/3/3/2/2分类；23幕/333条均为候选预算；一句话目标、四项观察、逐幕重点和A/B边界完整；不是运行时配置。');
}
