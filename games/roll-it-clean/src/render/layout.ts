import { paperPolygon, polygonBounds } from '../core/geometry';
import type { Ribbon } from '../core/game';
export interface BoardLayout {boardX:number;boardY:number;boardScale:number;}
// 仅供历史静态美术使用；运行游戏使用 fitBoard 的实际包围盒。
export const stageLayout={width:360,height:700,boardX:27,boardY:88,boardScale:.85};
export const nextButton={x:75,y:620,w:210,h:64};
export function stageUnit(w:number,h:number){return Math.min(w/stageLayout.width,h/stageLayout.height);}
export function boardPoint(x:number,y:number,layout:BoardLayout=stageLayout){return {x:layout.boardX+x*layout.boardScale,y:layout.boardY+y*layout.boardScale};}
export function fitBoard(ribbons:readonly Ribbon[],w:number,h:number,margin=22):BoardLayout {
 const b=polygonBounds(ribbons.flatMap(paperPolygon));
 const boardScale=Math.min((w-margin*2)/b.w,(h-margin*2)/b.h,1.8);
 return {boardX:(w-b.w*boardScale)/2-b.x*boardScale,boardY:(h-b.h*boardScale)/2-b.y*boardScale,boardScale};
}
export interface Rect {x:number;y:number;w:number;h:number;}
export function trayPlayLayout(height:number,top:number,bottom:number){
 const compact=height-top-bottom<670,actions=height-bottom-52;
 const companionY=actions-(compact?70:82);
 // Leave two parcel columns beside the paws and keep the pet target clear of undo at x=136.
 const companion={x:49,y:companionY+18,w:86,h:compact?82:98};
 const rack={x:20,y:companionY-(compact?70:80),w:320,h:compact?52:60};
 const board={x:8,y:top+78,w:344,h:Math.max(120,rack.y-(top+78)-(compact?34:28))};
 const speech={x:148,y:companionY+6,w:192,h:62};
 return {board,rack,companion,speech,actions,compact};
}
export function trayHomeLayout(height:number,top:number,bottom:number,reserveFooter=0){
 const b=bottom+reserveFooter;
 const compact=height-top-b<650;
 const startY=height-b-(compact?111:132);
 const rackY=startY-(compact?83:101);
 const heroTop=top+24,heroH=rackY-heroTop+3;
 const wordmarkW=compact?Math.min(112,Math.max(98,heroH*.35)):171;
 return {wordmark:{x:15,y:top+(compact?56:54),w:wordmarkW,h:wordmarkW*400/412},
  hero:{x:0,y:heroTop,w:360,h:heroH},
  portrait:{x:-16,y:heroTop+heroH*(compact?.40:.34),w:188,h:heroH*.38},
  rack:{x:14,y:rackY,w:332,h:compact?56:68},
  start:{x:18,y:startY,w:324,h:compact?65:75},linksY:height-b-45,statusY:startY-8};
}
export function clearLayout(height:number,top:number,bottom:number){
 const h=Math.min(620,height-top-bottom-24),y=top+(height-top-bottom-h)/2,compact=h<500;
 const heroY=y+(compact?74:94),heroH=compact?Math.max(48,h-390):h-414;
 return {panel:{x:20,y,w:320,h},cat:{x:75,y:heroY,w:174,h:heroH},hero:{x:48,y:heroY,w:264,h:heroH},titleY:y+(compact?54:63),noteY:y+20,
  reward:{x:32,y:y+h-212,w:296,h:66},statsY:y+h-292,timeY:y+h-235,primaryY:y+h-126,secondaryY:y+h-61};
}
export function resultLayout(height:number,top:number,bottom:number){
 const h=Math.min(530,height-top-bottom-24),y=top+(height-top-bottom-h)/2;
 return {panel:{x:20,y,w:320,h},cat:{x:110,y:y+77,w:140,h:Math.max(80,h-340)},titleY:y+40,noteY:y+65,statsY:y+h-207,timeY:y+h-143,primaryY:y+h-124,secondaryY:y+h-60};
}
export function pauseLayout(height:number,top:number,bottom:number){
 const h=292,y=top+(height-top-bottom-h)/2;
 return {panel:{x:25,y,w:310,h},cat:{x:51,y:y+65,w:98,h:89},resumeY:y+170,optionsY:y+231};
}
export function settingsLayout(height:number,top:number,bottom:number){
 const h=354,y=top+(height-top-bottom-h)/2;
 const row=(rowY:number)=>({
  card:{x:57,y:rowY,w:246,h:100},
  toggle:{x:61,y:rowY,w:238,h:50},
  lower:{x:63,y:rowY+50,w:50,h:50},
  higher:{x:247,y:rowY+50,w:50,h:50},
 });
 return {panel:{x:40,y,w:280,h},music:row(y+68),sound:row(y+177),back:{x:59,y:y+290,w:242,h:50}};
}
export function assistLayout(height:number,top:number,bottom:number){
 const h=Math.min(448,height-top-bottom-24),y=top+(height-top-bottom-h)/2;
 return {panel:{x:32,y,w:296,h},cat:{x:122,y:y+55,w:116,h:Math.max(56,h-321)},titleY:y+38,timeY:y+h-227,resumeY:y+h-174,optionsY:y+h-112};
}
export function bookLayout(height:number,top:number,bottom:number){
 const y=top+66,end=height-bottom-12;
 return {y,end,h:end-y,panel:{x:18,y,w:324,h:end-y},compact:height-top-bottom<650};
}
export function recruitmentLayout(height:number,top:number,bottom:number){
 const b=bookLayout(height,top,bottom),primaryY=b.end-170;
 return {...b,walletY:b.y+14,hero:{x:40,y:b.y+46,w:280,h:Math.max(100,primaryY-b.y-112)},noteY:primaryY-35,primaryY,exchangeY:b.end-61,linksY:b.end-61};
}
export function noticeLayout(height:number,top:number,bottom:number){
 const h=Math.min(410,height-top-bottom-28),y=top+(height-top-bottom-h)/2;
 return {panel:{x:32,y,w:296,h},titleY:y+43,art:{x:121,y:y+65,w:118,h:Math.max(64,h-260)},noteY:y+h-170,primaryY:y+h-128,secondaryY:y+h-66};
}
export function productLayout(w:number,h:number,top=0,bottom=0){
 const unit=w/360,height=h/unit,safeTop=top/unit,safeBottom=bottom/unit;
 const header={x:12,y:safeTop+4,w:336,h:50};
 const hud={x:16,y:header.y+44,w:328,h:38};
 const board={x:8,y:hud.y+42,w:344,h:height-safeBottom-86-(hud.y+42)};
 const decoration={x:12,y:height-safeBottom-82,w:336,h:78};
 const homePanel={x:12,y:safeTop+64,w:336,h:height-safeTop-safeBottom-84};
 // 内容上界 -281、下界 234；让整组内容的包围盒与底板中点重合。
 const homeCenter=homePanel.y+homePanel.h/2-(-281+234)/2;
 // 操作区从安全底边向上排，标题和猫咪使用剩余空间。
 const bottomY=height-safeBottom-12,dailyY=bottomY-64,selectY=dailyY-54,startY=selectY-70;
 const contentTop=header.y+64,room=startY-20-contentTop,titleSize=room<240?32:44;
 const portraitHeight=Math.min(190,Math.max(48,room-titleSize-74));
 const groupTop=contentTop+Math.max(0,(room-titleSize-74-portraitHeight)/2);
 const home={titleSize,titleY:groupTop+titleSize*.85,subtitleY:groupTop+titleSize+20,
  portrait:{x:82,y:groupTop+titleSize+30,w:196,h:portraitHeight},
  petY:groupTop+titleSize+portraitHeight+47,scoreY:groupTop+titleSize+portraitHeight+69,
  start:{x:64,y:startY,w:232,h:56},select:{x:64,y:selectY,w:232,h:44},dailyY,statusY:bottomY};
 const cats=[{key:'orange' as const,x:12,y:decoration.y,w:50,h:44},{key:'black' as const,x:298,y:decoration.y,w:50,h:44}];
 return {unit,height,header,hud,board,decoration,cats,homePanel,homeCenter,home,top:safeTop,bottom:safeBottom};
}
