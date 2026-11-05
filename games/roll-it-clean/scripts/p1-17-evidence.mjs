import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, constants} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, join} from 'node:path';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function inventory(root, excluded) {
  const files = [], directories = [];
  function walk(path) {
    if (path === excluded || !existsSync(join(root, path))) return;
    directories.push(path);
    for (const entry of readdirSync(join(root, path), {withFileTypes: true})) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) files.push(child);
    }
  }
  for (const path of ['artifacts', 'dist-wechat']) walk(path);
  return {files, directories};
}

export function snapshotEvidence(root, backup, excluded = 'artifacts/commercial/P1-17') {
  const before = inventory(root, excluded);
  const hashes = {};
  for (const path of before.files) {
    hashes[path] = sha256(readFileSync(join(root, path)));
    mkdirSync(dirname(join(backup, path)), {recursive: true});
    copyFileSync(join(root, path), join(backup, path), constants.COPYFILE_FICLONE);
  }
  return {root, backup, excluded, hashes, directories: before.directories};
}

export function restoreEvidence(snapshot) {
  const {root, backup, excluded, hashes, directories} = snapshot;
  const restored = [], removed = [];
  for (const [path, before] of Object.entries(hashes)) {
    const file = join(root, path);
    if (!existsSync(file) || sha256(readFileSync(file)) !== before) {
      mkdirSync(dirname(file), {recursive: true});
      copyFileSync(join(backup, path), file);
      restored.push(path);
    }
  }
  const after = inventory(root, excluded);
  for (const path of after.files) if (!Object.hasOwn(hashes, path)) {
    rmSync(join(root, path)); removed.push(path);
  }
  for (const path of after.directories.reverse()) if (!directories.includes(path)) rmSync(join(root, path), {recursive: true});
  const mismatches = Object.entries(hashes).filter(([path, before]) => !existsSync(join(root, path)) || sha256(readFileSync(join(root, path))) !== before).map(([path]) => path);
  return {protectedFiles: Object.keys(hashes).length, restored, removed, mismatches, unchanged: mismatches.length === 0,
    policy: '包含开工时已有未跟踪和忽略文件；旧证据及微信构建产物按原字节恢复，新回归证据写临时目录。'};
}
