import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const out=process.argv[2]??'artifacts/paper-v1/audio-v1';
const manifest=JSON.parse(await readFile('assets/paper/music.json','utf8'));
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [width,height,withoutWebAudio] of [[390,844,false],[1440,900,false],[320,568,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(withoutWebAudio=>{
   const check=window.audioCheck={media:null,buffer:null,gain:null,sfx:0,hidden:false,paused:true};
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){check.media=this;return play.call(this);};
   const connect=AudioBufferSourceNode.prototype.connect;
   AudioBufferSourceNode.prototype.connect=function(destination,...args){
    if(this.loop)check.gain=destination.gain;
    else if(destination.gain)check.effectsGain=destination.gain;
    return connect.call(this,destination,...args);
   };
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop){check.buffer=this;check.paused=false;}else check.sfx++;
    return start.call(this,...args);
   };
   const stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.stop=function(...args){
    if(check.buffer===this)check.paused=true;
    return stop.call(this,...args);
   };
   const decode=AudioContext.prototype.decodeAudioData;
   AudioContext.prototype.decodeAudioData=async function(bytes){
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    check.fingerprint=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    return decode.call(this,bytes);
   };
   check.isPaused=()=>check.media?.paused??check.paused;
   Object.defineProperty(document,'hidden',{get:()=>check.hidden});
   if(withoutWebAudio){window.AudioContext=undefined;window.webkitAudioContext=undefined;}
  },withoutWebAudio);
  await page.goto(pathToFileURL(resolve(out,'play.html')).href);
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  assert(await page.evaluate(()=>!window.audioCheck.media&&!window.audioCheck.buffer),'背景音乐须等真实点按');
  let lastMedia;
  async function checkTrack(track){
   await page.waitForFunction(({useMedia,previous,fingerprint})=>{
    const check=window.audioCheck;
    if(!check)return false;
    return useMedia?check.media?.currentSrc!==previous&&check.media?.currentTime>.08:
     check.fingerprint===fingerprint&&check.buffer?.loop&&!check.paused;
   },{useMedia:withoutWebAudio,previous:lastMedia,fingerprint:manifest[track].sha256});
   const {fingerprint,src,loop}=await page.evaluate(()=>{
    const check=window.audioCheck;
    return {fingerprint:check.fingerprint,src:check.media?.currentSrc,loop:check.media?.loop??check.buffer?.loop};
   });
   lastMedia=src;
   assert.equal(loop,true);
   assert.equal(src?createHash('sha256').update(Buffer.from(src.split(',')[1],'base64')).digest('hex'):fingerprint,manifest[track].sha256);
  }
  await page.locator('#settings').tap();
  await checkTrack('lazy');
  const homeGain=await page.evaluate(()=>window.audioCheck.gain?.value??window.audioCheck.media.volume);
  await page.locator('#music-lower').tap();
  await page.locator('#music-lower').tap();
  await page.waitForFunction(home=>Math.abs((window.audioCheck.gain?.value??window.audioCheck.media.volume)-home*.8)<.002,homeGain);
  await page.locator('#sound-lower').tap();
  if(!withoutWebAudio)await page.waitForFunction(()=>Math.abs(window.audioCheck.effectsGain.value-.9)<.002);
  let settings=await page.evaluate(()=>window.__game.progress);
  assert.equal(settings.musicVolume,80);
  assert.equal(settings.soundVolume,90);
  await page.screenshot({path:`${out}/settings-${width}.png`});
  await page.locator('#sound').tap();
  await page.waitForFunction(()=>!window.__game.soundEnabled&&!window.audioCheck.isPaused());
  await page.locator('#music').tap();
  await page.waitForFunction(()=>window.audioCheck.isPaused());
  await page.locator('#music').tap();
  await page.waitForFunction(()=>!window.audioCheck.isPaused());
  await page.locator('#sound').tap();
  await page.reload();
  lastMedia=undefined;
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  await page.locator('#settings').tap();
  await checkTrack('lazy');
  settings=await page.evaluate(()=>window.__game.progress);
  assert.equal(settings.musicVolume,80);
  assert.equal(settings.soundVolume,90);
  await page.waitForFunction(home=>Math.abs((window.audioCheck.gain?.value??window.audioCheck.media.volume)-home*.8)<.002,homeGain);
  await page.locator('#close').tap();
  if(!await page.locator('#featured').count())await page.locator('#daily-ticket').tap();
  await page.locator('#featured').tap();
  await checkTrack('afternoon');
  await page.locator('#featured-start').tap();
  await page.waitForFunction(()=>window.__game.screen==='playing');
  await page.waitForFunction(home=>
   Math.abs((window.audioCheck.gain?.value??window.audioCheck.media.volume)/home-10**(-9/20))<.02,homeGain*.8);
  await page.evaluate(()=>{window.audioCheck.hidden=true;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(()=>window.audioCheck.isPaused()&&window.__game.screen==='pause');
  await page.evaluate(()=>{window.audioCheck.hidden=false;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(()=>!window.audioCheck.isPaused());
  const count=await page.evaluate(()=>window.audioCheck.sfx);
  assert(withoutWebAudio?count===0:count>0,'WebAudio 有无时短音表现不符');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(`${width}×${height} 音乐手势解锁、双开关、两曲解码、局内 −9 dB 与前后台续播通过`);
 }
}finally{await browser.close();}
