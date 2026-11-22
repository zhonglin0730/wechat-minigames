import {DECORATIONS, type PermanentData} from './permanent-rewards';
import {paperChapterAt,paperChapterCount,paperChapterSize} from '../content/paper-chapters';

export const SCENES = ['阳光窗台', '手作书桌', '软垫客厅', '绿植阳台', '暖灯茶室', '屋顶星夜']
  .map((name, i) => ({id: i + 1, name, opensAfter: i * paperChapterSize}));
const firstCoaster='decor_c1_1';
export interface SceneDisplayData {version: 1; selectedSceneId: number; enabledDecorIds: string[]; homeShortcut?:true; enteredChapter?:number;}
export const ownedDecorIds = (permanent: PermanentData) => permanent.grants.filter(g => g.kind === 'decor').map(g => g.itemId);
export const sceneIsOpen = (id: number, highestMainLevel: number) => SCENES.some(s => s.id === id && highestMainLevel >= s.opensAfter);

export function parseSceneDisplay(value: unknown, owned: readonly string[]): SceneDisplayData {
  if (value === undefined) return {version: 1, selectedSceneId: 1, enabledDecorIds: []};
  const row = value as Partial<SceneDisplayData> | null;
  if (!row || Array.isArray(row) || row.version !== 1 || !SCENES.some(s => s.id === row.selectedSceneId)
    || row.homeShortcut!==undefined&&(row.homeShortcut!==true||!owned.includes(firstCoaster))
    || row.enteredChapter!==undefined&&(!Number.isInteger(row.enteredChapter)||row.enteredChapter<2||row.enteredChapter>paperChapterCount)
    || !Array.isArray(row.enabledDecorIds) || new Set(row.enabledDecorIds).size !== row.enabledDecorIds.length
    || !row.enabledDecorIds.every(id => typeof id === 'string' && owned.includes(id) && DECORATIONS.some(d => d.id === id))) throw Error('invalid-scene-display');
  const shortcut=row.homeShortcut||row.enabledDecorIds.includes(firstCoaster);
  return {version: 1, selectedSceneId: row.selectedSceneId!, enabledDecorIds: [...row.enabledDecorIds], ...(shortcut?{homeShortcut:true as const}:{}),
   ...(row.enteredChapter!==undefined?{enteredChapter:row.enteredChapter}:{})};
}

export function enterChapter(data:SceneDisplayData,level:number,highestMainLevel:number):SceneDisplayData|undefined {
 const id=paperChapterAt(level),scene=SCENES[id-1];
 if(id<2||id<=(data.enteredChapter??1)||level!==scene.opensAfter+1||highestMainLevel!==scene.opensAfter)return;
 return {...data,selectedSceneId:id,enteredChapter:id};
}

export function selectScene(data: SceneDisplayData, id: number, highestMainLevel: number): SceneDisplayData | undefined {
  if (sceneIsOpen(id, highestMainLevel)) return {...data, selectedSceneId: id};
}

export function toggleDecor(data: SceneDisplayData, id: string, owned: readonly string[], highestMainLevel: number): SceneDisplayData | undefined {
  const decor = DECORATIONS.find(d => d.id === id);
  if (!decor || !owned.includes(id) || !sceneIsOpen(decor.chapterId, highestMainLevel)) return;
  if(data.enabledDecorIds.includes(id))return {...data,enabledDecorIds:data.enabledDecorIds.filter(item=>item!==id)};
  return {...data,enabledDecorIds:[...data.enabledDecorIds,id],...(id===firstCoaster?{homeShortcut:true as const}:{})};
}
