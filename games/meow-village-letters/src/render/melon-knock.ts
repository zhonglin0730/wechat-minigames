import type { MelonKnockState, MelonTone } from '../core/melon-knock.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, roundPillPath } from './ui-primitives.ts';

type Point = {x:number; y:number};
type MelonActions = {back():void; guide():void; knock(index:0|1|2):void; pick():void; again():void};
const calls: Record<MelonTone,string> = {green:'嗒',ripe:'咚——',soft:'噗'};
const durations: Record<MelonTone,number> = {green:.25,ripe:.78,soft:.34};
const TAU=Math.PI*2;

function oval(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number) {
  c.beginPath(); c.save(); c.translate(x,y); c.scale(rx,ry); c.arc(0,0,1,0,TAU); c.restore();
}

function dot(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,paint:string|CanvasGradient) {
  oval(c,x,y,rx,ry); c.fillStyle=paint; c.fill();
}

function tag(c:CanvasRenderingContext2D,word:string,x:number,y:number,width:number,light=false) {
  roundPillPath(c,{x:x-width/2,y:y-12,w:width,h:24},10);
  c.fillStyle=light?'#ffedc5':'rgba(65,55,39,.90)'; c.fill();
  paintText(c,word,x,y,13,light?'#68402c':'#fff1cc','center',650);
}

function melon(c:CanvasRenderingContext2D,pt:Point,r:number,pressure:number,photo?:HTMLImageElement) {
  c.save(); c.translate(pt.x,pt.y);
  dot(c,2,r*.80,r*.88,r*.28,'rgba(63,49,32,.33)');
  c.translate(0,pressure*r*.08); c.scale(1+pressure*.06,1-pressure*.10);
  if (photo) {
    // 取自瓜棚门口正面的小瓜，保留真实的绒皮、瓜棱和侧光。
    c.save(); oval(c,0,0,r,r*1.02); c.clip();
    const sx=photo.width/400,sy=photo.height/600;
    c.drawImage(photo,266.1*sx,176.2*sy,34.5*sx,34.2*sy,-r,-r*1.02,2*r,2.04*r);
    c.restore();
  } else {
    const shade=c.createLinearGradient(-r,-r,r,r);
    shade.addColorStop(0,'#f7e7a5'); shade.addColorStop(1,'#a5a05a');
    dot(c,0,0,r,r*1.02,shade);
    c.strokeStyle='#93915a'; c.lineWidth=1.7;
    for (const side of [-1,1]) {
      c.beginPath(); c.moveTo(0,-r); c.bezierCurveTo(side*r*.8,-r*.6,side*r*.7,r*.55,side*r*.15,r*.95); c.stroke();
    }
  }
  c.beginPath(); c.moveTo(-r*.03,-r*.91); c.quadraticCurveTo(-r*.10,-r*1.15,r*.16,-r*1.23);
  c.lineCap='round'; c.lineWidth=r*.105; c.strokeStyle='#797944'; c.stroke(); c.restore();
}

function cutMelon(c:CanvasRenderingContext2D,pt:Point,r:number,photo?:HTMLImageElement) {
  // 半颗瓜斜靠在木板上，切口右方和下方露出原画瓜皮与阴影。
  melon(c,pt,r*.95,0,photo);
  c.save(); c.translate(pt.x-r*.12,pt.y-r*.07); c.rotate(.35); c.scale(r,r);
  dot(c,.02,.04,.77,.94,'#90915b');
  dot(c,0,0,.76,.94,'#c0cf91');
  dot(c,0,-.01,.71,.90,'#ececc1');
  const flesh=c.createLinearGradient(-.65,-.7,.6,.8);
  flesh.addColorStop(0,'#ffe4a6'); flesh.addColorStop(.55,'#efb876'); flesh.addColorStop(1,'#f4ce92');
  dot(c,0,-.015,.64,.83,flesh);
  c.beginPath(); c.moveTo(-.03,-.65);
  c.bezierCurveTo(-.45,-.28,-.31,.32,.04,.64);
  c.bezierCurveTo(.36,.29,.33,-.28,-.03,-.65);
  c.fillStyle='#daac70'; c.fill();
  c.beginPath(); c.moveTo(-.035,-.58);
  c.bezierCurveTo(-.35,-.20,-.23,.37,.05,.57);
  c.bezierCurveTo(.23,.23,.25,-.21,-.035,-.58);
  c.fillStyle='#f1d398'; c.fill();
  for (const side of [-1,1]) {
    for (let i=0;i<5;i++) {
      const y=-.36+i*.17+(side===1?.045:0);
      const x=side*(.07+.07*Math.cos(y*3));
      c.save(); c.translate(x,y); c.rotate(side*.45);
      c.beginPath(); c.moveTo(0,-.10); c.quadraticCurveTo(-.085,.04,-.015,.085);
      c.quadraticCurveTo(.075,.09,0,-.10); c.fillStyle='#fff0c1'; c.fill();
      c.lineWidth=.013; c.strokeStyle='#ae814e'; c.stroke(); c.restore();
    }
  }
  c.restore();
}

