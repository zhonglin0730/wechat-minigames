import {advanceHint,companionGoal,finisherName,nextGoal,reward} from '../core/friends.ts';
import {catNames} from '../copy.ts';
import {thresholds,type Bond,type Partner,type Habit} from '../core/orange.ts';
import {courtyardInk,courtyardTitle,courtyardPanel,courtyardCat} from './courtyard.ts';
import {disc,text} from './paint.ts';
import {halo,glint} from './room-life.ts';
import {paw,sealAt} from './match-feel.ts';
import type {Cast,Control} from './types.ts';

type C=CanvasRenderingContext2D;
const {cream,gold}=courtyardInk;
const amber='#ffb74b';

function bell(c:C,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/12,r/12);
  disc(c,0,-11,4,'#84401d');disc(c,0,-11,2,'#ffeab2');
  disc(c,0,1,13,'#6d301c');
  const shine=c.createRadialGradient(-5,-6,1,-2,-4,17);
  shine.addColorStop(0,'#fffddd');shine.addColorStop(.35,'#ffdf69');
  shine.addColorStop(.76,'#ee8b26');shine.addColorStop(1,'#a8491a');
  c.fillStyle=shine;c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();
  c.fillStyle='#ffe99d';c.fillRect(-12,-1,24,2);
  c.fillStyle='#7f361c';c.fillRect(-1,6,2,6);disc(c,0,6,2.6,'#61291a');
  disc(c,-5,-6,2,'#ffffe5');c.restore();
}

// Local coordinates follow each illustrated pose, including the mirrored desk cat.
export const collar:Cast['collar']=(c,x,y,s,pose)=>{
  c.save();c.translate(x,y);c.scale(s/100,s/100);
  c.shadowBlur=0;c.shadowOffsetY=0;c.lineCap='round';
  const front=pose==='front',jump=pose==='jump',run=pose==='run',sit=pose==='sit';
  const [ax,ay,bx,by,cx,cy]=front?[41,87,50,91,59,87]:jump?[47,56,52,65,65,60]:
    run?[31,46,48,65,70,57]:sit?[41,54,58,65,76,53]:[51,58,58,74,78,66];
  for(const [ink,w] of [['#762820',5],['#c83929',3.7],['#ff8052',1.1]] as const){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(bx,by,cx,cy);c.stroke();
  }
  bell(c,front?50:jump?59:run?55:sit?65:69,front?92:jump?65:run?65:sit?62:72,run?9:front?4.6:6);
  c.restore();
};

function progressBar(c:C,b:Bond,x:number,y:number,w:number,amount=b.xp){
  const base=thresholds[b.tier-1],end=thresholds[b.tier];
  const pct=end?Math.max(0,(amount-base)/(end-base)):1;
  c.fillStyle='#140f1c';c.fillRect(x,y,w,5);
  c.fillStyle=amber;c.fillRect(x,y,w*pct,5);
  c.fillStyle='#ffe097';c.fillRect(x,y,w*pct,1.5);
  if(pct)glint(c,x+w*pct,y+2,3);
}

export function bondTag(c:C,b:Partner,x:number,y:number,stamp:boolean,room:number){
  const name=catNames[b.id];
  const r={x,y,w:Math.min(159,room),h:44},goal=companionGoal(b);
  courtyardPanel(c,{...r,y:y+1,h:42},'tool');
  paw(c,x+13,y+14,6,stamp||b.tier>1);
  text(c,name+' Lv.'+b.tier+' ›',x+23,y+14,12,cream,'left',700);
  progressBar(c,b,x+90,y+11,r.w-101);
  text(c,goal,x+r.w/2,y+30,r.w<136?11:12,gold,'center',650);
  return {...r,id:b.id?'friend':'orange',label:name+'成长，'+b.name+'，亲密度 '+b.xp+'，'+goal};
}

export function bondGain(c:C,b:Partner,prior:Partner,x:number,y:number,age:number){
  const {id,tier}=b,name=catNames[id],added=b.xp-prior.xp;
  const evolved=b.evolved&&!prior.evolved,ready=b.ready&&!prior.ready;
  const upgrade=tier>prior.tier||evolved||ready;
  const title=ready?'可以参加毕业试炼':evolved?'已学会进阶追扑':
    tier>prior.tier?'Lv.'+tier+' · '+(tier===8||tier===9?b.name:reward(id,tier)):
    companionGoal(b);
  const k=Math.min(1,Math.max(0,(age-335)/(sealAt-335)));
  courtyardPanel(c,{x:x-144,y:y-16,w:288,h:34},upgrade?'selected':'normal');
  paw(c,x-126,y-2,8);
  text(c,added?name+'亲密 +'+added:name+' Lv.'+b.tier,x-113,y-3,13,cream,'left',700);
  text(c,title+' ›',x+132,y-3,12,gold,'right',700);
  const climbing=tier>prior.tier&&k<.76;
  const xp=climbing?prior.xp+(thresholds[prior.tier]-prior.xp)*k/.76:
    tier>prior.tier?thresholds[tier-1]+(b.xp-thresholds[tier-1])*(k-.76)/.24:prior.xp+k*added;
  progressBar(c,climbing?prior:b,x-130,y+8,260,xp);
  if(tier>prior.tier&&k>=.76&&k<1)glint(c,x+129,y+10,9*(1-k)/.24);
  if(upgrade&&k<1)glint(c,x+127,y-10,12*Math.sin(k*Math.PI));
  return {id:id?'friend':'orange',label:name+(added?'亲密度增加 '+added:' Lv.'+tier)+'，'+title,x:x-145,y:y-22,w:290,h:44};
}

