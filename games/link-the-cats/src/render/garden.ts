import type {CatId} from '../core/types.ts';
import {catNames,sceneNames} from '../copy.ts';
import type {Cast,Control,Rect} from './types.ts';
import {courtyardCat,courtyardInk,courtyardPanel,courtyardTitle,coverText} from './courtyard.ts';
import {reunionPose,applyPose} from './reunion.ts';
import {actionCat} from './cat-acting.ts';
import {blink} from './eyelids.ts';
import {glint,halo} from './room-life.ts';
import {contact} from './room-air.ts';
import {paintLevelProp} from './room-decor.ts';
import {text} from './paint.ts';
import {paw} from './match-feel.ts';
import {chase,seasons,stringPins,type GardenFrame,type GardenLife} from './garden-life.ts';
import {habits,littleHabit} from './garden-company.ts';
import {air,placed,littlePlay,tracer} from './patio-art.ts';
import {garland,cushion,chase as toyChase} from './daybook.ts';
import {titles} from '../core/daybook.ts';
import {cloth,weather,playSlot,familiar,type Yard,type Print} from '../core/yard.ts';
export {createGardenLife} from './garden-life.ts';

type C=CanvasRenderingContext2D;
const {cream,gold}=courtyardInk;
const cornerPlays=['追着金蝶跑到窗边','拉着线头钻到窝边','跟着金蝶闻到了花香','从窝边扯出一根线','把一颗星送到了月洞门','朝着檐下的星光伸了伸爪'];
const windows=[[.461,.455],[.647,.455],[.838,.455],[.452,.309],[.64,.309],[.838,.309]];
export const doorAt=(index:number)=>index*12;
const opens=[20,72,140,300,500,600,700,800,900,1000];
const changes=['花花来作伴','六间猫屋布置齐了','庭院合影','花架与软垫','点亮星夜','紫藤花雨','月洞门迎客','门前挂灯','流星划过','千关纪念照'];
export function gardenNote(n:number){
  const i=opens.findIndex(k=>k>n);
  return i<0?'走过千关，今晚一起看星星':opens[i]+' 关 · '+changes[i];
}
function scene(c:C,art:Cast,night:boolean,x:number,y:number,w:number,h:number,photo=false){
  const bg=art.garden;
  if(!bg)return;
  const half=bg.width/2;
  c.drawImage(bg,night?half+1:1,photo?bg.height*.315:0,half-2,photo?bg.height*.4:bg.height,x,y,w,h);
}
function family(c:C,art:Cast,cats:readonly CatId[],w:number,feet:number,scale:number,
                time:number,reduced:boolean,selected:CatId|undefined,age:number,buttons?:Control[],event?:GardenFrame,follow=Infinity){
  const perRow=cats.length>4?Math.ceil(cats.length/2):cats.length;
  const d=Math.min(scale,w*.95/perRow),two=cats.length>4;
  cats.forEach((id,i)=>{
    const rear=two&&i<perRow,j=i%perRow,count=two&&!rear?cats.length-perRow:perRow;
    const t=event?.t??1;
    const nap=event?.rest&&t<1?Math.sin(Math.PI*t)**2:0;
    const habit=event?.routine;
    const bond=event?.bond??0;
    const nearby=!reduced&&habit!==undefined&&bond===2?Math.sin(t*Math.PI)**2:0;
    const cx=w/2+(j-(count-1)/2)*d*(count<=2?.87-nap*bond*.11-nearby*.115:1);
    const floor=feet-(rear?d*.79:0);
    const size=d*(rear?.96:1.05);
    const box={x:cx-size/2,y:floor-size+size*(id?.095:0),w:size,h:size};
    contact(c,cx,floor-3,size*.38,size*.065);
    c.save();
    if(cx>w*.52&&id!==4){c.translate(cx*2,0);c.scale(-1,1);}
    const active=id===selected&&age<1340;
    const hello=follow<2350&&i===0?reunionPose(id,follow+390,time,reduced):undefined;
    if(hello)applyPose(c,hello,cx,floor,size);
    const catchAt=habit!==undefined?id===habit?(t-.12)/.42:bond?(t-.55)/.34:-1:
      event&&!event.rest&&t<1?(t-(i?.57:.26))/.28:-1;
    if(nap){
      c.translate(cx,floor);c.rotate(.072*nap);c.translate(-cx,-floor);
    }
    if(hello||reduced||!actionCat(c,art,id,box,active?age/1340:catchAt,false))
      courtyardCat(c,art,id,box,hello?.lid??(reduced?0:Math.max(blink(id,time+id*830),Math.min(1,nap*1.4))));
    c.restore();
    if(!event&&selected===id)littleHabit(c,id,cx,floor,d,age,cx>w*.52,reduced);
    if(active||reduced&&event?.pin!==undefined){glint(c,cx-size*.28,floor-size*.73,4);glint(c,cx+size*.29,floor-size*.84,3);}
    buttons?.push({id:'yard-cat:'+id,label:'摸摸'+catNames[id],x:cx-d*.4,y:floor-d*.72,w:d*.8,h:d*.72});
  });
}
export function gardenPhoto(c:C,art:Cast,n:number,cats:readonly CatId[],night:boolean,names?:string,relation?:string){
  scene(c,art,night,0,0,400,320,true);
  const shade=c.createLinearGradient(0,0,0,320);
  shade.addColorStop(0,'#11172de8');shade.addColorStop(.29,'#19182800');shade.addColorStop(.8,'#19182800');shade.addColorStop(1,'#111323ee');
  c.fillStyle=shade;c.fillRect(0,0,400,320);
  courtyardTitle(c,names??(n>=1000?'千关相伴':'猫咪庭院'),200,34,27);
  family(c,art,cats,400,269,cats.length>4?107:154,0,true,undefined,0);
  text(c,'连个喵喵   ·   '+(relation??'一起走过 '+n+' 关'),200,291,14,cream,'center',700);
  c.strokeStyle='#f5d795';c.lineWidth=1;c.strokeRect(8,8,384,304);
  for(const x of [8,392])for(const y of [8,312])glint(c,x,y,5);
}
export function gardenScene(c:C,art:Cast,n:number,all:readonly CatId[],hero:CatId,night:boolean,group:boolean,
  selected:CatId|undefined,age:number,clock:number,reduced:boolean,w:number,h:number,top:number,bottom:number,
  buttons:Control[],notice:string,life:GardenLife,yard:Yard,day:string,hour:number,follow=Infinity){
  const world=Math.min(w,h*.60),x=(w-world)/2;
  if(art.garden){
    c.fillStyle='#101928';c.fillRect(0,0,w,h);
    // The windows stay registered to the artwork on tall and short screens.
    scene(c,art,night,x,0,world,h);
  }
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#111c2de8');shade.addColorStop(.21,'#111c2d00');
  shade.addColorStop(.76,'#100d1800');shade.addColorStop(.91,'#101426e6');shade.addColorStop(1,'#101523');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  const time=reduced?0:clock;
  const sky=weather(day,yard.season);
  air(c,sky,hour,w,h,time);
  if(!group&&yard.theme!==undefined)garland(c,art,yard.theme,w/2,h*.17,world,time);
  const others=life.friends(hero,all);
  const cats=group?all:[hero,...others.slice(0,1)];
  const activity=group||!art.garden?undefined:life.frame(clock,age,reduced,night,cats,selected);
  const pet=selected!==undefined&&age<2500;
  const memory=pet?life.story(selected,group||!cats.includes(selected)?undefined:cats[0]===selected?cats[1]:cats[0]):undefined;
  if(art.garden){
    const other=others.length>1&&activity?others[1+activity.seed%(others.length-1)]:undefined;
    seasons(c,art,n,x,world,h,time,night,other,selected,age,buttons);
  }
  courtyardTitle(c,n>=1000?'千关相伴':'猫咪庭院',w/2,top+31,Math.min(w*.087,36));
  function tag(id:string,label:string,r:Rect){
    courtyardPanel(c,{...r,y:r.y+6,h:32},'tool');
    text(c,label,r.x+r.w/2,r.y+22,13,cream,'center',650);
    buttons.push({...r,id,label});
  }
  if(n>=500)tag('yard-light',night?'看夕阳':'赏星夜',{x:w-77,y:top+9,w:71,h:44});
  if(!art.garden)tag('yard-retry','重载庭院',{x:5,y:top+9,w:74,h:44});
  const r=Math.max(44,world*.149);
  for(const [i,[u,v]] of windows.entries()){
    const cx=x+world*u,cy=h*v,locked=n<doorAt(i);
    if(locked){
      c.fillStyle='#161e30b8';c.fillRect(cx-world*.056,cy-h*.03,world*.112,h*.06);
      text(c,doorAt(i)+'关',cx,cy+1,11,'#f2dbb8');
    }else{
      halo(c,cx,cy,world*.086,'#ffca68');
      if(memory?.room===i){
        halo(c,cx,cy,r*.82,'#ffe089');
        c.beginPath();c.arc(cx,cy,17+(reduced?0:2*Math.sin(age/178)),0,2*Math.PI);
        c.strokeStyle='#fff2b0';c.lineWidth=2;c.stroke();
        for(const sign of [-1,1])glint(c,cx+sign*15,cy-10,4);
      }
      glint(c,cx+world*.046,cy-h*.021,4+Math.sin(time/620+i));
      c.fillStyle='#43201bb3';c.beginPath();c.arc(cx,cy,12,0,2*Math.PI);c.fill();
      paw(c,cx,cy,8,true);
    }
    const label=locked?sceneNames[i]+'，过第'+doorAt(i)+'关开放':
      pet&&memory?.room===i?'带'+catNames[selected]+'去'+sceneNames[i]:sceneNames[i];
    buttons.push({id:'yard-door:'+i,label,x:cx-r/2,y:cy-r/2,w:r,h:r});
  }
  const foot=h-bottom-50;
  // The embroidered edge extends below the cats' paws. Leave the caption on dark wood.
  const hem=!group&&n>=300&&art.gardenProps?Math.max(54,30+world*.135):54;
  const floor=Math.min(h*.795,foot-hem);
  if(n>=300&&art.gardenProps){
    const rack=world*.275,mat=world*.94,props=art.gardenProps;
    const pos=h*.597-rack*.77;
    if(cloth(yard,0)<0){
      contact(c,x+.105*world,pos+rack*.73,rack*.46,4);
      c.drawImage(props,65,232,510,408,x-.04*world,pos,rack,rack*.8);
    }
    if(cloth(yard,3)<0)paintLevelProp(c,art,0,1,x+world*.929,h*.555,world*.19);
    if(!group){
      contact(c,w/2,floor+3,mat*.48,mat*.105);
      c.drawImage(props,0,32,640,194,w/2-mat/2,floor-mat*.16,mat,mat*194/640);
    }
  }
  if(n>=72){
    // 完成六间猫屋后，萤火从月洞门飞回。千关后再点亮金星。
    for(let i=0;i<9;i++){
      const u=(i*.619+time/14900)%1;
      const xx=x+world*(.05+.21*u+.035*Math.sin(i*3+time/900));
      const yy=h*(.51-.27*u+.019*Math.cos(i+time/670));
      c.save();c.globalAlpha=.84*Math.sin(u*Math.PI);
      halo(c,xx,yy,7);glint(c,xx,yy,2.4);c.restore();
    }
  }
  if(n>=1000){
    for(let i=0;i<11;i++){
      const a=(i+.5)/11;
      if(activity?.pins.length&&a>.2&&a<.8)continue;
      glint(c,x+world*a,h*(.18+.043*Math.sin(Math.PI*a))+(reduced?0:4*Math.sin(i+time/800)),3+i%3);
    }
  }
  if(activity){
    stringPins(c,activity,x,world,h,top,time,buttons);
    if(activity.more)tag('yard-charm-next','换一串',{x:6,y:top+9,w:71,h:44});
  }
  // Keep the group inside the painted floor even in a widescreen preview.
  const columns=cats.length>4?Math.ceil(cats.length/2):cats.length;
  const space=floor-(h*.455+r/2);
  const size=Math.min(world*(cats.length===1?.62:.457),world*.95/columns,space/(cats.length>4?1.78:1));
  family(c,art,cats,w,floor,size,time,reduced,selected,age,buttons,activity,follow);
  const actor=activity?.routine;
  const from=actor===undefined||notice||memory||pet&&yard.toy!==undefined?-1:playSlot(yard,actor);
  if(activity&&from<0){
    c.save();c.translate(w/2,0);
    chase(c,activity,world,h,floor,size,cats.length);
    c.restore();
  }
  if(!group&&yard.bed!==undefined)cushion(c,yard.bed,x+world*.8,floor+world*.049,world*.234);
  if(!group&&yard.toy!==undefined&&pet)toyChase(c,art,yard.toy,w/2,floor-world*.35,world*.62,reduced?1100:age);
  if(!group&&yard.styles)placed(c,art,yard,x,world,h,floor,.5-.5*Math.cos(time/710),buttons,from,activity?.t);
  const together=from>=0&&actor!==undefined?catNames[actor]+(familiar(yard,actor)===from?'又':'')+cornerPlays[from]:'';
  const caption=notice||together||(pet?memory?.line??catNames[selected]+habits[selected]:
    group?'点点猫咪，换个姿势':!art.garden?'庭院画卷还没铺好':activity?.line||(clock<4200?'点亮着的窗，去猫屋坐坐':gardenNote(n)));
  c.save();c.shadowColor='#0d1427';c.shadowBlur=5;
  text(c,caption,w/2,foot-19,14,cream,'center',700);c.restore();
  if(n>=140)tag('yard-pose',group?'散开玩':n>=1000?'千关合影':'一起合影',{x:w*.34,y:foot,w:w*.32,h:44});
  if(!group)tag('patio',yard.task&&day>yard.task.when?'有新变化':'布置小院',{x:w*.68,y:foot,w:w*.30,h:44});
  if(n<140)text(c,sky.label,w*.5,foot+22,12,gold);
  const back={id:'yard-back',label:'回猫屋',x:6,y:foot,w:w*.31,h:44};
  coverText(c,'‹ 回猫屋',back.x+back.w/2,foot+22,16);buttons.push(back);
}

