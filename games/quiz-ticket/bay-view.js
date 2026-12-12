'use strict';
const {gifts,places,rewardAt,boostTo,walkPosition,settleMs}=require('./bay');

// 格子沿石桥逐块标定。每行是顶面四个角，走格、脚印和科目标记共用同一个中心。
const faces = [
  [197,777,300,811,242,854,134,818],
  [258,732,356,763,299,811,198,777],
  [324,681,426,702,363,759,265,729],
  [381,629,477,641,429,703,333,681],
  [370,589,458,572,477,637,377,631],
  [388,522,466,567,378,590,323,560],
  [277,501,390,521,326,560,236,537],
  [204,482,292,500,232,537,150,508],
  [102,468,175,451,219,485,150,513],
  [106,414,176,416,179,458,104,467],
  [135,373,202,378,173,417,110,414],
  [167,345,231,350,197,381,133,374],
  [152,314,209,314,217,346,144,346]
];
const centers = faces.map(p=>[(p[0]+p[2]+p[4]+p[6])/4,(p[1]+p[3]+p[5]+p[7])/4]);
const colors={
  数学:['#ffbe4e','#ff7a11','#f45602','#ae3109'],
  科学:['#4ff9d5','#02c7b8','#00a99d','#006a72'],
  语文:['#89c8ff','#4582f7','#3456d7','#243c99'],
  gold:['#fff292','#ffbc19','#ff9008','#a24a06'],
  red:['#ff9b85','#fa5754','#df4046','#9f2539'],
  green:['#b5f06a','#4ec76a','#16a05e','#086454'],
  milk:['#fffefa','#fff5da','#ffe8b9','#bd7a43'],
  blue:['#538dd3','#255999','#1b4585','#112d68']
};
const ink='#522711', milk='#fff8de';
const names={shoe:'冲刺鞋',lucky:'幸运骰子',half:'二选一卡'};
const tips={shoe:'下轮前两题全对多走 3 格',lucky:'下轮可选三科，必有 3 点',half:'下轮每题自动排除两个错项'};
const ports={
  2:{name:'小鸭湾',x:473,y:757,invite:['叫醒第一只小鸭','再叫一只小鸭','让三只小鸭排好队','和鸭妈妈打招呼'],
    news:['第一只小鸭跟上了！','两只小鸭跟上了！','三只小鸭排成队啦！']},
  6:{name:'风帆港',x:541,y:552,invite:['升红帆','添金帆','挂彩旗','再出航'],
    news:['红帆升起','金帆升起','彩旗飘起']},
  10:{name:'鲸鱼湾',x:330,y:404,invite:['看看尾巴下面是谁','叫来鲸宝宝','看双鲸喷出彩虹','再看一次鲸鱼彩虹'],
    news:['大鲸鱼冒头啦！','鲸宝宝也来啦！','两只鲸鱼喷出了彩虹！']}
};
function invitation(s,i){
  if(i===10&&s.sail==='waiting')return '鲸鱼湾 · 看鲸宝宝追'+boatName(s);
  if(i===6)return '风帆港 · '+ports[6].invite[Math.min(3,s.visits[6]||0)]+'，鲸宝宝会追船';
  return ports[i].name+' · '+ports[i].invite[Math.min(3,s.visits[i]||0)];
}
function boatName(s){
  return ['红帆船','金帆船','彩旗船'][Math.min(3,s.visits[6])-1];
}
function stopText(s){
  if(s.reward)return rewardText(s);
  const p=ports[s.pos];
  if(s.pos===6)return '风帆港 · '+p.news[Math.min(3,s.visits[6])-1]+'，去鲸鱼湾看追船';
  if(s.pos===10&&s.sail==='chased')return '鲸鱼湾 · 鲸宝宝追上'+boatName(s)+'啦！';
  if(s.sail==='waiting'&&[0,7,8].includes(s.pos))return '第 10 格 · 鲸宝宝在等'+boatName(s);
  if(p)return p.name+' · '+p.news[Math.min(3,s.visits[s.pos])-1];
  return s.pos?'离校门还有 '+(12-s.pos)+' 格':'第 2 格 · '+ports[2].invite[Math.min(3,s.visits[2]||0)];
}
function nextPlace(s){
  if(s.sail==='waiting')return '下趟去鲸鱼湾，看鲸宝宝追'+boatName(s);
  if(s.sail==='chased'&&s.visits[10]===1)return '再去鲸鱼湾，鲸宝宝就留下啦！';
  const next=places.find(i=>!s.visits[i])||places.slice().reverse().find(i=>s.visits[i]<3);
  if(next===6)return '下趟去风帆港升帆，引鲸宝宝追船';
  return next?'下趟去'+ports[next].name+'，'+ports[next].invite[s.visits[next]||0]:'海湾全家福集齐啦！';
}
function rewardText(s){
  if(s.pos===9 && s.reward==='shoe')return '前两题全对，直达校门';
  return names[s.reward]+'！'+tips[s.reward];
}
function finishText(s){
  return '走了 '+s.stops.length+' 轮，'+(s.sprintSteps?'冲刺多走了 '+s.sprintSteps+' 格':'抵达海湾小学');
}
function grad(c,y,h,...stops){
  const g=c.createLinearGradient(0,y,0,y+h);
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
  return g;
}
function fill(c,col){c.fillStyle=col;c.fill();}
function stroke(c,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function box(c,x,y,w,h,r,col){
  c.beginPath();c.roundRect(x,y,w,h,Math.min(r,h/2,w/2));fill(c,col);
}
function oval(c,x,y,w,h,col){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(c,col);
}
function line(c,pts,col,w){
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);stroke(c,col,w);
}
function font(c,size){
  c.font='900 '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
}
function text(c,str,x,y,size,col=ink,max=375,shadow){
  font(c,size);
  c.textAlign='center';c.textBaseline='middle';
  if(shadow){
    c.fillStyle=shadow;c.fillText(str,x,y+size*.082,max);
    c.strokeStyle=shadow;c.lineWidth=size*.08;c.strokeText(str,x,y+size*.05,max);
  }
  c.fillStyle=col;c.fillText(str,x,y,max);
}
function toy(c,x,y,w,h,r,tone,down=false,d=6){
  const [shine,mid,low,edge]=colors[tone];
  const dy=down?d*.7:0;
  box(c,x-1,y+4,w+2,h+d,r,'rgba(47,33,38,.27)');
  box(c,x-1,y+dy,w+2,h+d-dy,r,edge);
  y+=dy;
  box(c,x,y,w,h,r,grad(c,y,h,shine,mid,low,mid));
  stroke(c,edge,1.4);
  box(c,x+2,y+1.5,w-4,h-5,r-2,grad(c,y,h,shine,mid,low));
  stroke(c,'rgba(255,253,205,.66)',1.35);
  box(c,x+5,y+4,w-10,(h-6)*.42,r-4,grad(c,y,h*.48,'rgba(255,255,255,.32)','rgba(255,255,255,0)'));
  return y;
}
function star(c,x,y,r,col){
  c.beginPath();c.moveTo(x,y-r);
  for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])
    c.quadraticCurveTo(x,y,x+r*a,y+r*b);
  fill(c,col);
}
function die(c,x,y,size,n,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/60,size/60);
  box(c,-30,-25,60,60,16,'rgba(111,46,10,.46)');
  box(c,-30,-32,60,63,16,grad(c,-32,63,'#fffbdd','#ecbe8f','#ae5221'));
  box(c,-30,-32,60,58,15,grad(c,-32,58,'#fffbeb','#fffefa','#ffdfbd'));
  stroke(c,'#fffbda',2);
  function pip(a,b,r){
    oval(c,a,b+1,r,r,'#fff');
    oval(c,a,b,r,r,grad(c,b-r,r*2,'#952016','#ec3322','#ff5634'));
  }
  if(n%2)pip(0,-3,n===1?8.7:5.8);
  if(n>1){pip(-14,10,5.9);pip(14,-16,5.9);}
  c.restore();
}
// 地图、按键和持有物用相同的玩具徽章，让玩家掷骰前就能认出奖品。
function badge(c,type,x,y,size){
  c.save();c.translate(x,y);c.scale(size/60,size/60);
  const tint={shoe:['#ffed79','#ff991a'],lucky:['#d490ff','#7d30c2'],half:['#29e4da','#007a98']}[type];
  oval(c,0,3,31,31,'#a75415');
  oval(c,0,-1,30,30,grad(c,-31,60,...tint));
  stroke(c,'#fff2ad',4);
  if(type==='shoe')shoe(c,0,-1,53);
  if(type==='lucky')die(c,0,-2,37,3,-.23);
  if(type==='half'){
    c.rotate(-.2);
    box(c,-18,-22,29,38,5,'#facc3e');stroke(c,'#8f5027',2);
    c.rotate(.4);
    box(c,-9,-18,29,37,5,'#fffbe2');stroke(c,'#167184',2);
    text(c,'2',5,1,29,'#096f98');
  }
  star(c,22,-22,9,'#fff9c6');
  c.restore();
}
function shoe(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size/64,size/64);c.rotate(-.19);
  for(let i=0;i<3;i++){
    line(c,[[-29+i*3,-16+i*8],[-12,-6+i*6]],'#d28c13',10);
    line(c,[[-29+i*3,-16+i*8],[-12,-6+i*6]],'#fff7ab',7);
  }
  c.beginPath();c.moveTo(-18,9);c.lineTo(-13,-10);c.quadraticCurveTo(-6,-4,0,-14);
  c.lineTo(13,-3);c.quadraticCurveTo(30,-2,30,11);c.closePath();
  fill(c,grad(c,-10,22,'#ff7563','#e71031'));stroke(c,'#a33119',2);
  line(c,[[0,-4],[6,-8]],milk,3);line(c,[[6,1],[11,-3]],milk,3);
  box(c,-21,8,54,9,4,'#fff9e6');stroke(c,'#a74a21',2);
  c.restore();
}
function cloud(c,label){
  c.save();c.translate(13,12);
  for(let k=0;k<3;k++){
    c.save();c.translate(0,[5,1,0][k]);
    c.beginPath();c.moveTo(26,55);
    c.bezierCurveTo(-12,54,-1,4,28,9);
    c.bezierCurveTo(40,-4,63,-1,69,6);
    c.bezierCurveTo(83,-4,108,-2,117,9);
    c.bezierCurveTo(153,3,163,59,122,55);
    c.bezierCurveTo(106,65,90,60,81,56);
    c.bezierCurveTo(70,66,44,68,26,55);
    fill(c,k===2?grad(c,0,55,'#fffccf','#ffe19a'):'#f64821');
    stroke(c,['#a62c17','#ff734a','#ffbe54'][k],[9,8,2][k]);
    c.restore();
  }
  text(c,label,76,33,23,'#791f12',131);
  c.restore();
}
function check(c,x,y,r,col){
  line(c,[[x-r*.56,y],[x-r*.14,y+r*.38],[x+r*.56,y-r*.42]],col,r*.26);
}
function cross(c,x,y,r,col){
  for(const sign of [-1,1])line(c,[[x-r*.41,y+sign*r*.41],[x+r*.41,y-sign*r*.41]],col,r*.24);
}
function symbol(c,sub,x,y,size){
  c.save();c.translate(x,y);c.scale(size/32,size/32);
  if(sub==='数学'){
    box(c,-15,-3,30,6,3,milk);
    for(const dy of [-10,10])oval(c,0,dy,4,4,milk);
  }else if(sub==='科学'){
    c.beginPath();c.moveTo(-5,-14);c.lineTo(-5,-4);c.lineTo(-14,10);
    c.quadraticCurveTo(-16,14,-10,14);c.lineTo(10,14);c.quadraticCurveTo(16,14,14,10);
    c.lineTo(5,-4);c.lineTo(5,-14);fill(c,'#38aff4');stroke(c,milk,3);
    line(c,[[-7,-14],[7,-14]],milk,3);
    oval(c,-4,8,2,2,milk);oval(c,3,3,2.7,2.7,milk);
  }else if(sub==='语文'){
    for(const a of [-1,1]){
      c.save();c.scale(a,1);c.beginPath();c.moveTo(1,-8);c.quadraticCurveTo(7,-13,15,-11);
      c.lineTo(15,10);c.quadraticCurveTo(7,8,1,13);fill(c,milk);
      for(const b of [-4,1])line(c,[[5,b],[11,b-1]],'#ddaf70',1.7);
      c.restore();
    }
  }else{
    for(const k of [-1,1]){
      c.save();c.translate(k*7,k*3);c.rotate(k*.22);
      oval(c,0,-4,5,8,milk);oval(c,0,8,4,3,milk);c.restore();
    }
  }
  c.restore();
}
function tile(c,i,subject,down=false){
  const p=faces[i], [x,y]=centers[i], tone=colors[subject||'gold'];
  function surface(dy,col){
    const point=k=>[x+(p[k]-x)*.91,y+(p[k+1]-y)*.91+dy];
    const a=[0,2,4,6].map(point);
    c.beginPath();
    const mid=(j,k)=>[(a[j][0]+a[k][0])/2,(a[j][1]+a[k][1])/2];
    c.moveTo(...mid(3,0));
    for(let j=0;j<4;j++)c.arcTo(...a[j],...mid(j,(j+1)%4),8);
    c.closePath();fill(c,col);
  }
  surface(4,tone[3]);surface(2,tone[2]);
  surface(down?1:-3,grad(c,y-24,55,...tone.slice(0,3)));stroke(c,'#fff8b0',2.5);
  const size=Math.min(44, Math.max(25, 51-i*2.2));
  symbol(c,subject,x,y-2,size);
}
function boy(c,img,x,y,h,dir,rot=0){
  c.save();c.translate(x,y);c.scale(dir,1);c.rotate(rot);
  const w=h*.833;
  c.drawImage(img,-w*.36,-h,w,h);
  c.restore();
}
// 海面小景和到校合影共用同一组玩具。原点在水线，灯光从左上方打来。
function ripple(c,x,y,w){
  oval(c,x,y+2,w,w*.26,'rgba(0,59,109,.49)');
  stroke(c,'#afffff',2.6);
  oval(c,x-4,y+4,w*.72,w*.16,'#10567e');
}
function eye(c,x,y,r){
  oval(c,x,y,r,r*1.22,'#27203d');
  oval(c,x-r*.26,y-r*.48,r*.44,r*.44,'white');
}
function duck(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  ripple(c,0,1,44);
  const gold=(y,h)=>grad(c,y,h,'#fffbc0','#ffdb24','#ffa10c','#eb7514');
  c.beginPath();c.moveTo(32,-6);c.quadraticCurveTo(8,8,-21,-3);
  c.bezierCurveTo(-47,-16,-29,-50,3,-37);c.quadraticCurveTo(30,-26,38,-40);
  c.quadraticCurveTo(47,-15,32,-6);fill(c,gold(-41,48));stroke(c,'#c75e0e',2);
  oval(c,15,-20,16,11,gold(-31,24));stroke(c,'#f5931a',1.6);
  oval(c,-14,-49,26,25,gold(-73,58));stroke(c,'#d57b19',1.8);
  oval(c,-24,-65,8,4,'#fffce8');
  oval(c,-38,-42,15,8,grad(c,-50,15,'#ffd242','#ff6f15','#e64507'));stroke(c,'#bd4705',1.6);
  eye(c,-22,-51,5);
  oval(c,-11,-40,7,4,'#ff9053');
  c.restore();
}
function triangle(c,a,b,d,col){
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.closePath();fill(c,col);
}
function sailboat(c,n,rise=1){
  ripple(c,0,0,53);
  line(c,[[3,-22],[3,-98]],'#84431e',7);
  line(c,[[2,-23],[2,-97]],'#ffdc8c',3);
  triangle(c,[3,-100],[31,-93],[3,-86],'#ff4145');stroke(c,'#fff3bb',2);
  if(n){
    c.save();c.translate(0,-29);c.scale(1,n===1?rise:1);c.translate(0,29);
    triangle(c,[-2,-86],[-43,-29],[-2,-29],grad(c,-80,51,'#ff8464','#f52231','#a21637'));
    stroke(c,'#fff7d7',3);
    line(c,[[-24,-52],[-7,-52]],'#fffdeb',7);
    c.restore();
  }else box(c,-5,-76,12,50,6,grad(c,-76,50,'#ff933c','#e83021'));
  if(n>=2){
    triangle(c,[9,-29-47*(n===2?rise:1)],[9,-29],[42,-29],grad(c,-72,45,'#fffbb2','#ffcf27','#ff8718'));
    stroke(c,milk,3);
  }
  if(n>=3)for(const side of [-1,1]){
    line(c,[[0,-99],[side*58,-38]],milk,2);
    for(let j=1;j<=4*rise;j++){
      const x=j*11*side,y=j*11.6-99;
      triangle(c,[x,y],[x+side*10,y+11],[x+side*15,y-4],['','#ffe43a','#16efca','#ff4850','#ffdc0f'][j]);
    }
  }
  c.beginPath();c.moveTo(-51,-25);c.lineTo(50,-25);c.quadraticCurveTo(45,-3,27,0);
  c.lineTo(-26,0);c.quadraticCurveTo(-43,-3,-51,-25);
  fill(c,grad(c,-25,26,'white','#fff1c5','#fc5828','#ae2b20'));stroke(c,'#92411f',2);
  box(c,-54,-28,108,7,3,'#fffccf');
  for(let j=-1;j<=1;j++)oval(c,j*21,-16,4,4,'#155075');
}
function tail(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  c.beginPath();c.moveTo(-7,0);
  c.bezierCurveTo(-6,-20,-32,-13,-36,-48);
  c.quadraticCurveTo(-16,-49,0,-32);
  c.quadraticCurveTo(16,-51,38,-44);
  c.bezierCurveTo(35,-15,8,-21,7,0);
  fill(c,grad(c,-48,48,'#a0e9ff','#4f88f5','#4934b7'));stroke(c,'#283198',2);
  c.restore();
}
function whale(c,x,y,k,swimming=false){
  c.save();c.translate(x,y);c.scale(k,k);
  if(!swimming)ripple(c,8,0,55);
  tail(c,50,-13,.66);
  oval(c,0,-29,47,35,grad(c,-64,70,'#a8f9ff','#4e9aff','#494adb','#373191'));
  stroke(c,'#212f92',2);
  oval(c,-7,-10,33,13,grad(c,-23,25,'white','#cef5ff','#8bd7f6'));
  oval(c,-15,-53,12,5,'#dcfaff');
  eye(c,-28,-31,5);eye(c,5,-31,5);
  for(const x of [-38,15])oval(c,x,-21,6,3.5,'#ffa0ad');
  c.beginPath();c.moveTo(-18,-25);c.quadraticCurveTo(-13,-17,-7,-25);stroke(c,'#312060',3);
  oval(c,32,-17,13,8,'#343cca');
  c.restore();
}
function scene(c,i,n,pop,rise=1,chasing=false){
  if(i===2){
    duck(c,0,0,.96);
    for(let j=1;j<=Math.min(3,n);j++){
      const join=j===n?rise:1;
      duck(c,22+j*32,9-j*22-pop*(7+j*2)+25*(1-join),.48*join);
    }
  }
  if(i===6)sailboat(c,n,rise);
  if(i===10){
    if(!n){
      ripple(c,0,0,38);tail(c,0,0,1.08);
    }else{
      if(n>=3){
        for(const [j,color] of ['#ff4666','#ffe236','#4ff7ae'].entries()){
          c.beginPath();c.arc(18,-41,57-j*8,Math.PI,Math.PI*(1+rise));stroke(c,color,8);
        }
      }
      whale(c,-9,0,1);
      if(n>1&&!chasing)whale(c,54,16-pop*12,n===2 ? .56*rise : .56);
      if(n<3)for(let j=-1;j<=1;j++){
        const x=-15+j*21,y=-87+Math.abs(j)*10-pop*14;
        c.beginPath();c.moveTo(-15,-62);c.quadraticCurveTo(x,y-9,x,y);
        stroke(c,'#ccffff',5);
        oval(c,x,y-5,5,7,'#f3ffff');
      }
    }
  }
}
function inlay(c,i){
  const [x,y]=centers[i];
  c.save();c.translate(x,y);c.scale(1-i*.034,1-i*.034);
  if(i===2)duck(c,0,18,.52);
  if(i===6){
    c.translate(0,20);c.scale(.49,.49);sailboat(c,1);
  }
  if(i===10)tail(c,0,18,.88);
  c.restore();
}
// 两个玩具沿同一条水道从右往左游。鲸宝宝晚半拍出水，最后贴着船尾靠岸。
function chase(c,s,ms){
  const f=Math.min(1,ms/1380), wave=Math.sin(Math.PI*f);
  const progress=1-(1-f)**1.5;
  const {x,y}=ports[6];
  function water(u){return y-105*u-16*Math.sin(Math.PI*u);}
  function wake(x,y,r){
    for(const side of [-1,1]){
      line(c,[[x,y],[x+22,y+side*4],[x+50*r,y+side*10*r]],'#9ffaff',4);
      for(let i=0;i<3;i++){
        const t=(f*3+i/3)%1;
        oval(c,x+(28+t*33)*r,y+side*(6+t*13)*r,4*(1-t),3*(1-t),'white');
      }
    }
  }
  const bx=x-280*progress, by=water(progress);
  if(f<1)wake(bx+31,by,.9);
  c.save();c.translate(bx,by);
  c.rotate(.09*Math.sin(5*Math.PI*f)*wave);
  const size=1-.19*progress;
  c.scale(size,size);sailboat(c,s.visits[6]);c.restore();

  if(ms<=145){
    fin(c,1-ms/145);
    return;
  }
  const g=(ms-145)/1235;
  const u=Math.min(1,g),follow=1-(1-u)**1.6;
  const wx=x+32-216*follow, wy=water(.64*follow)+7-20*follow;
  const jump=Math.sin(2*Math.PI*u)**2;
  if(u<1)wake(wx+23,wy,.75);
  ripple(c,wx+5,wy,36-jump*10);
  c.save();c.translate(wx,wy-24*jump);
  c.rotate(.22*Math.sin(4*Math.PI*u));
  whale(c,0,0,.68*Math.min(1,u*6),true);
  c.restore();
  if(f>.76){
    const sparkle=Math.sin((f-.76)/.24*Math.PI);
    star(c,wx-37,wy-36,9+sparkle*10,'#fff6a5');
  }
}
function fin(c,k){
  const x=ports[6].x+54,y=ports[6].y+16;
  ripple(c,x,y,20);
  if(k>0)tail(c,x,y,.53*k);
}
function harbor(c,s,walk,t,zoom,y0,hit,pressed,reduced,chaseMs){
  const starting=s.sail==='waiting'&&s.landing===10&&s.ms<=settleMs;
  const chasing=starting||s.sail==='chased';
  const time=reduced?Infinity:starting?settleMs-s.ms:settleMs+chaseMs;
  for(const i of places){
    if(chasing&&i===6)continue;
    const {x,y,name}=ports[i];
    const index=s.phase==='choose'?s.routes.findIndex(r=>boostTo(s,r)===i):-1;
    const id='route'+index, active=index>=0;
    // 脚触地就开始变化，沿用走格收尾时间。存档仍由走格完成统一结算。
    const settling=s.landing===i&&s.ms<=settleMs;
    const n=(s.visits[i]||0)+Number(settling);
    const landed=settling||s.pos===i&&s.phase==='ready';
    const ms=settling?settleMs-s.ms:settleMs+t;
    const rise=landed&&!reduced?Math.min(1,.15+ms/530):1;
    const passing=s.phase==='walking'&&s.landing!==i&&Math.abs(walk-i)<.8;
    const pop=reduced?0:landed?Math.sin(Math.PI*Math.min(1,ms/820)):
      passing ? .48*(1-Math.abs(walk-i)/.8) : 0;
    if(i>walk&&!(s.phase==='choose'&&s.routes.some(r=>r.to===i)))inlay(c,i);
    c.save();c.translate(x,y);
    if(chasing&&i===10)c.translate(0,-29*Math.min(1,time/850));
    const k=pressed===id ? .9 : 1+pop*(i===2 ? .055 : .12);
    c.scale(k,k);
    if(active||landed){
      oval(c,0,0,61,16,'#fff689');stroke(c,'#fff',4);
      oval(c,0,0,51,12,'#43d9ec');
    }
    c.translate(0,-pop*14);
    scene(c,i,n,pop,rise,chasing);
    if(landed||active){
      const r=8+pop*9;
      for(const [a,b] of [[-55,-54],[46,-73],[-37,-4]])star(c,a,b,r,'#ffed4e');
    }
    if(active){
      // 弯道上连线会穿过小周和奖励，用同色科目标记配对。
      const sub=s.routes[index].subject, tone=colors[sub];
      const a=i===10?67:43,b=i===2?-88:-100;
      oval(c,a,b+3,25,25,tone[3]);
      oval(c,a,b,24,24,grad(c,b-24,48,...tone.slice(0,3)));stroke(c,'#fff6ca',4);
      symbol(c,sub,a,b,29);
      hit(id,name,195+(x-330)*zoom-37,y0+(y-128)*zoom,37+(a+30)*zoom,146*zoom,true);
    }
    c.restore();
  }
  if(chasing)chase(c,s,time);
  else if(s.sail==='waiting'||s.landing===6&&s.ms<=settleMs){
    const k=s.landing===6&&!reduced?1-s.ms/settleMs:1;
    fin(c,k);
  }
}
function board(c,h,s,art,prefs,elapsed,hit,pressed,chaseMs){
  const {pos,phase}=s, walking=phase==='walking', choosing=phase==='choose';
  const t=prefs.reduced?1200:elapsed;
  // 长屏把多出的高度留给海面，窄屏保留校门和起点。
  const zoom=Math.max(390/660,Math.min(.67,h/1250));
  const y0=Math.max(0,(h-1173*zoom)*.32);
  c.save();
  c.translate(195-330*zoom,y0);c.scale(zoom,zoom);
  c.drawImage(art.map,0,0,660,1173);
  if(y0)c.drawImage(art.map,0,0,660,100,0,-y0/zoom,660,100+y0/zoom);
  if(h>y0+1173*zoom){
    c.save();c.translate(0,2345);c.scale(1,-1);
    c.drawImage(art.map,0,0,660,1173);c.restore();
  }
  const walk=walking?walkPosition(s):pos;
  const at=Math.floor(walk), part=walk%1;
  for(let i=1;i<=at;i++)tile(c,i);
  if(choosing){
    s.routes.forEach((r,i)=>{
      const id='route'+i;
      if(s.routes.some((other,k)=>k!==i&&other.to===r.to)){if(!i)tile(c,12);return;}
      tile(c,r.to,r.subject,pressed===id);
      const [x,y]=centers[r.to];
      // 地图与下方大按键指向同一门课。汇合时只让玩家从大按键选科。
      hit(id,r.subject,195+(x-330)*zoom-20,y0+y*zoom-18,40,36,true);
    });
  }
  harbor(c,s,walk,t,zoom,y0,hit,pressed,prefs.reduced,chaseMs);
  for(const i of gifts){
    if(i<=at)continue;
    const selectable=choosing && s.routes.some(r=>r.to===i);
    const [gx,gy]=centers[i];
    const size=60-i*2.2;
    // 第 5 格在回头弯，礼盒放在左后方，避免被第 4 格的小周挡住。
    const ox=selectable?(i===9?-35:i===5?-28:41):0;
    const lift=prefs.reduced?0:Math.sin(Math.min(1,t/750)*Math.PI)*7;
    const px=gx+ox, py=gy-(selectable?(i===5?32:15):6)-lift;
    badge(c,rewardAt(s,i),px,py,size);
    if(selectable){
      const k=s.routes.findIndex(r=>r.to===i);
      const w=size*zoom;
      hit('route'+k,s.routes[k].subject,195+(px-330)*zoom-w/2,y0+py*zoom-w/2,w,w,true);
    }
  }
  if(phase==='failed'||phase==='finish'){c.restore();return;}
  const next=Math.min(at+1,12);
  const [x0,y]=centers[at], [xx,yy]=centers[next];
  const f=prefs.reduced?0:part;
  // 弯道把小周移向外沿，留出前方标记。起跳和落地用同一组站位。
  const dx=[-36,-31,-28,65,41,9,6,16,65,-51,-47,-48,-25];
  const x=x0+dx[at]+(xx+dx[next]-x0-dx[at])*f, py=y+(yy-y)*f;
  const dir=at+f>=3.5 && at+f<8.5?-1:1;
  const height=159-(at+f)*4.7+29*Math.max(0,1-at-f);
  const bounce=walking?Math.sin(f*Math.PI)*64:t<500?Math.sin(t/500*Math.PI)*8:0;
  if(walking && s.landing>s.target.to && at>=s.target.to && s.ms>settleMs){
    for(let j=0;j<3;j++){
      const a=x-dir*(height*.32+j*5), b=py-bounce-height*.32+j*11;
      line(c,[[a,b],[a-dir*(30-j*6),b+4]],j===1?'#fff':'#ffe16e',6);
    }
  }
  oval(c,x-dx[at]*.14,py+3,height*.25-bounce*.22,height*.065,'rgba(76,37,6,.32)');
  boy(c,art.boy,x,py+3-bounce,height,dir,-.09*Math.sin(f*Math.PI*2));
  if(phase==='ready' && s.reward && t<750){
    const lift=t/750;
    c.save();c.globalAlpha=Math.min(1,(1-lift)*5);
    for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9;
      star(c,x+Math.cos(a)*(55+50*lift),py-60+Math.sin(a)*(66+52*lift),11,'#ffeb58');
    }
    c.restore();
  }
  if(!pos && !walking){
    for(let i=0;i<3;i++){
      c.save();c.translate(x-34,py-height+12);c.rotate(-.18-i*.55);
      box(c,-5,-49,10,31,5,'#ffe337');stroke(c,'#fa8009',1.4);c.restore();
    }
  }
  if(!prefs.reduced && t<1250){
    for(const [idx,[sx,sy]] of [[351,393],[572,557],[92,513],[577,706],[237,631],[64,971],[568,965]].entries()){
      const a=Math.sin(Math.PI*((t+idx*110)%750)/750);
      star(c,sx,sy,9*a*a,'#fff');
    }
  }
  c.restore();
}

