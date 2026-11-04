import { localPoint } from '../core/geometry';
import { type Ribbon } from '../core/game';
/** 实际纸面优先，其次扩展空白触区；两轮均按 z 从上到下命中。 */
export function hitRibbon(ribbons: readonly Ribbon[],removed:ReadonlySet<string>,x:number,y:number){
 const visible=ribbons.filter(r=>!removed.has(r.id)).sort((a,b)=>b.z-a.z);
 for(const padding of [0,9]){const hit=visible.find(r=>{const p=localPoint(r,x,y);return p.x>=-padding-1e-7&&p.x<=r.length+padding+1e-7&&p.y>=-padding-1e-7&&p.y<=r.width+padding+1e-7;});if(hit)return hit;}
}
