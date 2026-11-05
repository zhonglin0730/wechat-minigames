/** 本地合同用设备时钟模拟服务器北京时间；正式账号日额留给P3。 */
export function localServerDay(now:number){return new Date(now+8*3600000).toISOString().slice(0,10);}

import type {ServerAccept} from '../core/daily';
export function createLocalServerAccept(day:()=>string,online:()=>boolean=()=>true):ServerAccept {
 const receipts=new Map<string,string>();
 return event=>{
  if(!online())return {accepted:false};
  let serverDay=receipts.get(event.eventId);if(!serverDay){serverDay=day();receipts.set(event.eventId,serverDay);}
  return {accepted:true,serverDay};
 };
}
