import type { CatId } from '../core/types.ts';
import type { Art, Rect, MakeSurface } from './types.ts';
export const color = { paper: '#f5f0e4', ink: '#263e38', muted: '#828678', green: '#1e503e', red: '#b84d32', ochre: '#bb9248', line: '#d8c8ab' };
export function text(c: CanvasRenderingContext2D, value: string, x: number, y: number, size = 16, ink = color.ink, align: CanvasTextAlign = 'center', weight = 500) {
  c.font = weight + ' ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(value, x, y);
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

// Bake the different paper faces once per tile size for the dense boards.
export function createLayerFaces(make: MakeSurface, art: Art, cell: number) {
  const pad=6, stride=cell+2*pad, scale=2;
  const surface=make(stride*4*scale,stride*8*scale), c=surface.ctx;
  c.scale(scale,scale);
  for(let id=0;id<8;id++)for(let variant=0;variant<4;variant++){
    const covered=variant===0, raised=variant===2||variant===3, selected=variant===3;
    const r={x:variant*stride+pad+1.5,y:id*stride+pad+1.5,w:cell-3,h:cell-4};
    c.save();
    cut(c,{...r,y:r.y+(raised?2.5:1.3)},4);
    c.shadowColor=raised?'#40312191':'#463c343e';c.shadowBlur=raised?4:1.5;c.shadowOffsetY=raised?2.8:1;
    c.fillStyle=raised?'#a39070':'#b3a691';c.fill();c.shadowColor='transparent';
    cut(c,r,4);c.fillStyle=covered?'#e2d8c4':selected?'#edf2dc':'#fff4df';c.fill();
    c.strokeStyle=selected?color.green:covered?'#a79b81':raised?'#9f835d':'#baaa8e';c.lineWidth=selected?2:1;c.stroke();c.clip();
    material(c,art,r,6,.32);
    catFace(c,art,id as CatId,r);
    if(covered){c.fillStyle='#756c5659';c.fillRect(r.x,r.y,r.w,r.h);}
    c.restore();
  }
  return (target: CanvasRenderingContext2D,id: CatId,x:number,y:number,z:number,exposed:boolean,selected:boolean)=>{
    const variant=selected?3:!exposed?0:z?2:1;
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
export function star(c: CanvasRenderingContext2D, x: number, y: number, size: number, active: boolean) {
  c.save(); c.beginPath();
  for (let i=0;i<10;i++) { const a=-Math.PI/2+i*Math.PI/5, r=i%2?size*.44:size; const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r; if(i===0)c.moveTo(px,py);else c.lineTo(px,py); }
  c.closePath(); c.fillStyle=active?color.ochre:'#ddd1bb'; c.fill(); c.restore();
}
export function createPaper(art: Art, make: MakeSurface, width: number, height: number) {
  const surface = make(width, height), c=surface.ctx;
  c.fillStyle=color.paper; c.fillRect(0,0,width,height); material(c,art,{x:0,y:0,w:width,h:height},6,.82);
  c.save(); c.globalAlpha=.08; c.fillStyle='#897557'; c.translate(width*.75,0); c.rotate(.48);
  for(let i=0;i<4;i++) c.fillRect(-140+i*58,-120,10,height*.5); c.restore();
  const light=c.createLinearGradient(0,0,width,height); light.addColorStop(0,'#fff8df30'); light.addColorStop(1,'#c6a66d0b'); c.fillStyle=light;c.fillRect(0,0,width,height);
  return surface;
}

