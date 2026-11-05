import { describe,it,expect,vi } from 'vitest';
import { createGestures } from '../src/core/gestures';
import { createProduct } from '../src/render/product';
import { parseProgress } from '../src/core/progress';
import { boardPoint } from '../src/render/layout';
import type { Ribbon } from '../src/core/game';
import type { CanvasContext } from '../src/render/types';

describe('D03手势确认纯规则',()=>{
 it('同手势重复按下/抬起10次只提交一次，先消费再回调',()=>{
  const submit=vi.fn(()=>{input.up(1,10,10);}),input=createGestures(()=>'a',submit);
  for(let i=0;i<10;i++)expect(input.down(1,10,10)).toBe(1);
  expect(submit).not.toHaveBeenCalled();
  for(let i=0;i<10;i++)input.up(1,10,10);
  expect(submit).toHaveBeenCalledExactlyOnceWith({gestureId:1,target:'a',x:10,y:10});
  expect(input.state()).toMatchObject({submissions:1,active:[],last:{gestureId:1,reason:'confirmed'}});
  expect(input.down(1,10,10)).toBe(2);input.up(1,10,10);expect(submit).toHaveBeenCalledTimes(2);
 });
 it.each([[7.9,true],[8,true],[8.1,false]])('累计移动%spx，确认结果%s',(distance,confirmed)=>{
  const submit=vi.fn(),input=createGestures(()=>'a',submit);input.down(1,0,0);input.move(1,distance,0);input.up(1,distance,0);
  expect(submit).toHaveBeenCalledTimes(confirmed?1:0);expect(input.state().last).toMatchObject({distance,reason:confirmed?'confirmed':'drag'});
 });
 it('移动路程累计，不用最终位移；跨阈值后退回原点仍取消',()=>{const submit=vi.fn(),input=createGestures(()=>'a',submit);input.down(1,0,0);input.move(1,5,0);input.up(1,0,0);expect(submit).not.toHaveBeenCalled();expect(input.state().last).toMatchObject({reason:'drag',distance:10});});
 it('抬起的最后一段位移也计入；斜向使用欧氏距离',()=>{const submit=vi.fn(),input=createGestures(()=>'a',submit);input.down(1,0,0);input.move(1,3,4);input.up(1,6,8);expect(input.state().last).toMatchObject({reason:'drag',distance:10});expect(submit).not.toHaveBeenCalled();});
 it('按下或抬起不明确、不同目标均取消，不从空白滑入后执行',()=>{
  const submit=vi.fn(),input=createGestures(x=>x<0?undefined:x<4?'a':'b',submit);
  input.down(1,-1,0);input.up(1,1,0);expect(input.state().last?.reason).toBe('unconfirmed');
  input.down(1,1,0);input.up(1,-1,0);expect(input.state().last?.reason).toBe('unconfirmed');
  input.down(1,3,0);input.up(1,5,0);expect(input.state().last?.reason).toBe('target-changed');expect(submit).not.toHaveBeenCalled();
 });
 it('cancel/取消全部后的迟到抬起和未按下的抬起不提交',()=>{const submit=vi.fn(),input=createGestures(()=>'a',submit);input.up(1,0,0);input.down(1,0,0);input.cancel(1);input.up(1,0,0);input.down(1,0,0);input.down(2,0,0);input.cancelAll();input.up(1,0,0);input.up(2,0,0);expect(submit).not.toHaveBeenCalled();expect(input.state().active).toEqual([]);});
 it('两个指针可反序完成；独立手势立即提交，无全局锁',()=>{const submit=vi.fn(),input=createGestures(x=>String(x),submit);input.down(1,1,0);input.down(2,2,0);input.up(2,2,0);input.up(1,1,0);expect(submit.mock.calls.map(([tap])=>tap.gestureId)).toEqual([2,1]);});
});

