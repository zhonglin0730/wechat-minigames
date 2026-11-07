import {describe,it,expect,vi} from 'vitest';
import {rollDuration} from '../src/render/motion';
import {createGame} from '../src/render/game';
import {levels} from '../src/core/levels';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext,ArtAssets} from '../src/render/types';
import type {Level} from '../src/core/game';
import {ribbonColors} from '../src/render/paper';
const a={id:'lower',x:40,y:140,length:230,width:30,axis:'h' as const,from:'start' as const,z:0,color:0};
const b={...a,id:'upper',x:150,y:100,length:110,axis:'v' as const,z:1,color:2};
function setup(level:Level={id:1,ribbons:[a,b,{...a,id:'free',y:300,length:60}]},art?:ArtAssets,reducedMotion=false){
 let now=0;const commands:{kind:string;style:unknown}[]=[],noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[k] as unknown)=vi.fn(()=>commands.push({kind:k,style:k==='stroke'?ctx.strokeStyle:ctx.fillStyle}));
 const game=createGame(ctx,{art,reducedMotion,now:()=>now,sound:{enabled:false,unlock:noop,play:noop},update:noop},[level]);game.start(0);game.resize(360,620);
 function tap(x:number,y:number){const p=boardPoint(x,y,game.state().layout);return game.input(p.x,p.y);}
 function draw(time:number){now=time;commands.length=0;game.draw(now);return commands;}
 return {game,tap,draw};
}
describe('P1-08长度映射和独立动画',()=>{
 it('减少动画时同位置露出的下层立即可点，不保留隐形残影或结算等待',()=>{
  const t=setup({id:1,ribbons:[a,{...a,id:'upper',z:1}]},undefined,true);
  expect(t.tap(43,150)).toBe(true);expect(t.game.state().rolling).toEqual([]);
  expect(t.tap(43,150)).toBe(true);t.draw(1);
  expect(t.game.state()).toMatchObject({removed:['upper','lower'],score:300,won:true,rolling:[]});
 });
 it.each([[45,180],[60,180],[180,270],[300,360],[325,360]])('长度%d卷动时长%dms',(length,ms)=>expect(rollDuration(length)).toBe(ms));
 it('全长度区间非递减，映射区间严格递增且覆盖全部旧关长度',()=>{let previous=180;for(let length=1;length<=500;length++){const duration=rollDuration(length);expect(duration).toBeGreaterThanOrEqual(previous);expect(duration).toBeLessThanOrEqual(360);if(length>60&&length<=300)expect(duration).toBeGreaterThan(previous);previous=duration;}for(const r of levels.flatMap(l=>l.ribbons))expect(rollDuration(r.length)).toBeGreaterThanOrEqual(180);});
 it('逻辑当场移除且下一目标可连卷，两个残影按各自时长结束',()=>{const t=setup();expect(t.tap(165,103)).toBe(true);expect(t.game.state()).toMatchObject({removed:['upper'],score:100});expect(t.game.state().available).toContain('lower');expect(t.tap(43,150)).toBe(true);expect(t.game.state()).toMatchObject({removed:['upper','lower'],rolling:['upper','lower'],score:300,combo:2});t.draw(rollDuration(b.length));expect(t.game.state().rolling).toEqual(['lower']);t.draw(rollDuration(a.length));expect(t.game.state().rolling).toEqual([]);});
 it('180ms前仍动画，180ms结束；重复点已离场的独立目标不改分或失误',()=>{const t=setup();t.tap(43,310);const before=t.game.state();expect(t.tap(43,310)).toBe(false);expect(t.game.state().score).toBe(before.score);expect(t.game.state().mistakes).toEqual(before.mistakes);t.draw(179);expect(t.game.state().rolling).toContain('free');t.draw(180);expect(t.game.state().rolling).not.toContain('free');});
 it('360ms长条结束，不影响仍可用的其他合法目标',()=>{const t=setup({id:1,ribbons:[{...a,length:300},{...a,id:'free',y:300,length:60}]});t.tap(43,150);t.draw(359);expect(t.game.state().rolling).toEqual(['lower']);t.tap(43,310);expect(t.game.state().score).toBe(300);t.draw(360);expect(t.game.state().rolling).toEqual(['free']);});
 it('末条较短时结算等待其他并行长条完成，最多360ms且不截断动画',()=>{const t=setup({id:1,ribbons:[{...a,length:300},{...a,id:'free',y:300,length:60}]});t.tap(43,150);t.draw(10);t.tap(43,310);t.draw(200);expect(t.game.state()).toMatchObject({won:false,rolling:['lower'],score:300});t.draw(361);expect(t.game.state()).toMatchObject({won:true,rolling:[],score:300});});
 it('在场层盖过已移除的动画，交叉下一条即时可见，不遗留接触阴影',()=>{const t=setup();let commands=t.draw(0);expect(commands.filter(c=>c.kind==='stroke'&&c.style==='#39291f80')).toHaveLength(1);t.tap(165,103);commands=t.draw(1);expect(commands.filter(c=>c.kind==='stroke'&&c.style==='#39291f80')).toHaveLength(0);const fills=commands.filter(c=>c.kind==='fillRect').map(c=>c.style);expect(fills.indexOf(ribbonColors[2])).toBeGreaterThanOrEqual(0);expect(fills.indexOf(ribbonColors[2])).toBeLessThan(fills.indexOf(ribbonColors[0]));});
 it('更高层的出口阻挡不画接触阴影，斜向交叉仍有阴影',()=>{const t=setup({id:1,ribbons:[a,{...a,id:'gate',x:300,length:30,z:2}]});expect(t.draw(0).filter(c=>c.kind==='stroke'&&c.style==='#39291f80')).toHaveLength(0);const angled=setup({id:1,ribbons:[a,{...b,axis:'h',angle:45}]});expect(angled.draw(0).filter(c=>c.kind==='stroke'&&c.style==='#39291f80')).toHaveLength(1);});
 it.each(['loading','failed'] as const)('资源%s时不等待素材即可卷动、计分和释放下层',status=>{const t=setup(undefined,{status,images:{},failed:[]});t.draw(0);t.tap(165,103);t.draw(16);expect(t.game.state()).toMatchObject({score:100,removed:['upper']});expect(t.game.state().available).toContain('lower');});
});
