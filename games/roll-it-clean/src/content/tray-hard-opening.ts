import type {Level,Ribbon} from '../core/game';

interface OpeningTuning {
 colors:string;
 bridges?:readonly [x:number,y:number,length:number,z:number,from:Ribbon['from'],width:number][];
}

// The second board delays its first set while remaining safe with three colors.
// On later boards, revealing the next matching color matters more than tapping any exposed end.
const openings:Partial<Record<number,OpeningTuning>>={
 2:{colors:'110022120',bridges:[
  [76,295,233,7,'start',25],
  [54,212,267,8,'end',25],
  [44,195,224,9,'end',25],
 ]},
 3:{colors:'122303032011'},
 4:{colors:'023311022301'},
 5:{colors:'042033042211413'},
 6:{colors:'121302133002'},
 7:{colors:'020321010123443004',bridges:[
  [85,49,180,0,'end',24],
  [148,292,161,-1,'end',24],
  [62,465,189,-2,'start',24],
 ]},
 8:{colors:'520212105401445'},
};

export function hardenOpeningLevel(level:Level):Level {
 const opening=openings[level.id];
 if(!opening)return level;
 const ribbons=[...level.ribbons];
 for(const [x,y,length,z,from,width] of opening.bridges??[]){
  ribbons.push({id:`m${level.id}-${ribbons.length+1}`,x,y,length,z,from,width,axis:'h',color:0});
 }
 return {...level,ribbons:ribbons.map((r,i)=>({...r,color:Number(opening.colors[i])}))};
}

export function retuneSixthLevel(level:Level):Level {
 if(level.id!==6)return level;
 const baffles:Ribbon[]=[
  {id:'m6-13',axis:'h',x:81,y:193,length:204,from:'end',z:0,width:22,color:0},
  {id:'m6-14',axis:'h',x:51,y:393,length:215,from:'start',z:13,width:23,color:0},
  {id:'m6-15',axis:'v',x:181,y:120,length:370,from:'end',z:-1,width:23,color:0},
 ];
 const colors='432110020424133';
 return {...level,ribbons:[...level.ribbons,...baffles].map((r,i)=>({...r,color:Number(colors[i])}))};
}
