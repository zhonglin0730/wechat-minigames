import type { Records } from '../../core/records';
export function createRecordStorage(key:string){return {read:()=>{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):{};},write:(records:Records)=>localStorage.setItem(key,JSON.stringify(records))};}
