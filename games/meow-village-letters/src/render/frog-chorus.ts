import { CHORUS_FEEDBACK_DURATION, CHORUS_HIT_WINDOW, showEarlyFrogHint, type FrogChorusState } from '../core/frog-chorus.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, roundPillPath } from './ui-primitives.ts';

type Point = {x:number; y:number};
const TAU = 2 * Math.PI;
const judgments = { early:'早了半步', perfect:'正合拍', late:'慢了半步' } as const;

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  c.beginPath();
  c.save(); c.translate(x,y); c.scale(rx,ry); c.arc(0,0,1,0,TAU); c.restore();
}

function fillOval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number,
  paint: string | CanvasGradient) {
  oval(c,x,y,rx,ry); c.fillStyle=paint; c.fill();
}

function ripple(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, width: number) {
  oval(c,x,y,radius,radius*.65); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

// 锚点来自荷塘原画前景的三片真荷叶，取景坐标为 400 × 600。
function pondFrame(w: number, h: number, inset: number) {
  const scale=Math.min(w/179,(h-inset-166)/142);
  const left=w/2-303*scale;
  const top=inset+(h-inset-137)*.52-365*scale;
  const leaf=(x:number,y:number) => ({x:left+x*scale,y:top+y*scale});
  return {left,top,scale,first:leaf(273,341),second:leaf(354,350),player:leaf(289,422)};
}

function frog(c: CanvasRenderingContext2D, point: Point, scale: number, turn: number, voice: number) {
  c.save(); c.translate(point.x,point.y); c.scale(scale*turn,scale);
  fillOval(c,0,2,12,3.7,'rgba(18,31,22,.45)');
  c.translate(0,-voice*2);
  fillOval(c,-8,-2,6.1,4.2,'#667448');
  fillOval(c,7,-2,5.6,4.1,'#606b40');
  const coat=c.createLinearGradient(-5,-17,8,0);
  const dark=turn<0;
  coat.addColorStop(0,dark?'#a5b486':'#ced593');
  coat.addColorStop(.43,dark?'#768965':'#a4ac6a');
  coat.addColorStop(1,dark?'#465c49':'#657143');
  fillOval(c,0,-7,10,8,coat);
  fillOval(c,1,-4+voice*.8,6+voice*1.6,3.3+voice*4.6,dark?'#d7cf9b':'#efe0a8');
  fillOval(c,1,-11,10.8,6.9,coat);
  for (const eye of [-5.1,6]) {
    fillOval(c,eye,-16,3.5,3.9,'#9da56a');
    fillOval(c,eye+.7,-16.3,2,2.2,'#323927');
    fillOval(c,eye+1,-17,.6,.6,'#fff4cf');
  }
  for (const [x,y] of [[-6,-12],[-4,-10],[3,-13],[6,-11],[-8,-6]]) {
    fillOval(c,x,y,.85,.54,'rgba(75,86,55,.55)');
  }
  c.beginPath(); c.moveTo(-4,-9);
  c.quadraticCurveTo(1,-6+voice*3,8,-10);
  c.strokeStyle='#50573a'; c.lineWidth=1; c.stroke();
  fillOval(c,-6,1.6,4.6,1.4,'#afb17a'); fillOval(c,7,1.4,4.2,1.3,'#a5a872');
  c.restore();
}

function callWave(c: CanvasRenderingContext2D, pt: Point, age: number, beat: number, scale: number, reduced: boolean) {
  if (age<0 || age>=beat) return 0;
  const t=age/beat;
  const power=Math.pow(1-t,1.6);
  ripple(c,pt.x,pt.y+2,(reduced?21:13+20*t)*scale,'rgba(255,247,187,'+(.90*power)+')',2.5);
  if (t<.72) {
    c.save(); c.translate(pt.x,pt.y-30*scale);
    c.shadowColor='#233c2e'; c.shadowBlur=3;
    c.globalAlpha=Math.min(1,2*power);
    paintText(c,'呱',0,0,15,'#fff2c8','center',700,true);
    c.restore();
  }
  return reduced ? .65 : power;
}

export function renderFrogChorus(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  topInset: number, state: FrogChorusState, back: ()=>void, start: ()=>void, tap: ()=>void, replay: ()=>void) {
  const top=Math.max(topInset,12);
  const {left,top:sceneTop,scale,first,second,player}=pondFrame(w,h,top);
  const art=host.brush.getAssets().islandLotusDiorama;
  if (art) c.drawImage(art,left,sceneTop,400*scale,600*scale);
  else {
    c.fillStyle='#214538';
    c.fillRect(0,0,w,h);
  }
  const reduced=host.engine.state.settings.reducedMotion;
  const playing=state.phase==='playing';
  const feedback=state.phase==='feedback';
  const done=state.phase==='done';
  const perfect=state.result==='perfect';
  const responseAge=feedback && perfect?state.feedbackTime:-1;
  const firstAge=playing?state.time-(state.targetTime-2*state.beat):responseAge;
  const secondAge=playing?state.time-(state.targetTime-state.beat):responseAge;
  const duration=feedback ? .46 : state.beat;
  const firstSize=scale*.94, secondSize=scale*1.10;
  const firstCall=callWave(c,first,firstAge,duration,firstSize,reduced);
  const secondCall=callWave(c,second,secondAge,duration,secondSize,reduced);
  frog(c,first,firstSize,1,firstCall);
  frog(c,second,secondSize,-1,secondCall);

  const radius=32*scale;
  ripple(c,player.x,player.y,radius,'rgba(37,53,35,.85)',5);
  ripple(c,player.x,player.y,radius,'#ecd68c',2);
  if (playing && state.ripple>0) {
    const after=Math.max(0,state.time-state.targetTime);
    const wave=radius*(state.ripple+Math.min(.30,after/state.beat));
    c.save(); c.globalAlpha=Math.max(0,1-after/.45);
    ripple(c,player.x,player.y,wave,'rgba(35,72,58,.85)',5);
    ripple(c,player.x,player.y,wave,'#edfff2',2.8);
    c.restore();
  }
  if (playing && state.lastTapTime!==null) {
    const sinceTap=state.time-state.lastTapTime;
    if (sinceTap>=0 && sinceTap<.25) {
      c.save(); c.globalAlpha=1-sinceTap/.25;
      ripple(c,player.x,player.y,(reduced?10:8+sinceTap*65)*scale,'#fff4ba',2);
      c.restore();
    }
  }
  if (feedback) {
    const progress=Math.min(1,state.feedbackTime/CHORUS_FEEDBACK_DURATION);
    const at=player.y+(reduced?0:4*Math.sin(progress*Math.PI));
    const mark=perfect?radius:state.result==='early'?radius*.70:radius*1.20;
    ripple(c,player.x,at,mark+(reduced?0:progress*5),perfect?'#fff2a5':'#cff6ec',3);
    for (let i=0;i<7;i++) {
      const angle=TAU*i/7;
      const spread=mark+5+(reduced?0:progress*12);
      c.save(); c.globalAlpha=1-progress;
      fillOval(c,player.x+Math.cos(angle)*spread,at+.65*Math.sin(angle)*spread-5,2,3,'#fff7cc');
      c.restore();
    }
  }
  const caption=feedback && state.result?judgments[state.result]:done?'合唱印':'第三拍';
  c.save();
  c.shadowColor='#193e32'; c.shadowBlur=4;
  paintText(c,caption,player.x,player.y,feedback?19:15,'#fff6d3','center',700,true);
  c.restore();
  if (playing) {
    // 实叶边缘不对称；金圈只标拍点，整片叶面和叶缘均可拍。
    host.registerBtn({id:'chorus_beat',label:'拍下第三片荷叶',activateOnPress:true,rect:{x:player.x-44*scale,y:player.y-36*scale,
      w:90*scale,h:70*scale},run:()=>{tap();return null;}});
  }
  host.brush.drawBadge(c,{x:14,y:top,w:130,h:44},{materialIdx:6,tint:'#fff1cd',tintAlpha:.94,edgeHex:'#aa8d65',radius:9,cutCorner:true});
  paintText(c,'荷塘蛙合唱',79,top+22,17,'#354b36','center',700,true);
  host.drawBtn(c,'chorus_back','回塘边',{x:w-90,y:top,w:76,h:44},'secondary','day',()=>{back();return 'paperTap';},12);

  const strip={x:14,y:playing||feedback?h-80:h-130,w:w-28,h:55};
  roundPillPath(c,strip,11); c.fillStyle='rgba(27,48,38,.90)'; c.fill();
  if (done) {
    paintText(c,'盖上了荷叶合唱印',w/2,strip.y+15,15,'#ffedb8','center',700);
    state.phraseResults.forEach((result,index)=>{
      if(result) paintText(c,['一','二','三'][index]+' · '+judgments[result],strip.x+strip.w*(index+.5)/3,
        strip.y+38,12,'#e7f2d7','center',550);
    });
  } else {
    const headline=state.phase==='ready'?'青蛙唱两声，你接第三拍。':'第'+['一','二','三'][state.phrase]+'句';
    paintText(c,headline,w/2,strip.y+15,15,'#fff0bc','center',700);
    const tip=feedback && state.result ? {early:'白圈还没到叶沿，下一句稍等一等。',perfect:'三声正好合在一起。',late:'白圈已经越过叶沿，下一句早一点。'}[state.result]
      :showEarlyFrogHint(state)?'刚才早了，等白圈碰到叶沿再拍。'
      :playing && state.time>state.targetTime+CHORUS_HIT_WINDOW?'没赶上也没事，青蛙会再唱一遍。'
      :'白色水圈碰到金色叶沿，就拍第三片荷叶。';
    paintText(c,tip,w/2,strip.y+38,12,'#f3f4df','center',550);
  }
  if (state.phase==='ready'||done) {
    host.drawBtn(c,done?'chorus_replay':'chorus_start',done?'再合唱一次':'听青蛙起拍',
      {x:w/2-91,y:h-64,w:182,h:46},'primary','day',()=>{if(done)replay();else start();return 'paperTap';},14);
  }
}
