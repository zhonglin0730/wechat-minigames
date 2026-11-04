export type RewardedResult = 'rewarded' | 'dismissed' | 'unavailable';
export type ContinueReason = 'soft-failure';
export interface RewardedAds { showRewardedVideo(): Promise<RewardedResult> }
export function createContinue(ads:RewardedAds){
 return async function requestContinue(_reason:ContinueReason):Promise<boolean>{return await ads.showRewardedVideo()==='rewarded';};
}
