import { createArtAssets,loadArt } from '../clay';
import { firstPaperArt,paperFallbacks,paperFiles,paperPackageFor,wechatFirstArtFallbacks } from '../paper';
import type { ArtImage } from '../../render/types';
declare const wx:any;
const packageTasks=new Map<string,Promise<void>>();
let firstArtSettled:Promise<void>|undefined;
function readyPaperPackage(name:string){
 let task=packageTasks.get(name);
 if(!task){
  task=new Promise<void>((success,fail)=>wx.loadSubpackage({name,success,fail}));
  packageTasks.set(name,task);
  // 只释放失败的音乐请求。下载中和已成功的分包继续共享，回前台不重载。
  if(name==='paper-audio')void task.catch(()=>packageTasks.delete(name));
 }
 return task;
}
export function readyPaperMusic(){
 return firstArtSettled?firstArtSettled.then(()=>readyPaperPackage('paper-audio')):readyPaperPackage('paper-audio');
}
function decodeImage(path:string):Promise<ArtImage>{
 return new Promise((resolve,reject)=>{
  const image=wx.createImage();
  image.onload=()=>image.width>0&&image.height>0?resolve(image):reject(new Error('empty image'));
  image.onerror=reject;
  image.src=path;
 });
}
export function loadWechatArt(){
 const art=createArtAssets();
 let allowMore!:()=>void;
 const waitForFirst=new Promise<void>(resolve=>{allowMore=resolve;});
 const more=waitForFirst.then(()=>readyPaperPackage('paper-more'));
 firstArtSettled=waitForFirst;
 void loadArt(art,async file=>{
  const name=paperPackageFor(file);
  // 首屏图片解码完毕再放行后续美术与已解锁的独立音乐包。
  if(name==='paper-more')allowMore();
  if(name==='paper-rooms')await more.catch(()=>{});
  try{
   await (name==='paper-more'?more:readyPaperPackage(name));
   return await decodeImage(`${name}/${file}`);
  }catch(error){
   const fallback=wechatFirstArtFallbacks[file];
   if(!fallback)throw error;
   console.warn('首屏美术加载失败，改用主包 PNG',file,error);
   return decodeImage(fallback);
  }
 },paperFiles,firstPaperArt,paperFallbacks);
 return art;
}
