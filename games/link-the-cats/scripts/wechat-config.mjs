export function wechatConfig(env, release = false) {
  const appId = 'wx0469a424df1c1c50';
  if (env.LINK_CATS_APP_ID && env.LINK_CATS_APP_ID !== appId)
    throw Error('LINK_CATS_APP_ID 与《连个喵喵》不符，请检查当前环境');
  const adUnitId = env.LINK_CATS_AD_UNIT_ID || '';
  const cloudEnv = env.LINK_CATS_CLOUD_ENV || '';
  if (release === 'local' && (cloudEnv || adUnitId))
    throw Error('本机存档发行版只需本作真实 AppID，请勿同时配置云环境和广告位');
  if (release === true && (!cloudEnv || !adUnitId))
    throw Error('本作完整广告版构建需要云环境和激励视频广告位，请检查 LINK_CATS 配置');

  if (cloudEnv && !/^[a-zA-Z0-9_-]{1,80}$/.test(cloudEnv)) throw Error('云同步需要本作 AppID 和云环境 ID');
  if (adUnitId && (!cloudEnv || !/^adunit-[a-zA-Z0-9]+$/.test(adUnitId))) throw Error('视频需要本作广告位与云账号额度服务');
  return {appId, adUnitId, cloudEnv};
}

export function submissionDraft(source, {appId,cloudEnv,adUnitId}) {
  const selected=['通用',cloudEnv?'云存档版':'仅本机版'];
  if(adUnitId)selected.push('激励视频版');
  const label=appId==='touristappid'?'游客预览，不能上传。':'';
  const lines=source.trim().split(/\r?\n/);
  const split=lines.indexOf('## 服务与数据');
  if(split<0)throw Error('提交说明缺少服务与数据');
  const services=selected.map(key=>{
    const prefix='- '+key+'。';
    const line=lines.find(s=>s.startsWith(prefix));
    if(!line)throw Error('提交说明缺少'+key);
    return '- '+line.slice(prefix.length);
  });
  return label+selected.slice(1).join('、')+'。\n\n'+[...lines.slice(0,split+1),'',...services].join('\n')+'\n';
}
