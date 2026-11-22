import {expect,it,vi} from 'vitest';
import {createProduct} from '../src/render/product';
import {createGame} from '../src/render/game';
import {createEffects,drawPaperEffects} from '../src/render/effects';
import {paperFont} from '../src/render/typography';
import {paperMainLevels} from '../src/content/paper-main';
import {levels as legacyLevels} from '../src/core/levels';
import {available,blockers,solve,validateLevel} from '../src/core/game';
import {parseProgress,type Progress} from '../src/core/progress';
import {createHitMap,visibleEndPoint} from '../src/render/hit';
import {fitBoard,productLayout,boardPoint} from '../src/render/layout';
import {blockedCopy,catInteractionCopy} from '../src/copy';
import {homeCompanionFrame,homeCompanionGesture} from '../src/render/home-companions';
import type {CanvasContext} from '../src/render/types';
function setup(reducedMotion=false){
 let now=0,allowed=true,durable:Progress|undefined;const noop=()=>{},texts:string[]=[],fonts:string[]=[];
 const ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage'] as const)(ctx[key] as unknown)=vi.fn();
 ctx.fillText=t=>{texts.push(t);fonts.push(ctx.font);};
 const save=vi.fn((p:Progress)=>{if(allowed)durable=structuredClone(p);return allowed;});
 const app=createProduct(ctx,{art:{images:{cats:{width:1774,height:887}},status:'ready',failed:[]},progress:parseProgress(undefined,{},'off',20),save,now:()=>now,serverDay:()=>'2026-11-06',sound:{enabled:false,unlock:noop,play:noop},reducedMotion},paperMainLevels);
 const tick=(dt=16)=>{now+=dt;app.draw(now);};
 app.resize(390,844,8,8);tick();
 const tap=(id:string)=>{const s=app.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);tick(400);};
 return {app,tick,tap,ctx,texts,fonts,save,durable:()=>durable,allow:(value:boolean)=>allowed=value};
}
it('远处出口挡纸在动画后仍有连线，移开后立刻清除',()=>{
 const {ctx,texts}=setup(true);
 let now=0;
 const ribbon={id:'roll',x:36,y:240,length:92,width:24,axis:'h',from:'start',z:1,color:0} as const;
 const gate={...ribbon,id:'gate',x:260,length:60,z:0};
 const game=createGame(ctx,{paperTap:true,reducedMotion:true,now:()=>now,update(){},sound:{enabled:false,unlock(){},play(){}}},[{id:1,ribbons:[ribbon,gate]}]);
 game.resize(352,510);
 const tap=(x:number,y:number)=>{const l=game.state().layout;return game.input(l.boardX+x*l.boardScale,l.boardY+y*l.boardScale);};
 expect(tap(54,252)).toBe(true);
 expect(game.state().feedback).toMatchObject({path:'roll',highlighted:['gate']});
 now=1100;vi.mocked(ctx.moveTo).mockClear();vi.mocked(ctx.lineTo).mockClear();
 game.draw(now,true);
 expect(ctx.moveTo).toHaveBeenCalledWith(128,252);
 expect(ctx.lineTo).toHaveBeenCalledWith(290,252);
 expect(ctx.moveTo).toHaveBeenCalledWith(290,252);
 expect(texts).toContain(blockedCopy.exit);
 now=1600;vi.mocked(ctx.lineTo).mockClear();game.draw(now,true);
 expect(ctx.lineTo).not.toHaveBeenCalledWith(290,252);
 now=1800;game.start(0);expect(tap(54,252)).toBe(true);
 now=2250;expect(tap(275,252)).toBe(true);
 expect(game.state().feedback.path).toBeUndefined();
 texts.length=0;game.draw(now,true);
 expect(texts).not.toContain(blockedCopy.exit);
});
it('首页矮窗口：标题不碰导航，操作和底部状态完整处于安全区',()=>{
 const t=setup();for(const [w,h] of [[320,568],[390,600],[460,600],[390,844],[460,900]]){
  t.app.resize(w,h,8,8);t.tick();const l=productLayout(w,h,8,8);
  expect(l.home.titleY-l.home.titleSize).toBeGreaterThan(l.header.y+l.header.h);
  expect(l.home.statusY*l.unit).toBeLessThanOrEqual(h-8);
  expect(l.home.scoreY+12).toBeLessThan(l.home.start.y);
  for(const c of t.app.state().controls){expect(c.y*l.unit).toBeGreaterThanOrEqual(8);expect((c.y+c.h)*l.unit).toBeLessThanOrEqual(h-8);}
 }
 expect(new Set(t.fonts.map(f=>f.slice(f.indexOf('px')+3)))).toEqual(new Set([paperFont(16).split('px ')[1]]));
});
it('首页七猫按交付顺序取独立待机和点按帧，减少动态仍可变脸',()=>{
 for(const [row,cat] of (['calico','black','tabby','british','siamese','american','ragdoll'] as const).entries()){
  const idle={x:0,y:row*320,w:320,h:320};
  expect(homeCompanionFrame(cat)).toEqual(idle);
  expect(homeCompanionFrame(cat,true)).toEqual({...idle,x:320});
 }
 expect(homeCompanionGesture(-1)).toEqual({tapped:false,lift:0});
 expect(homeCompanionGesture(90)).toEqual({tapped:true,lift:.038});
 expect(homeCompanionGesture(90,true)).toEqual({tapped:true,lift:0});
 expect(homeCompanionGesture(1149).tapped).toBe(true);
 expect(homeCompanionGesture(1150)).toEqual({tapped:false,lift:0});
});
it('触摸猫咪只改变表现，提示通过原有一次提示合同',()=>{
 const t=setup(),saved=t.save.mock.calls.length;t.app.activate('pet-cat');t.tick(100);
 expect(t.app.state().catPerformance).toMatchObject({moment:'pet',line:catInteractionCopy.orange.pet[0]});
 expect(t.app.state().catPerformance.affection).toBeGreaterThan(0);expect(t.save).toHaveBeenCalledTimes(saved+1);
 t.app.activate('start');t.app.activate('skip');t.tick();const before=t.app.state(),writes=t.save.mock.calls.length;
 t.app.activate('pet-cat');t.tick(100);expect(t.app.state()).toMatchObject({score:before.score,removed:before.removed,hint:before.hint,mistakes:before.mistakes});expect(t.save).toHaveBeenCalledTimes(writes+1);
 t.app.activate('hint');expect(t.app.state()).toMatchObject({hint:{used:true,target:before.available[0]},catPerformance:{moment:'hint',line:catInteractionCopy.orange.hint[0]}});
 const serial=t.app.state().catPerformance.serial;t.app.activate('hint');expect(t.app.state().catPerformance.serial).toBe(serial);
 const reduced=setup(true);reduced.app.activate('pet-cat');reduced.tick(100);expect(reduced.app.state().catPerformance).toMatchObject({lean:0,lift:0,squash:0,affection:0,line:catInteractionCopy.orange.pet[0]});
});
it('首关结算预告花花，第 2 关仍由小橘陪伴',()=>{
 const t=setup();t.app.activate('start');t.app.activate('skip');t.tick();
 while(t.app.state().removed.length<t.app.state().ribbons.length)t.tap(t.app.state().available[0]);
 t.tick(500);expect(t.app.state().collection?.cats.find(c=>c.id==='calico')?.status).toBe('locked');
 expect(t.app.state().controls.find(c=>c.id==='next')?.label).toBe('下一关');
 t.app.activate('next');expect(t.app.state()).toMatchObject({screen:'playing',level:2,companionCat:'orange'});
});
it('实际绘制连击墨字和彩纸，快速连点保持有界，减少动态不撒纸屑',()=>{
 const t=setup(),e=createEffects();for(let i=1;i<=30;i++)e.success(i,180,300,i);expect(e.state().floats).toHaveLength(3);expect(e.state().bursts).toHaveLength(2);
 vi.mocked(t.ctx.rotate).mockClear();drawPaperEffects(t.ctx,e.state(),150);expect(t.texts).toContain('+3000');expect(t.texts).toContain('连击 ×30');expect(t.ctx.rotate).toHaveBeenCalledTimes(16);
 vi.mocked(t.ctx.rotate).mockClear();drawPaperEffects(t.ctx,e.state(),200,true);expect(t.ctx.rotate).not.toHaveBeenCalled();e.advance(1000);expect(e.state().floats).toHaveLength(0);expect(e.state().bursts).toHaveLength(0);
});
it('旧版原关卡保留；新包保留教学，后十关包含不同角度布局和依赖结构',()=>{
 expect(paperMainLevels).toHaveLength(20);expect(paperMainLevels.slice(0,3)).toEqual(legacyLevels.slice(0,3));
 const angleSignatures=new Set(),graphSignatures=new Set();
 for(const level of paperMainLevels.slice(3)){expect(level).not.toEqual(legacyLevels[level.id-1]);expect(available(level,new Set())).toHaveLength(2);}
 for(const level of paperMainLevels.slice(10)){
  angleSignatures.add([...new Set(level.ribbons.map(r=>r.angle))].sort().join(','));
  graphSignatures.add(level.ribbons.map(r=>blockers(level,r.id,new Set()).length).sort((a,b)=>a-b).join(','));
 }expect(angleSignatures.size).toBeGreaterThanOrEqual(8);expect(graphSignatures.size).toBeGreaterThanOrEqual(8);
});
for(const level of paperMainLevels.slice(3))it(`新版 ${level.id}：所有合法路径可清空，三尺寸卷端可归属`,()=>{
 expect(validateLevel(level)).toEqual([]);expect(solve(level)).toHaveLength(level.ribbons.length);
 const deps=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)])),seen=new Set<string>();
 const scales=[320,390,460].map(w=>{const l=productLayout(w,844,8,8),s=fitBoard(level.ribbons,l.board.w,l.board.h).boardScale*l.unit;if(w===390)expect(32*s).toBeGreaterThanOrEqual(30);return s;});
 function visit(removed:Set<string>){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);
  const choices=level.ribbons.filter(r=>!removed.has(r.id)&&deps.get(r.id)!.every(id=>removed.has(id)));
  if(removed.size===level.ribbons.length)return;expect(choices.length).toBeGreaterThan(0);
  for(const scale of scales){const map=createHitMap(level.ribbons,removed,44/scale);for(const r of choices){const p=map.point(r.id);expect(p).toBeDefined();expect(map.pick(p.x,p.y)?.ribbon.id).toBe(r.id);}}
  for(const r of choices)visit(new Set(removed).add(r.id));
 }visit(new Set());
});
