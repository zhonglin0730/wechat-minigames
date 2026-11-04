import type { Level, Ribbon } from './game';
// 固定编织图纸：上端两入口，斜带逐层相压，横桥把两侧的出口依赖接起来。
// 配置只在加载时展开，无随机数；规则、碰撞、出口仍完全使用 game.ts。
const patterns = [
 {id:11,rows:7,lean:0,bend:0,bridges:[214,438]},
 {id:12,rows:8,lean:2,bend:3,bridges:[208,432]},
 {id:13,rows:9,lean:-2,bend:4,bridges:[220,446]},
 {id:14,rows:10,lean:1,bend:-3,bridges:[204,424]},
 {id:15,rows:11,lean:0,bend:5,bridges:[226,440]},
 {id:16,rows:12,lean:2,bend:-4,bridges:[212,430]},
 {id:17,rows:13,lean:-1,bend:3,bridges:[218,448]},
 {id:18,rows:14,lean:1,bend:-5,bridges:[202,434]},
 {id:19,rows:15,lean:-2,bend:4,bridges:[224,442]},
 {id:20,rows:16,lean:0,bend:-3,bridges:[210,426]},
];
function strip(id:string,cx:number,cy:number,length:number,angle:number,z:number,color:number,from:'start'|'end'):Ribbon {
 const width=30,a=angle*Math.PI/180;
 return {id,x:cx-Math.cos(a)*length/2+Math.sin(a)*width/2,y:cy-Math.sin(a)*length/2-Math.cos(a)*width/2,length,width,angle,axis:'h',z,color,from};
}
export const difficultyLevels:Level[]=patterns.map(({id,rows,lean,bend,bridges})=>{
 const ribbons:Ribbon[]=[];
 for(let i=0;i<rows;i++){
  const cy=92+i*436/(rows-1),angle=70+(i%3)*15+lean,offset=bend*Math.sin(i*Math.PI/2);
  for(const side of [0,1])ribbons.push(strip(`${side?'right':'left'}-${i+1}`,side?258-offset:102+offset,cy,142+(i%2)*12,side?180-angle:angle,rows-i,(i*2+side+id)%6,'end'));
 }
 bridges.forEach((cy,i)=>ribbons.push(strip(`bridge-${i+1}`,180,cy,250,0,rows-(cy-92)*(rows-1)/436+.2,i?3:0,i?'end':'start')));
 return {id,ribbons};
});
