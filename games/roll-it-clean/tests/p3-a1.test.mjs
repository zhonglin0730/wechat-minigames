import {beforeAll,describe,it,expect} from 'vitest';
import {runtime,memory,progressFixture,device,conflictMatrix,boot} from '../scripts/p3-a1-fixtures.mjs';
let m,p;beforeAll(async()=>{m=await runtime();p=progressFixture(m);});
const formal={kind:'formal',accountId:'fixture-account-a'},id={platform:'wechat',appId:'fixture-app',platformUserId:'fixture-openid-a'};

describe('P3-A1平台身份与正式权益边界',()=>{
 it('微信AppID/openid映射到固定正式accountId，100次解析及两端重建不变',async()=>{
  const rows=[{identity:id,account:formal}],a=m.createFixtureIdentityPort(rows),b=m.createFixtureIdentityPort(rows);
  for(let i=0;i<100;i++)expect(await (i%2?a:b).resolve(id)).toEqual({status:'resolved',account:formal});
 });
 it('不同AppID相同openid不混号，未绑定身份不自动生成随机账户',async()=>{
  const port=m.createFixtureIdentityPort([{identity:id,account:formal}]);expect(await port.resolve({...id,appId:'another-app'})).toEqual({status:'unmapped'});
  expect(await port.resolve({...id,platformUserId:'unknown'})).toEqual({status:'unmapped'});
 });
 it('绑定允许显式多平台身份归同一account，但同身份不能映射两个account',async()=>{
  const second={...id,platformUserId:'fixture-openid-b'},port=m.createFixtureIdentityPort([{identity:id,account:formal},{identity:second,account:formal}]);
  expect(await port.resolve(second)).toEqual({status:'resolved',account:formal});
  expect(()=>m.createFixtureIdentityPort([{identity:id,account:formal},{identity:id,account:{...formal,accountId:'fixture-account-b'}}])).toThrow('identity-binding-conflict');
 });
 it.each([null,{}, {kind:'formal',accountId:'local-development-account'},{kind:'local-development',accountId:'fixture-account-a'},{kind:'formal',accountId:''},{kind:'formal',accountId:'bad/id'}])('坏账户/本地伪装正式账户拒绝：%j',value=>{expect(()=>m.parseAccount(value)).toThrow();});
 it('已有LOCAL_ACCOUNT_ID与默认端口类型一致；不挪动原存储键',()=>{
  const s=memory(p),port=m.createLocalSavePort(s.storage);expect(port.account).toEqual(m.LOCAL_DEVELOPMENT_ACCOUNT);expect(port.account.accountId).toBe(m.LOCAL_ACCOUNT_ID);expect(port.read()).toEqual(p);
  expect(port.save(p)).toBe(true);s.allow(false);expect(port.save({...p,soundEnabled:true})).toBe(false);expect(s.inspect().value).toEqual(p);
 });
 it('正式账户FakeCloud读写与本地档冒充均拒绝，零云写入',async()=>{
  const fake=m.createFakeCloud(),doc=m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p);
  expect(await fake.port.read(formal)).toEqual({status:'not-integrated'});expect(await fake.port.compareAndSwap(formal,0,{...doc,account:formal})).toEqual({status:'not-integrated'});
  expect(()=>m.createCloudSaveSession(formal,memory().storage,fake.port,p)).toThrow('not-integrated');expect(fake.inspect().writes).toBe(0);
  expect(()=>m.parseCloudDocument({...doc,account:formal},m.LOCAL_DEVELOPMENT_ACCOUNT)).toThrow('account-mismatch');
 });
 it('真实身份与真实云适配器明确not-integrated',async()=>{
  expect(await m.notIntegratedIdentity.resolve(id)).toEqual({status:'not-integrated'});
  expect(await m.notIntegratedCloud.read(formal)).toEqual({status:'not-integrated'});expect(await m.notIntegratedCloud.compareAndSwap(formal,0,p)).toEqual({status:'not-integrated'});
 });
});

