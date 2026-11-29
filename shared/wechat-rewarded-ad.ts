/**
 * 微信激励视频广告单例封装与 100 UV 流量主前「首发限免」兜底策略。
 * 纯平台无关 TypeScript，不含任何浏览器专属全局标识符。
 */

export type SharedRewardedOutcome = 'completed' | 'dismissed' | 'unavailable' | 'free';

export interface SharedRewardedAdOptions {
  /** 激励视频广告位 ID；留空时依据 noAdFallbackMode 决定放行首发限免或返回不可用 */
  adUnitId: string;
  /** 可选注入 wx 对象（单元测试或自定义广告工厂使用） */
  wxApi?: any;
  /** 自定义广告实例工厂（传入时优先使用它创建实例） */
  createAd?: () => any;
  /** 未填 adUnitId 或运行环境不支持时的兜底策略：'free' 走首发限免，'unavailable' 返回不可用 */
  noAdFallbackMode?: 'free' | 'unavailable';
  /** 首发限免提示文案；传空字符串时不弹 toast */
  freeToastText?: string;
  /** 线上广告无填充/加载失败时是否降级发放免费奖励（默认 false，不掩盖异常） */
  fallbackOnLoadError?: boolean;
  /** 展示广告前回调（通常用于暂停 BGM） */
  onOpen?: () => void;
  /** 广告关闭或失败后回调（通常用于恢复 BGM） */
  onClose?: () => void;
  /** 是否按 adUnitId 全局复用单例（未传自定义 wxApi / createAd 时默认 true） */
  useGlobalCache?: boolean;
}

export interface SharedRewardedAdSlot {
  isReady(): boolean;
  show(): Promise<SharedRewardedOutcome>;
}

const cachedSlots = new Map<string, SharedRewardedAdSlot>();

function resolveDefaultWxApi(): any {
  return (globalThis as { wx?: any }).wx;
}

/**
 * 创建微信激励视频广告单例槽位：
 * - 单实例只绑定一次 onClose / onError，防止多次触发回调叠加；
 * - 内置并发锁防止连续点击重复弹广告；
 * - show() 失败自动执行一次 load() + show() 重试；
 * - 支持流量主开通前的「首发限免」模式。
 */
export function createSharedRewardedAd(options: SharedRewardedAdOptions): SharedRewardedAdSlot {
  const adUnitId = String(options.adUnitId || '').trim();
  const api = options.wxApi ?? resolveDefaultWxApi();
  const noAdFallbackMode = options.noAdFallbackMode ?? 'unavailable';
  const freeToastText = options.freeToastText ?? '首发限免已发放';
  const fallbackOnLoadError = options.fallbackOnLoadError === true;
  const useCache =
    options.useGlobalCache ?? (!options.wxApi && !options.createAd && adUnitId.length > 0);

  if (useCache && cachedSlots.has(adUnitId)) {
    return cachedSlots.get(adUnitId)!;
  }

  let instance: any = null;
  let pending: ((outcome: SharedRewardedOutcome) => void) | null = null;

  function canCreateAd(): boolean {
    if (typeof options.createAd === 'function') return true;
    return adUnitId.length > 0 && Boolean(api && typeof api.createRewardedVideoAd === 'function');
  }

  function settle(outcome: SharedRewardedOutcome): void {
    const resolve = pending;
    if (!resolve) return;
    pending = null;
    try {
      options.onClose?.();
    } catch {
      // 忽略恢复回调异常
    }
    resolve(outcome);
  }

  function ensureAd(): any {
    if (instance) return instance;
    if (!canCreateAd()) return null;
    instance = typeof options.createAd === 'function'
      ? options.createAd()
      : api.createRewardedVideoAd({ adUnitId });
    if (!instance) return null;

    instance.onClose?.((res?: { isEnded?: boolean }) => {
      // 微信基础库 < 2.1.0 时 res 可能为 undefined，按完整观看处理；>= 2.1.0 判断 isEnded === true
      settle(res === undefined || res.isEnded === true ? 'completed' : 'dismissed');
    });
    instance.onError?.(() => {
      if (fallbackOnLoadError) {
        if (api && typeof api.showToast === 'function') {
          try {
            api.showToast({ title: '广告暂未就绪，本次直接发放', icon: 'none', duration: 1400 });
          } catch {
            // 忽略提示弹窗异常
          }
        }
        settle('free');
      } else {
        settle('unavailable');
      }
    });
    return instance;
  }

  const slot: SharedRewardedAdSlot = {
    isReady(): boolean {
      return canCreateAd();
    },
    async show(): Promise<SharedRewardedOutcome> {
      if (pending) return 'unavailable';
      if (!canCreateAd()) {
        if (noAdFallbackMode === 'free') {
          if (freeToastText && api && typeof api.showToast === 'function') {
            try {
              api.showToast({ title: freeToastText, icon: 'none', duration: 1200 });
            } catch {
              // 忽略提示弹窗异常
            }
          }
          return 'free';
        }
        return 'unavailable';
      }

      const ad = ensureAd();
      if (!ad) return noAdFallbackMode === 'free' ? 'free' : 'unavailable';

      return new Promise<SharedRewardedOutcome>((resolve) => {
        pending = resolve;
        try {
          options.onOpen?.();
        } catch {
          // 忽略打开回调异常
        }
        const handleLoadOrShowError = () => {
          if (fallbackOnLoadError) {
            if (api && typeof api.showToast === 'function') {
              try {
                api.showToast({ title: '广告暂未就绪，本次直接发放', icon: 'none', duration: 1400 });
              } catch {
                // 忽略提示弹窗异常
              }
            }
            settle('free');
          } else {
            settle('unavailable');
          }
        };
        Promise.resolve(ad.show()).catch(() =>
          Promise.resolve(typeof ad.load === 'function' ? ad.load() : undefined)
            .then(() => ad.show())
            .catch(handleLoadOrShowError)
        );
      });
    },
  };

  if (useCache) cachedSlots.set(adUnitId, slot);
  return slot;
}
