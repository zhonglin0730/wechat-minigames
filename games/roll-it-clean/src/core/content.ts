import { PAPER_COLOR_COUNT,solve,validateLevel,type Level,type Ribbon } from './game';
import { frame } from './geometry';
import { contentVersion as singleVersion } from './snapshot';

export interface ContentIdentity {contentVersion:string;rulesVersion:string;progressSlot:string;}
export interface Stage {stageId:string;level:Level;}
export interface WholeLevel extends ContentIdentity {
 schemaVersion:1;id:string;name:string;stages:Stage[];contentSet:string[];rulesPolicy?:'tutorial-protected';
}
/** 整关显式选规则，不从幕内几何号或抽样进度推断教学保护。 */
export function wholeRuleLevel(whole:WholeLevel){return whole.rulesPolicy==='tutorial-protected'?1:4;}
export const legacyIdentity:ContentIdentity={contentVersion:'legacy-single-v1',rulesVersion:'single-v1',progressSlot:'roll-it-clean:save:v3'};
export const mainIdentity:ContentIdentity={contentVersion:'commercial-main-v1.1',rulesVersion:'whole-v1.1',progressSlot:'roll-it-clean:save:main:v1.1'};
export const sampleIdentity:ContentIdentity={contentVersion:'commercial-samples-v1.1',rulesVersion:'whole-v1.1',progressSlot:'roll-it-clean:save:samples:v1.1'};
export const fixtureIdentity:ContentIdentity={contentVersion:'fixture-p1-05-v1',rulesVersion:'whole-v1.1',progressSlot:'roll-it-clean:save:fixtures:p1-05'};

/** 实际布局集合：忽略纸带命名/颜色/数组顺序及幕顺序、重复幕；不代表成绩或进度。 */
export function contentSet(stages:readonly Stage[]):string[] {
 const layouts=stages.map(({level})=>JSON.stringify(level.ribbons.map(r=>{
  const f=frame(r);return [f.x,f.y,f.angle,r.length,r.width,r.from,r.z];
 }).map(r=>JSON.stringify(r)).sort()));
 // 保留完整规范串，避免用短哈希把不同布局误判为同一集合。
 return [...new Set(layouts)].sort();
}
export function canonicalContentIdentity(stages:readonly Stage[]):string {return JSON.stringify(contentSet(stages));}
export function defineWholeLevel(identity:ContentIdentity,id:string,name:string,stages:Stage[]):WholeLevel {
 return {...identity,schemaVersion:1,id,name,stages,contentSet:contentSet(stages)};
}
/** 成绩是“档位+有序内容版本”的地址；不使用显示名，也不写入旧数字关号bests。 */
export function recordAddress(level:WholeLevel){return {progressSlot:level.progressSlot,key:JSON.stringify([
 level.schemaVersion,level.rulesVersion,level.contentVersion,level.id,
 level.stages.map(s=>[s.stageId,s.level.id,singleVersion(s.level)]),
 ...(level.rulesPolicy?[level.rulesPolicy]:[]),
 ])};}
