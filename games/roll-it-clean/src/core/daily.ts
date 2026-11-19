import type {ChallengeSnapshot} from './snapshot';
import type {RecruitmentData} from './recruitment';
import {LOCAL_ACCOUNT_ID} from './permanent-rewards';

export const DAILY_TICKET_RULE={tickets:1,requiredDistinct:2,maxClaimsPerDay:1,unlocksAfterMainLevel:8} as const;
export const FEATURED_LIST_VERSION='featured-fixture-list-v1';
export interface FeaturedQuestion {questionDate:string;listVersion:typeof FEATURED_LIST_VERSION;questionId:'placeholder-main-1';}
export interface CompletionEvent {
 type:'level_completed';eventId:string;challengeId:string;canonicalIdentity:string;
 entryMode:'main'|'replay'|'daily_featured';questionDate:string|null;
}
export interface ServerAcceptance {accepted:boolean;serverDay?:string;}
export type ServerAccept=(event:CompletionEvent)=>ServerAcceptance;
export interface AcceptedCompletion {event:CompletionEvent;completionDay:string;taskUnlocked:boolean;}
export interface DailyData {
 version:1;accountId:'local-development-account';pending:CompletionEvent[];accepted:AcceptedCompletion[];ticketGrants:string[];
 featuredRecords:Record<string,number>;active:({question:FeaturedQuestion;challengeId:string;snapshot:ChallengeSnapshot|null})|null;
}
export function emptyDailyData():DailyData {return {version:1,accountId:LOCAL_ACCOUNT_ID,pending:[],accepted:[],ticketGrants:[],featuredRecords:{},active:null};}
export function isDay(value:unknown):value is string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const [y,m,d]=value.split('-').map(Number),days=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
 return y>0&&m>=1&&m<=12&&d>=1&&d<=days[m-1];
}
export function featuredQuestion(day:string):FeaturedQuestion {
 if(!isDay(day))throw Error('invalid-featured-day');
 return {questionDate:day,listVersion:FEATURED_LIST_VERSION,questionId:'placeholder-main-1'};
}
export function featuredRecordKey(q:FeaturedQuestion){return JSON.stringify([q.questionDate,q.listVersion,q.questionId]);}
export function dailyTicketKey(accountId:string,day:string){return JSON.stringify([accountId,day,'daily_two_distinct_ticket']);}
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const challenge=(value:unknown):value is string=>typeof value==='string'&&/^challenge-[1-9]\d*$/.test(value);
function canonical(value:unknown){
 if(typeof value!=='string')return false;
 try{
  const set=JSON.parse(value);
  return Array.isArray(set)&&set.length>0&&set.every((layout,i)=>typeof layout==='string'&&(i===0||set[i-1]<layout)&&(()=>{
   const ribbons=JSON.parse(layout);return Array.isArray(ribbons)&&ribbons.length>0&&ribbons.every((r,i)=>typeof r==='string'&&(i===0||ribbons[i-1]<=r)&&(()=>{
    const t=JSON.parse(r);return Array.isArray(t)&&t.length===7&&[...t.slice(0,5),t[6]].every(n=>typeof n==='number'&&Number.isFinite(n))&&t[3]>0&&t[4]>0&&['start','end'].includes(t[5]);
   })());
  })());
 }catch{return false;}
}
function validEvent(value:unknown):value is CompletionEvent {
 return object(value)&&value.type==='level_completed'&&challenge(value.challengeId)&&value.eventId===`${value.challengeId}:level_completed`
  &&canonical(value.canonicalIdentity)&&['main','replay','daily_featured'].includes(String(value.entryMode))
  &&(value.entryMode==='daily_featured'?isDay(value.questionDate):value.questionDate===null);
}
function validQuestion(value:unknown):value is FeaturedQuestion {
 return object(value)&&isDay(value.questionDate)&&value.listVersion===FEATURED_LIST_VERSION&&value.questionId==='placeholder-main-1';
}
export function parseDailyData(value:unknown):DailyData {
 if(!object(value)||value.version!==1||value.accountId!==LOCAL_ACCOUNT_ID)throw Error('unsupported-daily-data');
 if(!Array.isArray(value.pending)||!value.pending.every(validEvent)||!Array.isArray(value.accepted)||!value.accepted.every(row=>object(row)&&validEvent(row.event)&&isDay(row.completionDay)&&typeof row.taskUnlocked==='boolean')
  ||!Array.isArray(value.ticketGrants)||!value.ticketGrants.every(k=>typeof k==='string')||!object(value.featuredRecords)
  ||!Object.entries(value.featuredRecords).every(([key,n])=>{try{const q=JSON.parse(key);return Array.isArray(q)&&validQuestion({questionDate:q[0],listVersion:q[1],questionId:q[2]})&&q.length===3&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n%100===0;}catch{return false;}})
  ||value.active!==null&&(!object(value.active)||!validQuestion(value.active.question)||!challenge(value.active.challengeId)||value.active.snapshot!==null&&(!object(value.active.snapshot)||value.active.snapshot.challengeId!==value.active.challengeId)))throw Error('invalid-daily-data');
 const data=clone(value) as unknown as DailyData,ids=[...data.pending.map(e=>e.eventId),...data.accepted.map(r=>r.event.eventId)];
 if(new Set(ids).size!==ids.length||new Set(data.ticketGrants).size!==data.ticketGrants.length
  ||data.ticketGrants.some(key=>!data.accepted.some(row=>row.taskUnlocked&&key===dailyTicketKey(data.accountId,row.completionDay)&&distinctCompleted(data,row.completionDay)>=DAILY_TICKET_RULE.requiredDistinct)))throw Error('invalid-daily-receipts');
 return data;
}
export function queueCompletion(data:DailyData,event:CompletionEvent):DailyData {
 const existing=data.pending.find(e=>e.eventId===event.eventId)??data.accepted.find(r=>r.event.eventId===event.eventId)?.event;
 if(existing){if((['type','eventId','challengeId','canonicalIdentity','entryMode','questionDate'] as const).some(key=>existing[key]!==event[key]))throw Error('completion-event-conflict');return data;}
 return {...data,pending:[...data.pending,event]};
}
/** D02按建议默认：仅接纳回执决定奖日；题日和客户端时钟均不参与归日。 */
export function completionDayFromAcceptance(reply:ServerAcceptance){
 if(!object(reply)||typeof reply.accepted!=='boolean')throw Error('invalid-server-acceptance');
 if(!reply.accepted)return undefined;
 if(!isDay(reply.serverDay))throw Error('invalid-server-completion-day');
 return reply.serverDay;
}
export function acceptCompletion(data:DailyData,eventId:string,reply:ServerAcceptance,taskUnlocked:boolean):DailyData {
 const event=data.pending.find(e=>e.eventId===eventId);if(!event)return data;
 const completionDay=completionDayFromAcceptance(reply);if(!completionDay)return data;
 return {...data,pending:data.pending.filter(e=>e.eventId!==eventId),accepted:[...data.accepted,{event,completionDay,taskUnlocked}]};
}
export function distinctCompleted(data:DailyData,day:string){return new Set(data.accepted.filter(row=>row.completionDay===day).map(row=>row.event.canonicalIdentity)).size;}
/** 精选按已接纳的题日累计。跨日重玩同一题只记一次。 */
const featuredDayCounts=new WeakMap<AcceptedCompletion[],number>();
export function featuredDays(data:DailyData):number{
 const cached=featuredDayCounts.get(data.accepted);
 if(cached!==undefined)return cached;
 const days=new Set<string>();
 for(const {event} of data.accepted)if(event.entryMode==='daily_featured'&&event.questionDate!==null)days.add(event.questionDate);
 featuredDayCounts.set(data.accepted,days.size);
 return days.size;
}
export function settleDailyTickets(data:DailyData,recruitment:RecruitmentData){
 if(!recruitment.firstRecruitmentTicketGranted||Object.values(recruitment.draws).some(r=>r.phase==='prepared'))return {daily:data,recruitment};
 const days=[...new Set(data.accepted.filter(row=>row.taskUnlocked).map(row=>row.completionDay))];
 const grants=days.filter(day=>distinctCompleted(data,day)>=DAILY_TICKET_RULE.requiredDistinct).map(day=>dailyTicketKey(data.accountId,day)).filter(key=>!data.ticketGrants.includes(key));
 return {daily:grants.length?{...data,ticketGrants:[...data.ticketGrants,...grants]}:data,
  recruitment:grants.length?{...recruitment,collection:{...recruitment.collection,freeTickets:recruitment.collection.freeTickets+grants.length*DAILY_TICKET_RULE.tickets}}:recruitment};
}
