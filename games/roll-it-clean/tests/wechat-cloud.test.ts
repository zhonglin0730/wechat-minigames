import { describe, expect, it, vi } from 'vitest';
import { createWechatCloudSync } from '../src/platform/wechat/cloud';
import { parseProgress, type Progress } from '../src/core/progress';
import { createProduct } from '../src/render/product';
import { visibleEndPoint } from '../src/render/hit';
import type { CanvasContext } from '../src/render/types';
import { parseMainTray } from '../src/core/main-tray';
import { CAT_COLLECTION_V2, type CatId } from '../src/core/cat-collection';
import { emptyRecruitmentData } from '../src/core/recruitment';
import { preparePermanentData, settlePermanentRewards } from '../src/core/permanent-rewards';
import { createStorageSolver } from '../src/core/storage-game';
import { trayMainLevels } from '../src/content/tray-main';
import { campaignRounds } from '../src/content/campaign-rounds';

const serverDay = '2026-11-26';
const blank = () => parseProgress(undefined, undefined, undefined, 100);

function progressWith(cats: CatId[], decor: string[]): Progress {
  const base = parseProgress(undefined, { 5: 500, 10: 800 }, undefined, 100);
  const initial = emptyRecruitmentData(CAT_COLLECTION_V2);
  const { permanent, recruitment } = settlePermanentRewards(preparePermanentData(base, initial, []), initial);
  recruitment.collection.ownedCats = ['orange', ...cats];
  return { ...base, permanentData: permanent, recruitmentData: recruitment, companionCat: 'orange',
    sceneDisplayData: { version: 1, selectedSceneId: 1, enabledDecorIds: decor },
    mainTray: parseMainTray(undefined, trayMainLevels) };
}

function takePaper(p: Progress, count: number, challengeId = 'challenge-1'): Progress {
  const tray = parseMainTray(p.mainTray, trayMainLevels);
  const [board] = campaignRounds(p.currentLevel);
  const path = createStorageSolver(board).solve([], 7)!;
  const events = path.slice(0, count).map(id => ({ kind: 'take' as const, id }));
  return { ...p, mainTray: parseMainTray({ ...tray, current: { level: p.currentLevel, roundIndex: 0,
    challengeId, initialCapacity: 7, events, elapsedMs: 350 * count } }, trayMainLevels) };
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { resolve, promise };
}

type Request = Record<string, unknown>;
function server(initial?: Progress) {
  let progress = structuredClone(initial);
  let revision = initial ? 1 : 0;
  const pushes: number[] = [];
  function handle(request: Request) {
    const current = { revision, progress: structuredClone(progress), serverDay };
    if (request.action === 'pull') return { ...current, status: progress ? 'found' : 'missing' };
    if (request.action !== 'push') throw Error('unknown cloud action');
    pushes.push(Number(request.expectedRevision));
    if (request.expectedRevision !== revision) return { ...current, status: 'conflict' };
    revision++;
    progress = structuredClone(request.progress as Progress);
    return { revision, status: 'saved', serverDay };
  }
  return { handle, pushes, saved: () => structuredClone(progress) };
}

function phone(handle: (request: Request) => unknown, initial?: Progress) {
  const storage = new Map<string, unknown>();
  if (initial) storage.set('game', structuredClone(initial));
  const wxApi = {
    getStorageSync: (key: string) => structuredClone(storage.get(key)),
    setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
    cloud: { init: vi.fn(), callFunction: vi.fn(async ({ data }: { data: Request }) => ({ result: await handle(data) })) },
  };
  function boot(env = 'cloud') {
    let live = (wxApi.getStorageSync('game') as Progress | undefined) ?? blank();
    let playing = false;
    const persist = (p: Progress) => { live = structuredClone(p); wxApi.setStorageSync('game', p); };
    const onServerDay = vi.fn();
    const onRemoteRestored = vi.fn((p: Progress) => {
      if (playing) return false;
      persist(p);
      return true;
    });
    const sync = createWechatCloudSync({ env, wxApi, debounceMs: 60000, canRestore: () => !playing,
      isFresh: !storage.has('game'), initialProgress: live, onRemoteRestored, onServerDay });
    return { sync, onRemoteRestored, onServerDay, read: () => structuredClone(live),
      write(p: Progress) { persist(p); sync.schedulePush(p); },
      play() { playing = true; }, home() { playing = false; return sync.resumeRestore(); },
      pull: () => sync.pull(live) };
  }
  return { boot, wxApi };
}

