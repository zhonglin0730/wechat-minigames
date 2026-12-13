import {stageFrame} from './courtyard.ts';
import {glint} from './room-life.ts';

type Brush=CanvasRenderingContext2D;
// Match the painted planes in the 508 x 1024 chapter illustrations.
export function roomAir(c:Brush,chapter:number,w:number,h:number,time:number,front:boolean){
  const frame=stageFrame(w,h);
  c.save();c.translate(frame.x,frame.y);c.scale(frame.w/508,frame.h/1024);
  if(chapter===3){
    if(!front){
      // Rain is behind the glass, never on the sofa or over a cat.
      c.beginPath();c.rect(36,271,435,237);c.clip();
      c.lineWidth=1.2;c.strokeStyle='#fceff78c';
      for(let i=0;i<18;i++){
        const t=(time/(840+170*(i%6))+i*.618)%1;
        const x=46+(i*293)%423-t*6,y=258+t*256;
        c.globalAlpha=.58*Math.sin(t*Math.PI);
        c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y+11+i%8);c.stroke();
      }
    }
  }else if(chapter===6){
    if(!front)for(let i=0;i<13;i++){
      c.globalAlpha=.56+.43*Math.sin(time/620+i*12.9);
      glint(c,21+i*37,170+(i*97)%201,2.3+i%3);
    }
  }else if(chapter===4||chapter===5){
    const spring=chapter===4;
    for(let i=0;i<(front?2:5);i++){
      const t=(time/(front?5200:8500)+.368*i+(front?.18:0))%1;
      const x=front?(i?473:39):88+(i*183)%315;
      const y=(front?430:165)+t*(front?340:433);
      c.save();c.translate(x+42*Math.sin(8*t+i*5),y);c.rotate(i+t*8);
      c.globalAlpha=Math.sin(t*Math.PI)*(front?.86:.68);
      c.scale(front?1.15:.7,Math.cos(t*13));
      c.fillStyle=spring?'#f7cafa':'#ff9a4a';
      c.beginPath();c.moveTo(0,-9);c.quadraticCurveTo(11,0,0,8);c.quadraticCurveTo(-5,2,0,-9);c.fill();
      c.restore();
    }
  }else if(!front){
    for(let i=0;i<16;i++){
      const t=(time/7300+i*.618)%1;
      c.globalAlpha=.68*Math.sin(t*Math.PI);
      c.fillStyle='#fff7b9';c.beginPath();c.arc(18+(i*223)%233+t*43,268+(i*157)%163-t*58,1+i%3*.6,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}

export function contact(c:Brush,x:number,y:number,rx:number,ry:number){
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  const pool=c.createRadialGradient(0,0,0,0,0,rx);
  pool.addColorStop(0,'#2d101588');pool.addColorStop(.68,'#381a1440');pool.addColorStop(1,'#29112800');
  c.fillStyle=pool;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore();
}
