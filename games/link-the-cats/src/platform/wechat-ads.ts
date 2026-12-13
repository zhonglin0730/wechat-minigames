import { createSharedRewardedAd } from '../../../../shared/wechat-rewarded-ad.ts';

export type Placement = 'continue' | 'recruit';
export type VideoOutcome = 'completed' | 'cancelled' | 'unavailable' | 'aborted';
export interface VideoControl { cancel?:()=>void }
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
  let busy=false,instance:RewardedAd|undefined;
  return async (placement:Placement,onShown:()=>void,control:VideoControl={}):Promise<VideoOutcome>=>{
    if(busy)return 'unavailable';
    busy=true;
    try{
      const ad=instance??=make();
      return await new Promise<VideoOutcome>(resolve=>{
        let done=false,shown=false,attached=false,token:string|null=null;
        const settle=(key:string,viewed:boolean)=>void quota.settle(key,viewed).catch(()=>{});
        const finish=(outcome:VideoOutcome)=>{
          if(done)return;
          done=true;clearTimeout(timer);delete control.cancel;
          if(attached){ad.offError(failed);ad.offClose(closed);}
          if(token&&!shown)settle(token,false);
          resolve(outcome);
        };
        const failed=()=>finish(shown?'cancelled':'unavailable');
        const expire=()=>{instance=undefined;failed();};
        let timer=setTimeout(expire,9000);
        const markShown=()=>{
          if(shown||done)return;
          shown=true;
          clearTimeout(timer);
          // SDK 已确认展示后，只接受明确完播。丢失关闭回调时也要允许返回游戏。
          timer=setTimeout(expire,120000);
          settle(token!,true);onShown();
        };
        const closed=(event?:VideoClose)=>{
          if(done)return;
          markShown();finish(event?.isEnded===true?'completed':'cancelled');
        };
        // 只有交给 SDK 以前能撤回。迟到的预约必须释放，不能跳出视频。
        control.cancel=()=>finish('aborted');
        async function prepare(){
          await ad.load();
          if(done)return;
          token=await quota.reserve(placement);
          if(done){if(token)settle(token,false);return;}
          if(!token){finish('unavailable');return;}
          delete control.cancel;
          attached=true;
          ad.onError(failed);ad.onClose(closed);
          await ad.show();
          markShown();
        }
        void prepare().catch(failed);
      });
    }catch{return 'unavailable';}
    finally{busy=false;}
  };
}

/** 100 UV 流量主开通前的首发限免激励视频通道（复用 shared/wechat-rewarded-ad）。 */
export function createWechatPreLaunchVideo(adUnitId: string) {
  const slot = createSharedRewardedAd({
    adUnitId,
    noAdFallbackMode: 'free',
    fallbackOnLoadError: false,
  });
  return async (_placement: Placement, onShown: () => void): Promise<VideoOutcome> => {
    const outcome = await slot.show();
    if (outcome === 'completed' || outcome === 'free') {
      onShown();
      return 'completed';
    }
    return outcome === 'dismissed' ? 'cancelled' : 'unavailable';
  };
}
