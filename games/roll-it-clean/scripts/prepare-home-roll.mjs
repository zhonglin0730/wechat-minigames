import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
const source='data:image/png;base64,'+(await readFile('concepts-cats/paper/home-paper-cut-approved.png')).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const p=await browser.newPage();
 const data=await p.evaluate(async source=>{
  const image=new Image();image.src=source;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=552;canvas.height=1085;
  const c=canvas.getContext('2d');c.translate(-300,-70);
  const path=new Path2D('M852 75 L852 726 C819 788 749 863 686 934 C639 1019 560 1102 474 1155 C567 1073 619 991 623 936 C606 1001 543 1039 489 1031 C383 1024 305 953 304 849 C295 763 324 711 373 667 L530 493 Z');
  c.clip(path);c.drawImage(image,0,0);
  return canvas.toDataURL('image/webp',.92).split(',')[1];
 },source);
 await writeFile('public/assets/paper/home-roll-approved.webp',Buffer.from(data,'base64'));
}finally{await browser.close();}
