import {describe,expect,it} from 'vitest';
import {emptyRecruitmentData,createRecruitmentLedger} from '../src/core/recruitment';
import {longlineCatGoals as goal,parseLonglineCats,recordLonglineAction,settleLonglineCats,type LonglineCats} from '../src/core/longline-cats';
import {CAT_COLLECTION_V2} from '../src/core/cat-collection';

const base=parseLonglineCats(undefined);
const completed={...base,packed:300,pets:50};

describe('v2 长线猫咪进度',()=>{
 it('空档归零，保存读取往返，坏值拒绝以保护原档',()=>{
  expect(base).toEqual({version:1,packed:0,pets:0,lastSlotSaves:0});
  expect(parseLonglineCats(JSON.parse(JSON.stringify(completed)))).toEqual(completed);
  for(const value of [null,{}, {...base,version:2},{...base,packed:-1},{...base,packed:301},{...base,pets:1.5},{...base,lastSlotSaves:1}]){
   expect(()=>parseLonglineCats(value)).toThrow('invalid-longline-cats');
  }
 });
 it('普通打包与末格救回只加一次包数，计数达到各自门槛后封顶',()=>{
  let data=recordLonglineAction(base,'last-slot-save');
  expect(data).toEqual({...base,packed:1,lastSlotSaves:1});
  for(let i=0;i<610;i++)data=recordLonglineAction(data,i%2?'pack':'last-slot-save');
  for(let i=0;i<80;i++)data=recordLonglineAction(data,'pet');
  expect(data).toEqual({version:1,packed:goal.packed,lastSlotSaves:goal.lastSlotSaves,pets:goal.pets});
  expect(recordLonglineAction(data,'pet')).toBe(data);
  expect(recordLonglineAction(data,'pack')).toBe(data);
 });
 it('点点从精选第14日获得，未满足糯糯条件保持锁定，奖励永远只发一次',()=>{
  const fresh=emptyRecruitmentData(CAT_COLLECTION_V2);
  expect(settleLonglineCats(fresh,base,13,0)).toBe(fresh);
  const earned=settleLonglineCats(fresh,base,14,0);
  expect(earned.collection.ownedCats).toEqual(['orange','siamese']);
  expect(settleLonglineCats(earned,base,14,0)).toBe(earned);
 });
 it.each<[{counters:LonglineCats;decor:number},boolean]>([
  [{counters:completed,decor:3},true],
  [{counters:{...completed,pets:0,lastSlotSaves:5},decor:3},true],
  [{counters:{...completed,pets:49,lastSlotSaves:4},decor:3},false],
  [{counters:{...completed,packed:299},decor:3},false],
  [{counters:completed,decor:2},false],
 ])('糯糯条件与阈值 %j -> %s',({counters,decor},eligible)=>{
  const fresh=emptyRecruitmentData(CAT_COLLECTION_V2),earned=settleLonglineCats(fresh,counters,0,decor);
  expect(earned.collection.ownedCats.includes('ragdoll')).toBe(eligible);
  expect(settleLonglineCats(earned,base,0,0)).toBe(earned);
 });
 it('抽取已准备时延后授予，终态结算只增加缺少的猫',()=>{
  const fresh=emptyRecruitmentData(CAT_COLLECTION_V2);
  fresh.collection.highestMainLevelCleared=20;
  fresh.collection.ownedCats.push('calico');
  let durable=fresh;
  const ledger=createRecruitmentLedger(fresh,{random:()=>0,save:data=>{durable=data;return true;}},CAT_COLLECTION_V2);
  ledger.beginDraw('busy','video');
  expect(settleLonglineCats(durable,completed,14,3)).toBe(durable);
  ledger.resolveDraw('busy','dismissed');
  const earned=settleLonglineCats(durable,completed,14,3);
  expect(earned.collection.ownedCats).toEqual(['orange','calico','siamese','ragdoll']);
 });
});
