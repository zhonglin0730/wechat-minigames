import { createArtAssets,loadArt } from '../clay';
declare const __CLAY_DATA__:Record<string,string>|undefined;
export function loadWebArt(){
 const art=createArtAssets();
 void loadArt(art,file=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;
  img.src=typeof __CLAY_DATA__==='undefined'?new URL(`assets/clay/${file}`,location.href).href:__CLAY_DATA__[file];
 }));
 return art;
}
