import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const columns=['data_kind','participant_id','device','browser','build_sha','level','attempt_id','event','at_ms','x','y','ribbon_id','scene','issue_code','observation','intervention','first_bundle','exit_obstacle','color_plan','continuous_clear','exit_reason','reward_destination','next_round_started','recording_consent'];
const events=new Set(['session','start','resume','first_touch','take','blocked','ineffective','control','cancel','undo','expand','shuffle','deadlock','restart','exit','pagehide','pause','timeout','clear','reward','export','observation','intervention','end']);
export function parseCSV(text){
  text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||!cell)quoted=!quoted;else throw Error('CSV 引号位置错误');}
    else if(c===','&&!quoted){row.push(cell);cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quoted)throw Error('CSV 引号未闭合');if(cell||row.length){row.push(cell);if(row.some(Boolean))rows.push(row);}
  const header=rows.shift();if(!header||new Set(header).size!==header.length)throw Error('CSV 表头缺失或重复');
  for(const name of ['data_kind','participant_id','level','attempt_id','event','at_ms'])if(!header.includes(name))throw Error(`CSV 缺少 ${name}`);
  return rows.map((r,i)=>{if(r.length!==header.length)throw Error(`CSV 第 ${i+2} 行列数不符`);return Object.fromEntries(header.map((h,j)=>[h,r[j]]));});
}
export const csvText=(headers,rows)=>'\uFEFF'+[headers,...rows.map(row=>headers.map(k=>typeof row[k]==='object'?JSON.stringify(row[k]):row[k]??''))].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
export function jsonRows(data){
  if(data.schema!=='a3-v1'||!Array.isArray(data.events))throw Error('不是 A3 导出 JSON');
  return data.events.map(row=>{if(row.participant_id!==data.participant_id||row.data_kind!==data.data_kind||row.build_sha!==data.build_sha)throw Error('JSON 记录身份不一致');return row;});
}
export function analyzeA3(input){
  const seen=new Map(),rows=[];
  for(const raw of input){
    if(!/^[A-Za-z0-9_-]{1,32}$/.test(raw.participant_id??''))throw Error('参与者编号无效');
    if(!['natural','example','tool'].includes(raw.data_kind))throw Error('必须标记 natural / example / tool');
    if(!events.has(raw.event))throw Error(`未知事件 ${raw.event}`);
    if(raw.at_ms===''||!Number.isFinite(Number(raw.at_ms))||Number(raw.at_ms)<0)throw Error('at_ms 必须是非负毫秒数');
    const r={...raw,at_ms:Number(raw.at_ms),level:raw.level===''?null:Number(raw.level)};
    if(['session','end','export','pagehide'].includes(r.event)&&r.level===null){if(r.attempt_id)throw Error('整场记录不填尝试编号');}
    else if(!Number.isInteger(r.level)||r.level<1||r.level>8||!r.attempt_id)throw Error('关号须为 1—8 且必须填写尝试编号');
    const key=raw.event_id?`${raw.participant_id}:${raw.event_id}`:JSON.stringify(raw);
    if(seen.has(key)){if(JSON.stringify(seen.get(key))!==JSON.stringify(raw))throw Error('同一事件编号内容冲突');continue;}
    seen.set(key,raw);rows.push(r);
  }
  const kinds=[...new Set(rows.map(r=>r.data_kind))];if(kinds.length!==1)throw Error('示例、工具与真人数据必须分开分析');
  const kind=kinds[0],ids=[...new Set(rows.map(r=>r.participant_id))].sort();
  const builds=[...new Set(rows.map(r=>r.build_sha).filter(Boolean))];if(builds.length>1)throw Error('不同冻结版本必须分开分析');
  const attempts=new Map();
  for(const r of rows.filter(r=>r.attempt_id)){
    const key=`${r.participant_id}/${r.attempt_id}`;
    if(!attempts.has(key))attempts.set(key,[]);
    const a=attempts.get(key);if(a.length&&a[0].level!==r.level)throw Error('同一尝试跨关');a.push(r);
  }
  const interventionRows=rows.filter(r=>r.event==='intervention'||r.intervention);
  const attemptList=[...attempts.values()].map(a=>{
    a.sort((x,y)=>x.at_ms-y.at_ms);const start=a.filter(r=>r.event==='start');
    if(start.length!==1)throw Error(`${a[0].attempt_id} 需要且只能有一条 start（JSON 已有时手工不再补）`);
    if(a[0].at_ms<start[0].at_ms)throw Error('观察时间早于尝试开始');
    const terminals=a.filter(r=>['clear','restart','timeout','exit'].includes(r.event));
    // 通关后询问或回首页不能反向污染已经完成的首尝；此前讲解仍影响后续关。
    const last=a.find(r=>r.event==='clear')??terminals.at(-1),touch=a.find(r=>r.event==='first_touch');
    const contaminated=interventionRows.some(r=>r.participant_id===a[0].participant_id&&r.at_ms<=(last?.at_ms??a.at(-1).at_ms));
    const gameTimes=a.map(r=>r.scene?.elapsed_ms).filter(t=>typeof t==='number'&&Number.isFinite(t));
    return {participant_id:a[0].participant_id,level:a[0].level,attempt_id:a[0].attempt_id,start_ms:start[0].at_ms,
      first_touch_ms:touch?touch.at_ms-start[0].at_ms:null,elapsed_wall_ms:(last?.at_ms??a.at(-1).at_ms)-start[0].at_ms,
      result:a.some(r=>r.event==='clear')?'clear':last?.event??'open',intervened:contaminated,game_elapsed_ms:gameTimes.length?Math.max(...gameTimes):null,
      take:a.filter(r=>r.event==='take').length,blocked:a.filter(r=>r.event==='blocked').length,ineffective:a.filter(r=>r.event==='ineffective').length,
      undo:a.filter(r=>r.event==='undo').length,expand:a.filter(r=>r.event==='expand').length,shuffle:a.filter(r=>r.event==='shuffle').length,
      deadlock:a.filter(r=>r.event==='deadlock').length,resume:a.filter(r=>r.event==='resume').length,
      restart:a.filter(r=>r.event==='restart').length,exit:a.filter(r=>r.event==='exit').length,timeout:a.filter(r=>r.event==='timeout').length,
      timeline:a};
  }).sort((a,b)=>a.participant_id.localeCompare(b.participant_id)||a.level-b.level||a.start_ms-b.start_ms);
  const personLevels=ids.flatMap(id=>Array.from({length:8},(_,i)=>{
    const a=attemptList.filter(a=>a.participant_id===id&&a.level===i+1),e=a.flatMap(a=>a.timeline),first=a[0];
    return {participant_id:id,level:i+1,entered:!!a.length,attempts:a.length,first_attempt:first?.attempt_id??'',
      first_result:first?.result??'not_entered',first_intervened:first?.intervened??false,first_touch_ms:first?.first_touch_ms??null,
      first_elapsed_wall_ms:first?.elapsed_wall_ms??null,first_game_elapsed_ms:first?.game_elapsed_ms??null,
      total_elapsed_wall_ms:a.length?a.reduce((n,a)=>n+a.elapsed_wall_ms,0):null,
      total_game_elapsed_ms:a.length&&a.every(a=>a.game_elapsed_ms!==null)?a.reduce((n,a)=>n+a.game_elapsed_ms,0):null,
      cleared:a.some(a=>a.result==='clear'),blocked:a.reduce((n,a)=>n+a.blocked,0),ineffective:a.reduce((n,a)=>n+a.ineffective,0),
      ...Object.fromEntries(['undo','expand','shuffle','deadlock','resume','restart','exit','timeout'].map(k=>[k,a.reduce((n,a)=>n+a[k],0)])),
      first_bundle:e.filter(r=>r.first_bundle).map(r=>r.first_bundle),exit_obstacle:e.filter(r=>r.exit_obstacle).map(r=>r.exit_obstacle),
      color_plan:e.filter(r=>r.color_plan).map(r=>r.color_plan),continuous_clear:e.filter(r=>r.continuous_clear).map(r=>r.continuous_clear),
      reward_destination:e.filter(r=>r.reward_destination).map(r=>r.reward_destination),exit_reason:e.filter(r=>r.exit_reason).map(r=>r.exit_reason)};
  }));
  const denominators=Array.from({length:8},(_,i)=>{
    const p=personLevels.filter(p=>p.level===i+1),entered=p.filter(p=>p.entered);
    return {level:i+1,registered:ids.length,entered:entered.length,not_entered:ids.length-entered.length,
      unassisted_first:entered.filter(p=>!p.first_intervened).length,intervened_first:entered.filter(p=>p.first_intervened).length,
      first_clear_unassisted:entered.filter(p=>!p.first_intervened&&p.first_result==='clear').length,
      cleared_people:entered.filter(p=>p.cleared).length};
  });
  const problems=rows.filter(r=>r.issue_code).map(r=>({participant_id:r.participant_id,level:r.level,attempt_id:r.attempt_id,
    issue_code:r.issue_code,at_ms:r.at_ms,x:r.x??null,y:r.y??null,ribbon_id:r.ribbon_id??'',scene:r.scene??'',
    observation:r.observation??'',intervention:r.intervention??''}));
  const repeated=[...new Set(problems.map(p=>p.issue_code))].map(code=>{
    const evidence=problems.filter(p=>p.issue_code===code),people=[...new Set(evidence.map(p=>p.participant_id))];
    return {issue_code:code,people,people_count:people.length,threshold_met:people.length>=2,suggest_a4:kind==='natural'&&people.length>=2,
      status:people.length>=2?(kind==='natural'?'建议进 A4':`${kind==='example'?'示例':'工具'}数据演示，不作 A4 结论`):'继续观察',evidence};
  });
  return {data_kind:kind,build_sha:builds[0]??'',warning:kind==='natural'?'仅用于小轮找问题，不推断总体首尝率或留存':'非真人样本，禁止用于真人结论',
    participants:ids,participant_count:ids.length,natural_participant_count:kind==='natural'?ids.length:0,registrations:rows.filter(r=>r.event==='session'),denominators,person_levels:personLevels,attempts:attemptList,problems,
    interventions:interventionRows,repeated,next_round:rows.filter(r=>r.next_round_started).map(r=>({participant_id:r.participant_id,at_ms:r.at_ms,started:r.next_round_started,observation:r.observation}))};
}
export async function writeAnalysis(result,out){
  await mkdir(out,{recursive:true});
  await writeFile(`${out}/analysis.json`,JSON.stringify(result,null,2));
  await writeFile(`${out}/person-levels.csv`,csvText(Object.keys(result.person_levels[0]??{participant_id:'',level:''}),result.person_levels));
  await writeFile(`${out}/denominators.csv`,csvText(Object.keys(result.denominators[0]),result.denominators));
  await writeFile(`${out}/interventions.csv`,csvText(columns,result.interventions));
  await writeFile(`${out}/problems.csv`,csvText(['participant_id','level','attempt_id','issue_code','at_ms','x','y','ribbon_id','scene','observation','intervention'],result.problems.slice().sort((a,b)=>a.level-b.level||a.at_ms-b.at_ms)));
  const lines=[`# A3 分析（${{natural:'真人记录',example:'示例数据',tool:'工具冒烟'}[result.data_kind]}）`,'',result.warning,'',
    `${result.data_kind==='natural'?`登记 ${result.participant_count} 人`:`包含 ${result.participant_count} 个${result.data_kind==='tool'?'工具':'示例'}编号，真人样本 0`}；版本 ${result.build_sha||'未填，需补核'}。时间为墙钟，含暂停与工具等待；玩法用时另查 scene.elapsed_ms。`, '',
    '|关|登记人数|到达|未到达|无干预首尝|受干预首尝|无干预首尝通关|最终通关人数|','|---|---|---|---|---|---|---|---|',
    ...result.denominators.map(d=>`|${d.level}|${d.registered}|${d.entered}|${d.not_entered}|${d.unassisted_first}|${d.intervened_first}|${d.first_clear_unassisted}|${d.cleared_people}|`),'',
    '逐人逐关见 person-levels.csv；尝试完整事件链、问题触点与局面、提示原话见 analysis.json；主持干预另见 interventions.csv。','',
    ...result.repeated.map(r=>`- ${r.issue_code}：${r.people.join('、')}（${r.people_count} 人），${r.status}。`), '',
    '未记录的理解项保持未知；通关和系统误卷不替代理解判断。主动续玩只采用主持记录的实际启动行为。'];
  await writeFile(`${out}/summary.md`,lines.join('\n')+'\n');
}
async function main(){
  const args=process.argv.slice(2),input=[];let out;
  for(let i=0;i<args.length;i+=2){const key=args[i],value=args[i+1];if(!value)throw Error('用法：node scripts/analyze-a3.mjs --csv 记录.csv [--json 导出.json] --out 输出目录');
    if(key==='--csv')input.push(...parseCSV(await readFile(value,'utf8')));
    else if(key==='--json')input.push(...jsonRows(JSON.parse(await readFile(value,'utf8'))));
    else if(key==='--out')out=value;else throw Error(`未知参数 ${key}`);
  }
  if(!out||!input.length)throw Error('必须提供非空输入和 --out');
  const result=analyzeA3(input);
  if(result.data_kind==='example'&&!/(^|[\\/])(examples?|fixtures?)([\\/]|$)/.test(out))throw Error('示例数据只能输出到 examples / fixtures 目录');
  if(result.data_kind==='tool'&&!/(^|[\\/])smoke([\\/]|$)/.test(out))throw Error('工具冒烟只能输出到 smoke 目录');
  await writeAnalysis(result,out);console.log(`${result.data_kind}：${result.participant_count} 个编号，${result.attempts.length} 次尝试，真人样本 ${result.natural_participant_count}；${out}`);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
