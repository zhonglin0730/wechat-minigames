import type {LevelDefinition,Puzzle} from '../core/types.ts';

// Each row starts with the tile it affects. Keep positions stable for saved boards.
const puzzles:Partial<Record<number,Puzzle>>={
  27:{kind:'yarn',groups:[[65,59,61]]},
  33:{kind:'bag',groups:[[68],[60],[64],[69]]},
  39:{kind:'sleep',groups:[[29,13,17]]},
  46:{kind:'relay',groups:[[48,72],[71,48],[49,48]]},
  51:{kind:'yarn',groups:[[75,77,69]]},
  56:{kind:'bag',groups:[[71],[80],[51],[73],[22]]},
  62:{kind:'sleep',groups:[[81,77,85],[50,51,46]]},
  70:{kind:'relay',groups:[[70,87],[86,70],[67,70]]},
  78:{kind:'yarn',groups:[[81,82,78],[77,79,74]]},
  86:{kind:'bag',groups:[[72],[87],[79],[81],[40],[59]]},
  94:{kind:'sleep',groups:[[73,74,72],[82,78,81,83]]},
  102:{kind:'relay',groups:[[74,89],[86,74],[83,74]]},
  110:{kind:'yarn',groups:[[78,80,77],[85,89,82]]},
  118:{kind:'bag',groups:[[87],[91],[82],[77],[59],[40],[42]]},
  126:{kind:'sleep',groups:[[89,90,88],[83,84,81]]},
  134:{kind:'relay',groups:[[82,86],[88,82],[89,82]]},
};

export function addPuzzle(level:LevelDefinition):LevelDefinition{
  const puzzle=puzzles[level.number];
  if(!puzzle)return level;
  const stage=level.stages[0];
  return {...level,stages:[{...stage,board:{...stage.board,puzzle}}]};
}
