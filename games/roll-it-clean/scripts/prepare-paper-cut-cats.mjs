import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';

const source='data:image/png;base64,'+(await readFile('concepts-cats/paper/cats-paper-cut-source.png')).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(async source=>{
  const image=new Image();image.src=source;await image.decode();
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=768;
  const out=sheet.getContext('2d');
  const columns=[[0,462,827,1290,1774],[0,462,818,1247,1774]];
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
   const x=columns[row][col],y=row===0?0:441,w=columns[row][col+1]-x,h=row===0?441:446;
   const tile=document.createElement('canvas');tile.width=w;tile.height=h;
   const ctx=tile.getContext('2d');ctx.drawImage(image,x,y,w,h,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h);
   let left=w,right=-1,top=h,bottom=-1;
   for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++)if(pixels.data[(iy*w+ix)*4+3]>=64){
    left=Math.min(left,ix);right=Math.max(right,ix);top=Math.min(top,iy);bottom=Math.max(bottom,iy);
   }
   if(right<left||bottom<top)throw Error('Missing cat '+(row*4+col));
   left=Math.max(0,left-2);top=Math.max(0,top-2);
   const sw=Math.min(w-left,right-left+3),sh=Math.min(h-top,bottom-top+3),scale=Math.min(376/sw,378/sh);
   out.drawImage(tile,left,top,sw,sh,col*384+(384-sw*scale)/2,row*384+382-sh*scale,sw*scale,sh*scale);
  }
  return sheet.toDataURL('image/webp',.93).split(',')[1];
 },source);
 await writeFile('public/assets/paper/cats-paper-cut.webp',Buffer.from(data,'base64'));
}finally{await browser.close();}
