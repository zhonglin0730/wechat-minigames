// Offline atlas packing. Run from the game directory, then build to check the budget.
import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ASSET_FILES,roomKeys} from '../src/platform/assets.ts';
const dir='concepts/production-v1/rooms-a1/',pub='public/assets/paper/';
const manifest=JSON.parse(await readFile('assets/manifest.json','utf8'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage();
async function pack(key,source,width,height,quality,usage,hasAlpha=true,options={}){
  const input=await readFile(source);
  const webp=await page.evaluate(async({source,encoded,width,height,quality,options})=>{
    const img=new Image();img.src='data:image/'+source.split('.').at(-1)+';base64,'+encoded;
    await img.decode();
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
    if(options.slices){
      for(const slice of options.slices)ctx.drawImage(img,...slice);
    }else if(options.rects){
      for(const [i,[x,y,w,h]] of options.rects.entries()){
        const cell=width/4,scale=(cell-5)/Math.max(w,h);
        ctx.drawImage(img,x,y,w,h,i%4*cell+(cell-w*scale)/2,Math.floor(i/4)*cell+cell-2-h*scale,w*scale,h*scale);
      }
    }else ctx.drawImage(img,...(options.crop??[0,0,img.width,img.height]),0,0,width,height);
    // Canvas WebP keeps alpha lossless. A small palette avoids paying for imperceptible
    // variations around every brush stroke. Never quantize the source illustrations.
    if(options.alphaSteps){
      const pixels=ctx.getImageData(0,0,width,height);
      const step=255/options.alphaSteps;
      for(let p=3;p<pixels.data.length;p+=4)pixels.data[p]=Math.round(pixels.data[p]/step)*step;
      ctx.putImageData(pixels,0,0);
    }
    return c.toDataURL('image/webp',quality).split(',')[1];
  },{source,encoded:input.toString('base64'),width,height,quality,options});
  const data=Buffer.from(webp,'base64'),file=ASSET_FILES[key];
  if(!file||pub+file===source||data.toString('ascii',8,12)!=='WEBP')throw Error(key);
  await writeFile(pub+file,data);
  const i=manifest.assets.findIndex(a=>a.key===key);
  const entry={key,file,width,height,hasAlpha,bytes:data.length,sha256:sha(data),source,sourceSha256:sha(input),usage};
  if(i<0)manifest.assets.push(entry);else manifest.assets[i]=entry;
  console.log(key,entry.bytes);
}
async function packWordmark(){
  await pack('courtyardWordmark',pub+'a1-wordmark.webp',660,252,.87,'首页原题字，保留笔触和下划线',true,{alphaSteps:15});
}
async function packDetails(){
  const extras='concepts/production-v1/a1-polish/';
  await packWordmark();
  await pack('homeInk',extras+'home-controls.png',640,356,.84,'首页花枝金边底板与开局、继续、重温三行手写字',true,{
    alphaSteps:7,slices:[
      [28,67,1198,242,0,0,640,128],
      [168,392,922,237,0,130,288,74],
      [168,665,922,237,0,206,288,74],
      [168,957,922,237,0,282,288,74]
    ]
  });
  await pack('windowPair',extras+'window-cat-curtain.png',470,520,.86,'阳光窗台的格纹长帘和小橘听铃坐姿',true,{
    alphaSteps:15,slices:[[68,10,330,1230,0,0,140,520],[418,180,792,922,144,0,326,380]]
  });
  const titles=[[60,30],[994,29],[64,302],[991,302],[61,576],[966,576]];
  await pack('roomTitles',extras+'room-titles.png',576,264,.76,'六章猫屋手写题字，按章节排成两列三行',true,{
    alphaSteps:7,slices:titles.map(([x,y],i)=>[x,y,i===5?858:832,254,i%2*288,Math.floor(i/2)*88,288,88])
  });
}
async function packPrints(){
  const source='concepts/production-v1/a1-souvenir/postcards.png';
  const cell=360;
  await pack('postcards',source,3*cell,2*cell,.75,'旅行册六处合影专用插画，三列两行',false,{
    slices:roomKeys.map((_,i)=>[i%3*512+3,Math.floor(i/3)*512+3,506,506,i%3*cell,Math.floor(i/3)*cell,cell,cell])
  });
  await pack('landscapes','concepts/production-v1/a1-souvenir/landscapes.png',640,540,.74,'旅行册六处横构图，短屏两列三行',false,{
    slices:roomKeys.map((_,i)=>[i%2*683+5,Math.floor(i/2)*384+2,672,378,i%2*320,Math.floor(i/2)*180,320,180])
  });
}
async function packTools(){
  // 只取三个按钮用到的独立小图。格间保留透明像素，避免线性采样串色。
  await pack('elements','concepts/production-v1/a1-play/tools.png',336,112,.91,
    '炸弹、同款清除、提示，三列等宽透明图集',true,{
      slices:[[68,44,655,655,1,1,110,110],[753,6,710,710,113,1,110,110],[1464,7,704,704,225,1,110,110]]
    });
}
async function packRooms(){
  const names=['阳光窗台','手作书桌','软垫客厅','绿植阳台','暖灯茶室','屋顶星夜'];
  for(const [i,key] of roomKeys.entries()){
    const source=dir+(i<3?'rooms-1-3':'rooms-4-6')+'.png';
    await pack(key,source,508,1024,.76,names[i]+'，章节场景和猫屋独立底图',false,{crop:[i%3*512+2,0,508,1024]});
  }
  const rects=[[2,8,478,407],[491,9,338,418],[914,15,417,399],[1342,3,414,424],[10,470,420,397],[437,505,463,313],[930,440,383,428],[1315,445,450,425]];
  await pack('actions',dir+'cats-in-action.png',768,384,.86,'八猫专属动作，四列两行，按猫编号排列',true,{rects,alphaSteps:31});
  await pack('courtyardCats',pub+'a1-home-cats.webp',1440,720,.88,'首页及猫屋陪伴猫，每格 360 像素',true,{alphaSteps:31});
  await pack('courtyardOrange',pub+'a1-orange-front.webp',552,552,.88,'首页小橘',true,{alphaSteps:31});
  await pack('windowOrange',pub+'a1-orange-side.webp',334,334,.88,'窗台和关内小橘',true,{alphaSteps:31});
  await pack('materials',pub+'materials.webp',640,320,.88,'纸张和材质，四列两行',false);
}
try{
  const all=process.argv.length===2;
  if(all)await packRooms();
  if(all||process.argv.includes('--details'))await packDetails();
  else if(process.argv.includes('--wordmark'))await packWordmark();
  if(all||process.argv.includes('--prints'))await packPrints();
  if(all||process.argv.includes('--tools'))await packTools();
  await writeFile('assets/manifest.json',JSON.stringify(manifest,null,2)+'\n');
}finally{await browser.close();}
