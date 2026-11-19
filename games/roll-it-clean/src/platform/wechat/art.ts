import { createArtAssets,loadArt } from '../clay';
import { firstPaperArt,paperFiles } from '../paper';
import type { ArtImage } from '../../render/types';
declare const wx:any;
export function loadWechatArt(){
 const art=createArtAssets();
 const firstFiles=new Set([...firstPaperArt].map(key=>paperFiles[key]));
 const packageTasks=new Map<string,Promise<void>>();
 function ready(name:string){
  let task=packageTasks.get(name);
  if(!task){task=new Promise<void>((success,fail)=>wx.loadSubpackage({name,success,fail}));packageTasks.set(name,task);}
  return task;
 }
 void loadArt(art,async file=>{
  const name=firstFiles.has(file)?'paper':'paper-more';
  await ready(name);
  return new Promise<ArtImage>((resolve,reject)=>{
   const img=wx.createImage();img.onload=()=>resolve(img);img.onerror=reject;img.src=`${name}/${file}`;
  });
 },paperFiles,firstPaperArt);
 return art;
}
