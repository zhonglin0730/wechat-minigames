import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createWechatVideo } from '../src/platform/wechat-ads.ts';
import { createWechatSound } from '../src/platform/wechat-audio.ts';
import { createBackup } from '../src/platform/wechat-cloud.ts';
import { freshProgress } from '../src/platform/store.ts';
import { wechatConfig,submissionDraft } from './wechat-config.mjs';
import {readFileSync} from 'node:fs';

const require = createRequire(import.meta.url);
const {createAccountApi} = require('../cloudfunctions/linkCatsAccount/logic.js');
const wait = () => new Promise(resolve=>setImmediate(resolve));

export async function checkServices() {
  const checks = [];
  for(const expected of ['completed','cancelled','unavailable','unknown-close']){
    let error, close, count=0, settled=[];
    const ad={
      async load(){}, async show(){if(expected==='unavailable') throw Error('无填充');},
      onError:f=>error=f,offError:f=>{assert.equal(error,f);error=undefined;},
      onClose:f=>close=f,offClose:f=>{assert.equal(close,f);close=undefined;},
    };
    const play=createWechatVideo(()=>ad,{async reserve(){return 'token';},async settle(t,s){settled.push(s);}});
    const result=play('continue',()=>count++);
    assert.equal(await play('recruit',()=>assert.fail()),'unavailable');
    await wait();
    if(close){const callback=close;callback(expected==='unknown-close'?undefined:{isEnded:expected==='completed'});callback({isEnded:true});}
    assert.equal(await result,expected==='unknown-close'?'cancelled':expected);
    assert.equal(count,expected==='unavailable'?0:1);
    assert.deepEqual(settled,[expected!=='unavailable']);
    assert.equal(close,undefined);assert.equal(error,undefined);
  }
  checks.push('视频完播、主动关闭、无填充、未知结果、重复回调和并发请求');
  const rows=new Map(); let clock=Date.UTC(2026,10,20,15,54),tokens=0;
  const api=createAccountApi({read:async id=>structuredClone(rows.get(id)),now:()=>clock,token:()=>String(++tokens),
    async swap(id,rev,data){if((rows.get(id)?.revision??0)!==rev)return false;rows.set(id,{...structuredClone(data),revision:rev+1});return true;}});
  const call=message=>api('same-account',message);
  const initial=JSON.stringify(freshProgress());
  const saved=await Promise.all([call({action:'save',expectedRevision:0,raw:initial}),call({action:'save',expectedRevision:0,raw:initial})]);
  assert.deepEqual(saved.map(r=>r.status).sort(),['conflict','ok']);
  assert.deepEqual(await api('different-account',{action:'load'}),{revision:0,raw:null});
  assert.equal((await call({action:'load'})).raw,initial);
  checks.push('两台设备同时首次备份仅一次成功，其他账号无法读取');
  const reserve=()=>call({action:'reserve',placement:'recruit'});
  const concurrent=await Promise.all([reserve(),reserve()]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),['limited','ok']);
  const first=concurrent.find(r=>r.token);
  await call({action:'settle',token:first.token,shown:false});
  const shown=await reserve();
  await call({action:'settle',token:shown.token,shown:true});
  await call({action:'settle',token:shown.token,shown:false});
  assert.equal((await reserve()).status,'limited');
  clock+=120000;
  assert.equal((await reserve()).status,'ok');
  clock+=120000;
  assert.equal((await call({action:'reserve',placement:'continue'})).status,'limited');
  clock+=120000;
  assert.equal((await reserve()).status,'limited');
  clock+=600000;
  assert.equal((await reserve()).status,'ok');
  // 同一自然日分别达到续玩三次、招募两次。
  clock+=120000;assert.equal((await reserve()).status,'ok');
  clock+=600000;assert.equal((await reserve()).status,'limited');
  for(let i=0;i<3;i++){clock+=600000;assert.equal((await call({action:'reserve',placement:'continue'})).status,'ok');}
  clock+=600000;assert.equal((await call({action:'reserve',placement:'continue'})).status,'limited');
  checks.push('账号级日额、展示间隔、滚动十分钟、跨日与可释放的未展示名额');
  let localRaw=null,base=null,warnings=0;
  const local={read:()=>localRaw,write:s=>localRaw=s};
  const opts={local,readBase:()=>base,writeBase:v=>base=v,warnConflict:()=>warnings++};
  let backup=createBackup(call,opts);
  await backup.initialize();assert.equal(localRaw,initial);
  const offline=JSON.stringify({...freshProgress(),sound:false});
  backup.storage.write(offline);await backup.flush();
  assert.equal((await call({action:'load'})).raw,offline);
  const other=JSON.stringify({...freshProgress(),reducedMotion:true});
  assert.equal((await call({action:'save',expectedRevision:2,raw:other})).status,'ok');
  backup.storage.write(initial);await backup.flush();
  assert.equal(warnings,1);assert.equal(localRaw,initial);assert.equal((await call({action:'load'})).raw,other);
  let archived;
  backup=createBackup(call,{...opts,restoreConflict:async()=>true,preserveLocal:s=>archived=s});
  await backup.initialize();assert.equal(localRaw,other);assert.equal(archived,initial);
  localRaw='{"version":999}';backup=createBackup(call,opts);await backup.initialize();assert.equal(localRaw,'{"version":999}');
  backup=createBackup(async()=>{throw Error('offline');},opts);await backup.initialize();assert.equal(localRaw,'{"version":999}');
  checks.push('空机恢复、离线保存、分歧保留、确认恢复、未来版本保护');
  let played=0,created=0,paused=false;
  const starts=[];
  const audio=createWechatSound(()=>({state:'running',currentTime:0,destination:{},suspend:async()=>{paused=true;},
    createBuffer(_,len){created++;return {getChannelData:()=>new Float32Array(len)};},
    createBufferSource(){return {playbackRate:{value:1},connect(){},disconnect(){},start(at=0){starts.push(at);played++;this.onended();}};}}));
  for(const name of ['tap','invalid','stage','win','timeout','match','match'])audio.play(name,1);
  assert.equal(played,13);assert.equal(created,6);
  assert.deepEqual(starts.slice(3,10),Array.from({length:7},(_,i)=>i*.047));
  audio.play('snap',30);audio.play('snap',40);
  assert.equal(played,23);assert.equal(created,7);
  audio.pause();assert.equal(paused,true);
  checks.push('微信音效合成、复用、播放与切后台停止');
  assert.throws(()=>wechatConfig({LINK_CATS_AD_UNIT_ID:'adunit-abc'}));
  assert.equal(wechatConfig({}).appId,'wx0469a424df1c1c50');
  assert.throws(()=>wechatConfig({LINK_CATS_APP_ID:'touristappid'}));
  const release={LINK_CATS_CLOUD_ENV:'fixture-cloud',LINK_CATS_AD_UNIT_ID:'adunit-fixture'};
  for(const key of Object.keys(release))assert.throws(()=>wechatConfig({...release,[key]:''},true));
  assert.equal(wechatConfig(release,true).adUnitId,release.LINK_CATS_AD_UNIT_ID);
  const source=readFileSync(new URL('../docs/微信提交说明.md',import.meta.url),'utf8');
  const app={};
  for(const env of [{LINK_CATS_APP_ID:'wx123'},release,{...app,LINK_CATS_CLOUD_ENV:'cloud'},{...app,LINK_CATS_AD_UNIT_ID:'adunit-a'}])
    assert.throws(()=>wechatConfig(env,'local'));
  const localDraft=submissionDraft(source,wechatConfig(app,'local'));
  assert.match(localDraft,/无需登录游戏账号/);
  assert.doesNotMatch(localDraft,/游客预览|账号索引|视频额度|完播/);
  const cloud=submissionDraft(source,wechatConfig({...release,LINK_CATS_AD_UNIT_ID:''}));
  assert.match(cloud,/账号索引/);
  assert.doesNotMatch(cloud,/未启用云备份|完播/);
  assert.match(submissionDraft(source,wechatConfig(release,true)),/完播/);
  checks.push('本作默认 AppID、跨项目误配拦截及本机、云存档和广告版说明检查');
  return checks.map(name=>({name,passed:true}));
}