describe('微信云存档跨设备与冷启动', () => {
  it('未配置环境时使用本机存档', async () => {
    const device = phone(() => { throw Error('unexpected network'); });
    const app = device.boot('');
    expect((await app.pull()).status).toBe('not-integrated');
    app.write(progressWith([], []));
    expect((await app.sync.flush()).status).toBe('not-integrated');
    expect(device.wxApi.cloud.callFunction).not.toHaveBeenCalled();
  });

  it('首次备份与换机保留完整的猫、摆件、当前盘，并校准日期', async () => {
    const backend = server();
    const save = takePaper(progressWith(['black'], ['decor_c1_1']), 2);
    const a = phone(backend.handle, save).boot();
    await a.pull();
    await a.sync.flush();
    expect(backend.saved()).toEqual(save);
    const b = phone(backend.handle).boot();
    expect((await b.pull()).status).toBe('restored');
    expect(b.read()).toEqual(save);
    expect(b.onServerDay).toHaveBeenCalledWith(serverDay);
  });

  it('两台手机同关同分分别得到猫、摆上摆件，其中一台继续卷纸，合并后冷启动完整恢复', async () => {
    const base = progressWith([], []);
    const backend = server(base);
    const first = phone(backend.handle);
    const second = phone(backend.handle);
    const a = first.boot(), b = second.boot();
    await Promise.all([a.pull(), b.pull()]);
    const aSave = progressWith(['black'], ['decor_c1_1']);
    const bSave = takePaper(progressWith(['british'], ['decor_c1_2']), 2);
    a.write(aSave);
    b.write(bSave);
    await a.sync.flush();
    await b.sync.flush();
    await b.sync.flush();
    for (const device of [first, second, phone(backend.handle)]) {
      const reopened = device.boot();
      await reopened.pull();
      const save = reopened.read();
      expect(save.recruitmentData).toMatchObject({ collection: { ownedCats: expect.arrayContaining(['orange','black','british']) } });
      expect(save.sceneDisplayData).toMatchObject({ enabledDecorIds: expect.arrayContaining(['decor_c1_1','decor_c1_2']) });
      expect(save.permanentData).toEqual(base.permanentData);
      expect(save.mainTray).toEqual(bSave.mainTray);
      expect(save.bests).toEqual(base.bests);
    }
  });

  it('刷新云档未返回时进关并取卷，中途保存及切后台不能覆盖云档，回首页合并，冷启动可续盘', async () => {
    const base = progressWith([], []);
    const cloudSave = progressWith(['black'], ['decor_c1_1']);
    const backend = server(base);
    const received = deferred(), release = deferred();
    let delay = false;
    const device = phone(async request => {
      const response = backend.handle(request);
      if (delay && request.action === 'pull') { received.resolve(); await release.promise; }
      return response;
    });
    const app = device.boot();
    await app.pull();
    const other = phone(backend.handle).boot();
    await other.pull();
    other.write(cloudSave);
    await other.sync.flush();
    delay = true;
    const start = app.pull();
    await received.promise;
    app.play();
    const taking = takePaper(app.read(), 1);
    app.write(taking);
    const hide = app.sync.flush();
    expect(backend.saved()).toEqual(cloudSave);
    release.resolve();
    await Promise.all([start, hide]);
    expect(app.read()).toEqual(taking);
    expect(backend.saved()).toEqual(cloudSave);
    const latest = takePaper(taking, 2);
    app.write(latest);
    await app.home();
    await app.sync.flush();
    const fresh = device.boot();
    await fresh.pull();
    for (const p of [fresh.read(), backend.saved()!]) {
      expect(p.mainTray).toEqual(latest.mainTray);
      expect(p.recruitmentData).toEqual(cloudSave.recruitmentData);
      expect(p.sceneDisplayData).toEqual(cloudSave.sceneDisplayData);
    }
  });

  it('未建立共同基线时，同分同关的两份不同在途盘均保留，反复保存也不覆盖云端', async () => {
    const remote = takePaper(progressWith(['black'], ['decor_c1_1']), 1, 'challenge-3');
    const local = takePaper(progressWith(['british'], ['decor_c1_2']), 2, 'challenge-4');
    const backend = server(remote);
    const device = phone(backend.handle, local);
    for (let i = 0; i < 2; i++) {
      const app = device.boot();
      await app.pull();
      app.write(local);
      await app.sync.flush();
      expect(app.read()).toEqual(local);
      expect(backend.saved()).toEqual(remote);
    }
    expect(backend.pushes).not.toContain(1);
  });

  it('本地上传未返回时又取了一卷，下一次后台保存和换机使用最新一盘', async () => {
    const base = progressWith(['black'], ['decor_c1_1']);
    const backend = server(base);
    const sent = deferred(), release = deferred();
    let hold = true;
    const app = phone(async request => {
      if (request.action === 'push' && hold) { hold = false; sent.resolve(); await release.promise; }
      return backend.handle(request);
    }).boot();
    await app.pull();
    app.write(takePaper(base, 1));
    const first = app.sync.flush();
    await sent.promise;
    const latest = takePaper(base, 2);
    app.write(latest);
    const second = app.sync.flush();
    release.resolve();
    await Promise.all([first, second]);
    const cold = phone(backend.handle).boot();
    await cold.pull();
    expect(cold.read()).toEqual(latest);
  });

  it('两台手机从同一基线分别开了不同的盘，各自的盘和收藏均可冷恢复', async () => {
    const base = progressWith([], []);
    const backend = server(base);
    const deviceA = phone(backend.handle), deviceB = phone(backend.handle);
    const a = deviceA.boot(), b = deviceB.boot();
    await Promise.all([a.pull(), b.pull()]);
    const aSave = takePaper(progressWith(['black'], ['decor_c1_1']), 1, 'challenge-3');
    const bSave = takePaper(progressWith(['british'], ['decor_c1_2']), 2, 'challenge-4');
    a.write(aSave);
    b.write(bSave);
    await a.sync.flush();
    expect((await b.sync.flush()).status).toBe('conflict');
    for (const [device, expected] of [[deviceA, aSave], [deviceB, bSave]] as const) {
      const cold = device.boot();
      await cold.pull();
      await cold.sync.flush();
      expect(cold.read()).toEqual(expected);
    }
    expect(backend.saved()).toEqual(aSave);
  });

  it('本地拒绝写入一次时保留两份数据，首页下次恢复可再试', async () => {
    const remote = takePaper(progressWith(['black'], ['decor_c1_1']), 2);
    const backend = server(remote);
    const device = phone(backend.handle);
    const local = blank();
    let durable = local;
    const onRemoteRestored = vi.fn((_p: Progress) => false);
    const sync = createWechatCloudSync({env:'cloud', wxApi:device.wxApi, isFresh:true,
      initialProgress:local, onRemoteRestored});
    await sync.pull(local);
    await sync.flush();
    expect(durable).toEqual(local);
    expect(backend.saved()).toEqual(remote);
    onRemoteRestored.mockImplementation(p => { durable = p; return true; });
    await sync.resumeRestore();
    expect(durable).toEqual(remote);
    expect(backend.pushes).toEqual([]);
  });
  it('真实游戏进关点卷之后才收到云档，退出并冷启动后能继续同一盘', async () => {
    const ctx = {} as CanvasContext;
    let now = 0;
    let durable = progressWith([], []);
    let remote = structuredClone(durable);
    let revision = 1;
    const received = deferred(), release = deferred();
    let delay = false;
    const device = phone(async request => {
      if (request.action === 'pull') {
        const snapshot = { status:'found', progress:structuredClone(remote), revision, serverDay };
        if (delay) { received.resolve(); await release.promise; }
        return snapshot;
      }
      if (request.expectedRevision !== revision) return { status:'conflict', progress:remote, revision, serverDay };
      remote = structuredClone(request.progress as Progress);
      return { status:'saved', revision:++revision, serverDay };
    });
    let app: ReturnType<typeof createProduct>;
    let sync: ReturnType<typeof createWechatCloudSync>;
    function startGame(p: Progress) {
      return createProduct(ctx, { progress:p, art:{images:{},status:'failed',failed:[]},
        serverDay:()=>serverDay, now:()=>now, random:()=>0, reducedMotion:true,
        sound:{enabled:false,unlock(){},play(){}},
        save(next){ durable=structuredClone(next); sync?.schedulePush(next); return true; } }, trayMainLevels);
    }
    function restart() {
      sync = createWechatCloudSync({ env:'cloud', wxApi:device.wxApi, debounceMs:60000, initialProgress:durable,
        canRestore:()=>app.state().screen==='home',
        onRemoteRestored(p){ durable=structuredClone(p); app=startGame(p); return true; } });
      app=startGame(durable);
    }
    // 首次启动会补齐多个合同，使用已正式保存的快照建立双端共同基线。
    app=startGame(durable);
    app.activate('start'); app.activate('exit');
    remote=structuredClone(durable);
    restart();
    await sync!.pull(durable);
    const collection = structuredClone(remote.recruitmentData) as ReturnType<typeof emptyRecruitmentData>;
    collection.collection.ownedCats.push('black');
    const room = remote.sceneDisplayData as {enabledDecorIds: string[]};
    remote={...remote, recruitmentData:collection, sceneDisplayData:{...room,enabledDecorIds:['decor_c1_2']}};
    revision++;
    delay=true;
    const pulling=sync!.pull(durable);
    await received.promise;
    app.activate('start');
    const before=app.state(), id=before.available[0];
    const point=visibleEndPoint(before.ribbons,new Set(before.removed),id);
    const x=before.layout.boardX+point.x*before.layout.boardScale, y=before.layout.boardY+point.y*before.layout.boardScale;
    app.pointerDown(1,x,y); app.pointerUp(1,x,y); now+=500;
    expect(app.state().removed).toContain(id);
    const runId=app.state().challengeId;
    release.resolve();
    await pulling;
    expect(app.state()).toMatchObject({screen:'playing',challengeId:runId,removed:[id]});
    app.activate('exit');
    expect(app.state().screen).toBe('home');
    await sync!.resumeRestore();
    await sync!.flush();
    expect(durable.recruitmentData).toMatchObject({collection:{ownedCats:expect.arrayContaining(['black'])}});
    expect(durable.sceneDisplayData).toMatchObject({enabledDecorIds:expect.arrayContaining(['decor_c1_2'])});
    expect(remote.mainTray).toEqual(durable.mainTray);
    restart();
    await sync!.pull(durable);
    app.activate('start');
    expect(app.state()).toMatchObject({screen:'playing',challengeId:runId,removed:[id]});
    expect(app.state().mainTray?.tray).toHaveLength(1);
    await sync!.flush();
  });
  it('断网再保存保留原始本机快照', async () => {
    const app = phone(() => { throw Error('offline'); }).boot();
    expect((await app.pull()).status).toBe('offline');
    const local = takePaper(progressWith([], []), 1);
    app.write(local);
    await app.sync.flush();
    expect(app.read()).toEqual(local);
  });
});