const ribbons:Ribbon[]=[
 {id:'base',x:100,y:150,length:160,width:30,axis:'h',from:'start',z:0,color:0},
 {id:'middle',x:120,y:120,length:130,width:30,axis:'v',from:'end',z:1,color:1},
 {id:'top',x:180,y:120,length:130,width:30,axis:'v',from:'end',z:2,color:2},
 {id:'free',x:20,y:400,length:60,width:30,axis:'h',from:'end',z:0,color:3},
];
function setup(width=390){
 let now=0;const noop=()=>{},play=vi.fn(),ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 const progress=parseProgress({version:3,currentLevel:4,unlockedLevel:4,tutorialDone:true,mistakeRuleSeen:true},{},'off',4);
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress,save:()=>true,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play}},[1,2,3,4].map(id=>({id,ribbons})));
 app.resize(width,844);app.activate('start');
 const point=(x:number,y:number)=>boardPoint(x,y,app.state().layout);
 const tap=(x:number,y:number)=>{const p=point(x,y);app.pointerDown(1,p.x,p.y);app.pointerUp(1,p.x,p.y);};
 const tick=(dt:number)=>{now+=dt;app.draw(now);};
 const snapshot=()=>{const s=app.state();return {score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,feedback:s.feedback,plays:play.mock.calls.length};};
 return {app,point,tap,tick,snapshot,play};
}
describe('P1-02真实产品输入合同与A07/A08',()=>{
 it('按下不改变规则；同一抬起回调10次只有一次计分',()=>{const t=setup(),p=t.point(195,247);const before=t.snapshot();t.app.pointerDown(7,p.x,p.y);expect(t.snapshot()).toEqual(before);for(let i=0;i<10;i++)t.app.pointerUp(7,p.x,p.y);expect(t.app.state()).toMatchObject({score:100,combo:1,removed:['top'],gestures:{submissions:1,last:{gestureId:1,reason:'confirmed'}}});});
 it.each([320,390,460])('%dpx视口下阈值仍以CSS像素判断，7.9px确认、8.1px取消',width=>{
  for(const distance of [7.9,8.1]){const t=setup(width),p=t.point(195,247),before=t.snapshot();t.app.pointerDown(1,p.x,p.y);t.app.pointerMove(1,p.x+distance,p.y);t.app.pointerUp(1,p.x+distance,p.y);if(distance<8)expect(t.app.state()).toMatchObject({score:100,combo:1});else expect(t.snapshot()).toEqual(before);}
 });
 it('空白和拖动不改分/连击/errors/机会，拖动回原点也无副作用',()=>{const t=setup();t.tap(195,247);const before=t.snapshot();t.tap(2,2);expect(t.snapshot()).toEqual(before);const p=t.point(103,165);t.app.pointerDown(1,p.x,p.y);t.app.pointerMove(1,p.x+5,p.y);t.app.pointerUp(1,p.x,p.y);expect(t.snapshot()).toEqual(before);expect(t.app.state().gestures.last?.reason).toBe('drag');});
 it('A07：受阻扩展命中取消整次操作，不断连击、不发反馈、不计错',()=>{const t=setup();t.tap(195,247);t.tick(900);const before=t.snapshot();t.tap(240,145);expect(t.snapshot()).toEqual(before);expect(t.app.state().gestures.last?.reason).toBe('unconfirmed');});
 it('合法目标的唯一卷端扩展可明确确认，立即卷走且不扣机会',()=>{const t=setup();t.tap(195,260);expect(t.app.state()).toMatchObject({score:100,combo:1,removed:['top'],mistakes:{errors:0,remaining:3},gestures:{submissions:1}});});
 it('A08：卷走顶条后同坐标重击10次不穿透扣错或断连击，残影结束后可正常判断',()=>{const t=setup();t.tap(195,247);const before=t.snapshot();for(let i=0;i<10;i++)t.tap(195,247);expect(t.snapshot()).toEqual(before);t.tick(900);t.tap(103,165);expect(t.app.state()).toMatchObject({score:100,combo:0,mistakes:{errors:1,remaining:2}});});
 it('其他合法目标在受阻反馈期间立即响应，重复受阻仍按400ms合并',()=>{const t=setup();t.tap(103,165);t.tap(103,165);expect(t.app.state().mistakes.errors).toBe(1);t.tap(195,247);t.tap(77,415);expect(t.app.state()).toMatchObject({removed:['top','free'],score:300,combo:2,mistakes:{errors:1,remaining:2}});expect(t.play.mock.calls.filter(([kind])=>kind==='blocked')).toHaveLength(1);});
 it('暂停、重开、resize取消未完成手势，迟到抬起不能作用于新局',()=>{const t=setup(),p=t.point(195,247);t.app.pointerDown(1,p.x,p.y);t.app.pause();t.app.activate('restart');t.app.pointerUp(1,p.x,p.y);expect(t.app.state().score).toBe(0);t.app.pointerDown(1,p.x,p.y);t.app.resize(390,844);t.app.pointerUp(1,p.x,p.y);expect(t.app.state().score).toBe(0);});
 it('第3错只弹失败面板，重复抬起/其他旧指针不能误续玩',()=>{
  const t=setup(),p=t.point(103,165);for(let i=0;i<2;i++){t.tap(103,165);t.tick(400);}
  t.app.pointerDown(2,p.x,p.y);t.app.pointerDown(1,p.x,p.y);expect(t.app.state().screen).toBe('playing');
  for(let i=0;i<10;i++)t.app.pointerUp(1,p.x,p.y);t.app.pointerUp(2,p.x,p.y);
  expect(t.app.state()).toMatchObject({screen:'failure',mistakes:{errors:3,remaining:0,continueUsed:false},gestures:{submissions:3,active:[]}});
 });
});
