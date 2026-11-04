import type { Level, Ribbon } from './game';
const h = (id: string,x: number,y: number,length: number,color: number,z: number,from: 'start'|'end' = 'start',width = 28): Ribbon => ({id,x,y,length,width,color,z,from,axis:'h'});
const v = (id: string,x: number,y: number,length: number,color: number,z: number,from: 'start'|'end' = 'start',width = 24): Ribbon => ({id,x,y,length,width,color,z,from,axis:'v'});
// 独立手工构图。方向同时决定卷边和出路，不能只看交叉点的上下层。
export const baselineLevels: Level[] = [
 {id:1,ribbons:[h('a',52,273,250,0,1),v('b',216,216,144,2,2,'end'),v('c',100,380,85,3,0)]},
 {id:2,ribbons:[h('a',50,280,170,0,1),v('gate',260,266,95,2,0),h('side',45,460,90,5,0,'end')]},
 // 偏心折角：短钥匙打开横梁，横梁释放向上、向下的两条长纸。
 {id:3,ribbons:[
  v('north',118,155,180,2,0,'end'),v('south',226,292,195,1,1),
  h('foot',190,456,130,4,0),h('long',70,300,230,0,2),
  v('key',72,267,78,3,3,'end'),h('side',28,520,95,5,0,'end')
 ]},
 // 左低右高的阶梯；右侧门只挡出路，并不压住横梁。
 {id:4,ribbons:[
  h('low',36,410,160,1,0,'end'),v('left',96,250,185,4,1,'end'),
  v('right',235,150,195,2,0,'end'),h('long',64,285,216,0,2),
  v('key',66,245,82,3,3,'end'),v('gate',313,278,110,5,0),
  h('side',210,505,115,2,0)
 ]},
 // 竖向主干与两侧横臂，底部出口横闩需从右边先抽走。
 {id:5,ribbons:[
  h('west',30,205,175,4,0,'end'),h('east',160,325,172,1,0),
  v('long',174,165,285,0,2),h('key',145,172,100,3,3),
  h('gate',145,500,150,2,1),v('side',45,430,120,5,0,'end'),
  v('toe',270,470,100,4,0)
 ]},
 // 两座错位横桥；上桥的出路隔着空隙被右侧竖门截住。
 {id:6,ribbons:[
  v('north',92,135,175,1,0,'end'),v('middle',200,260,220,4,0),
  h('heel',170,453,165,2,1),h('long',55,280,220,0,2),
  v('key',58,240,85,3,4,'end'),v('gate',310,245,145,5,0),
  h('lower',30,390,210,1,2,'end'),v('lowerKey',35,365,85,2,3,'end'),
  h('side',245,535,90,4,0)
 ]},
 // 向左出场的长梁与竖向支链交错，出口门还压住一条底纸。
 {id:7,ribbons:[
  v('north',200,125,170,2,0,'end'),v('south',120,265,220,1,1),
  h('base',35,455,175,5,0,'end'),h('long',85,270,230,0,3,'end'),
  v('key',275,225,95,3,4,'end'),v('gate',35,250,120,4,2,'end'),
  h('spur',23,340,145,2,0,'end'),
  h('topGate',20,180,120,5,1,'end'),v('topKey',80,150,90,2,2,'end'),h('side',245,525,85,1,0)
 ]},
 // 竖梁向上退出，顶门与右桥分别控制两条依赖链。
 {id:8,ribbons:[
  h('upperArm',45,240,155,1,0,'end'),h('lowerArm',170,395,160,4,0),
  v('long',178,195,285,0,3,'end'),h('key',150,435,100,3,4),
  h('gate',130,125,140,2,2),v('gateFoot',244,70,105,5,0,'end'),
  v('right',290,310,225,1,1),h('bridge',250,330,85,2,2),
  v('bridgeKey',310,295,85,4,5,'end'),h('side',25,535,115,5,0,'end')
 ]},
 // 不对称回折：下梁向右，左侧向下；上部横闩连着侧支。
 {id:9,ribbons:[
  v('north',100,290,200,2,0),v('south',205,110,230,1,0,'end'),
  h('foot',170,112,155,4,1),h('long',50,297,220,0,3),
  v('key',55,280,85,3,4),v('gate',310,195,155,5,2),
  h('arm',230,197,105,2,0),h('lower',30,172,205,1,2,'end'),
  v('lowerKey',35,155,85,4,3),v('tail',75,65,125,5,0,'end'),
  h('side',230,37,100,3,0)
 ]},
 // 三段折线：顶门、左门、底桥互相串接，入口分散在两端。
 {id:10,ribbons:[
  h('west',155,230,175,1,0),h('east',30,385,160,4,0,'end'),
  v('long',158,190,300,0,3,'end'),h('key',110,450,100,3,4,'end'),
  h('gate',85,125,150,2,2,'end'),v('gateFoot',91,65,110,5,0,'end'),
  v('right',36,280,270,1,1),h('bridge',25,320,80,2,3,'end'),
  v('bridgeKey',21,270,95,4,5,'end'),h('bottom',40,520,265,5,2),
  v('bottomKey',271,480,90,2,4),v('tail',226,465,130,4,0),
  h('side',30,580,90,3,0,'end')
 ]}
];
