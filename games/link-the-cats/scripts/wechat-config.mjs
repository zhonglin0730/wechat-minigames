export function wechatConfig(env, release = false) {
  const appId = env.LINK_CATS_APP_ID || 'touristappid';
  const adUnitId = env.LINK_CATS_AD_UNIT_ID || '';
  const cloudEnv = env.LINK_CATS_CLOUD_ENV || '';
  if (release && (appId === 'touristappid' || !cloudEnv || !adUnitId))
    throw Error('本作完整广告版构建需要 AppID、云环境和激励视频广告位，请检查 LINK_CATS 配置');
  if (appId !== 'touristappid' && !/^wx[0-9a-f]{16}$/i.test(appId)) throw Error('请输入本作微信 AppID');
  if (cloudEnv && (appId === 'touristappid' || !/^[a-zA-Z0-9_-]{1,80}$/.test(cloudEnv))) throw Error('云同步需要本作 AppID 和云环境 ID');
  if (adUnitId && (!cloudEnv || !/^adunit-[a-zA-Z0-9]+$/.test(adUnitId))) throw Error('视频需要本作广告位与云账号额度服务');
  return {appId, adUnitId, cloudEnv};
}
