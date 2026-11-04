import type { RewardedResult } from '../core/continue';
import type { ContinueToken,ContinueResponse } from '../core/continue-ledger';
export type { RewardedResult } from '../core/continue';
export type ContinueReason = 'soft-failure';
export interface RewardedAds { showRewardedVideo(): Promise<RewardedResult> }
export function createContinue(ads:RewardedAds){
 return async function requestContinue(request:ContinueToken):Promise<ContinueResponse>{return {...request,result:await ads.showRewardedVideo()};};
}
