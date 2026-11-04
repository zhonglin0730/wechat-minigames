import { paperPolygon, polygonBounds } from '../core/geometry';
import type { Ribbon } from '../core/game';
export interface BoardLayout {boardX:number;boardY:number;boardScale:number;}
// 仅供历史静态美术使用；运行游戏使用 fitBoard 的实际包围盒。
export const stageLayout={width:360,height:700,boardX:27,boardY:88,boardScale:.85};
export const nextButton={x:75,y:620,w:210,h:64};
export function stageUnit(w:number,h:number){return Math.min(w/stageLayout.width,h/stageLayout.height);}
export function boardPoint(x:number,y:number,layout:BoardLayout=stageLayout){return {x:layout.boardX+x*layout.boardScale,y:layout.boardY+y*layout.boardScale};}
export function fitBoard(ribbons:readonly Ribbon[],w:number,h:number):BoardLayout {
 const b=polygonBounds(ribbons.flatMap(paperPolygon)),margin=22;
 const boardScale=Math.min((w-margin*2)/b.w,(h-margin*2)/b.h,1.8);
 return {boardX:(w-b.w*boardScale)/2-b.x*boardScale,boardY:(h-b.h*boardScale)/2-b.y*boardScale,boardScale};
}
export interface Rect {x:number;y:number;w:number;h:number;}
export function productLayout(w:number,h:number,top=0,bottom=0){
 const unit=w/360,height=h/unit,safeTop=top/unit,safeBottom=bottom/unit;
 const header={x:12,y:safeTop+4,w:336,h:48};
 const hud={x:16,y:header.y+50,w:328,h:44};
 const board={x:8,y:hud.y+46,w:344,h:height-safeBottom-52-(hud.y+46)};
 const decoration={x:12,y:height-safeBottom-48,w:336,h:44};
 const homePanel={x:12,y:safeTop+64,w:336,h:height-safeTop-safeBottom-84};
 // 内容上界 -281、下界 234；让整组内容的包围盒与底板中点重合。
 const homeCenter=homePanel.y+homePanel.h/2-(-281+234)/2;
 const cats=[{key:'orange' as const,x:12,y:decoration.y,w:50,h:44},{key:'black' as const,x:298,y:decoration.y,w:50,h:44}];
 return {unit,height,header,hud,board,decoration,cats,homePanel,homeCenter,top:safeTop,bottom:safeBottom};
}