// 竖屏场景统一用 390 逻辑像素，触点回算到宿主坐标。
function drawBay(c,W,H,s,art,prefs,pressed,elapsed,failed,chaseMs=Infinity){
  const scale=Math.min(W/390,H/650), h=Math.min(910,H/scale);
  const left=(W-390*scale)/2, top=(H-h*scale)/2;
  const hits=[];
  function hit(id,label,x,y,w,height,tile=false){
    hits.push({id,label,tile,x:left+x*scale,y:top+y*scale,w:w*scale,h:height*scale});
  }
  c.save();
  c.fillStyle=grad(c,0,H,'#71b7ee','#227fb2','#064263');c.fillRect(0,0,W,H);
  if(left>4){
    c.save();c.globalAlpha=.14;
    for(let i=0;i<W;i+=47)for(let j=0;j<H;j+=47){
      if(i+30<left||i>W-left)star(c,i+(j%2)*23,j,3,'#efffff');
    }
    c.restore();
  }
  c.translate(left,top);c.scale(scale,scale);
  c.beginPath();c.rect(0,0,390,h);c.clip();c.lineCap='round';c.lineJoin='round';
  function button(id,label,x,y,w,bh,tone,size){
    const ty=toy(c,x,y,w,bh,Math.min(bh/2,25),tone,id===pressed,5);
    text(c,label,x+w/2,ty+bh*.51,size,tone==='milk'?ink:milk,w-16,tone==='milk'?null:colors[tone][3]);
    hit(id,label,x,y,w,bh+5);
  }
  if(!art.map||!art.boy){
    text(c,failed?'海湾图片未加载':'前往海湾小学…',195,h/2-30,24,milk);
    if(failed)button('classic','其他试玩',95,h/2+16,200,55,'数学',22);
    c.restore();return hits;
  }
  const {phase,pos,question:q,results}=s;
  const answering=phase==='quiz'||phase==='feedback';
  const t=prefs.reduced?1500:elapsed;
  const bottom=h-26;
  function shade(alpha){
    c.fillStyle='rgba(14,40,80,'+alpha+')';c.fillRect(0,0,390,h);
  }
  function pause(){
    const y=toy(c,329,15,46,46,23,'milk',pressed==='pause',4);
    for(let i of [343,355])box(c,i,y+13,6,20,3,'#9c420d');
    hit('pause','暂停',325,12,54,54);
  }
  function caption(str,y){
    font(c,17);
    const w=Math.max(136,c.measureText(str).width+36);
    box(c,195-w/2,y-17,w,34,17,'rgba(7,55,95,.86)');
    text(c,str,195,y+.5,17,'#fff9d9');
  }
  function held(){
    box(c,183,24,131,40,20,'#934515');
    box(c,183,21,131,40,20,grad(c,21,40,'#ffffbd','#ffcb3f'));
    stroke(c,'#ff941e',2);
    badge(c,s.reward,203,41,36);
    text(c,names[s.reward],265,42,18,ink,79);
  }
  function controls(){
    if(s.reward && phase!=='walking')held();
    if(phase==='ready'){
      const b=bottom-85;
      const off=t<400?Math.sin(Math.PI*t/400)*-3:0;
      const y=toy(c,50,b+off,290,85,42,'数学',pressed==='roll',8);
      die(c,107,y+41,51,3,-.22);
      const captionText=pos?'再掷一次':'掷骰子';
      text(c,captionText,224,y+43,pos?33:39,milk,162,'#a6380a');
      hit('roll',captionText,50,b,290,93);
      caption(stopText(s),b-29);
    }else if(phase==='rolling'){
      const f=1-s.ms/650;
      for(let i=0;i<s.dice.length;i++){
        const axis=i-(s.dice.length-1)/2;
        const spin=(1-f)*(1-f)*(-Math.sign(axis)||.55);
        die(c,195+(s.dice.length===3?109:124)*axis+(prefs.reduced?0:spin*48),bottom-59-(prefs.reduced?0:125*Math.sin(Math.PI*f)),
          75,f<.7?1+(Math.floor(10*f)+i)%3:s.dice[i],prefs.reduced?0:spin*10);
      }
    }else if(phase==='choose'){
      const triple=s.routes.length===3;
      const offer=s.routes.map(r=>rewardAt(s,r.to)).find(Boolean);
      const port=s.routes.map(r=>boostTo(s,r)).find(i=>ports[i]);
      const hint=port?invitation(s,port):
        s.reward==='shoe'?(pos===9?'前两题全对，选短路也能到校':'前两题全对，额外冲刺 3 格'):
        s.reward==='half'?'本轮每题只留两个答案':
        triple?'三科任选，挑一条路走':
        offer?names[offer]+' · '+tips[offer]:'挑一科  ·  三题两胜  ·  每题 8 秒';
      caption(hint,bottom-119);
      s.routes.forEach((r,i)=>{
        const x=triple?8+127*i:11+189*i, id='route'+i;
        const dy=t<210?-6*Math.sin(t/210*Math.PI):0;
        const w=triple?119:179;
        const y=toy(c,x,bottom-90+dy,w,90,triple?22:28,r.subject,pressed===id,7);
        const detail=r.to===12?'到校门':'走 '+r.steps+' 格';
        const fast=boostTo(s,r), reward=rewardAt(s,fast);
        const sprint=fast>r.to;
        const place=ports[fast];
        const extra=place?(sprint?'连对冲到':'去')+place.name:
          sprint?(fast===12?'连对到校':'连对走 '+(fast-pos)+' 格'):reward?'送'+names[reward]:'';
        const edge=colors[r.subject][3];
        if(triple&&place){
          die(c,x+27,y+29,30,s.dice[i],-.1);
          text(c,r.subject,x+78,y+21,22,milk,61,edge);
          text(c,detail,x+78,y+45,17,milk,63,edge);
          box(c,x+7,y+58,105,26,13,'#ffefac');
          text(c,extra,x+59,y+71,17,ink,97);
        }else if(triple){
          die(c,x+28,y+30,31,s.dice[i],-.1);
          text(c,r.subject,x+78,y+30,24,milk,59,edge);
          text(c,detail,x+59,y+66,20,milk,98,edge);
        }else if(extra){
          die(c,x+38,y+31,38,s.dice[i],i?.09:-.09);
          text(c,r.subject,x+112,y+22,23,milk,85,edge);
          text(c,detail,x+112,y+46,17,milk,85,edge);
          box(c,x+13,y+58,153,26,13,'#ffefac');
          text(c,extra,x+(reward?101:89),y+71,16,ink,115);
          if(reward)badge(c,reward,x+39,y+69,27);
        }else{
          die(c,x+38,y+45,49,s.dice[i],i?.09:-.09);
          text(c,r.subject,x+119,y+31,30,milk,90,edge);
          text(c,detail,x+119,y+65,21,milk,87,edge);
        }
        const bonus=sprint?'，前两题全对冲刺到第 '+fast+' 格'+(reward?'并得'+names[reward]:''):
          reward?'，送'+names[reward]+'，'+tips[reward]:'';
        hit(id,r.subject+'，'+detail+bonus+(place?'，'+invitation(s,fast):''),x,bottom-90,w,97);
      });
    }else if(phase==='walking'){
      const distance=walkPosition(s)-pos;
      const n=Math.min(s.landing-pos,Math.floor(distance)+1);
      const sprint=s.landing>s.target.to && distance>=s.target.steps;
      text(c,(sprint?'冲刺！共走 ':'前进 ')+n+' 格',195,bottom-50,34,sprint?'#fff6a7':milk,284,'#03446c');
      const burst=Math.max(0,s.ms-720);
      if(!prefs.reduced && burst<500)for(let i=0;i<20;i++){
        const a=(i*.37+(500-burst)/500)*Math.PI;
        star(c,195+150*Math.cos(a),bottom-55+40*Math.sin(a),3+i%6,'#fff97c');
      }
    }
  }
  function modal(y,bh){
    toy(c,22,y,346,bh,34,'milk',false,8);
  }
  function options(){
    shade(.56);
    const y=h/2;
    modal(y-177,354);
    text(c,'休息一下',195,y-133,29);
    button('resume','继续游戏',54,y-91,282,64,'数学',25);
    button('quiet',prefs.quiet?'音效  关':'音效  开',54,y-4,135,52,'科学',18);
    button('reduced',prefs.reduced?'动效  少':'动效  全',201,y-4,135,52,'科学',18);
    button('classic','其他试玩',54,y+77,282,54,'blue',20);
  }
  function outcome(){
    const won=phase==='finish';
    shade(.39);
    const y=h*.62;
    modal(won?y-174:y-106,won?304:236);
    boy(c,art.boy,180,y-(won?170:102),148,1);
    if(won){
      box(c,36,y-160,318,83,22,grad(c,y-160,83,'#ace8ff','#28bbea','#087cc2'));
      const chased=s.sail==='chased';
      places.forEach((i,j)=>{
        c.save();c.translate((chased?[75,177,302]:[75,195,291])[j],y-99);c.scale(.56,.56);
        scene(c,i,s.visits[i]||0,0,1,chased);c.restore();
      });
      if(chased){
        whale(c,235,y-97,.43);
        star(c,211,y-118,6,'#ffed42');
      }
      text(c,nextPlace(s),195,y-54,17,'#924408',315);
    }
    const n=results.filter(Boolean).length;
    if(won)text(c,'到校啦！'+finishText(s),195,y-15,18,ink,307);
    else{
      text(c,n?'还差一题！':s.target.subject+'再来一轮',195,y-56,30);
      text(c,'留在原地，点数给你留着',195,y-6,18);
    }
    if(won){
      const prize=rewardAt({trip:s.trip+1},1);
      badge(c,prize,107,y+16,24);
      text(c,'下趟第 1 格有'+names[prize],211,y+16,16,'#974611');
      button('again','再走一趟',65,y+42,260,64,'数学',25);
    }
    else{
      button('choose','换一科',42,y+36,142,64,'科学',23);
      button('retry','再试一次',197,y+36,151,64,'数学',23);
    }
  }
  function quiz(){
    const feedback=phase==='feedback', right=results[results.length-1];
    const sub=s.target.subject, tone=colors[sub];
    const dy=(h-650), cardY=135+dy*.43;
    shade(.42);
    c.fillStyle=grad(c,0,h,'rgba(8,49,108,0)','rgba(3,56,98,.68)');c.fillRect(0,0,390,h);
    const n=results.length+(feedback?0:1);
    cloud(c,sub+' · 第 '+n+' 题');
    if(s.reward==='half')held();
    // 上方先露出小周，答题板从胸前开始，四个按键整轮位置不变。
    boy(c,art.boy,184,cardY+44,Math.min(164,113+dy*.28),1);
    toy(c,14,cardY,362,150,29,'milk',false,7);
    const time=s.ms/8000;
    const timerY=cardY+31;
    const expired=feedback && s.picked===-1;
    if(feedback){
      const clears=right&&results.filter(Boolean).length===2;
      const title=expired?'时间到':!right?'答错了':!clears?'答对了！':results.length===2?'两连对！':'翻盘！';
      const pop=1+Math.sin(Math.PI*Math.min(1,t/260))*.12;
      text(c,title,95,timerY,23*pop,right?'#007b55':'#b64021');
    }else{
      oval(c,48,timerY,19,19,time>.3?'#126797':'#cc3925');
      text(c,String(Math.ceil(s.ms/1000)),48,timerY+1,22,'white');
      box(c,73,timerY-7,132,14,7,'#e2c59c');
      box(c,74,timerY-6,130*time,12,6,grad(c,timerY-6,12,...(time>.3?['#56dfca','#00a491']:['#ff9a59','#e93418'])));
    }
    for(let i=0;i<3;i++){
      const x=271+33*i;
      const value=results[i];
      oval(c,x,timerY,14,14,value===undefined?'#dfc8a7':value?'#119f6e':'#dd4937');
      if(value!==undefined)(value?check:cross)(c,x,timerY,14,milk);
      else oval(c,x,timerY+1,10,10,'#f9e7bd');
    }
    font(c,24);
    const str=q.text;
    if(c.measureText(str).width<=320)text(c,str,195,cardY+94,24,ink,320);
    else{
      let split=Math.ceil(str.length/2);
      for(let j=5;j<str.length-4;j++)if(/，|。/.test(str[j])){split=j+1;break;}
      if(/[？"，、”]/.test(str[split]))split++;
      text(c,str.slice(0,split),195,cardY+80,24,ink,320);
      text(c,str.slice(split),195,cardY+114,24,ink,320);
    }
    const start=cardY+176;
    const bh=Math.min(78,(h-start-108)/4);
    const gap=Math.min(18,(h-start-4*bh-62)/3);
    q.options.forEach((answer,i)=>{
      const yy=start+(bh+gap)*i, id='opt'+i;
      if(q.hidden.includes(i)){
        box(c,25,yy,340,bh,22,'rgba(9,39,72,.66)');
        stroke(c,'rgba(169,230,255,.4)',1.6);
        text(c,'ABCD'[i],60,yy+bh/2,20,'#a9d7e2');
        line(c,[[48,yy+bh/2+11],[72,yy+bh/2-11]],'#a9d7e2',2);
        text(c,'已排除',204,yy+bh/2,17,'#b7d9e7');
        return;
      }
      const good=feedback && i===q.answer, bad=feedback&&i===s.picked&&!good;
      const skin=good?'green':bad?'red':'milk';
      const offset=bad&&t<240?Math.sin(t*Math.PI/60)*4:0;
      const y=toy(c,25+offset,yy,340,bh,22,skin,pressed===id,5);
      const a=y+bh/2;
      oval(c,60,a,18,18,good||bad?'#fff8dc':tone[3]);
      if(good||bad)(good?check:cross)(c,60,a,17,colors[skin][3]);
      else text(c,'ABCD'[i],60,a+1,21,milk);
      text(c,answer,206,a+1,23,good||bad?'#fff':ink,237,good||bad?colors[skin][3]:null);
      if(good && t<500){
        for(let k=0;k<7;k++){
          const f=t/500;
          star(c,318+38*f*Math.cos(k*2.3),a+38*f*Math.sin(k*2.3),9*(1-f),'#fff890');
        }
      }
      if(!feedback)hit(id,answer,25,yy,340,bh+5);
    });
    const footerY=start+4*bh+3*gap+(h-start-4*bh-3*gap)/2;
    let line1=feedback?(right?(results.filter(Boolean).length===2?'出发！':'再对 1 题就出发'):q.hint)
      :results.length===2?'决胜题！':(results.includes(true)?'再对 1 题':'答对 2 题')+'，'+(s.target.to===12?'走到校门':'前进 '+s.target.steps+' 格');
    const fast=boostTo(s,s.target);
    if(fast>s.target.to && !results.includes(false)){
      const item=rewardAt(s,fast);
      const go=fast===12?'冲到校门':ports[fast]?'冲到'+ports[fast].name:'冲到第 '+fast+' 格'+(item?'拿'+names[item]:'');
      line1=(results.length===2?'两连对！':results.length===1?'再对 1 题，':'前两题全对，')+go;
    }else if(ports[s.target.to] && (!feedback||right)){
      const go='去'+ports[s.target.to].name;
      line1=results.filter(Boolean).length===2?'出发，'+go+'！':(results.includes(true)?'再对 1 题':'答对 2 题')+'，'+go;
    }else if(rewardAt(s,s.target.to) && (!feedback||right)){
      const name=names[rewardAt(s,s.target.to)];
      line1=results.filter(Boolean).length===2?'出发，去拿'+name+'！':(results.includes(true)?'再对 1 题':'答对 2 题')+'，拿'+name;
    }
    text(c,line1,195,footerY,18,milk,353,'#10365a');
  }
  if(answering&&!s.paused){
    c.drawImage(art.map,0,0,390,h);
    quiz();
  }else{
    board(c,h,s,art,prefs,t,hit,pressed,chaseMs);
    cloud(c,'小学 '+pos+'/12');
    if(!s.paused){
      if(phase==='failed'||phase==='finish')outcome();
      else controls();
    }
  }
  if(s.paused)options();
  else pause();
  c.restore();
  return hits;
}
module.exports={drawBay,stopText,finishText,nextPlace};