function crab(c:CanvasRenderingContext2D,pt:Point,size:number,strike:number) {
  c.save(); c.translate(pt.x,pt.y); c.scale(size,size);
  dot(c,0,5,22,5,'rgba(88,60,34,.25)');
  c.lineCap='round'; c.lineJoin='round';
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      c.beginPath(); c.moveTo(side*11,-2+i*2);
      c.lineTo(side*(19+i*1.8),i*3-3); c.lineTo(side*(24+i),i*3+1);
      c.strokeStyle='#9b583b'; c.lineWidth=2.6; c.stroke();
    }
  }
  const shell=c.createLinearGradient(-8,-14,10,5);
  shell.addColorStop(0,'#f1b281'); shell.addColorStop(.49,'#db845b'); shell.addColorStop(1,'#a45b42');
  dot(c,0,-3,16,10,shell);
  for (const x of [-6,5]) {
    dot(c,x,-12,3.1,4.2,'#d28960'); dot(c,x+.5,-13,1.7,2.2,'#523b2f'); dot(c,x+.9,-14,.65,.65,'#fff1cd');
  }
  for (const [x,y] of [[-9,-6],[-3,-8],[1,-7],[7,-6],[10,-3],[-5,-3]]) {
    dot(c,x,y,1,.62,'#f2c397');
  }
  for (const side of [-1,1]) {
    c.save(); c.translate(side*13,-5); c.scale(side,1);
    c.rotate(side===1?-.77+strike*.98:-.45);
    c.beginPath(); c.moveTo(0,1); c.quadraticCurveTo(7,-2,10,-5); c.strokeStyle='#bb6f4b'; c.lineWidth=4; c.stroke();
    dot(c,12,-5,5.7,4.7,'#e79a6d');
    c.beginPath(); c.moveTo(12,-7); c.quadraticCurveTo(16,-15,21,-11); c.lineTo(17,-6);
    c.lineTo(22,-7); c.quadraticCurveTo(20,0,13,-2); c.closePath(); c.fillStyle='#d98155'; c.fill();
    c.restore();
  }
  c.restore();
}

function resonance(c:CanvasRenderingContext2D,pt:Point,r:number,tone:MelonTone,age:number|null,reduced:boolean,keepTrace:boolean,
  sides:readonly number[]=[-1,1]) {
  const t=age===null ? 1 : Math.min(1,age/durations[tone]);
  if(t===1 && !keepTrace)return;
  const count=tone==='ripe'?3:tone==='green'?2:1;
  const length=tone==='ripe'?.80:tone==='green'?.31:.51;
  const tail=keepTrace ? .48 : 0;
  // 敲下时向外振动，余韵落回瓜皮旁，窄木板上的三组淡痕各自留白。
  const travel=reduced ? 1 : 7*(keepTrace ? Math.sin(Math.PI*t) : t);
  c.save(); c.translate(pt.x,pt.y);
  c.globalAlpha=tail+(1-tail)*(reduced ? Number(t<1) : Math.min(1,(1-t)*2));
  c.lineCap='round';
  for(const side of sides) {
    for(let i=0;i<count;i++) {
      const radius=r+3+i*4+travel;
      const span=length*(1-.45*t);
      c.beginPath(); c.arc(0,0,radius,(side<0?Math.PI:0)-span/2,(side<0?Math.PI:0)+span/2);
      c.strokeStyle='#705635'; c.lineWidth=tone==='soft'?5:3.7; c.stroke();
      c.strokeStyle='#fff1b6'; c.lineWidth=tone==='soft'?2.8:1.7; c.stroke();
    }
  }
  c.restore();
}

function melonCrate(c:CanvasRenderingContext2D,w:number,y:number,r:number,photo?:HTMLImageElement) {
  const edge=10;
  c.save();
  c.beginPath(); c.moveTo(edge+2,y-r*.20); c.lineTo(w-edge-1,y-r*.35);
  c.lineTo(w-edge+2,y+r*1.23); c.lineTo(edge,y+r*1.38); c.closePath();
  c.fillStyle='#bc9462'; c.fill(); c.clip();
  if(photo) {
    c.drawImage(photo,photo.width*.233,photo.height*.488,photo.width*.19,photo.height*.027,
      edge-2,y-r*.38,w-2*edge+5,r*1.85);
  }
  c.restore();
  c.beginPath(); c.moveTo(edge,y+r*1.38); c.lineTo(w-edge+2,y+r*1.23);
  c.lineTo(w-edge,y+r*1.23+7); c.lineTo(edge+2,y+r*1.38+7); c.closePath();
  c.fillStyle='#916e4c'; c.fill();
}

