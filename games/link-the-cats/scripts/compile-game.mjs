import {build} from 'esbuild';
import {resolve} from 'node:path';
import {packedCatalog} from './pack-catalog.mjs';
import {shareStrings} from './share-strings.mjs';

export async function compileGame(mode,config) {
  const {outputFiles}=await build({
    write:false,plugins:[packedCatalog],entryPoints:[resolve(import.meta.dirname,'../src/platform/'+mode+'.ts')],
    bundle:true,format:mode==='web'?'esm':'iife',target:'es2020',charset:'utf8',minify:true,platform:'browser',
    external:mode==='wechat'?['./paper/game.js']:[],
    define:{__LINK_CATS_CONFIG__:JSON.stringify(config)},
  });
  return shareStrings(outputFiles[0].text);
}
