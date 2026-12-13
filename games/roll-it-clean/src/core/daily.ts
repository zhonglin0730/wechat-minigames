import type {ChallengeSnapshot} from './snapshot';
import type {RecruitmentData} from './recruitment';
import type {StorageEvent} from './storage-game';
import {LOCAL_ACCOUNT_ID} from './permanent-rewards';
import {windmillDeals} from '../content/windmill-deals';
import {relayDeals} from '../content/relay-deals';
import {PAPER_COLOR_COUNT} from './game';

export const DAILY_TICKET_RULE={tickets:1,requiredDistinct:2,maxClaimsPerDay:1,unlocksAfterMainLevel:8} as const;
export const FEATURED_LIST_VERSION='featured-fixture-list-v1';
interface LegacyFeaturedQuestion {questionDate:string;listVersion:typeof FEATURED_LIST_VERSION;questionId:'placeholder-main-1';}
const PREVIOUS_FEATURED_TRAY_VERSION='featured-tray-list-v2';
const previousFeaturedTrayLevels=[9,15,6,16,7,12,14,10,17,11] as const;
export const FEATURED_TRAY_LIST_VERSION='featured-tray-list-v3';
export const PREVIOUS_WINDMILL_TRAY_LIST_VERSION='featured-tray-windmill-v1';
export const FOUR_WEEK_WINDMILL_TRAY_LIST_VERSION='featured-tray-windmill-v2';
export const EXIT_RULE_WINDMILL_VERSION='featured-tray-windmill-v3';
export const FIXED_GOAL_WINDMILL_VERSION='featured-tray-windmill-v4';
export const WINDMILL_TRAY_LIST_VERSION='featured-tray-windmill-v5';
const previousWindmillTrayLevels=[7,9,12,11,17,16,8] as const;
const windmillTrayLevels=[
 10,22,13,29,17,16,8,
 7,27,31,19,14,48,11,
 12,36,18,40,23,54,15,
 9,33,20,45,26,60,42,
] as const;
// 每七盘由较短题开场，穿插遮挡与留格，末盘回到较松的节奏。
const featuredTrayLevels=[
 9,22,13,31,17,40,11,
 10,27,16,36,19,48,14,
 12,29,18,42,23,54,15,
 7,33,20,45,26,60,8,
] as const;
const windmillVersions=[PREVIOUS_WINDMILL_TRAY_LIST_VERSION,FOUR_WEEK_WINDMILL_TRAY_LIST_VERSION,EXIT_RULE_WINDMILL_VERSION,FIXED_GOAL_WINDMILL_VERSION,WINDMILL_TRAY_LIST_VERSION] as const;
type FeaturedTrayVersion=typeof PREVIOUS_FEATURED_TRAY_VERSION|typeof FEATURED_TRAY_LIST_VERSION|typeof windmillVersions[number];
type FeaturedTrayLevelNumber=(typeof featuredTrayLevels|typeof previousFeaturedTrayLevels)[number];
export interface FeaturedTrayQuestion {questionDate:string;listVersion:FeaturedTrayVersion;questionId:`main-${FeaturedTrayLevelNumber}`;}
export type FeaturedQuestion=LegacyFeaturedQuestion|FeaturedTrayQuestion;
export interface FeaturedTrayRun {liftFromEvent?:number;events:StorageEvent[];elapsedMs:number;hint?:string;}
export interface BundleRelay {
 deal:number;
 colors:[number,number];
 run?:{choice:0|1;challengeId:string;tray:FeaturedTrayRun};
}
export interface CompletionEvent {
 type:'level_completed';eventId:string;challengeId:string;canonicalIdentity:string;
 entryMode:'main'|'replay'|'daily_featured';questionDate:string|null;
}
export interface ServerAcceptance {accepted:boolean;serverDay?:string;}
export type ServerAccept=(event:CompletionEvent)=>ServerAcceptance;
export interface AcceptedCompletion {event:CompletionEvent;completionDay:string;taskUnlocked:boolean;}
export interface DailyData {
 version:1;accountId:'local-development-account';pending:CompletionEvent[];accepted:AcceptedCompletion[];ticketGrants:string[];
 featuredRecords:Record<string,number>;active:{question:FeaturedQuestion;challengeId:string;snapshot:ChallengeSnapshot|null;tray?:FeaturedTrayRun}|null;
 featuredCraftGoals?:Record<string,true>;
 featuredCraftBests?:Record<string,number>;
 relay?:BundleRelay;
}
export function emptyDailyData():DailyData {return {version:1,accountId:LOCAL_ACCOUNT_ID,pending:[],accepted:[],ticketGrants:[],featuredRecords:{},active:null};}
function monthLengths(year:number){return [31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];}
export function isDay(value:unknown):value is string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const [y,m,d]=value.split('-').map(Number);
 return y>0&&m>=1&&m<=12&&d>=1&&d<=monthLengths(y)[m-1];
}
export function previousDay(day:string){
 const [year,month,date]=day.split('-').map(Number);
 if(date>1)return `${day.slice(0,8)}${String(date-1).padStart(2,'0')}`;
 if(month===1)return year>1?`${String(year-1).padStart(4,'0')}-12-31`:undefined;
 return `${day.slice(0,4)}-${String(month-1).padStart(2,'0')}-${monthLengths(year)[month-2]}`;
}
export function featuredQuestion(day:string):LegacyFeaturedQuestion {
 if(!isDay(day))throw Error('invalid-featured-day');
 return {questionDate:day,listVersion:FEATURED_LIST_VERSION,questionId:'placeholder-main-1'};
}
function dayNumber(day:string){
 if(!isDay(day))throw Error('invalid-featured-day');
 const [year,month,date]=day.split('-').map(Number),pastYears=year-1;
 // 719162 is the number of days from 0001-01-01 to 1970-01-01.
 return pastYears*365+Math.floor(pastYears/4)-Math.floor(pastYears/100)+Math.floor(pastYears/400)
  +monthLengths(year).slice(0,month-1).reduce((sum,days)=>sum+days,0)+date-1-719162;
}
// 旧日题按当时的题表回放。新日题的目标和纸色始终来自同一行、同一轮。
const rotationStart=dayNumber('2026-11-19');
function rotation(day:string){
 const days=windmillDeals.length,period=days*3;
 const n=((dayNumber(day)-rotationStart)%period+period)%period;
 const row=windmillDeals[n%days];
 return {level:row[0],deal:row[n<days?1:n<days*2?2:3]};
}
export function windmillDeal(question:FeaturedTrayQuestion){
 if(question.listVersion===WINDMILL_TRAY_LIST_VERSION)return rotation(question.questionDate).deal;
}
export function featuredTrayQuestion(day:string,listVersion:FeaturedTrayVersion=FEATURED_TRAY_LIST_VERSION):FeaturedTrayQuestion {
 if(listVersion===WINDMILL_TRAY_LIST_VERSION)return {questionDate:day,listVersion,questionId:`main-${rotation(day).level}`};
 const index=dayNumber(day);
 const decks={
  [FIXED_GOAL_WINDMILL_VERSION]:windmillTrayLevels,
  [EXIT_RULE_WINDMILL_VERSION]:windmillTrayLevels,
  [FOUR_WEEK_WINDMILL_TRAY_LIST_VERSION]:windmillTrayLevels,
  [PREVIOUS_WINDMILL_TRAY_LIST_VERSION]:previousWindmillTrayLevels,
  [PREVIOUS_FEATURED_TRAY_VERSION]:previousFeaturedTrayLevels,
  [FEATURED_TRAY_LIST_VERSION]:featuredTrayLevels,
 };
 const deck=decks[listVersion];
 const level=deck[(index%deck.length+deck.length)%deck.length];
 return {questionDate:day,listVersion,questionId:`main-${level}`};
}
export function isWindmillVersion(version:unknown):version is typeof windmillVersions[number]{
 return windmillVersions.some(v=>v===version);
}
export function completedWindmillQuestion(records:DailyData['featuredRecords'],day:string){
 for(const version of windmillVersions){
  const question=featuredTrayQuestion(day,version);
  if(records[featuredRecordKey(question)]!==undefined)return question;
 }
}
export function tomorrowWindmillQuestion(data:DailyData,day:string){
 if(day==='9999-12-31')return;
 const [year,month,date]=day.split('-').map(Number);
 const end=date===monthLengths(year)[month-1];
 const next=end&&month===12?`${String(year+1).padStart(4,'0')}-01-01`:
  end?`${day.slice(0,4)}-${String(month+1).padStart(2,'0')}-01`:`${day.slice(0,8)}${String(date+1).padStart(2,'0')}`;
 return scheduledWindmillQuestion(data,next);
}
export function scheduledWindmillQuestion(data:DailyData,day:string){
 const active=data.active?.question;
 if(active?.questionDate===day&&isFeaturedTrayQuestion(active)&&isWindmillVersion(active.listVersion))return active;
 return completedWindmillQuestion(data.featuredRecords,day)??featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION);
}
export function scheduledFeaturedTrayQuestion(data:DailyData,day:string):FeaturedTrayQuestion {
 const active=data.active?.question;
 if(active?.questionDate===day&&isFeaturedTrayQuestion(active))return active;
 const previous=featuredTrayQuestion(day,PREVIOUS_FEATURED_TRAY_VERSION);
 return data.featuredRecords[featuredRecordKey(previous)]!==undefined?previous:featuredTrayQuestion(day);
}
export function isFeaturedTrayQuestion(question:FeaturedQuestion):question is FeaturedTrayQuestion {
 return question.listVersion!==FEATURED_LIST_VERSION;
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
 if(!object(value)||!isDay(value.questionDate))return false;
 if(value.listVersion===FEATURED_LIST_VERSION)return value.questionId==='placeholder-main-1';
 return (value.listVersion===PREVIOUS_FEATURED_TRAY_VERSION||value.listVersion===FEATURED_TRAY_LIST_VERSION||isWindmillVersion(value.listVersion))
  &&value.questionId===featuredTrayQuestion(value.questionDate,value.listVersion).questionId;
}
function validFeaturedActive(value:unknown){
 if(!object(value)||!validQuestion(value.question)||!challenge(value.challengeId))return false;
 if(!isFeaturedTrayQuestion(value.question))return value.tray===undefined&&(value.snapshot===null||object(value.snapshot)&&value.snapshot.challengeId===value.challengeId);
 if(value.snapshot!==null)return false;
 const tray=value.tray;
 if(tray===undefined)return true;
 return validTray(tray,Number(value.question.questionId.slice(5)));
}
function validTray(tray:unknown,level:number){
 const ribbon=new RegExp(`^m${level}-[1-9]\\d*$`);
 return object(tray)&&typeof tray.elapsedMs==='number'&&Number.isFinite(tray.elapsedMs)&&tray.elapsedMs>=0&&
  (tray.hint===undefined||typeof tray.hint==='string'&&ribbon.test(tray.hint))&&Array.isArray(tray.events)&&tray.events.length<=20000&&tray.events.every(event=>{
   if(!object(event))return false;
   if(event.kind==='blocked'||event.kind==='take')return typeof event.id==='string'&&ribbon.test(event.id);
   return ['undo','expand','shuffle'].includes(String(event.kind))&&event.id===undefined;
  });
}
function validRelay(value:unknown){
 if(!object(value)||typeof value.deal!=='number'||!Number.isInteger(value.deal)||!relayDeals[value.deal]
  ||!Array.isArray(value.colors)||value.colors.length!==2||value.colors[0]===value.colors[1]
  ||!value.colors.every(c=>Number.isInteger(c)&&c>=0&&c<PAPER_COLOR_COUNT))return false;
 const run=value.run;
 return run===undefined||object(run)&&(run.choice===0||run.choice===1)&&challenge(run.challengeId)&&validTray(run.tray,relayDeals[value.deal][0]);
}
export function parseDailyData(value:unknown):DailyData {
 if(!object(value)||value.version!==1||value.accountId!==LOCAL_ACCOUNT_ID)throw Error('unsupported-daily-data');
 if(!Array.isArray(value.pending)||!value.pending.every(validEvent)||!Array.isArray(value.accepted)||!value.accepted.every(row=>object(row)&&validEvent(row.event)&&isDay(row.completionDay)&&typeof row.taskUnlocked==='boolean')
  ||!Array.isArray(value.ticketGrants)||!value.ticketGrants.every(k=>typeof k==='string')||!object(value.featuredRecords)
  ||!Object.entries(value.featuredRecords).every(([key,n])=>{try{const q=JSON.parse(key);return Array.isArray(q)&&validQuestion({questionDate:q[0],listVersion:q[1],questionId:q[2]})&&q.length===3&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n%100===0;}catch{return false;}})
  ||value.active!==null&&!validFeaturedActive(value.active)
  ||value.relay!==undefined&&!validRelay(value.relay))throw Error('invalid-daily-data');
 const data=clone(value) as unknown as DailyData,ids=[...data.pending.map(e=>e.eventId),...data.accepted.map(r=>r.event.eventId)];
 if(data.featuredCraftGoals!==undefined&&(!object(data.featuredCraftGoals)||Object.entries(data.featuredCraftGoals).some(([key,won])=>
  won!==true||!Object.hasOwn(data.featuredRecords,key)||!isWindmillVersion(JSON.parse(key)[1]))))throw Error('invalid-featured-craft-goals');
 if(data.featuredCraftBests!==undefined&&(!object(data.featuredCraftBests)||Object.entries(data.featuredCraftBests).some(([key,measure])=>
  !Number.isSafeInteger(measure)||measure<3||!Object.hasOwn(data.featuredRecords,key)||!isWindmillVersion(JSON.parse(key)[1]))))throw Error('invalid-featured-craft-bests');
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
