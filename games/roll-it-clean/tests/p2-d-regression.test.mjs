import {describe,it,expect} from 'vitest';
import {mkdtempSync,mkdirSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {adaptP1Inputs} from '../scripts/p2-d-regression.mjs';
import {sha256} from '../scripts/p1-17-evidence.mjs';

describe('P2-D旧专项执行副本输入适配',()=>{
 it('三个历史脚本原字节与业务断言、超时不变，卷端必须confirmed且归属正确',()=>{
  const directory=mkdtempSync(join(tmpdir(),'roll-p2d-adapter-test-'));mkdirSync(join(directory,'scripts'));
  try{for(const record of adaptP1Inputs(process.cwd(),directory)){
   const original=readFileSync(record.script),executed=readFileSync(join(directory,record.script),'utf8');
   expect(sha256(original)).toBe(record.originalSHA256);expect(record.executedSHA256).not.toBe(record.originalSHA256);
   expect(record.originalAssertionsUnchanged&&record.timeoutLimitsUnchanged).toBe(true);
   expect(executed).toContain('visibleEndPoint(s.ribbons,new Set(s.removed),id)');expect(record.executedPoint).toContain('hit?.confirmed&&hit.ribbon.id===id');
  }}finally{rmSync(directory,{recursive:true,force:true});}
 });
});
