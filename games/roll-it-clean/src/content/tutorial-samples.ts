import {defineWholeLevel,sampleIdentity} from '../core/content';
import type {Ribbon} from '../core/game';
import {paperPoint} from '../core/geometry';
import {sampleCopy} from '../copy';

// 正式候选样板坐标；与设计JSON、旧1–20关及diagnostics分开，不进入微信默认入口。
const t1:Ribbon[]=[
 {id:'lower',x:80,y:220,length:170,width:32,axis:'h',from:'start',z:0,color:0},
 {id:'cover',x:85,y:170,length:130,width:32,axis:'v',from:'end',z:1,color:2},
 {id:'free',x:220,y:350,length:90,width:32,axis:'h',from:'end',z:0,color:1},
];
const diagonal:Ribbon={id:'diagonal',x:70,y:135,length:170,width:32,angle:25,axis:'h',from:'start',z:0,color:0};
const crossing=paperPoint(diagonal,39,-45);
const t2:Ribbon[]=[
 diagonal,
 {id:'cover',...crossing,length:110,width:32,angle:115,axis:'h',from:'end',z:1,color:2},
 {id:'outlet',x:60,y:360,length:150,width:32,axis:'h',from:'start',z:0,color:3},
 {id:'gate',x:260,y:335,length:80,width:32,axis:'v',from:'start',z:0,color:1},
 {id:'free-upper',x:240,y:90,length:70,width:32,axis:'h',from:'start',z:0,color:5},
 {id:'free-lower',x:95,y:485,length:110,width:32,axis:'h',from:'end',z:0,color:4},
];
// 幕内几何号不是主线进度；身份由T1/T2、stageId及独立存档槽确定。
export const tutorialSamples=[t1,t2].map((ribbons,i)=>({
 ...defineWholeLevel(sampleIdentity,i===0?'T1':'T2',i===0?sampleCopy.t1:sampleCopy.t2,[{stageId:i===0?'T1-s1':'T2-s1',level:{id:1001+i,ribbons}}]),
 rulesPolicy:'tutorial-protected' as const,
}));
