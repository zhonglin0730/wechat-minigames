// 仅由 A3 冻结构建的 URL 开关加载；不进入常规 Web / 微信依赖图。
export function participantFrom(search) {
  const id = new URLSearchParams(search).get('a3');
  if (id === null) return null;
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(id)) throw Error('试玩编号须为 1—32 位字母、数字、下划线或短横线');
  return id;
}

export function sceneOf(s) {
  return {screen:s.screen, elapsed_ms:Math.round(s.elapsedMs), removed:s.removed,
    tray:s.mainTray?.tray.map(id=>({id,color:s.ribbons.find(r=>r.id===id)?.color})),
    capacity:s.mainTray?.capacity, packed:s.mainTray?.packed, available:s.available,
    blockers:s.blockers, ribbons:s.ribbons, assist:s.mainTray?.assist};
}

export class A3Recorder {
  constructor(participant, kind, buildSha, saved, now=Date.now) {
    this.now=now;
    this.data=saved??{schema:'a3-v1',participant_id:participant,data_kind:kind,build_sha:buildSha,
      created_at:now(),events:[],attempts:{}};
    if(this.data.schema!=='a3-v1'||this.data.participant_id!==participant||this.data.build_sha!==buildSha||this.data.data_kind!==kind)
      throw Error('记录版本或编号不匹配，请保留原文件并更换编号');
    this.current=null;
  }
  emit(event,s,extra={}) {
    const attempt=s?.challengeId?this.data.attempts[s.challengeId]:this.current;
    const row={event_id:`${this.data.participant_id}:${this.data.events.length+1}`,data_kind:this.data.data_kind,participant_id:this.data.participant_id,build_sha:this.data.build_sha,
      level:attempt?.level??'',attempt_id:attempt?.id??'',event,at_ms:this.now()-this.data.created_at,
      ...(s?{scene:sceneOf(s)}:{}),...extra};
    this.data.events.push(row);return row;
  }
  observe(s) {
    if(!s?.challengeId||!s.mainTray||s.level<1||s.level>8)return;
    let attempt=this.data.attempts[s.challengeId];
    if(!attempt){
      const n=Object.values(this.data.attempts).filter(a=>a.level===s.level).length+1;
      attempt={id:`${this.data.participant_id}-L${String(s.level).padStart(2,'0')}-A${String(n).padStart(2,'0')}`,level:s.level};
      this.data.attempts[s.challengeId]=attempt;
      this.emit('start',s,{observation:s.snapshotDiagnostic?.restored?'从已有存档进入；非空白首尝':''});
    }
    this.current=attempt;
    if(this.previous?.challengeId===s.challengeId&&this.previous.screen!==s.screen){
      const event={win:'clear',timeout:'timeout',deadlock:'deadlock',home:'exit',pause:'pause'}[s.screen];
      if(event)this.emit(event,s);
      if(s.screen==='playing'&&['pause','home','deadlock'].includes(this.previous.screen))this.emit('resume',s);
    } else if(!this.previous&&s.snapshotDiagnostic?.restored)this.emit('resume',s,{observation:'冷恢复，沿用原尝试'});
    this.previous={challengeId:s.challengeId,screen:s.screen};
  }
  down(s,p) {
    this.observe(s);
    if(!s?.mainTray||s.level>8)return;
    const c=s.controls.find(c=>!c.disabled&&p.x>=c.x*s.viewport.unit&&p.x<=(c.x+c.w)*s.viewport.unit&&p.y>=c.y*s.viewport.unit&&p.y<=(c.y+c.h)*s.viewport.unit);
    this.pending={s,p,control:c?.id};
    const attempt=this.data.attempts[s.challengeId];
    if(s.screen==='playing'&&attempt&&!attempt.touched){attempt.touched=true;this.emit('first_touch',s,p);}
  }
  up(s,p,cancelled=false) {
    const pending=this.pending;this.pending=null;
    if(!pending)return;
    const {s:before,control}=pending;
    if(!this.data.attempts[before.challengeId]){this.observe(s);return;}
    const taken=s.removed.filter(id=>!before.removed.includes(id));
    const blocked=s.mistakes.errors>before.mistakes.errors;
    const event=cancelled?'cancel':control?'control':taken.length?'take':blocked?'blocked':'ineffective';
    this.emit(event,before,{...p,down_x:pending.p.x,down_y:pending.p.y,control:control??'',
      ribbon_id:taken[0]??(blocked?s.feedback.shaken??'':''),after:sceneOf(s)});
    if(!cancelled&&control==='assist-confirm'&&before.mainTray.assist&&!s.mainTray.assist&&s.storageSaved)
      this.emit(before.mainTray.assist,before,{after:sceneOf(s)});
    if(!cancelled&&['restart','replay'].includes(control)&&before.challengeId!==s.challengeId)this.emit('restart',before);
    if(!cancelled&&before.screen==='win'&&control)this.emit('reward',before,{reward_destination:control,after:sceneOf(s)});
    this.observe(s);
  }
}

