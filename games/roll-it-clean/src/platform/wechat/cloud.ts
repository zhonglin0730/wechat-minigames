import type { Progress } from '../../core/progress';
import { mergeCloudProgress, sameCloudValue } from './merge-progress';

declare const wx: any;

export interface CloudSyncReply {
  status: 'not-integrated' | 'restored' | 'saved' | 'unchanged' | 'missing' | 'conflict' | 'offline' | 'error';
  revision?: number;
  serverDay?: string;
}

interface Snapshot { revision: number; progress: Progress; }
export interface WechatCloudOptions {
  env: string;
  metaKey?: string;
  debounceMs?: number;
  wxApi?: any;
  isFresh?: boolean;
  initialProgress?: Progress;
  canRestore?: () => boolean;
  onRemoteRestored?: (remote: Progress) => boolean | void;
  onServerDay?: (day: string) => void;
}

export function createWechatCloudSync(options: WechatCloudOptions) {
  const api = options.wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
  const enabled = !!options.env && typeof api?.cloud?.callFunction === 'function';
  const key = options.metaKey ?? 'roll-it-clean:cloud-meta:v1';
  let base: Snapshot | undefined;
  let latest = options.initialProgress;
  let pending: Snapshot | undefined;
  let initialized = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();

  function remember(snapshot: Snapshot) {
    // The running game may mutate its own objects after a successful upload.
    base = {revision: snapshot.revision, progress: JSON.parse(JSON.stringify(snapshot.progress))};
    try { api.setStorageSync(key, base); } catch { /* Main save is already durable. */ }
  }
  if (enabled) {
    try {
      const saved = api.getStorageSync(key);
      if (Number.isInteger(saved?.revision) && saved.revision >= 0 && saved.progress?.version) base = saved;
    } catch { /* Only a full common ancestor permits a divergent merge. */ }
    if (!base && options.isFresh && latest) remember({revision: 0, progress: latest});
  }

  function serial(work: () => Promise<CloudSyncReply>): Promise<CloudSyncReply> {
    if (!enabled) return Promise.resolve({status: 'not-integrated'});
    const next = queue.then(work).catch((): CloudSyncReply => ({status: 'offline'}));
    queue = next.then(() => {});
    return next;
  }

  async function call(data: Record<string, unknown>) {
    if (!initialized) {
      api.cloud.init?.({env: options.env, traceUser: true});
      initialized = true;
    }
    const response = await api.cloud.callFunction({name: 'syncSave', data});
    const result = response?.result ?? response;
    if (typeof result?.serverDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(result.serverDay)) options.onServerDay?.(result.serverDay);
    return result;
  }

  function arm() {
    clearTimeout(timer);
    timer = setTimeout(() => { void flush(); }, options.debounceMs ?? 2000);
  }

  function reconcile(remote: Snapshot): CloudSyncReply {
    pending = remote;
    const local = latest;
    if (!local) return {status: 'conflict'};
    const identical = sameCloudValue(local, remote.progress);
    if (!identical && options.canRestore?.() === false && !sameCloudValue(base?.progress, remote.progress)) {
      return {status: 'conflict', revision: remote.revision};
    }
    const merged = identical ? local : base && mergeCloudProgress(base.progress, local, remote.progress);
    if (!merged) return {status: 'conflict', revision: remote.revision};
    const restore = !sameCloudValue(local, merged);
    if (restore) {
      if (options.canRestore?.() === false || !options.onRemoteRestored) return {status: 'conflict', revision: remote.revision};
      if (options.onRemoteRestored(merged) === false) return {status: 'conflict', revision: remote.revision};
      // A restore can synchronously persist more changes while rebuilding the app.
      if (latest === local) latest = merged;
    }
    remember(remote);
    pending = undefined;
    if (!sameCloudValue(latest, remote.progress)) arm();
    return {status: restore ? 'restored' : 'unchanged', revision: remote.revision};
  }

  function received(reply: any): Snapshot | undefined {
    if (reply?.progress && Number.isInteger(reply.revision) && reply.revision > 0) {
      return {revision: reply.revision, progress: reply.progress};
    }
  }

  function pull(local: Progress) {
    latest = local;
    if (enabled && options.isFresh && !base) remember({revision: 0, progress: options.initialProgress ?? local});
    return serial(async () => {
      const reply = await call({action: 'pull'});
      if (reply?.status === 'missing') {
        pending = undefined;
        // Expect revision zero even if the old cloud document was removed.
        base = undefined;
        arm();
        return {status: 'missing', revision: 0, serverDay: reply.serverDay};
      }
      const remote = received(reply);
      if (reply?.status !== 'found' || !remote) return {status: 'error'};
      return {...reconcile(remote), serverDay: reply.serverDay};
    });
  }

  function schedulePush(progress: Progress) {
    if (!enabled) return;
    latest = progress;
    arm();
  }

  function flush() {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    return serial(async () => {
      if (pending) {
        const result = reconcile(pending);
        if (pending) return result;
      }
      const current = latest;
      if (!current || (base && base.revision > 0 && sameCloudValue(base.progress, current))) {
        return {status: 'unchanged', revision: base?.revision ?? 0};
      }
      const progress: Progress = JSON.parse(JSON.stringify(current));
      const reply = await call({action: 'push', expectedRevision: base?.revision ?? 0, progress});
      if (reply?.status === 'saved' && Number.isInteger(reply.revision) && reply.revision > 0) {
        remember({progress, revision: reply.revision});
        return {status: 'saved', revision: reply.revision, serverDay: reply.serverDay};
      }
      const remote = received(reply);
      if (reply?.status === 'conflict' && remote) return {...reconcile(remote), serverDay: reply.serverDay};
      return {status: 'error'};
    });
  }

  function resumeRestore(): Promise<CloudSyncReply> {
    if (!pending || options.canRestore?.() === false) return Promise.resolve({status: 'unchanged'});
    return serial(async () => pending ? reconcile(pending) : {status: 'unchanged'});
  }

  return {enabled, pull, flush, schedulePush, resumeRestore, revision: () => base?.revision ?? 0};
}
