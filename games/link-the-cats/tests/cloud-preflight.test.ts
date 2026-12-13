import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBackup} from '../src/platform/wechat-cloud.ts';
import {freshProgress} from '../src/platform/store.ts';

const current=JSON.stringify({...freshProgress(),sound:false});
const older=JSON.stringify(freshProgress());
for(const revision of [0,2,3]){
  test('云端版本异常时保留本机，不回写云端，返回版本 '+revision,async()=>{
    let raw=current,warnings=0;
    const requests:unknown[]=[];
    const backup=createBackup(async request=>{
      requests.push(request.action);
      return {revision,raw:revision?older:null};
    },{
      local:{read:()=>raw,write:value=>{raw=value;}},
      readBase:()=>({revision:3,raw:current}),writeBase:()=>requests.push('base'),
      warnConflict:()=>warnings++,
    });
    await backup.initialize();await backup.flush();
    assert.equal(raw,current);
    assert.deepEqual(requests,['load']);
    assert.equal(warnings,1);
  });
}

test('云端版本前进时自动恢复，分歧时备份失败不得覆盖本机',async()=>{
  for(const changed of [false,true]){
    let raw=current,baseUpdated=false;
    const backup=createBackup(async()=>({revision:4,raw:older}),{
      local:{read:()=>raw,write:value=>{raw=value;}},
      readBase:()=>({revision:3,raw:changed?'another':current}),
      writeBase:()=>{baseUpdated=true;},warnConflict(){},
      restoreConflict:async()=>true,preserveLocal(){throw Error('无法写备份');},
    });
    await backup.initialize();
    assert.equal(raw,changed?current:older);
    assert.equal(baseUpdated,!changed);
  }
});
