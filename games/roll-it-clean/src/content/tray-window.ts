import type {Level} from '../core/game';

const windowColors:Partial<Record<number,string>>={
 11:'414332030202141',
 13:'310023102031022011212',
};

export function shapeWindowLevels(level:Level):Level{
 const colors=windowColors[level.id];
 if(!colors)return level;
 return {...level,ribbons:level.ribbons.map((r,i)=>{
  const ribbon={...r,color:Number(colors[i])};
  if(level.id===11){
   // The same crossbar pins down three independently usable exits.
   if(i===4||i===6)return {...ribbon,z:i===4?17:18,from:'start'};
   if(i===5)return {...ribbon,z:19};
   if(i===9)return {...ribbon,length:60};
  }
  if(level.id===13){
   // Two short side strips can be collected while the kraft cover remains pinned.
   if(i===7)return {...ribbon,x:178,y:312,length:150,angle:0,from:'start'};
   if(i===11)return {...ribbon,y:r.y+30};
   if(i===14)return {...ribbon,x:150,length:170};
  }
  return ribbon;
 })};
}
