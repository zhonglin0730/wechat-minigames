import type { CatId } from '../core/types.ts';
import type { Art, Rect, MakeSurface } from './types.ts';
export const color = { paper: '#f5f0e4', ink: '#263e38', muted: '#828678', green: '#1e503e', red: '#b84d32', ochre: '#bb9248', line: '#d8c8ab' };
export function text(c: CanvasRenderingContext2D, value: string, x: number, y: number, size = 16, ink = color.ink, align: CanvasTextAlign = 'center', weight = 500) {
  c.font = weight + ' ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(value, x, y);
}
export function disc(c:CanvasRenderingContext2D,x:number,y:number,r:number,fill:string){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
export function cut(c: CanvasRenderingContext2D, r: Rect, corner = 5) {
  const k = Math.min(corner, r.w / 4, r.h / 4);
  c.beginPath(); c.moveTo(r.x + k, r.y); c.lineTo(r.x + r.w - k, r.y); c.lineTo(r.x + r.w, r.y + k);
  c.lineTo(r.x + r.w, r.y + r.h - k); c.lineTo(r.x + r.w - k, r.y + r.h); c.lineTo(r.x + k, r.y + r.h);
  c.lineTo(r.x, r.y + r.h - k); c.lineTo(r.x, r.y + k); c.closePath();
}
export function material(c: CanvasRenderingContext2D, art: Art, r: Rect, index = 6, alpha = 1) {
  c.save(); c.globalAlpha *= alpha;
  const cw = art.materials.width / 4, ch = art.materials.height / 2, tile = 96;
  for (let y = r.y; y < r.y + r.h; y += tile) for (let x = r.x; x < r.x + r.w; x += tile) {
    const w = Math.min(tile, r.x + r.w - x), h = Math.min(tile, r.y + r.h - y);
    c.drawImage(art.materials, index % 4 * cw + 2, Math.floor(index / 4) * ch + 2, (cw - 4) * w / tile, (ch - 4) * h / tile, x, y, w, h);
  }
  c.restore();
}
export function panel(c: CanvasRenderingContext2D, art: Art, r: Rect, selected = false) {
  c.save(); cut(c, r, 5); c.shadowColor = '#644c2c25'; c.shadowBlur = 4; c.shadowOffsetY = 2;
  c.fillStyle = selected ? '#e5eddf' : '#fff7e8'; c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = selected ? color.green : '#cbb89a80'; c.lineWidth = selected ? 1.7 : .7; c.stroke();
  c.clip(); material(c, art, r, 6, .36); c.restore();
}
export function button(c: CanvasRenderingContext2D, art: Art, r: Rect, label: string, primary = false, disabled = false, size = 18) {
  c.save(); cut(c, { ...r, y: r.y + 3 }, primary ? 9 : 5); c.fillStyle = '#a8906d88'; c.fill();
  cut(c, r, primary ? 9 : 5); c.fillStyle = disabled ? '#e1d7c2' : primary ? color.green : '#fff6e5'; c.fill();
  c.strokeStyle = primary ? '#153b2f' : '#c5ac83'; c.lineWidth = .9; c.stroke();
  c.clip(); material(c, art, r, primary ? 2 : 6, primary ? .2 : .28); c.restore();
  text(c, label, r.x + r.w / 2, r.y + r.h / 2, size, disabled ? '#a09784' : primary ? '#fff2d7' : color.green, 'center', primary ? 700 : 500);
}
export function catFace(c: CanvasRenderingContext2D, art: Art, id: CatId, r: Rect) {
  const atlas = art.heads;
  const cell = atlas.width / 4, size = Math.min(r.w,r.h);
  c.drawImage(atlas, id % 4 * cell, Math.floor(id / 4) * cell, cell, cell,
    r.x + (r.w-size)/2, r.y + (r.h-size)/2, size, size);
}
export function tile(c: CanvasRenderingContext2D, art: Art, id: CatId, r: Rect, selected = false) {
  panel(c, art, r, selected);
  catFace(c, art, id, r);
}

// 分层烘焙。被盖住的牌留在窗影里，明牌迎光，牌的轮廓、层纸厚度与明度一起区分。
export function faceColumn(z:number,exposed:boolean,selected:boolean){
  return selected?4:(exposed?2:0)+Number(z>0);
}

export function createLayerFaces(make: MakeSurface, art: Art, cell: number) {
  const pad=7, stride=cell+2*pad, scale=2;
  const surface=make(stride*5*scale,stride*8*scale), c=surface.ctx;
  c.scale(scale,scale);
  // All eight cats share one paper blank for each state. Stamp it into
  // the atlas before adding the faces so the shadows are drawn five times.
  const paperTile=make(stride*scale,stride*scale),base=paperTile.ctx;
  base.scale(scale,scale);
  for(let variant=0;variant<5;variant++){
    const covered=variant<2,raised=variant===1||variant>=3,selected=variant===4;
    const thick=raised?3.2:2,edge=cell<50?5:6;
    const r={x:pad+1.6,y:pad+1-(selected?2:0),w:cell-3.2,h:cell-3.4-thick};
    const {x,y,w,h}=r;
    base.clearRect(0,0,stride,stride);
    base.save();
    base.beginPath();base.rect(x-pad,y-pad,stride-2,stride);base.clip();
    cut(base,{...r,y:y+thick},edge);
    base.shadowColor=selected?'#ffc244':raised?'#160f21cf':'#12102673';
    base.shadowBlur=raised?7:3;base.shadowOffsetY=raised?5:2;
    const side=base.createLinearGradient(x,0,x+w,0);
    side.addColorStop(0,covered?'#435064':'#99512c');
    side.addColorStop(.14,covered?'#677789':'#edb670');
    side.addColorStop(.77,covered?'#526071':'#c48649');
    side.addColorStop(1,covered?'#374053':'#874426');
    base.fillStyle=side;base.fill();base.shadowColor='transparent';
    base.lineWidth=.9;base.strokeStyle=covered?'#293349':'#673c2e';base.stroke();
    const paper=base.createLinearGradient(x,y,x+w*.45,y+h);
    paper.addColorStop(0,covered?raised?'#d8dce1':'#bfc9d1':selected?'#fff6ae':'#fffef5');
    paper.addColorStop(1,covered?raised?'#a0a9b9':'#818da1':selected?'#ffb543':raised?'#ffdea2':'#ffe9bf');
    cut(base,r,edge);base.fillStyle=paper;base.fill();
    base.strokeStyle=selected?'#ffb12d':covered?'#596378':raised?'#ffc468':'#f1cb97';
    base.lineWidth=selected?3:1;base.stroke();base.clip();
    material(base,art,r,6,.33);
    base.restore();
    for(let id=0;id<8;id++){
      c.save();
      c.translate(variant*stride,id*stride);
      c.drawImage(paperTile.image,0,0,stride,stride);
      cut(c,r,edge);c.clip();
      // 牌底比头像多留一道反光边，轮廓和胡须不染色。
      c.globalAlpha=covered?.48:1;
      catFace(c,art,id as CatId,{x:x+.6,y:y+.5,w:w-1.2,h:h-1});
      c.globalAlpha=1;
      if(covered){
        c.fillStyle=raised?'#25325036':'#1d2a4a49';c.fillRect(x,y,w,h);
      }else if(selected){
        cut(c,{x:x+1.6,y:y+1.6,w:w-3.2,h:h-3.2},edge-1);
        c.strokeStyle='#99471b';c.lineWidth=1.7;c.stroke();
      }
      c.strokeStyle=covered?'#e3f0ff56':'#ffffffed';c.lineWidth=covered?.9:1.45;
      c.beginPath();c.moveTo(x+1,y+h-edge);c.lineTo(x+1,y+edge);
      c.lineTo(x+edge,y+1);c.lineTo(x+w-edge,y+1);c.stroke();
      c.restore();
    }
  }
  return (target: CanvasRenderingContext2D,id: CatId,x:number,y:number,z:number,exposed:boolean,selected:boolean)=>{
    const variant=faceColumn(z,exposed,selected);
    target.drawImage(surface.image,variant*stride*scale,id*stride*scale,stride*scale,stride*scale,x-pad,y-pad,stride,stride);
  };
}

/** Same-cell stacks are retained for unfinished version 3 challenges. */
export function pile(c: CanvasRenderingContext2D, art: Art, id: CatId, r: Rect, hidden: number, selected: boolean) {
  if (!hidden) { tile(c,art,id,r,selected); return; }
  const step=3.4, inset=step*hidden, w=r.w-inset, h=r.h-inset;
  for(let depth=hidden;depth>0;depth--){
    cut(c,{x:r.x+depth*step,y:r.y+depth*step,w,h},4);
    c.fillStyle=depth===1?'#b4c2a5':'#819a88';c.fill();
    c.strokeStyle='#586e60';c.lineWidth=.85;c.stroke();
  }
  tile(c,art,id,{x:r.x,y:r.y,w,h},selected);
  const label={x:r.x+w-14,y:r.y+1,w:14,h:13};
  cut(c,label,2);c.fillStyle=color.green;c.fill();
  text(c,String(hidden+1),label.x+7,label.y+6.5,10,'#fff6dc','center',700);
}
export function star(c: CanvasRenderingContext2D, x: number, y: number, size: number, active: boolean, gilded:boolean|'paper'=false) {
  c.save(); c.beginPath();
  for (let i=0;i<10;i++) { const a=-Math.PI/2+i*Math.PI/5, r=i%2?size*.44:size; const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r; if(i===0)c.moveTo(px,py);else c.lineTo(px,py); }
  c.closePath();
  if(active&&gilded){
    const g=c.createLinearGradient(x,y-size,x,y+size);
    g.addColorStop(0,'#fff6b6');g.addColorStop(.47,'#ffd775');
    g.addColorStop(.51,'#ed9b36');g.addColorStop(1,'#ffcb58');
    c.fillStyle=g;c.fill();
    c.strokeStyle=gilded==='paper'?'#9d521c':'#fff0ac';c.lineWidth=.9;c.stroke();
  }else{
    c.fillStyle=active?color.ochre:gilded==='paper'?'#b7a083':'#ddd1bb';c.fill();
    if(gilded==='paper'){c.strokeStyle='#f9ecd4';c.lineWidth=.65;c.stroke();}
  }
  c.restore();
}
export function createPaper(art: Art, make: MakeSurface, width: number, height: number) {
  const surface = make(width, height), c=surface.ctx;
  c.fillStyle=color.paper; c.fillRect(0,0,width,height); material(c,art,{x:0,y:0,w:width,h:height},6,.82);
  c.save(); c.globalAlpha=.08; c.fillStyle='#897557'; c.translate(width*.75,0); c.rotate(.48);
  for(let i=0;i<4;i++) c.fillRect(-140+i*58,-120,10,height*.5); c.restore();
  const light=c.createLinearGradient(0,0,width,height); light.addColorStop(0,'#fff8df30'); light.addColorStop(1,'#c6a66d0b'); c.fillStyle=light;c.fillRect(0,0,width,height);
  return surface;
}

