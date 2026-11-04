import { boardPoint } from '../src/render/layout';
import { describe,it,expect,vi } from 'vitest';
import { mergeBest,totalScore,parseRecords } from '../src/core/records';
import { loadRecords,saveRecords } from '../src/platform/records';
import { createRecordStorage as webStorage } from '../src/platform/web/records';
import { createRecordStorage as wxStorage } from '../src/platform/wechat/records';
import { levels } from '../src/core/levels';
import { paperPoint } from '../src/core/geometry';
import { hitRibbon } from '../src/render/hit';
describe('跨关纪录',()=>{
 it('只合并更高成绩且保留其它关',()=>{const a={1:600,2:1000};expect(mergeBest(a,1,500)).toEqual({bests:a,total:1600,delta:0,newRecord:false});expect(mergeBest(a,1,600).delta).toBe(0);expect(mergeBest(a,1,900)).toEqual({bests:{1:900,2:1000},total:1900,delta:300,newRecord:true});expect(a[1]).toBe(600);expect(totalScore({})).toBe(0);});
 it('新增关分数只计一次',()=>{const first=mergeBest({},1,600);const second=mergeBest(first.bests,2,1000);expect(second.total).toBe(1600);expect(mergeBest(second.bests,1,600).total).toBe(1600);});
 it('过滤损坏结构',()=>{expect(parseRecords(null)).toEqual({});expect(parseRecords([])).toEqual({});expect(parseRecords({1:600,2:-1,3:1.5,4:'900',bad:5})).toEqual({1:600});});
 it('Web JSON 读写桩',()=>{const data=new Map();vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)});const s=webStorage('test');expect(saveRecords(s,{1:600})).toBe(true);expect(loadRecords(s)).toEqual({1:600});data.set('test','{');expect(loadRecords(s)).toEqual({});vi.unstubAllGlobals();});
 it('微信原生对象读写桩',()=>{const data=new Map();vi.stubGlobal('wx',{getStorageSync:(k:string)=>data.get(k),setStorageSync:(k:string,v:unknown)=>data.set(k,v)});const s=wxStorage('test');expect(saveRecords(s,{2:1000})).toBe(true);expect(loadRecords(s)).toEqual({2:1000});vi.unstubAllGlobals();});
 it('存储不可用时如实返回失败',()=>{const s={read:()=>{throw Error();},write:()=>{throw Error();}};expect(loadRecords(s)).toEqual({});expect(saveRecords(s,{1:100})).toBe(false);});
});

it('仅清空关卡时保存纪录，重开与同分重玩不重复保存',async()=>{
 const {createGame}=await import('../src/render/game');
 const save=vi.fn(()=>true);
 const g=createGame({} as import('../src/render/types').CanvasContext,{now:()=>0,sound:{enabled:false,unlock(){},play(){}},update(){},records:{2:300},saveRecords:save},[{id:1,ribbons:[{id:'a',x:100,y:100,length:100,width:24,axis:'h',from:'start',z:0,color:0}]}]);
 g.resize(360,700);g.start(0);expect(save).not.toHaveBeenCalled();g.input(boardPoint(150,112,g.state().layout).x,boardPoint(150,112,g.state().layout).y);
 expect(g.state()).toMatchObject({total:400,delta:100,newRecord:true});expect(save).toHaveBeenCalledWith({1:100,2:300});
 g.start(0);expect(g.state()).toMatchObject({total:400,score:0,delta:0,newRecord:false});g.input(boardPoint(150,112,g.state().layout).x,boardPoint(150,112,g.state().layout).y);expect(save).toHaveBeenCalledTimes(1);expect(g.state()).toMatchObject({total:400,delta:0,newRecord:false});
});

it('载入前九关纪录后，第十关十连击仍为历史总分，完成才合并本关分',async()=>{
 const {createGame}=await import('../src/render/game');
 const records=Object.fromEntries(levels.slice(0,9).map(level=>[level.id,100*level.ribbons.length*(level.ribbons.length+1)/2]));
 expect(totalScore(records)).toBe(34500);
 const save=vi.fn(()=>true);
 const game=createGame({} as import('../src/render/types').CanvasContext,{now:()=>0,sound:{enabled:false,unlock(){},play(){}},update(){},records,saveRecords:save});
 game.resize(360,700);game.start(9);
 function tapNext(){
  const s=game.state(),r=s.ribbons.find(r=>r.id===s.available[0])!;
  for(const u of [.5,.25,.75,.1,.9])for(const v of [.5,.25,.75]){
   const p=paperPoint(r,r.length*u,r.width*v);
   if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===r.id){const point=boardPoint(p.x,p.y,game.state().layout);game.input(point.x,point.y);return;}
  }
  throw Error('没有可见的合法点按位置');
 }
 expect(game.state()).toMatchObject({score:0,combo:0,total:34500});
 for(let i=0;i<10;i++)tapNext();
 expect(game.state()).toMatchObject({score:5500,combo:10,total:34500});
 expect(save).not.toHaveBeenCalled();
 while(game.state().removed.length<game.state().ribbons.length)tapNext();
 expect(game.state()).toMatchObject({score:9100,total:43600,delta:9100});
 expect(save).toHaveBeenCalledExactlyOnceWith({...records,10:9100});
});
