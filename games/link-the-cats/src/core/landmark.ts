import {firstStop,lastStop,stationCount,stationIndex,stationSize,travelId,voyageStart} from './itinerary.ts';
import type {ActionResult,Board,RunState} from './types.ts';

// Each stop teaches two moves separately, then braids them into its last board.
// Codes index the geometry rules below; keep their order stable for saved games.
const stops=[
  ['银尾鱼','撒网','收网',42],['燕子鸢','升空','放线',13],['红莓果','摘果','装篮',35],
  ['四叶草','翻土','发芽',31],['桂花盏','采桂','沏茶',50],['小流星','追星','许愿',27],
  ['远帆','扬帆','出海',12],['珍珠贝','寻贝','合壳',65],['琥珀蜜','采蜜','归巢',25],
  ['薄荷叶','掐尖','漂叶',54],['山茶花','拾花','穿环',36],['月牙石','登丘','滑沙',17],
  ['小风铃','牵绳','摇铃',76],['木偶猫','提线','转身',16],['暖炉灯','添柴','生火',51],
  ['紫藤穗','穿廊','探花',73],['青瓷杯','拉坯','描边',60],['星砂瓶','筛沙','封瓶',53],
  ['塔灯','登塔','照海',18],['枫叶签','翻书','夹叶',30],['南瓜灯','挑瓜','刻花',86],
  ['露珠','穿林','接雨',21],['柚子','摘柚','漂香',34],['极光带','踏雪','追光',40],
  ['雁羽','起飞','列阵',10],['彩纸花','折角','铺开',64],['小橡果','摇树','捡果',15],
  ['萤火瓶','引路','聚光',75],['云纹盏','翻云','倒茶',37],['烟火簪','点火','绽放',14],
  ['风车','迎风','转轮',46],['雪团','滚雪','抱团',45],['余烬灯','添炭','拨火',56],
  ['向阳花','播种','向阳',81],['樱花笺','落花','接花',38],['蓝月石','望月','跨檐',23],
  ['雾海帆','破雾','靠岸',28],['纸风筝','收线','穿巷',52],['栗子','拾栗','开壳',83],
  ['云杉枝','攀树','搭帐',74],['梅花盏','采梅','封坛',85],['车票','铺轨','穿星',72],
  ['归家灯','过桥','点灯',41],
] as const;
export const keepsakes=stops.map(s=>s[0]);
export const keepsakeLevel=(page:number)=>firstStop(page)+stationSize-1;
export function latestKeepsake(records:Record<string,{keepsake?:true}>){
  for(let i=stationCount-1;i>=0;i--)if(records[travelId(keepsakeLevel(i))]?.keepsake)return i;
}
export function landmarkAt(n:number){
  if(n<voyageStart||n>lastStop)return;
  const slot=n%stationSize;
  if(slot!==8&&slot!==16&&slot!==0)return;
  const page=stationIndex(n),[name,a,b,code]=stops[page];
  return {page,name,a,b,first:Math.floor(code/10),second:code%10,slot,steps:slot?3:4};
}
export type Landmark=NonNullable<ReturnType<typeof landmarkAt>>;
export const secondMove=(t:Landmark,step:number)=>t.slot===16||!t.slot&&(step===1||step===2);
export const landmarkStep=(t:Landmark,step:number)=>secondMove(t,step)?t.second:t.first;
export const landmarkAction=(t:Landmark,step:number)=>secondMove(t,step)?t.b:t.a;
export const moveNames=['连同一层','竖距大于横距','横或竖隔至少 3 格','连不同层','横距大于竖距','横竖合计不超 2 格','连线拐两弯','连成直线','两张都不贴边'];
export function fitsMove(board:Board,rule:number,a:number,b:number,turns:number){
  const p=board.layout![a],q=board.layout![b],dx=Math.abs(p.x-q.x),dy=Math.abs(p.y-q.y);
  switch(rule){
    case 0:return p.z===q.z;
    case 1:return dy>dx;
    case 2:return Math.max(dx,dy)>=3;
    case 3:return p.z!==q.z;
    case 4:return dx>dy;
    case 5:return dx+dy<=2;
    case 6:return turns===2;
    case 7:return !turns;
    case 8:return [p,q].every(v=>v.x>0&&v.y>0&&v.x<board.cols-1&&v.y<board.rows-1);
    default:return false;
  }
}
export function visitLandmark(n:number,s:RunState,r:ActionResult){
  const t=landmarkAt(n),step=s.landmark??0;
  if(!t||step>=t.steps||r.kind!=='matched')return;
  const fits=(rule:number)=>fitsMove(s.board,rule,r.a!,r.b!,r.path!.turns);
  if(fits(landmarkStep(t,step)))s.landmark=step+1;
  else if(!t.slot&&step)s.landmark=Number(fits(t.first));
  if(s.landmark===0)delete s.landmark;
}
