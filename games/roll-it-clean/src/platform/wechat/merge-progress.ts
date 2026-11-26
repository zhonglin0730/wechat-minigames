import type { Progress } from '../../core/progress';

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** 微信存储和云数据库都使用 JSON；对象字段顺序不影响存档，盘面事件顺序有意义。 */
export function sameCloudValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameCloudValue(item, right[index]));
  }
  if (!record(left) || !record(right)) return false;
  const keys = Object.keys(left).filter(key => left[key] !== undefined);
  return keys.length === Object.keys(right).filter(key => right[key] !== undefined).length
    && keys.every(key => Object.prototype.hasOwnProperty.call(right, key) && sameCloudValue(left[key], right[key]));
}

// 换盘时关号、事件、复活凭据一起保存；奖励余额也必须和发券/招募回执一起保存。
const atomicGroups: (keyof Progress)[][] = [
  ['currentLevel', 'unlockedLevel', 'bests', 'mainTray', 'challengeState', 'wholeProgress',
    'continueData', 'freeContinueUsed', 'failureStreaks', 'rooftopData'],
  ['recruitmentData', 'permanentData', 'dailyData', 'windmillData'],
];

function stringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(id => typeof id === 'string') && new Set(value).size === value.length;
}

function catsOnly(base: Progress, local: Progress, remote: Progress): unknown {
  const ledgers = [base, local, remote].map(p => p.recruitmentData);
  const lists: string[][] = [];
  const otherFields: (Record<string, unknown> & { collection: Record<string, unknown> })[] = [];
  for (const ledger of ledgers) {
    if (!record(ledger) || !record(ledger.collection)) return null;
    const { ownedCats, ...collection } = ledger.collection;
    if (!stringList(ownedCats)) return null;
    lists.push(ownedCats);
    otherFields.push({ ...ledger, collection });
  }
  // 仅允许纯新增所有权。若任一方动过票数、爪印、抽取流水等，不能把两次消费折成一次。
  if (!otherFields.every(value => sameCloudValue(value, otherFields[0]))
    || !lists[0].every(id => lists[1].includes(id) && lists[2].includes(id))) return null;
  return { ...otherFields[0], collection: { ...otherFields[0].collection, ownedCats: [...new Set(lists.flat())] } };
}

function mergeDisplay(base: unknown, local: unknown, remote: unknown): unknown {
  if (!record(base) || !record(local) || !record(remote)) return null;
  const { enabledDecorIds: before, ...baseRoom } = base;
  const { enabledDecorIds: ours, ...localRoom } = local;
  const { enabledDecorIds: theirs, ...remoteRoom } = remote;
  if (!stringList(before) || !stringList(ours) || !stringList(theirs)) return null;
  const room = sameCloudValue(localRoom, remoteRoom) || sameCloudValue(remoteRoom, baseRoom)
    ? localRoom : sameCloudValue(localRoom, baseRoom) ? remoteRoom : null;
  if (!room) return null;
  // 新摆上的取并集，已收起来的按共同基线移除，避免换机后重新摆出。
  const enabledDecorIds = [...new Set([...ours, ...theirs])].filter(id =>
    !before.includes(id) || (ours.includes(id) && theirs.includes(id)));
  return { ...room, enabledDecorIds };
}

/** 只接合共同基线之后可独立写入的部分。null 表示两份完整存档都需要保留。 */
export function mergeCloudProgress(base: Progress, local: Progress, remote: Progress): Progress | null {
  const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)] as (keyof Progress)[]);
  const groups = [...atomicGroups];
  for (const group of atomicGroups) for (const key of group) keys.delete(key);
  for (const key of keys) groups.push([key]);

  const result = { ...local };
  for (const group of groups) {
    const same = (a: Progress, b: Progress) => group.every(key => sameCloudValue(a[key], b[key]));
    if (same(remote, base) || same(remote, local)) continue;
    if (!same(local, base)) {
      if (group.includes('recruitmentData')) {
        if (group.some(key => key !== 'recruitmentData' &&
          (!sameCloudValue(base[key], local[key]) || !sameCloudValue(base[key], remote[key])))) return null;
        const cats = catsOnly(base, local, remote);
        if (!cats) return null;
        result.recruitmentData = cats;
      } else if (group[0] === 'sceneDisplayData') {
        const display = mergeDisplay(base.sceneDisplayData, local.sceneDisplayData, remote.sceneDisplayData);
        if (!display) return null;
        result.sceneDisplayData = display;
      } else return null;
      continue;
    }
    for (const key of group) {
      if (remote[key] === undefined) delete result[key];
      else Object.assign(result, { [key]: remote[key] });
    }
  }
  return result;
}
