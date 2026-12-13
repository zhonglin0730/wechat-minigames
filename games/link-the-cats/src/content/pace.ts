import type {LevelDefinition} from '../core/types.ts';

// Swap the cats on two complete steps of the existing solution. Keep the
// geometry, colour counts, objectives and every step of the solution intact.
const exchanges:Partial<Record<number,[number,number]>>={
  15:[17,20],16:[17,29],18:[23,24],19:[12,27],20:[12,13],21:[12,26],22:[9,16],
  26:[21,29],32:[5,7],36:[14,32],37:[20,27],38:[4,10],
  44:[0,6],45:[0,18],46:[19,35],51:[26,32],62:[19,35],63:[33,37],
  76:[18,23],78:[23,28],83:[24,29],85:[6,33],86:[24,43],88:[29,32],89:[21,35],
  92:[23,31],93:[12,24],95:[6,42],103:[5,18],108:[0,12],109:[10,42],
  112:[17,40],113:[28,36],114:[17,43],121:[16,28],123:[19,31],124:[20,21],
  125:[16,29],126:[9,33],128:[14,44],130:[24,30],132:[13,26],135:[8,35],
};

export function tunePace(level:LevelDefinition):LevelDefinition{
  const n=level.number;
  const timeLimitMs=n>=4&&n<=12?(240+2*(n-4))*1000:
    n>=13&&n<=23?[252,248,244,251,248,245,242,249,246,243,240][n-13]*1000:level.timeLimitMs;
  const swap=exchanges[n];
  if(!swap)return timeLimitMs===level.timeLimitMs?level:{...level,timeLimitMs};
  const stage=level.stages[0],{board,witness}=stage;
  const cells=board.cells.slice();
  const [a,b]=swap.map(index=>witness[index]);
  for(const id of a)cells[id]=board.cells[b[0]];
  for(const id of b)cells[id]=board.cells[a[0]];
  return {...level,timeLimitMs,stages:[{...stage,board:{...board,cells}}]};
}
