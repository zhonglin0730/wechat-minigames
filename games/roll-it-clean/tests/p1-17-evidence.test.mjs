import {test, expect} from 'vitest';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {snapshotEvidence, restoreEvidence} from '../scripts/p1-17-evidence.mjs';

test('失败退出也恢复旧截图、删除文件和微信产物，并移除误写的新旧证据', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'roll-p117-protection-test-'));
  const root = join(temporary, 'game'), backup = join(temporary, 'backup');
  try {
    mkdirSync(join(root, 'artifacts/commercial/P1-16'), {recursive: true});
    mkdirSync(join(root, 'artifacts/commercial/P1-17'), {recursive: true});
    mkdirSync(join(root, 'dist-wechat'), {recursive: true});
    const original = Buffer.from([137, 80, 78, 71, 0, 255]);
    writeFileSync(join(root, 'artifacts/commercial/P1-16/old.png'), original);
    writeFileSync(join(root, 'artifacts/untracked.json'), '开工已有未跟踪证据');
    writeFileSync(join(root, 'dist-wechat/game.js'), '原微信包');
    writeFileSync(join(root, 'artifacts/commercial/P1-17/result.json'), '本轮产物');
    const snapshot = snapshotEvidence(root, backup);
    let protection;
    expect(() => {
      try {
        writeFileSync(join(root, 'artifacts/commercial/P1-16/old.png'), '被回归覆盖');
        rmSync(join(root, 'artifacts/untracked.json'));
        writeFileSync(join(root, 'dist-wechat/game.js'), '新构建');
        mkdirSync(join(root, 'artifacts/commercial/P1-16/rerun'), {recursive: true});
        writeFileSync(join(root, 'artifacts/commercial/P1-16/rerun/new.png'), '误写');
        throw Error('专项失败');
      } finally {protection = restoreEvidence(snapshot);}
    }).toThrow('专项失败');
    expect(readFileSync(join(root, 'artifacts/commercial/P1-16/old.png'))).toEqual(original);
    expect(readFileSync(join(root, 'artifacts/untracked.json'), 'utf8')).toBe('开工已有未跟踪证据');
    expect(readFileSync(join(root, 'dist-wechat/game.js'), 'utf8')).toBe('原微信包');
    expect(existsSync(join(root, 'artifacts/commercial/P1-16/rerun'))).toBe(false);
    expect(readFileSync(join(root, 'artifacts/commercial/P1-17/result.json'), 'utf8')).toBe('本轮产物');
    expect(protection).toMatchObject({protectedFiles: 3, unchanged: true, mismatches: [], removed: ['artifacts/commercial/P1-16/rerun/new.png']});
    expect(protection.restored).toHaveLength(3);
    expect(restoreEvidence(snapshot).restored).toEqual([]);
  } finally {rmSync(temporary, {recursive: true, force: true});}
});
