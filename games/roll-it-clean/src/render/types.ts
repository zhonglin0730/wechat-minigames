import type {CatId} from '../core/cat-collection';
// 共享绘制只依赖用到的 Canvas 2D 结构，不引用 DOM 或微信类型。
export interface CanvasGradient { addColorStop(offset:number,color:string):void; }
export interface CanvasContext {
 fillStyle: unknown; strokeStyle: unknown;
 shadowColor:string; shadowBlur:number; shadowOffsetX:number; shadowOffsetY:number;
 globalAlpha:number; globalCompositeOperation:string; lineWidth:number; lineJoin:string; font:string; textAlign:string;
 save():void; restore():void; translate(x:number,y:number):void;
 rotate(angle:number):void; scale(x:number,y:number):void;
 fillRect(x:number,y:number,w:number,h:number):void;
 strokeRect(x:number,y:number,w:number,h:number):void;
 clearRect(x:number,y:number,w:number,h:number):void;
 clip():void;
 beginPath():void; closePath():void; fill():void; stroke():void;
 ellipse(x:number,y:number,rx:number,ry:number,rotation:number,start:number,end:number):void;
 moveTo(x:number,y:number):void; lineTo(x:number,y:number):void;
 quadraticCurveTo(cx:number,cy:number,x:number,y:number):void;
 bezierCurveTo(cx1:number,cy1:number,cx2:number,cy2:number,x:number,y:number):void;
 setLineDash(segments:number[]):void; fillText(text:string,x:number,y:number):void;
 createLinearGradient(x1:number,y1:number,x2:number,y2:number):CanvasGradient;
 drawImage(image:any,...coordinates:number[]):void;
}
type CompanionArtKey='homeCompanions'|'calicoPaperCatchV2'|'blackPaperCatch'|'tabbyPaperCatch'|'britishPaperCatch'|'siamesePaperCatch'|'americanPaperCatch'|'ragdollPaperCatch';
export type RoomKeepsakeArtKey=`keepsakesC${2|3|4|5|6}`;
export type RoomBackdropArtKey=`roomBackdrop${1|2|3|4|5|6}`;
export type RoomCatActionKey=`roomCat-${CatId}`;
export type ArtKey=RoomCatActionKey|CompanionArtKey|RoomKeepsakeArtKey|RoomBackdropArtKey|'uiBtnPrimary'|'uiBtnSecondary'|'uiTicketKraft'|'uiStampCraft'|'homeHeroBackdrop'|'packedBundles'|'homeHero'|'homeStartPrint'|'homeContinuePrint'|'catsPaperCut'|'homeOrangePeek'|'homePaperRack'|'homeWordmark'|'homeRoll'|'orangeApproved'|'felt'|'background'|'orange'|'ragdoll'|'siamese'|'black'|'celebration'|'title'|'banner'|'score'|'button'|'combo'|'pill'|'cats'|'materials'|'orangeIdle'|'orangePet'|'orangeWin'|'orangeCatch'|'orangePaperCatch'|'calicoCatch'|'blackCatch'|'tabbyCatch'|'britishCatch'|'siameseCatch'|'americanCatch'|'ragdollCatch'|'environments'|'roomDetails'|'keepsakes'|'invitation'|'kraftPaper'|'kraftPeel';
export interface ArtImage {width:number;height:number;}
export interface ArtAssets {images:Partial<Record<ArtKey,ArtImage>>;failed:ArtKey[];status:'loading'|'ready'|'partial'|'failed';}
export interface GameAudio {enabled:boolean;volume?:number;unlock():void;play(kind:'roll'|'blocked'|'chain'|'milestone'|'landing'|'tie'|'peel'|'flip'|'chime'|'tension'|'rescue'|'pet'|'hint'|'clear',combo?:number):void;}
export type MusicTrack='lazy'|'afternoon'|'living'|'balcony'|'tea';
export interface MusicPlayback {
 enabled:boolean;
 volume?:number;
 unlock():void;
 update(track:MusicTrack,inPlay:boolean,duck:boolean):void;
 setVisible(visible:boolean):void;
}
import type { Records } from '../core/records';
import type {blockedCopy} from '../copy';
export interface GameHost {createPaperLayer?():{image:unknown;ctx:CanvasContext;x:number;y:number;w:number;h:number}|undefined;paperTap?:boolean;rollRhythm?:{beat():number;note():number};boardPadding?:number;ruleLevel?:number;canInput?():boolean;canFit?(id:string):boolean;chooseHint?():string|undefined;onMove?(id:string,legal:boolean,reason?:keyof typeof blockedCopy):boolean;art?:ArtAssets;reducedMotion?:boolean;records?:Records;saveRecords?(records:Records):boolean;onComplete?(records:Records):void;staged?:{ruleLevel:number;onStageComplete(index:number):void;};now():number;sound:GameAudio;update():void;}
