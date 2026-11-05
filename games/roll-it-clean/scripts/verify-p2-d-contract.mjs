import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {build} from 'esbuild';

const root='artifacts/commercial/P2-D';mkdirSync(root,{recursive:true});
const bundle=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/permanent-rewards';export * from './src/core/recruitment';export * from './src/core/continue-ledger';export * from './src/render/product';export * from './src/analysis/recruitment-proof';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const fixture=JSON.parse(readFileSync('tests/fixtures/legacy-p2-d.json','utf8')),noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'])ctx[k]=noop;
const receipts=[];
for(const [name,raw]of Object.entries({completed20:fixture.completed20,legacyFlagOnly:fixture.flagOnly})){
 let durable=raw,writes=0;const app=m.createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:m.parseProgress(raw,{},'off',20),now:()=>0,serverDay:()=>'2026-11-06',sound:{enabled:false,unlock:noop,play:noop},random:()=>0,save:p=>{writes++;durable=structuredClone(p);return true;}});
 assert.equal(writes,0);app.activate('settings');app.activate('sound');assert.equal(writes,1);
 assert.deepEqual(durable.bests,raw.bests);assert.equal(durable.recruitmentData.collection.freeTickets,2);assert.equal(durable.permanentData.grants.filter(g=>g.kind==='decor').length,4);
 for(let i=0;i<100;i++){const parsed=m.parseProgress(structuredClone(durable),{},'off',20);m.parsePermanentData(parsed.permanentData,m.parseRecruitmentData(parsed.recruitmentData));assert.deepEqual(parsed,durable);}
 receipts.push({name,sourceFixture:'tests/fixtures/legacy-p2-d.json',readOnlyLoadWrites:0,successfulAtomicWrites:writes,
  migration:durable.permanentData.migration,teachingMigration:durable.continueData.teachingMigration,firstClears:durable.permanentData.firstClears,grants:durable.permanentData.grants,
  preservedBests:durable.bests,resources:durable.recruitmentData.collection,repeatedLoads:100});
}
let data=m.preparePermanentData(m.parseProgress(undefined,{},'off',20),m.emptyRecruitmentData(),[]),r=m.emptyRecruitmentData();
for(let n=1;n<=120;n++)data=m.queueMainClear(data,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`offline-contract:${n}`},'whole-completion');
({permanent:data,recruitment:r}=m.settlePermanentRewards(data,r));const original=structuredClone({data,r});
for(let i=0;i<100;i++)for(let n=1;n<=120;n++)data=m.queueMainClear(data,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`another-entry-retry:${i}`},'whole-completion');
const settled=m.settlePermanentRewards(data,r);assert.deepEqual({data:settled.permanent,r:settled.recruitment},original);
assert.equal(data.grants.filter(g=>g.kind==='decor').length,24);assert.equal(data.grants.filter(g=>g.kind==='chapter-ticket').length,6);assert.equal(r.collection.freeTickets,7);
writeFileSync(`${root}/reward-ledger.json`,JSON.stringify({boundary:'离线规则合同输入120个完成事实；不是120关盘面或真实服务器。',repeatCount:100,permanent:data,resources:r.collection},null,2)+'\n');
writeFileSync(`${root}/migration-receipts.json`,JSON.stringify({d01:'按建议默认，待钟麟确认',d07:'本地开发合同，不向真实玩家自动迁移权益',receipts},null,2)+'\n');
const bounds=[false,true].map(exchange=>{const proof=m.proveRecruitmentBound(exchange);return {exchange,maxDraws:proof.maxDraws};});assert.deepEqual(bounds.map(b=>b.maxDraws),[16,10]);
writeFileSync(`${root}/bounds.json`,JSON.stringify(bounds,null,2)+'\n');
console.log('P2-D实际迁移回执、24装饰/6章券/7永久券、100次重放和16/10招募上界通过。');
