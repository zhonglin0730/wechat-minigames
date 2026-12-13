import {describe,it,expect,vi} from 'vitest';
import {releaseDelay,releaseLift,rollDuration,rollPose} from '../src/render/motion';
import {createGame} from '../src/render/game';
import {levels} from '../src/core/levels';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext,ArtAssets} from '../src/render/types';
import type {Level} from '../src/core/game';
import {ribbonColors} from '../src/render/paper';
import {paperMark} from '../src/render/storage-art';
import {kraftColor,kraftGrain,kraftTone} from '../src/render/kraft';
const a={id:'lower',x:40,y:140,length:230,width:30,axis:'h' as const,from:'start' as const,z:0,color:0};
const b={...a,id:'upper',x:150,y:100,length:110,axis:'v' as const,z:1,color:2};
function recorder(){
 const commands:{kind:string;style:unknown;label?:string}[]=[],noop=()=>{},ctx={globalAlpha:1,createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[k] as unknown)=vi.fn((arg?:unknown)=>commands.push({kind:k,label:k==='fillText'?String(arg):undefined,style:k==='stroke'?ctx.strokeStyle:ctx.fillStyle}));
 return {ctx,commands,noop};
}
function setup(level:Level={id:1,ribbons:[a,b,{...a,id:'free',y:300,length:60}]},art?:ArtAssets,reducedMotion=false,cached=false){
 let now=0;
 const {ctx,commands,noop}=recorder(),base=recorder();
 const createPaperLayer=vi.fn(()=>({image:{},ctx:base.ctx,x:0,y:0,w:360,h:620}));
 const game=createGame(ctx,{art,reducedMotion,createPaperLayer:cached?createPaperLayer:undefined,now:()=>now,sound:{enabled:false,unlock:noop,play:noop},update:noop},[level]);game.start(0);game.resize(360,620);
 function tap(x:number,y:number){const p=boardPoint(x,y,game.state().layout);return game.input(p.x,p.y);}
 function draw(time:number,pressed?:string){now=time;commands.length=0;game.draw(now,true,{pressed});return commands;}
 return {game,tap,draw,ctx,base,createPaperLayer};
}
it('靛蓝卷头的四角星闭合，阴影和高光都用圆接，尖角不穿出窄纸边',()=>{
 const {ctx,commands}=recorder();
 const joins:string[]=[];
 ctx.stroke=()=>{joins.push(ctx.lineJoin);};
 paperMark(ctx,3,0,0,3.8);
 expect(joins).toEqual(['round','round']);
 expect(commands.map(c=>c.kind)).toEqual(expect.arrayContaining(['save','closePath','restore']));
});

