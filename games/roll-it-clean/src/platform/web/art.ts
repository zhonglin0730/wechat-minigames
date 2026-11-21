import { createArtAssets,loadArt } from '../clay';
import { firstPaperArt,paperFallbacks,paperFiles } from '../paper';
declare const __PAPER_DATA__:Record<string,string>|undefined;
export function loadWebArt(){
 const art=createArtAssets();
 void loadArt(art,file=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;
  img.src=typeof __PAPER_DATA__==='undefined'?new URL(`assets/paper/${file}`,location.href).href:__PAPER_DATA__[file];
 }),paperFiles,firstPaperArt,paperFallbacks);
 return art;
}
