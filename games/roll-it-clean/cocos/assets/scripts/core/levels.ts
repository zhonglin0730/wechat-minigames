import type { Level, Ribbon } from './game';
const h = (id: string,x: number,y: number,length: number,color: number,z: number,from: 'start'|'end' = 'start',width = 28): Ribbon => ({id,x,y,length,width,color,z,from,axis:'h'});
const v = (id: string,x: number,y: number,length: number,color: number,z: number,from: 'start'|'end' = 'start',width = 24): Ribbon => ({id,x,y,length,width,color,z,from,axis:'v'});
// 手工编排：短压条、出口门、桥和出口横闩承担不同依赖，不随机生成。
const fan=(count:number)=>Array.from({length:count},(_,i)=>v(`r${i}`,35+i*45,170+(i%3)*15,240-(i%3)*15,(i+1)%6,0));
const long=()=>h('long',24,300,276,0,1);
const key=()=>v('key',60,270,85,2,3,'end',20);
const gate=()=>v('gate',318,288,76,4,0);
const latch=()=>h('latch',308,430,36,1,1);
const side=()=>v('side',14,520,65,5,0,'start',20);
const bridge=()=>h('bridge',24,220,276,5,1,'end');
const bridgeKey=()=>v('bridgeKey',195,195,65,3,3,'end',20);
export const levels: Level[] = [
 {id:1,ribbons:[h('a',52,273,250,0,1),v('b',216,216,144,2,2,'end'),v('c',100,380,85,3,0)]},
 {id:2,ribbons:[h('a',50,280,170,0,1),v('gate',260,266,95,2,0),h('side',45,460,90,5,0,'end')]},
 {id:3,ribbons:[...fan(5),long(),key(),side()]},
 {id:4,ribbons:[...fan(4),long(),key(),gate(),side()]},
 {id:5,ribbons:[...fan(6),long(),key(),gate(),latch(),side()]},
 {id:6,ribbons:[...fan(5),long(),key(),gate(),latch(),h('exitBar',28,480,205,3,0),side()]},
 {id:7,ribbons:[...fan(6),long(),key(),gate(),bridge(),bridgeKey(),side()]},
 {id:8,ribbons:[...fan(6),long(),key(),gate(),latch(),bridge(),bridgeKey(),side()]},
 {id:9,ribbons:[...fan(6),long(),key(),gate(),latch(),bridge(),bridgeKey(),h('exitBar',28,480,160,3,0),side()]},
 {id:10,ribbons:[...fan(6),long(),key(),gate(),latch(),bridge(),bridgeKey(),h('exitBar',28,470,160,3,0),h('exitBar2',158,510,140,4,0,'end'),side()]}
];
