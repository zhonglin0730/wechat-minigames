import type { Level, Ribbon } from './game';
import { difficultyLevels } from './difficulty-levels';
// 中点定位便于手工排布旋转纸带；角度是顺时针度数，卷边方向仍由 from 控制。
function strip(id:string,cx:number,cy:number,length:number,angle:number,z:number,color:number,from:'start'|'end'='start',width=30):Ribbon {
 const a=angle*Math.PI/180;
 return {id,x:cx-Math.cos(a)*length/2+Math.sin(a)*width/2,y:cy-Math.sin(a)*length/2-Math.cos(a)*width/2,length,width,angle,axis:'h',z,color,from};
}
// 每关独立构图：交叉处错开、端点外露；先辨认入口，再释放成组的支带。
export const levels:Level[]=[
 {id:1,ribbons:[strip('base',170,300,230,0,0,0,'start'),strip('key',220,300,110,90,1,2,'end'),strip('side',105,445,105,-15,0,3,'end')]},
 {id:2,ribbons:[strip('base',180,290,235,12,0,0,'start'),strip('key',210,290,125,-55,1,2,'end'),strip('arm',180,390,170,-18,0,1,'start'),strip('side',275,465,95,70,0,4,'start')]},
 {id:3,ribbons:[strip('north',140,245,140,-25,0,1,'end'),strip('south',220,370,145,-25,0,4,'start'),strip('spine',180,305,245,65,1,0,'start'),strip('key',160,260,125,-20,2,2,'start'),strip('foot',95,470,120,15,0,3,'start'),strip('side',280,490,95,80,0,5,'start')]},
 {id:4,ribbons:[strip('left',105,370,180,-55,0,1,'end'),strip('right',245,345,180,55,0,4,'start'),strip('beam',180,330,270,0,1,0,'start'),strip('hinge',220,290,170,-55,2,2,'start'),strip('foot',110,485,155,-10,0,3,'start'),strip('gate',285,445,130,80,1,5,'start'),strip('side',80,170,100,25,0,4,'start')]},
 {id:5,ribbons:[strip('upper',130,215,145,-20,0,1,'end'),strip('middle',180,310,175,-20,0,4,'start'),strip('lower',230,405,155,-20,0,3,'start'),strip('spine',180,310,300,65,1,0,'start'),strip('bridge',165,275,180,-30,2,2,'end'),strip('key',210,250,220,60,3,5,'end'),strip('foot',90,495,110,15,0,1,'start'),strip('side',280,505,100,80,0,4,'start')]},
 {id:6,ribbons:[strip('west',100,400,165,-55,0,1,'end'),strip('east',245,400,170,55,0,4,'start'),strip('low',180,380,270,5,1,0,'start'),strip('diagonal',180,305,265,-45,2,2,'start'),strip('upper',175,235,255,15,3,5,'start'),strip('key',245,205,150,-55,4,3,'start'),strip('foot',115,530,160,0,0,1,'start'),strip('side',315,535,95,90,0,4,'start'),strip('top',90,230,180,90,0,3,'end')]},
 {id:7,ribbons:[strip('upper',120,210,140,-20,0,1,'end'),strip('middle',180,320,190,-20,0,4,'start'),strip('lower',240,425,145,-20,0,3,'start'),strip('spine',180,315,325,65,1,0,'end'),strip('bridge',165,270,175,-30,2,2,'end'),strip('cross',205,250,230,60,3,5,'end'),strip('key',195,205,155,-20,4,3,'start'),strip('foot',80,505,105,10,0,1,'start'),strip('side',280,520,100,75,0,4,'end'),strip('top',85,120,100,-15,0,5,'end')]},
 {id:8,ribbons:[strip('west',100,425,180,-55,0,1,'end'),strip('east',250,425,180,55,0,4,'start'),strip('low',180,405,275,0,1,0,'start'),strip('rising',180,335,270,-45,2,2,'start'),strip('middle',175,265,255,20,3,5,'start'),strip('falling',185,195,235,-50,4,3,'start'),strip('cap',170,135,240,15,5,1,'start'),strip('key',265,110,110,-55,6,4,'start'),strip('foot',95,550,130,-10,0,3,'start'),strip('side',315,555,85,90,0,4,'start'),strip('top',65,75,85,15,0,5,'start')]},
 {id:9,ribbons:[strip('left',100,455,175,-55,0,1,'start'),strip('center',180,475,150,-70,0,4,'end'),strip('right',265,450,160,65,0,3,'start'),strip('low',180,425,285,5,1,0,'start'),strip('lowerCross',185,355,265,-45,2,2,'start'),strip('middle',175,285,270,20,3,5,'start'),strip('upperCross',185,215,250,-50,4,3,'start'),strip('cap',170,150,250,15,5,1,'start'),strip('key',245,115,150,-50,6,4,'start'),strip('foot',100,580,140,-5,0,1,'start'),strip('side',315,565,65,90,0,4,'start'),strip('top',65,70,85,60,0,5,'start')]},
 {id:10,ribbons:[strip('left',85,475,165,-65,0,1,'start'),strip('center',180,490,140,-75,0,4,'start'),strip('right',270,470,165,65,0,3,'end'),strip('low',180,445,290,5,1,0,'start'),strip('lowerCross',190,375,270,-45,2,2,'start'),strip('middle',170,305,270,20,3,5,'start'),strip('upperCross',190,235,255,-50,4,3,'start'),strip('cap',165,170,250,20,5,1,'start'),strip('neck',205,230,250,60,6,4,'end'),strip('key',180,290,250,-20,7,0,'start'),strip('foot',95,585,130,-5,0,1,'start'),strip('side',315,580,45,90,0,4,'start'),strip('top',65,110,85,60,0,5,'start')]},
 ...difficultyLevels
];
