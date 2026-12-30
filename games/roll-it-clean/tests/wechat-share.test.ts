import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {registerWechatShare} from '../src/platform/wechat/share';
import {clearCopy} from '../src/copy';
import card from '../assets/wechat/share.json';

describe('微信主线结算分享', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('菜单失败仍能手动分享，回调成功不宣称已经送达', () => {
    const showToast = vi.fn();
    const share = registerWechatShare({
      showShareMenu: options => options.fail({errCode: 9, errMsg: 'menu denied'}),
      shareAppMessage: options => {
        expect(options).toMatchObject(card);
        options.success();
      },
      showToast,
    });
    expect(console.warn).toHaveBeenCalledWith('[卷个干净分享]', 'showShareMenu', '失败', 9, 'menu denied');
    expect(share).toBeTypeOf('function');
    share!();
    expect(console.info).toHaveBeenCalledWith('[卷个干净分享] shareAppMessage 调用成功');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('没有回调或用户取消时不弹错，明确失败才提示，之后还可重试', () => {
    const showToast = vi.fn();
    let count = 0;
    const share = registerWechatShare({
      showShareMenu: options => options.success(),
      shareAppMessage: options => {
        count++;
        if (count === 2) options.fail({errMsg:'shareAppMessage:fail cancel'});
        if (count === 3) options.fail({errMsg:'shareAppMessage:fail denied'});
      },
      showToast,
    })!;
    share(); share();
    expect(showToast).not.toHaveBeenCalled();
    share(); share();
    expect(count).toBe(4);
    expect(showToast).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith({title:clearCopy.shareUnavailable, icon:'none'});
  });

  it('菜单注册与主动分享同步异常不阻断启动或结算', () => {
    const showToast = vi.fn();
    const fail = () => { throw new Error('unsupported'); };
    const share = registerWechatShare({onShareAppMessage:fail,showShareMenu:fail,shareAppMessage:fail,showToast});
    expect(showToast).not.toHaveBeenCalled();
    expect(share!).not.toThrow();
    expect(showToast).toHaveBeenCalledTimes(1);
  });

  it('缺少主动分享能力时仍提供菜单卡片，不注册失效的结算按钮', () => {
    const onShareAppMessage = vi.fn();
    expect(registerWechatShare({onShareAppMessage})).toBeUndefined();
    expect(onShareAppMessage.mock.calls[0][0]()).toEqual(card);
  });
});
