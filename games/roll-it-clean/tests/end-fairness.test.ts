import {describe,it,expect,vi} from 'vitest';
import {createProduct} from '../src/render/product';
import {createHitMap,visibleEndPoint,contains} from '../src/render/hit';
import {parseProgress} from '../src/core/progress';
import {emptyWholeProgress} from '../src/core/whole-run';
import {available,blockers,solve,validateLevel,type Ribbon} from '../src/core/game';
import {levels} from '../src/core/levels';
import {paperPoint,polygonArea} from '../src/core/geometry';
import {boardPoint,productLayout,fitBoard} from '../src/render/layout';
import {hitFixtures} from '../src/diagnostics/hit-fixtures';
import {rollDuration} from '../src/render/motion';
import type {CanvasContext} from '../src/render/types';
function boot(name='fairness',width=390){
 let now=0;const noop=()=>{},play=vi.fn(),ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 const definition=hitFixtures.find(f=>f.id===name)!;
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(undefined,{},'off',1),save:()=>true,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play}},definition.stages.map(s=>s.level),{definition,index:0,count:1,progress:emptyWholeProgress()});
 app.resize(width,844,8,8);app.activate('start');
 const point=(x:number,y:number)=>boardPoint(x,y,app.state().layout);
 const tap=(x:number,y:number)=>{const p=point(x,y);app.pointerDown(1,p.x,p.y);app.pointerUp(1,p.x,p.y);};
 const end=(id:string)=>{const s=app.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),id);tap(p.x,p.y);};
 const tick=(dt:number)=>{now+=dt;app.draw(now);};
 const snapshot=()=>{const s=app.state();return {score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,feedback:s.feedback,sounds:play.mock.calls.length};};
 return {app,tap,end,tick,point,snapshot};
}
describe('P1-09真实产品输入的公平性',()=>{
 for(const width of [320,390,460])describe(`${width} CSS px`,()=>{
  it('明确卷端计分，纸面中心/旧A07扩展/空白均取消且保连击',()=>{const t=boot('original',width);t.end('top');t.tick(900);const before=t.snapshot();for(const p of [[190,160],[240,145],[2,2]]){t.tap(p[0],p[1]);expect(t.snapshot()).toEqual(before);expect(t.app.state().gestures.last?.reason).toBe('unconfirmed');}});
  it('受压和出口阻挡仍计错、断连击，绝不改选其他available目标',()=>{const t=boot('fairness',width);t.end('free');t.tick(400);t.end('base');expect(t.app.state()).toMatchObject({score:100,combo:0,removed:['free'],mistakes:{errors:1,remaining:2},feedback:{shaken:'base'}});t.end('adjacent-right');expect(t.app.state()).toMatchObject({removed:['free'],mistakes:{errors:2,remaining:1},feedback:{shaken:'adjacent-right',path:'adjacent-right'}});});
  it('相邻卷端分别归原主，扩展歧义即使一个available也取消整个输入（A07）',()=>{const t=boot('fairness',width);t.end('free');t.tick(400);const before=t.snapshot();expect(t.app.state().available).toContain('adjacent-left');expect(t.app.state().available).not.toContain('adjacent-right');
   const s=t.app.state(),map=createHitMap(s.ribbons,new Set(s.removed),44/s.layout.boardScale),p={x:87.5,y:315};
   expect(map.targets.filter(t=>t.touch.some(poly=>contains(poly,p.x,p.y))).map(t=>t.ribbon.id).sort()).toEqual(['adjacent-left','adjacent-right']);
   expect(map.targets.some(t=>t.exposed.some(poly=>contains(poly,p.x,p.y)))).toBe(false);
   t.tap(p.x,p.y);expect(t.snapshot()).toEqual(before);expect(t.app.state().gestures.last?.reason).toBe('unconfirmed');t.end('adjacent-left');expect(t.app.state().removed).toContain('adjacent-left');});
  it('上层纸面遮住卷端不能穿透或选上层纸面，移除后才可点',()=>{const t=boot('occluded',width),before=t.snapshot();t.tap(103,165);expect(t.snapshot()).toEqual(before);t.end('cover');t.end('base');expect(t.app.state()).toMatchObject({score:300,combo:2,removed:['cover','base'],mistakes:{errors:0}});});
  it('A08同卷端残影重击10次连击不变，下层已available也不能代选；其他目标立即可点',()=>{const t=boot('stacked',width);t.end('upper');const before=t.snapshot();expect(t.app.state().available).toContain('lower');for(let i=0;i<10;i++)t.tap(103,165);expect(t.snapshot()).toEqual(before);t.end('free');expect(t.app.state()).toMatchObject({score:300,combo:2,removed:['upper','free']});t.tick(rollDuration(120));t.end('lower');expect(t.app.state()).toMatchObject({score:600,combo:3,removed:['upper','free','lower'],mistakes:{errors:0}});});
  it('按下归属被另一手指卷走后抬起取消，重复up无提交',()=>{const t=boot('stacked',width),p=t.point(103,165);t.app.pointerDown(2,p.x,p.y);t.end('upper');const before=t.snapshot();for(let i=0;i<10;i++)t.app.pointerUp(2,p.x,p.y);expect(t.snapshot()).toEqual(before);expect(t.app.state().gestures.submissions).toBe(1);});
 });
 it('新卷端实际像素优先于旧目标空白扩展，密集第20关可零等待连续清空',()=>{const noop=()=>{},game= createProduct({} as CanvasContext,{art:{status:'failed',images:{},failed:[]},progress:parseProgress({version:3,currentLevel:20,unlockedLevel:20,tutorialDone:true,mistakeRuleSeen:true},{},'off',20),save:()=>true,now:()=>0,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}});game.resize(390,844,8,8);game.activate('start');for(let i=0;i<34;i++){const s=game.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]),q=boardPoint(p.x,p.y,s.layout);game.pointerDown(1,q.x,q.y);game.pointerUp(1,q.x,q.y);expect(game.state().removed).toHaveLength(i+1);}expect(game.state()).toMatchObject({score:59500,combo:34,mistakes:{errors:0}});});
});

it('全部诊断盘面使用真实规则可解，不更改主线几何',()=>{for(const f of hitFixtures){const l=f.stages[0].level;expect(validateLevel(l)).toEqual([]);expect(solve(l)).toHaveLength(l.ribbons.length);}});
for(const width of [320,390,460])for(const level of levels)it(`${width}px第${level.id}关的每个合法状态：available必须有实际暴露且可归属的卷端（不冻结暴露阈值）`,()=>{
 const p=productLayout(width,844,8,8),l=fitBoard(level.ribbons,p.board.w,p.board.h),scale=l.boardScale*p.unit,seen=new Set<string>();
  const deps=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)]));
  function visit(removed:Set<string>){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);const map=createHitMap(level.ribbons,removed,44/scale);
   const choices=level.ribbons.filter(r=>!removed.has(r.id)&&deps.get(r.id)!.every(id=>removed.has(id)));expect(choices.map(r=>r.id)).toEqual(available(level,removed).map(r=>r.id));
   for(const r of choices){const target=map.targets.find(t=>t.ribbon.id===r.id)!;expect(target.exposed.reduce((n,p)=>n+polygonArea(p),0)).toBeGreaterThan(0);const q=map.point(r.id);expect(map.pick(q.x,q.y)).toMatchObject({kind:'end',ribbon:r});expect(target.exposed.some(poly=>contains(poly,q.x,q.y))).toBe(true);visit(new Set(removed).add(r.id));}
  }visit(new Set());
});
