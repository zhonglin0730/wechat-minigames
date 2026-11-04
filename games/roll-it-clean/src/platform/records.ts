import { parseRecords, type Records } from '../core/records';
export interface RecordStorage {read():unknown;write(records:Records):void;}
export function loadRecords(storage:RecordStorage):Records {try{return parseRecords(storage.read());}catch{return {};}}
export function saveRecords(storage:RecordStorage,records:Records):boolean {try{storage.write(records);return true;}catch{return false;}}
