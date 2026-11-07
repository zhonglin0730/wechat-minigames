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
it('微信分包成功前不创建图片，分包失败直接进入程序画面',()=>{
 let callbacks:any;const createImage=vi.fn();vi.stubGlobal('wx',{loadSubpackage:(options:any)=>{callbacks=options;},createImage});
 try{const art=loadWechatArt();expect(callbacks.name).toBe('paper');expect(createImage).not.toHaveBeenCalled();callbacks.fail();expect(art.status).toBe('failed');expect(art.failed).toEqual(Object.keys(paperFiles));}finally{vi.unstubAllGlobals();}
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
