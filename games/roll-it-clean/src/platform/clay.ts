import type { ArtAssets,ArtImage,ArtKey } from '../render/types';
export const clayFiles:Partial<Record<ArtKey,string>>={felt:'felt.webp',background:'background.webp',orange:'orange.png',ragdoll:'ragdoll.png',siamese:'siamese.png',black:'black.png',celebration:'celebration.png',title:'title.png',banner:'banner.png',score:'score.png',button:'button.png',combo:'combo.png',pill:'pill.png'};
export function createArtAssets():ArtAssets{return {images:{},failed:[],status:'loading'};}
// 每张图片独立失败：保留已经解码的资源，其余位置继续用程序画面。
export async function loadArt(art:ArtAssets,load:(file:string)=>Promise<ArtImage>,files:Partial<Record<ArtKey,string>>=clayFiles){
 await Promise.all((Object.entries(files) as [ArtKey,string][]).map(async([key,file])=>{
  try{art.images[key]=await load(file);}catch{art.failed.push(key);}
 }));
 art.status=art.failed.length===0?'ready':art.failed.length===Object.keys(files).length?'failed':'partial';
}
