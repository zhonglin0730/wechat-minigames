import {afterEach,describe,expect,it,vi} from 'vitest';
import {createMusicPlayback,musicFiles} from '../src/platform/music';
import {createWechatMusic} from '../src/platform/wechat/music';
import {loadWechatArt} from '../src/platform/wechat/art';

describe('纸艺背景音乐',()=>{
 const setup=()=>{
  let time=0;
  const output={play:vi.fn(),pause:vi.fn(),volume:vi.fn()};
  const player=createMusicPlayback(output,()=>time);
  return {player,output,advance:(ms:number)=>{time+=ms;}};
 };
 afterEach(()=>vi.unstubAllGlobals());

 it('手势前不请求音轨，静音与切后台暂停，回前台续播原曲',()=>{
  const {player,output}=setup();
  player.update('afternoon',false,false);
  player.enabled=false;player.unlock();
  expect(output.play).not.toHaveBeenCalled();
  player.enabled=true;
  expect(output.play).toHaveBeenLastCalledWith('afternoon',.28);
  player.setVisible(false);player.update('lazy',false,false);player.unlock();
  expect(output.pause).toHaveBeenCalledTimes(1);
  expect(output.play).toHaveBeenCalledTimes(1);
  player.setVisible(true);
  expect(output.play).toHaveBeenLastCalledWith('lazy',.28);
  player.enabled=false;
  expect(output.pause).toHaveBeenCalledTimes(2);
 });

 it('局内音量降低 3 dB，结算只触发一次淡退与淡回',()=>{
  const {player,output,advance}=setup();
  player.unlock();
  player.update('lazy',true,false);
  const playVolume=.28*10**(-3/20);
  expect(output.volume).toHaveBeenLastCalledWith(playVolume);
  player.update('lazy',false,true);advance(600);
  player.update('lazy',false,true);
  const low=.28*.16;
  expect(output.volume.mock.lastCall?.[0]).toBeCloseTo((playVolume+low)/2);
  advance(600);player.update('lazy',false,true);
  expect(output.volume).toHaveBeenLastCalledWith(low);
  advance(400);player.update('lazy',false,true);
  expect(output.volume).toHaveBeenLastCalledWith(.28);
  expect(output.play).toHaveBeenCalledTimes(1);
 });

 it('结算淡退未结束就进下一关时，不会高于局内音量上限',()=>{
  const {player,output,advance}=setup();
  player.unlock();
  player.update('lazy',false,true);
  advance(20);
  player.update('afternoon',true,false);
  expect(output.play).toHaveBeenLastCalledWith('afternoon',.28*10**(-3/20));
 });

 it('播放请求被浏览器拒绝时，等待下一次手势重试',async()=>{
  const {player,output}=setup();
  output.play.mockRejectedValueOnce(new Error('NotAllowedError'));
  player.unlock();
  await Promise.resolve();
  player.update('lazy',false,false);
  expect(output.play).toHaveBeenCalledTimes(1);
  player.unlock();
  expect(output.play).toHaveBeenCalledTimes(2);
 });

 it('循环边缘有短音量渐变，媒体时钟不可用时保持正常音量',()=>{
  const clock={currentTime:0,duration:NaN};
  const volume=vi.fn();
  const player=createMusicPlayback({play:vi.fn(),pause:vi.fn(),volume,clock:()=>clock},()=>0);
  player.unlock();
  player.update('lazy',false,false);
  expect(volume).not.toHaveBeenCalled();
  clock.duration=39;
  clock.currentTime=38.975;player.update('lazy',false,false);
  expect(volume.mock.lastCall?.[0]).toBeCloseTo(.14);
  clock.currentTime=0;player.update('lazy',false,false);
  expect(volume).toHaveBeenLastCalledWith(0);
  clock.currentTime=.05;player.update('lazy',false,false);
  expect(volume).toHaveBeenLastCalledWith(.28);
 });

 it('微信提前触摸不抢跑分包，等待期间切后台不会误播，恢复不重载',async()=>{
  const packages=new Map<string,()=>void>();
  const images:Array<{onload?:()=>void}>=[];
  const playedAt:number[]=[],sources:string[]=[];
  const audio={
   get src(){return sources.at(-1)??'';},
   set src(value:string){sources.push(value);this.currentTime=0;},
   autoplay:true,loop:false,volume:1,currentTime:0,
   play:vi.fn(()=>playedAt.push(audio.currentTime)),pause:vi.fn(),
   seek:vi.fn((seconds:number)=>{audio.currentTime=seconds;}),
  };
  const wx={createInnerAudioContext:vi.fn(()=>audio),
   createImage:vi.fn(()=>{const image={};images.push(image);return image;}),
   loadSubpackage:vi.fn(({name,success}:{name:string;success:()=>void})=>{packages.set(name,success);})};
  vi.stubGlobal('wx',wx);
  const player=createWechatMusic();
  loadWechatArt();
  player.update('living',true,false);
  expect(wx.createInnerAudioContext).not.toHaveBeenCalled();
  player.unlock();
  expect([...packages.keys()]).toEqual(['paper']);
  packages.get('paper')!();
  await vi.waitFor(()=>expect(images).toHaveLength(10));
  for(const image of images.slice(0,9))image.onload!();
  expect([...packages.keys()]).toEqual(['paper']);
  images[9].onload!();
  await vi.waitFor(()=>expect([...packages.keys()].sort()).toEqual(['paper','paper-audio','paper-more']));
  player.setVisible(false);
  packages.get('paper-audio')!();
  await vi.waitFor(()=>expect(audio.play).not.toHaveBeenCalled());
  packages.get('paper-more')!();
  await vi.waitFor(()=>expect(packages.has('paper-rooms')).toBe(true));
  packages.get('paper-rooms')!();
  expect(audio.play).not.toHaveBeenCalled();
  player.setVisible(true);
  await vi.waitFor(()=>expect(audio.play).toHaveBeenCalledTimes(1));
  expect(audio).toMatchObject({src:`paper-audio/${musicFiles.living}`,loop:true,autoplay:false});
  expect(audio.volume).toBeCloseTo(.28*10**(-3/20));
  expect(audio.play).toHaveBeenCalledTimes(1);
  audio.currentTime=14.25;
  player.setVisible(false);player.setVisible(true);
  expect(playedAt).toEqual([0,14.25]);
  expect(audio.seek).not.toHaveBeenCalled();

  // Some lifecycle interruptions reset the native playhead while hidden.
  audio.currentTime=22.5;
  player.setVisible(false);
  audio.currentTime=0;
  player.setVisible(true);
  expect(audio.seek).toHaveBeenCalledExactlyOnceWith(22.5);
  expect(playedAt).toEqual([0,14.25,22.5]);
  player.update('balcony',true,false);
  player.update('tea',true,false);
  expect(sources).toEqual([musicFiles.living,musicFiles.balcony,musicFiles.tea].map(file=>`paper-audio/${file}`));
  expect(playedAt).toEqual([0,14.25,22.5,0,0]);
  expect(wx.createInnerAudioContext).toHaveBeenCalledTimes(1);
  expect(wx.loadSubpackage.mock.calls.map(([request])=>request.name).sort()).toEqual(['paper','paper-audio','paper-more','paper-rooms']);
 });
});
