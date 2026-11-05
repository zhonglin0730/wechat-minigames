import {defineWholeLevel} from '../core/content';
import type {Ribbon} from '../core/game';

// 仅Web专项入口；原A07/A08三条定义逐字段保留，不进入主线/微信包。
export const originalHitRibbons:Ribbon[]=[
 {id:'base',x:100,y:150,length:160,width:30,axis:'h',from:'start',z:0,color:0},
 {id:'middle',x:120,y:120,length:130,width:30,axis:'v',from:'end',z:1,color:1},
 {id:'top',x:180,y:120,length:130,width:30,axis:'v',from:'end',z:2,color:2},
];
const free:Ribbon={id:'free',x:20,y:400,length:60,width:30,axis:'h',from:'end',z:0,color:3};
const base=originalHitRibbons[0];
const cases:Record<string,Ribbon[]>={
 original:[...originalHitRibbons,free],
 fairness:[...originalHitRibbons,free,
  {...base,id:'adjacent-left',x:20,y:300,length:60,from:'end'},
  {...base,id:'adjacent-right',x:95,y:300,length:60,z:1,color:4},
  {...base,id:'gate',x:220,y:300,length:30,color:5},
 ],
 stacked:[{...base,id:'lower',length:120},{...base,id:'upper',length:120,z:2,color:2},free],
 occluded:[base,{...base,id:'cover',x:90,y:100,length:160,width:50,axis:'v',from:'end',z:2,color:2},free],
};
export const hitFixtures=Object.entries(cases).map(([id,ribbons])=>defineWholeLevel({contentVersion:'fixture-p1-09-v1',rulesVersion:'whole-v1.1',progressSlot:`roll-it-clean:save:fixtures:p1-09:${id}`},id,'卷端输入复核',[{stageId:'board',level:{id:4,ribbons}}]));