export function renderMelonKnock(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,topInset:number,
  state:MelonKnockState,actions:MelonActions) {
  const top=Math.max(12,topInset);
  const space=h-135-(top+52);
  const guideY=top+52+space*.37;
  const melonY=top+52+space*.79;
  const radius=Math.min(45,w*.102);
  const photo=host.brush.getAssets().islandCoralDiorama;
  const zoom=Math.max(w/216,h/475);
  if(photo)c.drawImage(photo,w/2-282*zoom,melonY-395*zoom,400*zoom,600*zoom);
  const reduced=host.engine.state.settings.reducedMotion;
  const showToneText=host.engine.state.settings.muted||reduced;
  const ready=state.phase==='ready',won=state.phase==='won';
  const active=state.lastSource==='guide' && !won;
  const guidePoint={x:w*.56,y:guideY};
  const crabPoint={x:guidePoint.x-radius*1.84,y:guideY+radius*.28};
  const guideRadius=radius*.72;
  const guideStrike=active && state.knockAge<.30 ? (reduced?1:Math.pow(1-state.knockAge/.30,1.5)) : 0;
  melon(c,guidePoint,guideRadius,reduced?0:guideStrike,photo);
  crab(c,crabPoint,radius/28,guideStrike);
  // 示范瓜左侧留给蟹钳，右侧保留与熟瓜相同的三道回声。
  if(!ready && !won) resonance(c,guidePoint,guideRadius,'ripe',active?state.knockAge:null,reduced,!showToneText,[1]);
  if(!ready && showToneText) tag(c,calls.ripe,guidePoint.x,guidePoint.y-guideRadius-23,55,true);
  if(!won) {
    const guideLabel=ready?'请小蟹敲一颗':'再听小蟹敲';
    const guideX=(guidePoint.x+crabPoint.x)/2;
    const labelY=guideY+guideRadius+19;
    tag(c,guideLabel,guideX,labelY,110);
    const left=crabPoint.x-radius*1.1;
    host.registerBtn({id:'melon_guide',label:guideLabel,rect:{x:left,y:guideY-radius*1.05,
      w:guidePoint.x+guideRadius+5-left,h:labelY+13-(guideY-radius*1.05)},run:()=>{actions.guide();return null;}});
  }
  melonCrate(c,w,melonY,radius,photo);
  for(const index of [0,1,2] as const) {
    const pt={x:w*(.18+.32*index),y:melonY+(index===1?-2:1)};
    const source=state.lastSource===index;
    const pressure=source && state.knockAge<.20 && !reduced?Math.pow(1-state.knockAge/.20,1.5):0;
    const heard=state.heard[index];
    const selected=index===state.lastIndex;
    if(selected) {
      oval(c,pt.x,pt.y+radius*.65,radius*1.14,radius*.47);
      c.strokeStyle='#554327'; c.lineWidth=5; c.stroke(); c.strokeStyle='#ffe8a1'; c.lineWidth=2.6; c.stroke();
    }
    if(won && index===state.wonIndex)cutMelon(c,pt,radius,photo);
    else melon(c,pt,radius,pressure,photo);
    if(!won && heard)resonance(c,pt,radius,heard,source?state.knockAge:null,reduced,!showToneText);
    if(heard && showToneText)tag(c,calls[heard],pt.x,pt.y+radius+15,55,true);
    if(selected)tag(c,won?'开瓜啦':'已选',pt.x,pt.y-radius-24,55);
    if(!ready && !won) {
      host.registerBtn({id:'melon_knock_'+index,label:'敲'+['左','中','右'][index]+'边的瓜',activateOnPress:true,
        rect:{x:pt.x-radius-5,y:pt.y-radius-6,w:radius*2+10,h:radius*2+16},
        run:()=>{actions.knock(index);return null;}});
    }
  }
  host.brush.drawBadge(c,{x:14,y:top,w:136,h:44},{materialIdx:6,tint:'#fff1cf',tintAlpha:.94,edgeHex:'#ac8a60',radius:9,cutCorner:true});
  paintText(c,'跟小螃蟹敲瓜',82,top+22,16,'#5f4731','center',700,true);
  host.drawBtn(c,'melon_back','回岸边',{x:w-90,y:top,w:76,h:44},'secondary','day',()=>{actions.back();return 'paperTap';},12);
  const prompt=won?'挑中了熟瓜！蟹钳瓜印已收进离岛见闻。':ready?'先听小蟹示范，记住这颗瓜的回声。':state.hint==='wrong'?'回声不一样。再敲敲，换一颗试试。'
    :state.lastIndex===null?'敲敲三颗蜜瓜，找出和小蟹同声的那颗。':'这一颗听准了吗？还能再敲，或请小蟹示范。';
  const showButton=won||(!ready && state.lastIndex!==null);
  const strip={x:14,y:h-(showButton?114:77),w:w-28,h:36};
  roundPillPath(c,strip,11); c.fillStyle='rgba(67,53,37,.90)'; c.fill();
  paintText(c,prompt,w/2,strip.y+18,12,'#fff0cf','center',550);
  if(showButton)host.drawBtn(c,won?'melon_again':'melon_pick',won?'再来一篮':'挑这颗，请小蟹开瓜',
    {x:w/2-93,y:h-64,w:186,h:46},'primary','day',()=>{if(won)actions.again();else actions.pick();return 'paperTap';},14);
}
