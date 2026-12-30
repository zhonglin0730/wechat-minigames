import {readFileSync} from 'node:fs';
import {reportRetention} from '../src/platform/retention.ts';

const files=process.argv.slice(2);
if(!files.length)throw Error('请指定本地统计快照，例如 node scripts/retention-report.mjs sample.json');
const samples=[];
for(const file of files){
  const data=JSON.parse(readFileSync(file==='-'?0:file,'utf8').replace(/^\uFEFF/,''));
  // play-weeks 的单档回放还包含日程和走法，汇总时只取统计快照。
  for(const item of Array.isArray(data)?data:[data])samples.push(item.sample??item);
}
console.log(JSON.stringify(reportRetention(samples),null,2));
