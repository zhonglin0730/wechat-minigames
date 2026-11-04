import { localPoint } from '../core/geometry';
import { type Ribbon } from '../core/game';
/** 实际纸面优先，其次扩展空白触区；两轮均按 z 从上到下命中。 */
export function pickRibbon(ribbons: readonly Ribbon[],removed:ReadonlySet<string>,x:number,y:number,targetSize=0){
 const visible=ribbons.filter(r=>!removed.has(r.id)).sort((a,b)=>b.z-a.z);
 for(const expanded of [false,true]){const hit=visible.find(r=>{const p=localPoint(r,x,y),pad=expanded?Math.max(9,(targetSize-r.width)/2):0;return p.x>=-pad-1e-7&&p.x<=r.length+pad+1e-7&&p.y>=-pad-1e-7&&p.y<=r.width+pad+1e-7;});if(hit)return {ribbon:hit,confirmed:!expanded};}
}

/** 兼容既有命中调用；惩罚使用 pickRibbon 的实际纸面标记。 */
export function hitRibbon(...args:Parameters<typeof pickRibbon>){return pickRibbon(...args)?.ribbon;}
