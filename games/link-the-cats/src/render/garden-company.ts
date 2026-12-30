import {catNames,sceneNames} from '../copy.ts';
import {destination,travelId,voyageStart} from '../core/itinerary.ts';
import {routesFor,type Memories} from '../core/memories.ts';
import type {CatId} from '../core/types.ts';
import {butterfly} from './courtyard.ts';
import {toy} from './friend-art.ts';
import {glint,halo,yarnBall} from './room-life.ts';

type C=CanvasRenderingContext2D;
export type GardenRecord={practice?:number;orange?:number;letter?:CatId;keepsake?:true};
type Story={line:string;room?:number};
export const habits=['盯上了金蝶','仰头等花落','把光点藏进爪子','一爪拍回毛线球','翻身晒晒肚皮','追着泡泡跑','把流星叼了回来','给星星牵了条线'];

// A replay with a different cat can leave two names on one board. A star
// rating alone is never evidence that either of them was there.
export function gardenCompany(n:number,records:Record<string,GardenRecord>,memories?:Memories){
  const visits=catNames.map((name,i)=>{
    const id=i as CatId;
    const saved=routesFor(memories,id).filter((_,slot)=>(memories?.[id]?.savedMask??0)&(1<<slot));
    const stories:Story[]=saved.map(r=>({line:name+'的「'+r.title+'」 · '+sceneNames[r.chapter],room:r.chapter}));
    return {saved,stories,shared:new Uint16Array(8),boards:0,letter:0};
  });
  for(let level=1;level<=n;level++){
    const record=records[travelId(level)];
    if(!record)continue;
    if(level>=voyageStart&&record.letter!==undefined)visits[record.letter].letter=level;
    if(!record.practice&&!record.orange)continue;
    const played=(record.practice??0)|Number(!!record.orange);
    for(let i=0;i<8;i++)if(played&(1<<(i*3))){
      visits[i].boards++;
      for(let j=0;j<i;j++)if(played&(1<<(j*3))){
        visits[i].shared[j]=visits[j].shared[i]=level;
      }
    }
  }
  for(const [i,v] of visits.entries()){
    if(v.letter)v.stories.push({line:catNames[i]+'曾在'+destination(v.letter)+'送信'});
    if(v.boards)v.stories.push({line:catNames[i]+'陪你闯过了 '+v.boards+' 关'});
  }
  const affinity=visits.map((a,i)=>visits.map((b,j)=>{
    if(i===j)return 0;
    if(a.shared[j]||a.saved.some(r=>b.saved.some(q=>q.action===r.action)))return 2;
    return a.stories.length&&b.stories.length?1:0;
  }));
  const friends=(id:CatId,all:readonly CatId[])=>all.filter(cat=>cat!==id).sort((a,b)=>
    affinity[id][b]-affinity[id][a]||visits[id].shared[b]-visits[id].shared[a]);
  function recall(id:CatId,other:CatId|undefined,index:number):Story|undefined{
    const {stories,shared}=visits[id];
    const board=other===undefined?0:shared[other];
    if(other!==undefined&&board){
      const slot=index%(stories.length+1);
      // The shared route comes after the first saved scene, before generic totals.
      const at=Number(visits[id].saved.length>0);
      if(slot===at)return {line:catNames[id]+'和'+catNames[other]+'都闯过第 '+board+' 关'};
      return stories[slot-Number(slot>at)];
    }
    if(stories.length)return stories[index%stories.length];
  }
  return {friends,affinity,recall};
}

// Local coordinates are anchored between the forward paws. A familiar
// neighbour catches the toy on the second beat instead of just watching.
export function habitArt(c:C,id:CatId,t:number,size:number,right:boolean,solo:boolean,reply:boolean){
  const beat=Math.sin(t*Math.PI),arc=Math.sin(Math.PI*Math.min(1,t*1.55));
  const side=reply?-Math.sin(2*Math.PI*t)*18:0;
  c.save();c.scale((right?-1:1)*size/158,size/158);
  c.globalAlpha*=Math.min(1,t*10,(1-t)*7);
  c.translate((solo?40:0)+side,0);
  switch(id){
    case 0:
      butterfly(c,19*Math.sin(t*8),-95-52*arc+12*Math.cos(16*t),t*12);
      break;
    case 1:
      for(let i=0;i<3;i++){
        const f=Math.max(0,(t-i*.11)*1.28);
        if(!f||f>1)continue;
        c.save();c.globalAlpha*=Math.min(1,f*10,(1-f)*6);
        c.translate(8+Math.sin(f*7+i)*20,-160+135*f);c.rotate(f*5+i);
        toy(c,1,0,0,i?8:12,0);c.restore();
      }
      break;
    case 2:
      toy(c,2,34*Math.sin(t*10),-13-20*Math.abs(Math.sin(t*9)),14,0);
      break;
    case 3:
      yarnBall(c,43*Math.sin(t*7),-12-51*Math.abs(Math.sin(t*7))*(1-t),t*13);
      break;
    case 4:
      for(let i=0;i<3;i++)if(t>i*.16)toy(c,4,i*15-18,-64-i*21-t*44,11+beat*4,0);
      break;
    case 5:
      for(let i=0;i<3;i++){
        const f=t*1.3-i*.17;
        if(f>0&&f<.86)toy(c,5,Math.cos(f*9+i)*20,-42-f*120,5+13*f,0);
        else if(f>=.86&&f<1)glint(c,Math.cos(.86*9+i)*20,-145,9*(1-f)/.14);
      }
      break;
    case 6:
      if(t<.44){
        const u=t/.44;
        for(let i=4;i>=0;i--)glint(c,51-66*u+i*5,-162+103*u-i*7,i?4-i*.72:10);
      }else halo(c,-13,-54,25);
      break;
    case 7:
      c.strokeStyle='#ffe9b4';c.lineWidth=1.8;c.beginPath();c.moveTo(-24,-126);
      c.lineTo(-24+48*Math.min(1,t*2),-126-19*Math.min(1,t*2));c.stroke();
      for(const dir of [-1,1])if(dir<0||t>=.45){
        const y=-135-dir*9;halo(c,24*dir,y,19);glint(c,24*dir,y,6+beat*4);
      }
  }
  c.restore();
}

export function littleHabit(c:C,id:CatId,x:number,y:number,size:number,age:number,right:boolean,still:boolean){
  if(age>=2500)return;
  c.save();c.translate(x,y);
  habitArt(c,id,still?.43:age/2500,size*.88,right,true,false);
  c.restore();
}
