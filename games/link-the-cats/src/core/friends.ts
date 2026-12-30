import {advanceSkill,training,dance,heirlooms,signature,unlocks,type Partner} from './orange.ts';
import type {CatId,Board} from './types.ts';

// Missing preference keeps the cat's original instincts. Both choices only
// reorder candidates. The board and its safety filters own every actual hit.
export type Style=1|2;
export type Traits={way?:Style;pinOff?:true;seal?:true};
export type Friends=Partial<Record<CatId,Traits>>;
export const ways=[
  ['拆层','接力'],['连片绽放','分散开花'],['十字突袭','绕后偷袭'],['分区围猎','集中追击'],
  ['横向滚动','高层碾压'],['连锁扩散','远距引爆'],['深层坠击','集中破层'],['同款追击','星链转移'],
];
export const styleHints=[
  ['',''],['先扫盘心附近的牌','先扫两端分散的牌'],['先抓同排或同列的牌','先从棋盘外围绕进去'],
  ['分头扑向不同区域','围着一小片连续追扑'],['沿同一排向前滚','从最上面的牌滚下来'],
  ['从相邻的泡泡开始爆开','优先引爆相距最远的泡泡'],['先找下面叠得厚的牌','围绕一片叠牌往下拆'],
  ['追同款，优先数量多的猫','先连近邻，再向身边转移'],
];
export const pins=['','樱花夹','月牙扣','小枫叶','蜜糖花','薄荷叶','流星夹','星星结'];
const finals=['千爪连击','花海回旋','月影十字斩','三影围猎','滚滚震地','泡泡连爆','彗星坠击','星阵共鸣'];
const middleMoves=[dance,'花瓣二重奏','月影折返','双影合围','滚滚追击','涟漪连爆','流星二落','星环接力'];
export const followText=['追新牌','向外绽放','再扫十字','追击另一侧','沿牌滚动','向邻牌扩散','追新露出的牌','星链牵引'];
export const playRooms=[0,2,3,1,2,4,5,5];
export const games=['碰爪','追落花','捉光点','捡毛线球','揉肚皮','戳泡泡','接流星','点亮星空'];
export const keepsakes=['金爪印','樱花印','月牙印','毛线印','蜜糖印','泡泡印','流星印','双星印'];
export const greetings=['','跟我追花瓣吧','嘘，光点跑到那边了','接住，别让它滚远啦','今天也想挨着你','猜猜泡泡里装了什么','等一颗流星落下来','星星亮了就一起睡吧'];
export const playPrompt=[
  [],['点花瓣，花花会去追','再接一朵，送给花花'],['点光斑，墨墨会扑过去','光斑跑到另一边了','最后一点月光'],
  ['点毛线球，抛给阿狸','点一下，让阿狸叼回来'],['轻点团团，看看小肚皮','摸摸肚皮，听它打呼噜'],
  ['戳破点点吹的泡泡','又冒出一颗','最后一颗啦'],['点亮星星，等它落下来','点流星，让银豆接住'],
  ['点亮第一颗星','再亮一颗','最后一颗，陪糯糯入睡'],
];
export const playSteps=playPrompt.map(steps=>steps.length);
export const playEnd=['','花花把花瓣藏在了耳朵边','墨墨捉住了一小片月光','毛线球又回到你手里了','呼噜呼噜，团团眯起了眼睛','啪！泡泡变成了小水珠','银豆把流星送给了你','晚安，糯糯睡着了'];

export function finisherName({id,tier}:Partner){
  return tier===10?signature[id]:tier>=5?middleMoves[id]:finals[id];
}

export function reward(id:CatId,tier:number){
  if(!id)return unlocks[tier-1];
  return ['', '初见','回家迎接',pins[id],'战斗习惯',middleMoves[id],heirlooms[id],games[id],'进阶追扑','毕业试炼',signature[id]][tier];
}

// At 8 and 9 reaching the XP threshold alone does not earn the move or trial.
export function nextGoal({id,tier}:Partner){
  return tier===9?'亲密满级':tier>=7?'升到 Lv.'+(tier+1):reward(id,tier+1);
}

// Only advertise an actual unlock. The two late levels also require practice.
export function companionGoal(b:Partner){
  if(b.tier===10)return '已毕业 · '+signature[b.id];
  if(b.ready)return '可参加毕业试炼';
  if(b.tier>=8&&!b.evolved){
    if(b.skill<advanceSkill.skill)return '进阶 · 专长差'+(advanceSkill.skill-b.skill)+'关';
    return '进阶 · 必杀差'+(advanceSkill.full-b.full)+'关';
  }
  if(b.left){
    const target=b.tier===7&&b.skill>=advanceSkill.skill&&b.full>=advanceSkill.full?'进阶追扑':nextGoal(b);
    return '差'+b.left+'点 · '+target;
  }
  if(b.boards<training.boards)return '毕业 · 同行差'+(training.boards-b.boards)+'关';
  if(b.skill<training.skill)return '毕业 · 专长差'+(training.skill-b.skill)+'关';
  if(b.full<training.full)return '毕业 · 必杀差'+(training.full-b.full)+'关';
  return '毕业 · 回忆差'+(training.memories-b.memories)+'份';
}

export function advanceHint(b:Partner){
  if(b.tier<advanceSkill.tier||b.evolved)return;
  const missing=[];
  if(b.skill<advanceSkill.skill)missing.push('专长 '+(advanceSkill.skill-b.skill)+' 关');
  if(b.full<advanceSkill.full)missing.push('完整必杀 '+(advanceSkill.full-b.full)+' 关');
  return '进阶还差'+missing.join('、');
}

// Higher score wins. Rank the same legal options for the early pounce and
// the finisher, whose origin advances after each strike.
export function styleScore(board:Board,id:CatId,way:Style,open:number[],origin?:number){
  const pos=board.layout!,cx=board.cols/2-.5,cy=board.rows/2-.5;
  const from=origin===undefined?undefined:pos[origin];
  const count=Array(8).fill(0);
  const depth=new Map<number,number>();
  if(id===7)for(const i of open)count[board.cells[i]!]++;
  if(id===6)for(const i of open){
    const p=pos[i];
    depth.set(i,pos.reduce((n,q,j)=>n+Number(board.cells[j]!=null&&q.z<p.z&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1),0));
  }
  return (a:number,b:number)=>{
    const u=pos[a],v=pos[b],dx=Math.abs(u.x-v.x),dy=Math.abs(u.y-v.y);
    const span=dx+dy,high=u.z+v.z;
    const spread=Math.abs(u.x-cx)+Math.abs(u.y-cy)+Math.abs(v.x-cx)+Math.abs(v.y-cy);
    const distance=from?Math.abs(u.x-from.x)+Math.abs(u.y-from.y)+Math.abs(v.x-from.x)+Math.abs(v.y-from.y):spread;
    const first=way===1;
    switch(id){
      case 1:return first?-spread-span:spread+span;
      case 2:return first?-12*Math.min(dx,dy)+span:spread+4*Math.min(dx,dy);
      case 3:return first?distance+2*dx:-distance-span;
      case 4:return first?dx-10*dy:8*high+dy;
      case 5:return first?-span-distance:2*span+distance;
      case 6:return first?6*((depth.get(a)??0)+(depth.get(b)??0))+high:high-distance-span;
      case 7:return first?10*count[board.cells[a]!]+span:-span-distance;
      default:return 0;
    }
  };
}
