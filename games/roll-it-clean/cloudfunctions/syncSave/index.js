const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const COLLECTION = 'saves';

function beijingDay(nowMs = Date.now()) {
  const shifted = new Date(nowMs + 8 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function readDoc(docRef) {
  try {
    const res = await docRef.get();
    return res.data || null;
  } catch {
    return null;
  }
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  const serverDay = beijingDay();
  if (!OPENID) return { status: 'unauthorized', serverDay };

  const collection = db.collection(COLLECTION);
  const docRef = collection.doc(OPENID);

  if (event.action === 'pull') {
    const existing = await readDoc(docRef);
    if (!existing) return { status: 'missing', revision: 0, serverDay };
    return { status: 'found', revision: Number(existing.revision) || 1, progress: existing.progress, serverDay };
  }

  if (event.action === 'push') {
    const expected = Number.isInteger(event.expectedRevision) && event.expectedRevision >= 0 ? event.expectedRevision : 0;
    const progress = event.progress;
    if (!progress || typeof progress !== 'object') return { status: 'invalid-document', serverDay };
    if (JSON.stringify(progress).length > 512 * 1024) return { status: 'payload-too-large', serverDay };

    if (expected === 0) {
      // 首次建档：利用 _id = OPENID 主键唯一性原子插入，防止两台设备同时首次写入互相覆盖
      try {
        await collection.add({
          data: { _id: OPENID, revision: 1, progress, updatedAt: db.serverDate() },
        });
        return { status: 'saved', revision: 1, serverDay };
      } catch {
        const latest = await readDoc(docRef);
        return {
          status: 'conflict',
          revision: latest ? (Number(latest.revision) || 1) : 0,
          progress: latest ? latest.progress : null,
          serverDay,
        };
      }
    }

    // 已有文档：单条原子条件更新（where _id + revision 同时匹配才更新），消除读-改-写竞态
    const nextRevision = expected + 1;
    const updateRes = await collection
      .where({ _id: OPENID, revision: expected })
      .update({
        data: { revision: nextRevision, progress, updatedAt: db.serverDate() },
      });

    if (updateRes && updateRes.stats && updateRes.stats.updated === 1) {
      return { status: 'saved', revision: nextRevision, serverDay };
    }

    const latest = await readDoc(docRef);
    return {
      status: 'conflict',
      revision: latest ? (Number(latest.revision) || 1) : 0,
      progress: latest ? latest.progress : null,
      serverDay,
    };
  }

  return { status: 'unknown-action', serverDay };
};
