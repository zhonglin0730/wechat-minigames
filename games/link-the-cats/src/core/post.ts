import type {Board,RunState} from './types.ts';
import {stationIndex,stationSize,voyageStart,lastStop} from './itinerary.ts';

// Two quiet boards per stop. Neither overlaps a stamp, a treasure or a gold paw.
export function postalRoute(n:number){
  if(n<voyageStart||n>lastStop||n%10!==4)return;
  const station=stationIndex(n);
  const vertical=(n%stationSize===14)!==!!(station%2);
  const reverse=!!((station+(vertical?1:0))%2);
  const ends=vertical?['上','下']:['左','右'];
  const steps=n%stationSize===14?5:3;
  return {vertical,reverse,from:ends[+reverse],to:ends[+!reverse],steps};
}
export type Route=NonNullable<ReturnType<typeof postalRoute>>;

// Half-cell offsets belong to the side containing the centre. A centre on
// the dividing line belongs to the right/bottom, also shown by the HUD.
export function atOrigin(route:Route,board:Board,i:number){
  const p=board.layout![i];
  return route.reverse!==(route.vertical?p.y+.5<board.rows/2:p.x+.5<board.cols/2);
}
export function postalStep(route:Route,board:Board,a:number,b:number){
  return 3-Number(atOrigin(route,board,a))-Number(atOrigin(route,board,b));
}
export const requiredStep=(done:number)=>done<3?done+1:5-done;
export function carryLetter(route:Route,s:RunState,a:number,b:number){
  const done=s.post??0;
  if(done===route.steps)return;
  const step=postalStep(route,s.board,a,b);
  if(step===requiredStep(done))s.post=done+1;
  else if(done>=3)s.post=3;
  else if(step===1)s.post=1;
  else delete s.post;
}
