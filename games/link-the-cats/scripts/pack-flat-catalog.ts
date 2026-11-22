import assert from 'node:assert/strict';
import { decodeFlatCatalog, type PackedFlatLevel } from '../src/content/flat-catalog.ts';
import type { LevelDefinition } from '../src/core/types.ts';

export function flatCatalogSource(name: string, levels: LevelDefinition[]): string {
  const packed: PackedFlatLevel[] = levels.map(({stages,...level}) => ({
    ...level,
    stages: stages.map(({board,witness}) => {
      const deal = witness.map(([a,b])=>String.fromCharCode(32+a,32+b)+board.cells[a]).join('');
      return board.rows+deal;
    }),
  }));
  // Refuse to write if a recipe adds information the flat format cannot represent.
  assert.equal(JSON.stringify(decodeFlatCatalog(packed)),JSON.stringify(levels));
  return '// Generated offline by scripts/check-levels.ts --generate.\n' +
    "import { decodeFlatCatalog } from './flat-catalog.ts';\n" +
    'export const '+name+' = decodeFlatCatalog([\n' +
    packed.map(level=>'  '+JSON.stringify(level)).join(',\n')+'\n]);\n';
}
