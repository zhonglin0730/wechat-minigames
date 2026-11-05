import {available,obstruction,overlaps,tryRemove,type Level} from '../core/game';
import {frame,localPoint,paperPolygon,polygonBounds} from '../core/geometry';
import {createHitMap} from '../render/hit';

export function reasonAudit(level:Level){
 const rows=level.ribbons.map(r=>{const c=obstruction(level,r.id,new Set());return {id:r.id,covered:c.covered.map(b=>b.id),exit:c.path.map(b=>b.id),kind:c.covered.length?(c.path.length?'both':'covered'):(c.path.length?'exit':'available')};});
 return {rows,counts:Object.fromEntries(['available','covered','exit','both'].map(k=>[k,rows.filter(r=>r.kind===k).length])),decoys:rows.filter(r=>r.kind==='exit').map(r=>r.id)};
}
export function combAudit(level:Level){
 const all=level.ribbons.flatMap(paperPolygon),angle=(r:Level['ribbons'][number])=>frame(r).angle*180/Math.PI,difference=(a:number,b:number)=>{const d=((a-b)%180+180)%180;return Math.min(d,180-d);};
 const spines=level.ribbons.map(r=>{const xs=all.map(p=>localPoint(r,p.x,p.y).x),span=Math.max(...xs)-Math.min(...xs),teeth=level.ribbons.filter(b=>b.id!==r.id&&overlaps(r,b)&&difference(angle(r),angle(b))>=45-1e-6);
  const parallelCrossings=teeth.length?Math.max(...teeth.map(b=>teeth.filter(c=>difference(angle(b),angle(c))<=10).length)):0;
  return {id:r.id,parallelCrossings,spanRatio:r.length/span,dominant:parallelCrossings>=4&&r.length/span>=.6};
 });return {method:'真实纸面相交；长轴≥全盘同方向跨度60%，横交≥4条近似平行纸带（角差≤10°、与长轴≥45°）判为主梳骨。旋转/镜像不改变判定。',spines,dominantSpines:spines.filter(s=>s.dominant).map(s=>s.id)};
}
function legalStates(level:Level){
 const seen=new Set<string>(),rows:{removed:Set<string>;order:string[]}[]=[];
 function visit(removed:Set<string>,order:string[]){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);rows.push({removed,order});for(const r of available(level,removed))visit(new Set(removed).add(r.id),[...order,r.id]);}
 visit(new Set(),[]);return rows;
}
export function shortReleaseWitness(level:Level){
 for(const s of legalStates(level))for(const r of available(level,s.removed)){const change=tryRemove(level,r.id,s.removed),target=level.ribbons.find(t=>change.unlocked.includes(t.id)&&t.length>=r.length+20);if(target)return {before:s.order,remove:r.id,length:r.length,unlocked:target.id,unlockedLength:target.length};}return null;
}
export function oppositeReleaseWitness(level:Level){
 const bounds=polygonBounds(level.ribbons.flatMap(paperPolygon)),middle=bounds.x+bounds.w/2;
 for(const s of legalStates(level))for(const r of available(level,s.removed)){
  const change=tryRemove(level,r.id,s.removed);if(!change.unlocked.length)continue;const before=createHitMap(level.ribbons,s.removed),after=createHitMap(level.ribbons,change.removed),p=before.point(r.id);
  for(const id of change.unlocked){const q=after.point(id),distance=Math.hypot(q.x-p.x,q.y-p.y);if((p.x-middle)*(q.x-middle)<0&&Math.abs(p.x-middle)>12&&Math.abs(q.x-middle)>12&&distance>=120)return {before:s.order,remove:r.id,unlocked:id,from:p,to:q,distance,method:'当时真实可见卷端；位于盘面中线两侧，设计距离≥120。不是纸面中心。'};}
 }return null;
}
