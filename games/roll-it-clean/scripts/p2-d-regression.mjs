import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sha256} from './p1-17-evidence.mjs';

/** 旧专项原文件不改；执行副本只改P1-09之后失效的输入采样和Chrome后台策略。 */
export function adaptP1Inputs(project,mirror){
 return ['04','06','07'].map(id=>{
  const script=`scripts/verify-p1-${id}.mjs`,source=readFileSync(join(project,script),'utf8');
  const originalPoint=source.split('\n').find(line=>line.includes('function point(s,id)'));
  assert(originalPoint,'旧专项输入helper不再匹配，请重新核对');
  const result=id==='04'?'p':'{x:s.layout.boardX+p.x*s.layout.boardScale,y:s.layout.boardY+p.y*s.layout.boardScale}';
  const point=` function point(s,id){const p=visibleEndPoint(s.ribbons,new Set(s.removed),id),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);assert(hit?.confirmed&&hit.ribbon.id===id,'当前卷端须可归属');return ${result};}`;
  const originalImport='const {paperPoint,pickRibbon}=',imported='const {paperPoint,pickRibbon,visibleEndPoint}=';
  const originalChrome="args:['--no-sandbox']",chrome="args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']";
  assert(source.includes(originalImport)&&source.includes(originalChrome),'旧专项环境入口不再匹配');
  const adapted=source.replace(originalPoint,point).replace(originalImport,imported).replace(originalChrome,chrome);
  assert.equal(adapted.replace(point,originalPoint).replace(imported,originalImport).replace(chrome,originalChrome),source,'输入/Chrome之外不得改动旧专项');
  writeFileSync(join(mirror,script),adapted);
  return {script,originalSHA256:sha256(Buffer.from(source)),executedSHA256:sha256(Buffer.from(adapted)),originalPoint,executedPoint:point,
   originalAssertionsUnchanged:true,timeoutLimitsUnchanged:true,policy:'原专项文件及业务断言原字节保留；临时执行副本仅将任意纸面采样改为P1-09可归属卷端，并禁Chrome后台降频。'};
 });
}
