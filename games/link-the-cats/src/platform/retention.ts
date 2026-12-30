import type {StoragePort} from './store.ts';

export const RETENTION_KEY='link-the-cats:retention:v1';
const gifts=['giftStory','giftLeave','giftReturn','giftWish','giftContinue','giftRush'] as const;
const counters=['start','win','room','garden','wish','leave','return','ad','shown','reward','firstWin',
  'story','flower','allCats','rush','videoContinue',...gifts] as const;
type Counter=typeof counters[number]|'timeout'|'stuck';
export type RetentionEvent='open'|typeof counters[number]|{type:'start'|'timeout';level:number};
type Day={day:string}&Partial<Record<Counter,number>>;
interface Ledger {first:string;fresh:boolean;days:Day[];flow?:Flow}
interface Sample {capturedAt:number;ledger:Ledger}

const introductions=['firstWin','garden','leave','story','giftLeave','giftStory','wish','giftWish'] as const;
const followUps=['firstWin','rush','giftRush','reward'] as const;
const arrivals=['flower','allCats'] as const;
const moments=[...introductions,...followUps,...arrivals];
type Moment=typeof moments[number];
type Arrival=typeof arrivals[number];
type Follow=typeof followUps[number];
interface Flow {
  since:number;old:boolean;
  first:Partial<Record<Moment,number>>;
  next:Partial<Record<Follow,'start'|'videoContinue'>>;
  visits:Partial<Record<Arrival,{before?:number;after:number;tomorrow:boolean}>>;
  failed?:number;expired?:boolean;firstStuck?:number;pending?:number;
  stuck:Record<number,{day:number;next?:'same'|'other'|'unknown'}>;
}

const dayMs=86400000;
// 微信主包不引入 store.ts 的关卡表。日期口径与 localDay 保持一致。
const beijing=(time:number)=>new Date(time+8*3600000).toISOString().slice(0,10);
const indexOf=(day:string)=>Date.parse(day+'T00:00:00Z')/dayMs;
const validDay=(day:string)=>typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&
  Number.isFinite(indexOf(day))&&beijing(indexOf(day)*dayMs)===day;
const validLevel=(n:number)=>Number.isInteger(n)&&n>=1&&n<=1000;

function readLedger(raw:string):Ledger{
  const data:Ledger=JSON.parse(raw);
  if(!validDay(data.first)||typeof data.fresh!=='boolean'||!Array.isArray(data.days)||
    Object.keys(data).length!==(data.flow?4:3)||data.days.length>122||data.days[0]?.day!==data.first)throw Error('统计样本格式错误');
  let last='';
  for(const row of data.days){
    if(!validDay(row.day)||row.day<=last||Object.keys(row).some(k=>{
      if(k==='day')return false;
      const n=row[k as Counter];
      return !(k==='timeout'||k==='stuck'||counters.includes(k as typeof counters[number]))||!Number.isSafeInteger(n)||!n||n<0;
    }))throw Error('统计日期或计数错误');
    last=row.day;
  }
  const f=data.flow;
  if(f){
    const end=indexOf(last);
    const inRange=(n:number)=>Number.isInteger(n)&&n>=f.since&&n<=end;
    if(!inRange(f.since)||f.since<indexOf(data.first)||typeof f.old!=='boolean'||
      Object.entries(f.first).some(([key,n])=>!moments.includes(key as Moment)||!inRange(n))||
      Object.entries(f.next).some(([key,value])=>!followUps.includes(key as Follow)||!(value==='start'||value==='videoContinue'&&key==='reward'))||
      arrivals.some(key=>{
        const item=f.visits[key];
        const valid=(n:number)=>Number.isInteger(n)&&n>=0&&n<=7;
        return item?f.first[key]===undefined||!valid(item.after)||item.before!==undefined&&!valid(item.before)||typeof item.tomorrow!=='boolean':f.first[key]!==undefined;
      })||Object.entries(f.stuck).some(([level,item])=>!validLevel(+level)||String(+level)!==level||!inRange(item.day)||
        item.next!==undefined&&!['same','other','unknown'].includes(item.next))||
      f.failed!==undefined&&!validLevel(f.failed)||f.expired!==undefined&&typeof f.expired!=='boolean'||
      f.firstStuck!==undefined&&!f.stuck[f.firstStuck]||f.pending!==undefined&&!f.stuck[f.pending])throw Error('行为统计格式错误');
  }
  return data;
}

