import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';

// Only the title crop is extracted from the approved artwork.
const source='data:image/png;base64,'+(await readFile(process.argv[2]??'concepts-cats/paper/home-paper-cut-red-approved.png')).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(async source=>{
  const image=new Image();image.src=source;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=412;canvas.height=400;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,33,144,412,400,0,0,412,400);
  const pixels=ctx.getImageData(0,0,412,400);
  for(let i=0;i<pixels.data.length;i+=4){
   const green=pixels.data[i+1],red=pixels.data[i];
   const coverage=Math.max(0,Math.min(1,(red-green-44)/64));
   pixels.data[i+3]=Math.round(255*coverage);
  }
  ctx.putImageData(pixels,0,0);
  return canvas.toDataURL('image/webp',.94).split(',')[1];
 },source);
 await writeFile('public/assets/paper/home-wordmark.webp',Buffer.from(data,'base64'));
}finally{await browser.close();}
