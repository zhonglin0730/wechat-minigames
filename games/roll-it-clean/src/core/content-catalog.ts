import { levels } from './levels';
import { defineWholeLevel,legacyIdentity,sampleIdentity,type SampleManifest } from './content';

export const featuredPlaceholder=defineWholeLevel({contentVersion:'featured-placeholder-v1',rulesVersion:'single-v1',progressSlot:'roll-it-clean:featured:v1'},
 'placeholder-main-1','开发占位题，非正式精选题库',[{stageId:'stage-1',level:levels[0]}]);

// 仅做适配，不复制/改写Level或ribbons；现有平台入口仍直接使用levels。
export const legacyWholeLevels=levels.map(level=>defineWholeLevel(legacyIdentity,String(level.id),`第${level.id}关`,[{stageId:'stage-1',level}]));
// D04身份登记，不含运行坐标、候选条数或未经P1-10确认的幕数。
export const sampleManifest:SampleManifest={schemaVersion:1,...sampleIdentity,samples:[
 {id:'T1',sourceProgress:1,category:'tutorial',status:'planned'},
 {id:'T2',sourceProgress:3,category:'tutorial',status:'planned'},
 {id:'O1',sourceProgress:12,category:'regular',status:'planned'},
 {id:'O2',sourceProgress:28,category:'regular',status:'planned'},
 {id:'O3',sourceProgress:45,category:'regular',status:'planned'},
 {id:'M1',sourceProgress:60,category:'midlate',status:'planned'},
 {id:'M2',sourceProgress:75,category:'midlate',status:'planned'},
 {id:'M3',sourceProgress:90,category:'midlate',status:'planned'},
 {id:'C1',sourceProgress:100,category:'challenge',status:'planned'},
 {id:'C2',sourceProgress:115,category:'challenge',status:'planned'},
 {id:'R1',sourceProgress:20,category:'calm',status:'planned'},
 {id:'R2',sourceProgress:80,category:'calm',status:'planned'},
]};