// 只保留首次行为的日期和是否发生后续操作。相同日期内也按真实触发顺序配对。
function observe(f:Flow,days:Day[],row:Day,event:RetentionEvent,newDay:boolean){
  const now=indexOf(row.day),key=typeof event==='string'?event:event.type;
  const level=typeof event==='object'?event.level:undefined;
  if(newDay)for(const arrival of arrivals){
    const visit=f.visits[arrival],first=f.first[arrival];
    if(visit&&first!==undefined&&now-first<=7){
      visit.after++;
      if(now-first===1)visit.tomorrow=true;
    }
  }
  if(key==='open')return;
  if(key==='timeout'){
    if(!level||!validLevel(level)||f.expired)return;
    if(f.failed===level){
      row.stuck=(row.stuck??0)+1;
      f.firstStuck??=level;
      if(!f.stuck[level]){f.stuck[level]={day:now};f.pending=level;}
    }
    f.failed=level;f.expired=true;
  }
  if(key==='start'){
    const stuck=f.pending&&f.stuck[f.pending];
    if(stuck&&now-stuck.day<=1)stuck.next=level===undefined?'unknown':level===f.pending?'same':'other';
    delete f.pending;
    if(!f.expired||level!==undefined&&level!==f.failed)delete f.failed;
    delete f.expired;
  }
  if(key==='win')delete f.failed;
  if(key==='start'||key==='videoContinue'){
    for(const trigger of followUps){
      const first=f.first[trigger];
      if(first!==undefined&&now-first<=1&&(key==='start'||trigger==='reward'))f.next[trigger]??=key;
    }
  }
  if(moments.includes(key as Moment))f.first[key as Moment]??=now;
  if((key==='flower'||key==='allCats')&&!f.visits[key]){
    const before=now-f.since>=7?days.filter(d=>indexOf(d.day)>=now-7).length-1:undefined;
    f.visits[key]={before,after:0,tomorrow:false};
  }
  row[key]=(row[key]??0)+1;
}

// 每次从独立键读最新值，切回另一个页面不会用旧计数覆盖新计数。
export function createRetention(storage:StoragePort,hasSave:()=>boolean,now=()=>Date.now()){
  return (event:RetentionEvent)=>{
    try{
      const day=beijing(now()),raw=storage.read();
      const log:Ledger=raw?readLedger(raw):{first:day,fresh:!hasSave(),days:[]};
      let row=log.days[log.days.length-1];
      if(row&&row.day>day)return;
      const newDay=!row||row.day!==day;
      if(newDay){
        const first=indexOf(log.first),today=indexOf(day);
        // 永久保留首月，滚动保留最近九十个完整日和当天。空白日期不占条目。
        log.days=log.days.filter(d=>indexOf(d.day)<=first+30||indexOf(d.day)>=today-90);
        row={day};
        log.days.push(row);
      }else if(event==='open'&&log.flow)return;
      const flow=log.flow??={since:indexOf(day),old:!!raw||!log.fresh,first:{},next:{},visits:{},stuck:{}};
      observe(flow,log.days,row,event,newDay);
      storage.write(JSON.stringify(log));
    }catch{ /* 存储被禁用、已满或内容损坏时，保留原文并跳过本次统计。 */ }
  };
}

export function retentionSample(raw:string,capturedAt:number):Sample{
  const ledger=readLedger(raw);
  if(!Number.isSafeInteger(capturedAt)||beijing(capturedAt)<ledger.days[ledger.days.length-1].day)
    throw Error('导出时间早于记录');
  return {capturedAt,ledger};
}

function emptyDay(day:string){
  return {day,active:0,...Object.fromEntries(counters.map(k=>[k,0])) as Record<typeof counters[number],number>,
    timeout:0,stuck:0,roomUsers:0,gardenUsers:0,wishUsers:0,adUsers:0,shownUsers:0,rewardUsers:0,
    nextDayEligible:0,nextDayReturns:0,giftEligible:0,giftReturns:0};
}
function ratio(n:number,total:number){return total?n/total:null;}
function bucket(){return {eligible:0,retained:0,rate:null as number|null};}
function group(){return {D1:bucket(),D7:bucket(),D30:bucket()};}

