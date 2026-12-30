import {catNames} from '../copy.ts';
import type {CatId} from '../core/types.ts';
import {courtyardCat} from './courtyard.ts';
import {blink} from './eyelids.ts';
import {contact} from './room-air.ts';
import {glint,halo,mote,yarnBall} from './room-life.ts';
import type {Cast,Rect} from './types.ts';

type Brush=CanvasRenderingContext2D;
type GuestHit=Rect&{label:string};
interface RoomPose {
  basket:number;bell:number;pencil:number;lid:number;busy:boolean;
  draw(c:Brush,art:Cast):GuestHit|undefined;
  move(c:Brush):void;
  foreground(c:Brush):void;
}
const still:RoomPose={basket:0,bell:-1,pencil:-1,lid:0,busy:false,draw(){return undefined},move(){},foreground(){}};
const ease=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x);
const pulse=(ms:number,peak:number,span:number)=>ease(1-Math.abs(ms-peak)/span);
// 小模型里的落脚点、画幅和点按中心。睡篮、靠背、笔筒等摆件保留各自的触区。
const perches=[
  [108,238,116,155],[119,233,102,155],[79,237,110,156],
  [125,235,111,151],[120,236,109,157],[290,246,109,181]
];

// 不碰物品、记忆、玩具步骤或存档。只有真正的点按才交给游戏原来的互动逻辑。
export function createRoomLife(){
  let cat:CatId=0,guest:CatId|undefined,room=0,canTouch=false;
  let greeted=-Infinity,arrived=-Infinity,lastVisit:number|undefined;
  let hour=12,hello='',firstTurn=false;
  let lastFrame=0,interrupted=-Infinity,inBasket=0,leaving=0,settledUntil=0,invite=false;
  function interrupt(){
    greeted=arrived=-Infinity;canTouch=invite=false;
    interrupted=lastFrame;leaving=inBasket;settledUntil=lastFrame+2200;
  }
  function enter(id:CatId,owned:readonly CatId[],chapter:number,clock:number,sequence:number,wallTime=clock,visit?:{hour:number;hello:string;mate?:CatId}){
    inBasket=0;interrupt();interrupted=-Infinity;
    cat=id;room=chapter;
    const friends=owned.filter(other=>other!==id);
    guest=friends.length?friends[(sequence+chapter)%friends.length]:undefined;
    hour=visit?.hour??12;hello=visit?.hello??'';
    if(visit?.mate!==undefined&&friends.includes(visit.mate))guest=visit.mate;
    firstTurn=!!visit&&guest===undefined;
    if(lastVisit===undefined?!!hello:wallTime-lastVisit>=20*60*1000)arrived=clock;
    lastVisit=wallTime;
  }
  function greet(clock:number){
    if(!canTouch||guest===undefined||clock-greeted<2100)return false;
    greeted=clock;return true;
  }
  function message(clock:number){
    if(guest!==undefined&&clock-greeted<2600)return clock-greeted<980?
      catNames[guest]+'把毛线球抛给了'+catNames[cat]:catNames[cat]+'又把毛线球拍了回去';
    if(clock-arrived<2100)return hello||catNames[cat]+'等到你啦';
    if(invite&&canTouch&&guest!==undefined)return '点点'+catNames[guest]+'，让它俩传毛线球';
    return '';
  }
  function pose(quiet:number,clock:number,reduced:boolean,blocked:boolean,placed:number):RoomPose{
    lastFrame=clock;canTouch=invite=false;
    // 让手动动作接住进篮途中的位置。自动小憩不会把摆件标成已玩，也不发回忆。
    const since=clock-interrupted;
    if(blocked&&inBasket)settledUntil=Math.max(settledUntil,clock);
    inBasket=leaving*Math.max(0,1-Math.max(0,clock-settledUntil)/820);
    if(inBasket)return {...still,busy:true,basket:inBasket};
    if(blocked)return still;
    if(since<2500)return still;
    const age=clock-greeted,phase=Math.min(quiet,age+1700)%23800;
    // 访客先在同一处落脚，等两猫抛接完才离开。减少动态下构图固定。
    const together=guest!==undefined&&(reduced||phase>=760&&phase<11800);
    const arrival=reduced?1:ease((phase-760)/580)*ease((11800-phase)/690);
    const play=together&&age<2100,returning=clock-arrived<2100;
    const solo=phase-(firstTurn&&phase<12200?3150:12200);
    if(!together&&!returning&&(reduced||solo<0||solo>=4800))return still;
    const frame={...still,busy:true};
    let dx=0,dy=0,angle=0,rise=1;
    if(together&&guest!==undefined){
      const friend=guest;
      const [x,ground,size,touch]=perches[room];
      const direction=room===5?-1:1;
      const first=reduced?0:pulse(age,260,230),second=reduced?0:pulse(age,985,240);
      const caught=reduced?0:pulse(age,1710,255);
      const step=first+caught;
      // 来客先慢眨眼，主人猫回礼。没有自动开玩，毛线球留给玩家。
      const hello=reduced||play?0:pulse(phase,2380,590);
      if(!reduced&&!play){
        const answer=pulse(phase,3110,740);
        dx=-5*direction*answer;angle=.048*direction*answer;
        frame.lid=pulse(phase,3210,360);
      }
      frame.draw=(c,art)=>{
        if(friend===0?!art.windowOrange:!art.courtyardCats)return;
        const px=x+direction*(8*step-12*(1-arrival));
        const feet=ground+(friend?size*.075:0);
        c.save();c.globalAlpha*=arrival;
        contact(c,px,ground-3,size*.42,9);
        c.translate(px,feet-11*step-8*Math.sin(arrival*Math.PI));
        c.scale((friend===4?-1:1)*direction,1);
        c.rotate(-.095*step-.05*hello);
        courtyardCat(c,art,friend,{x:-size/2,y:-size,w:size,h:size},reduced?0:Math.max(hello,blink(friend,quiet+800)));
        c.restore();
        if(!reduced&&!play&&phase<4900)mote(c,x+direction*29,touch-46,pulse(phase,2990,1270));
        if(arrival<.82)return;
        canTouch=true;
        invite=phase>5050&&phase<8300&&clock-greeted>23800;
        return {x:x-27,y:touch-26,w:54,h:52,label:'让'+catNames[friend]+'和'+catNames[cat]+'传毛线球'};
      };
      if(play){
        dx=-9*second*direction;dy=-12*second;angle=.11*second*direction;
        frame.foreground=c=>{
          const t=reduced?.5:Math.min(2,Math.max(0,(age-260)/725));
          const travel=1-Math.abs(1-t),arc=travel*(1-travel)*4;
          const start=x+direction*20,end=(room===0&&placed>=3?218:198)-direction*21;
          const px=start+(end-start)*travel,py=194-89*arc;
          c.save();c.globalAlpha*=reduced?1:ease(age/180)*ease((2100-age)/300);
          halo(c,px,py,21,'#ffc65b');yarnBall(c,px,py,direction*travel*6);
          if(reduced||step+second>.45)glint(c,px+10,py-10,4);
          c.restore();
        };
      }
    }
    if(reduced)return frame;
    if(returning&&!play){
      const welcome=pulse(clock-arrived,620,610);
      rise+=.065*welcome;dy=-9*welcome;
    }else if(!together&&solo>=0&&solo<4800){
      const a=pulse(solo,1360,1160),b=pulse(solo,3020,1150);
      const hop=pulse(solo,1620,490),drift=Math.sin(solo/410);
      if(hour>=21||hour<6){
        // 晚归时先在垫上趴下；睡篮、悬铃和铅笔都只用已经拥有的实物。
        frame.lid=ease(solo/950)*ease((4800-solo)/880);
        if(!room&&placed>=3&&!cat)frame.basket=inBasket=Math.min(1,solo/820,(4800-solo)/820);
        else{angle=.052*frame.lid;rise-=.096*frame.lid;}
      }else if(hour<11){
        dx=10*a-4*b;dy=-6*hop;angle=.085*(a-b);rise+=.07*a;
        frame.foreground=c=>mote(c,243+drift*44,175-22*a,a+b);
      }else if(!room&&placed===4&&hour>=17)frame.bell=solo;
      else if(room===1&&placed&&hour>=17)frame.pencil=solo;
      else switch(cat){
        case 0:
          if(!room&&placed>=3){
            frame.basket=inBasket=Math.min(1,solo/820,(4800-solo)/820);
            frame.lid=pulse(solo,2470,1300);
          }else{
            dx=15*a-8*b;dy=-11*hop;angle=.07*a;
            frame.foreground=c=>mote(c,261+14*drift,225-33*hop,a);
          }
          break;
        case 1:
          if(!room&&placed===4)frame.bell=solo;
          else{angle=-.14*a+.055*b;rise+=.075*a;frame.lid=pulse(solo,3070,400);}
          break;
        case 2:
          if(room===1&&placed)frame.pencil=solo;
          else{dx=-17*a+10*b;rise-=.085*a;angle=-.09*b;}
          break;
        case 3:
          dx=15*a;dy=-16*hop;angle=-.08*hop;
          frame.foreground=c=>{
            c.save();c.globalAlpha*=a;yarnBall(c,295-38*a,234-13*hop,4*a);c.restore();
          };
          break;
        case 4:
          // 踩奶时的重心交替落到左右爪。
          dx=5*Math.sin(solo/185)*(a+b);angle=dx*.009;rise-=.065*(a+b)*Math.abs(Math.cos(solo/185));
          break;
        case 5:
          dx=16*a-16*b;dy=-17*hop-9*pulse(solo,2880,430);angle=-dx*.005;
          frame.foreground=c=>mote(c,243+drift*37,102-22*hop,a+b);
          break;
        case 6:
          angle=.09*(a-b);rise+=.08*a;
          frame.foreground=c=>mote(c,197+58*drift,80+23*drift*drift,a+b);
          break;
        case 7:
          frame.lid=ease((solo-800)/570)*ease((4260-solo)/820);
          rise-=.095*frame.lid;angle=.075*frame.lid;
          break;
      }
    }
    if(dx||dy||angle||rise!==1)frame.move=c=>{
      c.translate(198+dx,250+dy);c.rotate(angle);c.scale(1,rise);c.translate(-198,-250);
    };
    return frame;
  }
  return {enter,pose,greet,message,interrupt,basket:()=>inBasket};
}
