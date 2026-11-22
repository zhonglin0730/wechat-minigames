import { createArtAssets,loadArt } from '../clay';
import { firstPaperArt,paperFallbacks,paperFiles,paperPackageFor } from '../paper';
import type { ArtImage } from '../../render/types';
declare const wx:any;
const packageTasks=new Map<string,Promise<void>>();
let firstArtSettled:Promise<void>|undefined;
function readyPaperPackage(name:string){
 let task=packageTasks.get(name);
 if(!task){task=new Promise<void>((success,fail)=>wx.loadSubpackage({name,success,fail}));packageTasks.set(name,task);}
 return task;
}
export function readyPaperMusic(){
 return firstArtSettled?firstArtSettled.then(()=>readyPaperPackage('paper-audio')):readyPaperPackage('paper-audio');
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
  await (name==='paper-more'?more:readyPaperPackage(name));
  return new Promise<ArtImage>((resolve,reject)=>{
   const img=wx.createImage();img.onload=()=>resolve(img);img.onerror=reject;img.src=`${name}/${file}`;
  });
 },paperFiles,firstPaperArt,paperFallbacks);
 return art;
}
