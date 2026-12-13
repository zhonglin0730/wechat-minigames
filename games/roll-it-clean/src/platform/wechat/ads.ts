import { createSharedRewardedAd } from '../../../../../shared/wechat-rewarded-ad';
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

/** 创建按 adUnitId 复用的微信激励视频单例（委托 shared/wechat-rewarded-ad 实现防重入与单实例复用）。 */
export function createWechatRewardedVideo(adUnitId: string, hooks: WechatAdHooks = {}): RewardedVideoSlot {
  const api = hooks.wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
  const sharedSlot = createSharedRewardedAd({
    adUnitId,
    wxApi: api,
    noAdFallbackMode: 'unavailable',
    fallbackOnLoadError: false,
    onOpen: hooks.onOpen,
    onClose: hooks.onClose,
    useGlobalCache: !hooks.wxApi && !!adUnitId,
  });

  return {
    async show(): Promise<RewardedResult> {
      const outcome = await sharedSlot.show();
      if (outcome === 'completed' || outcome === 'free') return 'rewarded';
      if (outcome === 'dismissed') return 'dismissed';
      return 'unavailable';
    },
  };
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
