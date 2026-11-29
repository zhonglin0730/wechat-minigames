// 独立本地存档读写、版本平滑升级与未知版本安全保留（DESIGN.md §13.3）
import { CONTENT_VERSION } from '../content/catalog.ts';
import { createFreshSaveState, SCHEMA_VERSION } from '../core/engine.ts';
import type { CatBondState, CatId, FriendId, SaveState } from '../core/types.ts';

export const SAVE_STORAGE_KEY = 'meow_village_letters_pilot_v1';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LoadedSaveResult {
  state: SaveState;
  versionWarning?: string;
}

const ALL_CAT_IDS: CatId[] = [
  'xiaoju',
  'huahua',
  'momo',
  'ali',
  'tuantuan',
  'diandian',
  'yindou',
  'nuonuo',
];

const ALL_FRIEND_IDS: FriendId[] = ['otter', 'rabbit', 'bamboorat', 'fox', 'raccoon', 'deer'];

function hydrateMergedState(base: SaveState, parsed: Partial<SaveState>): SaveState {
  const mergedCats = { ...base.cats };
  for (const cid of ALL_CAT_IDS) {
    mergedCats[cid] = {
      ...base.cats[cid],
      ...(parsed.cats?.[cid] ?? {}),
      chapter: (parsed.cats?.[cid]?.chapter ?? base.cats[cid].chapter) as 1 | 2 | 3 | 4 | 5,
      endingClaimed: Boolean(parsed.cats?.[cid]?.endingClaimed ?? base.cats[cid].endingClaimed),
      metFriends: { ...base.cats[cid].metFriends, ...(parsed.cats?.[cid]?.metFriends ?? {}) },
    };
  }

  // 平滑迁移旧版存档已游玩过的猫咪为已招募态
  const recruitedSet = new Set<CatId>(
    Array.isArray(parsed.recruitedCatIds) && parsed.recruitedCatIds.length > 0
      ? parsed.recruitedCatIds
      : ['xiaoju']
  );
  if (parsed.activeCatId) recruitedSet.add(parsed.activeCatId);
  for (const cid of ALL_CAT_IDS) {
    const c = mergedCats[cid];
    if (c.introDone || c.chapterStep > 0 || c.chapter > 1) {
      recruitedSet.add(cid);
    }
  }

  const mergedBonds = { ...base.bondQuests } as Record<CatId, CatBondState>;
  for (const cid of ALL_CAT_IDS) {
    const prev = parsed.bondQuests?.[cid];
    mergedBonds[cid] = {
      ...base.bondQuests[cid],
      ...(prev ?? {}),
      status: recruitedSet.has(cid) ? 'recruited' : prev?.status ?? base.bondQuests[cid].status,
    };
  }

  const mergedOtter = { ...base.otter, ...(parsed.otter ?? {}) };
  const mergedFriends = { ...base.friends };
  for (const fid of ALL_FRIEND_IDS) {
    if (fid === 'otter') {
      mergedFriends.otter = mergedOtter;
    } else {
      mergedFriends[fid] = { ...base.friends[fid], ...(parsed.friends?.[fid] ?? {}) };
    }
  }

  return {
    ...base,
    ...parsed,
    activeCatId: parsed.activeCatId ?? 'xiaoju',
    recruitedCatIds: Array.from(recruitedSet),
    bondQuests: mergedBonds,
    polishedDecorIds: Array.isArray(parsed.polishedDecorIds) ? parsed.polishedDecorIds : [],
    dailyCommission: parsed.dailyCommission
      ? { ...base.dailyCommission, ...parsed.dailyCommission }
      : base.dailyCommission,
    postmanStamps: typeof parsed.postmanStamps === 'number' ? parsed.postmanStamps : 0,
    world: parsed.world
      ? {
          ...base.world,
          ...parsed.world,
          inventory: { ...(parsed.world.inventory ?? base.world.inventory) },
          townExploreCounts: { ...base.world.townExploreCounts, ...(parsed.world.townExploreCounts ?? {}) },
          stallSlots: parsed.world.stallSlots ?? base.world.stallSlots,
          totalExpeditions: typeof parsed.world.totalExpeditions === 'number' ? parsed.world.totalExpeditions : 0,
          discoveredStories: Array.isArray(parsed.world.discoveredStories) ? parsed.world.discoveredStories : [],
          lastExpedition: parsed.world.lastExpedition ?? null,
          npcs: { ...base.world.npcs, ...(parsed.world.npcs ?? {}) },
          visitingCourtyardNpcId:
            typeof parsed.world.visitingCourtyardNpcId === 'string' && parsed.world.visitingCourtyardNpcId
              ? parsed.world.visitingCourtyardNpcId
              : base.world.visitingCourtyardNpcId,
          courtyardVisitorGiftClaimedDayKey:
            typeof parsed.world.courtyardVisitorGiftClaimedDayKey === 'string'
              ? parsed.world.courtyardVisitorGiftClaimedDayKey
              : '',
        }
      : base.world,
    cats: mergedCats,
    otter: mergedOtter,
    friends: mergedFriends,
    activeMemoryAttempt: parsed.activeMemoryAttempt ?? null,
    activeObserveAttempt: parsed.activeObserveAttempt ?? null,
    settings: {
      ...base.settings,
      ...(parsed.settings ?? {}),
      bgmMuted: typeof parsed.settings?.bgmMuted === 'boolean' ? parsed.settings.bgmMuted : false,
    },
    ads: { ...base.ads, ...(parsed.ads ?? {}) },
  };
}

export function loadSaveState(store: KeyValueStore | undefined, nowMs: number): LoadedSaveResult {
  if (!store) {
    return { state: createFreshSaveState(nowMs) };
  }
  try {
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { state: createFreshSaveState(nowMs) };
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.paperBalance !== 'number') {
      return { state: createFreshSaveState(nowMs) };
    }
    // 未知更高版本：保留原余额与拥有权，不清空重置（DESIGN.md §13.3）
    if (
      (parsed.schemaVersion && parsed.schemaVersion > SCHEMA_VERSION) ||
      (parsed.contentVersion && parsed.contentVersion > CONTENT_VERSION)
    ) {
      const base = createFreshSaveState(nowMs, parsed.accountId ?? 'local_guest');
      const preserved: SaveState = {
        ...hydrateMergedState(base, parsed),
        paperBalance: parsed.paperBalance,
        ownedDecorIds: Array.isArray(parsed.ownedDecorIds) ? parsed.ownedDecorIds : base.ownedDecorIds,
        ownedPhotoIds: Array.isArray(parsed.ownedPhotoIds) ? parsed.ownedPhotoIds : base.ownedPhotoIds,
        ownedIllustrations: Array.isArray(parsed.ownedIllustrations)
          ? parsed.ownedIllustrations
          : base.ownedIllustrations,
        claims: parsed.claims && typeof parsed.claims === 'object' ? parsed.claims : {},
      };
      return {
        state: preserved,
        versionWarning: '检测到新版本存档记录，已安全保留彩纸与全部收藏',
      };
    }
    const base = createFreshSaveState(nowMs, parsed.accountId ?? 'local_guest');
    return { state: hydrateMergedState(base, parsed) };
  } catch {
    return { state: createFreshSaveState(nowMs) };
  }
}

export function saveStateToStore(store: KeyValueStore | undefined, state: SaveState): boolean {
  if (!store) return false;
  try {
    store.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
