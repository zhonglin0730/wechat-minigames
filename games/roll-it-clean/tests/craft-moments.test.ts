import {expect,it} from 'vitest';
import {drawFirstCraftCat,drawMoonCat} from '../src/render/craft-moments';
import type {ArtAssets,CanvasContext} from '../src/render/types';

const stage={x:112,y:100,w:160,h:145};
const cat={width:960,height:240},keepsakes={width:640,height:160};
const art:ArtAssets={status:'ready',failed:[],images:{keepsakes,'roomCat-orange':cat,'roomCat-calico':cat,'roomCat-american':cat}};
function capture(){
 const frames:number[]=[],objects:number[]=[];
 const skip=()=>{};
 const ctx={save:skip,restore:skip,translate:skip,rotate:skip,scale:skip,beginPath:skip,moveTo:skip,lineTo:skip,
  bezierCurveTo:skip,closePath:skip,ellipse:skip,clip:skip,fill:skip,
  drawImage:(image:unknown,x:number)=>image===cat?frames.push(x/240):objects.push(x/160),
 } as unknown as CanvasContext;
 return {ctx,frames,objects};
}

it('小橘压杯垫，花花先踩后躺，银豆在月亮灯亮起后再抬头',()=>{
 const {ctx,frames,objects}=capture();
 for(const age of [0,400])drawFirstCraftCat(ctx,art,'orange',stage,age,false,false);
 for(const age of [400,650,1100])drawFirstCraftCat(ctx,art,'calico',stage,age,false,false);
 for(const age of [350,760])drawMoonCat(ctx,art,stage,age,false);
 expect(objects).toEqual([0,0,3,3,3]);
 expect(frames).toEqual([0,2,2,2,3,0,1]);
});

it('减少动态直接用完成姿态，摸猫时保留摆件，缺图时交还给通用画法',()=>{
 const {ctx,frames,objects}=capture();
 for(const cat of ['orange','calico'] as const)drawFirstCraftCat(ctx,art,cat,stage,0,true,false);
 drawMoonCat(ctx,art,stage,0,true);
 expect(drawFirstCraftCat(ctx,art,'calico',stage,600,false,true)).toBe(false);
 const missing={...art,images:{keepsakes}};
 expect(drawFirstCraftCat(ctx,missing,'orange',stage,400,false,false)).toBe(false);
 expect(drawMoonCat(ctx,missing,stage,780,false)).toBe(false);
 expect(objects).toEqual([0,3,3]);
 expect(frames).toEqual([2,3,1]);
});