function tally(b:ReturnType<typeof bucket>,yes:boolean){
  b.eligible++;
  if(yes)b.retained++;
  b.rate=ratio(b.retained,b.eligible);
}
function stuckBucket(){return {...bucket(),same:0,other:0,unknown:0};}
function followBucket(){return {...bucket(),start:0,videoContinue:0};}
function behavior(){
  const following=Object.fromEntries(followUps.map(key=>[key,followBucket()])) as Record<Follow,ReturnType<typeof followBucket>>;
  return {
    profiles:0,
    firstWeek:Object.fromEntries(introductions.map(key=>[key,{...bucket(),meanDay:null as number|null}])),
    throughNextDay:{...following,stuck:stuckBucket()},
    stuckByLevel:{} as Record<number,ReturnType<typeof stuckBucket>>,
    arrivals:Object.fromEntries(arrivals.map(key=>[key,{D1:bucket(),fullWeeks:0,beforeDays:0,afterDays:0,
      meanBefore:null as number|null,meanAfter:null as number|null}])),
  };
}
function summarize(result:ReturnType<typeof behavior>,f:Flow,cutoff:number){
  result.profiles++;
  if(cutoff-f.since>=7)for(const key of introductions){
    const first=f.first[key],b=result.firstWeek[key];
    const days=first!==undefined?first-f.since:Infinity;
    tally(b,days<7);
    if(days<7)b.meanDay=((b.meanDay??0)*(b.retained-1)+days)/b.retained;
  }
  for(const key of followUps){
    if(f.first[key]===undefined||cutoff-f.first[key]<=1)continue;
    const b=result.throughNextDay[key],action=f.next[key];
    tally(b,!!action);
    if(action)b[action]++;
  }
  for(const [level,marker] of Object.entries(f.stuck)){
    if(cutoff-marker.day<=1)continue;
    const counts=[result.stuckByLevel[+level]??=stuckBucket()];
    if(+level===f.firstStuck)counts.push(result.throughNextDay.stuck);
    for(const b of counts){
      tally(b,!!marker.next);
      if(marker.next)b[marker.next]++;
    }
  }
  for(const key of arrivals){
    const visit=f.visits[key];
    if(!visit)continue;
    const b=result.arrivals[key],age=cutoff-f.first[key]!;
    if(age>1)tally(b.D1,visit.tomorrow);
    if(age>7&&visit.before!==undefined){
      b.fullWeeks++;b.beforeDays+=visit.before;b.afterDays+=visit.after;
      b.meanBefore=b.beforeDays/b.fullWeeks;b.meanAfter=b.afterDays/b.fullWeeks;
    }
  }
}

// 只供本地脚本调用。一个独立档案一份快照，不创建可跟踪个人的标识。
export function reportRetention(input:Sample[]){
  const samples=input.map(s=>retentionSample(JSON.stringify(s.ledger),s.capturedAt));
  const cohort=group(),groups=new Map<string,ReturnType<typeof group>>();
  const byDate=new Map<string,ReturnType<typeof emptyDay>>();
  const since=samples.reduce((max,s)=>Math.max(max,indexOf(beijing(s.capturedAt))),-Infinity)-90;
  const flows={fresh:behavior(),existing:behavior(),unobserved:0};
  let newProfiles=0;
  for(const {ledger,capturedAt} of samples){
    const cutoff=indexOf(beijing(capturedAt)),first=indexOf(ledger.first);
    if(ledger.flow)summarize(ledger.flow.old?flows.existing:flows.fresh,ledger.flow,cutoff);
    else flows.unobserved++;
    const rows=new Map(ledger.days.map(d=>[indexOf(d.day),d]));
    if(ledger.fresh){
      newProfiles++;
      const byFirst=groups.get(ledger.first)??group();
      groups.set(ledger.first,byFirst);
      for(const n of [1,7,30] as const){
        if(first+n>=cutoff)continue;
        for(const item of [cohort,byFirst]){
          const target=item[`D${n}`];
          tally(target,rows.has(first+n));
        }
      }
    }
    for(const [date,row] of rows){
      if(date<since)continue;
      const totals=byDate.get(row.day)??emptyDay(row.day);
      totals.active++;
      for(const key of counters)totals[key]+=row[key]??0;
      totals.timeout+=row.timeout??0;
      totals.stuck+=row.stuck??0;
      if(row.room)totals.roomUsers++;
      if(row.garden)totals.gardenUsers++;
      if(row.wish)totals.wishUsers++;
      if(row.ad)totals.adUsers++;
      if(row.shown)totals.shownUsers++;
      if(row.reward)totals.rewardUsers++;
      if(row.leave&&date+1<cutoff){
        totals.nextDayEligible++;
        if(rows.get(date+1)?.return)totals.nextDayReturns++;
      }
      if(row.giftLeave&&date+1<cutoff){
        totals.giftEligible++;
        if(rows.get(date+1)?.giftReturn)totals.giftReturns++;
      }
      byDate.set(row.day,totals);
    }
  }
  const daily=[...byDate.values()].sort((a,b)=>a.day.localeCompare(b.day)).map(d=>({...d,
    startsPerActive:d.start/d.active,roomRate:d.roomUsers/d.active,gardenRate:d.gardenUsers/d.active,
    wishRate:d.wishUsers/d.active,adRate:d.adUsers/d.active,shownRate:d.shownUsers/d.active,
    rewardRate:d.rewardUsers/d.active,nextDayRate:ratio(d.nextDayReturns,d.nextDayEligible),giftRate:ratio(d.giftReturns,d.giftEligible),
  }));
  return {samples:samples.length,newProfiles,existingProfiles:samples.length-newProfiles,cohort,
    byFirstDay:Object.fromEntries(groups),behavior:flows,daily};
}
