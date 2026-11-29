import { ITEMS_CATALOG } from '../content/open-world.ts';
import { roamGiftItem, ROAM_TOWNS, type RoamCard } from '../core/roaming.ts';
import { printSpecimen } from './fieldwork.ts';
import type { WorldHostContext } from './screens-world.ts';
import type { RoamFavor } from './roaming.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

export function renderRiverParcel(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,card:RoamCard,favor:RoamFavor,close:()=>void,chat:()=>void){
  const box=host.drawModalSheet(c,w,h,Math.min(h-20,525),'阿噗的渡口木箱','roam_close_promise',close);
  const left=box.x+13, inner=box.w-26, top=box.y+61, bottom=box.y+box.h-58;
  const photoH=box.h-280,art=host.townArt('riverbend');
  if(art){
    const sw=art.width*.83, sh=Math.min(art.height,sw*photoH/inner);
    c.drawImage(art,art.width-sw,(art.height-sh)*.68,sw,sh,left,top,inner,photoH);
  }
  const size=Math.min(inner*.43,145),cx=left+inner*.30,cy=top+photoH*.66;
  const open=card.claimed?(favor.openedAt===undefined||host.engine.state.settings.reducedMotion?1:Math.min(1,Math.max(0,(host.sceneClock-favor.openedAt)/.36))):0;
  c.save();c.translate(cx,cy);c.rotate(-.045);c.scale(size/120,size/120);
  c.save();c.scale(1,.18);c.fillStyle='rgba(53,36,24,.26)';c.beginPath();c.arc(2,170,61,0,Math.PI*2);c.fill();c.restore();
  c.fillStyle='#825837';c.fillRect(-56,-18,112,46);
  c.fillStyle='#4b3929';c.fillRect(-52,-15,104,33);
  if(open>0){
    c.fillStyle='#a69570';c.fillRect(-49,-13,98,27);
    c.save();c.globalCompositeOperation='multiply';
    printSpecimen(host,c,roamGiftItem(card),{x:-44,y:-24,w:88,h:53});c.restore();
  }
  c.fillStyle='#ab8356';c.fillRect(-56,16,112,17);
  c.fillStyle='#735537';c.fillRect(-56,28,112,2);
  for(const x of [-48,42]){c.fillStyle='#785b3b';c.fillRect(x,16,6,17);}
  // 箱盖绕远侧的铰边掀开，露出的箱口与虾始终留在原处。
  c.save();c.translate(0,-18);c.scale(1,Math.cos(open*Math.PI*.84));
  c.fillStyle='#c49c6d';c.fillRect(-58,-1,116,37);
  const grain=host.brush.getMaterialPattern(c,0);
  if(grain){c.save();c.globalAlpha=.28;c.fillStyle=grain;c.fillRect(-58,-1,116,37);c.restore();}
  for(let i=0;i<7;i++){
    c.strokeStyle=i%2?'#b18a5d':'#bc986b';c.lineWidth=.7;c.beginPath();
    c.moveTo(-55,3+i*4.6);c.bezierCurveTo(-12,i*4.6,8,8+i*4.6,54,2+i*4.6);c.stroke();
  }
  for(const y of [7,17,29]){c.fillStyle='#9a744f';c.fillRect(-56,y,112,1);}
  for(const x of [-49,42]){c.fillStyle='#896744';c.fillRect(x,0,7,36);}
  c.strokeStyle='#53644d';c.lineWidth=3;c.beginPath();
  c.moveTo(-10,0);c.lineTo(-9,34);c.moveTo(-9,17);c.bezierCurveTo(-35,1,-30,27,-9,17);
  c.bezierCurveTo(14,0,14,30,-9,17);c.lineTo(1,27);c.stroke();c.restore();c.restore();
  const qty=card.food?2:1, name=ITEMS_CATALOG[roamGiftItem(card)].name;
  const quote=card.claimed?(card.parcelQty?'袋子装不下的，我替你留在箱里。':'小橘打的绳结还在盖上。下次经过渡口，再来坐坐。'):ROAM_TOWNS.riverbend.welcome;
  paintText(c,card.claimed?name+' ×'+qty:'小橘打的结',left+2,top+photoH+23,19,'#34503d','left',700);
  wrapChineseLines(c,quote,inner-6,16).forEach((line,i)=>paintText(c,line,left+2,top+photoH+54+i*22,16,'#504435','left'));
  const take=()=>{
    const first=!card.claimed;
    const message=host.engine.collectRoamGift(card.id,'npc_otter');
    if(first && card.claimed)favor.openedAt=host.sceneClock;
    host.save();if(message)host.showToast(message);return 'stampChord' as const;
  };
  const rect={x:left,y:bottom-51,w:inner,h:44};
  if(!card.claimed || card.parcelQty){
    const label=card.claimed?'取回暂存的物产':'掀开木箱';
    host.registerBtn({id:'roam_lift_lid',label,rect:{x:cx-size/2,y:cy-size*.26,w:size,h:Math.max(44,size*.55)},run:take});
    host.drawBtn(c,'roam_claim_gift',label,rect,'primary','day',take,16);
  }
  if(card.claimed){
    const half=(inner-8)/2;
    host.drawBtn(c,'roam_optional_game','帮阿噗装船',{x:left,y:bottom,w:half,h:44},'accent_green','day',()=>{host.openMinigameFromNpc('riverbend_boat');return 'woodKnock';},16);
    host.drawBtn(c,'roam_chat','坐下聊聊',{x:left+half+8,y:bottom,w:half,h:44},'ghost','day',()=>{chat();return 'paperTap';},16);
  }else{
    host.drawBtn(c,'roam_chat','和阿噗聊聊',{x:left,y:bottom,w:inner,h:44},'ghost','day',()=>{chat();return 'paperTap';},16);
  }
}
