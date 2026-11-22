import {it,expect,vi} from 'vitest';
import {createRoomLight,drawRoomKeepsakes,drawRoomPropEffect,paperKeepsake,roomInteractions} from '../src/render/room-life';
import {paperRoomTile} from '../src/render/paper';
import {createProduct} from '../src/render/product';
import {parseProgress} from '../src/core/progress';
import {trayMainLevels} from '../src/content/tray-main';
import {windowLedgeY} from '../src/render/room-backdrop';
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
 for(let i=0;i<4;i++){vi.mocked(c.clip).mockClear();paperKeepsake(c,art,1,i,{x:0,y:0,w:72,h:72});expect(c.clip).toHaveBeenCalledTimes(1);expect(vi.mocked(c.drawImage).mock.lastCall?.slice(1,5)).toEqual([160*i,0,160,160]);}
 expect(paperKeepsake(c,art,1,4,{x:0,y:0,w:50,h:50})).toBe(false);
 const chairAtlas={width:640,height:160};
 vi.mocked(c.clip).mockClear();
 expect(paperKeepsake(c,{...art,images:{keepsakesC5:chairAtlas}},5,3,{x:0,y:0,w:50,h:50})).toBe(true);
 expect(c.clip).not.toHaveBeenCalled();
 expect(vi.mocked(c.drawImage).mock.lastCall?.slice(0,5)).toEqual([chairAtlas,480,0,160,160]);
 expect(paperKeepsake(c,{...art,images:{keepsakesC5:chairAtlas}},5,0,{x:0,y:0,w:50,h:50})).toBe(true);
 expect(vi.mocked(c.drawImage).mock.lastCall?.slice(0,5)).toEqual([chairAtlas,0,0,160,160]);
 expect(c.stroke).not.toHaveBeenCalled();
 expect(paperKeepsake(c,art,5,3,{x:0,y:0,w:50,h:50})).toBe(false);
});
it('局内花瓶留在窗台，桌面摆件让出纸包区域',()=>{
 const c=context(),art={images:{keepsakes:{width:640,height:160}},failed:[],status:'ready' as const};
 const cat={x:27,y:638,w:102,h:98};
 drawRoomKeepsakes(c,art,['decor_c1_1','decor_c1_2','decor_c1_3','decor_c1_4'],1,cat,'play',780);
 const positions=vi.mocked(c.translate).mock.calls.filter(([x,y])=>x>0&&y>180);
 expect(positions).toEqual([[76,windowLedgeY(780,true)]]);
 expect(vi.mocked(c.drawImage).mock.calls.map(call=>call[1])).toEqual([160]);
 vi.mocked(c.drawImage).mockClear();
 drawRoomKeepsakes(c,art,[],1,cat,'play',780);expect(c.drawImage).not.toHaveBeenCalled();
 drawRoomKeepsakes(c,{...art,images:{keepsakesC3:{width:640,height:160}}},['decor_c3_1'],3,cat,'play',780);
 expect(c.drawImage).not.toHaveBeenCalled();
});
it('切到尚未摆好手作的新房，已摆的手作仍出现在小屋和关内架边',()=>{
 const c=context(),windowArt={width:640,height:160},deskArt={width:640,height:160};
 const art={images:{keepsakes:windowArt,keepsakesC2:deskArt},failed:[],status:'ready' as const};
 const cat={x:95,y:124,w:170,h:146},rack={x:20,y:417,w:320,h:60};
 const drawn=()=>vi.mocked(c.drawImage).mock.calls.map(([image,sx])=>[image,sx]);
 const old=['decor_c1_1','decor_c1_2'];
 drawRoomKeepsakes(c,art,old,2,cat,'memorial',780);
 expect(drawn()).toEqual([[windowArt,0],[windowArt,160]]);
 vi.mocked(c.drawImage).mockClear();
 expect(drawRoomKeepsakes(c,art,old,2,cat,'play',780,Infinity,false,false,rack)).toBe(true);
 expect(drawn()).toEqual([[windowArt,160]]);
 vi.mocked(c.drawImage).mockClear();
 drawRoomKeepsakes(c,art,[...old,'decor_c2_1'],2,cat,'memorial',780);
 expect(drawn()).toEqual([[deskArt,0]]);
});
it('阳台和茶室只取图集猫尾和猫耳上方的环境',()=>{
 const atlas={width:768,height:512},balcony=paperRoomTile(atlas,4),tearoom=paperRoomTile(atlas,5);
 expect(balcony.x).toBe(0);expect(balcony.y+balcony.h).toBeLessThan(454);
 expect(tearoom.x).toBe(256);expect(tearoom.y+tearoom.h).toBeLessThan(467);
 expect(paperRoomTile(atlas,6)).toEqual({x:512,y:256,w:256,h:256});
});

it('星光帐篷使用第四格，星光定位在帐篷两侧，减少动态时保持静止',()=>{
 const atlas={width:640,height:160},art={status:'ready' as const,failed:[],images:{keepsakesC6:atlas}};
 const cat={x:91,y:143,w:178,h:160};
 expect(roomInteractions(art,['decor_c6_3'],6,cat,780)).toEqual([]);
 const [tent]=roomInteractions(art,['decor_c6_4'],6,cat,780);
 expect(tent.prop.x+tent.prop.w).toBeLessThan(cat.x);
 expect(tent.rect.x).toBeLessThan(tent.prop.x);
 const c=context();
 drawRoomKeepsakes(c,art,['decor_c6_4'],6,cat,'memorial',780);
 expect(vi.mocked(c.drawImage).mock.lastCall?.slice(0,5)).toEqual([atlas,480,0,160,160]);
 const draw=(age:number,reduced:boolean)=>{
  vi.mocked(c.stroke).mockClear();vi.mocked(c.moveTo).mockClear();
  drawRoomPropEffect(c,6,tent.prop,age,reduced);
  return vi.mocked(c.moveTo).mock.calls.slice();
 };
 const fixed=draw(150,true);
 expect(c.stroke).toHaveBeenCalledTimes(2);
 expect(fixed).toHaveLength(2);
 expect(draw(600,true)).toEqual(fixed);
 expect(draw(600,false)).not.toEqual(fixed);
 expect(draw(1420,false)).toEqual([]);
});
