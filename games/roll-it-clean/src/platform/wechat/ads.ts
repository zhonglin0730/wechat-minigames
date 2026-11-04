import { createContinue, type RewardedResult } from '../ads';
export async function showRewardedVideo():Promise<RewardedResult>{return 'unavailable';}
export const requestContinue=createContinue({showRewardedVideo});
