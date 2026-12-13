import ts from 'typescript';
import {transform} from 'esbuild';
import assert from 'node:assert/strict';

// 只在打包后共享常用字符串。对象键、存档字段、Canvas 方法名和 this 均保持原值。
export async function shareStrings(js){
  const file=ts.createSourceFile('game.js',js,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);
  assert.equal(file.parseDiagnostics.length,0);
  const groups=new Map();
  const prefix='__ltcText';
  assert.ok(!js.includes(prefix));
  function record(key,start,end,bracket=false){
    if(key.length<3)return;
    const entries=groups.get(key)??[];
    entries.push({start,end,bracket});
    groups.set(key,entries);
  }
  function visit(node){
    if(ts.isPropertyAccessExpression(node)&&ts.isIdentifier(node.name)){
      // a.foo → a[key]，a?.foo → a?.[key]。不改变接收对象或取值时机。
      record(node.name.text,node.questionDotToken?.end??node.expression.end,node.end,true);
    }else if(ts.isStringLiteral(node)){
      const parent=node.parent;
      if(parent.name!==node&&!ts.isExpressionStatement(parent)&&!ts.isBindingElement(parent)
        &&!ts.isImportDeclaration(parent)&&!ts.isExportDeclaration(parent)){
        record(node.text,node.getStart(file),node.end);
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(file);
  const names=[],edits=[];
  for(const [key,entries] of groups){
    const value=JSON.stringify(key);
    const saving=entries.reduce((sum,e)=>sum+Buffer.byteLength(js.slice(e.start,e.end))-(e.bracket?4:2),0);
    if(saving<Buffer.byteLength(value)+12)continue;
    const name=prefix+names.length;
    names.push(name+'='+value);
    for(const {start,end,bracket} of entries)edits.push({start,end,text:bracket?'['+name+']':' '+name+' '});
  }
  if(!names.length)return js;
  let code='const '+names.join(',')+';',cursor=0;
  for(const {start,end,text} of edits.sort((a,b)=>a.start-b.start)){
    code+=js.slice(cursor,start)+text;
    cursor=end;
  }
  const compact=await transform(code+js.slice(cursor),{
    format:'iife',target:'es2020',charset:'utf8',minifyIdentifiers:true,minifyWhitespace:true,
  });
  return Buffer.byteLength(compact.code)<Buffer.byteLength(js)?compact.code:js;
}
