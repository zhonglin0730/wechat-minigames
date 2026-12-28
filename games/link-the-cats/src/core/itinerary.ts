export const destinations=[
  '晚风渔港','纸鸢工坊','莓果小院','苔藓花园','桂花茶寮','流星山丘',
  '白帆渡口','贝壳邮局','蜂蜜木屋','薄荷河岸','山茶小镇','月牙沙丘',
  '风铃长街','木偶剧场','琥珀壁炉','紫藤隧道','青瓷小馆','星砂海湾',
  '夏日灯塔','落叶书局','南瓜小屋','雨后森林','柚子温泉','极光雪原',
  '候鸟驿站','彩纸集市','橡果阁楼','萤火草地','云间茶铺','烟花码头',
  '海盐风车','雪绒织坊','壁炉夜话','向日葵田','落樱茶会','蓝月天台',
  '晨雾孤岛','风筝小巷','栗子旅馆','云杉营地','梅子山房','银河列车','归家的灯',
];
export const voyageStart=141,stationSize=20;
export const stationCount=destinations.length;
export const lastStop=voyageStart-1+stationSize*stationCount;
export const stationIndex=(n:number)=>Math.floor((n-voyageStart)/stationSize);
export const firstStop=(page:number)=>voyageStart+page*stationSize;
export const travelId=(n:number)=>n<=72?String(n):n<=140?'journey-'+(n-72):'trip-'+n;
export const destination=(n:number)=>destinations[stationIndex(n)];
export function tripNumber(id:string){
  const n=Number(id.slice(5));
  return n>140&&n<=lastStop&&Number.isInteger(n)&&id==='trip-'+n?n:0;
}

// Keep the first stamp local to its room. Visiting challenges change at
// every stop and on each return to the same room.
const visits=[[0,1,3,5],[0,2,5,3],[0,4,1,2],[0,5,2,4],[0,3,4,1]];
export const stampSlots=[2,7,12,17];
export const totalStamps=stampSlots.length*stationCount;
export function stampAt(n:number){
  if(n<voyageStart||n>lastStop)return 0;
  const station=stationIndex(n);
  const slot=stampSlots.indexOf(n-firstStop(station)+1);
  if(slot<0)return 0;
  const route=visits[Math.floor(station/6)%visits.length];
  return (station+route[slot])%6+1;
}

type Records=Record<string,{stamp?:true}>;
export function stampCount(records:Records,page:number){
  const base=firstStop(page)-1;
  return stampSlots.filter(i=>records[travelId(base+i)]?.stamp).length;
}
export function missingStamp(records:Records,through:number){
  for(let page=0;firstStop(page)<=through;page++){
    for(const slot of stampSlots){
      const n=firstStop(page)+slot-1;
      if(n>through)return;
      if(!records[travelId(n)]?.stamp)return n;
    }
  }
}
