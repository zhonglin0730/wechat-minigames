// 模拟已给定的到访习惯，验证长期状态，不用这些日程预测真实留存。
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createProduct} from '../src/render/product.ts';
import {legalPairs,randomFrom,coveredTiles,previewPair} from '../src/core/board.ts';
import {freshProgress,loadProgress,localDay} from '../src/platform/store.ts';
import {createRetention,retentionSample,reportRetention} from '../src/platform/retention.ts';
import {missesYou} from '../src/core/suggestions.ts';
import {stars} from '../src/core/game.ts';
import {fitsStroke,strokeAt} from '../src/core/scroll.ts';
import {costs} from '../src/core/wishes.ts';
import {reached,availableCats} from '../src/core/growth.ts';
import {travelId} from '../src/core/itinerary.ts';
import {bond} from '../src/core/yard.ts';
import {passingCat} from '../src/core/daybook.ts';
import {getLevel} from '../src/content/levels.ts';

const quiet=process.argv.includes('--quiet');
const skyOnly=process.argv.includes('--sky'),long=skyOnly||process.argv.includes('--long'),span=long?84:42;
const master=process.argv.includes('--master');
const path=(master?'artifacts/master/'+(quiet?'direct':'garden'):skyOnly?'artifacts/long/stars-'+(quiet?'direct':'garden'):long?'artifacts/long/'+(quiet?'direct':'garden'):quiet?'artifacts/quiet':'artifacts/patio')+(process.argv.includes('--retry-only')?'/retry':''),first=Date.parse('2027-02-22T09:00:00+08:00'),dayMs=86400000;
const cases=[
  ...long?[['慢速新手',7500,2,()=>true],['慢速换路',7500,2,()=>true],['照图连线',6300,2,()=>true,true]]:[],
  ['每天一盘',6000,1,()=>true],
  ['日常两盘',4800,2,()=>true],
  ['快手长玩',3200,5,()=>true],
  ['周末回访',7500,3,d=>d===0||d%7>=5],
  ['隔周回来',5200,2,d=>d<4||d>=23],
  ['千关收藏',4800,2,()=>true,true],
  ['慢手远行',7500,2,()=>true,true],
  ...master?[['专攻连揭',3200,5,()=>true]]:[]
];
const summary=[],samples=[];
await mkdir(path,{recursive:true});
for(const [name,pace,howMany,visits,veteran] of cases){
  if(skyOnly&&!veteran)continue;
  if(process.argv.includes('--slow')&&name!=='慢手远行')continue;
  let raw=null,ledger=null,app,now=first,clock=0,wins=0,failed=0,hands=0,auto=0,three=0,full=0,days=0,returns=0;
  let skyTries=0,skipped=0,meetings=0;
  const history=[],picks=[],random=randomFrom(7121);
  if(veteran){
    const p=freshProgress();p.owned=[0,1,2,3,4,5,6,7];p.sequence=1000;
    Object.assign(p.growth,{cleared:72,journeyCleared:68,voyage:860,tickets:48});
    for(let i=1;i<=1000;i++)p.records[travelId(i)]={score:300,clears:1,stars:2,lastRunId:'ltc-'+i};
    raw=JSON.stringify(p);
  }
  const storage={read:()=>raw,write:s=>{raw=s}};
  const track=createRetention({read:()=>ledger,write:s=>{ledger=s}},()=>raw!==null,()=>now);
  const boot=()=>{
    track('open');app=createProduct({},{storage,track,sound(){},wallTime:()=>now});app.advance(clock);
    assert.equal(app.state().screen,'home');
  };
  const act=(...ids)=>ids.forEach(id=>app.activate(id));
  const saved=()=>{const l=loadProgress(storage);assert.ok(l.ok,name+' failed save on '+localDay(now));return l.progress;};
  function play(){
    if(app.state().screen==='home')act('start');
    let s=app.state().run,manual=0;
    const retry=s.phase==='timeout'&&name==='慢速换路';
    if(s.phase==='timeout'){
      const old=s.levelId;
      const swap=s.dailyReview&&picks.at(-1)===picks.at(-2)&&!process.argv.includes('--retry-only');
      act(swap?'another-review':'restart','confirm-restart');s=app.state().run;
      assert.equal(s.levelId!==old,!!swap);
    }
    const n=getLevel(s.levelId).number;
    picks.push(n);
    if(veteran&&n%100){if(s.motif!==undefined)skyTries++;else skipped++;}
    for(let k=0;k<96&&s.phase!=='won'&&s.phase!=='timeout';k++){
      let ms=Math.round(pace*(.67+random()*.66))-180;
      while(ms>0){const t=Math.min(350,ms);app.advance(clock+=t);ms-=t;}
      s=app.state().run;
      if(s.phase==='timeout'||s.phase==='won')break;
      const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      const expert=name==='专攻连揭'&&s.precision;
      if(expert||retry&&s.cuts!==undefined&&s.matchCount<8){
        const c=coveredTiles(s.board);
        const ranks=new Map(pairs.map(p=>[p,previewPair(s.board,p,c).revealed.length]));
        pairs.sort((a,b)=>ranks.get(b)-ranks.get(a));
      }
      const focus=name==='照图连线'&&s.motif!==undefined&&s.thread!==4;
      const pair=expert?pairs[0]:(focus&&pairs.find(p=>fitsStroke(s.board,p,strokeAt(s))))||pairs[Math.floor(random()**2*Math.min(4,pairs.length))];
      assert.ok(pair,name+' no legal move '+n);
      act('tile-'+pair.a);app.advance(clock+=180);
      const held=app.state().run;
      if(held.phase==='timeout'){s=held;break;}
      assert.equal(held.selected,pair.a);
      assert.equal(held.board.cells[pair.b],s.board.cells[pair.a]);
      act('tile-'+pair.b);s=app.state().run;manual++;
      assert.equal(s.matchCount,manual+(s.rush?.total??0));
    }
    const assist=s.rush?.total??0;
    hands+=manual;auto+=assist;full+=Number(!!s.fullHit);
    assert.ok(assist<=getLevel(s.levelId).stages[0].witness.length/4);
    if(s.phase==='won'){
      wins++;three+=Number(stars(getLevel(s.levelId),s)===3);
    }else{assert.equal(s.phase,'timeout');failed++;}
    if(!quiet)act('home');
  }
  // 固定寻访随机数，不影响玩家找牌。
  const randomBefore=Math.random;
  try{
    Math.random=randomFrom(8215);
    for(let d=0;d<span;d++){
      if(!visits(d))continue;
      now=first+d*dayMs;days++;boot();
      if(master&&missesYou(saved(),localDay(now))){
        assert.ok(d-history.at(-1).d>=3,name+' false reunion on day '+d);
        meetings++;
        if(!quiet){
          act('pet');
          assert.equal(missesYou(saved(),localDay(now)),false);
        }
      }
      if(quiet){
        const before=saved(),guest=passingCat(reached(before.growth),before.owned);
        for(let j=0;j<howMany;j++){
          if(j){
            if(app.state().screen==='result')act([72,140].includes(picks.at(-1))?'home':'next');
            if(app.state().screen==='result')act('home');
          }
          play();
        }
        const q=saved(),y=q.yard;
        history.push({d,n:reached(q.growth),lights:q.sky?.lights??0,guest,pages:y?.chapters??0,wishes:q.wishes?.tracks.flat().length??0,
          photos:y?.prints?.length??0,cats:q.owned.length,tickets:q.growth.tickets,seed:y?.seed?.slot,played:q.wishes?.played});
        continue;
      }
      if(days>1){
        act('patio');assert.ok(!saved().yard.task);returns++;act('patio-back');
      }
      const p0=saved();
      if(p0.wishes?.target===undefined){
        const i=p0.wishes?.tracks.findIndex((a,i)=>a.length<costs[i])??0;
        if(i>=0)act('wishes',i>=3?'wish-more':'wish-first','wish-'+i,'wish-back');
      }
      for(let j=0;j<howMany;j++)play();
      const prior=saved(),g=prior.growth;
      act('wishes','wish-day','day-play','day-play','wish-back');
      assert.deepEqual(saved().growth,g);
      let p=saved();
      for(let i=0;i<3&&p.growth.tickets&&availableCats(p.growth).some(c=>!p.owned.includes(c));i++){
        act('cats','recruit','use-ticket','recruit-back','back');p=saved();
      }
      act('room','garden','patio');
      if(p.owned.length>=2)act('patio-page:1','patio-play','patio-play','patio-page:0');
      act('patio-next','patio-task','patio-task');
      if(p.owned.length===8&&d%4===0)act('patio-style:2','patio-place','patio-place');
      act('patio-back','yard-back','room-back');
      const q=saved();assert.equal(q.yard.task.when,localDay(now));
      assert.equal(q.growth.cleared>=20,q.owned.includes(1));
      assert.equal(app.state().screen,'home');
      history.push({d,day:localDay(now),n:reached(q.growth),lights:q.sky?.lights??0,pages:q.yard.chapters??0,tickets:q.growth.tickets,
        played:g.day===localDay(now)&&g.dailyLevels.length>0,daily:g.day===localDay(now)&&g.dailyGranted,cats:q.owned.length,task:q.yard.task.slot,made:q.yard.made??0,
        pair:q.owned.length>1?bond(0,1,q).tier:0});
    }
  }finally{Math.random=randomBefore;}
  const p=saved(),sample=retentionSample(ledger,first+(span+1)*dayMs);
  const count=k=>sample.ledger.days.reduce((n,d)=>n+(d[k]??0),0);
  if(quiet){
    assert.equal(count('leave')+count('garden')+count('room')+count('story'),0);
    assert.equal(p.yard?.chapters,sample.ledger.days.filter(row=>row.win).length);
    assert.equal(p.yard?.chapters,count('giftStory'));
    assert.equal(history.at(-1).wishes,Math.min(costs.reduce((s,n)=>s+n,0),
      new Set(picks.filter(n=>p.records[travelId(n)]?.clears>(veteran?1:0))).size));
    assert.ok(history.at(-1).photos>1);
    if(name==='快手长玩'){
      assert.deepEqual([...new Set(history.map(h=>h.guest).filter(i=>i!==undefined))],[2,3,4,5,6,7]);
      assert.deepEqual(p.owned,[0,1]);
    }
    assert.ok(p.yard.prints.every(pic=>pic.kind===21||pic.kind<18&&pic.kind%3!==2));
  }else{
    assert.equal(count('leave'),days);assert.equal(count('return'),returns);
    assert.equal(p.yard.chapters,history.filter(row=>row.played).length||undefined);
  }
  assert.equal(count('win'),wins);assert.equal(count('start'),wins+failed);
  if(veteran&&!failed)assert.ok(picks.every((n,i)=>!picks.slice(Math.max(0,i-6),i).includes(n)));
  if(howMany===1)assert.ok(history.every(day=>!day.daily));
  samples.push(sample);
  let maxRepeat=0,repeats=0;
  picks.forEach((n,i)=>{repeats=n===picks[i-1]?repeats+1:1;maxRepeat=Math.max(maxRepeat,repeats);});
  if(veteran&&long&&!process.argv.includes('--retry-only')){
    assert.equal(skipped,0);assert.ok(p.sky?.lights>=3);
  }
  const row={name,pace,days,...master?{meetings,seals:Object.values(p.records).filter(r=>r.flawless).length}:{},skyTries,skipped,lights:p.sky?.lights??0,maxRepeat,wins,failed,hands,auto,full,three,returns,unique:new Set(picks).size,
    pages:p.yard?.chapters??0,photos:p.yard?.prints?.length??0,wishes:p.wishes?.tracks.flat().length??0,cats:p.owned.length,tickets:p.growth.tickets,bytes:Buffer.byteLength(raw)};
  console.log(row);summary.push(row);
  await writeFile(path+'/profile-'+name+'.json',JSON.stringify({row,picks,history,sample},null,2));
}
const report=reportRetention(samples);
if(!process.argv.includes('--slow'))await writeFile(path+'/simulated-samples.json',JSON.stringify(samples));
console.log(report.cohort);
await writeFile(path+(process.argv.includes('--slow')?'/slow.json':'/weeks.json'),JSON.stringify({summary,report},null,2));
