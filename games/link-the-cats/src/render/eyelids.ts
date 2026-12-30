import type {CatId} from '../core/types.ts';

// 左右眼分别定位。以各自原画像素为单位，最后两行是小橘的侧卧和听铃坐姿。
// 中心、半宽高、眼角倾角、眼周毛色。远眼随透视变窄，三花左右眼的毛色不同。
const eyes=[
  [[197,375,48,34,.49,'e8893b'],[357,375,48,34,-.49,'ec9548']],
  [[190,112,20,13,.1,'533a32'],[243,96,12,14,-.38,'f1a754']],
  [[232,249,24,16,.19,'463735'],[289,231,13,17,-.16,'403338']],
  [[207,212,20,12,.12,'cf915b'],[259,195,12,14,-.15,'c48b54']],
  [[115,117,23,12,-.24,'867175'],[177,91,15,13,-.53,'837079']],
  [[202,116,20,11,-.01,'784738'],[245,100,8,13,-.28,'63372e']],
  [[223,131,23,13,.04,'dec19f'],[279,112,12,16,-.22,'c8ac8c']],
  [[241,156,19,11,.06,'8a5140'],[285,141,10,12,-.32,'825042']],
  [[244,161,20,14,.09,'ed943f'],[291,151,8,13,-.38,'e59040']],
  [[348,100,24,17,.14,'ef9345'],[395,85,8,14,-.57,'db782f']],
] as const;

// A quick close and a slower release. The basket has a longer, sleepy hold.
export function blink(id:CatId,ms:number,asleep=false){
  if(!ms)return 0;
  const age=ms%(asleep?7400:4700+id*139)-1650-id*116;
  const slow=asleep?2:id===4||id===7?1.55:id===2||id===5?.8:1;
  const beat=(!asleep&&(id===1||id===5)&&age>=440?age-440:age)/slow;
  const p=Math.max(0,Math.min(1,beat/105,((asleep?2250:345)-beat)/165));
  return p*p*(3-2*p);
}

export function eyelids(c:CanvasRenderingContext2D,pose:number,x:number,y:number,scale:number,amount:number){
  if(!amount)return;
  c.save();c.translate(x,y);c.scale(scale,scale);c.shadowColor='transparent';
  for(const [cx,cy,w,h,angle,ink] of eyes[pose]){
    c.save();c.translate(cx,cy);
    // Keep the frontal kitten's lids nearly level as the eyes open.
    c.rotate(pose?angle:angle*(1-.8*amount));c.scale(w,h);
    const edge=.39-1.3*(1-amount);
    const fur=c.createRadialGradient(0,0,.5,0,0,1.53);
    fur.addColorStop(0,'#'+ink);fur.addColorStop(.46,'#'+ink);fur.addColorStop(1,'#'+ink+'00');
    c.fillStyle=fur;
    c.beginPath();c.moveTo(-1.55,-1.6);c.lineTo(1.55,-1.6);c.lineTo(1.55,edge);
    c.quadraticCurveTo(0,edge-.88,-1.55,edge);c.fill();
    // Lower lid rises to meet the arch from below.
    c.beginPath();c.moveTo(-1.55,1.6);c.lineTo(1.55,1.6);c.lineTo(1.55,edge+3.2*(1-amount)-.03);
    c.quadraticCurveTo(0,edge+3.2*(1-amount)-.91,-1.55,edge+3.2*(1-amount)-.03);c.fill();
    c.globalAlpha*=Math.min(1,Math.max(0,amount*2.5-.85));
    c.translate(0,edge-.1);
    // A tapered brush stroke, with a reflected highlight under the lid.
    const shade=c.createRadialGradient(0,-.25,.05,0,-.25,1.12);
    shade.addColorStop(0,'#39121936');shade.addColorStop(1,'#481f1200');
    c.fillStyle=shade;c.fillRect(-1.2,-1.4,2.4,2.4);
    c.fillStyle='#ffd2935c';
    c.beginPath();c.moveTo(-.9,.04);c.quadraticCurveTo(0,-.08,.9,.04);
    c.quadraticCurveTo(0,-.57,-.9,.04);c.fill();
    c.fillStyle='#30181aed';
    c.beginPath();c.moveTo(-.98,.04);c.quadraticCurveTo(-.05,-.87,.98,.04);
    c.quadraticCurveTo(.05,-.46,-.98,.04);c.fill();
    c.restore();
  }
  c.restore();
}
