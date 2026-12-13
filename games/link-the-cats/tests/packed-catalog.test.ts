import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {build} from 'esbuild';
import {packedCatalog} from '../scripts/pack-catalog.mjs';
import {shareStrings} from '../scripts/share-strings.mjs';
import {runInNewContext} from 'node:vm';
import * as source from '../src/content/levels.ts';
import {CONTENT_SIGNATURE} from '../src/platform/store.ts';

test('bundle packs seven tables and preserves current and historical boards byte for byte',async()=>{
  const {outputFiles,metafile}=await build({
    stdin:{contents:"export * from './src/content/levels.ts';export {CONTENT_SIGNATURE} from './src/platform/store.ts';",resolveDir:process.cwd()},
    plugins:[packedCatalog],metafile:true,bundle:true,write:false,format:'esm',minify:true,charset:'utf8',platform:'browser',target:'es2020',
  });
  // esbuild 的输入字节数记录插件交给解析器的内容。漏掉某张表时，关卡仍相同，但体积会回涨。
  for(const name of ['campaign-generated','offset-plans','layer-plans','opening-deals','balanced-deals','single-board-pilots','campaign-variety-adjustments']){
    const path='src/content/'+name+'.ts';
    // 交错与开局旧编码也能还原，但两表合计会多用约 6 KiB。
    const bound=name==='opening-deals' ? 0.55 : name==='offset-plans' ? 0.67 : 1;
    assert.ok(metafile.inputs[path].bytes<(await stat(path)).size*bound,name+' 未按预期压缩');
  }
  const packed=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  assert.equal(packed.CONTENT_SIGNATURE,CONTENT_SIGNATURE);
  for(const [name,value] of Object.entries(source)){
    if(typeof value==='function')continue;
    assert.ok(JSON.stringify(value)===JSON.stringify(packed[name]),name);
  }
});

test('共享常量后，全部关卡、签名、存档读写与可选方法调用保持一致',async()=>{
  const {outputFiles}=await build({
    stdin:{contents:`
      import * as levels from './src/content/levels.ts';
      import {CONTENT_SIGNATURE,freshProgress,loadProgress,saveProgress} from './src/platform/store.ts';
      const db={data:null,write(value){this.data=value},read(){return this.data}};
      saveProgress(db,freshProgress());
      globalThis.report=JSON.stringify([levels,CONTENT_SIGNATURE,db.data,loadProgress(db)]);
    `,resolveDir:process.cwd()},
    plugins:[packedCatalog],bundle:true,write:false,format:'iife',minify:true,charset:'utf8',platform:'browser',target:'es2020',
  });
  const js=outputFiles[0].text,compact=await shareStrings(js);
  assert.ok(Buffer.byteLength(compact)<Buffer.byteLength(js)-1000);
  const report=(script:string)=>{
    const context={report:''};
    runInNewContext(script,context);
    assert.ok(context.report.length);
    return context.report;
  };
  assert.ok(report(js)===report(compact));
  const demo=`const a={"selectedCompanion":0,addColorStop(n){this.selectedCompanion+=n}}, empty=null;
    ${'a?.addColorStop(1);empty?.addColorStop(2);a.addColorStop?.(3);'.repeat(20)}
    globalThis.report=JSON.stringify(a);`;
  assert.equal(report(await shareStrings(demo)),'{"selectedCompanion":80}');
});