function print(c:C,x:number,y:number,s:number){
  c.save();c.translate(x,y);c.rotate(-.23);
  disc(c,0,0,s,'#942f1e');c.strokeStyle='#f2bc6e';c.lineWidth=1.4;c.stroke();
  paw(c,0,0,s*.62);c.restore();
}

export function orangePage(c:C,art:Cast,b:Partner,way:Habit|undefined,stamp:boolean,w:number,top:number,bottom:number,age:number,controls:Control[],fromBook=false){
  const h=bottom-top,x=w/2,margin=Math.max(18,x-188),wide=w-margin*2;
  const compact=h<535,gap=compact?6:11,bh=compact?46:55;
  const back=bottom-52,feet=back-gap-bh,style=feet-gap-bh,gear=style-gap-bh;
  const mid=gear-(compact?66:83);
  const trail=h>=634;
  const size=Math.max(48,Math.min(w*.66,mid-top-(compact?48:trail?146:69),270));
  const cy=mid-size*.48;
  courtyardTitle(c,'小橘',x,top+(compact?23:34),compact?25:32);
  if(!fromBook){
    text(c,'档案 ›',w-margin-30,top+(compact?23:34),15,gold,'center',700);
    controls.push({id:'book',label:'成长档案',x:w-margin-66,y:top+(compact?1:12),w:72,h:44});
  }
  if(trail){
    const start=b.tier>5?5:0,atTier=b.tier-start;
    const step=wide/5,y=top+Math.min(117,85+Math.max(0,mid-top-size-146)*.45);
    c.fillStyle='#986842';c.fillRect(x-2*step,y-1,4*step,2);
    c.fillStyle=amber;c.fillRect(x-2*step,y-1,(atTier-1)*step,2);
    (start?['信物','星光','进阶','试炼','毕业']:['初见','碰爪','铃铛','习惯','乱舞']).forEach((name,i)=>{
      const at=x+(i-2)*step,on=i<atTier,now=i===atTier-1;
      disc(c,at,y,now?16:13,on?amber:'#9f8463');
      disc(c,at,y,now?14:12,now?'#9d331c':'#1c2331');
      if(on)paw(c,at,y,now?9:7);
      else text(c,String(i+start+1),at,y,13,cream);
      text(c,name,at,y+28,13,on?gold:'#d0c1ae','center',now?750:500);
    });
  }
  const r=Math.min(size*.54,wide*.39);
  halo(c,x,cy,r*1.6,'#ed9240');
  c.save();c.lineWidth=1.2;
  for(const d of [r*.93,r]){
    c.strokeStyle='#ffc47b80';c.beginPath();c.arc(x,cy,d,Math.PI*.82,Math.PI*2.18);c.stroke();
  }
  for(const sign of [-1,1])for(let i=0;i<3;i++)
    glint(c,x+sign*(r+5+14*i),cy+(i===1?-6:8),i===1?6:3);
  c.restore();
  const lift=age<650?Math.sin(Math.PI*age/650):0;
  c.save();c.translate(x,mid);c.rotate(lift*.07);
  if(art.courtyardOrange){
    c.drawImage(art.courtyardOrange,-size/2,-size*.94,size,size);
    art.collar?.(c,-size/2,-size*.94,size,'front');
    art.charm?.(c,0,0,-size*.02,size*.056);
  }else courtyardCat(c,art,0,{x:-size/2,y:-size,w:size,h:size});
  c.restore();
  if(stamp)print(c,x+r*.87,mid-12,17);
  const left=margin+6,right=w-left;
  text(c,'Lv.'+b.tier+'  '+b.name,left,mid+14,compact?14:17,cream,'left',750);
  text(c,'亲密度 '+b.xp+(b.left?' / '+thresholds[b.tier]:b.tier<10?' · 待毕业':' · 满级'),right,mid+14,13,gold,'right',600);
  progressBar(c,b,left,mid+27,right-left);
  const why=b.tier===10?finisherName(b)+' · 优先追击揭开的牌':b.ready?'去成长档案参加毕业试炼':
    advanceHint(b)??(b.tier>=8?'去档案查看毕业条件':b.tier===7?'升到 Lv.8 后，达成训练目标可进阶':
      (b.tier>=5?finisherName(b)+' · ':'')+'再攒 '+b.left+' 点，解锁'+nextGoal(b));
  text(c,why,x,mid+(compact?47:52),13,gold,'center',650);
  if(!compact)text(c,b.left?'带小橘过关 +10 · 重玩只补差额 · 新回忆 +4':
    stamp?'小橘把金爪印留在了合照上':'去窗台碰爪，留下金爪印',x,mid+70,12,cream);
  const line=(id:string,y:number,label:string,value:string,lock:number)=>{
    const disabled=b.tier<lock;
    const box={x:margin,y,w:wide,h:bh};
    courtyardPanel(c,box,disabled?'muted':'normal');
    text(c,label,margin+47,y+bh/2,15,disabled?'#d2c3ab':cream,'left',700);
    text(c,disabled?'Lv.'+lock+' 解锁':value,w-margin-15,y+bh/2,14,gold,'right',650);
    controls.push({...box,id,label:label+'，'+(disabled?lock+' 级解锁':value),disabled});
  };
  line('orange-bell',gear,'铃铛项圈',art.collar?'摘下':'戴上',3);
  bell(c,margin+25,gear+bh/2,11);
  const ww=(wide-gap)/2;
  for(const [i,choice] of (['peel','relay'] as const).entries()){
    const active=way===choice,disabled=b.tier<4;
    const box={x:margin+i*(ww+gap),y:style,w:ww,h:bh};
    courtyardPanel(c,box,disabled?'muted':active?'selected':'normal');
    const title=i?'接力高手':'拆层高手';
    const detail=disabled?'Lv.4 解锁':i?'优先揭出能连的牌':'优先多揭几张牌';
    text(c,(active?'✓ ':'')+title,box.x+ww/2,style+bh*.34,15,active?gold:cream,'center',700);
    text(c,detail,box.x+ww/2,style+bh*.72,12,active?cream:gold);
    controls.push({...box,id:'orange-'+choice,label:title+'，'+detail,disabled,pressed:active});
  }
  line('orange-room',feet,b.tier>=5?'金爪印':'去窗台碰爪',b.tier>=5?'去碰爪 ›':'去猫屋 ›',2);
  paw(c,margin+24,feet+bh*.5,11);
  const label=b.tier<4?'8 连击、完整必杀各 +2':way?'再点一次恢复自由扑抓':'自由扑抓 · 可选一种习惯';
  text(c,label,w-margin,back+20,12,gold,'right');
  text(c,'‹ 返回',margin+33,back+20,16,cream);
  controls.push({id:'orange-back',label:'返回',x:margin-6,y:back,w:82,h:44});
}

