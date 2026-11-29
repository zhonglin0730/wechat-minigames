import { printSpecimen } from './fieldwork.ts';
import { ovalArc } from './paths.ts';
import { ITEMS_CATALOG } from '../content/open-world.ts';
import type { Rect } from '../core/slice.ts';
import { ISLANDS, type IslandId } from '../core/islands.ts';
import type { SliceAssetKey } from '../platform/assets.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

export const islandArt = {
  island_coral: { asset: 'islandCoralDiorama', crop: [.80,.42], fish: [.27,.71], note: [.70,.25] },
  island_lotus: { asset: 'islandLotusDiorama', crop: [.68,.62], fish: [.475,.414], note: [.69,.25] },
  island_onsen: { asset: 'islandOnsenDiorama', crop: [.34,.60], fish: [.63,.49], note: [.74,.29] },
} satisfies Record<keyof typeof ISLANDS, { asset: SliceAssetKey; crop: number[]; fish: number[]; note: number[] }>;

export function renderPier(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  onClose: () => void, enter: () => void, openLog: () => void,
) {
  const f = host.engine.getIslandForecast();
  const canEarnTicket = !f.active && f.visitsLeft > 0 && host.ferryAdsSupported && host.engine.canOfferAd('island_ticket').available;
  const canUseBoat = f.speedboatAvailable && host.ferryAdsSupported && host.engine.canOfferAd('island_speedboat').available;
  const spareTicket = !f.active && f.visitsLeft > 0 && f.open && f.tickets > 0;
  const journalRow = (spareTicket || canEarnTicket || canUseBoat) ? 2 : 1;
  const box = host.drawModalSheet(c,w,h,journalRow===2?438:383,'晚风港 · 木栈码头','pier_close',onClose);
  const left=box.x+16, width=box.w-32, half=(width-8)/2;
  const finish=(result:{ok:boolean;message?:string})=>{
    if(result.ok) host.save();
    if(result.message) host.showToast(result.message);
  };
  const resume=!!f.active;
  const board=resume || (f.visitsLeft>0 && f.open && f.tickets>0);
  const soldOut=!resume && !f.visitsLeft;
  const island=f.active?.islandId ?? f.islandId;
  const ticket={x:left,y:box.y+65,w:width,h:128};
  const stub=left+width-65;
  host.brush.drawBadge(c,ticket,{materialIdx:4,tint:'#efe3c5',tintAlpha:.94,edgeHex:'#9a845d',radius:6,cutCorner:true,shadow:true});
  const pw=stub-left-12, ph=76;
  const photo=host.brush.getAssets()[islandArt[island].asset];
  if(photo){
    const scale=Math.max(pw/photo.width,ph/photo.height);
    const sw=pw/scale,sh=ph/scale;
    c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)*.48,sw,sh,left+6,ticket.y+6,pw,ph);
  }
  paintText(c,'晚风港 → '+ISLANDS[island].name,left+8,ticket.y+103,17,'#294d3b','left',700);
  c.save();c.strokeStyle='#a9916b';c.setLineDash([3,4]);c.beginPath();
  c.moveTo(stub,ticket.y+3);c.lineTo(stub,ticket.y+125);c.stroke();c.restore();
  const stubX=stub+32;
  paintText(c,soldOut?'满两趟':resume?'续程':board?'检票':f.tickets?'备票':'购票',stubX,ticket.y+41,19,'#7e4833','center',700);
  paintText(c,soldOut?'明日再来':resume?'回岛上':board?'上船':'一张',stubX,ticket.y+70,14,'#614a34','center',600);
  if(board) host.brush.drawPawStamp(c,stubX,ticket.y+102,.48);
  if(!soldOut && !board) paintText(c,f.price+' 喵币',stubX,ticket.y+99,13,'#604d38','center',600);
  if(!soldOut){
    host.registerBtn({id:board?'pier_board':'pier_buy_ticket',label:resume?'回到'+ISLANDS[island].name:board?'检票登船':'买船票 · '+f.price+' 喵币',rect:ticket,run:()=>{
      if(resume){enter();return 'paperTap';}
      if(!board){finish(host.engine.buyIslandTicket());return 'paperTap';}
      const r=host.engine.boardIsland();if(r.ok)enter();finish(r);return r.ok?'stampChord':'woodKnock';
    }});
  }
  const tide=soldOut?'今日已乘两趟':f.open?f.tideLabel+' · 正在登船':'退潮 · 班船歇航';
  paintText(c,tide,left,box.y+217,15,'#315543','left',650);
  paintText(c,'下一班 '+(soldOut?'明日 07:00':f.nextDeparture),left+width,box.y+217,13,'#614c34','right',550);
  const hours=['07:00–10:59','12:00–16:59','19:00–23:59'];
  hours.forEach((range,i)=>paintText(c,range,left+(i+.5)*width/3,box.y+244,13,'#635540','center',500));
  paintText(c,'船票 '+f.tickets+' 张 · 余 '+f.visitsLeft+' 趟',left,box.y+274,15,'#314b3c','left',600);
  paintText(c,host.engine.state.world.coins+' 喵币',left+width,box.y+274,15,'#695332','right',600);
  paintText(c,'帮街坊办完委托，也能收到船票。',left,box.y+300,13,'#6a5943','left',500);
  const action=(id:string,label:string,row:number,col:number|null,run:()=>void)=>{
    host.drawBtn(c,id,label,{x:col===1?left+half+8:left,y:box.y+321+(row-1)*55,w:col===null?width:half,h:46},
      'secondary','day',()=>{run();return 'paperTap';},14);
  };
  if (!f.active && f.visitsLeft > 0) {
    if (spareTicket) {
      action('pier_buy_ticket', '备张船票 · ' + f.price + ' 币', 1, 0, () => finish(host.engine.buyIslandTicket()));
    }
    if (canEarnTicket) {
      const column = canUseBoat ? 0 : spareTicket ? 1 : null;
      action('pier_ad_ticket', '看视频领顺风票', 1, column, () => host.triggerRewardedAd('island_ticket'));
    }
    if (canUseBoat) {
      action('pier_ad_speedboat', '看视频借快艇', 1, canEarnTicket ? 1 : null,
        () => host.triggerRewardedAd('island_speedboat', () => { if (host.engine.state.world.islands?.active) enter(); }));
    }
  }
  action('pier_journal', '离岛见闻', journalRow, f.parcelCount ? 0 : null, openLog);
  if (f.parcelCount) action('pier_parcel', '取寄存 · ' + f.parcelCount, journalRow, 1, () => finish(host.engine.collectIslandParcel()));
}

