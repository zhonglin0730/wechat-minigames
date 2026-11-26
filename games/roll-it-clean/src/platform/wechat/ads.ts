import { createContinue, type RewardedResult } from '../ads';
import type { RecruitmentVideoHost } from '../../core/recruitment-video';

declare const wx: any;

export interface WechatAdHooks {
  /** 调起视频前暂停背景音乐 */
  onOpen?: () => void;
  /** 视频关闭或失败后恢复背景音乐 */
  onClose?: () => void;
  /** 可选注入自定义 wx 对象（用于单元测试） */
  wxApi?: any;
}

export interface AssistAdHost {
  mode: 'preview' | 'rewarded';
  fallbackFreeOnUnavailable?: boolean;
  show(kind: 'undo' | 'expand' | 'shuffle'): Promise<RewardedResult>;
}

interface RewardedVideoSlot {
  show(): Promise<RewardedResult>;
}

const slotCache = new Map<string, RewardedVideoSlot>();

/** 创建按 adUnitId 复用的微信激励视频单例（符合微信官方防回调叠加规范）。 */
export function createWechatRewardedVideo(adUnitId: string, hooks: WechatAdHooks = {}): RewardedVideoSlot {
  const api = hooks.wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
  const useCache = !hooks.wxApi && !!adUnitId;
  if (useCache && slotCache.has(adUnitId)) return slotCache.get(adUnitId)!;

  let instance: any = null;
  let pending: ((result: RewardedResult) => void) | null = null;

  function settle(result: RewardedResult) {
    const resolve = pending;
    if (!resolve) return;
    pending = null;
    hooks.onClose?.();
    resolve(result);
  }

  function ensureAd() {
    if (instance) return instance;
    if (!adUnitId || !api || typeof api.createRewardedVideoAd !== 'function') return null;
    instance = api.createRewardedVideoAd({ adUnitId });
    instance.onClose?.((res?: { isEnded?: boolean }) => {
      // 微信基础库 < 2.1.0 时 res 为 undefined，按完整观看处理；>= 2.1.0 必须判断 isEnded === true
      settle(res === undefined || res.isEnded === true ? 'rewarded' : 'dismissed');
    });
    instance.onError?.(() => {
      settle('unavailable');
    });
    return instance;
  }

  const slot: RewardedVideoSlot = {
    async show(): Promise<RewardedResult> {
      if (pending) return 'unavailable';
      const ad = ensureAd();
      if (!ad) return 'unavailable';
      return new Promise<RewardedResult>(resolve => {
        pending = resolve;
        hooks.onOpen?.();
        Promise.resolve(ad.show()).catch(() =>
          Promise.resolve(ad.load?.()).then(() => ad.show()).catch(() => settle('unavailable'))
        );
      });
    },
  };

  if (useCache) slotCache.set(adUnitId, slot);
  return slot;
}

/** 构造局内救援（撤回 / 加一格 / 打乱）激励视频宿主；未填 adUnitId 时自动退回体验免广模式。 */
export function createWechatAssistAd(
  adUnitId: string,
  hooks: WechatAdHooks & { fallbackFreeOnUnavailable?: boolean } = {}
): AssistAdHost {
  const api = hooks.wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
  const ready = !!adUnitId && !!api && typeof api.createRewardedVideoAd === 'function';
  if (!ready) {
    return {
      mode: 'preview',
      fallbackFreeOnUnavailable: true,
      async show() { return 'rewarded'; },
    };
  }
  const slot = createWechatRewardedVideo(adUnitId, hooks);
  return {
    mode: 'rewarded',
    fallbackFreeOnUnavailable: hooks.fallbackFreeOnUnavailable ?? true,
    show: () => slot.show(),
  };
}

/** 构造猫咪视频招募宿主；未填 adUnitId 时返回 not-integrated 保持「筹备中」禁用状态。 */
export function createWechatRecruitmentVideo(adUnitId: string, hooks: WechatAdHooks = {}): RecruitmentVideoHost {
  const api = hooks.wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
  const ready = () => !!adUnitId && !!api && typeof api.createRewardedVideoAd === 'function';
  const slot = ready() ? createWechatRewardedVideo(adUnitId, hooks) : null;
  return {
    availability: () => (ready() ? 'available' : 'not-integrated'),
    request(request, callback) {
      if (!slot) {
        callback({ ...request, result: 'unavailable' });
        return;
      }
      slot.show().then(result => callback({ ...request, result }));
    },
  };
}

export async function showRewardedVideo(): Promise<RewardedResult> { return 'unavailable'; }
export const requestContinue = createContinue({ showRewardedVideo });
