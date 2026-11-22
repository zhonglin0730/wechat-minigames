import { loadProgress, type StoragePort } from './store.ts';
import type { AdQuota, Placement } from './wechat-ads.ts';

export type Remote = (request: Record<string, unknown>) => Promise<any>;
interface Snapshot { revision: number; raw: string | null }
interface BackupOptions {
  local: StoragePort;
  readBase(): Snapshot | null;
  writeBase(base: Snapshot): void;
  warnConflict(): void;
  restoreConflict?(): Promise<boolean>;
  preserveLocal?(raw: string): void;
}
export function createBackup(remote: Remote, options: BackupOptions) {
  const { local } = options;
  let base: Snapshot | null = null;
  let ready = false;
  let syncing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const valid = (raw: string) => !!raw && loadProgress({read: () => raw, write() {}}).ok;
  function adopt(next: Snapshot) {
    options.writeBase(next);
    base = next;
    ready = true;
  }
  function queue() {
    if (!ready || timer) return;
    timer = setTimeout(() => { timer = undefined; void flush(); }, 30000);
  }
  async function flush() {
    if (timer) clearTimeout(timer);
    timer = undefined;
    if (!ready || !base || syncing) return;
    syncing = true;
    try {
      const raw = local.read();
      if (!raw || raw === base.raw || !valid(raw)) return;
      const reply = await remote({ action: 'save', expectedRevision: base.revision, raw });
      if (reply.status === 'conflict') {
        ready = false;
        options.warnConflict();
      } else if (reply.status === 'ok' && reply.revision === base.revision + 1) {
        adopt({revision: reply.revision, raw});
        if (local.read() !== raw) queue();
      }
    } catch { /* 本地写入已完成，下一次写入或隐藏时再备份。 */ }
    finally { syncing = false; }
  }
  async function initialize() {
    try {
      const server = await remote({action: 'load'}) as Snapshot;
      if (!Number.isSafeInteger(server.revision) || server.revision < 0 ||
          (server.revision === 0 ? server.raw !== null : typeof server.raw !== 'string' || !valid(server.raw))) return;
      const localRaw = local.read();
      if (localRaw && !valid(localRaw)) return;
      const last = options.readBase();
      if (server.raw && localRaw && localRaw !== server.raw && last?.raw !== localRaw &&
          (last?.revision !== server.revision || last.raw !== server.raw)) {
        if (!options.restoreConflict || !await options.restoreConflict()) {
          options.warnConflict();
          return;
        }
        options.preserveLocal!(localRaw);
        local.write(server.raw);
      } else if (server.raw && (!localRaw || (last?.raw === localRaw && server.raw !== localRaw))) {
        local.write(server.raw);
      }
      adopt(server);
      if (local.read() !== server.raw) queue();
    } catch { /* 云服务不可用时直接加载已有本地存档。 */ }
  }
  return { initialize, flush, storage: {
    read: () => local.read(),
    write(raw: string) { local.write(raw); queue(); },
  } };
}
export function createAdQuota(remote: Remote): AdQuota {
  return {
    async reserve(placement: Placement) {
      const result = await remote({action: 'reserve', placement});
      return typeof result.token === 'string' ? result.token : null;
    },
    async settle(token, shown) { await remote({action: 'settle', token, shown}); },
  };
}
