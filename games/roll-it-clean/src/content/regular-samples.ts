import {defineWholeLevel,sampleIdentity} from '../core/content';
import type {Ribbon} from '../core/game';
import {paperPoint} from '../core/geometry';
import {sampleCopy} from '../copy';

const strip=(id:string,x:number,y:number,length:number,axis:'h'|'v',from:'start'|'end',z:number,color:number):Ribbon=>({id,x,y,length,width:32,axis,from,z,color});
// 只变换同一幕中的对称分区；六幕分别设计依赖，不能用此变换冒充新幕。
function turn(r:Ribbon,id:string,angle:number,cx:number,cy:number):Ribbon{
 const a=angle*Math.PI/180,p=paperPoint(r,0,0),dx=p.x-cx,dy=p.y-cy;
 return {...r,id,x:cx+dx*Math.cos(a)-dy*Math.sin(a),y:cy+dx*Math.sin(a)+dy*Math.cos(a),angle:(r.angle??(r.axis==='v'?90:0))+angle};
}
function mirror(r:Ribbon):Ribbon{
 // 关于x=180反射纸面；局部v随之反向，起点取原纸面另一侧。
 const p=paperPoint(r,0,r.width),a=r.angle??(r.axis==='v'?90:0);
 return {...r,id:`right-${r.id}`,x:360-p.x,y:p.y,angle:180-a};
}
// O1-s1：左右各一组局部交叉，支线可分别展开；没有跨区出口。
const left:Ribbon[]=[
 strip('key',16,60,156,'h','end',4,2),
 strip('spine',82,40,440,'v','end',3,0),
 strip('upper',16,200,156,'h','end',2,3),
 strip('lower',16,350,156,'h','end',2,1),
 strip('upper-link',38,180,130,'v','end',1,5),
 strip('lower-link',120,325,155,'v','end',1,4),
 strip('upper-tail',16,260,156,'h','end',0,1),
 strip('lower-tail',16,410,156,'h','end',0,3),
];
const o11=[...left.map(r=>({...r,id:`left-${r.id}`})),...left.map(mirror)];
// O1-s2：两根长轴互不依赖；短钥匙之后，各自释放六条可连续清理的横条。
const o12:Ribbon[]=[
 strip('left-key',28,55,100,'h','end',2,2),strip('left-long',70,30,500,'v','end',1,0),
 strip('left-a',20,125,142,'h','end',0,1),strip('left-b',35,190,130,'h','end',0,3),
 strip('left-c',16,255,155,'h','end',0,4),strip('left-d',30,320,136,'h','end',0,5),
 strip('left-e',20,385,150,'h','end',0,1),strip('left-f',35,450,125,'h','end',0,3),
 strip('right-key',232,55,100,'h','start',2,2),strip('right-long',258,30,500,'v','end',1,0),
 strip('right-a',198,105,142,'h','start',0,4),strip('right-b',195,170,130,'h','start',0,5),
 strip('right-c',189,235,155,'h','start',0,1),strip('right-d',194,300,136,'h','start',0,3),
 strip('right-e',190,365,150,'h','start',0,4),strip('right-f',200,430,125,'h','start',0,5),
];
// O2-s1：宽横钥匙共享三根分支轴；顶端另一入口也控制中央轴的出口。
const o21:Ribbon[]=[
 strip('shared-key',24,110,312,'h','start',2,2),strip('top-entry',130,22,90,'h','start',0,5),
 strip('left-branch',65,70,520,'v','end',1,0),strip('middle-branch',160,70,520,'v','end',1,3),strip('right-branch',255,70,520,'v','end',1,4),
 strip('left-a',24,170,130,'h','end',0,1),strip('right-a',210,170,125,'h','start',0,5),
 strip('left-b',24,240,130,'h','end',0,3),strip('right-b',210,240,125,'h','start',0,1),
 strip('left-c',24,310,130,'h','end',0,4),strip('right-c',210,310,125,'h','start',0,5),
 strip('left-d',24,380,130,'h','end',0,1),strip('right-d',210,380,125,'h','start',0,3),
 strip('left-e',24,450,130,'h','end',0,5),strip('right-e',210,450,125,'h','start',0,4),
 strip('shared-tail',24,520,312,'h','end',0,1),
];
// O2-s2：两条可自主先卷的短分支共同压住长轴，汇合后展开自由尾段。
const o22:Ribbon[]=[
 strip('upper-entry',100,58,160,'h','start',2,2),strip('lower-entry',100,324,160,'h','end',2,5),
 strip('common-long',164,12,590,'v','end',1,0),
 strip('tail-a',16,20,328,'h','start',0,1),strip('tail-b',110,96,150,'h','end',0,3),
 strip('tail-c',100,134,155,'h','start',0,4),strip('tail-d',120,172,125,'h','end',0,5),
 strip('tail-e',100,210,150,'h','start',0,1),strip('tail-f',110,248,130,'h','end',0,3),
 strip('tail-g',95,286,155,'h','start',0,4),strip('tail-h',115,362,140,'h','end',0,5),
 strip('tail-i',100,400,150,'h','start',0,1),strip('tail-j',120,438,125,'h','end',0,3),
 strip('tail-k',100,476,155,'h','start',0,4),strip('tail-l',105,514,140,'h','end',0,5),
 strip('tail-m',24,552,312,'h','start',0,1),
];
// O3-s1：上下两个扇面，各自观察斜交；上区向上出场，下区向下出场。
function diagonal(id:string,cx:number,cy:number,length:number,angle:number,color:number):Ribbon{
 const a=angle*Math.PI/180;
 return {...strip(id,cx-length/2*Math.cos(a)+16*Math.sin(a),cy-length/2*Math.sin(a)-16*Math.cos(a),length,'h','end',1,color),angle};
}
const fan:Ribbon[]=[
 strip('key',16,105,328,'h','start',2,2),
 diagonal('slant-a',70,170,220,75,0),diagonal('slant-b',143,170,220,85,3),
 diagonal('slant-c',216,170,220,95,4),diagonal('slant-d',289,170,220,105,5),
 strip('tail-a',20,180,100,'h','start',0,1),strip('tail-b',115,220,90,'h','start',0,4),
 strip('tail-c',190,180,100,'h','start',0,3),strip('tail-d',245,220,100,'h','start',0,1),
];
const o31=[...fan.map(r=>({...r,id:`upper-${r.id}`})),...fan.map(r=>turn(r,`lower-${r.id}`,180,180,320))];
// O3-s2：左区保留局部上下关系，两条无覆盖横条仍被右区的真实出口障碍挡住。
const o32:Ribbon[]=[
 strip('left-a',20,90,125,'h','start',0,0),strip('left-b',20,170,125,'h','start',0,1),
 strip('left-c',20,250,125,'h','start',0,3),strip('left-d',20,330,125,'h','start',0,4),
 strip('left-e',20,410,125,'h','start',0,5),strip('left-f',20,490,125,'h','start',0,0),
 strip('local-a',70,65,75,'v','end',1,2),strip('local-c',70,225,75,'v','end',1,4),
 strip('local-e',70,385,75,'v','end',1,1),strip('local-f',70,465,90,'v','end',1,3),
 strip('right-upper',215,100,125,'h','start',2,2),strip('right-lower',215,480,125,'h','start',2,5),
 strip('cross-gate',260,60,510,'v','end',1,0),
 strip('right-a',215,180,125,'h','start',0,1),strip('right-b',215,240,125,'h','start',0,3),
 strip('right-c',215,300,125,'h','start',0,4),strip('right-d',215,360,125,'h','start',0,5),
 strip('right-e',215,420,125,'h','start',0,1),
];
export const regularSamples=[['O1',sampleCopy.o1,[o11,o12]],['O2',sampleCopy.o2,[o21,o22]],['O3',sampleCopy.o3,[o31,o32]]].map(([id,name,boards],i)=>defineWholeLevel(sampleIdentity,id as string,name as string,(boards as Ribbon[][]).map((ribbons,j)=>({stageId:`${id}-s${j+1}`,level:{id:1101+i*2+j,ribbons}}))));
