'use strict';
const {mount}=require('./runtime');
const canvas=document.querySelector('canvas'), access=document.getElementById('controls');
const trial=new URLSearchParams(window.location.search).get('trial');
const buyerDemo=['buyer','engraving','pickup'].includes(trial);
const key=(buyerDemo || ['counterpress','venue14'].includes(trial))?'quiz-ticket-v1-'+trial:'quiz-ticket-v1';
let audio, app;
function cue(kind) {
  if(!audio)return;
  const pattern={right:[540,810],wrong:[195,135],finish:[440,550,660,880],
    roll:[320,480,360,560],pick:[660],step:[784],double:[660,880,1100]}[kind];
  pattern.forEach((freq,i)=>{
    const when=audio.currentTime+i*.07, osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='triangle';osc.frequency.value=freq;
    gain.gain.setValueAtTime(.045,when);gain.gain.exponentialRampToValueAtTime(.001,when+.095);
    osc.connect(gain);gain.connect(audio.destination);osc.start(when);osc.stop(when+.1);
  });
}
function audioOn(){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function hasChoices(model){return model.type==='quiz'||model.type==='invitation';}
function changed(m){
  access.replaceChildren();
  const awarding=m.type==='invitation';
  const verdict=m.type==='feedback'
    ?(m.picked===m.answer?'答对了':'正确答案是'+m.options[m.answer]) : '';
  document.getElementById('status').textContent=[
    m.kicker,awarding&&m.title,m.invitationLabel,m.source?.label,m.source?.text,
    !awarding&&m.title,m.body,verdict,m.explanation
  ].filter(Boolean).join('。');
  const items=[...(hasChoices(m)?m.options.map((label,i)=>({id:'opt'+i,label,key:i})).filter((_,i)=>!m.hidden?.includes(i)):[]),...m.actions];
  if(!m.bay&&m.type!=='home'&&!items.some(a=>a.id==='home'))items.push({id:'home',label:'返回机台'});
  for(const item of items){const b=document.createElement('button');b.textContent=item.label;b.dataset.action=item.id;
    if(item.detail)b.setAttribute('aria-description',item.detail);
    if(item.key!==undefined)b.setAttribute('aria-keyshortcuts',(item.key+1)+' '+String.fromCharCode(65+item.key));
    const hit=app.buttons().findLast(h=>h.id===item.id);
    if(hit)Object.assign(b.style,{left:hit.x+'px',top:hit.y+'px',width:hit.w+'px',height:hit.h+'px'});
    b.onclick=()=>{audioOn();app.activate(item.id);};access.appendChild(b);}
}
function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved?.version===1)return saved;
  }catch{}
  if(buyerDemo)return JSON.parse(document.getElementById(trial+'-checkpoint').textContent);
  return null;
}
app=mount({canvas,load,classic:buyerDemo||['classic','counterpress','venue14'].includes(trial),
  reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  image:file=>document.getElementById(file),
  save(s){try{localStorage.setItem(key,JSON.stringify(s));}catch{document.getElementById('notice').textContent='当前浏览器未保存进度';}},
  size:()=>({width:canvas.clientWidth,height:canvas.clientHeight,ratio:Math.min(devicePixelRatio||1,2),top:Math.max(0,(window.__wxSafeArea&&window.__wxSafeArea.topHudY)||0),bottom:0}),
  frame:requestAnimationFrame.bind(window),cue,changed});
if(buyerDemo)app.activate('job/retail');
canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();app.press(e.clientX-r.left,e.clientY-r.top);});
canvas.addEventListener('pointercancel',()=>app.cancel());
document.addEventListener('visibilitychange',()=>document.hidden?app.hide():app.show());
window.addEventListener('pagehide',app.hide);
window.addEventListener('pageshow',app.show);
canvas.addEventListener('pointerup',e=>{audioOn();const r=canvas.getBoundingClientRect();app.tap(e.clientX-r.left,e.clientY-r.top);});
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  const m=app.model(),key=e.key.toUpperCase();
  const i=/^[1-4]$/.test(key)?Number(key)-1:'ABCD'.indexOf(key);
  let id;
  if(hasChoices(m) && i>=0 && e.key.length===1 && !m.hidden?.includes(i))id='opt'+i;
  if(m.bay && e.key==='Escape')id=m.paused?'resume':'pause';
  if(m.bay && m.phase==='choose' && i>=0 && m.actions.some(a=>a.id==='route'+i))id='route'+i;
  if(e.target.tagName!=='BUTTON' && (e.key==='Enter'||e.code==='Space')){
    if(m.bay && m.phase==='ready' && !m.paused)id='roll';
    if(!m.bay && m.type==='feedback')id='next';
  }
  if(id){e.preventDefault();audioOn();app.activate(id);}
});
function layout(){app.paint();changed(app.model());}
window.addEventListener('resize',layout);layout();