export async function bootA3() {
  const participant=participantFrom(location.search);
  if(!participant)return;
  const query=new URLSearchParams(location.search),key=`a3:record:${participant}`;
  const kind=query.get('a3kind')==='tool'?'tool':'natural';
  const version=await fetch('./a3-version.json').then(r=>{if(!r.ok)throw Error('冻结版本信息读取失败');return r.json();});
  if(query.get('fresh')==='1'){
    if(localStorage.getItem(key))throw Error('此编号已有记录，请先导出并更换编号');
    // 包括旧纸艺迁移来源；仅在专用试玩 origin 上使用，不清除其他站点和 A3 记录。
    for(const k of Object.keys(localStorage))if(k.startsWith('roll-it-clean:'))localStorage.removeItem(k);
    query.delete('fresh');history.replaceState(null,'',`${location.pathname}?${query}`);
  }
  const raw=localStorage.getItem(key),recorder=new A3Recorder(participant,kind,version.source_sha256,raw?JSON.parse(raw):undefined);
  const button=document.createElement('button');button.id='a3-export';button.textContent='导出记录';
  Object.assign(button.style,{position:'fixed',right:'8px',bottom:'max(8px, env(safe-area-inset-bottom))',width:'88px',height:'44px',zIndex:'20',
    color:'#285b52',background:'#f7eedb',border:'1px solid #285b52',borderRadius:'4px',fontSize:'14px'});
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(recorder.data));}catch{button.textContent='存储失败·导出';button.style.width='120px';}};
  recorder.emit('session',null,{device:navigator.userAgent,browser:navigator.userAgent,
    observation:`屏幕 ${innerWidth}×${innerHeight}，DPR ${devicePixelRatio}；设备型号由主持补记`});save();
  const poll=()=>{const s=window.__game;if(!s)return;const n=recorder.data.events.length;recorder.observe(s);
    button.hidden=!['home','pause'].includes(s.screen);if(n!==recorder.data.events.length)save();};
  const point=e=>{const r=document.getElementById('game').getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,pointer_type:e.pointerType};};
  document.addEventListener('pointerdown',e=>{if(e.button===0&&document.getElementById('app').contains(e.target)){recorder.down(window.__game,point(e));save();}},true);
  const end=(e,cancelled)=>{if(!recorder.pending)return;const p=point(e);queueMicrotask(()=>{recorder.up(window.__game,p,cancelled);save();poll();});};
  // 在 root 的提交监听器之后读取结果；捕获阶段的微任务会早于游戏提交。
  document.addEventListener('pointerup',e=>end(e,false));
  document.addEventListener('pointercancel',e=>end(e,true));
  addEventListener('pagehide',()=>{recorder.emit('pagehide',window.__game,{observation:'页面离开或刷新，不等同于主动退出'});save();});
  button.addEventListener('click',()=>{poll();recorder.emit('export',window.__game);save();
    const url=URL.createObjectURL(new Blob([JSON.stringify(recorder.data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download=`a3-${participant}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  document.body.append(button);setInterval(poll,250);
}
