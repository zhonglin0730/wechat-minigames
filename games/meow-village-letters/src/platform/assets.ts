export const SLICE_ASSET_FILES = {
  materials: 'materials.webp',
  catHeads: 'cat-heads-paper-cut.webp',
  orangeActions: 'room-cat-orange-actions.webp',
  blackActions: 'room-cat-black-actions.webp',
  courtyardDiorama: 'courtyard-diorama.webp',
  riverbendDiorama: 'riverbend-diorama.webp',
  mistsongDiorama: 'mistsong-diorama.webp',
  courtyardProps: 'courtyard-props.webp',
  storyXiaojuSoup: 'story-xiaoju-soup.webp',
  storyMomoPrints: 'story-momo-prints.webp',
  storyOtterVisit: 'story-otter-visit.webp',
  craftIcons: 'craft-icons.webp',
  worldMap: 'world-map-felt.webp',
} as const;

export type SliceAssetKey = keyof typeof SLICE_ASSET_FILES;
export type SliceAssets = Partial<Record<SliceAssetKey, HTMLImageElement>>;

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
  const prefix = rootPath.endsWith('/') ? rootPath : rootPath + '/';

  const startLoad = () => {
    let remaining = entries.length;
    for (const [key, file] of entries) {
      const img = wxApi.createImage();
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
  };

  if (wxApi.loadSubpackage) {
    wxApi.loadSubpackage({
      name: 'paper',
      success: startLoad,
      fail: startLoad,
    });
  } else {
    startLoad();
  }
  return assets;
}