export function renderIslandLog(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  page: number, setPage: (page: number) => void, close: () => void,
) {
  const ids = host.engine.state.world.islands?.stories ?? [];
  const box=host.drawModalSheet(c,w,h,ids.length ? (ids.length>1?488:440) : 184,'离岛见闻','pier_log_close',close);
  if(!ids.length){
    wrapChineseLines(c,'登岛后，点开岸边的「岛上见闻」，就能带回第一页。',box.w-44,16)
      .forEach((line,i)=>paintText(c,line,box.x+22,box.y+84+i*25,16,'#524b3b','left',500));
    return;
  }
  const idx=Math.max(0,Math.min(page,ids.length-1));
  drawIslandEntry(host,c,box,ids[idx],ids.length>1);
  if(ids.length>1){
    const y=box.y+box.h-57;
    host.drawBtn(c,'pier_log_prev','上一篇',{x:box.x+16,y,w:82,h:44},'ghost','day',()=>{
      setPage((idx+ids.length-1)%ids.length);return 'paperTap';
    },14);
    paintText(c,(idx+1)+' / '+ids.length,box.x+box.w/2,y+22,14,'#67553e','center',600);
    host.drawBtn(c,'pier_log_next','下一篇',{x:box.x+box.w-98,y,w:82,h:44},'ghost','day',()=>{
      setPage((idx+1)%ids.length);return 'paperTap';
    },14);
  }
}

function earnedIslandStamp(host:WorldHostContext,id:IslandId):string|null{
  const islands=host.engine.state.world.islands;
  if(id==='island_onsen' && islands?.onsenPawStamp)return '小橘的湿爪印';
  if(id==='island_lotus' && islands?.lotusChorusStamp)return '荷叶合唱印';
  if(id==='island_coral' && islands?.coralClawStamp)return '蟹钳瓜印';
  return null;
}

