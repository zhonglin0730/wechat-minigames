// 只做确定性的图集编码；角色造型由 imagegen 生成，不在这里重绘。
import { chromium } from '@playwright/test';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
const source=process.argv[2],kind=process.argv[3]??'cats';
if(!['cats','materials'].includes(kind))throw Error('图集名称只能是 cats 或 materials');
if(!source)throw Error('用法：node scripts/prepare-paper-assets.mjs <原始透明 PNG>');
await mkdir('public/assets/paper',{recursive:true});await mkdir('concepts-cats/paper',{recursive:true});
// 输入原图先保存到 concepts-cats/paper；编码不覆盖此前的造型原图。
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const data=await readFile(source);
 const result=await page.evaluate(async ({data,kind})=>{
  const img=new Image();img.src=data;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=kind==='materials'?1024:img.width;canvas.height=kind==='materials'?512:img.height;
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  return {width:canvas.width,height:canvas.height,url:canvas.toDataURL('image/webp',.88)};
 },{data:`data:image/png;base64,${data.toString('base64')}`,kind});
 await writeFile(`public/assets/paper/${kind}.webp`,Buffer.from(result.url.split(',')[1],'base64'));
 console.log({width:result.width,height:result.height,decodedBytes:result.width*result.height*4});
}finally{await browser.close();}
