import {afterEach,describe,expect,it,vi} from 'vitest';
import {paperCue,PaperAudioPlayer} from '../src/platform/paper-audio';
import {WechatAudio} from '../src/platform/wechat/audio';

const notes=[523.251,587.330,659.255,783.991,880,1046.502];
const rate=24000;

function energy(samples:Float32Array,hz:number,from:number,to:number){
 let real=0,imaginary=0;
 for(let i=from;i<to;i++){
  const window=.5-.5*Math.cos(2*Math.PI*(i-from)/(to-from));
  const phase=2*Math.PI*hz*i/rate;
  real+=window*samples[i]*Math.cos(phase);
  imaginary+=window*samples[i]*Math.sin(phase);
 }
 return real*real+imaginary*imaginary;
}

afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

describe('纸艺音效',()=>{
 it.each(['roll','tie'] as const)('%s 的六阶音高沿 C5、D5、E5、G5、A5、C6 递升',kind=>{
  const [from,to]=kind==='roll'?[.043,.095]:[.082,.159];
  const targets=kind==='roll'?notes.map(note=>note*1.06):notes;
  notes.forEach((_,i)=>{
   const samples=paperCue(kind,i);
   const levels=targets.map(hz=>energy(samples,hz,Math.round(from*rate),Math.round(to*rate)));
   expect(levels.indexOf(Math.max(...levels))).toBe(i);
  });
 });

 it.each([['roll',.145,6],['landing',.095,4]] as const)('%s 各变体时长准确，首尾静音且保留余量', (kind,duration,variants)=>{
  for(let i=0;i<variants;i++){
   const samples=paperCue(kind,i);
   expect(samples).toHaveLength(Math.round(rate*duration));
   expect(Math.abs(samples[0])).toBe(0);
   expect(Math.abs(samples.at(-1)!)).toBe(0);
   const peak=Math.max(...samples.map(Math.abs));
   expect(peak).toBeGreaterThan(.05);
   expect(peak).toBeLessThan(.2);
  }
 });

 it.each(['peel','flip','chime','tension','rescue'] as const)('%s 输出有起落且不过载的短音',kind=>{
  const samples=paperCue(kind,0);
  expect(Math.abs(samples[0])).toBe(0);
  expect(Math.abs(samples.at(-1)!)).toBe(0);
  expect(samples.length/rate).toBeLessThan(.4);
  const peak=Math.max(...samples.map(value=>Math.abs(value)));
  expect(peak).toBeGreaterThan(.012);
  expect(peak).toBeLessThan(.5);
 });
 it('摸猫、问猫和通关的声音各有不同长度，首尾静音',()=>{
  const clips=(['pet','hint','clear'] as const).map(kind=>paperCue(kind,0));
  expect(clips.map(clip=>clip.length/rate)).toEqual([.32,.24,.44]);
  for(const clip of clips){
   expect(Math.abs(clip[0])).toBe(0);
   expect(Math.abs(clip.at(-1)!)).toBe(0);
   expect(Math.max(...clip)).toBeGreaterThan(.035);
   expect(Math.max(...clip.map(Math.abs))).toBeLessThan(.25);
  }
 });

 it('每卷的声音短促且打包音有更明显的尾音',()=>{
  const roll=paperCue('roll',0),tie=paperCue('tie',0);
  const peak=(clip:Float32Array)=>Math.max(...clip.map(Math.abs));
  expect(roll.length/rate).toBeLessThan(.18);
  const tail=Math.round(.12*rate);
  expect(peak(tie.slice(tail))).toBeGreaterThan(.03);
  expect(peak(roll.slice(tail))).toBeLessThan(.012);
 });

 it('手势前与静音时不发声，高连击复用最后一阶',()=>{
  const start=vi.fn();
  const createBuffer=vi.fn((_channels:number,length:number)=>({getChannelData:()=>new Float32Array(length)}));
  const createBufferSource=vi.fn(()=>({connect:vi.fn(),start}));
  const context={createBuffer,createBufferSource,destination:{}} as unknown as AudioContext;
  const player=new PaperAudioPlayer(()=>context);
  player.play('roll');
  expect(start).not.toHaveBeenCalled();
  player.unlock();
  for(let combo=1;combo<=24;combo++){
   player.play('roll',combo);
   player.play('tie',combo);
  }
  expect(createBuffer).toHaveBeenCalledTimes(12);
  expect(start).toHaveBeenCalledTimes(48);
  player.enabled=false;
  player.play('peel');
  expect(start).toHaveBeenCalledTimes(48);
 });

 it('微信落槽和受阻轻振、打包中振，并节流与联动静音',()=>{
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  const vibrateShort=vi.fn();
  vi.stubGlobal('wx',{vibrateShort});
  const audio=new WechatAudio();
  audio.unlock();
  audio.play('landing');
  audio.play('tie');
  vi.setSystemTime(1100);
  audio.play('tie');
  vi.setSystemTime(1200);
  audio.play('blocked');
  vi.setSystemTime(1300);
  audio.play('blocked');
  vi.setSystemTime(1600);
  audio.enabled=false;
  audio.play('landing');
  expect(vibrateShort.mock.calls.map(([arg])=>arg.type)).toEqual(['light','medium','light']);
 });

 it('微信没有振动或音频 API 时能继续游玩',()=>{
  vi.stubGlobal('wx',{vibrateShort(){throw Error('unsupported');}});
  const audio=new WechatAudio();
  expect(()=>audio.unlock()).not.toThrow();
  expect(()=>audio.play('landing')).not.toThrow();
  vi.stubGlobal('wx',{});
  expect(()=>audio.play('landing')).not.toThrow();
 });
});
