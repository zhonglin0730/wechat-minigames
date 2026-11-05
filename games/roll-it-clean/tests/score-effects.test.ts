import { boardPoint } from '../src/render/layout';
import { expect, it } from 'vitest';
import { createScore } from '../src/core/score';
import { createEffects,isMilestone } from '../src/render/effects';
import { createGame } from '../src/render/game';
import type { CanvasContext } from '../src/render/types';
import type { Ribbon } from '../src/core/game';
import * as webAds from '../src/platform/web/ads';
import * as wechatAds from '../src/platform/wechat/ads';
import { createContinue } from '../src/platform/ads';
const ribbon:Ribbon={id:'a',x:100,y:100,length:100,width:24,axis:'h',from:'start',z:0,color:0};
it('基础分 100，连续加倍，断连击保留得分和峰值',()=>{
 const s=createScore();s.success();s.success();s.success();expect(s.state()).toEqual({score:600,combo:3,maxCombo:3});s.break();s.success();expect(s.state()).toEqual({score:700,combo:1,maxCombo:3});
});
function setup(){const ribbons=[ribbon,{...ribbon,id:'b',y:200},{...ribbon,id:'c',y:300},{...ribbon,id:'cover',y:300,z:1}];const game=createGame({} as CanvasContext,{now:()=>100,sound:{enabled:false,unlock(){},play(){}},update(){}},[{id:1,ribbons},{id:2,ribbons}]);game.resize(360,700);game.start(0);return game;}
it('点按即卷且动画不锁住连续点按，空白不断连击',()=>{const g=setup();g.input(boardPoint(103,112,g.state().layout).x,boardPoint(103,112,g.state().layout).y);g.input(boardPoint(2,2,g.state().layout).x,boardPoint(2,2,g.state().layout).y);expect(g.state()).toMatchObject({score:100,combo:1});g.input(boardPoint(103,212,g.state().layout).x,boardPoint(103,212,g.state().layout).y);expect(g.state()).toMatchObject({removed:['a','b'],score:300,combo:2,maxCombo:2});});
it('受压纸带断连击，保留分数',()=>{const g=createGame({} as CanvasContext,{now:()=>100,sound:{enabled:false,unlock(){},play(){}},update(){}},[{id:1,ribbons:[ribbon,{...ribbon,id:'base',y:200,length:150},{...ribbon,id:'top',x:180,y:200,z:1}]}]);g.resize(360,700);g.start(0);g.input(boardPoint(103,112,g.state().layout).x,boardPoint(103,112,g.state().layout).y);g.input(boardPoint(103,212,g.state().layout).x,boardPoint(103,212,g.state().layout).y);expect(g.state()).toMatchObject({combo:0,score:100,removed:['a']});expect(g.state().effects.label).toBeUndefined();});
it('出路不通也断连击',()=>{const g=createGame({} as CanvasContext,{now:()=>0,sound:{enabled:false,unlock(){},play(){}},update(){}},[{id:1,ribbons:[{...ribbon,id:'free',y:400},ribbon,{...ribbon,id:'gate',x:240}]}]);g.resize(360,700);g.start(0);g.input(boardPoint(103,412,g.state().layout).x,boardPoint(103,412,g.state().layout).y);g.input(boardPoint(103,112,g.state().layout).x,boardPoint(103,112,g.state().layout).y);expect(g.state()).toMatchObject({combo:0,score:100,removed:['free']});});
it('重开与切关清空计分和特效',()=>{const g=setup();g.input(boardPoint(103,112,g.state().layout).x,boardPoint(103,112,g.state().layout).y);expect(g.state().effects.floats).toHaveLength(1);g.start(0);expect(g.state()).toMatchObject({combo:0,score:0,maxCombo:0,removed:[],effects:{floats:[],bursts:[]}});g.input(boardPoint(103,112,g.state().layout).x,boardPoint(103,112,g.state().layout).y);g.start(1);expect(g.state()).toMatchObject({level:2,score:0,combo:0,effects:{floats:[],bursts:[]}});});
it('每五连击一次里程碑，飘字720ms、纸屑820ms到期移除，断连击220ms淡出',()=>{expect([0,1,4,5,10,15,16].map(isMilestone)).toEqual([false,false,false,true,true,true,false]);const e=createEffects();e.success(5,100,100,0);e.success(6,120,120,10);expect(e.state().floats).toHaveLength(2);expect(e.state().bursts).toHaveLength(1);e.break(100);e.advance(319);expect(e.state().label).toBeDefined();e.advance(320);expect(e.state().label).toBeUndefined();e.advance(720);expect(e.state().floats).toHaveLength(1);e.advance(820);expect(e.state()).toMatchObject({floats:[],bursts:[]});e.success(10,0,0,900);e.clear();expect(e.state()).toEqual({floats:[],bursts:[],label:undefined});});
for(const ads of [webAds,wechatAds])it('平台广告默认不可用，回调保留请求身份',async()=>{expect(await ads.showRewardedVideo()).toBe('unavailable');expect(await ads.requestContinue({requestId:'request-1',challengeId:'challenge-1'})).toMatchObject({result:'unavailable'});});
it('只有完整奖励才允许未来续命',async()=>{for(const result of ['rewarded','dismissed','unavailable'] as const)expect(await createContinue({showRewardedVideo:async()=>result})({requestId:'request-1',challengeId:'challenge-1'})).toEqual({requestId:'request-1',challengeId:'challenge-1',result});});
