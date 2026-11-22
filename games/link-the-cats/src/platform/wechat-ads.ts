export type Placement = 'continue' | 'recruit';
export type VideoOutcome = 'completed' | 'cancelled' | 'unavailable';
interface VideoClose { isEnded?: boolean }
interface RewardedAd {
  load(): Promise<void>;
  show(): Promise<void>;
  onError(f: () => void): void;
  offError(f: () => void): void;
  onClose(f: (event?: VideoClose) => void): void;
  offClose(f: (event?: VideoClose) => void): void;
}
export interface AdQuota {
  reserve(placement: Placement): Promise<string | null>;
  settle(token: string, shown: boolean): Promise<void>;
}
export function createWechatVideo(make: () => RewardedAd, quota: AdQuota) {
  let busy = false;
  let instance: RewardedAd | undefined;
  return async (placement: Placement, onShown: () => void): Promise<VideoOutcome> => {
    if (busy) return 'unavailable';
    busy = true;
    let token: string | null = null;
    let shown = false;
    try {
      const ad = instance ??= make();
      await ad.load();
      token = await quota.reserve(placement);
      if (!token) return 'unavailable';
      return await new Promise<VideoOutcome>((resolve) => {
        let done = false;
        const markShown = () => {
          if (shown) return;
          shown = true;
          onShown();
          if (token) void quota.settle(token, true).catch(() => {});
        };
        const finish = (outcome: VideoOutcome) => {
          if (done) return;
          done = true;
          ad.offError(failed);
          ad.offClose(closed);
          resolve(outcome);
        };
        const failed = () => finish(shown ? 'cancelled' : 'unavailable');
        const closed = (event?: VideoClose) => {
          if (done) return;
          markShown();
          finish(event?.isEnded === true ? 'completed' : 'cancelled');
        };
        ad.onError(failed);
        ad.onClose(closed);
        Promise.resolve().then(() => ad.show()).then(() => {
          if (!done) markShown();
        }, failed);
      });
    } catch { return 'unavailable'; }
    finally {
      busy = false;
      if (token && !shown) void quota.settle(token, false).catch(() => {});
    }
  };
}
