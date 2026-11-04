import type { Ribbon } from './game';
export type Point = { x: number; y: number };
// 旧竖条仍以包围盒左上角定位；带 angle 的新条以局部纸面左上角定位。
export function frame(r: Ribbon) {
  const angle = (r.angle ?? (r.axis === 'v' ? 90 : 0)) * Math.PI / 180;
  return { x: r.x + (r.angle === undefined && r.axis === 'v' ? r.width : 0), y: r.y, angle, cos: Math.cos(angle), sin: Math.sin(angle) };
}
export function paperPoint(r: Ribbon, u: number, v: number): Point {
  const f = frame(r);
  return { x: f.x + u * f.cos - v * f.sin, y: f.y + u * f.sin + v * f.cos };
}
export function localPoint(r: Ribbon, x: number, y: number): Point {
  const f = frame(r), dx = x - f.x, dy = y - f.y;
  return { x: dx * f.cos + dy * f.sin, y: -dx * f.sin + dy * f.cos };
}
function rectangle(r: Ribbon, start: number, end: number): Point[] {
  return [paperPoint(r,start,0),paperPoint(r,end,0),paperPoint(r,end,r.width),paperPoint(r,start,r.width)];
}
export function paperPolygon(r: Ribbon): Point[] { return rectangle(r, 0, r.length); }
export function pathPolygon(r: Ribbon): Point[] {
  // 对角线长度超过画布对角线后必已离开画布；裁剪保持路径反馈在桌面内。
  let points = r.from === 'start' ? rectangle(r,r.length,r.length+1000) : rectangle(r,-1000,0);
  for (const [axis, edge, sign] of [['x',0,1],['x',360,-1],['y',0,1],['y',620,-1]] as const) {
    const next: Point[] = [];
    for (let i=0;i<points.length;i++) {
      const a=points[i], b=points[(i+1)%points.length];
      const da=(a[axis]-edge)*sign, db=(b[axis]-edge)*sign;
      if(da>=0) next.push(a);
      if((da<0)!==(db<0)) { const t=da/(da-db); next.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}); }
    }
    points=next;
  }
  return points;
}
export function polygonBounds(points: readonly Point[]) {
  if (!points.length) return { x: 0, y: 0, w: 0, h: 0 };
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  const x=Math.min(...xs), y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
}
/** 凸多边形分离轴；接触边缘不是正面积交叠。 */
export function polygonsOverlap(a: readonly Point[], b: readonly Point[]): boolean {
  if(a.length<3||b.length<3) return false;
  for(const polygon of [a,b]) for(let i=0;i<polygon.length;i++) {
    const p=polygon[i],q=polygon[(i+1)%polygon.length], nx=-(q.y-p.y), ny=q.x-p.x;
    if(Math.hypot(nx,ny)<1e-8) continue;
    const project=(points:readonly Point[])=>points.map(v=>v.x*nx+v.y*ny);
    const aa=project(a),bb=project(b);
    if(Math.min(Math.max(...aa),Math.max(...bb))-Math.max(Math.min(...aa),Math.min(...bb))<=1e-7*Math.hypot(nx,ny)) return false;
  }
  return true;
}
/** 凸多边形交集；用于统计同一处的实际纸面层数，区别于跨位置的遮挡链。 */
export function polygonIntersection(subject: readonly Point[], clip: readonly Point[]): Point[] {
  let result=[...subject];
  for(let i=0;i<clip.length;i++){
    const a=clip[i], b=clip[(i+1)%clip.length];
    const side=(p:Point)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
    const next:Point[]=[];
    for(let j=0;j<result.length;j++){
      const p=result[j],q=result[(j+1)%result.length],dp=side(p),dq=side(q);
      if(dp>=0)next.push(p);
      if((dp<0)!==(dq<0)){const t=dp/(dp-dq);next.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});}
    }
    result=next;
  }
  return result;
}
export function polygonArea(points: readonly Point[]):number {
  return Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-q.x*p.y;},0))/2;
}
