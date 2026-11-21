import type {Level,Ribbon} from '../core/game';

type PaperRow=readonly [axis:Ribbon['axis'],x:number,y:number,length:number,width:number,
 from:Ribbon['from'],z:number,color:number];

// 中央横梁压住两根竖纸，卷走后左右各开一条路，下面的短条可以交替取。
const windowCrossbar:readonly PaperRow[]=[
 ['v',96,101,373,30,'start',10,0],
 ['v',231,101,373,30,'end',11,2],
 ['h',26,143,117,28,'end',1,0],
 ['h',26,221,113,28,'start',4,1],
 ['h',34,340,112,28,'end',5,3],
 ['h',35,417,102,28,'start',6,2],
 ['h',207,162,122,28,'end',3,1],
 ['h',202,238,127,28,'start',7,0],
 ['h',212,352,105,28,'end',8,1],
 ['h',211,431,103,28,'start',9,3],
 ['h',26,290,308,34,'start',12,2],
 ['h',132,510,92,30,'end',2,3],
];

// 第 7 关的横梁可直接取，揭开牛皮卷前已有上、中、下三个入口。
const fanColors=[3,1,4,4,0,2,0,1,2,4,1,3,3,2,0] as const;
// 第 10 关右侧扇组的斜带盖住牛皮卷，先放出长纸才能凑第三卷。
const vaseColors=[0,3,0,2,1,0,2,3,1,3,0,0,0,1,2] as const;

export function shapeVaseLevels(level:Level):Level{
 if(level.id===6){
  const ribbons=windowCrossbar.map(([axis,x,y,length,width,from,z,color],i)=>({
   id:`m6-${i+1}`,axis,x,y,length,width,from,z,color,
  }));
  return {...level,ribbons};
 }
 if(level.id===7){
  return {...level,ribbons:level.ribbons.map((ribbon,i)=>({
   ...ribbon,color:fanColors[i],
   ...(ribbon.id==='m7-14'?{x:30,y:281,length:295,width:28,z:16,from:'start' as const}:{}),
  }))};
 }
 if(level.id===10){
  return {...level,ribbons:level.ribbons.map((ribbon,i)=>({
   ...ribbon,color:vaseColors[i],
   ...(ribbon.id==='m10-8'?{x:ribbon.x-22,y:ribbon.y-6,length:ribbon.length+26,angle:-7}:{}),
  }))};
 }
 return level;
}
