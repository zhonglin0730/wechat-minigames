// 在既有透明纸包上换染纸面。利用橘版与绿版的色差定位纸面，保留麻绳和阴影。
import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const source=await readFile('concepts-cats/paper/batch1-calico-bundles/packed-bundles-6.webp');
const palette=await build({entryPoints:['src/render/paper.ts'],bundle:true,format:'esm',write:false});
const {ribbonColors}=await import('data:text/javascript;base64,'+Buffer.from(palette.outputFiles[0].contents).toString('base64'));
const marks=await build({stdin:{contents:"export {paperMark} from './src/render/storage-art'",resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'rollArt',write:false});
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 await page.addScriptTag({content:marks.outputFiles[0].text});
 const data=await page.evaluate(async ({src,colors})=>{
  const image=new Image();image.src=src;await image.decode();
  const width=image.width/6,height=image.height;
  const atlas=document.createElement('canvas');
  atlas.width=width*colors.length;atlas.height=height;
  const ctx=atlas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const orange=ctx.getImageData(0,0,width,height);
  const green=ctx.getImageData(width*2,0,width,height);
  for(const color of [3,5,6]){
   const rgb=colors[color].slice(1).match(/../g).map(n=>parseInt(n,16));
   const out=new ImageData(new Uint8ClampedArray(orange.data),width,height);
   for(let i=0;i<out.data.length;i+=4){
    if(!out.data[i+3])continue;
    const [r,g,b]=orange.data.subarray(i,i+3);
    const weight=Math.min(1,Math.max(0,((r-g)-(green.data[i]-green.data[i+1])-10)/50));
    const light=(r*.40+g*.45+b*.15)/117;
    for(let k=0;k<3;k++){
     const ink=rgb[k]*Math.min(1,light)+Math.max(0,light-1)*(255-rgb[k])*.70;
     out.data[i+k]=orange.data[i+k]*(1-weight)+ink*weight;
    }
   }
   ctx.putImageData(out,width*color,0);
  }
  // 原图里纸筒的圆形压边作印章边框，中央压上和卷头相同的纹样。
  for(let color=1;color<colors.length;color++){
   for(const [x,y] of [[140,79],[173,148]]){
    ctx.save();ctx.translate(color*width+x,y);ctx.rotate(.16);ctx.scale(.84,1);
    window.rollArt.paperMark(ctx,color,0,0,12);ctx.restore();
   }
  }
  return atlas.toDataURL('image/webp',.92).split(',')[1];
 },{src:'data:image/webp;base64,'+source.toString('base64'),colors:ribbonColors});
 await writeFile('public/assets/paper/packed-bundles.webp',Buffer.from(data,'base64'));
}finally{await browser.close();}
