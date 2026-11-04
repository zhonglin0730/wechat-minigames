declare const wx:any;
export function createRecordStorage(key:string){return {read:()=>wx.getStorageSync(key),write:(records:unknown)=>wx.setStorageSync(key,records)};}
