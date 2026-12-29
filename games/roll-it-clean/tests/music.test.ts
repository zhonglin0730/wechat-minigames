import {afterEach,describe,expect,it,vi} from 'vitest';
import {createMusicPlayback,musicFiles} from '../src/platform/music';
import {createWebMusic} from '../src/platform/web/music';
import {createWechatMusic} from '../src/platform/wechat/music';
import {loadWechatArt} from '../src/platform/wechat/art';
import {firstPaperArt} from '../src/platform/paper';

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

 it('局内音量降低 9 dB，结算只触发一次淡退与淡回',()=>{
  const {player,output,advance}=setup();
  player.unlock();
  player.update('lazy',true,false);
  const playVolume=.28*10**(-9/20);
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
  expect(output.play).toHaveBeenLastCalledWith('afternoon',.28*10**(-9/20));
 });

 it('独立音量乘在既有局内音量上，调节与零音量都不重启音乐',()=>{
  const {player,output}=setup();
  player.volume=.5;
  player.update('lazy',true,false);
  player.unlock();
  expect(output.play).toHaveBeenLastCalledWith('lazy',.28*10**(-9/20)*.5);
  player.volume=0;
  expect(output.volume).toHaveBeenLastCalledWith(0);
  player.volume=.7;
  expect(output.volume).toHaveBeenLastCalledWith(.28*10**(-9/20)*.7);
  expect(output.play).toHaveBeenCalledTimes(1);
  expect(output.pause).not.toHaveBeenCalled();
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

 it('没有联网回调时，间隔三秒后再次点纸也能重试',async()=>{
  let time=0;
  const play=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const player=createMusicPlayback({play,pause:vi.fn(),volume:vi.fn()},()=>time,3000);
  player.unlock();await Promise.resolve();
  time=2999;player.unlock();expect(play).toHaveBeenCalledTimes(1);
  time=3000;player.unlock();expect(play).toHaveBeenCalledTimes(2);
 });

 it('Web 按缓冲区无缝循环，切后台停在原位置并解码一次',async()=>{
  const gain={gain:{value:0},connect:vi.fn()};
  const sources:Array<{loop:boolean;start:ReturnType<typeof vi.fn>;stop:ReturnType<typeof vi.fn>}>= [];
  const context={
   state:'running',currentTime:0,destination:{},createGain:()=>gain,
   decodeAudioData:vi.fn(async()=>({duration:40})),
   createBufferSource:()=>{
    const source={loop:false,start:vi.fn(),stop:vi.fn(),connect:vi.fn(),disconnect:vi.fn()};
    sources.push(source);
    return source;
   },
  };
  const fetchMusic=vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}));
  vi.stubGlobal('AudioContext',function(){return context;});
  vi.stubGlobal('fetch',fetchMusic);
  vi.stubGlobal('location',{href:'https://example.test/'});
  const player=createWebMusic();
  player.unlock();
  await vi.waitFor(()=>expect(sources).toHaveLength(1));
  expect(sources[0].loop).toBe(true);
  expect(sources[0].start).toHaveBeenCalledWith(0,0);
  context.currentTime=43.25;
  player.setVisible(false);
  expect(sources[0].stop).toHaveBeenCalledTimes(1);
  context.currentTime=52;
  player.setVisible(true);
  await vi.waitFor(()=>expect(sources).toHaveLength(2));
  expect(sources[1].start).toHaveBeenCalledWith(52,3.25);
  expect(context.decodeAudioData).toHaveBeenCalledTimes(1);
  expect(fetchMusic).toHaveBeenCalledTimes(1);
 });

 it('Web 没有 Web Audio 时用同一个媒体实例原位续播',async()=>{
  const playedAt:number[]=[];
  const media={
   src:'',loop:false,volume:1,currentTime:0,
   play:vi.fn(async()=>{playedAt.push(media.currentTime);}),pause:vi.fn(),
  };
  vi.stubGlobal('AudioContext',undefined);
  vi.stubGlobal('Audio',function(){return media;});
  vi.stubGlobal('location',{href:'https://example.test/'});
  const player=createWebMusic();
  player.unlock();
  const firstSource=media.src;
  expect(firstSource).toContain(musicFiles.lazy);
  expect(media.loop).toBe(true);
  media.currentTime=9.25;
  player.setVisible(false);
  player.setVisible(true);
  expect(media.pause).toHaveBeenCalledTimes(1);
  expect(media.src).toBe(firstSource);
  expect(playedAt).toEqual([0,9.25]);
 });

 it('微信音乐包失败后连点不反复下载，联网重试，成功后续播沿用同一包',async()=>{
  vi.resetModules();
  const {createWechatMusic}=await import('../src/platform/wechat/music');
  const audio={currentTime:0,play:vi.fn(),pause:vi.fn()};
  const requests:{name:string;success():void;fail():void}[]=[];
  vi.stubGlobal('wx',{createInnerAudioContext:()=>audio,loadSubpackage:(options:typeof requests[number])=>requests.push(options)});
  const player=createWechatMusic();
  player.retry();
  expect(requests).toHaveLength(0);
  player.unlock();
  requests[0].fail();
  await new Promise(resolve=>setTimeout(resolve,0));
  for(let i=0;i<10;i++)player.unlock();
  expect(requests).toHaveLength(1);
  player.setVisible(false);player.retry();
  expect(requests).toHaveLength(1);
  player.setVisible(true);
  expect(requests).toHaveLength(2);
  requests[1].fail();
  await new Promise(resolve=>setTimeout(resolve,0));
  player.enabled=false;player.retry();
  expect(requests).toHaveLength(2);
  player.enabled=true;
  expect(requests).toHaveLength(3);
  requests[2].fail();
  await new Promise(resolve=>setTimeout(resolve,0));
  player.retry();player.retry();
  expect(requests).toHaveLength(4);
  requests[3].success();
  await vi.waitFor(()=>expect(audio.play).toHaveBeenCalledTimes(1));
  audio.currentTime=12.5;
  player.setVisible(false);player.setVisible(true);player.retry();
  expect(audio.play).toHaveBeenCalledTimes(2);
  expect(audio.currentTime).toBe(12.5);
  expect(requests.map(r=>r.name)).toEqual(Array(4).fill('paper-audio'));
 });

 it('微信提前触摸不抢跑分包，等待期间切后台不会误播，恢复不重载',async()=>{
  const packages=new Map<string,()=>void>();
  const images:Array<{width:number;height:number;onload?:()=>void}>=[];
  const playedAt:number[]=[],sources:string[]=[];
  const audio={
   get src(){return sources.at(-1)??'';},
   set src(value:string){sources.push(value);this.currentTime=0;},
   autoplay:true,loop:false,volume:1,currentTime:0,
   play:vi.fn(()=>playedAt.push(audio.currentTime)),pause:vi.fn(),
   seek:vi.fn((seconds:number)=>{audio.currentTime=seconds;}),
  };
  const wx={createInnerAudioContext:vi.fn(()=>audio),
   createImage:vi.fn(()=>{const image={width:1,height:1};images.push(image);return image;}),
   loadSubpackage:vi.fn(({name,success}:{name:string;success:()=>void})=>{packages.set(name,success);})};
  vi.stubGlobal('wx',wx);
  const player=createWechatMusic();
  loadWechatArt();
  player.update('living',true,false);
  expect(wx.createInnerAudioContext).not.toHaveBeenCalled();
  player.unlock();
  expect([...packages.keys()]).toEqual(['paper']);
  packages.get('paper')!();
  await vi.waitFor(()=>expect(images).toHaveLength(firstPaperArt.size));
  for(const image of images.slice(0,-1))image.onload!();
  expect([...packages.keys()]).toEqual(['paper']);
  images.at(-1)!.onload!();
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
  expect(audio.volume).toBeCloseTo(.28*10**(-9/20));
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
