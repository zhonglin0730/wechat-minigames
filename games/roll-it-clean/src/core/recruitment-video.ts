import type {RewardedResult} from './continue';
import type {createRecruitmentLedger, DrawReply} from './recruitment';

export type RecruitmentVideoAvailability = 'available' | 'not-integrated' | 'unavailable';
export interface RecruitmentVideoRequest {draw_request_id: string; poolVersion: string;}
export interface RecruitmentVideoResponse extends RecruitmentVideoRequest {result: RewardedResult;}
export interface RecruitmentVideoHost {
  availability(): RecruitmentVideoAvailability;
  request(request: RecruitmentVideoRequest, callback: (response: RecruitmentVideoResponse) => void): void;
}
export const disabledRecruitmentVideo: RecruitmentVideoHost = {
  availability: () => 'not-integrated',
  request() {throw Error('recruitment-video-not-integrated');},
};

export function createRecruitmentVideo(ledger: ReturnType<typeof createRecruitmentLedger>, host: RecruitmentVideoHost) {
  function availability() {
    const pool = ledger.pool();
    if (!pool.canDraw) return pool.unlocked.length ? 'all-owned' as const : 'locked' as const;
    if (Object.values(ledger.state().data.draws).some(draw => draw.phase === 'prepared')) return 'busy' as const;
    return host.availability();
  }
  function resolve(response: RecruitmentVideoResponse): DrawReply {
    const request = ledger.state().data.draws[response.draw_request_id];
    if (!request || request.source !== 'video' || request.poolVersion !== response.poolVersion) return {status: 'unknown-request'};
    return ledger.resolveDraw(response.draw_request_id, response.result);
  }
  function begin(id: string, callback: (reply: DrawReply) => void): DrawReply {
    const ready = availability();
    if (ready !== 'available') return {status: ready === 'busy' ? 'busy' : 'stopped'};
    const prepared = ledger.beginDraw(id, 'video');
    if (prepared.status !== 'ok' || prepared.request?.phase !== 'prepared') return prepared;
    const request = {draw_request_id: id, poolVersion: prepared.request.poolVersion};
    host.request(request, response => callback(resolve(response)));
    return prepared;
  }
  return {availability, begin, resolve};
}
