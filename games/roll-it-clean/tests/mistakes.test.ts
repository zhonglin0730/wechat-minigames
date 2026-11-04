import { it,expect,vi,describe } from 'vitest';
import { createMistakes } from '../src/core/mistakes';
import { parseProgress,type Progress } from '../src/core/progress';
import { loadProgress } from '../src/platform/progress';
import { createProduct } from '../src/render/product';
import { createContinue } from '../src/platform/ads';
import { paperPoint } from '../src/core/geometry';
import { boardPoint } from '../src/render/layout';
import { hitRibbon,pickRibbon } from '../src/render/hit';
import type { CanvasContext } from '../src/render/types';
import { levels } from '../src/core/levels';
const initial=()=>parseProgress({version:2,bests:{10:9100},currentLevel:11,unlockedLevel:20,tutorialDone:true},{},'off',20);
function setup(progress=initial()){
 let now=0;const save=vi.fn((_progress:Progress)=>true),play=vi.fn(),noop=()=>{},gradient={addColorStop:noop};
 const ctx={createLinearGradient:()=>gradient} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress,save,now:()=>now,sound:{enabled:false,unlock:noop,play}});
 app.resize(390,844,8,8);
 const tick=(dt=16)=>{now+=dt;app.draw(now);};
 function start(n=11){app.activate('levels');app.activate(`level-${n}`);if(app.state().screen==='rule')app.activate('understood');}
 function tap(id:string){const s=app.state(),r=s.ribbons.find(r=>r.id===id)!;
  for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v);if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===id){const q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);return;}}
  throw Error(`无可见纸面 ${id}`);
 }
 const next=()=>tap(app.state().available[0]);
 function blocked(){const s=app.state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{tap(r.id);return r.id;}catch{}}throw Error('没有可见受阻纸面');}
 function fail(){for(let i=0;i<3;i++){tick(851);blocked();}expect(app.state().screen).toBe('failure');}
 function clear(){while(app.state().removed.length<app.state().ribbons.length)next();tick(1100);}
 return {app,tick,start,tap,next,blocked,fail,clear,save,play};
}
describe('误卷计数与合并',()=>{
 it('1–3关保护但记失误，4–20关3次失败',()=>{for(let n=1;n<=20;n++){const m=createMistakes(n);for(let i=0;i<6;i++)m.blocked('a',i*700,true);expect(m.state().failed).toBe(n>=4);expect(m.state().remaining).toBe(n>=4?0:null);expect(m.state().errors).toBe(n>=4?3:6);}});
 it('同一纸带同一局面400ms内合并，不滑动延长窗口',()=>{const m=createMistakes(11);expect(m.blocked('a',0,true)).toBe(true);expect(m.blocked('a',399,true)).toBe(false);expect(m.blocked('a',400,true)).toBe(true);expect(m.state().remaining).toBe(1);});
 it('不同目标独立扣次数，成功后新局面立即重新计算',()=>{const m=createMistakes(11);m.blocked('a',0,true);m.blocked('b',10,true);m.changed();m.blocked('a',20,true);expect(m.state().remaining).toBe(0);});
 it('扩展命中不能扣，失败后不为负，续玩恢复2次且继续计误卷',()=>{const m=createMistakes(11);expect(m.blocked('a',0,false)).toBe(false);for(let i=0;i<8;i++)m.blocked('a',i*700,true);expect(m.state().remaining).toBe(0);m.continue();m.blocked('a',9000,true);expect(m.state()).toMatchObject({continueUsed:true,failed:false,remaining:1,errors:4});});
 it('实际纸面/扩展命中有明确标记，优先实际高层',()=>{const r=levels[0].ribbons[0],p=paperPoint(r,80,-5);expect(pickRibbon([r],new Set(),p.x,p.y)).toMatchObject({confirmed:false,ribbon:r});const q=paperPoint(r,80,15);expect(pickRibbon([r],new Set(),q.x,q.y)?.confirmed).toBe(true);expect(pickRibbon([r],new Set([r.id]),q.x,q.y)).toBeUndefined();});
 it('产品层空白与按钮不扣，真实受阻扣且断连击，不扣既有分',()=>{const t=setup();t.start();t.next();t.tick(900);const before=t.app.state();t.app.pointerDown(1,12,before.viewport.board.y*before.viewport.unit+3);t.app.pointerUp(1,12,before.viewport.board.y*before.viewport.unit+3);t.app.activate('pause');t.app.activate('resume');expect(t.app.state().mistakes.remaining).toBe(3);t.blocked();expect(t.app.state()).toMatchObject({score:100,combo:0,mistakes:{remaining:2,errors:1},removed:before.removed});});
 it('同局面合并点击不重复播放受阻反馈，400ms边界重新反馈且可立即卷其他合法条',()=>{const t=setup();t.start(4);const id=t.blocked();t.tick(399);t.tap(id);expect(t.play.mock.calls.filter(([kind])=>kind==='blocked')).toHaveLength(1);expect(t.app.state().mistakes.errors).toBe(1);t.tick(1);t.tap(id);expect(t.play.mock.calls.filter(([kind])=>kind==='blocked')).toHaveLength(2);expect(t.app.state().mistakes.errors).toBe(2);t.next();expect(t.app.state()).toMatchObject({score:100,combo:1,mistakes:{remaining:1,errors:2}});});
});
describe('失败、一次恢复与成绩',()=>{
 it('首次新关说明一次，重开与旧关没有说明',()=>{const t=setup();t.app.activate('start');expect(t.app.state().screen).toBe('rule');expect(t.app.state().progress.mistakeRuleSeen).toBe(true);t.app.activate('understood');t.app.activate('pause');t.app.activate('restart');expect(t.app.state().screen).toBe('playing');});
 it('失败保留现场、禁止继续操作，不登记最佳分',()=>{const t=setup();t.start(12);t.next();t.tick(900);const s=t.app.state();t.fail();const fail=t.app.state();expect(fail).toMatchObject({score:s.score,removed:s.removed,combo:0,progress:{bests:s.progress.bests,failureStreaks:{}}});t.next();expect(t.app.state().removed).toEqual(s.removed);expect(fail.controls.map(c=>c.id)).toEqual(['free-continue','restart','levels']);});
 it('首败免费继续保留分与进度，亮出当前available，不补连击，可清空且只登记一次',()=>{const t=setup();t.start(12);t.next();t.tick(900);t.fail();const before=t.app.state();t.app.activate('free-continue');const after=t.app.state();expect(after).toMatchObject({screen:'playing',score:before.score,removed:before.removed,combo:0,mistakes:{remaining:2,continueUsed:true,failed:false}});expect(after.available).toContain(after.continueHint);expect(after.progress.freeContinueUsed).toBe(true);t.tick(700);t.blocked();t.clear();expect(t.app.state()).toMatchObject({screen:'win',mistakes:{stars:1},progress:{failureStreaks:{}}});t.app.activate('replay');t.fail();expect(t.app.state().controls.map(c=>c.id)).toEqual(['restart','levels']);});
 it('免费重来清本局，保留历史纪录且重新获得3次机会',()=>{const t=setup();t.start(12);t.next();t.fail();t.app.activate('restart');expect(t.app.state()).toMatchObject({score:0,combo:0,maxCombo:0,removed:[],mistakes:{remaining:3,continueUsed:false,errors:0},progress:{bests:{10:9100},failureStreaks:{}}});});
 it('同关两败后重开仍然只有3次，下一关同样3次',()=>{const t=setup();t.start(12);t.fail();t.app.activate('restart');t.fail();t.app.activate('restart');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{remaining:3,continueUsed:false,errors:0},score:0});t.clear();t.app.activate('next');expect(t.app.state()).toMatchObject({level:13,screen:'playing',mistakes:{remaining:3,continueUsed:false,errors:0}});});
 it('旧连败字段不影响同分通关和保存（不依赖刷新最佳分）',()=>{const n=levels[11].ribbons.length,t=setup({...initial(),bests:{12:100*n*(n+1)/2},currentLevel:12,failureStreaks:{12:2},mistakeRuleSeen:true});t.start(12);t.clear();expect(t.app.state()).toMatchObject({delta:0,mistakes:{stars:3},progress:{failureStreaks:{12:2}}});expect(t.save.mock.lastCall?.[0].failureStreaks[12]).toBe(2);});
 it('返回选关再返回仍保留失败现场，重进只开始新局',()=>{const t=setup();t.start(12);t.next();t.fail();const removed=t.app.state().removed;t.app.activate('levels');t.app.activate('back');expect(t.app.state()).toMatchObject({screen:'failure',removed});t.app.activate('levels');t.app.activate('level-12');expect(t.app.state()).toMatchObject({screen:'playing',removed:[],score:0});});
 it('广告三态挂点取消/不可用保持失败，rewarded使用同一恢复规则，无视频按钮',async()=>{const t=setup({...initial(),freeContinueUsed:true});t.start();t.fail();expect(t.app.state().controls.every(c=>!c.label.includes('视频'))).toBe(true);for(const result of ['dismissed','unavailable'] as const){t.app.resolveContinue(result);expect(t.app.state().screen).toBe('failure');expect(await createContinue({showRewardedVideo:async()=>result})('soft-failure')).toBe(false);}expect(await createContinue({showRewardedVideo:async()=>'rewarded'})('soft-failure')).toBe(true);t.app.resolveContinue('rewarded');expect(t.app.state()).toMatchObject({screen:'playing',combo:0,mistakes:{remaining:2,continueUsed:true}});});
 it('第4关3次失败→免费续玩→再2次失败，所有旧恢复入口均不能二次续玩',()=>{const t=setup();t.start(4);t.next();t.tick(900);t.fail();const before=t.app.state();expect(before.mistakes).toMatchObject({errors:3,remaining:0,stars:null,canContinue:true});t.app.activate('free-continue');expect(t.app.state()).toMatchObject({score:before.score,removed:before.removed,combo:0,mistakes:{errors:3,remaining:2,continueUsed:true}});for(const remaining of [1,0]){t.tick(500);t.blocked();expect(t.app.state().mistakes.remaining).toBe(remaining);}const failed=t.app.state();expect(failed).toMatchObject({screen:'failure',mistakes:{errors:5,remaining:0,failed:true,stars:null,canContinue:false}});expect(failed.controls.map(c=>c.id)).toEqual(['restart','levels']);t.app.activate('free-continue');for(const result of ['dismissed','unavailable','rewarded'] as const)t.app.resolveContinue(result);expect(t.app.state()).toEqual(failed);});
 it('20关通关后完结，20关控件均在390×844内且大于44px',()=>{const t=setup();t.start(20);t.clear();t.app.activate('next');expect(t.app.state().screen).toBe('end');t.app.activate('levels');const s=t.app.state(),controls=s.controls.filter(c=>c.id.startsWith('level-'));expect(controls).toHaveLength(20);for(const c of controls){expect(c.x*s.viewport.unit).toBeGreaterThanOrEqual(0);expect((c.y+c.h)*s.viewport.unit).toBeLessThanOrEqual(844);expect(c.w*s.viewport.unit).toBeGreaterThanOrEqual(44);expect(c.h*s.viewport.unit).toBeGreaterThanOrEqual(44);}});
});

