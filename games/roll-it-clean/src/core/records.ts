export type Records = Record<string,number>;
export function parseRecords(value:unknown):Records {
 if(typeof value!=='object'||value===null||Array.isArray(value))return {};
 return Object.fromEntries(Object.entries(value).filter(([key,n])=>/^[1-9]\d*$/.test(key)&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0));
}
export function totalScore(records:Records){return Object.values(records).reduce((sum,n)=>sum+n,0);}
export function mergeBest(records:Records,level:number,score:number){
 const previous=records[level]??0,delta=Math.max(0,score-previous);
 const bests=delta?{...records,[level]:score}:records;
 return {bests,total:totalScore(bests),delta,newRecord:delta>0};
}