// The second tap meets an actual paw, above the cat and clear of the furniture.
export function highFive(c:C,x:number,y:number,age:number,hit:number,master:boolean,still:boolean,rest:boolean,scale:number){
  const won=hit>=0,beat=won?Math.min(1,hit/800):0;
  const pulse=still?0:won?Math.sin(beat*Math.PI):Math.sin(age/200)*.28;
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(!won){
    const reach=still?1:1-(1-Math.min(age/300,1))**3;
    const dx=rest?-35:26,dy=rest?12:43;
    c.translate(dx*(1-reach),dy*(1-reach));
    c.save();c.lineCap='round';
    const fur=c.createLinearGradient(-8,32,16,7);
    fur.addColorStop(0,'#b44619');fur.addColorStop(.45,'#ed8833');fur.addColorStop(1,'#ffcf86');
    c.lineWidth=rest?19:23;c.strokeStyle=fur;c.beginPath();c.moveTo(dx*reach,dy*reach);
    c.quadraticCurveTo(0,dy*.76*reach,0,0);c.stroke();
    if(!rest){
      c.strokeStyle='#c75924';c.lineWidth=4;
      c.beginPath();c.moveTo(1,34*reach);c.quadraticCurveTo(7,32*reach,12,27*reach);c.stroke();
      c.strokeStyle='#ffe1ad';c.lineWidth=20;c.beginPath();c.moveTo(1,15*reach);c.lineTo(0,2);c.stroke();
    }
    c.restore();
  }
  c.rotate(-.16+pulse*.18);
  if(won){
    halo(c,0,0,40+pulse*22);
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);glint(c,0,29+pulse*20,4+pulse*3);
    }
  }
  c.scale(1+pulse*.15,1+pulse*.15);
  if(master&&won)print(c,0,0,23);
  else{
    disc(c,0,3,21,'#8b4629');disc(c,0,2,20,'#ffe8b2');
    const pad=(x:number,y:number,r:number)=>{
      const gradient=c.createRadialGradient(x-2,y-2,1,x,y,r);
      gradient.addColorStop(0,'#ffbaa0');gradient.addColorStop(.6,'#f48c6a');gradient.addColorStop(1,'#be5136');
      c.fillStyle=gradient;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    for(let i=-1;i<=1;i++){
      const py=-11+Math.abs(i)*4;
      disc(c,i*12,py,9.5,'#c36e40');disc(c,i*12,py+.8,9,'#fff3d9');pad(i*12,py,4.6);
    }
    disc(c,-6,10,5,'#df7459');disc(c,6,10,5,'#df7459');pad(0,7,9);
  }
  c.restore();
}
