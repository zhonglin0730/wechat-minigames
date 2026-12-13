// Offline design exports. Nothing from this directory is copied to the game's runtime.
import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(import.meta.dirname,'..');
const source=resolve(root,'concepts/production-v1/a1-souvenir');
const out=resolve(root,'assets/promo');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage();
  const input=await Promise.all([source+'/icon.png',source+'/share.png',root+'/public/assets/paper/a1-wordmark.webp']
    .map(async path=>(await readFile(path)).toString('base64')));
  const files=await page.evaluate(async data=>{
    const [icon,card,title]=await Promise.all(data.map(async (b,i)=>{
      const img=new Image();img.src='data:image/'+(i===2?'webp':'png')+';base64,'+b;
      await img.decode();return img;
    }));
    const output={};
    for(const w of [144,512,500,1000]){
      const square=w===144||w===512,h=square?w:w*.8;
      const surface=document.createElement('canvas');surface.width=w;surface.height=h;
      const c=surface.getContext('2d');c.imageSmoothingQuality='high';
      const art=square?icon:card;
      const scale=Math.max(w/art.width,h/art.height);
      c.drawImage(art,(w-scale*art.width)/2,(h-scale*art.height)/2,scale*art.width,scale*art.height);
      if(!square){
        const size=w*.54;
        c.shadowColor='#061024';c.shadowBlur=w*.009;c.shadowOffsetY=w*.004;
        c.drawImage(title,(w-size)/2,h*.036,size,size*title.height/title.width);
      }
      const name=square?'icon-'+w+'.png':'share-'+w+'x'+h+'.jpg';
      output[name]=surface.toDataURL(square?'image/png':'image/jpeg',.93).split(',')[1];
    }
    return output;
  },input);
  for(const [file,data] of Object.entries(files)){
    const bytes=Buffer.from(data,'base64');
    assert.ok(bytes.length>2048);
    await writeFile(resolve(out,file),bytes);
    console.log(file,bytes.length);
  }
}finally{await browser.close();}
