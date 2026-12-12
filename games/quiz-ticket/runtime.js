'use strict';
const {createGame} = require('./engine');
const {draw} = require('./cabinet');
const {createBay,walkPosition,places} = require('./bay');
const {drawBay,stopText,finishText,nextPlace} = require('./bay-view');

function mount(env) {
  const game = createGame(env.load()), save = game.state;
  const bay = createBay(save.bay), s = save.bay = bay.state;
  const prefs = save.bayPrefs ||= {quiet:false, reduced:!!env.reduced};
  const log = save.bayLog ||= {};
  const ctx = env.canvas.getContext('2d');
  const art = {};
  let active = !env.classic && !save.atCabinet;
  let hits=[], pressed='', hidden=false, queued=false, failed=false, downAt=null;
  let last=Date.now(), clock=last;
  // 再掷会重置按钮动效，海面上的追船沿用自己的时钟。读档直接显示靠岸。
  let chaseMs=Infinity;
  if(s.ms)bay.act('pause');

  function loadImage(name,file){
    const img=env.image(file);
    function loaded(){art[name]=img;request();}
    img.onload=loaded;
    img.onerror=()=>{failed=true;request();};
    if(!img.src)img.src=file;
    else if(img.complete && img.naturalWidth)loaded();
  }
  loadImage('map','bay.jpg');
  loadImage('boy','zhou.png');

  function model(){
    if(!active){
      const m=game.model();
      if(m.type==='home')m.actions.unshift({id:'bay',label:'海湾小学',detail:'掷骰选科 · 第 '+s.pos+' 格'});
      return m;
    }
    const playing=!s.paused && (s.phase==='quiz'||s.phase==='feedback');
    return {type:playing?s.phase:'bay',bay:true,phase:s.phase,paused:s.paused,
      kicker:'海湾小学 '+s.pos+'/12',title:s.paused?'已暂停':playing?s.question.text:
        ({ready:'掷骰选科',rolling:'掷骰中',choose:'挑一科，三题两胜',walking:'前进 '+(s.landing-s.pos)+' 格',failed:'再试一次',finish:'到校啦'})[s.phase],
      body:s.paused?'':s.phase==='ready'?stopText(s):s.phase==='finish'?finishText(s)+'。'+nextPlace(s):'',
      options:playing?s.question.options:[],hidden:playing?s.question.hidden:[],answer:s.question?.answer,picked:s.picked,
      explanation:playing&&s.phase==='feedback'?s.question.hint:'',
      actions:hits.filter(h=>!h.tile&&!h.id.startsWith('opt')).map(({id,label})=>({id,label}))};
  }
  function request(){
    if(queued||hidden)return;
    queued=true;
    env.frame(()=>{queued=false;if(!hidden)paint();});
  }
  function cue(name){if(!prefs.quiet)env.cue(name);}
  function saveChange(){
    last=Date.now();
    env.save(save);
  }
  function enterPhase(){
    if(s.phase==='rolling'){
      cue('roll');
      if(s.stops.length===1 && log.firstStop && !log.secondRoll)
        log.secondRoll={at:Date.now(),session:save.sessions};
    }else if(s.phase==='quiz' && s.results.length===0)cue('pick');
    else if(s.phase==='feedback'){
      const n=s.results.length;
      cue(!s.results[n-1]?'wrong':s.results[n-2]?'double':'right');
    }else if(s.phase==='finish')cue('finish');
    else if(s.phase==='ready'){
      if(s.pos===10&&s.sail==='chased')chaseMs=0;
      if(s.reward)cue('double');
      else if(places.includes(s.pos))cue('right');
      if(s.stops.length===1)log.firstStop ||= {at:Date.now(),session:save.sessions};
    }
    saveChange();
  }
  // 前台计时用实际经过的时间。按键也先对时，以免超时后仍能抢答。
  function sync(now){
    const dt=now-clock;
    clock=now;
    if(!active||s.paused||hidden)return false;
    chaseMs+=dt;
    if(!s.ms)return false;
    const before=s.phase==='walking'?Math.floor(walkPosition(s)):null;
    const changed=bay.tick(dt);
    if(changed){pressed='';enterPhase();}
    else if(before!==null && Math.floor(walkPosition(s))>before)cue('step');
    return changed;
  }
  function paint(){
    const {width,height,ratio,top,bottom}=env.size();
    if(width<=0||height<=top+bottom)return;
    const bw=Math.round(width*ratio), bh=Math.round(height*ratio);
    if(env.canvas.width!==bw)env.canvas.width=bw;
    if(env.canvas.height!==bh)env.canvas.height=bh;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle=active?'#2284bf':'#152e2a';ctx.fillRect(0,0,width,height);
    ctx.translate(0,top);
    const now=Date.now(), change=sync(now), elapsed=now-last;
    const firstLoad=active && !hits.length;
    if(active){
      hits=drawBay(ctx,width,height-top-bottom,s,art,prefs,pressed,elapsed,failed,chaseMs);
      if(!s.paused && (s.ms || (!prefs.reduced && elapsed<1300)))request();
    }else{
      hits=draw(ctx,width,height-top-bottom,model(),elapsed);
      if(elapsed<360)request();
    }
    for(const h of hits)h.y+=top;
    if(change||(firstLoad&&hits.length))env.changed(model());
  }
  function activate(id){
    if(hidden)return;
    pressed='';
    if(sync(Date.now())){paint();env.changed(model());return;}
    if(active && id==='classic' && (s.paused||failed)){
      active=false;save.atCabinet=true;
      game.click('home');
    }else if(!active && id==='bay'){
      active=true;save.atCabinet=false;
      if(s.paused)bay.act('resume');
    }else if(active){
      if(s.paused && (id==='quiet'||id==='reduced')){
        prefs[id]=!prefs[id];
        if(id==='quiet')cue('pick');
      }else{
        if(!bay.act(id))return;
        if(id!=='pause' && id!=='resume'){
          enterPhase();paint();env.changed(model());return;
        }
      }
    }else{
      const before=game.model();
      game.click(id);
      const after=game.model();
      if((before.type==='quiz'||before.type==='invitation') && after.type==='feedback')
        cue(after.answer===after.picked?'right':'wrong');
      else if(['result','invitation'].includes(after.type) && before.type!==after.type)cue('finish');
    }
    saveChange();paint();env.changed(model());
  }
  function hit(x,y){
    // 邻近桥面点击区会相交，归到最近的科目中心。
    let nearest, distance=Infinity;
    for(const h of hits){
      if(x<h.x||y<h.y||x>=h.x+h.w||y>=h.y+h.h)continue;
      const d=(x-h.x-h.w/2)**2+(y-h.y-h.h/2)**2;
      if(d<distance){nearest=h;distance=d;}
    }
    return nearest;
  }
  function cancel(){downAt=null;if(pressed){pressed='';paint();}}
  function hide(){
    if(hidden)return;
    sync(Date.now());hidden=true;pressed='';downAt=null;
    if(active && s.ms){bay.act('pause');env.save(save);}
  }
  function show(){
    if(!hidden)return;
    clock=Date.now();hidden=false;paint();env.changed(model());
  }
  return {paint,activate,model,buttons:()=>hits,hide,show,cancel,
    press(x,y){
      if(!active)return;
      downAt={phase:s.phase,id:hit(x,y)?.id};
      pressed=downAt.id||'';
      if(pressed)paint();
    },
    tap(x,y){
      const h=hit(x,y), start=downAt;
      downAt=null;
      // 手指不能从揭晓画面一直按到下一题，也不能双点选科误答下方的 D。
      if(!h||(start&&(start.phase!==s.phase||start.id!==h.id))||
         (active && s.phase==='quiz' && h.id.startsWith('opt') && Date.now()-last<155)){
        cancel();return;
      }
      activate(h.id);
    }};
}
module.exports={mount};
