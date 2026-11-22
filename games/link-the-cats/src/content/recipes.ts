import type { Board, LevelDefinition, StageDefinition } from '../core/types.ts';
import { copyBoard, generateBoard, findPath, solve } from '../core/board.ts';

export const CONTENT_VERSION = 'link-samples-72-v1';
export const CONTENT_SEED = 20261119;

function tutorialStage(id: string, board: Board, first: [number, number]): StageDefinition {
  if (!findPath(board, ...first)) throw new Error('Invalid tutorial guide');
  const rest = copyBoard(board);
  rest.cells[first[0]] = rest.cells[first[1]] = null;
  const solution = solve(rest);
  if (solution.status !== 'solved') throw new Error('Tutorial has no verified solution');
  return { id, board, witness: [first, ...solution.moves] };
}

/** Offline recipes; levels.ts imports only the emitted static definitions. */
export function buildSampleDefinitions(): LevelDefinition[] {
  const first: LevelDefinition[] = [
    {
      id: '1', number: 1, label: '一对小伙伴', chapter: 1, timeLimitMs: null, tutorial: 'straight',
      stages: [tutorialStage('1-1', { cols: 6, rows: 4, cells: [
        null, null, null, null, null, null,
        null, 0, 1, 0, 1, null,
        null, 0, 1, 0, 1, null,
        null, null, null, null, null, null,
      ] }, [7, 13])],
    },
    {
      id: '2', number: 2, label: '转个弯', chapter: 1, timeLimitMs: null, tutorial: 'bend',
      stages: [tutorialStage('2-1', { cols: 6, rows: 4, cells: [
        0, null, 1, 1, 2, 2,
        3, 0, 1, 1, 3, null,
        2, 2, 1, 1, 0, 0,
        2, 2, 3, 3, null, null,
      ] }, [0, 7])],
    },
    {
      id: '3', number: 3, label: '绕到外面', chapter: 1, timeLimitMs: null, tutorial: 'outside',
      stages: [tutorialStage('3-1', { cols: 6, rows: 4, cells: [
        0, 1, 2, 3, 1, 2,
        3, 0, 1, 2, 3, 0,
        1, 2, 3, 0, 1, 2,
        0, 3, 1, 2, 3, 0,
      ] }, [0, 18])],
    },
  ];
  const recipes = [
    { id: '4', number: 4, label: '再连一页', pairs: [12, 16], kinds: [3, 4], seconds: 180 },
    { id: '8', number: 8, label: '窗边午后', pairs: [18, 24, 24], kinds: [4, 6, 6], seconds: 360 },
    { id: '12', number: 12, label: '收好小书', pairs: [12, 18], kinds: [4, 5], seconds: 240 },
    { id: '18', number: 18, label: '纸间小路', pairs: [18, 24, 24], kinds: [6, 7, 8], seconds: 360 },
    { id: '30a', number: 30, label: '两幕小憩', pairs: [24, 24], kinds: [6, 6], seconds: 360 },
    { id: '30b', number: 30, label: '三幕小憩', pairs: [16, 16, 16], kinds: [6, 6, 6], seconds: 360 },
    { id: '48', number: 48, label: '阳台晚风', pairs: [12, 18], kinds: [6, 6], seconds: 240 },
    { id: '60', number: 60, label: '茶室寻猫', pairs: [24, 24, 24], kinds: [7, 8, 8], seconds: 360 },
    { id: '69', number: 69, label: '星夜相遇', pairs: [24, 24, 24], kinds: [8, 8, 8], seconds: 360 },
  ];
  return [...first, ...recipes.map(recipe => ({
    id: recipe.id, number: recipe.number, label: recipe.label, chapter: Math.ceil(recipe.number / 12),
    timeLimitMs: recipe.seconds * 1000,
    stages: recipe.pairs.map((pairs, index) => {
      const seed = CONTENT_SEED + recipe.number * 4099 + index * 17 + (recipe.id === '30b' ? 131 : 0);
      const generated = generateBoard(6, Math.ceil(pairs * 2 / 6), pairs, recipe.kinds[index], seed);
      return { id: recipe.id + '-' + (index + 1), ...generated };
    }),
  }))];
}

