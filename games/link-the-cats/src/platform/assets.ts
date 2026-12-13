export const ASSET_FILES = {
  heads:'cat-heads-paper-cut.webp', materials:'a1-materials.webp',
  courtyard: 'a1-courtyard.webp',
  courtyardOrange: 'a1-orange-front-s.webp', windowOrange: 'a1-orange-side-s.webp',
  courtyardCats: 'a1-home-cats-s.webp',
  courtyardWordmark: 'a1-wordmark-s.webp', homeInk: 'a1-home-ink.webp', windowPair: 'a1-window-pair.webp',
  windowRoom:'a1-windowsill.webp', roomTitles:'a1-room-titles.webp', elements:'a1-tools.webp',
  roomProps:'ch1-room-props-atlas.webp', laterRoomProps:'ch2-6-room-props-atlas.webp',
  actions:'a1-actions.webp',studio:'a1-workshop.webp',lounge:'a1-lounge.webp',
  veranda:'a1-wisteria.webp', teahouse:'a1-teahouse.webp',starlight:'a1-rooftop.webp',
  postcards:'a1-postcards.webp',landscapes:'a1-landscapes.webp',
} as const;
export const roomKeys=['windowRoom','studio','lounge','veranda','teahouse','starlight'] as const;
export const MUSIC_FILES=['bgm-tier1-window.mp3','bgm-tier2-studio.mp3','bgm-tier3-veranda.mp3','bgm-tier4-starlight.mp3'];
export const sceneTier=(chapter:number)=>chapter===6?3:chapter>=4?2:chapter>=2?1:0;
