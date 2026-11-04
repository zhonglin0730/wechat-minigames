export const stageLayout={width:360,height:700,boardX:27,boardY:88,boardScale:.85};
export const nextButton={x:75,y:620,w:210,h:64};
export function stageUnit(w:number,h:number){return Math.min(w/stageLayout.width,h/stageLayout.height);}
export function boardPoint(x:number,y:number){return {x:stageLayout.boardX+x*stageLayout.boardScale,y:stageLayout.boardY+y*stageLayout.boardScale};}
