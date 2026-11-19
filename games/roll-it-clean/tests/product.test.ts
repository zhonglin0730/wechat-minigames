import { visibleEndPoint } from '../src/render/hit';
import { describe,it,expect,vi } from 'vitest';
import { parseProgress,type Progress } from '../src/core/progress';
import { loadProgress,saveProgress } from '../src/platform/progress';
import { createProduct } from '../src/render/product';
import { boardPoint,fitBoard,productLayout } from '../src/render/layout';
import { paperPoint,paperPolygon,polygonBounds } from '../src/core/geometry';
import { hitRibbon } from '../src/render/hit';
import { levels } from '../src/core/levels';
import type { CanvasContext,ArtAssets } from '../src/render/types';
const initial=()=>parseProgress(undefined,{},'on',10);
function setup(progress=initial(),cache=false){
 let now=0;const save=vi.fn((_progress:Progress)=>true),play=vi.fn();
 const noop=()=>{},ctx={fillStyle:'',strokeStyle:'',font:'',textAlign:'',shadowColor:'',shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,globalAlpha:1,lineWidth:1,createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[k] as unknown)=noop;
 const art:ArtAssets={status:'failed',images:{},failed:[]},surfaceCtx={...ctx,fill:vi.fn(),moveTo:vi.fn()},createSurface=vi.fn((width:number,height:number)=>({image:{width,height},ctx:surfaceCtx}));
 const app=createProduct(ctx,{art,progress,save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:true,unlock:noop,play},createSurface:cache?createSurface:undefined},levels.slice(0,10));
 const tick=(dt=16)=>{now+=dt;app.draw(now);};
 function tapNext(){const s=app.state(),r=s.ribbons.find(r=>r.id===s.available[0])!;
  const p=visibleEndPoint(s.ribbons,new Set(s.removed),r.id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);
 }
 function clear(){if(app.state().screen==='rule')app.activate('understood');while(app.state().removed.length<app.state().ribbons.length)tapNext();tick(1100);}
 return {app,tick,clear,tapNext,save,play,art,createSurface,surfaceCtx};
}
describe('产品存档迁移',()=>{
 it('旧纪录、总分和声音保留，进度推导为下一关',()=>{expect(parseProgress(undefined,{1:600,2:1000},'off',10)).toEqual({version:3,freeContinueUsed:false,failureStreaks:{},mistakeRuleSeen:false,bests:{1:600,2:1000},currentLevel:3,unlockedLevel:3,tutorialDone:true,soundEnabled:false,continueData:initial().continueData});});
 it('新用户从第一关开始；损坏字段独立恢复、当前关不得越过解锁',()=>{expect(initial()).toMatchObject({currentLevel:1,unlockedLevel:1,tutorialDone:false});expect(parseProgress({version:2,bests:{1:600,bad:5},currentLevel:10,unlockedLevel:0,tutorialDone:true,soundEnabled:false},{},'on',10)).toMatchObject({bests:{1:600},currentLevel:2,unlockedLevel:2,tutorialDone:true,soundEnabled:false});});
 it('新版存档往返，十关后继续入口仍在第十关',()=>{const p={...initial(),bests:{10:9100},currentLevel:10,unlockedLevel:10,tutorialDone:true};expect(parseProgress(p,{},'off',10)).toEqual(p);});
 it('存储异常隔离并如实返回保存失败',()=>{const s={read(){throw Error('读失败');},write(){throw Error('写失败');}};expect(loadProgress(s,s,()=>{throw Error();},10)).toEqual({...initial(),loadIssue:'read-failed'});expect(saveProgress(s,initial())).toBe(false);});
});
describe('完整产品流程',()=>{
 it('背景音乐、纸艺音效分别保存，单开关静音档的原设置可独立切换',()=>{
  const t=setup({...initial(),soundEnabled:false});t.app.activate('settings');
  const toggles=()=>t.app.state().controls.filter(c=>c.id==='music'||c.id==='sound').map(c=>c.pressed);
  expect(toggles()).toEqual([false,false]);
  t.app.activate('sound');expect(toggles()).toEqual([false,true]);
  expect(t.save.mock.lastCall?.[0]).toMatchObject({musicEnabled:false,soundEnabled:true});
  t.app.activate('music');expect(toggles()).toEqual([true,true]);
  t.save.mockReturnValue(false);t.app.activate('music');expect(toggles()).toEqual([true,true]);
 });
 it('首页、锁关、一次性教学、暂停、设置、重来和返回',()=>{
  const {app,tick,tapNext,save}=setup();expect(app.state().screen).toBe('home');app.activate('levels');expect(app.state().controls.find(c=>c.id==='level-2')?.disabled).toBe(true);app.activate('level-2');expect(app.state().screen).toBe('levels');app.activate('back');app.activate('start');expect(app.state()).toMatchObject({screen:'playing',tutorial:true,progress:{tutorialDone:true}});expect(save).toHaveBeenCalled();
  app.activate('skip');expect(app.state().tutorial).toBe(false);tapNext();const s=app.state();app.activate('pause');tick(5000);expect(app.state().score).toBe(s.score);app.activate('sound');expect(app.state().soundEnabled).toBe(false);app.activate('resume');expect(app.state().removed).toEqual(s.removed);app.activate('pause');app.activate('restart');expect(app.state()).toMatchObject({score:0,tutorial:false});app.activate('pause');app.activate('home');expect(app.state().screen).toBe('home');app.activate('settings');app.activate('close');expect(app.state().screen).toBe('home');
 });
 it('逐关清空、结算三入口、顺序解锁、总分、完结与重玩不重复累计',()=>{
  const {app,clear}=setup();app.activate('start');
  for(let n=1;n<=10;n++){clear();expect(app.state()).toMatchObject({screen:'win',level:n,progress:{unlockedLevel:Math.min(n+1,10)}});expect(app.state().controls.map(c=>c.id)).toEqual(['next','levels','replay']);app.activate('next');}
  expect(app.state()).toMatchObject({screen:'end',total:43600});app.activate('levels');app.activate('back');expect(app.state().screen).toBe('end');app.activate('home');app.activate('start');expect(app.state()).toMatchObject({level:10,tutorial:false});clear();expect(app.state()).toMatchObject({total:43600,delta:0,newRecord:false});
 });
 it('暂停冻结收卷与结算倒计时',()=>{const {app,tick,tapNext}=setup();app.activate('start');for(let i=0;i<3;i++)tapNext();app.activate('pause');tick(5000);expect(app.state().won).toBe(false);app.activate('resume');tick(179);expect(app.state().screen).toBe('playing');tick(182);expect(app.state().screen).toBe('win');});
 it('保存失败不阻塞清关并暴露诊断',()=>{const p=setup();p.save.mockReturnValue(false);p.app.activate('start');p.clear();expect(p.app.state()).toMatchObject({screen:'win',storageSaved:false,total:600});});
 it('一张纸面与两张半尺寸光影缓存跨画面复用，尺寸变化才重建',()=>{
  const t=setup(initial(),true);t.app.activate('start');t.tick();
  const halfHeight=t.app.state().viewport.height/2;
  expect(t.createSurface.mock.calls).toEqual([[390,844],[180,halfHeight],[180,halfHeight]]);
  t.tick();t.app.activate('pause');t.tick();expect(t.createSurface).toHaveBeenCalledTimes(3);
  t.app.resize(320,568);t.tick();const resizedHalf=t.app.state().viewport.height/2;
  expect(t.createSurface.mock.calls.slice(3)).toEqual([[320,568],[180,resizedHalf],[180,resizedHalf]]);
 });
 it('猫咪图集后到不重建纸面，也不重置当前局面',()=>{const t=setup(initial(),true);t.art.status='loading';t.app.activate('start');t.tick();const cached=t.createSurface.mock.calls.length;t.tapNext();const id=t.app.state().challengeId;t.art.images.cats={width:1774,height:887};t.art.status='ready';t.tick();expect(t.createSurface).toHaveBeenCalledTimes(cached);expect(t.app.state()).toMatchObject({score:100,challengeId:id,removed:['key']});});
});
describe('共享比例与命中约束',()=>{
 it('按整关包围盒适配，留出卷头安全边距；不同关卡不复用固定缩放',()=>{for(const level of levels){const l=fitBoard(level.ribbons,344,626),b=polygonBounds(level.ribbons.flatMap(paperPolygon));expect(b.x*l.boardScale+l.boardX).toBeGreaterThanOrEqual(21.99);expect((b.x+b.w)*l.boardScale+l.boardX).toBeLessThanOrEqual(322.01);expect(b.y*l.boardScale+l.boardY).toBeGreaterThanOrEqual(21.99);}expect(fitBoard(levels[0].ribbons,344,626).boardScale).toBeGreaterThan(fitBoard(levels[9].ribbons,344,626).boardScale);});
 it('纸艺陪伴条与玩法区隔开，胶囊与底部安全区不侵入内容',()=>{for(const [w,h,top,bottom] of [[390,844,8,8],[390,844,62,34],[460,900,8,8]]){const l=productLayout(w,h,top,bottom);expect(l.header.y*l.unit).toBeGreaterThanOrEqual(top);expect(l.board.h*l.unit).toBeGreaterThan(490);expect(l.decoration.y).toBeGreaterThan(l.board.y+l.board.h);expect(l.decoration.h).toBe(78);expect(l.decoration.y+78).toBeLessThanOrEqual(l.height-l.bottom);expect(l.homeCenter+(-281+234)/2).toBeCloseTo(l.homePanel.y+l.homePanel.h/2);}});
});
