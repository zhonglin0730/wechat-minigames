import type {CatId,RunState,ActionResult} from './types.ts';
import {countMemories,type Memories} from './memories.ts';

export type Habit='peel'|'relay';
export const thresholds=[0,20,80,180,350,480,620,790,980,1180];
export const maxBond=thresholds[thresholds.length-1];
export const training={boards:80,skill:20,full:30,memories:3};
export const advanceSkill={tier:8,skill:15,full:12};
export const stages=['初次见面','有点熟了','喜欢你啦','开始信任','亲密伙伴','心有灵犀','形影不离','默契十足','最喜欢你','最佳拍档'];
export const dance='千爪乱舞';
export const unlocks=['','回家碰爪','铃铛项圈','战斗习惯',dance,'专属信物','星光合影','进阶追扑','毕业试炼','烈日千爪'];
// All of these boards are available by the earliest possible graduation.
export const trials=[71,74,69,64,75,76,77,78];
export const talents=['翻牌接力','花瓣齐放','月影绕弯','追风连击','高台翻滚','泡泡直线','流星跨层','双星相映'];
export const quests=['接上一次绿角牌','一手揭开至少 4 张','绕到盘外连一对','打出 10 连击','在上层横连一对','直连跨度至少 3 格','连接相差至少两层的牌','触发第二轮暴走'];
export const heirlooms=['日晖铃','樱花结','月影坠','枫叶扣','蜜糖领','薄荷花','彗星扣','双星链'];
export const signature=['烈日千爪','百花飞旋','月蚀十字斩','追风三影','金轮震地','碧海连爆','银辉坠击','银河共鸣'];
export const specialties=['追击新揭牌','追击牌群中心','十字线追击','追击远端牌','沿上层滚动','贴近上一扑','追击叠牌深处','优先追同款'];

export function bond(points:number,graduated=false){
  const xp=Math.min(maxBond,points);
  const tier=Math.min(graduated?10:9,thresholds.filter(n=>n<=xp).length);
  return {xp,tier,name:stages[tier-1],left:(thresholds[tier]??maxBond)-xp};
}
export type Bond=ReturnType<typeof bond>;
type History={records:Record<string,{orange?:number;practice?:number;laurel?:number}>;memories?:Memories};

// Three bits per cat per board: accompanied, its specific move, full finisher.
// A replay can complete a missing mark but never farms a mark already present.
export function profile(p:History,id:CatId,records=Object.values(p.records)){
  const memories=countMemories(p.memories,id);
  let boards=0,skill=0,full=0,points=memories*4,graduate=false;
  for(const r of records){
    const bits=((r.practice??0)>>(id*3))&7;
    if((r.laurel??0)&(1<<id))graduate=true;
    if(bits&1||!id&&r.orange)boards++;
    if(bits&2)skill++;
    if(bits&4)full++;
    points+=!id?r.orange??0:bits&1?10+(bits&2?2:0)+(bits&4?2:0):0;
  }
  // A late arrival starts with some familiarity, but still has to fight with you.
  if(id)points+=Math.min(id*10,Math.floor(records.length/2));
  const trained=boards>=training.boards&&skill>=training.skill&&full>=training.full&&points>=maxBond;
  const ready=trained&&memories===training.memories;
  const b=bond(points,graduate&&ready);
  return {...b,id,boards,skill,full,memories,ready,needsMemory:trained&&!ready,
    evolved:b.tier>=advanceSkill.tier&&skill>=advanceSkill.skill&&full>=advanceSkill.full};
}
export type Partner=ReturnType<typeof profile>;
export function orangeBond(p:History){return profile(p,0);}

export function noteTalent(s:RunState,r:ActionResult,id:CatId){
  if(s.companionAtStart!==id||s.talent||!r.path)return;
  const path=r.path,board=s.board,layout=board.layout;
  const a=layout?.[r.a!],b=layout?.[r.b!];
  const done=id===0?!!r.relay:
    id===1?(r.revealed?.length??0)>=4:
    id===2?path.points.some(p=>p.row<0||p.col<0||p.row>=board.rows||p.col>=board.cols):
    id===3?s.combo>=10:
    id===4?a&&b&&a.z&&b.z&&a.y===b.y&&!path.turns:
    id===5?!path.turns&&path.length>=3:
    id===6?a&&b&&Math.abs(a.z-b.z)>=2:(s.rush?.rounds??0)>=2;
  if(done)s.talent=true;
}

export function markPartner(record:{practice?:number;laurel?:number},s:RunState,prior:Partner){
  const id=s.companionAtStart;
  if(id===undefined)return;
  const bits=1+(s.talent?2:0)+(s.fullHit?4:0);
  record.practice=(record.practice??0)|(bits<<(3*id));
  if(!prior.ready||prior.tier>=10)return;
  if(prior.id===id&&bits===7&&!s.toolUsed&&!s.continued)
    record.laurel=(record.laurel??0)|(1<<id);
}

// One best per board. An old record without a known opening companion grants
// nothing until the next clear with Orange. A replay with another cat keeps it.
export function bestBond(previous:number|undefined,s:RunState,crafted:boolean){
  if(s.companionAtStart!==0||s.phase!=='won')return previous;
  const earned=10+((s.peakCombo??0)>=8?2:0)+(s.orangeFull?2:0)+(crafted?2:0)+(s.paw?1:0);
  return Math.max(previous??0,earned);
}
