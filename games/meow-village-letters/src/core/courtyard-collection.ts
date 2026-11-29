import { ITEMS_CATALOG } from '../content/open-world.ts';
import { ALL_PHOTOS, WORLD_TOWNS_MAP } from '../content/catalog.ts';
import { getRoamingArchive, ROAM_TOWNS } from './roaming.ts';
import { listMuseumDisplays } from './fieldwork.ts';
import { neighbors, type DisplayPiece } from './neighbors.ts';
import type { SaveState } from './types.ts';

const skies = { clear: '晴空', cloudy: '云影', fog: '薄雾', rain: '雨声', snow: '初雪' };

export function courtyardCollection(save: SaveState): DisplayPiece[] {
  const life = neighbors(save);
  const pieces: DisplayPiece[] = [...listMuseumDisplays(save.world)];
  for (const card of getRoamingArchive(save)) {
    const town = WORLD_TOWNS_MAP.find(t => t.id === card.townId)?.name ?? '小镇';
    if (card.read) pieces.push({ id: 'card_' + card.id, kind: 'card', name: town + '·' + skies[card.weather], caption: '猫从旅途中寄回的天气明信片' });
    if (card.claimed) pieces.push({ id: 'gift_' + card.townId, kind: 'keepsake', name: ROAM_TOWNS[card.townId].gift, caption: town + '的街坊赴约纪念' });
  }
  for (const dish of life.dishes) {
    const item = ITEMS_CATALOG[dish];
    if (item) pieces.push({ id: dish, kind: 'dish', name: item.name, caption: '在自家灶台完成的拿手料理' });
  }
  if (life.stardust) pieces.push({ id: 'stardust', kind: 'keepsake', name: '星尘碎片', caption: '许愿后落在石阶上的星光' });
  if (save.ownedDecorIds.includes('gift_otter_paddle') || save.claims['otter_paddle']) {
    pieces.push({ id: 'paddle', kind: 'keepsake', name: '小木桨挂件', caption: '阿噗削下的第一件装船谢礼' });
  }
  for (const id of save.ownedPhotoIds) {
    const photo = ALL_PHOTOS[id];
    if (photo) pieces.push({id,kind:'card',name:photo.title,caption:photo.landmark});
  }
  return [...new Map(pieces.map(piece => [piece.id, piece])).values()];
}

export function arrangeDisplay(save: SaveState, slot: 'wall' | 'table', id: string | null): boolean {
  const life = neighbors(save);
  const piece = id === null ? null : courtyardCollection(save).find(p => p.id === id);
  if (piece === undefined) return false;
  const other = slot === 'wall' ? 'table' : 'wall';
  if (piece && life[other]?.id === piece.id) life[other] = null;
  life[slot] = piece;
  return true;
}
