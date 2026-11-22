export interface Rect { x: number; y: number; w: number; h: number }
export interface Control extends Rect { id: string; label: string; disabled?: boolean; pressed?: boolean }
export interface Art {
  heads: HTMLImageElement; materials: HTMLImageElement; roomProps: HTMLImageElement;
  laterRoomProps: HTMLImageElement;
  courtyard: HTMLImageElement; windowRoom: HTMLImageElement;
  courtyardOrange: HTMLImageElement; courtyardCats: HTMLImageElement; windowOrange: HTMLImageElement;
  courtyardWordmark: HTMLImageElement; courtyardStart: HTMLImageElement;
}
export interface Surface { image: CanvasImageSource; ctx: CanvasRenderingContext2D }
export type MakeSurface = (width: number, height: number) => Surface;
export type SoundName = 'tap' | 'match' | 'reveal' | 'bell' | 'invalid' | 'stage' | 'win' | 'timeout';

