import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {sha256} from './p1-17-evidence.mjs';

const root='artifacts/commercial/P2-D',reference='b4aea92',prefix='games/roll-it-clean/';
mkdirSync(root,{recursive:true});
const temporary=mkdtempSync(join(tmpdir(),'roll-p2d-legacy-'));
const git=(...args)=>execFileSync('git',args,{cwd:resolve('../..'),maxBuffer:16*1024*1024});
const historical=path=>git('show',`${reference}:${prefix}${path}`).toString();
try{
 const archive=git('archive',reference,`${prefix}src`);
 execFileSync('tar',['-x','-C',temporary],{input:archive});
 const sourceRoot=resolve(temporary,prefix),sourceFiles=['src/core/progress.ts','src/render/product.ts','src/core/levels.ts','src/core/difficulty-levels.ts','src/platform/web/index.ts','src/platform/wechat/index.ts'];
 const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/render/product';export * from './src/core/levels';export * from './src/render/hit';export * from './src/core/geometry';",resolveDir:sourceRoot},bundle:true,write:false,format:'esm'});
 const {parseProgress,createProduct,levels,pickRibbon,paperPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
 let now=0,durable;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'])ctx[key]=noop;
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(undefined,{},'off',20),save:p=>{durable=structuredClone(p);return true;},now:()=>now,sound:{enabled:false,unlock:noop,play:noop}});
 app.resize(390,844,8,8);app.activate('start');app.activate('skip');
 function point(id){const s=app.state(),r=s.ribbons.find(r=>r.id===id);for(const u of [.04,.1,.25,.5,.75,.9,.96])for(const v of [.5,.2,.8]){const p=paperPoint(r,r.length*u,r.width*v);if(pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.ribbon.id===id)return {x:s.layout.boardX+p.x*s.layout.boardScale,y:s.layout.boardY+p.y*s.layout.boardScale};}throw Error(`旧盘面没有可见目标${id}`);}
 function tap(id){const p=point(id);app.input(p.x,p.y);now+=900;app.draw(now);}
 for(let n=1;n<=20;n++){
  if(app.state().screen==='rule')app.activate('understood');
  for(let i=0;i<levels[n-1].ribbons.length;i++)tap(app.state().available[0]);
  now+=1100;app.draw(now);assert.equal(app.state().screen,'win',`历史关${n}清空`);if(n<20)app.activate('next');
 }
 const completed20=structuredClone(durable);
 app.activate('replay');
 for(let i=0;i<6&&app.state().screen==='playing';i++){const s=app.state(),id=s.blockers.find(row=>row.by.length&&!s.removed.includes(row.id)).id;tap(id);}
 assert.equal(app.state().screen,'failure');assert.equal(durable.freeContinueUsed,true);
 const flagOnly=structuredClone(durable);app.activate('free-continue');
 const afterClaim=structuredClone(durable);assert.equal(app.state().screen,'playing');
 const fixture={reference,method:'历史提交原createProduct执行20关真实移除，再触发失败并领取；无人工编造成绩。',
  sourceHashes:Object.fromEntries(sourceFiles.map(path=>[path,sha256(Buffer.from(historical(path)))])),geometrySHA256:sha256(Buffer.from(JSON.stringify(levels))),completed20,flagOnly,afterClaim,
  limitation:'旧版领取不单独写领取回执；flagOnly和afterClaim存档相同，无法区分。实际请求/claimed凭证只在P1-03及之后合同中存在。'};
 assert.deepEqual(flagOnly,afterClaim);
 const fixturePath='tests/fixtures/legacy-p2-d.json';
 if(process.argv.includes('--write-fixture'))writeFileSync(fixturePath,JSON.stringify(fixture,null,2)+'\n');
 else assert.deepEqual(JSON.parse(readFileSync(fixturePath,'utf8')),fixture,'旧20关夹具须由固定历史运行重现');
 writeFileSync(`${root}/legacy-source-fixture.json`,JSON.stringify(fixture,null,2)+'\n');
 const runtimePaths=git('ls-tree','-r','--name-only',reference,'--',`${prefix}src`).toString().trim().split('\n');
 const economyWriters=runtimePaths.filter(path=>/\b(ownedCats|freeTickets|duplicateMarks|coins|catTickets|wallet)\b/.test(git('show',`${reference}:${path}`).toString()));
 assert.deepEqual(economyWriters,[]);
 const audit={reference,scope:'只核仓库已发布过的本地运行代码；不能证明仓库外账号或数据从未获得权益。',fixture:fixturePath,fixtureSHA256:sha256(readFileSync(fixturePath)),
  oldStorage:['roll-it-clean:records:v1','roll-it-clean:save:v2','roll-it-clean:save:v3'],sourceHashes:fixture.sourceHashes,
  oldFlag:{writer:'src/render/product.ts:fail',evidence:'打开失败页就置true；resumeFailure没有领取回执写入。',indistinguishableAfterClaim:true},
  oldEconomy:{auditedRuntimeFiles:runtimePaths.length,writers:economyWriters,conclusion:'b4aea92运行源码没有猫券币账本，不凭v1.0设计价格表创造转换规则。无法证明的额外旧字段原样存入legacyUnmappedFields和迁移回执，不变重复爪印。'},
  currentSources:{initial:'core/cat-collection.initialCatCollection:orange',directGift:'core/recruitment.settleCompletions:calico',firstTicket:'firstRecruitmentTicketGranted持久回执，消耗券后仍保留',draws:'core/recruitment.resolveDraw仅granted扣券/授猫或印',exchange:'core/recruitment.exchange同档扣3印授猫',daily:'core/daily.ticketGrants唯一键与两集合接纳事实'},
  mapping:'逐条1–20数字bests证明旧单幕整关；只迁已有条目。主线多幕仅匹配当前正式定义的有版本recordAddress和completed，不按最高关、样板sourceProgress、旧满分或日题推断。',
  d01:'按建议默认，待钟麟确认；仅旧flag恢复一次资格，真实claimed/教学granted凭证不补；沿用TEACHING_MIGRATION_ID。',authority:'D07本地开发合同；无真实服务端、云账号、外发或部署。'};
 writeFileSync(`${root}/source-audit.json`,JSON.stringify(audit,null,2)+'\n');
 console.log(`真实旧20关夹具重现：${runtimePaths.length}份历史运行源码核对，无旧猫券币写入；失败/领取旧档无法区分。`);
}finally{rmSync(temporary,{recursive:true,force:true});}
