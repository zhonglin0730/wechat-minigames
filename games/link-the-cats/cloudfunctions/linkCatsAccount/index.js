const cloud = require('wx-server-sdk');
const { createHash, randomUUID } = require('node:crypto');
const { createAccountApi } = require('./logic.js');
cloud.init({env: cloud.DYNAMIC_CURRENT_ENV});
const collection = cloud.database().collection('linkCatsAccounts');
async function read(id) {
  const result = await collection.where({_id:id}).limit(1).get();
  return result.data[0] || null;
}
async function swap(id, expected, fields) {
  const data = {...fields, revision: expected + 1};
  if (expected === 0) {
    try { await collection.add({data:{...data, _id:id}}); return true; }
    catch (error) {
      // 只将已存在的同一账号文档解释为并发创建，权限/网络错误向上传递。
      if (await read(id)) return false;
      throw error;
    }
  }
  const result = await collection.where({_id:id, revision:expected}).update({data});
  return result.stats.updated === 1;
}
exports.main = async event => {
  const {OPENID, APPID} = cloud.getWXContext();
  if (!OPENID || !APPID) throw Error('需要微信登录身份');
  const owner = createHash('sha256').update(APPID + ':' + OPENID).digest('hex');
  return createAccountApi({read, swap, now: Date.now, token: randomUUID})(owner, event);
};
