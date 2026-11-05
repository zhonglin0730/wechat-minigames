export interface ClearAction {stageId:string;id:string;successful:boolean;availableBefore:readonly string[];}

export function consecutiveClearMetrics(actions:readonly ClearAction[]){
 let previous:ClearAction|undefined,successfulClears=0,eligiblePairs=0,consecutiveAvailableClears=0,run=0,longestConsecutiveAvailableClears=0;
 for(const action of actions){
  if(!action.successful){previous=undefined;run=0;continue;}
  successfulClears++;
  const adjacent=previous?.stageId===action.stageId;
  if(adjacent)eligiblePairs++;
  const alreadyAvailable=adjacent&&previous!.availableBefore.includes(action.id);
  if(alreadyAvailable)consecutiveAvailableClears++;
  run=alreadyAvailable?run+1:1;longestConsecutiveAvailableClears=Math.max(longestConsecutiveAvailableClears,run);previous=action;
 }
 return {successfulClears,eligiblePairs,consecutiveAvailableClears,ratio:eligiblePairs?consecutiveAvailableClears/eligiblePairs:null,clearsNeedingRelease:eligiblePairs-consecutiveAvailableClears,longestConsecutiveAvailableClears};
}