describe('P1-01挑战纯规则边界',()=>{
 it.each([1,2,3])('教学第%d关误卷10次仍可清空、计10错和1星',level=>{const m=createMistakes(level);for(let i=0;i<10;i++)expect(m.blocked('a',i*400,true)).toBe(true);expect(m.state()).toMatchObject({errors:10,remaining:null,failed:false,canContinue:false,stars:null});expect(m.continue()).toBe(false);expect(m.complete()).toBe(true);expect(m.state().stars).toBe(1);});
 it.each([4,11,20])('正式第%d关逐次3→2→1→0，失败前后都没有星',level=>{const m=createMistakes(level);expect(m.state()).toMatchObject({remaining:3,stars:null});for(const [i,remaining] of [2,1,0].entries()){m.blocked('a',i*400,true);expect(m.state()).toMatchObject({remaining,errors:i+1,failed:remaining===0,stars:null});}expect(m.complete()).toBe(false);expect(m.blocked('b',1200,true)).toBe(false);expect(m.state()).toMatchObject({errors:3,remaining:0,stars:null});});
 it('续玩只在失败时生效，恢复为2且仅一次；重新挑战重置',()=>{const m=createMistakes(4);expect(m.continue()).toBe(false);for(let i=0;i<3;i++)m.blocked('a',i*400,true);expect(m.continue()).toBe(true);expect(m.state()).toMatchObject({remaining:2,errors:3,continueUsed:true,failed:false});expect(m.continue()).toBe(false);for(const [i,remaining] of [1,0].entries()){m.blocked('a',800+i*400,true);expect(m.state()).toMatchObject({remaining,errors:4+i,failed:remaining===0});}expect(m.continue()).toBe(false);expect(createMistakes(4).state()).toMatchObject({remaining:3,errors:0,continueUsed:false});});
 it.each([[0,3],[1,2],[2,2],[3,1],[10,1]])('教学关%d错且未续玩，完成后才给%d星',(errors,stars)=>{const m=createMistakes(1);for(let i=0;i<errors;i++)m.blocked('a',i*400,true);expect(m.state().stars).toBeNull();m.complete();expect(m.state()).toMatchObject({stars,errors,continueUsed:false,completed:true});expect(m.complete()).toBe(false);expect(m.blocked('b',5000,true)).toBe(false);expect(m.continue()).toBe(false);expect(m.state().errors).toBe(errors);});
 it.each([[0,3],[1,2],[2,2]])('正式关%d错且未续玩，完成为%d星',(errors,stars)=>{const m=createMistakes(4);for(let i=0;i<errors;i++)m.blocked('a',i*400,true);m.complete();expect(m.state().stars).toBe(stars);});
 it('用过续玩后清空为1星，累计错误不重置',()=>{const m=createMistakes(4);for(let i=0;i<3;i++)m.blocked('a',i*400,true);m.continue();m.complete();expect(m.state()).toMatchObject({errors:3,continueUsed:true,stars:1});});
 it('同目标400ms窗口按各目标最近一次计费计时，不会因别的目标重置',()=>{const m=createMistakes(1);expect(m.blocked('a',0,true)).toBe(true);expect(m.blocked('b',100,true)).toBe(true);expect(m.blocked('a',399,true)).toBe(false);expect(m.blocked('a',400,true)).toBe(true);expect(m.blocked('b',499,true)).toBe(false);expect(m.blocked('b',500,true)).toBe(true);expect(m.state().errors).toBe(4);});
});
describe('v3存档兼容',()=>{
 it('迁移v2不丢纪录、声音、进度与教学，最高十关解锁十一关',()=>{expect(parseProgress({version:2,bests:{1:600,10:9100},currentLevel:10,unlockedLevel:10,tutorialDone:true,soundEnabled:false},{1:100},'on',20)).toEqual({version:3,bests:{1:600,10:9100},currentLevel:11,unlockedLevel:11,tutorialDone:true,soundEnabled:false,freeContinueUsed:false,failureStreaks:{},mistakeRuleSeen:false});});
 it('新键不存在或损坏时先读v2，再迁移v1，旧键不被写入',()=>{const previous={read:()=>({version:2,bests:{10:9100},currentLevel:10}),write:vi.fn()},legacy={read:()=>({1:600}),write:vi.fn()},storage={read(){throw Error();},write:vi.fn()};expect(loadProgress(storage,legacy,()=> 'off',20,previous)).toMatchObject({bests:{10:9100},unlockedLevel:11});expect(previous.write).not.toHaveBeenCalled();expect(legacy.write).not.toHaveBeenCalled();});
 it('新字段往返，损坏的连败值独立过滤',()=>{const p={...initial(),freeContinueUsed:true,failureStreaks:{11:2},mistakeRuleSeen:true};expect(parseProgress(p,{},'off',20)).toEqual(p);expect(parseProgress({...p,failureStreaks:{11:200,12:-1,13:'2',14:1.5,21:2,bad:1}}, {},'off',20).failureStreaks).toEqual({11:2});});
 it('旧首败和连败存档仍能读取，连败跨刷新不再启用无限辅助',()=>{const t=setup();t.start(12);t.fail();t.app.activate('restart');t.fail();const p=JSON.parse(JSON.stringify(t.save.mock.lastCall![0])),fresh=setup(parseProgress(p,{},'off',20));fresh.start(12);expect(fresh.app.state()).toMatchObject({mistakes:{remaining:3,continueUsed:false,errors:0},progress:{freeContinueUsed:true}});});
 it('失败保存报错如实报告，仍可免费重来与首败恢复',()=>{const t=setup();t.save.mockReturnValue(false);t.start();t.fail();expect(t.app.state().storageSaved).toBe(false);t.app.activate('free-continue');expect(t.app.state().screen).toBe('playing');});
});

