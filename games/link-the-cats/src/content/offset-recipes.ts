import type { Board, CatId, LevelDefinition, StageDefinition } from '../core/types.ts';
import { randomFrom } from '../core/board.ts';
import { alphabet } from './offset-encoding.ts';
type Place = {x:number; y:number; z:number};
const overlaps = (a:Place,b:Place) => Math.abs(a.x-b.x)<1 && Math.abs(a.y-b.y)<1;
const pick = <T>(list:T[], random:()=>number) => list[Math.floor(random()*list.length)];

// Restrict the offline witness to routes that stay clear of entire tile faces,
// including their edges. The runtime pathfinder verifies the finished deal.
function canPeel(board:Board,a:number,b:number):boolean {
  const layout=board.layout!, s=layout[a], t=layout[b];
  const obstacles=layout.filter((p,i)=>i!==a && i!==b && board.cells[i]!==null && p.z>=s.z);
  function clear(x1:number,y1:number,x2:number,y2:number) {
    if(x1===x2 && y1===y2) return true;
    return !obstacles.some(p=>p.x+.5>=Math.min(x1,x2) && p.x-.5<=Math.max(x1,x2) &&
      p.y+.5>=Math.min(y1,y2) && p.y-.5<=Math.max(y1,y2));
  }
  if(clear(s.x,s.y,t.x,s.y) && clear(t.x,s.y,t.x,t.y)) return true;
  if(clear(s.x,s.y,s.x,t.y) && clear(s.x,t.y,t.x,t.y)) return true;
  for(const x of [-1,board.cols]) {
    if(clear(s.x,s.y,x,s.y) && clear(x,s.y,x,t.y) && clear(x,t.y,t.x,t.y)) return true;
  }
  for(const y of [-1,board.rows]) {
    if(clear(s.x,s.y,s.x,y) && clear(s.x,y,t.x,y) && clear(t.x,y,t.x,t.y)) return true;
  }
  return false;
}

function shape(level:LevelDefinition, stage:StageDefinition, count:number, random:()=>number): {rows:number;layout:Place[]} | undefined {
  const rows = Math.min(8,Math.max(stage.board.rows, Math.ceil(count / (level.chapter < 3 ? 9 : 10))));
  const cols = 6;
  const maxBase = rows*cols - (count > 50 ? 2 : 0);
  const baseCount = Math.min(maxBase, Math.max(stage.witness.length*2,2*Math.ceil(count*.26)));
  const rest = count - baseCount;
  const topCount = level.chapter < 3 ? 0 : Math.min(rest-2,Math.max(2,2*Math.round(rest*.17)));
  const quantities = [baseCount,rest-topCount,topCount];
  const layout:Place[] = [];
  let previous:Place[] = [];
  let dx = 0, dy = 0;
  for (let z=0; z<3; z++) {
    if (!quantities[z]) continue;
    if (z) {
      const shift = pick([[1,0],[0,1],[1,1]],random);
      if (shift[0]) dx = .5 - dx;
      if (shift[1]) dy = .5 - dy;
    }
    const left = {x:1+random(),y:random()*(rows-3)+1};
    const right = {x:3+random(),y:rows-1-left.y+(random()-.5)};
    const options:{p:Place;rank:number}[] = [];
    for (let y=dy;y<=rows-1;y++) for (let x=dx;x<=cols-1;x++) {
      const p={x,y,z};
      const under = previous.filter(q=>overlaps(q,p)).length;
      if (z && under!==2 && under!==4) continue;
      const distance=(center:{x:number;y:number})=>Math.abs(x-center.x)*1.1+Math.abs(y-center.y)*.8;
      options.push({p,rank:Math.min(distance(left),distance(right))+random()*1.3});
    }
    if (options.length < quantities[z]) return;
    previous = options.sort((a,b)=>a.rank-b.rank).slice(0,quantities[z]).map(v=>v.p);
    previous.sort((a,b)=>a.y-b.y || a.x-b.x);
    layout.push(...previous);
  }
  if (layout.filter(p=>!p.z && !layout.some(q=>q.z>0 && overlaps(q,p))).length<2) return;
  if (stage.id==='72-3') {
    const spans = layout.filter(p=>p.z>0).map(p=>layout.filter(q=>q.z===p.z-1 && overlaps(q,p)).length);
    if(!spans.includes(2) || !spans.includes(4)) return;
  }
  return {rows,layout};
}

