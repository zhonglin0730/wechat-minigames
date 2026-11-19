import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const out='artifacts/paper-v1/audio-v1';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [width,height,withoutWebAudio] of [[390,844,false],[1440,900,false],[320,568,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(withoutWebAudio=>{
   window.audioCheck={media:null,gain:null,sfx:0,hidden:false};
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){window.audioCheck.media=this;return play.call(this);};
   const connect=MediaElementAudioSourceNode.prototype.connect;
   MediaElementAudioSourceNode.prototype.connect=function(destination,...args){window.audioCheck.gain=destination.gain;return connect.call(this,destination,...args);};
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.audioCheck.sfx++;return start.call(this,...args);};
   Object.defineProperty(document,'hidden',{get:()=>window.audioCheck.hidden});
   if(withoutWebAudio){window.AudioContext=undefined;window.webkitAudioContext=undefined;}
  },withoutWebAudio);
  await page.goto(pathToFileURL(resolve(out,'play.html')).href);
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  assert.equal(await page.evaluate(()=>window.audioCheck.media),null,'背景音乐须等真实点按');
  await page.locator('#settings').tap();
  await page.waitForFunction(()=>Math.abs(window.audioCheck.media?.duration-38.919)<.25&&window.audioCheck.media?.currentTime>.08);
  const homeGain=await page.evaluate(()=>window.audioCheck.gain?.value??window.audioCheck.media.volume);
  assert(await page.evaluate(()=>window.audioCheck.media.loop));
  await page.evaluate(()=>{const media=window.audioCheck.media;media.currentTime=media.duration-.12;});
  await page.waitForFunction(()=>window.audioCheck.media.currentTime<1&&!window.audioCheck.media.seeking);
  await page.screenshot({path:`${out}/settings-${width}.png`});
  await page.locator('#sound').tap();
  await page.waitForFunction(()=>!window.__game.soundEnabled&&!window.audioCheck.media.paused);
  await page.locator('#music').tap();
  await page.waitForFunction(()=>window.audioCheck.media.paused);
  await page.locator('#music').tap();
  await page.waitForFunction(()=>!window.audioCheck.media.paused);
  await page.locator('#sound').tap();
  await page.locator('#close').tap();
  await page.locator('#featured').tap();
  await page.waitForFunction(()=>Math.abs(window.audioCheck.media?.duration-42.667)<.25&&!window.audioCheck.media.paused);
  await page.evaluate(()=>{const media=window.audioCheck.media;media.currentTime=media.duration-.12;});
  await page.waitForFunction(()=>window.audioCheck.media.currentTime<1&&!window.audioCheck.media.seeking);
  await page.locator('#featured-start').tap();
  await page.waitForFunction(()=>window.__game.screen==='playing');
  await page.waitForFunction(home=>
   Math.abs((window.audioCheck.gain?.value??window.audioCheck.media.volume)/home-10**(-3/20))<.02,homeGain);
  await page.evaluate(()=>{window.audioCheck.hidden=true;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(()=>window.audioCheck.media.paused&&window.__game.screen==='pause');
  await page.evaluate(()=>{window.audioCheck.hidden=false;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(()=>!window.audioCheck.media.paused);
  const count=await page.evaluate(()=>window.audioCheck.sfx);
  assert(withoutWebAudio?count===0:count>0,'WebAudio 有无时短音表现不符');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(`${width}×${height} 背景音乐手势解锁、双开关、两曲解码、局内 -3 dB 和页面可见性切换通过`);
 }
}finally{await browser.close();}
