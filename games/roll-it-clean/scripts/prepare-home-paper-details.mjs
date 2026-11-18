import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';

const source='data:image/png;base64,'+(await readFile(process.argv[2]??'concepts-cats/paper/home-paper-cut-red-approved.png')).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const assets=await page.evaluate(async source=>{
  const image=new Image();image.src=source;await image.decode();
  function crop(x,y,w,h,path){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');ctx.translate(-x,-y);
   ctx.clip(new Path2D(path));ctx.drawImage(image,0,0);
   return canvas.toDataURL('image/webp',.94).split(',')[1];
  }
  return {
   'home-orange-peek':crop(0,595,324,362,
    'M0 680 C26 685 52 694 72 704 Q101 684 137 677 C156 647 185 600 211 600 C236 600 267 656 280 721 C302 742 314 762 318 775 L305 833 L117 906 C123 917 113 930 102 935 C93 943 78 944 70 940 C58 947 47 943 41 935 L0 952 Z'),
   'home-paper-rack':crop(24,1265,804,165,
    'M62 1273 L787 1273 Q824 1273 824 1312 L824 1387 Q824 1424 786 1424 L64 1424 Q28 1424 28 1388 L28 1311 Q28 1273 62 1273 Z'),
  };
 },source);
 for(const [name,data] of Object.entries(assets))await writeFile('public/assets/paper/'+name+'.webp',Buffer.from(data,'base64'));
}finally{await browser.close();}
