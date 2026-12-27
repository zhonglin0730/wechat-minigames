export interface Rect { x: number; y: number; w: number; h: number }
export interface Control extends Rect { id: string; label: string; disabled?: boolean; pressed?: boolean }
export type SceneImage=HTMLImageElement|(ImageBitmap&{readonly src:string});
export interface Art {
  heads: HTMLImageElement; materials: HTMLImageElement; roomProps?: SceneImage;
  actions?:HTMLImageElement; lounge?:SceneImage; teahouse?:SceneImage;
  studio?:SceneImage; veranda?:SceneImage; starlight?:SceneImage; elements?:HTMLImageElement;
  laterRoomProps?: SceneImage;
  postcards?: HTMLImageElement; landscapes?: HTMLImageElement;
  courtyard?: HTMLImageElement; windowRoom?: SceneImage;
  courtyardOrange?: HTMLImageElement; courtyardCats?: HTMLImageElement; windowOrange?: HTMLImageElement;
  courtyardWordmark?: HTMLImageElement; homeInk?: HTMLImageElement; windowPair?: HTMLImageElement; roomTitles?: HTMLImageElement;
}
export interface Surface { image: CanvasImageSource; ctx: CanvasRenderingContext2D }
export type MakeSurface = (width: number, height: number) => Surface;
export type SoundName = 'tap' | 'match' | 'reveal' | 'bell' | 'invalid' | 'stage' | 'win' | 'timeout' | 'snap' | 'rush' | 'assist' | 'unfold' | 'scratch' | 'beat' | 'relay';

