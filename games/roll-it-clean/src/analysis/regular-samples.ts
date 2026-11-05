// 离线审阅用，不进入运行时入口。依赖复用真实几何规则，不另设设计关系图。
import {blockers,bounds,type Level} from '../core/game';
import {localPoint,polygonArea,polygonBounds,paperPolygon} from '../core/geometry';
import {createHitMap} from '../render/hit';
import {fitBoard,productLayout} from '../render/layout';

export function dependencyAudit(level:Level){
 const ribbons=level.ribbons,edges=ribbons.map(r=>blockers(level,r.id,new Set()).map(b=>ribbons.indexOf(b))),seen=new Set<number>(),histogram:Record<number,number>={};
 const choices=(mask:number)=>ribbons.map((_,i)=>i).filter(i=>!(mask&(1<<i))&&edges[i].every(j=>mask&(1<<j)));
 let deadStates=0,maxRelease=0;
 function visit(mask:number){if(seen.has(mask))return;seen.add(mask);const options=choices(mask);histogram[options.length]=(histogram[options.length]??0)+1;
  if(!options.length&&mask!==(1<<ribbons.length)-1)deadStates++;
  for(const i of options){const next=mask|(1<<i);maxRelease=Math.max(maxRelease,choices(next).filter(j=>!options.includes(j)).length);visit(next);}
 }visit(0);
 const depths=new Map<number,number>();function depth(i:number,ancestors=new Set<number>()):number{if(ancestors.has(i))throw Error('依赖环');if(depths.has(i))return depths.get(i)!;const value=edges[i].length?1+Math.max(...edges[i].map(j=>depth(j,new Set(ancestors).add(i)))):0;depths.set(i,value);return value;}
 return {dependencies:Object.fromEntries(ribbons.map((r,i)=>[r.id,edges[i].map(j=>ribbons[j].id)])),depthEdges:Math.max(...ribbons.map((_,i)=>depth(i))),initialEntries:choices(0).map(i=>ribbons[i].id),initialAvailableRatio:choices(0).length/ribbons.length,reachableStates:seen.size,deadStates,entryHistogram:histogram,singleEntryStateRatio:(histogram[1]??0)/(seen.size-1),maxRelease};
}
export function exposureAudit(level:Level,width:number,height=844){
 const layout=productLayout(width,height,8,8),fit=fitBoard(level.ribbons,layout.board.w,layout.board.h),scale=fit.boardScale*layout.unit,map=createHitMap(level.ribbons,new Set(),44/scale);
 // 固定视口下fitBoard不随移除变化；exposed只减去尚在场上层实体。
 // 所有纸带在场时是每条卷端暴露的下界。移除只减少裁切实体，故涵盖所有合法状态。
 const targets=map.targets.map(t=>{const pts=t.exposed.flat().map(p=>localPoint(t.ribbon,p.x,p.y)),point=map.point(t.ribbon.id);
  return {id:t.ribbon.id,alongCssPx:(Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x)))*scale,acrossCssPx:(Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y)))*scale,visibleFraction:t.exposed.reduce((n,p)=>n+polygonArea(p),0)/t.outline.reduce((n,p)=>n+polygonArea(p),0),point,ownsPoint:map.pick(point.x,point.y)?.ribbon.id===t.ribbon.id,outline:t.outline,exposed:t.exposed,touch:t.touch};});
 return {width,height,scale,bounds:polygonBounds(level.ribbons.flatMap(paperPolygon)),targets,minAlongCssPx:Math.min(...targets.map(t=>t.alongCssPx)),minAcrossCssPx:Math.min(...targets.map(t=>t.acrossCssPx)),minVisibleFraction:Math.min(...targets.map(t=>t.visibleFraction))};
}

const GRID=96;
function silhouette(level:Level){const b=polygonBounds(level.ribbons.flatMap(paperPolygon)),mask=new Uint8Array(GRID*GRID);
 for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++){const px=b.x+(x+.5)/GRID*b.w,py=b.y+(y+.5)/GRID*b.h;
  if(level.ribbons.some(r=>{const p=localPoint(r,px,py);return p.x>=0&&p.x<=r.length&&p.y>=0&&p.y<=r.width;}))mask[y*GRID+x]=1;
 }return mask;
}
/** 联合纸面轮廓IoU，包围盒归一化，取8种旋转/镜像的最大值。颜色、命名、条序不参与。 */
export function silhouetteSimilarity(a:Level,b:Level){const aa=silhouette(a),bb=silhouette(b);let best=0;
 for(let reflect=0;reflect<2;reflect++)for(let rotate=0;rotate<4;rotate++){let intersection=0,union=0;
  for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++){let u=reflect?GRID-1-x:x,v=y;for(let i=0;i<rotate;i++)[u,v]=[GRID-1-v,u];const av=aa[y*GRID+x],bv=bb[v*GRID+u];intersection+=av&bv;union+=av|bv;}
  best=Math.max(best,intersection/union);
 }return best;
}
export function shapeSummary(level:Level){const boxes=level.ribbons.map(bounds),b=polygonBounds(level.ribbons.flatMap(paperPolygon));return {bbox:b,lengths:level.ribbons.map(r=>r.length).sort((a,b)=>a-b),widths:[...new Set(level.ribbons.map(r=>r.width))],angles:level.ribbons.map(r=>((r.angle??(r.axis==='v'?90:0))%180+180)%180).sort((a,b)=>a-b),paperAreaSum:level.ribbons.reduce((n,r)=>n+r.length*r.width,0),bboxArea:b.w*b.h,ribbonBboxes:boxes};}