describe('密盘静止纸层',()=>{
 function dense():Level{
  return {id:1,liftAfterRoll:true,ribbons:Array.from({length:24},(_,i)=>({
   ...a,x:i%2?208:34,y:24+Math.floor(i/2)*48,z:i,id:'p'+i,length:100,width:24,color:i===0?2:0
  }))};
 }
 it('连画复用，按住和提示回到实时层，取走底纸及重开都不会留旧图',()=>{
  const t=setup(dense(),undefined,false,true);
  const green=(list:typeof t.base.commands)=>list.some(c=>c.kind==='fillRect'&&c.style===ribbonColors[2]);
  expect(green(t.draw(0))).toBe(false);expect(green(t.base.commands)).toBe(true);
  t.draw(16);expect(t.base.ctx.clearRect).toHaveBeenCalledTimes(1);
  expect(green(t.draw(24,'p0'))).toBe(true);
  t.game.highlightHint('p0');expect(t.draw(32).some(c=>c.style==='#fff7cf')).toBe(true);
  t.game.highlightHint(undefined);
  expect(t.tap(37,36)).toBe(true);t.base.commands.length=0;
  expect(green(t.draw(400))).toBe(false);expect(green(t.base.commands)).toBe(false);
  expect(t.base.ctx.clearRect).toHaveBeenCalledTimes(2);
  t.game.start(0);t.draw(420);expect(green(t.base.commands)).toBe(true);
 });
 it.each([true,false])('上层压纸移走后，底层不再画封套，减少动态 %s',reduce=>{
  const level=dense(),under=level.ribbons[0];
  under.kraft=true;level.ribbons[23]={...level.ribbons[23],x:80,y:12,length:46,width:20,axis:'v'};
  const t=setup(level,undefined,reduce,true);
  t.draw(0);expect(t.base.commands.some(c=>c.label==='?')).toBe(true);
  t.base.commands.length=0;expect(t.tap(90,15)).toBe(true);
  if(!reduce){
   expect(t.draw(0).some(c=>c.label==='?')).toBe(true);
   const peeling=t.draw(80);
   expect(peeling.some(c=>c.label==='?')).toBe(false);
   expect(peeling.some(c=>c.kind==='fillRect'&&c.style===kraftColor)).toBe(true);
   expect(peeling.some(c=>c.kind==='fillRect'&&c.style===kraftTone.shade)).toBe(true);
   expect(peeling.some(c=>c.kind==='fillRect'&&c.style===ribbonColors[2])).toBe(true);
   expect(t.draw(280).some(c=>c.kind==='fillRect'&&c.style===kraftTone.shade)).toBe(false);
  }
  t.draw(420);
  expect(t.base.commands.some(c=>c.label==='?')).toBe(false);
  expect(t.base.commands.some(c=>c.kind==='fillRect'&&c.style===ribbonColors[2])).toBe(true);
 });
 it('封套从纸尾的原位置取纹理，揭过第一块后下一块也不跟着滑',()=>{
  const {ctx}=recorder(),texture={width:192,height:192};
  const art:ArtAssets={status:'ready',images:{kraftPaper:texture},failed:[]};
  kraftGrain(ctx,art,{x:118,y:0,w:100,h:30},118);
  expect(ctx.drawImage).toHaveBeenCalledTimes(2);
  expect(ctx.drawImage).toHaveBeenNthCalledWith(1,texture,44,0,148,60,118,0,74,30);
  expect(ctx.drawImage).toHaveBeenNthCalledWith(2,texture,0,0,52,60,192,0,26,30);
 });
 it('素材补到、夜景色边和画布尺寸变化均重绘，淡入期间保持原层次',()=>{
  const art:ArtAssets={status:'loading',images:{},failed:[]},t=setup(dense(),art,false,true);
  t.draw(0);art.images.materials={width:448,height:224};t.draw(20);
  expect(t.base.ctx.drawImage).toHaveBeenCalled();
  t.game.draw(40,true,undefined,true,{fadeFrom:120,fadeTo:200});
  expect(t.base.ctx.clearRect).toHaveBeenCalledTimes(3);
  t.game.resize(320,420,.9);t.draw(65);expect(t.createPaperLayer).toHaveBeenCalledTimes(2);
  t.ctx.globalAlpha=.5;expect(t.draw(80).some(c=>c.kind==='fillRect'&&c.style===ribbonColors[2])).toBe(true);
 });
});
describe('P1-08长度映射和独立动画',()=>{
 it('不同交叉点在卷口经过时依次松开，从另一端卷则先后相反',()=>{
  const near={...b,x:55},far={...b,x:210};
  expect(releaseDelay(a,near)).toBeLessThan(releaseDelay(a,far));
  const reversed={...a,from:'end' as const};
  expect(releaseDelay(reversed,near)).toBeGreaterThan(releaseDelay(reversed,far));
  expect(rollPose(a.length,releaseDelay(a,near)).move).toBeCloseTo(near.x+near.width/2-a.x);
  expect(releaseLift(-1)).toBe(0);
  expect(releaseLift(64)).toBeGreaterThan(.95);
  expect(releaseLift(180)).toBeLessThan(0);
  expect(releaseLift(240)).toBe(0);
 });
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
