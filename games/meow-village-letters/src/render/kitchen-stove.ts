import { ovalArc } from './paths.ts';
import { ITEMS_CATALOG } from '../content/open-world.ts';
import type { Rect, SoundCue } from '../core/slice.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText } from './ui-primitives.ts';

export interface StoveState {
  added?: {slot: number; startX: number; startY: number; time: number};
  serving?: {item: string; qty: number; learned: boolean; time: number; ingredients: string[]};
}

export const foodCells: Record<string,number> = {
  crucian_carp: 0, river_scallion: 1, farm_egg: 2, wheat_flour: 3,
  dish_scallion_fish_soup: 4, dish_scallion_egg_cake: 5, dish_scallion_pancake: 5,
};

export function renderKitchenStove(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  scene: StoveState, stove: HTMLImageElement, food: HTMLImageElement, clock: number, inset: number): void {
  const engine = host.engine, world = engine.state.world, slots = host.cookPotSlots;
  const ink = '#493720', edge = '#ad8863';
  const top = Math.max(8,inset);
  const still = engine.state.settings.reducedMotion;
  const serving = scene.serving;
  const dishAge = serving && !still ? Math.max(0, clock - serving.time) : 2;
  const simmering = !!serving && dishAge < .54;
  const thumb = Math.min(w*.24, h*.135, 96);
  const shelfY = h*.68;
  const bottom = h-55;
  const utility = bottom-51;
  // 镜头始终看见整个锅口，长屏将多余空间留给案板。
  const stageH = Math.min(h, w*1.85);
  const seam = Math.round(stove.height*.604);
  const table = Math.max(h*.6,stageH*.604);
  c.drawImage(stove,0,0,stove.width,seam,0,0,w,table);
  c.drawImage(stove,0,seam,stove.width,stove.height-seam,0,table,w,h-table);
  const potY = table*.55;
  function paper(x:number,y:number,sw:number,sh:number,accent=false) {
    host.brush.drawBadge(c,{x,y,w:sw,h:sh},{materialIdx:accent?0:6,tint:accent?'#ae5133':'#fff0d7',
      tintAlpha:.94,edgeHex:accent?'#773925':edge,stitchHex:accent?'#f2bea2':'#c8a67e',radius:Math.min(13,sh/3),shadow:true});
  }
  function button(id:string,label:string,r:Rect,run:()=>SoundCue|null,accent=false) {
    paper(r.x,r.y,r.w,r.h,accent);
    paintText(c,label,r.x+r.w/2,r.y+r.h/2,15,accent?'#fff8ea':ink,'center',600);
    host.registerBtn({id,label,rect:r,run});
  }
  function object(id:string,cx:number,cy:number,size:number) {
    const cell = foodCells[id];
    if (cell !== undefined) {
      const side = food.width/3;
      c.drawImage(food,cell%3*side,Math.floor(cell/3)*side,side,side,cx-size/2,cy-size/2,size,size);
    } else if (ITEMS_CATALOG[id]?.category === 'dish') {
      // 奇味料理和没有独立菜图的成菜共用一只盖碗，菜名写在灶沿。
      c.save(); c.translate(cx,cy); c.scale(size,size);
      c.fillStyle='rgba(67,40,27,.24)';
      c.beginPath(); ovalArc(c,.01,.24,.39,.065,0,0,Math.PI*2); c.fill();
      const glaze=c.createLinearGradient(-.36,-.12,.36,.25);
      glaze.addColorStop(0,'#b1c4ae'); glaze.addColorStop(.48,'#809b88'); glaze.addColorStop(1,'#526e62');
      c.fillStyle=glaze; c.strokeStyle='#465f52'; c.lineWidth=.014;
      c.beginPath(); c.moveTo(-.44,-.03); c.quadraticCurveTo(-.39,.20,-.15,.25);
      c.quadraticCurveTo(0,.28,.15,.25); c.quadraticCurveTo(.39,.20,.44,-.03); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); ovalArc(c,0,-.035,.445,.105,0,0,Math.PI*2); c.fillStyle='#e9d5af'; c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-.39,-.065); c.quadraticCurveTo(0,-.43,.39,-.065);
      c.quadraticCurveTo(0,.055,-.39,-.065); c.fillStyle=glaze; c.fill(); c.stroke();
      c.beginPath(); ovalArc(c,0,-.24,.058,.04,0,0,Math.PI*2); c.fillStyle='#ad7854'; c.fill(); c.stroke();
      c.restore();
    } else {
      // 特产保留货签名，避免把不同鱼种、调味料或料理绘成同一只鲫鱼。
      const label = ITEMS_CATALOG[id]?.name ?? id;
      const sw = Math.max(42,size*.94);
      paper(cx-sw/2,cy-size*.21,sw,size*.42);
      paintText(c,label.slice(0,Math.ceil(label.length/2)),cx,cy-size*.085,12,ink);
      paintText(c,label.slice(Math.ceil(label.length/2)),cx,cy+size*.10,12,ink);
    }
  }
  function steam(cx:number,cy:number,r:number) {
    c.save(); c.strokeStyle='rgba(255,247,222,.65)'; c.lineWidth=1.6;
    for(let k=0;k<3;k++) {
      const x=cx+(k-1)*r*.24, drift=still?0:Math.sin(clock*2+k)*4;
      c.beginPath(); c.moveTo(x,cy); c.bezierCurveTo(x-8,cy-r*.20,x+8+drift,cy-r*.38,x+drift,cy-r*.54); c.stroke();
    }
    c.restore();
  }
  const navW = Math.floor((w-32)/4);
  button('close_cook_modal','回小院',{x:7,y:top,w:navW,h:44},()=>{host.closeToCourtyard();return 'paperTap';});
  (['free','recipes','ration'] as const).forEach((tab,i)=>{
    const label = ['铁锅','食谱','干粮'][i];
    button('cook_tab_'+tab,label,{x:7+(i+1)*(navW+6),y:top,w:navW,h:44},()=>{
      host.setCookTab(tab);host.setCookPage(0);return 'paperTap';
    },tab==='free');
  });

  const tip = simmering ? '小火咕嘟着呢' : serving ? (serving.learned ? '新学会一道菜' : '这一锅做好了') :
    slots.length===0 ? '任选 2～3 样食材入锅' : slots.length===1 ? '再添一样，就能开锅' : world.doubleCookCharge ? '旺火已架好，这次出双份' : '锅里有 '+slots.length+' 样，火候正好';
  const tipY=Math.max(top+70,h*.15), tipW=Math.min(w-28,236);
  paper((w-tipW)/2,tipY-16,tipW,32);
  paintText(c,tip,w/2,tipY,16,ink,'center',600);

  const slotW = Math.min(w*.19,82);
  for (let i=0;i<3;i++) {
    const xx = w*(.30+i*.20), yy=potY+(i===1 ? 5:0);
    const id=simmering ? serving.ingredients[i] : slots[i];
    if(id) {
      const a = scene.added;
      const t = still || !a || a.slot!==i ? 1 : Math.min(1,Math.max(0,(clock-a.time)/.26));
      const dx = a && t<1 ? a.startX + (xx-a.startX)*t : xx;
      const dy = a && t<1 ? a.startY + (yy-a.startY)*t - Math.sin(t*Math.PI)*h*.10 : yy;
      object(id,dx,dy + (simmering ? Math.sin(dishAge*18+i)*2 : 0),slotW*1.1);
    }
    if (!serving) host.registerBtn({id:'cook_slot_'+i,label:id?'拿出'+ITEMS_CATALOG[id].name:'空锅位',
      rect:{x:xx-slotW/2,y:yy-22,w:slotW,h:44},run:()=>{
        if(id){host.showToast('');host.setCookPotSlots(slots.filter((_,n)=>i!==n));scene.added=undefined;}
        else host.showToast('点案板上的食材就能放进锅里');
        return 'paperTap';
      }});
  }
  if (serving) {
    if (simmering) {
      steam(w/2,potY-12,44);
      button('cook_serve_now','揭锅看看',{x:(w-146)/2,y:bottom,w:146,h:44},()=>{
        serving.time=clock-.54;return 'paperTap';
      },true);
      return;
    }
    const t=still?1:Math.min(1,Math.max(0,(dishAge-.54)/.34));
    const glide=t*t*(3-2*t);
    const bowlSize=Math.min(w*.48,h*.23);
    const bowlY=potY+(shelfY-potY)*glide-Math.sin(glide*Math.PI)*14;
    const drawnSize=bowlSize*(.60+.40*glide);
    object(serving.item,w/2,bowlY,drawnSize);
    steam(w/2,bowlY-drawnSize*.24,46);
    const name=ITEMS_CATALOG[serving.item]?.name ?? '料理';
    const label=name+' ×'+serving.qty;
    const labelY=shelfY+bowlSize*.41;
    const labelW=Math.min(w-24,Math.max(160,label.length*17+24));
    paper((w-labelW)/2,labelY-15,labelW,30);
    paintText(c,label,w/2,labelY,17,ink,'center',600);
    paintText(c,serving.qty?'已放进背包':'背包已满',w/2,labelY+31,15,ink);
    button('cook_next_pot','再做一锅',{x:(w-146)/2,y:bottom,w:146,h:44},()=>{
      scene.serving=undefined;scene.added=undefined;host.setCookPage(0);return 'paperTap';
    },true);
    return;
  }
  if(slots.length) steam(w/2,potY-12,30);
  const ids=Object.keys(world.inventory).filter(id=>{
    const cat=ITEMS_CATALOG[id]?.category;
    return world.inventory[id]>0 && (cat==='fish'||cat==='crop'||cat==='rare');
  });
  const pages=Math.max(1,Math.ceil(ids.length/3)),page=Math.max(0,Math.min(pages-1,host.cookPage));
  if(page!==host.cookPage) host.setCookPage(page);
  const visible=ids.slice(page*3,page*3+3);
  visible.forEach((id,i)=>{
    const cx=w*(i+.5)/visible.length;
    const qty=engine.getItemQty(id)-slots.filter(x=>x===id).length;
    c.save(); c.globalAlpha=qty>0?1:.40; object(id,cx,shelfY,thumb); c.restore();
    const label=ITEMS_CATALOG[id].name+' ×'+qty;
    const sw=Math.min(w/visible.length-5,Math.max(92,label.length*14+10)), labelY=shelfY+thumb*.42;
    paper(cx-sw/2,labelY-12,sw,26); paintText(c,label,cx,labelY+1,14,ink,'center',600);
    host.registerBtn({id:'cook_add_'+id,label:'放入'+label,rect:{x:cx-sw/2,y:shelfY-thumb/2,w:sw,h:thumb*.92+18},run:()=>{
      if(qty<=0 || slots.length>=3) {host.showToast(qty<=0?'这份食材已经在锅里':'锅里最多放三样');return 'woodKnock';}
      host.showToast('');
      scene.added={slot:slots.length,startX:cx,startY:shelfY,time:clock};host.setCookPotSlots([...slots,id]);return 'paperTap';
    }});
  });
  if(!visible.length) {
    paper(w*.08,shelfY-19,w*.84,38);
    paintText(c,'食材用完了，去河湾钓条鱼吧',w/2,shelfY,16,ink);
  }
  const extras:{id:string;label:string;run:()=>SoundCue|null}[]=[];
  if(engine.canOfferAd('pot_double').available) extras.push({id:'ad_pot_double',label:'看视频添旺火',run:()=>{host.triggerRewardedAd('pot_double');return 'paperTap';}});
  if(engine.getItemQty('dish_mystery_ball')>0) extras.push({id:'cook_taste_mystery_btn',label:'尝奇味料理',run:()=>{
    const res=engine.eatFood('dish_mystery_ball');host.save();if(res.message) host.showToast(res.message);return 'paperTap';
  }});
  extras.forEach((e,i)=>{const sw=Math.min(145,(w-22)/extras.length); button(e.id,e.label,{x:(w-extras.length*(sw+5)+5)/2+i*(sw+5),y:utility,w:sw,h:44},e.run);});
  if (pages>1) button('cook_ing_next','换一盘 '+(page+1)+'/'+pages,{x:10,y:bottom,w:100,h:44},()=>{host.setCookPage((page+1)%pages);return 'paperTap';});
  const fireW=pages>1?Math.min(184,w-126):174;
  button('cook_fire_btn',slots.length>=2 ? '生火，开锅' : '生火开锅', {x:pages>1?w-fireW-10:(w-fireW)/2,y:bottom,w:fireW,h:44},()=>{
    const res=engine.cookIngredients(slots);
    if(!res.ok || !res.dishId){if(res.message)host.showToast(res.message);return 'woodKnock';}
    host.showToast('');
    scene.serving={item:res.dishId,qty:res.qty??0,learned:!!res.newlyDiscovered,time:clock,ingredients:[...slots]};
    scene.added=undefined;host.setCookPotSlots([]);host.save();return 'stampChord';
  },slots.length>=2);
}