describe('P3-A1两设备与完整局面合同',()=>{
 it('14格冲突矩阵全部通过，非正式权益',async()=>{const r=await conflictMatrix(m);expect(r.rows).toHaveLength(14);expect(r.rows.every(row=>row.status==='通过')).toBe(true);});
 it.each(['playing','failed','pending','granted'])('%s快照两设备恢复同challenge、局面、原请求及P2余额，100次无新增免费资格',async phase=>{
  const initial=progressFixture(m,phase),fake=m.createFakeCloud(),a=device(m,fake.port,initial),b=device(m,fake.port,m.parseProgress(undefined,undefined,undefined,20));
  expect(await a.session.push()).toEqual({status:'saved'});expect(await b.session.pull()).toEqual({status:'restored'});
  for(let i=0;i<100;i++)expect(await b.session.pull()).toEqual({status:'restored'});
  expect(b.session.read()).toEqual(initial);const t=boot(m,b.session.read(),next=>b.session.save(next));t.app.activate('start');
  expect(t.app.state().challengeId).toBe(initial.challengeState.current.challengeId);expect(t.app.state().snapshot).toEqual(initial.challengeState.current);
  if(phase==='granted')expect(t.app.state().failure.freeContinueAvailable).toBe(false);
  expect(b.session.read().recruitmentData.collection).toEqual(initial.recruitmentData.collection);expect(fake.inspect().writes).toBe(1);
 });
 it('pending只引用原请求/完成事件/prepared，不作为新的发奖命令',async()=>{
  const initial=progressFixture(m,'pending'),t=boot(m,initial);t.app.recruitment.beginDraw('fixture-draw','video');
  const doc=m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,t.durable());
  expect(doc.pending.continueRequests).toHaveLength(1);expect(doc.pending.dailyCompletions).toEqual(initial.dailyData.pending.map(e=>e.eventId));expect(doc.pending.recruitmentDraws).toEqual(['fixture-draw']);
  expect(doc.progress.recruitmentData.draws['fixture-draw'].phase).toBe('prepared');expect(doc.progress.dailyData.accepted).toEqual(initial.dailyData.accepted);
 });
 it('同版本重排JSON字段顺序可往返，不误报revision重用',async()=>{
  const fake=m.createFakeCloud(),d=device(m,fake.port,p);await d.session.push();const doc=fake.inspect().document;
  const reversed=value=>Array.isArray(value)?value.map(reversed):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reversed(v)])):value;
  fake.restoreFixture(reversed(doc));expect(await d.session.pull()).toEqual({status:'restored'});
 });
 it('两设备相同base竞争写入仅一次成功，失败草稿原样保留',async()=>{
  const fake=m.createFakeCloud(),a=device(m,fake.port,p),b=device(m,fake.port,p);const results=await Promise.all([a.session.push(),b.session.push()]);
  expect(results.map(r=>r.status).sort()).toEqual(['conflict','saved']);expect(fake.inspect().writes).toBe(1);expect(a.session.read()).toEqual(p);expect(b.session.read()).toEqual(p);
 });
});

