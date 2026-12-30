import {arrange,bondSteps,cloth,corners,keeps,ready,relationNames,thresholds,weather,seasons,seasonsAt,
  favoriteSlot,familiar,partnerSlot,type bond} from '../core/yard.ts';
import {decorations,reached} from '../core/growth.ts';
import {catNames} from '../copy.ts';
import type {CatId} from '../core/types.ts';
import type {Progress} from '../platform/store.ts';
import type {Cast,Control} from './types.ts';
import {courtyardCat,courtyardInk,courtyardPanel,courtyardTitle} from './courtyard.ts';
import {text} from './paint.ts';
import {paintPrint} from './garden.ts';
import {garland,cushion,chase} from './daybook.ts';
import {temper,duet,tales,collections,titles,fitting} from '../core/daybook.ts';
import {air,littlePlay,ornament} from './patio-art.ts';
import {glint} from './room-life.ts';

type C=CanvasRenderingContext2D;
const {cream,gold}=courtyardInk;
export interface Patio{
  mode:number;index?:number;slot:number;style:number;lead:CatId;other?:CatId;
  at:number;line:string;pair?:ReturnType<typeof bond>;confirm:boolean;found:boolean;
}
type Pick={n:number;reason:string};
const plays=['追金蝶','牵线头','追金蝶','牵线头','接星光','接星光'];
export function patioScreen(c:C,art:Cast,p:Progress,v:Patio,day:string,hour:number,night:boolean,
  w:number,top:number,end:number,h:number,clock:number,buttons:Control[],review:Pick,season:Pick,photo?:string){
  const y=p.yard??{},n=reached(p.growth),task=y.task;
  const {mode,slot,style,lead,other,pair}=v,corner=corners[slot],sky=weather(day,y.season);
  const still=p.reducedMotion,time=still?0:clock,age=clock-v.at;
  const x=w/2,m=Math.max(11,x-200),span=w-m*2,third=(span+5)/3,foot=end-46;
  const cap=foot-175,base=cap-39,space=base-top-111,d=Math.min(space*.97,span*.66);
  const bg=art.garden;
  if(bg){
    const sx=bg.width/2;
    // Zoom in on the wood deck, preserving the original aspect ratio.
    const zoom=Math.max(w/(sx-2),base/(bg.height*.82)),sw=w/zoom,sh=(base+d*.14)/zoom;
    c.drawImage(bg,(night?sx:0)+(sx-sw)/2,bg.height*.85-sh,sw,sh,0,0,w,sh*zoom);
  }
  air(c,sky,hour,w,base,time);
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#101a30fb');shade.addColorStop((top+90)/h,'#181830a8');
  shade.addColorStop((top+128)/h,'#1b1a2700');shade.addColorStop((base-32)/h,'#13172100');
  shade.addColorStop((base+35)/h,'#161829f9');shade.addColorStop(1,'#0d1b2c');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  const put=(id:string,label:string,left:number,cy:number,width:number,on=false,plain=false,disabled=false)=>{
    if(!plain)courtyardPanel(c,{x:left,y:cy-19,w:width,h:38},on?'selected':disabled?'muted':'normal');
    text(c,label,left+width/2,cy,Math.min(15,(width-8)/label.length),disabled?'#ccbda9':on?gold:cream,'center',650);
    buttons.push({id,label,x:left,y:cy-22,w:width,h:44,pressed:on,disabled});
  };
  const line=(s:string,cy:number,color=cream)=>text(c,s,x,cy,Math.min(14,span/s.length),color,'center',650);
  const tab=(span+4)/4;
  for(const [i,title] of ['布置','伙伴','四季','相册'].entries()){
    put('patio-page:'+i,title,m+i*tab,top+23,tab-4,mode===i,mode!==i);
  }
  if(mode===3||mode===4){
    const index=v.index??0,album=mode===3,entry=y.prints?.[index],max=album?y.prints?.length??0:collections.length;
    const item=album?undefined:fitting(y,index,p.growth.tickets,p.owned);
    const name=album?'生活相册':collections[index];
    courtyardTitle(c,name,x,top+77,26,span-98);
    if(max>1){put('patio-prev','‹',m,top+76,44);put('patio-next','›',w-m-44,top+76,44);}
    const cy=(top+101+cap+62)/2,size=Math.min(span*.98,Math.max(100,(cap-top-45)*1.25));
    if(album){
      if(entry){
        c.save();c.translate(x-size/2,cy-size*.4);c.scale(size/400,size/400);
        c.fillStyle='#252037';c.fillRect(0,0,400,320);paintPrint(c,art,entry,p.owned,y);c.restore();
        if(!v.line||age>=1700){
          const missing=titles.findIndex((_,i)=>!y.prints?.some(p=>p.kind===i));
          if(missing>=0)line(missing<18?'下张线索 · 去'+corners[Math.floor(missing/3)][0]+corners[Math.floor(missing/3)][1]:
            ['邀请两只猫一起玩','让熟悉的伙伴一起玩','陪形影不离的猫一起玩','等八只猫都到家'][missing-18],cap+72);
        }
        line((index+1)+' / '+max+'    已收集 '+max+' / '+titles.length,cap+101);
        put('print-life',photo??'暂不支持导出',m,cap+149,span,true,false,!photo||!art.garden);
      }else{
        littlePlay(c,art,w,base,d,lead,undefined,0,0,time%6000,still,false);
        line('在花圃播种，明天收下第一张照片',cap+93);
      }
    }else if(item){
      const id=(index>=4&&index<12?index-4:lead) as CatId,feet=cap+38;
      const sz=Math.min(size*.69,(feet-top-100)*.87);
      if(index<4)garland(c,art,index,x,top+139,span*.94,time);
      if(index>=4&&index<12){
        cushion(c,id,x,feet,sz*1.27);
        courtyardCat(c,art,id,{x:x-sz*.5,y:feet-sz*.95,w:sz,h:sz});
      }else littlePlay(c,art,w,feet,sz,id,undefined,index>=12?1:0,0,time%3400,still,false);
      if(index>=12)chase(c,art,index-12,x,feet-.44*sz,sz,time);
      const label=index<4?'窗台和庭院':index<12?catNames[id]+'的窝':'摸摸首页的猫';
      line((index+1)+' / '+max+'    '+label+'    招募券 '+p.growth.tickets+' 张',cap+101);
      const action=item.equipped?'收起来':!item.cost?'换上':!item.canBuy?'还差 '+(item.cost-p.growth.tickets)+' 张券':(v.confirm?'确认用 ':'用 ')+item.cost+' 张券布置';
      put('patio-fit',action,m,cap+149,span,true,false,!item.canBuy);
    }
    if(v.line&&age<1700)line(v.line,cap+73,cream);
    put('patio-back','‹ 返回',m,foot+22,74,false,true);
    put('patio-link',album&&p.owned.length===8?'八猫新装  ›':'庭院布置',w-m-145,foot+22,145,false,true);
    return name+(album&&entry?' · '+titles[entry.kind]:'');
  }
  const a=mode===1?lead:task?.slot===slot&&!mode?task.cat:lead;
  const friend=mode===1?other:!mode&&slot===3?(task?.slot===slot?task.mate:v.found?y.last?.mate:other):undefined;
  const label=mode===1?catNames[lead]+(other!==undefined?'和'+catNames[other]:'等伙伴'):mode===2?sky.label:corner[0];
  courtyardTitle(c,label,x,top+77,28,span-96);
  if(mode===0){
    put('patio-prev','‹',m,top+76,44);put('patio-next','›',w-m-44,top+76,44);
  }
  const returned=!mode&&v.found&&y.last?.slot===slot;
  const showPair=mode===1&&!!pair;
  const focus=mode===2?[0,2,5,4][sky.season]:showPair?[1,1,0,3][pair.tier]:slot;
  const set=mode===0&&cloth(y,slot)===style;
  const otherStyle=set&&!returned?cloth(y,partnerSlot(slot)):-1;
  const equipped=!mode&&!returned?y.toy:undefined;
  const toy=equipped!==undefined&&age<2800;
  const animated=(equipped!==undefined&&otherStyle>=0&&!toy?age-2800:age)%8800;
  if(y.theme!==undefined)garland(c,art,y.theme,x,top+138,span,time);
  if(y.bed===a&&!showPair&&slot!==3)cushion(c,a,x-d*.18,base,d*.82);
  littlePlay(c,art,w,base,d,a,friend,focus,mode===0?style:0,animated,still,returned,showPair?pair.tier:undefined,
    (y.lastPrint??0)%3,toy?-1:otherStyle);
  if(toy)chase(c,art,equipped,x,base-d*.5,d,still?1000:age);
  const pet=mode===1?'和伙伴玩':otherStyle>=0&&!toy?'陪'+catNames[a]+plays[slot]:'逗逗'+catNames[a];
  if(!mode||showPair)buttons.push({id:'patio-pet',label:pet,x:m,y:top+101,w:span,h:base-top-92});
  if(mode===0){
    const t=arrange(p.growth,p.owned,y,slot,style);
    const next=thresholds.findIndex(k=>k>n);
    const hint=next<0?'六个庭院心愿都实现了':keeps[next]+'  '+n+' / '+thresholds[next]+' 关';
    const msg=returned?catNames[a]+' · '+(tales[y.lastPrint??-1]??corner[4]):
      task?.slot===slot?catNames[a]+' · '+corner[2]+'，明天来看看':y.seed?.slot===slot?catNames[y.seed.cat]+' · '+corner[2]+'，明天来看看':hint;
    line(age<2300&&v.line||msg,cap);
    for(let i=0;i<3;i++){
      const left=m+third*i,b={x:left,y:cap+18,w:third-5,h:73},cx=left+b.w/2;
      courtyardPanel(c,b,i===style?'selected':'normal');
      c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
      ornament(c,art,slot,i,cx,b.y+24,36,0);c.restore();
      const id=corner[5][i],name=decorations[id]??'纸船';
      const placed=cloth(y,slot)===i;
      if(placed)glint(c,b.x+13,b.y+13,5);
      text(c,name,cx,b.y+56,13,i===style?gold:cream,'center',650);
      buttons.push({...b,id:'patio-style:'+i,label:name+(placed?'，已摆好':'，试摆'),pressed:i===style});
    }
    const mood=familiar(y,a)===slot?catNames[a]+'记得这里':favoriteSlot(a)===slot?catNames[a]+'偏爱这里':'已摆好';
    const nextSpot=cloth(y,partnerSlot(slot))<0?'再布置'+corners[partnerSlot(slot)][0]+'能'+plays[slot]:
      returned||y.toy!==undefined?'点猫咪陪它玩':'点猫咪一起'+plays[slot];
    line(t.blocked||(t.cost?'招募券 '+p.growth.tickets+' 张 · 精制用 4 张，永久保留':
      set?mood+' · '+nextSpot:'第 '+(slot+1)+' / 6 处 · 换摆件可随时换回来'),cap+111,gold);
    const action=task?ready(y,day)?'看'+corners[task.slot][0]+'的变化':task.slot===slot?'明天再来看':'去'+corners[task.slot][0]:
      slot===3&&friend!==undefined?'邀它们一起睡':corner[1];
    const cost=t.cost?v.confirm?'确认用 4 张券':'精制并摆上':'摆在这里';
    put('patio-place',set?'收起来':cost,m,cap+149,span*.462,v.confirm,false,!!t.blocked);
    put('patio-task',action,m+span*.48,cap+149,span*.52,true,false,task?.slot===slot&&!ready(y,day));
  }else if(mode===1){
    const lv=pair?.tier??0;
    line(age<2400&&v.line||(!pair?'第 20 关，花花会来找小橘':relationNames[lv]+'  ·  '+(lv===3?'双猫窝已铺好':pair.score+' / '+bondSteps[lv+1]+'  '+relationNames[lv+1])),cap);
    put('patio-left',catNames[lead]+'  ›',m,cap+40,span*.47,false,false,p.owned.length<2);
    put('patio-right',other===undefined?'等伙伴':catNames[other]+'  ›',m+span*.53,cap+40,span*.47,false,false,p.owned.length<3);
    if(pair){
      line('同关 '+pair.boards+'   ·   共同回忆 '+pair.common+'   ·   相伴 '+pair.days+' 天',cap+83,gold);
      line((age<4800&&lv>0&&lv<3&&other!==undefined&&duet(lead,other))||['碰碰鼻尖，明天也可以来玩','一起传毛线球','追金蝶 · 可以拍双猫照了','挤进同一个窝，做同一个梦'][lv],cap+111);
      put('patio-play','一起玩',m,cap+149,span*.47,true);
      put('patio-photo',photo&&lv>=2?'双猫合影':'好朋友可合影',m+span*.5,cap+149,span*.5,false,false,!photo||lv<2);
    }else line(catNames[lead]+temper[lead],cap+99,gold);
  }else{
    line(age<2500&&v.line||['花落的时候，去追一只金蝶','风过檐下，萤火点亮小路','小船停在桂花落下的地方','窗下有一串小小的爪印'][sky.season],cap);
    for(const [i,name] of ['当季',...seasons].entries()){
      const locked=i>0&&n<seasonsAt[i-1];
      put('season:'+i,locked?seasonsAt[i-1]+'关':name,m+span*i/5,cap+42,span/5-3,(y.season??-1)===i-1,false,locked);
    }
    put('patio-season',sky.label.slice(0,2)+'  ·  第 '+season.n+' 关  '+season.reason,m,cap+95,span,true);
    put('patio-review','再玩一盘  ·  第 '+review.n+' 关  '+review.reason,m,cap+149,span);
  }
  put('patio-back','‹ 返回',m,foot+22,74,false,true);
  const trail=mode===2?p.owned.length===8?'八猫新装  ›':'庭院布置':mode===1?'一起去小憩角':task&&task.slot!==slot?'去看'+corners[task.slot][0]:'下一处  ›';
  put('patio-link',trail,w-m-145,foot+22,145,false,true);
  return label;
}
