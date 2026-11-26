import { describe, expect, it, vi } from 'vitest';
import { createWechatAssistAd, createWechatRecruitmentVideo, createWechatRewardedVideo } from '../src/platform/wechat/ads';
import { createProduct } from '../src/render/product';
import { parseProgress } from '../src/core/progress';
import { trayMainLevels } from '../src/content/tray-main';
import { campaignRounds } from '../src/content/campaign-rounds';
import { createStorageSolver } from '../src/core/storage-game';
import { visibleEndPoint } from '../src/render/hit';
import type { CanvasContext } from '../src/render/types';

function createMockWxAd() {
  let closeCb: ((res?: { isEnded?: boolean }) => void) | null = null;
  let errorCb: ((err: unknown) => void) | null = null;
  const ad = {
    load: vi.fn(() => Promise.resolve()),
    show: vi.fn(() => Promise.resolve()),
    onClose: vi.fn((cb: (res?: { isEnded?: boolean }) => void) => { closeCb = cb; }),
    onError: vi.fn((cb: (err: unknown) => void) => { errorCb = cb; }),
  };
  const wxApi = {
    createRewardedVideoAd: vi.fn(() => ad),
  };
  return {
    wxApi,
    ad,
    triggerClose: (res?: { isEnded?: boolean }) => closeCb?.(res),
    triggerError: (err: unknown = { errCode: 1004 }) => errorCb?.(err),
  };
}

describe('微信激励视频广告适配器', () => {
  it('未填 adUnitId 时自动退回免广体验模式与未接入招募状态', async () => {
    const { wxApi } = createMockWxAd();
    const assist = createWechatAssistAd('', { wxApi });
    expect(assist.mode).toBe('preview');
    expect(await assist.show('expand')).toBe('rewarded');
    expect(wxApi.createRewardedVideoAd).not.toHaveBeenCalled();

    const recruit = createWechatRecruitmentVideo('', { wxApi });
    expect(recruit.availability()).toBe('not-integrated');
  });

  it('完整观看发奖、中途关闭不发奖、并正确触发音乐暂停与恢复', async () => {
    const { wxApi, triggerClose } = createMockWxAd();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const slot = createWechatRewardedVideo('adunit-assist-01', { wxApi, onOpen, onClose });

    const p1 = slot.show();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(wxApi.createRewardedVideoAd).toHaveBeenCalledTimes(1);
    // 并发重入直接返回 unavailable，不叠加监听
    expect(await slot.show()).toBe('unavailable');
    triggerClose({ isEnded: true });
    expect(await p1).toBe('rewarded');
    expect(onClose).toHaveBeenCalledTimes(1);

    // 复用同一实例，中途退出返回 dismissed
    const p2 = slot.show();
    expect(wxApi.createRewardedVideoAd).toHaveBeenCalledTimes(1);
    triggerClose({ isEnded: false });
    expect(await p2).toBe('dismissed');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('首次 show 失败自动 load 后重播，无填充触发 onError 时返回 unavailable', async () => {
    const { wxApi, ad, triggerError } = createMockWxAd();
    ad.show.mockRejectedValueOnce(new Error('not loaded')).mockResolvedValueOnce(undefined);
    const slot = createWechatRewardedVideo('adunit-assist-02', { wxApi });
    const p = slot.show();
    await Promise.resolve();
    await Promise.resolve();
    expect(ad.load).toHaveBeenCalledTimes(1);
    triggerError({ errCode: 1004 });
    expect(await p).toBe('unavailable');
  });

  it('视频招募宿主在配置 adUnitId 后暴露 available 并完整回传结果', async () => {
    const { wxApi, triggerClose } = createMockWxAd();
    const recruit = createWechatRecruitmentVideo('adunit-recruit-01', { wxApi });
    expect(recruit.availability()).toBe('available');
    const reply = await new Promise(resolve => {
      recruit.request({ draw_request_id: 'draw-1', poolVersion: 'v2' }, resolve);
      triggerClose({ isEnded: true });
    });
    expect(reply).toEqual({ draw_request_id: 'draw-1', poolVersion: 'v2', result: 'rewarded' });
  });

  it('开启广告模式后每关仅首次撤回免费，换入下一盘后再次撤回必须触发激励视频', async () => {
    let now = 0;
    const noop = () => {};
    const ctx = { createLinearGradient: () => ({ addColorStop: noop }) } as unknown as CanvasContext;
    for (const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const) {
      (ctx[k] as unknown) = noop;
    }
    const show = vi.fn(async () => 'rewarded' as const);
    const app = createProduct(ctx, {
      progress: parseProgress(undefined, undefined, 'off', trayMainLevels.length),
      art: { images: {}, status: 'failed', failed: [] },
      now: () => now,
      random: () => 0,
      serverDay: () => '2026-11-26',
      sound: { enabled: false, unlock: noop, play: noop },
      reducedMotion: true,
      assistAd: { mode: 'rewarded', fallbackFreeOnUnavailable: true, show },
      save: () => true,
    }, trayMainLevels);

    const tick = (dt = 600) => { now += dt; app.draw(now); };
    const tap = (id: string) => {
      const s = app.state();
      const p = visibleEndPoint(s.ribbons, new Set(s.removed), id)!;
      const x = s.layout.boardX + p.x * s.layout.boardScale;
      const y = s.layout.boardY + p.y * s.layout.boardScale;
      app.pointerDown(1, x, y);
      app.pointerUp(1, x, y);
    };

    app.activate('start');
    // 第 1 盘：取 1 卷后撤回 -> 本关首次免费，不弹广告
    tap(app.state().available[0]);
    tick(600);
    app.activate('undo');
    app.activate('assist-confirm');
    expect(show).toHaveBeenCalledTimes(0);

    // 清完第 1 盘进入第 2 盘
    const r0 = campaignRounds(1)[0];
    for (const id of createStorageSolver(r0).solve()!) { tap(id); tick(1200); }
    tick(1600);
    expect(app.state().mainTray?.roundIndex).toBe(1);

    // 第 2 盘：取 1 卷再撤回 -> 跨盘仍计入已用首次免费，必须触发激励视频
    tap(app.state().available[0]);
    tick(600);
    app.activate('undo');
    app.activate('assist-confirm');
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledWith('undo');
  });
});
