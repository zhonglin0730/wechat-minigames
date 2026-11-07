import { localPoint, paperPoint, paperPolygon, polygonArea, polygonBounds, polygonsOverlap, type Point } from '../core/geometry';
import type { Ribbon } from '../core/game';

export const TOUCH_TARGET_PX=44;
export const ROLL_RADIUS=10;
export const ROLL_DEPTH_RATIO=.65;
export const PAPER_THICKNESS=1.2;
const EPS=1e-7;
type Polygon=Point[];
const boundsCache=new WeakMap<Polygon,ReturnType<typeof polygonBounds>>();
function bounds(p:Polygon){let b=boundsCache.get(p);if(!b){b=polygonBounds(p);boundsCache.set(p,b);}return b;}
export interface EndTarget {ribbon:Ribbon;outline:Polygon[];exposed:Polygon[];touch:Polygon[];}
export function contains(polygon:readonly Point[],x:number,y:number){
 return polygon.length>=3&&polygon.every((a,i)=>{const b=polygon[(i+1)%polygon.length];return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>=-EPS;});
}
function halfPlane(polygon:readonly Point[],a:Point,b:Point,inside:boolean){
 const out:Polygon=[],side=(p:Point)=>((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))*(inside?1:-1);
 for(let i=0;i<polygon.length;i++){const p=polygon[i],q=polygon[(i+1)%polygon.length],dp=side(p),dq=side(q);
  if(dp>=0)out.push(p);if((dp<0)!==(dq<0)){const t=dp/(dp-dq);out.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});}
 }
 return out;
}
/** 凸形差集；各输出片不重叠，面积可相加。只在局面或尺寸改变时计算。 */
function subtract(polygon:Polygon,clip:Polygon){
 const a=bounds(polygon),b=bounds(clip);
 if(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y)return [polygon];
 if(!polygonsOverlap(polygon,clip))return [polygon];
 let inside=polygon;const pieces:Polygon[]=[];
 for(let i=0;i<clip.length&&inside.length>=3;i++){
  const a=clip[i],b=clip[(i+1)%clip.length],outside=halfPlane(inside,a,b,false);
  if(polygonArea(outside)>EPS)pieces.push(outside);inside=halfPlane(inside,a,b,true);
 }
 return pieces;
}
function hull(points:Point[]){
 const sorted=points.sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const side=(list:Point[])=>{const out:Point[]=[];for(const p of list){while(out.length>1&&cross(out[out.length-2],out[out.length-1],p)<=EPS)out.pop();out.push(p);}out.pop();return out;};
 return [...side(sorted),...side([...sorted].reverse())];
}
/** 与绘制相同的二次圆角卷轴和椭圆端面；曲线分段误差小于0.15玩法单位，不含阴影。 */
export function rollEndPolygons(r:Ribbon,move=0,radius=ROLL_RADIUS,exitX=0,exitY=0):Polygon[]{
 const cx=move+3,left=cx-radius,right=cx+radius,top=-1,bottom=r.width+3,corner=radius*.6,rounded:Polygon=[];
 const corners=[[[right-corner,top],[right,top],[right,top+corner]],[[right,bottom-corner],[right,bottom],[right-corner,bottom]],[[left+corner,bottom],[left,bottom],[left,bottom-corner]],[[left,top+corner],[left,top],[left+corner,top]]];
 for(const [a,b,c] of corners)for(let i=0;i<=5;i++){const t=i/5,s=1-t;rounded.push({x:s*s*a[0]+2*s*t*b[0]+t*t*c[0],y:s*s*a[1]+2*s*t*b[1]+t*t*c[1]});}
 const ellipse=Array.from({length:32},(_,i)=>({x:cx+radius*Math.cos(i*Math.PI/16),y:r.width+1+radius*ROLL_DEPTH_RATIO*Math.sin(i*Math.PI/16)}));
 const world=(p:Point)=>{const u=p.x+exitX,v=p.y+exitY;return paperPoint(r,r.from==='start'?u:r.length-u,r.from==='start'?v:r.width-v);};
 // 椭圆与圆角轴身去重，防止把暴露面积重复统计。
 return [rounded,...subtract(ellipse,rounded)].map(poly=>poly.map(world));
}
/** 实际绘出的纸面及实体侧沿；阴影不拥有触点，规则矩形保持原样。 */
function paperSurface(r:Ribbon){return [{x:0,y:0},{x:r.length,y:0},{x:r.length,y:r.width+PAPER_THICKNESS},{x:0,y:r.width+PAPER_THICKNESS}].map(p=>paperPoint(r,r.from==='start'?p.x:r.length-p.x,r.from==='start'?p.y:r.width-p.y));}
export function createHitMap(ribbons:readonly Ribbon[],removed:ReadonlySet<string>,targetSize=0){
 const ordered=ribbons.filter(r=>!removed.has(r.id)).sort((a,b)=>a.z-b.z).reverse();
 const surfaces=ordered.map(r=>({ribbon:r,outline:rollEndPolygons(r),paper:paperSurface(r)}));
 const targets:EndTarget[]=surfaces.map((s,i)=>{
  let exposed=s.outline;
  for(const upper of surfaces.slice(0,i))for(const clip of [upper.paper,...upper.outline])exposed=exposed.flatMap(p=>subtract(p,clip));
  const padX=Math.max(0,(targetSize-ROLL_RADIUS*2)/2),padY=Math.max(0,(targetSize-(s.ribbon.width+2+ROLL_RADIUS*ROLL_DEPTH_RATIO))/2);
  const touch=exposed.map(poly=>hull(poly.flatMap(p=>{const q=localPoint(s.ribbon,p.x,p.y);return [-padX,padX].flatMap(dx=>[-padY,padY].map(dy=>paperPoint(s.ribbon,q.x+dx,q.y+dy)));})));
  return {ribbon:s.ribbon,outline:s.outline,exposed,touch};
 });
 function pick(x:number,y:number,paperTap=false){
  const surface=surfaces.find(s=>[s.paper,...s.outline].some(p=>contains(p,x,y)));
  // 实际上层纸面拥有这个点；它不是卷端时，不能穿透寻找下层目标。
  const direct=surface&&targets.find(t=>t.ribbon===surface.ribbon&&t.exposed.some(p=>contains(p,x,y)));
  if(direct)return {ribbon:direct.ribbon,confirmed:true,kind:'end' as const};
  if(paperTap&&surface)return {ribbon:surface.ribbon,confirmed:true,kind:'body' as const};
  const candidates=targets.filter(t=>(!surface||surface.ribbon===t.ribbon)&&t.touch.some(p=>contains(p,x,y)));
  // 归属按暴露卷端判断，绝不查询available或用z替玩家消解扩展歧义。
  if(candidates.length===1){
   // 自己纸面上的扩展点仍可能接近另一卷端；同样按歧义取消。
   const all=targets.filter(t=>t.touch.some(p=>contains(p,x,y)));
   if(all.length===1)return {ribbon:candidates[0].ribbon,confirmed:true,kind:'expanded' as const};
  }
 }
 function point(id:string){
  const target=targets.find(t=>t.ribbon.id===id);
  for(const poly of [...target?.exposed??[]].sort((a,b)=>polygonArea(b)-polygonArea(a))){
   const p={x:poly.reduce((n,q)=>n+q.x,0)/poly.length,y:poly.reduce((n,q)=>n+q.y,0)/poly.length};
   if(pick(p.x,p.y)?.ribbon.id===id)return p;
  }
  throw Error(`无可见卷端 ${id}`);
 }
 return {targets,pick,point};
}
export function pickRibbon(ribbons:readonly Ribbon[],removed:ReadonlySet<string>,x:number,y:number,targetSize=0){return createHitMap(ribbons,removed,targetSize).pick(x,y);}
export function hitRibbon(...args:Parameters<typeof pickRibbon>){return pickRibbon(...args)?.ribbon;}
/** 诊断/自动试玩选取实际暴露卷端上的点；不查询规则，也不以纸面中心代替卷端。 */
export function visibleEndPoint(ribbons:readonly Ribbon[],removed:ReadonlySet<string>,id:string){
 return createHitMap(ribbons,removed).point(id);
}
