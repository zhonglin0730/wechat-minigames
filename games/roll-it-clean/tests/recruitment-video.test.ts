import {describe, it, expect, vi} from 'vitest';
import {createRecruitmentLedger, emptyRecruitmentData, type RecruitmentData} from '../src/core/recruitment';
import {createRecruitmentVideo, disabledRecruitmentVideo, type RecruitmentVideoHost, type RecruitmentVideoRequest, type RecruitmentVideoResponse} from '../src/core/recruitment-video';

function setup(allOwned = false) {
  let durable = emptyRecruitmentData(), allow = true;
  Object.assign(durable.collection, {highestMainLevelCleared: 10, ownedCats: allOwned ? ['orange', 'black', 'tabby'] : ['orange', 'black'], freeTickets: 5, duplicateMarks: 4, consecutiveDuplicates: 1});
  const random = vi.fn(() => 0), save = vi.fn((next: RecruitmentData) => {if (!allow) return false; durable = structuredClone(next); return true;});
  const ledger = createRecruitmentLedger(durable, {save, random});
  let respond: (response: RecruitmentVideoResponse) => void, prepared: RecruitmentVideoRequest;
  const request = vi.fn((value: RecruitmentVideoRequest, callback: typeof respond) => {prepared = value; respond = callback;});
  const host: RecruitmentVideoHost = {availability: vi.fn(() => 'available' as const), request};
  const video = createRecruitmentVideo(ledger, host), callback = vi.fn();
  return {ledger, video, host, request, callback, random, save, durable: () => structuredClone(durable), allow: (value: boolean) => {allow = value;},
    respond: (result: RecruitmentVideoResponse['result']) => respond({...prepared, result})};
}
describe('P2-B 额外招募视频本地合同（无真实广告与频控）', () => {
  it.each(['dismissed', 'unavailable'] as const)('%s回调不扣券、不改印/保底/所有权，迟到完成100次不翻转', result => {
    const t = setup(), before = t.durable().collection; expect(t.video.availability()).toBe('available');
    const first = t.video.begin('video-one', t.callback); expect(first.status).toBe('ok');
    expect(t.request.mock.calls[0][0]).toEqual({draw_request_id: 'video-one', poolVersion: t.ledger.pool().poolVersion});
    expect(first.request).not.toHaveProperty('catId'); expect(first.request).not.toHaveProperty('reward');
    t.respond(result); expect(t.durable().collection).toEqual(before);
    for (let i = 0; i < 100; i++) t.respond('rewarded');
    expect(t.durable().collection).toEqual(before); expect(t.callback.mock.lastCall![0].request).not.toHaveProperty('catId'); expect(t.random).toHaveBeenCalledTimes(1);
  });
  it('视频完成一次招募，与券同池同保底；重复回调不再抽取或授予', () => {
    const t = setup(), poolVersion = t.ledger.pool().poolVersion;
    t.video.begin('duplicate-video', t.callback); t.respond('rewarded');
    expect(t.durable().collection).toMatchObject({freeTickets: 5, duplicateMarks: 5, consecutiveDuplicates: 2});
    t.ledger.beginDraw('pity-ticket', 'ticket'); const result = t.ledger.resolveDraw('pity-ticket');
    expect(result.request).toMatchObject({catId: 'tabby', pity: true, poolVersion, reward: 'new-cat'});
    const after = t.durable(); for (let i = 0; i < 100; i++) t.respond('rewarded'); expect(t.durable()).toEqual(after); expect(t.random).toHaveBeenCalledTimes(2);
  });
  it('券连续重复后视频也遵循保底，完成不扣券且新猫清零', () => {
    const t = setup(); t.ledger.beginDraw('ticket-first', 'ticket'); t.ledger.resolveDraw('ticket-first');
    t.video.begin('video-pity', t.callback); t.respond('rewarded');
    expect(t.callback.mock.lastCall![0].request).toMatchObject({catId: 'tabby', reward: 'new-cat', pity: true});
    expect(t.durable().collection).toMatchObject({freeTickets: 4, consecutiveDuplicates: 0, duplicateMarks: 5});
  });
  it('全当前池拥有时关闭入口，连可用性/视频请求均不调用，计数保留', () => {
    const t = setup(true), before = t.durable(); expect(t.video.availability()).toBe('all-owned');
    expect(t.video.begin('must-not-show', t.callback).status).toBe('stopped');
    expect(t.host.availability).not.toHaveBeenCalled(); expect(t.request).not.toHaveBeenCalled(); expect(t.save).not.toHaveBeenCalled(); expect(t.random).not.toHaveBeenCalled(); expect(t.durable()).toEqual(before);
  });
  it.each(['not-integrated', 'unavailable'] as const)('预判%s时不准备、不请求、不改计数', state => {
    const t = setup(), before = t.durable(); t.host.availability = () => state;
    expect(t.video.availability()).toBe(state); expect(t.video.begin('disabled', t.callback).status).toBe('stopped');
    expect(t.request).not.toHaveBeenCalled(); expect(t.random).not.toHaveBeenCalled(); expect(t.durable()).toEqual(before);
  });
  it('默认P3-D禁用桩；主线3前不请求视频', () => {
    const t = setup(), video = createRecruitmentVideo(t.ledger, disabledRecruitmentVideo);
    expect(video.availability()).toBe('not-integrated'); expect(video.begin('no-ad', t.callback).status).toBe('stopped'); expect(t.random).not.toHaveBeenCalled();
    const initial = createRecruitmentLedger(emptyRecruitmentData(), {random: t.random, save: t.save}), locked = createRecruitmentVideo(initial, t.host);
    expect(locked.availability()).toBe('locked'); expect(locked.begin('locked', t.callback).status).toBe('stopped'); expect(t.request).not.toHaveBeenCalled();
  });
  it('准备拒写不请求视频；prepared期间互斥，错误请求/版本不改变结果', () => {
    const t = setup(); t.allow(false); expect(t.video.begin('prepare-fail', t.callback).status).toBe('write-failed'); expect(t.request).not.toHaveBeenCalled();
    expect(t.video.availability()).toBe('busy'); expect(t.video.begin('second', t.callback).status).toBe('busy');
    const version = t.ledger.pool().poolVersion; expect(t.video.resolve({draw_request_id: 'other', poolVersion: version, result: 'rewarded'}).status).toBe('unknown-request');
    expect(t.video.resolve({draw_request_id: 'prepare-fail', poolVersion: 'future', result: 'rewarded'}).status).toBe('unknown-request');
    t.allow(true); t.video.resolve({draw_request_id: 'prepare-fail', poolVersion: version, result: 'unavailable'});
    expect(t.durable().collection).toMatchObject({freeTickets: 5, duplicateMarks: 4, consecutiveDuplicates: 1});
  });
});
