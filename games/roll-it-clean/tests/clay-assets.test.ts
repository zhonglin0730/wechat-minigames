import { expect,it } from 'vitest';
import { createArtAssets,loadArt,clayFiles } from '../src/platform/clay';
import { loadWechatArt } from '../src/platform/wechat/art';
import { vi } from 'vitest';
import {paperFiles} from '../src/platform/paper';
import { catSlots,clayHeader } from '../src/render/clay';
import { stageLayout } from '../src/render/layout';
import type { CanvasContext } from '../src/render/types';

it('资源异步逐张就绪；单张失败保留其余图片并如实报告',async()=>{
 const art=createArtAssets(),image={width:100,height:100};
 expect(art.status).toBe('loading');expect(art.images).toEqual({});
 await loadArt(art,async file=>{if(file==='black.png')throw Error('解码失败');return image;});
 expect(art.status).toBe('partial');expect(art.failed).toEqual(['black']);
 expect(art.images.orange).toBe(image);expect(Object.keys(art.images)).toHaveLength(Object.keys(clayFiles).length-1);
});
it('全部加载失败继续保留可诊断的失败状态',async()=>{
 const art=createArtAssets();await loadArt(art,async()=>{throw Error('下载失败');});
 expect(art.status).toBe('failed');expect(art.failed).toHaveLength(Object.keys(clayFiles).length);
});
it('微信按顺序请求三个纸艺分包，全部失败时使用程序画面',async()=>{
 const callbacks:{name:string;fail():void}[]=[];const createImage=vi.fn();
 vi.stubGlobal('wx',{loadSubpackage:(options:typeof callbacks[number])=>{callbacks.push(options);},createImage});
 try{
  const art=loadWechatArt();
  expect(callbacks.map(c=>c.name)).toEqual(['paper']);
  expect(createImage).not.toHaveBeenCalled();
  callbacks[0].fail();await new Promise(resolve=>setTimeout(resolve,0));
  expect(callbacks.map(c=>c.name)).toEqual(['paper','paper-more']);
  callbacks[1].fail();await new Promise(resolve=>setTimeout(resolve,0));
  expect(callbacks.map(c=>c.name)).toEqual(['paper','paper-more','paper-rooms']);
  callbacks[2].fail();await new Promise(resolve=>setTimeout(resolve,0));
  expect(art.status).toBe('failed');expect([...art.failed].sort()).toEqual(Object.keys(paperFiles).sort());
 }finally{vi.unstubAllGlobals();}
});
it('首屏资源先解码，失败后仍会请求后续资源',async()=>{
 const art=createArtAssets(),image={width:100,height:100},calls:string[]=[];
 let failFirst!:()=>void;
 const done=loadArt(art,file=>{
  calls.push(file);
  return file==='title.png'?new Promise((_,reject)=>{failFirst=()=>reject(Error('首屏图解码失败'));}):Promise.resolve(image);
 },{black:'black.png',title:'title.png'},new Set(['title']));
 expect(calls).toEqual(['title.png']);
 failFirst();await done;
 expect(calls).toEqual(['title.png','black.png']);
 expect(art).toEqual({images:{black:image},failed:['title'],status:'partial'});
});
it('四猫静态包围盒在玩法矩形外',()=>{
 const top=stageLayout.boardY,bottom=top+620*stageLayout.boardScale;
 for(const cat of catSlots){expect(cat.y+cat.h<=top||cat.y>=bottom).toBe(true);}
});
it('声音开关与重来使用同款同尺寸底板和可读字号，关闭后绘字更新',()=>{
 const art=createArtAssets(),pill={width:164,height:66};
 art.images={background:{width:360,height:700},title:{width:460,height:132},pill};
 const labels:{text:string;font:string}[]=[];
 const ctx={drawImage:vi.fn(),save(){},restore(){},scale(){},font:'',fillText(text:string){labels.push({text,font:this.font});}};
 clayHeader(ctx as unknown as CanvasContext,360,100,10,true,art);
 expect(ctx.drawImage).toHaveBeenCalledWith(pill,139,65,82,33);
 expect(ctx.drawImage).toHaveBeenCalledWith(pill,278,65,82,33);
 const restart=labels.find(label=>label.text==='重来')!;
 expect(restart.font).toContain('bold 15px');
 expect(labels.find(label=>label.text==='声音开')?.font).toBe(restart.font);
 labels.length=0;clayHeader(ctx as unknown as CanvasContext,360,100,10,false,art);
 expect(labels.find(label=>label.text==='声音关')?.font).toBe(restart.font);
 expect(labels.some(label=>label.text==='声音开')).toBe(false);
});