function drawIslandStamp(host:WorldHostContext,c:CanvasRenderingContext2D,id:IslandId,cx:number,cy:number,scale:number){
  c.save();c.translate(cx,cy);c.scale(scale,scale);
  const x=0,y=0;
  if (id === 'island_onsen') {
    host.brush.drawPawStamp(c,x,y,1);
  }
  if (id === 'island_lotus') {
    c.save();
    c.translate(x,y);
    c.rotate(-.12);
    c.scale(1,.74);
    c.strokeStyle = '#537653';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0,0);
    c.arc(0,0,22,.62,Math.PI * 2 + .32);
    c.closePath();
    c.stroke();
    for (const angle of [-2.4,-1.2,1.5,2.6]) {
      c.beginPath();
      c.moveTo(0,0);
      c.lineTo(16 * Math.cos(angle),16 * Math.sin(angle));
      c.stroke();
    }
    c.restore();
  }
  if (id === 'island_coral') {
    c.save();
    c.translate(x,y);
    c.rotate(-.15);
    c.strokeStyle = '#ad5a42';
    c.fillStyle = '#ad5a42';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0,0,20,0,Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-6,10);
    c.bezierCurveTo(-16,5,-14,-6,-8,-12);
    c.lineTo(-3,-3);
    c.lineTo(8,-13);
    c.bezierCurveTo(12,-2,7,6,0,7);
    c.lineTo(-1,12);
    c.closePath();
    c.fill();
    c.restore();
  }
  c.restore();
}

function drawIslandEntry(host:WorldHostContext,c:CanvasRenderingContext2D,box:Rect,id:IslandId,paged=false):void {
  const story=ISLANDS[id], assets=host.brush.getAssets(), image=assets[islandArt[id].asset];
  const left=box.x+19, top=box.y+61, width=box.w-38;
  const lines=wrapChineseLines(c,story.storyText,width-8,16);
  const photoH=Math.min(164,box.h-(paged?224:180)-lines.length*24);
  c.fillStyle='#c4b399';c.fillRect(left+1,top+2,width,photoH+45);
  c.fillStyle='#fffae9';c.fillRect(left,top,width,photoH+45);
  if(image){
    const pw=width-10,scale=Math.max(pw/image.width,photoH/image.height);
    const sw=pw/scale,sh=photoH/scale;
    const focus=islandArt[id].note;
    c.drawImage(image,(image.width-sw)*focus[0],(image.height-sh)*focus[1],sw,sh,left+5,top+5,pw,photoH);
  }
  paintText(c,story.name,left+10,top+photoH+25,15,'#4c5a42','left',600);
  const x=left+width-28,y=top+photoH+10;
  const stamp=earnedIslandStamp(host,id);
  if(stamp){
    drawIslandStamp(host,c,id,x,y,1);
    paintText(c,stamp,x-23,top+photoH+25,13,'#4c6250','right');
  }
  const titleY=top+photoH+76;
  paintText(c,story.storyTitle,left+3,titleY,18,'#284d3a','left',700);
  lines.forEach((line,i)=>paintText(c,line,left+3,titleY+31+i*24,16,'#434537','left',400));
}

