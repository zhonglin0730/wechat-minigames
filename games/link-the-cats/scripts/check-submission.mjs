import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {lastStop,stationCount} from '../src/core/itinerary.ts';
import {wechatConfig,submissionDraft} from './wechat-config.mjs';

const read=file=>readFile(file,'utf8');
const hash=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
const report=JSON.parse(await read('artifacts/review/report.json'));
assert.equal(report.sha256,await hash('dist/game.js'),'Web 版本已变，请重新截图');
assert.deepEqual(report.errors,[]);
assert.deepEqual(report.retry,[390,320,1280]);
const index=await read('assets/promo/README.md');
const files=(await readdir('assets/promo/screens')).filter(s=>s.endsWith('.png')).sort();
assert.equal(files.length,12);
assert.deepEqual(report.screens,files.map(f=>'assets/promo/screens/'+f));
for(const file of files){
  const path='assets/promo/screens/'+file;
  assert.ok(index.includes('(screens/'+file+')'),file+' 尚未登记');
  assert.equal(await hash(path),report.hashes[path],file+' 与截图报告不符');
}
const source=await read('docs/微信提交说明.md');
assert.ok(source.startsWith('# 连个喵喵 ·'),'提审名称不一致');
assert.ok(source.includes(lastStop+' 关')&&source.includes(stationCount+' 站'),'请更新关卡说明');
const config=wechatConfig(process.env);
assert.equal(JSON.parse(await read('dist-wechat/project.config.json')).appid,config.appId,'请按当前环境重新构建');
assert.equal(await read('dist-wechat/WECHAT_SUBMISSION_DRAFT.md'),submissionDraft(source,config),'微信说明与当前配置不符');
console.log({screens:files.length,lastStop,stationCount,preview:config.appId==='touristappid',cloud:!!config.cloudEnv,video:!!config.adUnitId});
