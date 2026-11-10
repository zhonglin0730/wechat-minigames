import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha256} from './p1-17-evidence.mjs';
export function auditPaperSources(){
 const reference='f0f7eef015f64bcbc4567c6f8ad4960110c07705';
 const allowedChanged=['AGENTS.md','DESIGN.md','HANDOFF.md','scripts/build-standalone.mjs','scripts/build-wechat.mjs','scripts/p2-f-source-audit.mjs','scripts/test-budget.mjs','scripts/test-browser.mjs','scripts/verify-wechat.mjs','src/copy.ts','src/platform/clay.ts','src/platform/web/art.ts','src/platform/web/index.ts','src/platform/wechat/art.ts','src/platform/wechat/index.ts','src/render/game.ts','src/render/hit.ts','src/render/layout.ts','src/render/product.ts','src/render/types.ts','src/style.css','tests/clay-assets.test.ts','tests/hit.test.ts','tests/motion.test.ts','tests/product.test.ts','tests/recruitment-ui.test.ts','tests/p2-a2-scope.test.mjs','tests/p2-b-scope.test.mjs'];
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).split('\0').filter(Boolean);
 const paths=git('ls-tree','-r','-z','--name-only',reference,'--','.');
 const baselinePaths=new Set(paths);
 const diff=git('diff','--relative','-z','--name-only',reference,'--','.');
 const changed=diff.filter(p=>baselinePaths.has(p));
 allowedChanged.push('src/core/progress.ts','src/render/effects.ts','src/render/motion.ts','tests/scene-display.test.ts','tests/end-fairness.test.ts');
 allowedChanged.push('src/platform/web/audio.ts','src/platform/wechat/audio.ts');
 allowedChanged.push('docs/commercial-v1/decisions-v1.1.md','scripts/wechat-budget.mjs');
 assert.deepEqual(changed.filter(p=>!allowedChanged.includes(p)),[],'纸艺接手任务超出授权范围；旧证据和玩法合同保持保护');
 const added=[...new Set([...diff.filter(p=>!baselinePaths.has(p)),...git('ls-files','--others','--exclude-standard','-z','--','.')])];
 const newFiles=['src/platform/paper.ts','src/render/paper.ts','src/render/cat-personality.ts','tests/paper-cats.test.ts','scripts/paper-scope.mjs','scripts/prepare-paper-assets.mjs','scripts/verify-paper-browser.mjs','scripts/capture-paper-ribbons.mjs','assets/paper/manifest.json'];
 newFiles.push('scripts/verify-paper-finish.mjs');
 newFiles.push('scripts/audit-mainline.mjs');
 newFiles.push('scripts/capture-first-eight.mjs','src/platform/paper-audio.ts');
 newFiles.push('src/render/room-life.ts','tests/room-life.test.ts','scripts/verify-room-life.mjs');
 newFiles.push('src/render/paper-ui.ts','scripts/verify-pages-browser.mjs','src/core/main-tray.ts','src/platform/main-progress.ts','src/content/tray-main.ts','src/render/tray-motion.ts','tests/main-tray.test.ts','scripts/prepare-tray-main.mjs','scripts/verify-mainline-browser.mjs','src/render/typography.ts','src/content/paper-main.ts','tests/paper-feedback.test.ts','src/core/storage-game.ts','src/core/strategy-session.ts','src/content/strategy-samples.ts','src/render/orange-motion.ts','src/render/storage-art.ts','src/render/strategy-product.ts','src/render/experience.ts','tests/strategy.test.ts','tests/strategy-ui.test.ts','scripts/prepare-integration-assets.py','scripts/prepare-strategy-samples.mjs','scripts/verify-integration-browser.mjs');
 const studioConfig=/^\.codex\/(config\.toml|agents\/roll_[a-z_]+\.toml)$/;
 assert.deepEqual(added.filter(p=>!newFiles.includes(p)&&!studioConfig.test(p)&&!p.startsWith('artifacts/paper-v1/')&&!p.startsWith('concepts-cats/paper/')&&!p.startsWith('public/assets/paper/')),[],'纸艺新增文件超出接手范围');
 return {reference,allowedChanged,changed,added,protectedSources:Object.fromEntries(paths.filter(p=>!allowedChanged.includes(p)).map(p=>[p,sha256(readFileSync(p))])),sampleCoordinatesUnchanged:paths.filter(p=>/^src\/(analysis|content)\/.*samples\.ts$/.test(p))};
}
