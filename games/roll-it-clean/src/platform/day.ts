/** 本地合同用设备时钟模拟服务器北京时间；正式账号日额留给P3。 */
export function localServerDay(now:number){return new Date(now+8*3600000).toISOString().slice(0,10);}
