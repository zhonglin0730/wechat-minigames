import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';

const input=process.argv[2]??'concepts-cats/paper/home-paper-cut-red-approved.png';
const source='data:image/png;base64,'+(await readFile(input)).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const illustrations=await page.evaluate(async source=>{
  const image=new Image();image.src=source;await image.decode();
  if(image.width!==852||image.height!==1846)throw Error('Expected the 852×1846 approved composition');
  function extract(x,y,width,height,outline,feather=0){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const painter=canvas.getContext('2d');
   const path=new Path2D(outline);
   if(feather){
    const mask=document.createElement('canvas');mask.width=width;mask.height=height;
    const m=mask.getContext('2d');
    m.translate(-x,-y);m.filter=`blur(${feather}px)`;m.fill(path);
    painter.drawImage(image,x,y,width,height,0,0,width,height);
    painter.globalCompositeOperation='destination-in';painter.drawImage(mask,0,0);
   }else{
    painter.translate(-x,-y);painter.clip(path);painter.drawImage(image,0,0);
   }
   return canvas.toDataURL('image/webp',.92).split(',')[1];
  }
  return {
   // Keep the curled lip, cast shadows and paws together. Only illustration is in this mask.
   'home-hero-composition':extract(0,75,852,1189,
    'M900 35 L900 1029 C738 1065 597 1143 375 1290 L-45 1290 L-45 671 C66 699 100 669 121 660 C154 624 167 576 211 568 C260 566 285 656 304 681 C357 675 399 586 455 546 C571 471 700 247 900 35 Z',18),
   'home-start-print':extract(36,1506,782,199,
    'M96 1511 L747 1511 Q755 1511 763 1518 L805 1560 Q810 1564 810 1574 L810 1629 Q810 1637 803 1643 L763 1684 Q756 1691 748 1691 L100 1691 Q89 1691 81 1684 L42 1644 Q36 1637 36 1628 L36 1577 Q36 1568 43 1559 L82 1518 Q89 1511 96 1511 Z'),
  };
 },source);
 for(const [name,data] of Object.entries(illustrations)){
  await writeFile('public/assets/paper/'+name+'.webp',Buffer.from(data,'base64'));
 }
}finally{await browser.close();}
