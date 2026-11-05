import assert from 'node:assert/strict';
import {build} from 'esbuild';

export async function runtime(){
 const modules=['core/account','core/progress','core/continue-ledger','core/daily','core/recruitment','core/levels','core/snapshot','core/content','core/permanent-rewards','core/scene-display','cloud/identity','cloud/contract','cloud/fake-cloud','cloud/session','platform/progress','render/product','render/hit','render/layout'];
 const result=await build({stdin:{contents:modules.map(name=>`export * from './src/${name}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
 return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}
export const copy=value=>structuredClone(value);
export function memory(seed){
 let value=seed===undefined?undefined:copy(seed),allow=true,writes=0;
 return {storage:{read:()=>value===undefined?undefined:copy(value),write(next){if(!allow)throw Error('fixture-write-rejected');value=copy(next);writes++;}},
  inspect:()=>({value:value===undefined?undefined:copy(value),writes}),allow(next){allow=next;}};
}
export function boot(m,progress,onSave){
 let durable=copy(progress),now=0;
 const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:20})},{get(target,key){return key in target?target[key]:noop;}});
 const app=m.createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:copy(progress),save(next){if(onSave&&!onSave(next))return false;durable=copy(next);return true;},random:()=>0,now:()=>now,serverDay:()=>'2026-11-06',serverAccept:()=>({accepted:false}),sound:{enabled:false,unlock:noop,play:noop}});
 app.resize(390,844,8,8);
 function tick(){now+=500;app.draw(now);}
 function tap(id){const s=app.state(),p=m.visibleEndPoint(s.ribbons,new Set(s.removed),id),q=m.boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function clear(){const n=app.state().ribbons.length;for(let i=0;i<n;i++)tap(app.state().available[0]);assert.equal(app.state().removed.length,n);tick();assert.equal(app.state().screen,'win');}
 function blocked(){const s=app.state(),b=s.blockers.find(b=>b.by.length&&!s.removed.includes(b.id));assert(b);tap(b.id);tick();}
 return {app,tap,tick,clear,blocked,durable:()=>copy(durable)};
}
export function progressFixture(m,phase='granted'){
 const initial=m.parseProgress({version:3,bests:Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,100])),currentLevel:11,unlockedLevel:11,tutorialDone:true},undefined,undefined,20);
 const t=boot(m,initial);t.app.activate('start');t.app.activate('understood');t.clear();t.app.activate('next');
 t.tap(t.app.state().available[0]);t.app.useHint();
 if(phase!=='playing')for(let i=0;i<3;i++)t.blocked();
 if(phase==='pending')assert(t.app.requestContinue('tutorial')?.saved);
 if(phase==='granted')t.app.activate('free-continue');
 const p=t.durable();assert(!m.validateLocalProgress(p).loadIssue);return p;
}
export function device(m,cloud,initial,store=memory()){
 return {store,session:m.createCloudSaveSession(m.LOCAL_DEVELOPMENT_ACCOUNT,store.storage,cloud,initial)};
}
export async function conflictMatrix(m){
 const p=progressFixture(m),fake=m.createFakeCloud(),a=device(m,fake.port,p),b=device(m,fake.port,m.parseProgress(undefined,undefined,undefined,20));
 const rows=[];function row(id,scenario,expected,actual,detail){assert.equal(actual,expected);rows.push({id,scenario,expected,actual,status:'通过',detail});}
 row('C01','设备A首次发布开发fixture','saved',(await a.session.push()).status,'revision=1；仅内存假云，不是正式权益');
 row('C02','设备B恢复原挑战','restored',(await b.session.pull()).status,'整档替换，不求和余额，不重新创建challenge');
 assert.deepEqual(b.session.read(),a.session.read());
 const before=copy(b.session.read());for(let i=0;i<100;i++)assert.equal((await b.session.pull()).status,'restored');assert.deepEqual(b.session.read(),before);
 row('C03','恢复100次后无额外提交','unchanged',(await b.session.push()).status,'余额/保底/所有权/免费续玩回执均原值，FakeCloud只写1次');assert.equal(fake.inspect().writes,1);
 const pA=a.session.read();pA.soundEnabled=!pA.soundEnabled;assert(a.session.save(pA));assert.equal((await a.session.push()).status,'saved');
 const pB=b.session.read();pB.currentLevel=1;assert(b.session.save(pB));
 row('C04','双设备同时修改，较旧base拒绝覆盖','conflict',(await b.session.push()).status,'不按本地时钟比较；保留B草稿，显式pull后留conflictBackup');
 row('C05','显式选择恢复云档','restored',(await b.session.pull()).status,'采用revision=2整档；原B草稿写入最近一次冲突备份');assert.deepEqual(b.session.state().conflictBackup,pB);
 fake.setOnline(false);const offline=b.session.read();offline.soundEnabled=!offline.soundEnabled;assert(b.session.save(offline));
 row('C06','离线推送保留本地草稿','offline',(await b.session.push()).status,'日券pending仍为引用；不按设备日期接纳，不伪造发奖');
 fake.setOnline(true);row('C07','重连后原base条件写入','saved',(await b.session.push()).status,'revision=3；券/印与教学claimed保持');
 const latest=copy(fake.inspect().document);fake.restoreFixture(m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p));
 row('C08','本设备已见revision=3后云端回滚到1','rollback',(await b.session.pull()).status,'持久化known高水位；拒读入、拒推送，不覆盖本地/云端');
 const cold=m.createCloudSaveSession(m.LOCAL_DEVELOPMENT_ACCOUNT,b.store.storage,fake.port,p);
 row('C09','冷恢复仍拒绝旧revision','rollback',(await cold.push()).status,'高水位保存在同一设备合同；新设备无历史不能识别服务端回滚，列入未验证');
 fake.restoreFixture({...latest,versions:{...latest.versions,generation:2}});
 row('C10','较旧客户端遇到较新云档','unsupported-version',(await cold.push()).status,'generation/content/rules/progress必须精确已知；不允许旧客户端覆盖');
 fake.restoreFixture({...latest,schemaVersion:99});
 row('C11','未知文档schema不覆盖','unsupported-version',(await cold.pull()).status,'原云档字节与本地草稿均保留');
 const notIntegrated=device(m,m.notIntegratedCloud,p);
 row('C12','真实SDK未接入','not-integrated',(await notIntegrated.session.push()).status,'不存在假成功或SDK网络调用');
 fake.restoreFixture(latest);const changed=copy(latest);changed.progress.soundEnabled=!changed.progress.soundEnabled;fake.restoreFixture(changed);
 row('C13','同revision内容被替换','revision-reused',(await cold.pull()).status,'相同revision必须是同一份文档，字段顺序不影响判断');
 fake.restoreFixture(undefined);row('C14','已见云档被删除','rollback',(await cold.push()).status,'不会自动以空云档重新创建并丢失已花权益');
 return {boundary:'仅本地开发账户与内存fixture；不等于两真机或真实账号事务。',rows,fixture:p,firstDocument:m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p),lastDocument:latest,
  deviceA:a.session.state(),deviceB:b.session.state(),counters:fake.inspect()};
}
