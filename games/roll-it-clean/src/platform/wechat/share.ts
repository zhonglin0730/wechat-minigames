import shareCard from '../../../assets/wechat/share.json';
import { clearCopy } from '../../copy';

interface Callbacks {
  success(): void;
  fail(error: unknown): void;
}

interface ShareApi {
  onShareAppMessage?(makeCard: () => typeof shareCard): void;
  showShareMenu?(options: Callbacks & {menus: string[]}): void;
  shareAppMessage?(options: typeof shareCard & Callbacks): void;
  showToast?(options: {title: string; icon: 'none'}): void;
}

// 只记本机接口诊断，不记录分享对象、分享票据或启动参数。
function reportFailure(action: string, error: unknown) {
  const e = error as {errCode?: number; errMsg?: string; message?: string} | undefined;
  const message = e?.errMsg ?? e?.message ?? (typeof error === 'string' ? error : '');
  if (/\bcancel\b/i.test(message)) {
    console.info('[卷个干净分享]', action, '取消');
    return;
  }
  console.warn('[卷个干净分享]', action, '失败', e?.errCode ?? '', message);
  return true;
}

export function registerWechatShare(api: ShareApi): (() => void) | undefined {
  try {
    api.onShareAppMessage?.(() => {
      console.info('[卷个干净分享] 右上角菜单请求分享卡');
      return {...shareCard};
    });
  } catch (error) {
    reportFailure('onShareAppMessage', error);
  }

  if (api.showShareMenu) {
    try {
      api.showShareMenu({
        menus: ['shareAppMessage'],
        success: () => console.info('[卷个干净分享] showShareMenu 调用成功'),
        fail: error => reportFailure('showShareMenu', error),
      });
    } catch (error) {
      reportFailure('showShareMenu', error);
    }
  } else console.warn('[卷个干净分享] showShareMenu 不可用');

  if (!api.shareAppMessage) {
    console.warn('[卷个干净分享] shareAppMessage 不可用');
    return undefined;
  }
  const fail = (error: unknown) => {
    if (reportFailure('shareAppMessage', error)) {
      api.showToast?.({title: clearCopy.shareUnavailable, icon: 'none'});
    }
  };
  return () => {
    console.info('[卷个干净分享] 结算页调用 shareAppMessage');
    try {
      // 部分基础库没有主动转发回调。即使有，也不能据此判断好友已收到。
      api.shareAppMessage!({
        ...shareCard,
        success: () => console.info('[卷个干净分享] shareAppMessage 调用成功'),
        fail,
      });
    } catch (error) {
      fail(error);
    }
  };
}
