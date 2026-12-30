export interface Rect { x: number; y: number; w: number; h: number }
export interface Control extends Rect { id: string; label: string; disabled?: boolean; pressed?: boolean }
export type SceneImage=HTMLImageElement|(ImageBitmap&{readonly src:string});
export interface Art {
  heads: HTMLImageElement; materials: HTMLImageElement; roomProps?: SceneImage;
  actions?:HTMLImageElement; lounge?:SceneImage; teahouse?:SceneImage;
  studio?:SceneImage; veranda?:SceneImage; starlight?:SceneImage; elements?:HTMLImageElement;
  laterRoomProps?: SceneImage; garden?: SceneImage; visitor?: SceneImage; gardenProps?: SceneImage; evenings?: SceneImage;
  postcards?: HTMLImageElement; landscapes?: HTMLImageElement;
  courtyard?: HTMLImageElement; windowRoom?: SceneImage;
  courtyardOrange?: HTMLImageElement; courtyardCats?: HTMLImageElement; windowOrange?: HTMLImageElement;
  courtyardWordmark?: HTMLImageElement; homeInk?: HTMLImageElement; windowPair?: HTMLImageElement; roomTitles?: HTMLImageElement;
}
// Per-game view inheriting the live (asynchronously loaded) images.
export interface Cast extends Art {
  tier?:number;
  master?:(id:import('../core/types.ts').CatId)=>boolean;
  pin?:Cast['charm'];
  graduate?:(id:import('../core/types.ts').CatId)=>boolean;
  charm?:(c:CanvasRenderingContext2D,id:import('../core/types.ts').CatId,x:number,y:number,r:number)=>void;
  scarf?:Cast['collar'];
  collar?:(c:CanvasRenderingContext2D,x:number,y:number,s:number,pose:'front'|'side'|'jump'|'run'|'sit')=>void;
}
export interface Surface { image: CanvasImageSource; ctx: CanvasRenderingContext2D }
export type MakeSurface = (width: number, height: number) => Surface;
export type SoundName = 'tap' | 'match' | 'reveal' | 'bell' | 'invalid' | 'stage' | 'win' | 'timeout' | 'snap' | 'rush' | 'assist' | 'unfold' | 'scratch' | 'beat' | 'relay' | 'finisher' | 'star' | 'seal';

