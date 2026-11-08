import {it,expect,vi} from 'vitest';
import {createRoomLight,paperKeepsake} from '../src/render/room-life';
import {createProduct} from '../src/render/product';
import {parseProgress} from '../src/core/progress';
import {trayMainLevels} from '../src/content/tray-main';
import type {CanvasContext} from '../src/render/types';
function context(){
 const noop=()=>{},c={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const)(c[key] as unknown)=vi.fn();
 return c;
}
it('光影只分配两张半尺寸缓存，连续绘制无分配；减少动态保持固定构图',()=>{
 const c=context(),make=vi.fn((w:number,h:number)=>({image:{w,h},ctx:context()})),light=createRoomLight(make);
 light.draw(c,700,0);expect(make.mock.calls).toEqual([[180,350],[180,350]]);const start=vi.mocked(c.drawImage).mock.calls.slice(-2);
 for(let t=16;t<10000;t+=16)light.draw(c,700,t);expect(make).toHaveBeenCalledTimes(2);expect(vi.mocked(c.drawImage).mock.calls.slice(-2)).not.toEqual(start);
 light.draw(c,700,10000,true);expect(vi.mocked(c.drawImage).mock.calls.slice(-2)).toEqual(start);
 light.draw(c,600,10000);expect(make.mock.calls.slice(-2)).toEqual([[180,300],[180,300]]);
});
it('暂停与辅助页冻结光影，恢复才继续；不改游戏时间与规则',()=>{
 const c=context();let now=0,serial=0;const make=()=>({image:{id:++serial},ctx:context()});
 const app=createProduct(c,{art:{images:{},failed:[],status:'failed'},progress:parseProgress(undefined,{},'off',20),save:()=>true,now:()=>now,serverDay:()=>'2026-11-07',sound:{enabled:false,unlock(){},play(){}},createSurface:make},trayMainLevels);
 const tick=(dt:number)=>{now+=dt;app.draw(now);},light=()=>vi.mocked(c.drawImage).mock.calls.filter(([image])=>image.id===2||image.id===3).slice(-2);
 app.activate('start');tick(1000);app.activate('pause');tick(0);
 const paused=light(),remaining=app.state().remainingMs;
 if(remaining===undefined)throw Error('主线暂停必须保留倒计时');
 tick(8000);expect(light()).toEqual(paused);expect(app.state().remainingMs).toBe(remaining);
 app.activate('resume');tick(1000);expect(light()).not.toEqual(paused);app.activate('expand');tick(0);const assist=light();tick(4000);expect(light()).toEqual(assist);expect(app.state().remainingMs).toBe(remaining-1000);
});
it('四件纪念物先裁轮廓再绘制，未就绪和未来物件不冒用礼盒',()=>{
 const c=context(),art={images:{keepsakes:{width:640,height:160}},failed:[],status:'ready' as const};
 for(let i=0;i<4;i++){vi.mocked(c.clip).mockClear();paperKeepsake(c,art,i,{x:0,y:0,w:72,h:72});expect(c.clip).toHaveBeenCalledOnce();expect(vi.mocked(c.drawImage).mock.lastCall?.slice(1,5)).toEqual([160*i,0,160,160]);}
 expect(paperKeepsake(c,art,4,{x:0,y:0,w:50,h:50})).toBe(false);
});
