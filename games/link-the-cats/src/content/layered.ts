import type { CatId, LevelDefinition, StageDefinition } from '../core/types.ts';
import { layerPlans } from './layer-plans.ts';

type Pair = [number, number];

function addLayers(level: LevelDefinition, stage: StageDefinition): StageDefinition {
  const covers = layerPlans[stage.id];
  if (!covers) return stage;
  const board = stage.board, cells = [...board.cells];
  const hidden: CatId[][] = cells.map(() => []);
  for (const [a,b,cat] of covers) {
    hidden[a].push(cells[a]!);
    hidden[b].push(cells[b]!);
    cells[a] = cells[b] = cat;
  }

  // Run the original witness as soon as its next two cards are uncovered.
  // The underlying occupancy follows exactly the original witness's path.
  const depths = hidden.map(stack => stack.length);
  const witness: Pair[] = [];
  let original = 0;
  function playExposedPrefix() {
    while (original < stage.witness.length) {
      const [a, b] = stage.witness[original];
      if (depths[a] || depths[b]) break;
      witness.push(stage.witness[original++]);
    }
  }
  for (let i = covers.length - 1; i >= 0; i--) {
    const [a,b] = covers[i];
    if (level.number !== 4 || witness.length) playExposedPrefix();
    witness.push([a, b]);
    depths[a]--;
    depths[b]--;
  }
  playExposedPrefix();
  return { id: stage.id, board: { ...board, cells, hidden }, witness };
}

export function layerCampaignLevel(level: LevelDefinition): LevelDefinition {
  return { ...level, stages: level.stages.map(stage => addLayers(level, stage)) };
}