/** 相同对象或相同ribbonId可跨幕复用；归属必须同时带整关、幕和纸带ID。 */
export function ribbonAddress(level:WholeLevel,stageId:string,ribbonId:string){
 const stage=level.stages.find(s=>s.stageId===stageId);
 if(!stage?.level.ribbons.some(r=>r.id===ribbonId))return undefined;
 return {...recordAddress(level),levelId:level.id,stageId,ribbonId};
}
const object=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
function identityErrors(row:Record<string,unknown>):string[]{
 const errors=['contentVersion','rulesVersion','progressSlot'].filter(k=>!text(row[k])).map(k=>`缺少${k}`);
 if(row.progressSlot===legacyIdentity.progressSlot&&(row.contentVersion!==legacyIdentity.contentVersion||row.rulesVersion!==legacyIdentity.rulesVersion))errors.push('新内容不得使用legacy进度档');
 return errors;
}
function ribbonShape(r:unknown):r is Ribbon {return object(r)&&text(r.id)&&[r.x,r.y,r.length,r.width,r.z].every(v=>typeof v==='number'&&Number.isFinite(v))&&(r.angle===undefined||typeof r.angle==='number'&&Number.isFinite(r.angle))&&(r.axis==='h'||r.axis==='v')&&(r.from==='start'||r.from==='end')&&typeof r.color==='number'&&Number.isInteger(r.color)&&r.color>=0&&r.color<PAPER_COLOR_COUNT;}
/** JSON载入边界一次校验结构、幕内归属、现有几何和求解；不接入运行时切幕。 */
export function validateWholeLevel(value:unknown):string[] {
 if(!object(value))return ['整关必须是对象'];
 const errors=identityErrors(value);
 if(value.rulesPolicy!==undefined&&value.rulesPolicy!=='tutorial-protected')errors.push('未知整关rulesPolicy');
 if(value.schemaVersion!==1)errors.push('不支持的整关schemaVersion');
 if(!text(value.id)||!text(value.name))errors.push('缺少整关id/name');
 if(!Array.isArray(value.stages)||value.stages.length<1||value.stages.length>3)return [...errors,'stages必须包含1至3幕真实坐标'];
 const ids=new Set<string>();let shaped=true;
 for(const [index,s] of value.stages.entries()){
  const path=`stages[${index}]`;
  if(!object(s)||!text(s.stageId)){errors.push(`${path}缺少stageId`);shaped=false;continue;}
  if(ids.has(s.stageId))errors.push(`${path}重复stageId: ${s.stageId}`);ids.add(s.stageId);
  if(!object(s.level)||!Number.isSafeInteger(s.level.id)||Number(s.level.id)<1||!Array.isArray(s.level.ribbons)||!s.level.ribbons.length||!s.level.ribbons.every(ribbonShape)){errors.push(`${path}/${s.stageId}缺少有效Level/ribbons`);shaped=false;continue;}
  const level=s.level as Level,geometry=validateLevel(level);
  errors.push(...geometry.map(e=>`${path}/${s.stageId}: ${e}`));
  if(!geometry.length&&!solve(level))errors.push(`${path}/${s.stageId}: 无法清空`);
 }
 if(shaped&&JSON.stringify(value.contentSet)!==JSON.stringify(contentSet(value.stages as Stage[])))errors.push('contentSet与实际布局集合不符');
 return errors;
}

export type SampleCategory='tutorial'|'regular'|'midlate'|'challenge'|'calm';
export interface SamplePlan {id:string;sourceProgress:number;category:SampleCategory;status:'planned';}
export interface SampleManifest extends ContentIdentity {schemaVersion:1;samples:SamplePlan[];}
export function validateSampleManifest(value:unknown):string[] {
 if(!object(value))return ['样板清单必须是对象'];
 const errors=identityErrors(value);
 if(value.schemaVersion!==1)errors.push('不支持的清单schemaVersion');
 if((Object.keys(sampleIdentity) as (keyof ContentIdentity)[]).some(k=>value[k]!==sampleIdentity[k]))errors.push('样板清单版本/进度档不匹配');
 if(!Array.isArray(value.samples)||value.samples.length!==12)return [...errors,'必须登记12个待制作样板'];
 const ids=new Set(),slots=new Set(),categories=['tutorial','regular','midlate','challenge','calm'];
 for(const [i,s] of value.samples.entries()){
  if(!object(s)||!text(s.id)||!Number.isSafeInteger(s.sourceProgress)||Number(s.sourceProgress)<1||Number(s.sourceProgress)>120||!categories.includes(String(s.category))||s.status!=='planned'){errors.push(`samples[${i}]不是有效待制作清单项`);continue;}
  if(ids.has(s.id)||slots.has(s.sourceProgress))errors.push(`samples[${i}]重复样板id/进度档`);ids.add(s.id);slots.add(s.sourceProgress);
 }
 return errors;
}