export function paintPrint(c:C,art:Cast,p:Print,owned:CatId[],y:Yard){
  const night=p.kind>=20||p.slot===4||p.kind===17;
  if(p.kind===21){
    gardenPhoto(c,art,1000,owned,night,titles[21],p.when);return;
  }
  const bg=art.garden;
  if(bg)c.drawImage(bg,night?bg.width/2+1:1,bg.height*.315,bg.width/2-2,bg.height*.4,0,0,400,320);
  air(c,weather(p.when,p.sky),night?20:15,400,305,1450);
  const shade=c.createLinearGradient(0,0,0,320);
  shade.addColorStop(0,'#0f142ce2');shade.addColorStop(.34,'#1619300a');
  shade.addColorStop(.76,'#28152716');shade.addColorStop(1,'#1b101edb');
  c.fillStyle=shade;c.fillRect(0,0,400,320);
  if(y.theme!==undefined)garland(c,art,y.theme,200,79,370,950);
  if(p.kind===20)tracer(c,182,93,92,1);
  littlePlay(c,art,400,256,p.mate===undefined?172:219,p.cat,p.mate,p.slot,p.style??0,
    p.slot===3?2600:1460,false,true,p.kind===19?1:p.kind===18?0:undefined,p.kind%3);
  courtyardTitle(c,titles[p.kind],200,38,25);
  const cats=catNames[p.cat]+(p.mate!==undefined?'和'+catNames[p.mate]:'');
  text(c,'连个喵喵  ·  '+cats+'  ·  '+p.when,200,293,14,courtyardInk.cream,'center',650);
  c.strokeStyle='#f5d795';c.lineWidth=1.4;c.strokeRect(8,8,384,304);
  for(const x of [8,392])for(const y of [8,312])glint(c,x,y,4);
}
