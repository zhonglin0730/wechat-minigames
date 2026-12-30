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
  postcards:'a1-postcards.webp',landscapes:'a1-landscapes.webp',garden:'a1-garden.webp',visitor:'a1-visitor.webp',gardenProps:'a1-osmanthus.webp',
  evenings:'a1-evenings.webp',
} as const;
export const roomKeys=['windowRoom','studio','lounge','veranda','teahouse','starlight'] as const;
// 微信真机使用原尺寸 PNG/JPEG。启动所需的四张小图随主包，后续房间独立加载。
export const wechatImages={
  heads:'cat-heads-paper-cut.png',materials:'a1-materials.jpg',
  courtyardWordmark:'a1-wordmark-s.png',homeInk:'a1-home-ink.png',
  courtyard:'paper/a1-courtyard.jpg',courtyardOrange:'paper/a1-orange-front-s.png',
  courtyardCats:'paper/a1-home-cats-s.png',windowOrange:'paper/a1-orange-side-s.png',
  windowRoom:'paper/a1-windowsill.jpg',windowPair:'paper/a1-window-pair.png',
  roomProps:'paper/ch1-room-props-atlas.png',roomTitles:'paper/a1-room-titles.png',
  actions:'paper/a1-actions.png',elements:'paper/a1-tools.png',
  studio:'rooms/a1-workshop.jpg',lounge:'rooms/a1-lounge.jpg',veranda:'rooms/a1-wisteria.jpg',
  teahouse:'rooms/a1-teahouse.jpg',starlight:'rooms/a1-rooftop.jpg',
  laterRoomProps:'rooms/ch2-6-room-props-atlas.png',
  postcards:'rooms/a1-postcards.jpg',landscapes:'rooms/a1-landscapes.jpg',garden:'rooms/a1-garden.jpg',visitor:'paper/a1-visitor.png',gardenProps:'rooms/a1-osmanthus.png',
  evenings:'rooms/a1-evenings.jpg',
} as const satisfies Record<keyof typeof ASSET_FILES,string>;
export const MUSIC_FILES=['bgm-tier1-window.mp3','bgm-tier2-studio.mp3','bgm-tier3-veranda.mp3','bgm-tier4-starlight.mp3'];
export const sceneTier=(chapter:number)=>chapter===6?3:chapter>=4?2:chapter>=2?1:0;
