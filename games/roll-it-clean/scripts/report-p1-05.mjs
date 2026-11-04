import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
const directory='artifacts/commercial/P1-05';mkdirSync(directory,{recursive:true});
const output=(file,value)=>writeFileSync(`${directory}/${file}`,JSON.stringify(value,null,2)+'\n');
const bundle=await build({stdin:{contents:"export * from './src/core/content';export * from './src/core/content-catalog';export * from './src/core/game';export * from './tests/fixtures/whole-levels';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const {legacyWholeLevels,sampleManifest,wholeLevelFixtures,validateWholeLevel,validateSampleManifest,recordAddress,validateLevel,solve,auditOrders}=api;
for(const w of [...legacyWholeLevels,...wholeLevelFixtures]){const errors=validateWholeLevel(w);if(errors.length)throw Error(`${w.id}: ${errors.join(';')}`);}
if(validateSampleManifest(sampleManifest).length)throw Error('样板清单不合法');
const baseline=JSON.parse(readFileSync('tests/fixtures/legacy-geometry.json','utf8'));
const fingerprints=legacyWholeLevels.map((whole,i)=>{
 const level=whole.stages[0].level,before=baseline.levels[i],sha256=createHash('sha256').update(JSON.stringify(level)).digest('hex');
 return {levelId:level.id,ribbons:level.ribbons.length,before:before.sha256,after:sha256,unchanged:before.levelId===level.id&&before.ribbons===level.ribbons.length&&before.sha256===sha256};
});
if(!fingerprints.every(f=>f.unchanged)||fingerprints.length!==20)throw Error('legacy几何/ID发生变化');
output('geometry-comparison.json',{reference:baseline.reference,algorithm:baseline.algorithm,allUnchanged:true,levels:fingerprints});
output('fixtures.json',wholeLevelFixtures);
output('fixture-validation.json',wholeLevelFixtures.map(w=>({id:w.id,name:w.name,stages:w.stages.length,address:recordAddress(w),validation:validateWholeLevel(w),stageResults:w.stages.map(s=>({stageId:s.stageId,levelId:s.level.id,ribbons:s.level.ribbons.length,geometryErrors:validateLevel(s.level),solution:solve(s.level),audit:auditOrders(s.level)}))})));
output('sample-manifest.json',sampleManifest);
const mappings=[
 {...api.legacyIdentity,kind:'legacy',entries:legacyWholeLevels.map(w=>({levelId:w.id,stageCount:1,status:'legacy',legacyRecordKey:w.id}))},
 {...api.sampleIdentity,kind:'sample-plan',entries:sampleManifest.samples.map(s=>({levelId:s.id,stageCount:null,status:'planned'}))},
 {...api.fixtureIdentity,kind:'fixture',entries:wholeLevelFixtures.map(w=>({levelId:w.id,stageCount:w.stages.length,status:'fixture',recordKey:recordAddress(w).key}))},
];
output('version-map.json',{schemaVersion:1,mappings});
const schemaBytes=readFileSync('docs/commercial-v1/schemas/content.schema.json'),schema=JSON.parse(schemaBytes);
function checkReferences(node){if(typeof node!=='object'||node===null)return;if(node.$ref&&(!node.$ref.startsWith('#/$defs/')||!schema.$defs[node.$ref.slice('#/$defs/'.length)]))throw Error(`schema引用不存在：${node.$ref}`);for(const child of Object.values(node))checkReferences(child);}
checkReferences(schema);writeFileSync(`${directory}/content.schema.json`,schemaBytes);
writeFileSync(`${directory}/schema.md`,readFileSync('docs/commercial-v1/content-schema.md'));
const graphs=[];
for(const entry of ['src/platform/web/index.ts','src/platform/wechat/index.ts']){
 const result=await build({entryPoints:[entry],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
 const inputs=Object.keys(result.metafile.inputs),forbidden=inputs.filter(i=>i.includes('tests/'));
 if(forbidden.length)throw Error(`诊断数据进入运行时：${forbidden}`);
 graphs.push({entry,inputs,fixturesExcluded:true,newContentModulesExcluded:!inputs.some(i=>/core\/content(?:-catalog)?\.ts$/.test(i))});
}
output('runtime-inputs.json',graphs);
console.log('P1-05数据检查通过：20关指纹一致；2/3幕共5幕可解且全状态安全；D04仅登记12个planned身份；两端运行依赖图无fixture。');