export function renderIslandShore(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, topInset: number,
  stage: {drawX:number;drawY:number;drawW:number;drawH:number},
  storyOpen: boolean, setStoryOpen: (open: boolean) => void, back: () => void, openActivity: () => void,
) {
  const visit = host.engine.state.world.islands?.active;
  if (!visit) { back(); return; }
  const info = ISLANDS[visit.islandId];
  const art = islandArt[visit.islandId];
  const pad = 14;
  const top = Math.max(14, topInset);
  const found = Number(visit.specialty) + Number(visit.fish) + Number(visit.story);
  if (storyOpen) {
    const box=host.drawModalSheet(c,w,h,440,'岛上见闻','island_story_close',()=>setStoryOpen(false));
    drawIslandEntry(host,c,box,visit.islandId);
    return;
  }
  const plaque={x:pad,y:top,w:Math.min(w-2*pad,215),h:60};
  host.brush.drawBadge(c,plaque,{materialIdx:6,tint:'#faf1de',tintAlpha:.96,edgeHex:'#987e58',radius:9,cutCorner:true});
  paintText(c,info.name,pad+10,top+19,16,'#2d4f3c','left',700);
  paintText(c,'已发现 '+found+' / 3',pad+10,top+42,13,'#68553e','left',550);
  const stamp=earnedIslandStamp(host,visit.islandId);
  const finds=[visit.specialty,visit.fish,visit.story];
  finds.forEach((got,i)=>{
    const x=plaque.x+plaque.w-96+i*30,y=top+16;
    c.save();c.setLineDash([2,2]);c.strokeStyle=got?'#698063':'#b2a182';c.strokeRect(x,y,27,28);c.restore();
    if(!got)return;
    if(i<2) printSpecimen(host,c,i===0?info.specialtyId:info.fishId,{x:x+2,y:y+2,w:23,h:24});
    else if(stamp)drawIslandStamp(host,c,visit.islandId,x+14,y+14,.53);
    else host.brush.drawPawStamp(c,x+14,y+14,.57);
  });
  type Find = 'specialty'|'fish'|'story';
  const spots: Array<{kind:Find;anchor:number[];label:string}> = [
    {kind:'specialty',anchor:visit.islandId==='island_coral'?[.70,.32]:art.crop,
      label:visit.islandId==='island_coral'?'摘蜜瓜':visit.islandId==='island_lotus'?'采莲蓬':'捞暖橘'},
    {kind:'fish',anchor:visit.islandId==='island_onsen'?[.48,.55]:art.fish,label:'水面鱼影'},
    {kind:'story',anchor:visit.islandId==='island_coral'?[.36,.51]:art.note,label:stamp?({island_coral:'看蟹钳印',island_lotus:'看荷叶印',island_onsen:'看湿爪印'}[visit.islandId]):visit.story?'重读见闻':'岛上见闻'},
  ];
  const occupied: Rect[]=[];
  for(const spot of spots){
    const width=spot.label.length*13+18,hh=66;
    const cx=Math.max(pad+width/2,Math.min(w-pad-width/2,stage.drawX+stage.drawW*spot.anchor[0]));
    const cy=stage.drawY+stage.drawH*spot.anchor[1];
    const x=cx-width/2;
    const low=top+70, high=h-71-hh;
    const base=Math.max(low,Math.min(high,cy-17));
    const y=[base,base+hh+5,base-hh-5,high,low].find(v=>v>=low && v<=high && occupied.every(r=>
      x+width+4<=r.x || r.x+r.w+4<=x || v+hh+4<=r.y || r.y+r.h+4<=v)) ?? base;
    occupied.push({x,y,w:width,h:hh});
    if(visit[spot.kind] && spot.kind!=='story')continue;
    const markY=y+17;
    if(spot.kind==='fish'){
      c.save();c.translate(cx,markY);c.rotate(-.18);
      c.fillStyle='rgba(33,78,75,.76)';c.beginPath();ovalArc(c,-1,0,8,3,0,0,Math.PI*2);
      c.moveTo(5,0);c.lineTo(12,-4);c.lineTo(12,4);c.closePath();c.fill();
      c.strokeStyle='rgba(254,248,218,.87)';c.lineWidth=1.5;c.beginPath();ovalArc(c,0,0,16,6,0,.3,5.5);c.stroke();c.restore();
    } else if(spot.kind==='story' && stamp){
      // 相同印面从岸边指向相纸，也留在回港后的见闻里。
      c.fillStyle='#fff0cc';c.beginPath();c.arc(cx,markY,15,0,Math.PI*2);c.fill();
      drawIslandStamp(host,c,visit.islandId,cx,markY,.60);
    } else {
      c.strokeStyle='#ffefd4';c.lineWidth=2;c.beginPath();c.arc(cx,markY,12,.16,2.92);c.stroke();
    }
    const labelY=y+36;
    host.brush.drawBadge(c,{x:x+1,y:labelY,w:width-2,h:24},{materialIdx:6,tint:'#fff1d6',tintAlpha:.96,edgeHex:'#9a8059',radius:5,cutCorner:true,shadow:false});
    const name=spot.label;
    paintText(c,name,cx,labelY+12,13,'#334d39','center',650);
    host.registerBtn({id:'island_'+spot.kind,label:name,rect:{x,y,w:width,h:hh},run:()=>{
      if (!visit[spot.kind]) {
        const r = host.engine.collectIslandFind(spot.kind);
        if (r.ok) host.save();
        if (r.message && spot.kind !== 'story') host.showToast(r.message);
      }
      if (spot.kind === 'story' && visit.story) setStoryOpen(true);
      return 'ripple';
    }});
  }
  const [activityId, activityLabel] = {
    island_onsen: ['island_orange_float','陪小橘漂暖橘'],
    island_lotus: ['island_frog_chorus','给蛙合唱接一拍'],
    island_coral: ['island_melon_knock','跟小螃蟹敲瓜'],
  }[visit.islandId];
  const half = (w - 2*pad - 8) / 2;
  host.drawBtn(c,activityId,activityLabel,{x:pad,y:h-62,w:half,h:46},
    'accent_green','day',()=>{openActivity(); return 'ripple';},13);
  host.drawBtn(c,'island_return','随船回晚风港',{x:pad+half+8,y:h-62,w:half,h:46},'secondary','day',()=>{
    const r = host.engine.leaveIsland();
    if (r.ok) { host.save(); back(); }
    if (r.message) host.showToast(r.message);
    return 'woodKnock';
  },13);
}
