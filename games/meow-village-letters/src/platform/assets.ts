export const SLICE_ASSET_FILES = {
  teaJar: 'tea-jar.webp',
  maidoBakery: 'maido-bakery.webp',
  materials: 'materials.webp',
  catHeads: 'cat-heads-paper-cut.webp',
  npcHeads: 'npc-heads-felt.webp',
  orangeActions: 'room-cat-orange-actions.webp',
  blackActions: 'room-cat-black-actions.webp',
  sixCompanions: 'room-cats-six-companions.webp',
  titleCoverDiorama: 'title-cover-diorama.webp',
  courtyardDiorama: 'courtyard-diorama.webp',
  feltDoorstep: 'felt-doorstep.webp',
  wrapCloth: 'wrap-cloth.webp',
  bentoParcels: 'bento-parcels.webp',
  openCourtyardGate: 'open-courtyard-gate.webp',
  xiaojuRaincoat: 'xiaoju-raincoat.webp',
  letterEnvelope: 'letter-envelope.webp',
  xiaojuSendoff: 'xiaoju-sendoff.webp',
  riverbendDiorama: 'riverbend-diorama.webp',
  mistsongDiorama: 'mistsong-diorama.webp',
  wheatfieldDiorama: 'wheatfield-diorama.webp',
  bambooshadeDiorama: 'bambooshade-diorama.webp',
  breezeportDiorama: 'breezeport-diorama.webp',
  starhillDiorama: 'starhill-diorama.webp',
  islandCoralDiorama: 'island-coral.webp',
  islandLotusDiorama: 'island-lotus.webp',
  islandOnsenDiorama: 'island-onsen.webp',
  courtyardProps: 'courtyard-props.webp',
  kitchenStove: 'kitchen-stove.webp',
  museumFieldPrints: 'museum-field-prints.webp',
  museumPrints: 'museum-fish-prints.webp',
  fishingBank: 'fishing-bank.webp',
  stallTrays: 'stall-trays.webp',
  kitchenFood: 'kitchen-food.webp',
  storyXiaojuSoup: 'story-xiaoju-soup.webp',
  storyMomoPrints: 'story-momo-prints.webp',
  otterAtGate: 'otter-at-gate.webp',
  visitorHandoff: 'visitor-handoff.webp',
  visitorPorch: 'visitor-porch.webp',
  visitorRowboat: 'visitor-rowboat.webp',
  storyOtterVisit: 'story-otter-visit.webp',
  craftIcons: 'craft-icons.webp',
  worldMap: 'world-map-felt.webp',
  worldDistantMist: 'world-distant-mist.webp',
} as const;

export type SliceAssetKey = keyof typeof SLICE_ASSET_FILES;
export type SliceAssets = Partial<Record<SliceAssetKey, HTMLImageElement>>;

const WECHAT_TOWN_SUBPACKAGE_KEYS = new Set<string>([
  'bentoParcels',
  'kitchenStove',
  'kitchenFood',
  'stallTrays',
  'fishingBank',
  'museumPrints',
  'museumFieldPrints',
  'visitorHandoff',
  'visitorPorch',
  'visitorRowboat',
  'riverbendDiorama',
  'mistsongDiorama',
  'wheatfieldDiorama',
  'bambooshadeDiorama',
  'breezeportDiorama',
  'starhillDiorama',
  'islandCoralDiorama',
  'islandLotusDiorama',
  'islandOnsenDiorama',
]);

export function loadWebSliceAssets(
  baseUrl: string,
  onOneLoaded: () => void,
  onAllDone: () => void
): SliceAssets {
  const assets: SliceAssets = {};
  const entries = Object.entries(SLICE_ASSET_FILES) as Array<[SliceAssetKey, string]>;
  let remaining = entries.length;
  const prefix = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';

  for (const [key, file] of entries) {
    const img = new Image();
    img.onload = () => {
      assets[key] = img;
      onOneLoaded();
      remaining -= 1;
      if (remaining <= 0) onAllDone();
    };
    img.onerror = () => {
      remaining -= 1;
      if (remaining <= 0) onAllDone();
    };
    img.src = prefix + file;
  }
  return assets;
}

export function loadWechatSliceAssets(
  wxApi: {
    createImage(): HTMLImageElement;
    loadSubpackage?: (opts: { name: string; success?: () => void; fail?: () => void }) => void;
  },
  rootPath: string,
  onOneLoaded: () => void,
  onAllDone: () => void
): SliceAssets {
  const assets: SliceAssets = {};
  const entries = Object.entries(SLICE_ASSET_FILES) as Array<[SliceAssetKey, string]>;
  const coreEntries = entries.filter(([key]) => key!=='teaJar' && !WECHAT_TOWN_SUBPACKAGE_KEYS.has(key));
  const townEntries = entries.filter(([key]) => WECHAT_TOWN_SUBPACKAGE_KEYS.has(key));
  const extraEntries=entries.filter(([key])=>key==='teaJar');
  const corePrefix = rootPath.endsWith('/') ? rootPath : rootPath + '/';

  let remaining = entries.length;

  const finishOne = () => {
    remaining -= 1;
    if (remaining <= 0) onAllDone();
  };

  const loadGroup = (group: Array<[SliceAssetKey, string]>, prefix: string) => {
    for (const [key, file] of group) {
      const img = wxApi.createImage();
      img.onload = () => {
        assets[key] = img;
        onOneLoaded();
        finishOne();
      };
      img.onerror = () => {
        finishOne();
      };
      img.src = prefix + file;
    }
  };

  const startPackage=(name:string,load:()=>void)=>{
    if(wxApi.loadSubpackage)wxApi.loadSubpackage({name,success:load,fail:load});
    else load();
  };
  startPackage('paper',()=>{
    loadGroup(coreEntries,corePrefix);
    startPackage('paper-towns',()=>loadGroup(townEntries,'paper-towns/'));
    startPackage('paper-towns-2',()=>loadGroup(extraEntries,'paper-towns-2/'));
  });
  return assets;
}
