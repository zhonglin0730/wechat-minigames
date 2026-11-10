import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {analyzeA3,parseCSV,csvText,jsonRows} from '../scripts/analyze-a3.mjs';
import {A3Recorder,participantFrom} from '../scripts/a3-recorder.mjs';
import {instrumentIndex} from '../scripts/freeze-a3.mjs';

const s=(challengeId='challenge-1',screen='playing',extra={})=>({challengeId,screen,level:1,removed:[],available:['a','b','c'],ribbons:[{id:'a',color:0},{id:'b',color:0},{id:'c',color:0}],blockers:[],elapsedMs:0,
  mistakes:{errors:0},feedback:{},mainTray:{tray:[],capacity:7,packed:0},snapshotDiagnostic:{restored:false},viewport:{unit:1},controls:[],storageSaved:true,...extra});
const row=(id,event,at,extra={})=>({data_kind:'natural',participant_id:id,build_sha:'sha',level:1,attempt_id:`${id}-L01-A01`,event,at_ms:at,...extra});

describe('A3 记录与分析',()=>{
 it('URL 默认关闭，编号校验',()=>{expect(participantFrom('')).toBe(null);expect(participantFrom('?a3=P01')).toBe('P01');expect(()=>participantFrom('?a3=<script>')).toThrow();});
 it('冻结入口默认不加载记录器，常规入口与微信依赖图没有记录器',()=>{
   const html=instrumentIndex('<script type="module" crossorigin src="./assets/index-1.js"></script>');
   expect(html).toContain("if(new URLSearchParams(location.search).has('a3'))");
   expect(html).toContain('await import("./assets/index-1.js")');
   for(const file of ['src/platform/web/index.ts','src/platform/wechat/index.ts','src/render/product.ts'])expect(readFileSync(file,'utf8')).not.toMatch(/a3-recorder|bootA3/);
   expect(()=>instrumentIndex('no entry')).toThrow();
 });
 it('恢复沿原尝试，重来新编号，触点/误卷/空点/撤回/奖励/超时不丢失',()=>{
   let now=1000;const r=new A3Recorder('P01','tool','sha',undefined,()=>now);const initial=s();r.observe(initial);
   now=1100;r.down(initial,{x:10,y:20});r.up(s('challenge-1','playing',{removed:['a']}),{x:10,y:20});
   r.down(initial,{x:3,y:4});r.up(s('challenge-1','playing',{mistakes:{errors:1},feedback:{shaken:'b'}}),{x:3,y:4});
   r.down(initial,{x:0,y:0});r.up(initial,{x:0,y:0});
   r.observe(s('challenge-1','deadlock'));r.observe(s('challenge-1','playing'));
   const restore=new A3Recorder('P01','tool','sha',structuredClone(r.data),()=>++now);
   restore.observe(s('challenge-1','playing',{snapshotDiagnostic:{restored:true}}));
   const aid=restore.current.id;expect(aid).toBe('P01-L01-A01');
   const undo=s('challenge-1','deadlock',{mainTray:{tray:['a'],capacity:7,packed:0,assist:'undo'},controls:[{id:'assist-confirm',x:0,y:0,w:44,h:44}]});
   restore.down(undo,{x:10,y:10});restore.up(initial,{x:10,y:10});
   restore.observe(s('challenge-1','timeout'));
   const restart=s('challenge-1','timeout',{controls:[{id:'restart',x:0,y:0,w:44,h:44}]});
   restore.down(restart,{x:10,y:10});restore.up(s('challenge-2'),{x:10,y:10});
   restore.observe(s('challenge-2','win'));
   const win=s('challenge-2','win',{controls:[{id:'reward-place',x:0,y:0,w:44,h:44}]});
   restore.down(win,{x:10,y:10});restore.up(s('challenge-2','cats'),{x:10,y:10});
   expect(restore.current.id).toBe('P01-L01-A02');
   expect(restore.data.events.filter(e=>e.event==='first_touch')).toHaveLength(1);
   for(const event of ['take','blocked','ineffective','deadlock','resume','undo','timeout','restart','clear','reward'])expect(restore.data.events.some(e=>e.event===event),event).toBe(true);
   const analysis=analyzeA3(jsonRows(restore.data));expect(analysis.attempts).toHaveLength(2);expect(analysis.attempts[0].result).toBe('restart');expect(analysis.attempts[1].result).toBe('clear');
 });
 it('人数分母、干预首尝、重复误解按人去重，未到关不填失败',()=>{
   const input=[row('P01','start',0),row('P01','observation',2,{issue_code:'exit'}),row('P01','observation',3,{issue_code:'exit'}),row('P01','intervention',4,{intervention:'解释出口'}),row('P01','clear',10),row('P02','start',0),row('P02','observation',2,{issue_code:'exit'}),row('P02','exit',10)];
   const a=analyzeA3(input);expect(a.participant_count).toBe(2);expect(a.denominators[0]).toMatchObject({entered:2,unassisted_first:1,intervened_first:1,first_clear_unassisted:0});
   expect(a.denominators[1]).toMatchObject({entered:0,not_entered:2});expect(a.repeated[0]).toMatchObject({people_count:2,suggest_a4:true,status:'建议进 A4'});expect(a.interventions).toHaveLength(1);
 });
 it('示例 CSV 跑通，示例不作结论；CSV 支持中文、BOM、逗号、换行及引号',()=>{
   const a=analyzeA3(parseCSV(readFileSync('docs/playtest/examples/a3-example.csv','utf8')));expect(a.data_kind).toBe('example');expect(a.participant_count).toBe(2);expect(a.natural_participant_count).toBe(0);expect(a.repeated[0].people_count).toBe(2);expect(a.repeated[0].suggest_a4).toBe(false);expect(a.repeated[0].status).toContain('不作 A4 结论');
   const values=[row('P01','start',0,{observation:'纸卷，"没动"\n然后再点'})];expect(parseCSV(csvText(Object.keys(values[0]),values))[0].observation).toBe(values[0].observation);
 });
 it('拒绝混样、跨版本、跨关、缺失 start、非法时间与重复事件冲突',()=>{
   const start=row('P01','start',0);expect(()=>analyzeA3([start,row('P02','start',0,{data_kind:'example'})])).toThrow(/分开/);
   expect(()=>analyzeA3([start,row('P02','start',0,{build_sha:'other'})])).toThrow(/版本/);
   expect(()=>analyzeA3([start,row('P01','clear',2,{level:2})])).toThrow(/跨关/);
   expect(()=>analyzeA3([row('P01','clear',2)])).toThrow(/start/);
   expect(()=>analyzeA3([row('P01','start','')])).toThrow(/毫秒/);
   expect(()=>analyzeA3([{...start,event_id:'1'},{...start,event_id:'1',at_ms:1}])).toThrow(/冲突/);
 });
 it('多次导出同一事件只计一次；上一关干预会标记后续首尝',()=>{
   const start={...row('P01','start',0),event_id:'1'},clear=row('P01','clear',4);
   const a=analyzeA3([start,start,row('P01','intervention',2,{intervention:'讲解凑三'}),clear,row('P01','start',5,{level:2,attempt_id:'P01-L02-A01'}),row('P01','clear',9,{level:2,attempt_id:'P01-L02-A01'})]);
   expect(a.attempts).toHaveLength(2);expect(a.denominators[1].intervened_first).toBe(1);
 });
 it('关后讲解不反向污染已完成首尝，仍单列并标记后续关',()=>{
   const a=analyzeA3([row('P01','start',0),row('P01','clear',10),row('P01','intervention',12,{intervention:'通关后解释凑三'}),row('P01','exit',15),row('P01','start',20,{level:2,attempt_id:'P01-L02-A01'}),row('P01','clear',30,{level:2,attempt_id:'P01-L02-A01'})]);
   expect(a.denominators[0].first_clear_unassisted).toBe(1);expect(a.attempts[0].elapsed_wall_ms).toBe(10);expect(a.interventions).toHaveLength(1);expect(a.denominators[1].intervened_first).toBe(1);
 });
});
