import {build} from 'esbuild';
export async function runtime(){
 const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/recruitment';export * from './src/core/permanent-rewards';export * from './src/core/scene-display';export * from './src/core/levels';export * from './src/render/hit';export * from './src/render/layout';export * from './src/analysis/recruitment-proof';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
 return import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
}
export function seed(m,highest=120,clears=[1,3,...m.DECORATIONS.map(d=>d.mainLevel)]){
 const p=m.parseProgress(undefined,{},'off',20);let r=m.emptyRecruitmentData(),permanent=m.preparePermanentData(p,r,[]);
 for(const n of clears)permanent=m.queueMainClear(permanent,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`offline-contract:${n}`},'whole-completion');
 ({permanent,recruitment:r}=m.settlePermanentRewards(permanent,r));r.collection.highestMainLevelCleared=highest;
 return {...p,recruitmentData:r,permanentData:permanent};
}