it('运行命中链：扩展区受阻和已移除条的收卷残影免扣，残影结束后实际受阻才扣',async()=>{
 const {createGame}=await import('../src/render/game');let now=0;
 const ribbons:import('../src/core/game').Ribbon[]=[
  {id:'base',x:100,y:150,length:160,width:30,axis:'h',from:'start',z:0,color:0},
  {id:'middle',x:120,y:120,length:130,width:30,axis:'v',from:'end',z:1,color:1},
  {id:'top',x:180,y:120,length:130,width:30,axis:'v',from:'end',z:2,color:2},
 ];
 const game=createGame({} as CanvasContext,{now:()=>now,sound:{enabled:false,unlock(){},play(){}},update(){}},[{id:12,ribbons}]);game.start(0);
 const tap=(x:number,y:number)=>{const q=boardPoint(x,y,game.state().layout);game.input(q.x,q.y);};
 tap(240,145);expect(game.state().mistakes.remaining).toBe(3); // 扩展区受阻
 tap(190,140);expect(game.state().removed).toEqual(['top']);
 tap(190,160);expect(game.state()).toMatchObject({combo:1,mistakes:{remaining:3}}); // 残影下受阻操作完整取消，不断连击
 now=831;tap(190,160);expect(game.state().mistakes.remaining).toBe(2);
});
