/** 微信小游戏发布配置：留空时自动走本机体验/离线降级，填入正式 ID 即刻生效。 */
export const WECHAT_CONFIG = {
  /** 微信云开发环境 ID（微信开发者工具开通云开发后填入；留空则仅用本机 wx.getStorageSync） */
  cloudEnv: '',
  /** 激励视频广告位 ID（满 500 UV 开通流量主后在公众平台创建并填入；留空则保持免广体验） */
  adUnitIds: {
    /** 局内救援（撤回 / 加一格 / 打乱） */
    assist: '',
    /** 猫咪视频招募 */
    recruitment: '',
  },
  /** 当广告位已配置但遇到无填充或网络异常时，降级为本次免费开放，避免卡死玩家 */
  fallbackFreeOnAdUnavailable: true,
} as const;
