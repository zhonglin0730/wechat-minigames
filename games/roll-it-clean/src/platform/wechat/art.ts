import { createArtAssets,loadArt,clayFiles } from '../clay';
declare const wx:any;
export function loadWechatArt(){
 const art=createArtAssets();
 const fail=()=>{art.status='failed';art.failed=Object.keys(clayFiles) as (keyof typeof clayFiles)[];};
 wx.loadSubpackage({name:'clay',success:()=>{void loadArt(art,file=>new Promise((resolve,reject)=>{
  const img=wx.createImage();img.onload=()=>resolve(img);img.onerror=reject;img.src=`clay/${file}`;
 }));},fail});
 return art;
}
