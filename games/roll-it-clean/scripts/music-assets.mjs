import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export function readMusicAssets(){
 const manifest=JSON.parse(readFileSync('assets/paper/music.json','utf8'));
 return Object.entries(manifest).map(([track,{file,bytes,sha256}])=>{
  const data=readFileSync(`public/assets/paper/${file}`);
  if(data.length!==bytes||createHash('sha256').update(data).digest('hex')!==sha256)throw Error(`纸艺音乐资源校验失败：${file}`);
  return {track,file,data};
 });
}
