import { createArtAssets,loadArt } from '../clay';
import { paperFiles } from '../paper';
declare const wx:any;
export function loadWechatArt(){
 const art=createArtAssets();
 const fail=()=>{art.status='failed';art.failed=Object.keys(paperFiles) as (keyof typeof paperFiles)[];};
 wx.loadSubpackage({name:'paper',success:()=>{void loadArt(art,file=>new Promise((resolve,reject)=>{
  const img=wx.createImage();img.onload=()=>resolve(img);img.onerror=reject;img.src=`paper/${file}`;
 }),paperFiles);},fail});
 return art;
}
