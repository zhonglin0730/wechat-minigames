// 《喵村来信》4×4 摆放题纯 TS 规则与 DFS 全解枚举求解器
import type { Cell, PlacedPiece, PlacementPuzzle, PuzzlePieceSpec } from './types.ts';

export function cellKey(c: Cell): string {
  return `${c.r},${c.c}`;
}

export function normalizeShape(cells: Cell[]): Cell[] {
  const minR = Math.min(...cells.map((c) => c.r));
  const minC = Math.min(...cells.map((c) => c.c));
  return cells
    .map((c) => ({ r: c.r - minR, c: c.c - minC }))
    .sort((a, b) => (a.r !== b.r ? a.r - b.r : a.c - b.c));
}

export function rotateShape(baseShape: Cell[], rotation: 0 | 1 | 2 | 3): Cell[] {
  let curr = baseShape.map((c) => ({ r: c.r, c: c.c }));
  for (let i = 0; i < rotation; i++) {
    curr = curr.map((c) => ({ r: c.c, c: -c.r }));
  }
  return normalizeShape(curr);
}

export function shapeSignature(cells: Cell[]): string {
  return normalizeShape(cells)
    .map((c) => `${c.r}:${c.c}`)
    .join('|');
}

export function getDistinctRotations(piece: PuzzlePieceSpec): Array<0 | 1 | 2 | 3> {
  if (!piece.canRotate) return [0];
  const seen = new Set<string>();
  const out: Array<0 | 1 | 2 | 3> = [];
  for (const rot of [0, 1, 2, 3] as const) {
    const sig = shapeSignature(rotateShape(piece.baseShape, rot));
    if (!seen.has(sig)) {
      seen.add(sig);
      out.push(rot);
    }
  }
  return out;
}

export function getOccupiedCells(piece: PuzzlePieceSpec, placed: PlacedPiece): Cell[] {
  const rel = rotateShape(piece.baseShape, placed.rotation);
  return rel.map((c) => ({ r: placed.anchor.r + c.r, c: placed.anchor.c + c.c }));
}

export function isPlacementValid(
  puzzle: PlacementPuzzle,
  placed: PlacedPiece,
  existingPlacements: PlacedPiece[]
): { ok: boolean; reason?: 'out_of_bounds' | 'off_mat' | 'overlap' } {
  const piece = puzzle.pieces.find((p) => p.id === placed.pieceId);
  if (!piece) return { ok: false, reason: 'out_of_bounds' };
  if (!piece.canRotate && placed.rotation !== 0) {
    return { ok: false, reason: 'off_mat' };
  }

  const targetSet = new Set(puzzle.targetRegion.map(cellKey));
  const usedSet = new Set<string>();
  for (const ex of existingPlacements) {
    if (ex.pieceId === placed.pieceId) continue;
    const exPiece = puzzle.pieces.find((p) => p.id === ex.pieceId);
    if (!exPiece) continue;
    for (const cell of getOccupiedCells(exPiece, ex)) {
      usedSet.add(cellKey(cell));
    }
  }

  const cells = getOccupiedCells(piece, placed);
  for (const c of cells) {
    if (c.r < 0 || c.r >= 4 || c.c < 0 || c.c >= 4) {
      return { ok: false, reason: 'out_of_bounds' };
    }
    const k = cellKey(c);
    if (!targetSet.has(k)) {
      return { ok: false, reason: 'off_mat' };
    }
    if (usedSet.has(k)) {
      return { ok: false, reason: 'overlap' };
    }
  }
  return { ok: true };
}

export function isWinningPlacement(puzzle: PlacementPuzzle, placements: PlacedPiece[]): boolean {
  if (placements.length !== puzzle.pieces.length) return false;
  for (const p of puzzle.pieces) {
    const found = placements.find((pl) => pl.pieceId === p.id);
    if (!found) return false;
    const check = isPlacementValid(puzzle, found, placements);
    if (!check.ok) return false;
  }
  return true;
}

export interface SolvedPuzzleReport {
  puzzleId: string;
  solutions: PlacedPiece[][];
  solutionCount: number;
  minMoves: number;
  deadEndCount: number;
}

function rotationStepsCost(rot: 0 | 1 | 2 | 3): number {
  // 玩家每次点「转向」顺时针转 90 度（若 1x2 对称块转 1 次即等价竖向）
  return rot;
}

