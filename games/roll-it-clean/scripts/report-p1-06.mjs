import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
const directory='artifacts/commercial/P1-06';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const output=(file,data)=>writeFileSync(`${directory}/${file}`,JSON.stringify(data,null,2)+'\n');
const bundled=await build({stdin:{contents:"export * from './src/core/levels';export * from './src/diagnostics/whole-fixtures';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {levels,wholeLevelFixtures}=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const baseline=read('tests/fixtures/legacy-geometry.json');
const geometry=levels.map((l,i)=>{const hash=createHash('sha256').update(JSON.stringify(l)).digest('hex');return {levelId:l.id,before:baseline.levels[i].sha256,after:hash,unchanged:hash===baseline.levels[i].sha256};});
if(geometry.length!==20||!geometry.every(l=>l.unchanged))throw Error('旧20关定义发生变化');
const oldFixtures=read('artifacts/commercial/P1-05/fixtures.json');
if(!isDeepStrictEqual(oldFixtures,wholeLevelFixtures))throw Error('P1-05的fixture定义发生变化');
output('geometry-comparison.json',{reference:'bcf87b3，沿用9a44be7冻结指纹',allUnchanged:true,fixtureDefinitionsUnchanged:true,levels:geometry});
const graphs=[];
for(const entry of ['src/platform/web/index.ts','src/platform/wechat/index.ts']){
 const result=await build({entryPoints:[entry],bundle:true,write:false,metafile:true,platform:'neutral',format:'iife'}),inputs=Object.keys(result.metafile.inputs);
 if(inputs.some(i=>i.includes('tests/'))||entry.includes('wechat')&&inputs.some(i=>i.includes('diagnostics/')))throw Error('fixture或测试代码进入微信/运行包边界');
 graphs.push({entry,inputs,fixturePresent:inputs.some(i=>i.includes('diagnostics/whole-fixtures.ts')),testsExcluded:true});
}
output('runtime-inputs.json',graphs);
const before=read(`${directory}/package-before.json`),after=read('artifacts/clay-package.json');
output('package-diff.json',{before,after,mainDeltaBytes:after.mainBytes-before.mainBytes,gameJSBytes:statSync('dist-wechat/game.js').size,remainingMainBudget:after.budget-after.mainBytes,fixtureInWechat:false,webFixtureChunks:readdirSync('dist/assets').filter(f=>f.startsWith('whole-fixtures-')).map(file=>({file,bytes:statSync(`dist/assets/${file}`).size}))});
const browser=read(`${directory}/stage-state-log.json`);
if(browser.source!=='build-preview'||browser.pageErrors.length||browser.video.bytes>=2_000_000)throw Error('构建产物专项验证未完成或视频超限');
for(const r of browser.runs.filter(r=>r.fixture)){if(r.transitions.some(t=>t.changed.length)||r.final.score!==(r.fixture===2?4500:7800)||!r.legacyUnchanged)throw Error('切幕状态/计分/旧档隔离失败');}
console.log(`P1-06证据复核通过：20关/两份fixture未改；微信无fixture；主包${after.mainBytes}（+${after.mainBytes-before.mainBytes}）；构建Web实触及小于2MB录像通过。`);
