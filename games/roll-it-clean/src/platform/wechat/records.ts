import type { Records } from '../../core/records';
declare const wx:any;
export function createRecordStorage(key:string){return {read:()=>wx.getStorageSync(key),write:(records:Records)=>wx.setStorageSync(key,records)};}