export function solvePlacementPuzzle(puzzle: PlacementPuzzle): SolvedPuzzleReport {
  const targetSet = new Set(puzzle.targetRegion.map(cellKey));
  const solutionsBySignature = new Map<string, { placements: PlacedPiece[]; moves: number }>();

  const current: PlacedPiece[] = [];
  const used = new Set<string>();

  function dfs(idx: number): void {
    if (idx === puzzle.pieces.length) {
      // 以每件有身份行李最终占格集合生成唯一解签名（忽略摆放先后顺序与对称旋转号）
      const sigParts: string[] = [];
      let totalMoves = 0;
      for (let i = 0; i < puzzle.pieces.length; i++) {
        const spec = puzzle.pieces[i];
        const pl = current[i];
        const cells = getOccupiedCells(spec, pl)
          .map(cellKey)
          .sort()
          .join('+');
        sigParts.push(`${spec.id}=[${cells}]`);
        totalMoves += 1 + rotationStepsCost(pl.rotation);
      }
      const sig = sigParts.join(';');
      const prev = solutionsBySignature.get(sig);
      if (!prev || totalMoves < prev.moves) {
        solutionsBySignature.set(sig, {
          placements: current.map((p) => ({
            pieceId: p.pieceId,
            rotation: p.rotation,
            anchor: { ...p.anchor },
          })),
          moves: totalMoves,
        });
      }
      return;
    }

    const piece = puzzle.pieces[idx];
    const rotations = getDistinctRotations(piece);
    for (const rot of rotations) {
      const shape = rotateShape(piece.baseShape, rot);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          let ok = true;
          const absCells: string[] = [];
          for (const d of shape) {
            const nr = r + d.r;
            const nc = c + d.c;
            if (nr < 0 || nr >= 4 || nc < 0 || nc >= 4) {
              ok = false;
              break;
            }
            const k = `${nr},${nc}`;
            if (!targetSet.has(k) || used.has(k)) {
              ok = false;
              break;
            }
            absCells.push(k);
          }
          if (!ok) continue;

          for (const k of absCells) used.add(k);
          current.push({ pieceId: piece.id, rotation: rot, anchor: { r, c } });
          dfs(idx + 1);
          current.pop();
          for (const k of absCells) used.delete(k);
        }
      }
    }
  }

  dfs(0);

  const all = Array.from(solutionsBySignature.values());
  const minMoves = all.length > 0 ? Math.min(...all.map((a) => a.moves)) : Infinity;

  return {
    puzzleId: puzzle.id,
    solutions: all.map((a) => a.placements),
    solutionCount: all.length,
    minMoves,
    // 摆放规则允许随时点起已放行李、永久免费撤销与重置，因此不存在不可逆死局
    deadEndCount: 0,
  };
}

/**
 * 为玩家当前盘面计算一个真实可通向胜利的「船主指路」提示位置：
 * 优先延续玩家目前已摆放兼容的拼片；若玩家当前摆法与所有解冲突，则给出最优解中的第一件未就位拼片。
 */
export function findHintForAttempt(
  puzzle: PlacementPuzzle,
  currentPlacements: PlacedPiece[]
): PlacedPiece | null {
  const report = solvePlacementPuzzle(puzzle);
  if (report.solutions.length === 0) return null;

  function matchesPlacement(solItem: PlacedPiece, curItem: PlacedPiece, spec: PuzzlePieceSpec): boolean {
    const a = getOccupiedCells(spec, solItem).map(cellKey).sort().join('+');
    const b = getOccupiedCells(spec, curItem).map(cellKey).sort().join('+');
    return a === b;
  }

  // 优先找兼容当前全部已放置行李的解
  const compatible = report.solutions.find((sol) =>
    currentPlacements.every((cur) => {
      const spec = puzzle.pieces.find((p) => p.id === cur.pieceId);
      const target = sol.find((s) => s.pieceId === cur.pieceId);
      return spec && target ? matchesPlacement(target, cur, spec) : false;
    })
  );

  const chosenSol = compatible ?? report.solutions[0];
  for (const solItem of chosenSol) {
    const spec = puzzle.pieces.find((p) => p.id === solItem.pieceId)!;
    const cur = currentPlacements.find((c) => c.pieceId === solItem.pieceId);
    if (!cur || !matchesPlacement(solItem, cur, spec)) {
      return {
        pieceId: solItem.pieceId,
        rotation: solItem.rotation,
        anchor: { ...solItem.anchor },
      };
    }
  }
  return chosenSol[0] ?? null;
}

export function computePuzzleFingerprint(puzzles: PlacementPuzzle[]): string {
  // 纯 TS FNV-1a 64-bit hex 确定性指纹（零 node:crypto 依赖以保证 core 在浏览器/微信同构运行）
  const canonical = JSON.stringify(
    puzzles.map((p) => ({
      id: p.id,
      v: p.contentVersion,
      t: p.targetRegion.map(cellKey).sort(),
      p: p.pieces.map((pc) => ({
        id: pc.id,
        rot: pc.canRotate,
        s: shapeSignature(pc.baseShape),
      })),
    }))
  );
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
