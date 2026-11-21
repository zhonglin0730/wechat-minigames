import type { ArtAssets,ArtImage,ArtKey } from '../render/types';
export const clayFiles:Partial<Record<ArtKey,string>>={felt:'felt.webp',background:'background.webp',orange:'orange.png',ragdoll:'ragdoll.png',siamese:'siamese.png',black:'black.png',celebration:'celebration.png',title:'title.png',banner:'banner.png',score:'score.png',button:'button.png',combo:'combo.png',pill:'pill.png'};
export function createArtAssets():ArtAssets{return {images:{},failed:[],status:'loading'};}
export type ArtFallbacks=Partial<Record<ArtKey,readonly ArtKey[]>>;
// 每张图片独立失败：保留已经解码的资源，其余位置继续用程序画面。
export async function loadArt(art:ArtAssets,load:(file:string)=>Promise<ArtImage>,files:Partial<Record<ArtKey,string>>=clayFiles,first?:ReadonlySet<ArtKey>,fallbacks?:ArtFallbacks){
 const entries=Object.entries(files) as [ArtKey,string][];
 const group=(rows:typeof entries)=>Promise.all(rows.map(async([key,file])=>{
  try{art.images[key]=await load(file);}catch{art.failed.push(key);}
 }));
 if(first)await group(entries.filter(([key])=>first.has(key)));
 await group(entries.filter(([key])=>!first?.has(key)&&!fallbacks?.[key]));
 if(fallbacks)await group(entries.filter(([key])=>fallbacks[key]?.some(original=>!art.images[original])));
 art.status=art.failed.length===0?'ready':Object.keys(art.images).length===0?'failed':'partial';
}
