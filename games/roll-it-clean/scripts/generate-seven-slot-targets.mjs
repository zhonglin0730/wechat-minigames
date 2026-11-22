import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles:[module]}=await build({stdin:{contents:"export {minimumSevenSlots} from './scripts/minimum-seven-slots'; export {trayMainLevels} from './src/content/tray-main';",resolveDir:process.cwd()},format:'esm',bundle:true,write:false});
const {minimumSevenSlots,trayMainLevels}=await import('data:text/javascript;base64,'+Buffer.from(module.contents).toString('base64'));
const targets=trayMainLevels.map(minimumSevenSlots);
writeFileSync('src/content/seven-slot-targets.json',JSON.stringify(targets)+'\n');
console.log(targets);