describe('P3-A1版本、离线、回滚与写失败',()=>{
 it.each(['schemaVersion','generation','contentVersion','rulesVersion','progressVersion'])('未知%s拒读拒写并保留原云档',async field=>{
  const doc=m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p);
  if(field==='schemaVersion')doc.schemaVersion=99;else doc.versions[field]=field==='generation'||field==='progressVersion'?99:'unknown';
  const fake=m.createFakeCloud(doc),d=device(m,fake.port,p);
  expect(await d.session.pull()).toEqual({status:'unsupported-version'});expect(await d.session.push()).toEqual({status:'unsupported-version'});
  expect(await fake.port.compareAndSwap(m.LOCAL_DEVELOPMENT_ACCOUNT,1,m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,2,p))).toEqual({status:'unsupported-version'});expect(fake.inspect().document).toEqual(doc);expect(fake.inspect().writes).toBe(0);
 });
 it.each(['continueData','dailyData','recruitmentData','permanentData','sceneDisplayData','challengeState','wholeProgress'])('嵌套%s未知版本拒绝整档写入，原文保留',async field=>{
  const doc=m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p);doc.progress[field]={version:99};const fake=m.createFakeCloud(doc),d=device(m,fake.port,p);
  expect(await d.session.pull()).toEqual({status:'invalid-document'});expect(await d.session.push()).toEqual({status:'invalid-document'});expect(fake.inspect().document).toEqual(doc);
 });
 it('pending引用伪造、revision非法与账户错配分别拒绝',()=>{
  const doc=m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p);expect(()=>m.parseCloudDocument({...doc,pending:{...doc.pending,continueRequests:['fake']}},m.LOCAL_DEVELOPMENT_ACCOUNT)).toThrow('invalid-document');
  expect(()=>m.parseCloudDocument({...doc,revision:0},m.LOCAL_DEVELOPMENT_ACCOUNT)).toThrow('invalid-document');expect(()=>m.parseCloudDocument(doc,formal)).toThrow('account-mismatch');
 });
 it('离线草稿冷恢复保持pending与领取回执，重连成功后100次推送不重复写',async()=>{
  const fake=m.createFakeCloud(),d=device(m,fake.port,p);expect(await d.session.push()).toEqual({status:'saved'});fake.setOnline(false);
  const draft=d.session.read();draft.soundEnabled=!draft.soundEnabled;expect(d.session.save(draft)).toBe(true);expect(await d.session.push()).toEqual({status:'offline'});
  const cold=m.createCloudSaveSession(m.LOCAL_DEVELOPMENT_ACCOUNT,d.store.storage,fake.port,p);expect(cold.read()).toEqual(draft);fake.setOnline(true);expect(await cold.push()).toEqual({status:'saved'});
  for(let i=0;i<100;i++)expect(await cold.push()).toEqual({status:'unchanged'});expect(fake.inspect().writes).toBe(2);
 });
 it('拉取后本地拒写不更新高水位或现场，成功重试才一次整档替换',async()=>{
  const fake=m.createFakeCloud(),a=device(m,fake.port,p);await a.session.push();const other=m.parseProgress(undefined,undefined,undefined,20),b=device(m,fake.port,other);b.store.allow(false);
  expect(await b.session.pull()).toEqual({status:'write-failed'});expect(b.session.read()).toEqual(other);expect(b.session.state().known).toBe(null);b.store.allow(true);
  expect(await b.session.pull()).toEqual({status:'restored'});expect(b.session.read()).toEqual(p);expect(b.session.state().conflictBackup).toEqual(other);
 });
 it('云写已提交但本地回执拒写，冷恢复后冲突并显式拉取，不重复提交/发奖',async()=>{
  const fake=m.createFakeCloud(),d=device(m,fake.port,p);d.store.allow(false);expect(await d.session.push()).toEqual({status:'write-failed'});expect(fake.inspect().writes).toBe(1);
  d.store.allow(true);const cold=m.createCloudSaveSession(m.LOCAL_DEVELOPMENT_ACCOUNT,d.store.storage,fake.port,p);expect(await cold.push()).toEqual({status:'conflict'});expect(await cold.pull()).toEqual({status:'restored'});
  expect(cold.read()).toEqual(p);expect(await cold.push()).toEqual({status:'unchanged'});expect(fake.inspect().writes).toBe(1);
 });
 it('云提交后响应丢失按offline处理，原草稿保留，重试不二次写入',async()=>{
  const fake=m.createFakeCloud(),port={integration:'fake',read:a=>fake.port.read(a),async compareAndSwap(...args){await fake.port.compareAndSwap(...args);return {status:'offline'};}},d=device(m,port,p);
  expect(await d.session.push()).toEqual({status:'offline'});expect(d.session.read()).toEqual(p);expect(await d.session.push()).toEqual({status:'conflict'});expect(await d.session.pull()).toEqual({status:'restored'});expect(fake.inspect().writes).toBe(1);
 });
 it('新设备无已见高水位会接受已知旧fixture，此限制不能冒称正式抗回滚',async()=>{
  const fake=m.createFakeCloud(m.documentFromProgress(m.LOCAL_DEVELOPMENT_ACCOUNT,1,p)),fresh=device(m,fake.port,m.parseProgress(undefined,undefined,undefined,20));
  expect(await fresh.session.pull()).toEqual({status:'restored'});expect(fresh.session.state().known.revision).toBe(1);
 });
 it('同设备同步中不接受覆盖中的save/第二次sync',async()=>{
  let done;const fake=m.createFakeCloud(),port={integration:'fake',read:()=>new Promise(resolve=>{done=resolve;}),compareAndSwap:(...args)=>fake.port.compareAndSwap(...args)},d=device(m,port,p),first=d.session.pull();
  expect(await d.session.push()).toEqual({status:'busy'});expect(d.session.save(p)).toBe(false);done({status:'missing'});expect(await first).toEqual({status:'missing'});
 });
 it.each([null,{}, {version:99}, {version:1,account:formal,known:null,progress:null,conflictBackup:null}])('本地设备合同坏档不当空档覆盖：%j',raw=>{
  const store=memory(raw);expect(()=>device(m,m.createFakeCloud().port,p,store)).toThrow();expect(store.inspect().value).toEqual(raw);expect(store.inspect().writes).toBe(0);
 });
});
