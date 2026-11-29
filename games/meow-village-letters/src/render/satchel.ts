import { ITEMS_CATALOG, TOOLS_CATALOG, type ToolId } from '../content/open-world.ts';
import { WORLD_TOWNS_MAP } from '../content/catalog.ts';
import { MEALS, mealKinds } from '../core/fieldwork.ts';
import type { Rect } from '../core/slice.ts';
import { printSpecimen } from './fieldwork.ts';
import { foodCells } from './kitchen-stove.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

const tools: Array<[ToolId,string]> = [['fishing_rod','钓竿'],['umbrella','小伞'],['lantern','灯笼'],['kite','风筝'],['notebook','手本']];

function itemArt(host:WorldHostContext,c:CanvasRenderingContext2D,id:string,box:Rect) {
  const food=host.brush.getAssets().kitchenFood, cell=foodCells[id];
  if(food && cell!==undefined){
    const side=food.width/3, size=Math.min(box.w,box.h);
    c.drawImage(food,(cell%3)*side,Math.floor(cell/3)*side,side,side,
      box.x+(box.w-size)/2,box.y+(box.h-size)/2,size,size);
  } else printSpecimen(host,c,id,box);
}

export function renderSatchel(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number):void {
  const engine=host.engine, world=engine.state.world;
  const selected=host.bagInspect;
  const tool=selected && TOOLS_CATALOG[selected as ToolId];
  const item=selected && ITEMS_CATALOG[selected];
  if(selected && (tool || item)){
    const entry=tool || item;
    const box=host.drawModalSheet(c,w,h,Math.min(h-14,396),entry.name,'bag_put_back',()=>host.inspectBag(null));
    const left=box.x+20, inner=box.w-40;
    const lines=(text:string,y:number,size=15)=>{
      const parts=wrapChineseLines(c,text,inner-4,size);
      parts.forEach((line,i)=>paintText(c,line,left+2,y+i*22,size,'#464633','left',500));
      return y+parts.length*22;
    };
    if(tool){
      const owned=engine.hasTool(tool.id), town=WORLD_TOWNS_MAP.find(t=>t.id===tool.soldInTown);
      const status=owned ? (tool.id==='fishing_rod' && world.rodLevel>=2?'已升级好钓竿':'挂在工具带上') : '还没装进工具带';
      paintText(c,status,left,box.y+90,16,'#335940','left',650);
      const end=lines(tool.desc,box.y+130);
      if(!owned)lines((town?.name ?? '外镇')+'杂货铺 · '+tool.priceCoins+' 喵币',end+18,14);
    } else if(item){
      itemArt(host,c,item.id,{x:left,y:box.y+62,w:82,h:75});
      paintText(c,'袋里有 '+engine.getItemQty(item.id)+' 件',left+94,box.y+83,16,'#355941','left',700);
      paintText(c,item.category==='quest'?'街坊的信物':'基础卖价 '+item.sellPrice+' 喵币',left+94,box.y+112,14,'#69543f','left',500);
      const end=lines(item.desc,box.y+161);
      const meal=mealKinds.find(key=>MEALS[key].item===selected);
      if(meal)lines(MEALS[meal].name+' · '+MEALS[meal].effect,end+11,14);
      if(item.category==='dish'){
        paintText(c,'体力 '+world.stamina+' / '+engine.getMaxStamina(),left,box.y+box.h-81,14,'#67533a','left',600);
        host.drawBtn(c,'bag_eat','吃一份',{x:left,y:box.y+box.h-56,w:inner,h:44},'accent_green','day',()=>{
          const result=engine.eatFood(selected);
          if(result.ok){host.save();host.inspectBag(null);}
          if(result.message)host.showToast(result.message);
          return result.ok?'stampChord':'woodKnock';
        },15);
      }
    }
    return;
  }
  const ids=Object.keys(world.inventory).filter(id=>world.inventory[id]>0 && ITEMS_CATALOG[id]);
  const pages=Math.max(1,Math.ceil(ids.length/6));
  const page=Math.max(0,Math.min(pages-1,host.backpackPage));
  host.setBackpackPage(page);
  const rows=Math.ceil(Math.min(6,ids.length)/3);
  const sheetHeight=ids.length ? 244+rows*106+(pages>1?72:0) : 354;
  const box=host.drawModalSheet(c,w,h,Math.min(h-14,sheetHeight),'随身帆布包','close_backpack_modal',()=>host.closeToCourtyard());
  const left=box.x+14, inner=box.w-28, top=box.y, end=top+box.h-55;
  const capacity=engine.getMaxBagSlots(), used=engine.getUsedBagSlots(), free=capacity-used;
  paintText(c,(free<=0?'包已装满':'还可装 '+free+' 件')+' · '+used+'/'+capacity,left+2,top+65,15,'#2e553c','left',700);
  paintText(c,world.coins+' 喵币',left+inner-2,top+65,15,'#735839','right',600);
  paintText(c,'工具带 · 不占背包格',left+2,top+99,14,'#5a5441','left',600);
  const tw=(inner-20)/5;
  tools.forEach(([id,label],i)=>{
    host.drawBtn(c,'bag_tool_'+id,label,{x:left+i*(tw+5),y:top+115,w:tw,h:44},
      engine.hasTool(id)?'accent_green':'ghost','day',()=>{host.inspectBag(id);return 'paperTap';},13);
  });
  const cell=(inner-12)/3;
  ids.slice(page*6,page*6+6).forEach((id,i)=>{
    const x=left+(i%3)*(cell+6),y=top+179+Math.floor(i/3)*106, hh=100;
    const rect={x,y,w:cell,h:hh};
    host.brush.drawBadge(c,rect,{materialIdx:4,tint:'#e3d2b1',tintAlpha:.89,edgeHex:'#a98d63',radius:7,shadow:false});
    c.save();c.strokeStyle='#aa906a';c.setLineDash([3,3]);c.strokeRect(x+4,y+4,cell-8,hh-8);c.restore();
    itemArt(host,c,id,{x:x+5,y:y+6,w:cell-20,h:47});
    paintText(c,'×'+world.inventory[id],x+cell-8,y+18,13,'#54412b','right',700);
    const name=ITEMS_CATALOG[id].name;
    wrapChineseLines(c,name,cell-12,13).forEach((line,j)=>paintText(c,line,x+cell/2,y+65+j*17,13,'#314332','center',650));
    host.registerBtn({id:'bag_item_'+id,label:name+' ×'+world.inventory[id],rect,run:()=>{host.inspectBag(id);return 'paperTap';}});
  });
  if(!ids.length)paintText(c,'这趟还没装东西。',left+inner/2,top+221,16,'#695a43','center',500);
  if(pages>1){
    const y=end-57;
    host.drawBtn(c,'bag_prev_page','上一层',{x:left,y,w:75,h:44},'ghost','day',()=>{host.setBackpackPage((page+pages-1)%pages);return 'paperTap';},13);
    paintText(c,(page+1)+' / '+pages,left+inner/2,y+22,14,'#5d513e','center',600);
    host.drawBtn(c,'bag_next_page','下一层',{x:left+inner-75,y,w:75,h:44},'ghost','day',()=>{host.setBackpackPage((page+1)%pages);return 'paperTap';},13);
  }
  const half=(inner-8)/2;
  host.drawBtn(c,'bag_museum_tab','博物手账',{x:left,y:end,w:half,h:44},'secondary','day',()=>{host.setMuseumOpen(true);return 'paperTap';},14);
  host.drawBtn(c,'bag_go_world','背起包出门',{x:left+half+8,y:end,w:half,h:44},'primary','day',()=>{host.openWorldMap();return 'paperTap';},14);
}
