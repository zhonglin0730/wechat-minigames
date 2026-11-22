const DAY = 86400000;
const day = time => Math.floor((time + 8 * 3600000) / DAY);
function available(entries, placement, now) {
  const today = entries.filter(e => day(e.at) === day(now));
  const recent = entries.filter(e => now - e.at < 600000);
  return today.length < 5 && today.filter(e => e.placement === placement).length < (placement === 'continue' ? 3 : 2)
    && recent.length < 2 && recent.every(e => now - e.at >= 120000);
}
function createAccountApi({read, swap, now, token}) {
  return async (owner, message) => {
    const id = owner + ':save';
    if (message.action === 'load') {
      const row = await read(id);
      return row ? {revision:row.revision, raw:row.raw} : {revision:0, raw:null};
    }
    if (message.action === 'save') {
      if (!Number.isSafeInteger(message.expectedRevision) || message.expectedRevision < 0 ||
          typeof message.raw !== 'string' || !message.raw.length || Buffer.byteLength(message.raw) > 256 * 1024)
        throw Error('存档格式错误');
      const parsed = JSON.parse(message.raw);
      if (!parsed || !Number.isInteger(parsed.version) || typeof parsed.rulesVersion !== 'string' || !parsed.records)
        throw Error('存档格式错误');
      const recorded = await swap(id, message.expectedRevision, {raw:message.raw});
      return recorded ? {status:'ok', revision:message.expectedRevision+1} : {status:'conflict'};
    }
    const reserve = message.action === 'reserve';
    if (reserve ? !['continue','recruit'].includes(message.placement)
      : message.action !== 'settle' || typeof message.token !== 'string' || typeof message.shown !== 'boolean')
      throw Error('无效的广告请求');
    const quotaId = owner + ':quota';
    const requestToken = reserve ? token() : null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const row = await read(quotaId);
      const at = now();
      let entries = (row?.entries || []).filter(e => day(e.at) === day(at) || at - e.at < 600000);
      if (reserve) {
        if (!available(entries, message.placement, at)) return {status:'limited'};
        entries.push({token:requestToken, placement:message.placement, at, shown:false});
      } else {
        const entry = entries.find(e => e.token === message.token);
        if (!entry || entry.shown) return {status:'ok'};
        if (message.shown) { entry.shown = true; entry.at = at; }
        else entries = entries.filter(e => e !== entry);
      }
      if (await swap(quotaId, row?.revision || 0, {entries}))
        return reserve ? {status:'ok',token:requestToken} : {status:'ok'};
    }
    throw Error('账号进度正在其他设备上更新');
  };
}
module.exports = {createAccountApi};
