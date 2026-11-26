// 独立本地存档读写与未知版本安全保留（DESIGN.md §13.3）
import { CONTENT_VERSION } from '../content/catalog.ts';
import { createFreshSaveState, SCHEMA_VERSION } from '../core/engine.ts';
import type { SaveState } from '../core/types.ts';

export const SAVE_STORAGE_KEY = 'meow_village_letters_pilot_v1';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LoadedSaveResult {
  state: SaveState;
  versionWarning?: string;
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
        ...base,
        ...parsed,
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
    return {
      state: {
        ...base,
        ...parsed,
        cats: { ...base.cats, ...(parsed.cats ?? {}) },
        otter: { ...base.otter, ...(parsed.otter ?? {}) },
        settings: {
          ...base.settings,
          ...(parsed.settings ?? {}),
          bgmMuted: typeof parsed.settings?.bgmMuted === 'boolean' ? parsed.settings.bgmMuted : false,
        },
        ads: { ...base.ads, ...(parsed.ads ?? {}) },
      },
    };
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