// Clear the uncoloured geometry first. Removing pairs on the same plane keeps
// its count even, so the highest plane always has a pair at its exposed edge.
function peel(board:Board, random:()=>number, lesson:boolean): [number,number][] | undefined {
  const moves:[number,number][]=[];
  const layout=board.layout!;
  while (moves.length*2 < layout.length) {
    const open=layout.map((_,i)=>i).filter(i=>board.cells[i]!==null &&
      !layout.some((p,j)=>board.cells[j]!==null && p.z>layout[i].z && overlaps(p,layout[i])));
    const gated = lesson && !moves.length ? open.filter(i=>layout[i].z>0) : open;
    const options:[number,number][]=[];
    for(let i=0;i<gated.length;i++) for(let j=i+1;j<gated.length;j++) {
      const a=gated[i], b=gated[j];
      if(layout[a].z===layout[b].z) options.push([a,b]);
    }
    // Probe in a seeded order. The first valid route is uniform among valid pairs.
    let matched=false;
    while(options.length) {
      const index=Math.floor(random()*options.length);
      const [a,b]=options[index];
      options[index]=options[options.length-1];options.pop();
      if (!canPeel(board,a,b)) continue;
      board.cells[a]=board.cells[b]=null;
      moves.push([a,b]); matched=true; break;
    }
    if (!matched) return;
  }
  return moves;
}

const pos = (p:Place) => p.z*165 + p.y*22 + p.x*2;
const word = (n:number) => alphabet[n >> 6] + alphabet[n % 64];
export function offsetRecipe(level:LevelDefinition, flat:StageDefinition, pile:StageDefinition, page:number):string | undefined {
  if (!pile.board.hidden) return;
  const count=pile.witness.length*2, random=randomFrom(level.number*55291 + page*79);
  for(let attempt=0;attempt<250;attempt++){
    const geometry=shape(level,flat,count,random); if(!geometry)continue;
    const temporary:Board={cols:6,...geometry,cells:geometry.layout.map(()=>0)};
    const witness=peel(temporary,random,level.number===4); if(!witness)continue;
    const palette=[...new Set(flat.board.cells.filter((c):c is CatId=>c!==null))];
    // Give each height a distinct core of faces. Too many interchangeable
    // cross-height pairs strand single cats on opposite sides of an overlap.
    for(let i=palette.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1)); [palette[i],palette[j]]=[palette[j],palette[i]];
    }
    const heights=witness.map(([a])=>geometry.layout[a].z);
    const countAt=[0,1,2].map(z=>heights.filter(h=>h===z).length);
    const pools:CatId[][]=[[],[],[]];
    for(const cat of palette){
      const wants=countAt.map((n,z)=>n && !pools[z].length ? Infinity : n/(pools[z].length+1));
      pools[wants.indexOf(Math.max(...wants))].push(cat);
    }
    const colors:CatId[]=Array(witness.length);
    for(const [z,pool] of pools.entries()){
      if(!pool.length)continue;
      const steps=heights.map((h,i)=>h===z ? i : -1).filter(i=>i>=0);
      const choices=steps.map((_,i)=>pool[i%pool.length]);
      // A small number of shared faces retains deliberate cross-height plays.
      if(z>0 && steps.length>=3) {
        for(let i=2;i<steps.length;i+=4) choices[i]=pools[z-1][(level.number+i)%pools[z-1].length];
      }
      for(let i=choices.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1)); [choices[i],choices[j]]=[choices[j],choices[i]];
      }
      steps.forEach((step,i)=>{colors[step]=choices[i];});
    }
    // On the last page, the two exposed cards at the base edge are also a
    // real opening move. Swap pair identities to preserve the colour counts.
    if(flat.id==='72-3'){
      const {layout}=geometry;
      // Eight top-layer pairs carry the eight identities once each.
      const topSteps=heights.map((z,i)=>z===2 ? i : -1).filter(i=>i>=0);
      topSteps.forEach((step,i)=>{colors[step]=palette[i%palette.length];});
      const edge=layout.map((p,i)=>({p,i})).filter(({p})=>!p.z && !layout.some(q=>q.z && overlaps(q,p)));
      const [a,b]=edge.map(({i})=>witness.findIndex(pair=>pair.includes(i)));
      if(colors[a]!==colors[b]){
        const donor=colors.findIndex((c,i)=>c===colors[a] && !heights[i] && i!==a);
        if(donor<0)throw Error('No matching edge colour on the final page');
        [colors[b],colors[donor]]=[colors[donor],colors[b]];
      }
    }
    return alphabet[geometry.rows]+witness.map(([a,b],i)=>
      word(pos(geometry.layout[a])+512*colors[i])+word(pos(geometry.layout[b]))).join('');
  }
  throw Error('Unable to deal '+flat.id);
}
