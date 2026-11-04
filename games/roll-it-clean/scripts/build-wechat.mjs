import { build } from 'esbuild';
import { mkdir, writeFile, stat } from 'node:fs/promises';
await mkdir('dist-wechat',{recursive:true});
await build({entryPoints:['src/platform/wechat/index.ts'],outfile:'dist-wechat/game.js',bundle:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
await writeFile('dist-wechat/game.json',JSON.stringify({deviceOrientation:'portrait'},null,2));
await writeFile('dist-wechat/project.config.json',JSON.stringify({appid:'touristappid',projectname:'roll-it-clean',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true}},null,2));
console.log(`微信构建完成：game.js ${(await stat('dist-wechat/game.js')).size} 字节`);
