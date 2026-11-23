export type CatId = 'orange' | 'calico' | 'black' | 'tabby' | 'british' | 'siamese' | 'american' | 'ragdoll';
export type CatAcquisition = 'initial_owned' | 'first_clear_direct_grant' | 'achievement_unlocked_recruitment_pool' | 'daily_task_grant' | 'hidden_easter_egg';
export interface CatDefinition {
  readonly id: CatId;
  readonly name: string;
  readonly acquisition: CatAcquisition;
  readonly unlockMainLevel: number;
  readonly poolWeight: number;
}
export interface CatCollectionRules {
  readonly version: string;
  readonly cats: readonly CatDefinition[];
  readonly duplicateThreshold: number;
  readonly marksPerDuplicate: number;
  readonly exchangeCost: number;
  readonly firstRecruitmentMainLevel?: number;
}

export const LEGACY_FIRST_RECRUITMENT_LEVEL = 3;
export const LEGACY_PERMANENT_FIRST_RECRUITMENT_GRANT = {onMainFirstClear: LEGACY_FIRST_RECRUITMENT_LEVEL, tickets: 1, maxPerAccount: 1} as const;
export const PERMANENT_FIRST_RECRUITMENT_GRANT = {onMainFirstClear: 8, tickets: 1, maxPerAccount: 1} as const;
export const SILVER_CAT_MAIN_LEVEL = 100;

/** revision.json 的 v1.1 样测基线；调整参数须升版并重新验证，不是永久产品常量。 */
export const CAT_COLLECTION_PLAYTEST_V1_1: CatCollectionRules = {
  version: 'cat-collection-v1.1-playtest-2026-11-04',
  cats: [
    {id: 'orange', name: '小橘', acquisition: 'initial_owned', unlockMainLevel: 0, poolWeight: 0},
    {id: 'calico', name: '花花', acquisition: 'first_clear_direct_grant', unlockMainLevel: 1, poolWeight: 0},
    {id: 'black', name: '墨墨', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 3, poolWeight: 25},
    {id: 'tabby', name: '阿狸', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 10, poolWeight: 25},
    {id: 'british', name: '团团', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 20, poolWeight: 15},
    {id: 'siamese', name: '点点', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 40, poolWeight: 15},
    {id: 'american', name: '银豆', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 70, poolWeight: 15},
    {id: 'ragdoll', name: '糯糯', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 100, poolWeight: 5},
  ],
  duplicateThreshold: 2,
  marksPerDuplicate: 1,
  exchangeCost: 3,
};

export const CAT_COLLECTION_V2: CatCollectionRules = {
  version: 'cat-collection-v2.0',
  cats: [
    {id: 'orange', name: '小橘', acquisition: 'initial_owned', unlockMainLevel: 0, poolWeight: 0},
    {id: 'calico', name: '花花', acquisition: 'first_clear_direct_grant', unlockMainLevel: 20, poolWeight: 0},
    {id: 'black', name: '墨墨', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 8, poolWeight: 25},
    {id: 'tabby', name: '阿狸', acquisition: 'first_clear_direct_grant', unlockMainLevel: 80, poolWeight: 0},
    {id: 'british', name: '团团', acquisition: 'achievement_unlocked_recruitment_pool', unlockMainLevel: 8, poolWeight: 15},
    {id: 'siamese', name: '点点', acquisition: 'daily_task_grant', unlockMainLevel: 0, poolWeight: 0},
    {id: 'american', name: '银豆', acquisition: 'first_clear_direct_grant', unlockMainLevel: SILVER_CAT_MAIN_LEVEL, poolWeight: 0},
    {id: 'ragdoll', name: '糯糯', acquisition: 'hidden_easter_egg', unlockMainLevel: 0, poolWeight: 0},
  ],
  duplicateThreshold: 2,
  marksPerDuplicate: 1,
  exchangeCost: 3,
  firstRecruitmentMainLevel: PERMANENT_FIRST_RECRUITMENT_GRANT.onMainFirstClear,
};

export interface CatCollection {
  highestMainLevelCleared: number;
  ownedCats: CatId[];
  freeTickets: number;
  duplicateMarks: number;
  consecutiveDuplicates: number;
}
export interface CatProbability {catId: CatId; weight: number; probability: number;}

export function initialCatCollection(rules = CAT_COLLECTION_PLAYTEST_V1_1): CatCollection {
  return {highestMainLevelCleared: 0, ownedCats: rules.cats.filter(cat => cat.acquisition === 'initial_owned').map(cat => cat.id),
    freeTickets: 0, duplicateMarks: 0, consecutiveDuplicates: 0};
}

export function recruitmentPool(collection: CatCollection, rules = CAT_COLLECTION_PLAYTEST_V1_1) {
  const unlocked = rules.cats.filter(cat => cat.acquisition === 'achievement_unlocked_recruitment_pool' && cat.unlockMainLevel <= collection.highestMainLevelCleared);
  const unowned = unlocked.filter(cat => !collection.ownedCats.includes(cat.id));
  const canDraw = unowned.length > 0;
  const pity = collection.consecutiveDuplicates >= rules.duplicateThreshold;
  const candidates = canDraw ? pity ? unowned : unlocked : [];
  const probabilities = (cats: readonly CatDefinition[]): CatProbability[] => {
    const total = cats.reduce((sum, cat) => sum + cat.poolWeight, 0);
    return rules.cats.map(cat => {
      const weight = cats.includes(cat) ? cat.poolWeight : 0;
      return {catId: cat.id, weight, probability: total ? weight / total : 0};
    });
  };
  return {
    poolVersion: JSON.stringify([rules.version, unlocked.map(cat => [cat.id, cat.poolWeight])]),
    unlocked, unowned, canDraw, pity,
    normalProbabilities: probabilities(unlocked), pityProbabilities: probabilities(unowned), drawProbabilities: probabilities(candidates),
    nextAchievement: rules.cats.find(cat => cat.acquisition === 'achievement_unlocked_recruitment_pool' && cat.unlockMainLevel > collection.highestMainLevelCleared) ?? null,
  };
}

export function disclosedPercentages(probabilities: readonly CatProbability[]): number[] {
  const total = probabilities.reduce((sum, cat) => sum + cat.weight, 0);
  if (!total) return probabilities.map(() => 0);
  const parts = probabilities.map((cat, index) => {
    const exact = cat.weight / total * 10000;
    return {index, units: Math.floor(exact), remainder: exact - Math.floor(exact)};
  });
  const remaining = 10000 - parts.reduce((sum, part) => sum + part.units, 0);
  const order = [...parts].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < remaining; i++) order[i].units++;
  return parts.map(part => part.units / 100);
}

export function parseCompanionCat(value: unknown, ownedCats: readonly CatId[]): CatId {
  const id = value === undefined ? 'orange' : value;
  if (!ownedCats.some(cat => cat === id)) throw Error('invalid-companion-cat');
  return id as CatId;
}

export function selectRecruitmentCat(probabilities: readonly CatProbability[], sample: number): CatId {
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) throw Error('invalid-recruitment-random-sample');
  const candidates = probabilities.filter(cat => cat.weight > 0);
  const total = candidates.reduce((sum, cat) => sum + cat.weight, 0);
  let remaining = sample * total;
  for (const cat of candidates) {
    if (remaining < cat.weight) return cat.catId;
    remaining -= cat.weight;
  }
  throw Error('empty-recruitment-pool');
}
