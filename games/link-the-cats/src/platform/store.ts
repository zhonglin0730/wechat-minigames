import {voyageLevel} from '../content/voyage.ts';
import {validPrecision,sealTarget} from '../core/precision.ts';
import {validThread,validSky,skyMotif,type Sky} from '../core/scroll.ts';
import {validYard,type Yard} from '../core/yard.ts';
import {validSuggestions,type Suggestions} from '../core/suggestions.ts';
import {costs,fulfilled,type Wishes} from '../core/wishes.ts';
import {pawTask} from '../core/paw.ts';
import {validWardrobe,type Wardrobe} from '../core/studio.ts';
import {postalRoute} from '../core/post.ts';
import {validWaypoint,waypointAt} from '../core/waypoint.ts';
import {landmarkAt} from '../core/landmark.ts';
import {handCount} from '../core/tempo.ts';
import {eveningAt,validateEvening,shortEvenings} from '../core/evenings.ts';
import {rated} from '../core/flair.ts';
import {hideLimit,outingAt,outingSteps} from '../core/outings.ts';
import {travelId,tripNumber,lastStop,stampAt} from '../core/itinerary.ts';
import type {Friends} from '../core/friends.ts';
import {orangeBond,profile,type Habit} from '../core/orange.ts';
import {craftFor,craftTargets} from '../core/craft.ts';
import { frameGoals,goldCount,photoLevels,type Photos } from '../core/collection.ts';
import { newGrowth, totalCleared,reached, type Growth } from '../core/growth.ts';
import { classicRoutes, lightLevel, memoryRoutes, type Memories } from '../core/memories.ts';
import {beforePaceJourney} from '../content/journey-levels.ts';
import { beforePaceLevels, beforeCampaignBalancingLevels, beforeShapeRefinementLevels, campaignLevels, flatCampaignLevels, legacyBellLevel, legacyRhythmLevel, legacyPileCampaignLevels, legacyOffsetCampaignLevels, legacyBalancedCampaignLevels, sampleLevels, getLevel } from '../content/levels.ts';
import { isExposed, tileCount } from '../core/board.ts';
import { createGame, toolsInRun, rushRules, RUSH_ROUNDS, RUSH_START_MS } from '../core/game.ts';
import type { CatId, LevelDefinition, RunState } from '../core/types.ts';
import { legacyPilotCampaignLevels } from '../content/legacy-pilot-campaign.ts';
export const SAVE_KEY = 'link-the-cats:prototype:v1';
export const RULES_VERSION = 'link-rules-1';
function signature(levels: typeof sampleLevels) {
const catalog = JSON.stringify(levels.map(l => [l.id, l.timeLimitMs, l.stages.map(({board:{puzzle,...board}}) => board)]));
let hash = 2166136261;
for (let i = 0; i < catalog.length; i++) hash = Math.imul(hash ^ catalog.charCodeAt(i), 16777619) >>> 0;
return hash.toString(16);
}
const prototypeSignature=signature(sampleLevels);
export const CONTENT_SIGNATURE=signature(campaignLevels);
const previousOffsetSignature = '2f1825e';
const previousBalancedSignature = 'abf2e4ae';
const previousPilotSignature = 'd34a565d';
const previousSingleBoardSignature = 'a7655296';
const previousReviewSignature = 'd0d4ee98';
const historyMarkers = ['legacyFlat','legacyPile','legacyBell','legacyRhythm','legacyOffset','legacyBalanced'] as const;
export interface LevelRecord { flawless?:true; bloom?:true; waypoint?:true; keepsake?:true; letter?:CatId; stamp?:true; practice?:number; laurel?:number; paw?:true; orange?:number; score: number; stars: number; clears: number; lastRunId: string }
export interface Progress {
  sky?:Sky;
  yard?:Yard;
  suggestions?:Suggestions;
  lastBoardDay?:string;
  /** Highest hand combo from previous boards, independent of the win streak. */
  comboBest?:number;
  wardrobe?:Wardrobe;
  display?:number;hiddenCharms?:number;
  friends?:Friends;
  orangeWay?:Habit; hideBell?:boolean; pawPrint?:true;
  wishes?:Wishes; version: 4; growth: Growth; rulesVersion: string; contentSignature: string; sequence: number;
  records: Record<string, LevelRecord>; owned: CatId[]; companion: CatId;
  firstContinueUsed: boolean; emergencyDay: string | null; sound: boolean; music?:boolean; reducedMotion: boolean;
  lastSampleId: string; active?: RunState; memories?: Memories; roomLight?: number; skin?: number; photos?: Photos; lantern?: boolean;
}
export interface StoragePort { read(): string | null; write(value: string): void }
export type LoadResult = { ok: true; progress: Progress } | { ok: false; reason: 'read' | 'version' | 'invalid' };
export function freshProgress(): Progress {
  return { version: 4, growth:newGrowth(), rulesVersion: RULES_VERSION, contentSignature: CONTENT_SIGNATURE, sequence: 0,
    records: {}, owned: [0], companion: 0, firstContinueUsed: false, emergencyDay: null,
    sound: true, reducedMotion: false, lastSampleId: sampleLevels[0].id };
}
function integer(value: unknown): value is number { return Number.isSafeInteger(value) && (value as number) >= 0; }
function finite(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0; }
function cat(value: unknown): value is CatId { return integer(value) && value < 8; }
function object(value: unknown): value is Record<string, any> { return !!value && typeof value === 'object' && !Array.isArray(value); }
function assert(condition: unknown): asserts condition { if (!condition) throw Error('invalid'); }
export function levelForRun(run: Pick<RunState,'levelId'|'tripPace'|'originalClock'|'legacyFlat'|'legacyPile'|'legacyBell'|'legacyRhythm'|'legacyOffset'|'legacyBalanced'>) {
  if(run.legacyFlat)return flatCampaignLevels.find(level=>level.id===run.levelId);
  if(run.legacyPile)return legacyPileCampaignLevels.find(level=>level.id===run.levelId);
  if(run.legacyBell)return legacyBellLevel;
  if(run.legacyRhythm)return legacyRhythmLevel;
  if(run.legacyOffset)return legacyOffsetCampaignLevels.find(level=>level.id===run.levelId);
  if(run.legacyBalanced)return legacyBalancedCampaignLevels.find(level=>level.id===run.levelId);
  if(run.originalClock)return beforePaceLevels.find(l=>l.id===run.levelId);
  if(run.levelId.startsWith('trip-'))return voyageLevel(run.levelId,run.tripPace===undefined);
  return getLevel(run.levelId);
}
export function validateRun(value: unknown, savedLevel?:LevelDefinition): RunState {
  assert(object(value));
  const s = value;
  assert(typeof s.levelId==='string' && (s.legacyFlat===undefined || s.legacyFlat===true));
  assert(s.dailyReview===undefined || s.dailyReview===true);
  assert(s.companionAtStart===undefined || cat(s.companionAtStart));
  assert((s.legacyPile===undefined || s.legacyPile===true) && !(s.legacyFlat && s.legacyPile));
  assert(s.legacyBell===undefined || (s.legacyBell===true && s.levelId==='12' && !s.legacyFlat && !s.legacyPile));
  assert(s.legacyRhythm===undefined || (s.legacyRhythm===true && s.levelId==='8' && !s.legacyFlat && !s.legacyPile && !s.legacyBell));
  assert(s.legacyOffset===undefined || (s.legacyOffset===true && !s.legacyFlat && !s.legacyPile && !s.legacyBell && !s.legacyRhythm));
  assert(s.legacyBalanced===undefined || (s.legacyBalanced===true && !s.legacyFlat && !s.legacyPile && !s.legacyBell && !s.legacyRhythm && !s.legacyOffset));
  assert(s.originalClock===undefined || (s.originalClock===true && Number(s.levelId)>=4 && Number(s.levelId)<=23 &&
    !historyMarkers.some(marker=>s[marker])));
  const level = savedLevel ?? levelForRun({levelId:s.levelId,tripPace:s.tripPace,originalClock:s.originalClock,legacyFlat:s.legacyFlat,legacyPile:s.legacyPile,legacyBell:s.legacyBell,legacyRhythm:s.legacyRhythm,legacyOffset:s.legacyOffset,legacyBalanced:s.legacyBalanced});
  assert(level?.id === s.levelId && s.version === 1 && typeof s.runId === 'string' && /^ltc-\d+$/.test(s.runId));
  assert(s.tripPace===level.tripPace);
  assert(integer(s.stageIndex) && s.stageIndex < level.stages.length);
  const {board:initial,goal}=level.stages[s.stageIndex];
  assert(s.goalRevision===undefined || (s.goalRevision===1 && goal?.previousTiles));
  const goalTiles=s.goalRevision===undefined ? goal?.previousTiles??goal?.tiles : goal?.tiles;
  assert(s.goalMask===undefined || (goalTiles && integer(s.goalMask) && s.goalMask<2**goalTiles.length));
  assert(object(s.board) && s.board.cols === initial.cols && s.board.rows === initial.rows);
  assert(Array.isArray(s.board.cells) && s.board.cells.length === initial.cells.length);
  // An older in-progress board has no puzzle. Only fresh runs opt in.
  if(s.board.puzzle!==undefined){
    const puzzle=s.board.puzzle;
    assert(initial.puzzle&&object(puzzle)&&puzzle.kind===initial.puzzle.kind&&
      JSON.stringify(puzzle.groups)===JSON.stringify(initial.puzzle.groups));
    s.board.puzzle=initial.puzzle;
  }
  if(initial.layout){
    const saved=s.board.layout;
    assert(Array.isArray(saved) && saved.length===initial.layout.length && initial.layout.every((p,i)=>
      object(saved[i]) && p.x===saved[i].x && p.y===saved[i].y && p.z===saved[i].z));
    s.board.layout=initial.layout;
  }else assert(s.board.layout===undefined);
  const counts = Array(8).fill(0), max = Array(8).fill(0);
  initial.cells.forEach(c => { if (c !== null) max[c]++; });
  initial.hidden?.forEach(stack=>stack.forEach(c=>max[c]++));
  const depthLimit=Math.max(0,...(initial.hidden??[]).map(stack=>stack.length));
  if(s.board.hidden!==undefined){
    assert(depthLimit>0 && Array.isArray(s.board.hidden) && s.board.hidden.length===initial.cells.length);
    s.board.hidden.forEach((stack:unknown,i:number)=>{
      assert(Array.isArray(stack) && stack.length<=depthLimit && stack.every(cat));
      assert(!stack.length || s.board.cells[i]!==null);
      for(const c of stack)counts[c]++;
    });
  }
  s.board.cells.forEach((c: unknown, i: number) => {
    assert(c === null || (cat(c) && initial.cells[i] !== null));
    if (c !== null) counts[c as number]++;
  });
  assert(counts.every((n, i) => n % 2 === 0 && n <= max[i]));
  assert(['playing', 'paused', 'transition', 'reshuffling', 'timeout', 'won'].includes(s.phase));
  assert(s.pausedFrom === undefined || ['playing', 'transition', 'reshuffling'].includes(s.pausedFrom));
  assert(s.phase !== 'paused' || s.pausedFrom !== undefined);
  assert(typeof s.continued === 'boolean');
  assert(level.timeLimitMs === null ? s.remainingMs === null :
    finite(s.remainingMs) && s.remainingMs <= level.timeLimitMs + (s.continued ? 120000 : 0));
  for (const key of ['elapsedMs', 'transitionRemainingMs']) assert(finite(s[key]));
  for (const key of ['score', 'combo', 'shuffleCount', 'matchCount', 'revision']) assert(integer(s[key]));
  if(s.rush!==undefined){
    const r=s.rush;
    const rules=rushRules(level);
    assert(r&&initial.layout&&level.stages.length===1&&integer(r.charge)&&r.charge<rules.charge&&
      (r.total===undefined||integer(r.total)&&r.total<=rules.limit&&r.total<=s.matchCount)&&
      integer(r.steps)&&r.steps<=5&&integer(r.assists)&&r.assists<=6&&
      (r.need===undefined||integer(r.need)&&r.need>=2&&r.need<=5&&r.steps<=r.need)&&
      (r.skill===undefined||integer(r.skill)&&r.skill>0&&r.skill<=rushRules(level,r.rounds).skill&&r.skill<=r.charge&&s.elapsedMs>=r.until)&&
      (r.petals===undefined||s.elapsedMs>=r.until&&integer(r.petals)&&r.petals>0&&r.petals<=rushRules(level,r.rounds).peels&&r.petals<=r.charge&&Math.floor(r.petals/2)<=(r.skill??0))&&
      (r.primed===undefined||r.primed===true&&rules.skill>0&&r.rounds>0&&r.charge===0&&s.elapsedMs<r.until)&&
      (r.focus===undefined||cat(r.focus))&&
      (r.guard===undefined||r.rounds>0&&r.assists===0&&rules.power>1&&
        (r.guard==='waiting'||r.guard==='ready'&&s.elapsedMs>=r.until))&&
      (r.rounds===undefined||integer(r.rounds)&&r.rounds<=RUSH_ROUNDS&&r.cap===r.until&&r.cap<=s.elapsedMs+RUSH_START_MS)&&
      finite(r.until)&&finite(r.cap)&&r.until<=r.cap&&r.cap<=s.elapsedMs+15000);
  }
  if(s.relay!==undefined){
    const r=s.relay;
    assert(s.rush&&level.number>=4&&s.phase==='playing'&&s.rush.until<=s.elapsedMs&&s.lastMatchAt!==null&&
      object(r)&&integer(r.chain)&&r.chain<s.combo&&Array.isArray(r.tiles)&&r.tiles.length>0&&
      new Set(r.tiles).size===r.tiles.length&&r.tiles.every((i:unknown)=>
        integer(i)&&i<initial.cells.length&&isExposed(s.board as RunState['board'],i)));
  }
  if(s.tail!==undefined)assert(s.rush&&Array.isArray(s.tail)&&s.tail.every(cat)&&s.tail.length>0&&
    s.tail.length<=s.combo&&s.tail.length*2+counts.reduce((a,b)=>a+b,0)<=6);
  if(s.relayPoints!==undefined)assert(s.rush&&level.number>=4&&integer(s.relayPoints)&&
    s.relayPoints%100===0&&s.relayPoints<=Math.min(s.score,300*(s.matchCount-1)));
  assert(s.toolSchedule===undefined||s.toolSchedule===1&&level.number>=73);
  if(s.stampKind!==undefined)assert(level.number>140&&!!s.stampKind&&s.stampKind===craftFor(level));
  const hands=handCount(s as RunState),outing=outingAt(level.number);
  if(s.post!==undefined)assert(integer(s.post)&&s.post>=1&&s.post<=(postalRoute(level.number)?.steps??0)&&s.post<=hands);
  assert(validWaypoint(level.number,s as RunState));
  assert(validThread(level.number,s as RunState,hands));
  assert(validPrecision(s as RunState,level.number,hands));
  if(s.cuts!==undefined)assert(integer(s.cuts)&&s.cuts<=hands&&rated(level)&&eveningAt(level.number,s as RunState)<0);
  if(s.landmark!==undefined)assert(integer(s.landmark)&&s.landmark>=1&&s.landmark<=(landmarkAt(level.number)?.steps??0)&&s.landmark<=hands);
  if(s.flair!==undefined)assert(rated(level)&&integer(s.flair)&&s.flair<=hands);
  if(s.shortVisit!==undefined)assert(s.shortVisit===true&&s.flair!==undefined&&shortEvenings.includes(level.number));
  if(s.leaves!==undefined||s.evening!==undefined)assert(validateEvening(eveningAt(level.number,s as RunState),s as RunState));
  if(s.outing!==undefined||s.outingCat!==undefined||s.outingTime!==undefined){
    assert(outing&&integer(s.outing)&&s.outing>=1&&s.outing<=outingSteps[outing]&&s.outing<=hands);
    assert(finite(s.outingTime)&&s.outingTime<=s.elapsedMs&&((outing===1||outing===3)?cat(s.outingCat):s.outingCat===undefined));
  }
  if(s.hideTries!==undefined||s.outing&&outing===3)
    assert(outing===3&&integer(s.hideTries)&&s.hideTries>=(s.outing??1)&&s.hideTries<=hideLimit&&s.hideTries<=hands);
  if(s.craft!==undefined){
    const k=craftFor(level,s as RunState),c=s.craft;
    assert(k&&object(c)&&integer(c.marks)&&c.marks<=craftTargets[k]&&(k!==2||[0,1,3,7].includes(c.marks)));
    if(c.dew!==undefined)assert(k===4&&Array.isArray(c.dew)&&new Set(c.dew).size===c.dew.length&&
      c.dew.every((i:unknown)=>integer(i)&&i<initial.cells.length&&isExposed(s.board as RunState['board'],i)));
    if(c.tea!==undefined)assert(k===5&&Array.isArray(c.tea)&&c.tea.length<=2&&c.tea.every(cat)&&new Set(c.tea).size===c.tea.length);
  }
  assert(s.edges===undefined||pawTask(level)==='edge'&&integer(s.edges)&&s.edges<=Math.min(4,s.matchCount));
  assert(s.paw===undefined||s.paw===true&&s.matchCount>0&&pawTask(level));
  assert(s.toolUsed===undefined || (s.toolUsed===true && s.matchCount>0 && toolsInRun(level,s as RunState)));
  assert(s.bestReveal===undefined || (integer(s.bestReveal) && s.bestReveal<=Math.max(...level.stages.map(stage=>tileCount(stage.board))) && (s.bestReveal===0||s.matchCount>0)));
  assert(s.peakReveal===undefined||integer(s.peakReveal)&&s.peakReveal<=Math.max(...level.stages.map(stage=>tileCount(stage.board))));
  assert(s.peakCombo===undefined||integer(s.peakCombo)&&s.peakCombo<=s.matchCount);
  assert(s.finalPairs===undefined||integer(s.finalPairs)&&s.finalPairs<=(s.rush?.total??0));
  assert(s.talent===undefined||s.talent===true&&s.companionAtStart!==undefined&&s.matchCount>0);
  assert(s.fullHit===undefined||s.fullHit===true&&s.companionAtStart!==undefined&&integer(s.finalPairs)&&s.finalPairs>0);
  assert(s.orangeFull===undefined||s.orangeFull===true&&s.companionAtStart===0&&integer(s.finalPairs)&&s.finalPairs>0);
  const previousPairs=level.stages.slice(0,s.stageIndex).reduce((n,stage)=>n+stage.witness.length,0);
  assert(s.matchCount===previousPairs+(tileCount(initial)-counts.reduce((a,b)=>a+b,0))/2);
  assert(s.lastMatchAt === null || (finite(s.lastMatchAt) && s.lastMatchAt <= s.elapsedMs));
  assert(Array.isArray(s.hintsUsed) && s.hintsUsed.length === level.stages.length && s.hintsUsed.every((v: unknown) => typeof v === 'boolean'));
  assert(s.selected === null || (integer(s.selected) && s.selected < s.board.cells.length && isExposed(s.board as RunState['board'],s.selected)));
  const empty = counts.every(n => n === 0);
  if(s.spark!==undefined||s.ignited!==undefined){
    const a=s.spark;
    assert(s.rush&&level.number>=8&&!goal&&level.stages[0].bellCat===undefined&&s.matchCount>0&&(a===undefined?s.ignited===true:
      s.ignited===undefined&&s.phase!=='won'&&object(a)&&['beam','arc','lift'].includes(a.kind)&&
      integer(a.tile)&&a.tile<initial.cells.length&&isExposed(s.board as RunState['board'],a.tile)));
  }
  if(goal?.theme==='rescue'){
    const actual=goal.tiles.reduce((mask,i,j)=>mask|(s.board.cells[i]===null?1<<j:0),0);
    assert((s.goalMask??0)===actual&&(s.phase==='won')===(actual===(1<<goal.tiles.length)-1));
  }else assert(s.phase !== 'won' || (empty && s.stageIndex === level.stages.length - 1));
  assert(s.phase !== 'timeout' || (s.remainingMs === 0 && !empty));
  assert(s.phase !== 'transition' || (empty && s.stageIndex < level.stages.length - 1));
  return s as unknown as RunState;
}
function sameSingleBoard(old:LevelDefinition, current:LevelDefinition) {
  return old.stages.length===1 && current.stages.length===1 && old.timeLimitMs===current.timeLimitMs &&
    old.stages[0].bellCat===current.stages[0].bellCat &&
    JSON.stringify(old.stages[0].board)===JSON.stringify(current.stages[0].board);
}
export function loadProgress(storage: StoragePort): LoadResult {
  let raw: string | null;
  try { raw = storage.read(); } catch { return { ok: false, reason: 'read' }; }
  if (raw === null || raw === '') return { ok: true, progress: freshProgress() };
  try {
    const p = JSON.parse(raw);
    assert(object(p));
    const legacy=p.version===1 && p.contentSignature===prototypeSignature;
    const flatSave=p.version===2 && p.contentSignature==='61929fb8';
    const pileSave=p.version===3 && p.contentSignature==='5d832188';
    const offsetSave=p.version===4 && p.contentSignature==='4ef4d8b3';
    const bellSave=p.version===4 && p.contentSignature==='99ddeb73';
    const previousOffsetSave=p.version===4 && p.contentSignature===previousOffsetSignature && p.contentSignature!==CONTENT_SIGNATURE;
    const previousBalancedSave=p.version===4 && p.contentSignature===previousBalancedSignature && p.contentSignature!==CONTENT_SIGNATURE;
    const previousPilotSave=p.version===4 && p.contentSignature===previousPilotSignature && p.contentSignature!==CONTENT_SIGNATURE;
    const previousSingleBoardSave=p.version===4 && p.contentSignature===previousSingleBoardSignature && p.contentSignature!==CONTENT_SIGNATURE;
    const previousReviewSave=p.version===4 && p.contentSignature===previousReviewSignature && p.contentSignature!==CONTENT_SIGNATURE;
    const previousCatalog=previousReviewSave?beforeCampaignBalancingLevels:
      previousSingleBoardSave?beforeShapeRefinementLevels:previousPilotSave?legacyPilotCampaignLevels:undefined;
    const previousPace=p.version===4 && p.contentSignature==='f242138e';
    const migrating=previousPace || legacy || flatSave || pileSave || offsetSave || bellSave || previousOffsetSave || previousBalancedSave || previousCatalog!==undefined;
    if ((!migrating && (p.version!==4 || p.contentSignature!==CONTENT_SIGNATURE)) || p.rulesVersion!==RULES_VERSION) {
      return { ok: false, reason: 'version' };
    }
    assert(integer(p.sequence) && object(p.records) && Array.isArray(p.owned) && p.owned.every(cat));
    if(p.comboBest!==undefined)assert(integer(p.comboBest)&&p.comboBest>0);
    assert(new Set(p.owned).size === p.owned.length && p.owned.includes(0) && cat(p.companion) && p.owned.includes(p.companion));
    if(p.wardrobe!==undefined)assert(p.owned.length===8&&validWardrobe(p.wardrobe));
    assert(typeof p.firstContinueUsed === 'boolean' && (p.emergencyDay === null || /^\d{4}-\d{2}-\d{2}$/.test(p.emergencyDay)));
    assert(p.music===undefined || typeof p.music==='boolean');
    assert(typeof p.sound === 'boolean' && typeof p.reducedMotion === 'boolean' && getLevel(p.lastSampleId));
    assert(p.orangeWay===undefined||p.orangeWay==='peel'||p.orangeWay==='relay');
    assert(p.hideBell===undefined||typeof p.hideBell==='boolean');
    assert(p.pawPrint===undefined||p.pawPrint===true);
    let graduated=0,furthest=140;
    for (const [id, record] of Object.entries(p.records)) {
      assert(object(record)&&(record.orange===undefined||integer(record.orange)&&record.orange>=10&&record.orange<=17));
      const trip=tripNumber(id);
      if(record.bloom!==undefined)assert(record.bloom===true&&(id==='journey-28'||trip>0&&trip%100===0));
      if(record.stamp!==undefined)assert(record.stamp===true&&stampAt(trip));
      if(record.letter!==undefined)assert(postalRoute(trip)&&p.owned.includes(record.letter));
      if(record.waypoint!==undefined)assert(record.waypoint===true&&waypointAt(trip)>0&&waypointAt(trip)<4);
      if(record.keepsake!==undefined)assert(record.keepsake===true&&landmarkAt(trip)?.slot===0);
      if(trip)furthest=Math.max(furthest,trip);
      const level=trip?undefined:getLevel(id);
      if(record.flawless!==undefined)assert(record.flawless===true&&record.stars===3&&!!sealTarget(trip||level?.number||0));
      if(record.practice!==undefined||record.laurel!==undefined){
        const {practice,laurel=0}=record;
        assert(integer(practice)&&practice>0&&practice<1<<24&&integer(laurel)&&laurel<256);
        for(let i=0;i<8;i++){
          const bits=practice>>(3*i)&7;
          assert(!bits||(bits&1)&&p.owned.includes(i as CatId));
          if(laurel&1<<i)assert(bits===7);
        }
        graduated|=laurel;
      }
      assert(!id.startsWith('rescue-') && (level||trip) && (record.paw===undefined||record.paw===true&&(level?pawTask(level):trip%5===0||trip%2===1)) && integer(record.score) && integer(record.stars) && record.stars >= 1 && record.stars <= 3 && integer(record.clears) && record.clears > 0 && /^ltc-\d+$/.test(record.lastRunId));
    }
    if(p.memories!==undefined){
      assert(object(p.memories));
      for(const [key, entry] of Object.entries(p.memories)){
        assert(/^[0-7]$/.test(key) && p.owned.includes(Number(key) as CatId) && object(entry));
        assert(integer(entry.readyMask) && entry.readyMask<=7 && integer(entry.savedMask) && entry.savedMask<=7);
        assert((entry.savedMask & entry.readyMask)===entry.savedMask);
        if(entry.at!==undefined){
          assert(object(entry.at));
          for(const slot of Object.keys(entry.at))assert(/^[0-2]$/.test(slot) && (entry.readyMask & (1<<Number(slot))));
        }
        const cat=Number(key);
        memoryRoutes[cat].forEach((r,i)=>{
          const bit=1<<i,n=entry.at?.[i];
          if(!(entry.readyMask&bit))return;
          if(n===undefined)assert(p.records[classicRoutes[cat][i].levelId]?.clears>0);
          else if(r.home)assert(n===0 && totalCleared(p.growth)>=r.level && (entry.savedMask&bit));
          else assert(integer(n) && n>=r.level && n<=140 && p.records[n<=72?String(n):'journey-'+(n-72)]?.clears>0);
        });
      }
    }
    if(p.pawPrint||p.orangeWay||p.hideBell){
      const {tier}=orangeBond(p as Progress);
      assert((!p.pawPrint||tier>=5)&&(!p.orangeWay||tier>=4)&&(!p.hideBell||tier>=3));
    }
    if (p.active !== undefined) {
      const historical=legacyPileCampaignLevels.find(level=>level.id===p.active.levelId);
      if((legacy||flatSave) && historical){
        p.active.legacyFlat=true;
      }else if(pileSave && historical && !p.active.legacyFlat){
        p.active.legacyPile=true;
      }else if(offsetSave && p.active.levelId==='12' && !p.active.legacyFlat && !p.active.legacyPile){
        p.active.legacyBell=true;
      }else if((offsetSave||bellSave) && p.active.levelId==='8' && !p.active.legacyFlat && !p.active.legacyPile){
        p.active.legacyRhythm=true;
      }else if((offsetSave||bellSave||previousOffsetSave) && historical &&
        !p.active.legacyFlat && !p.active.legacyPile && !p.active.legacyBell && !p.active.legacyRhythm){
        p.active.legacyOffset=true;
      }else if(previousBalancedSave && historical && !p.active.legacyFlat && !p.active.legacyPile &&
        !p.active.legacyBell && !p.active.legacyRhythm && !p.active.legacyOffset && p.active.legacyBalanced===undefined){
        p.active.legacyBalanced=true;
      }
      const archived=historyMarkers.some(marker=>p.active[marker]!==undefined);
      const priorLevel=archived?undefined:previousPace?
        (beforePaceLevels.find(l=>l.id===p.active.levelId)??beforePaceJourney.find(l=>l.id===p.active.levelId)):
        previousCatalog?.find(level=>level.id===p.active.levelId);
      const active=validateRun(p.active,priorLevel);
      assert(active.companionAtStart===undefined || p.owned.includes(active.companionAtStart));
      assert(Number(active.runId.slice(4))<=p.sequence);
      p.active=active;
      const current=getLevel(active.levelId)!;
      // Pair exchanges preserve every slot and cat count. Continue the actual saved board.
      if(previousPace&&priorLevel){
        if(priorLevel.timeLimitMs!==current.timeLimitMs)active.originalClock=true;
      }else if((priorLevel||archived) && /^[1-9]\d*$/.test(current.id)){
        const old=priorLevel??levelForRun(active)!;
        const published=beforePaceLevels[current.number-1];
        if(published&&sameSingleBoard(old,published)){
          for(const marker of historyMarkers)delete active[marker];
          if(published.timeLimitMs!==current.timeLimitMs)active.originalClock=true;
        }else if(active.phase==='won'){
          // The result and reward were saved in the same commit. Start follows the retained progress.
          delete p.active;
        }else{
          p.sequence++;
          assert(integer(p.sequence));
          const replacement=createGame(current,'ltc-'+p.sequence).snapshot();
          if(active.dailyReview)replacement.dailyReview=true;
          if(active.companionAtStart!==undefined)replacement.companionAtStart=active.companionAtStart;
          p.active=replacement;
          p.lastSampleId=current.id;
        }
      }
    }
    if(legacy) {
      let cleared=0;
      while(cleared<72 && p.records[String(cleared+1)]) cleared++;
      p.growth=newGrowth(cleared);
      p.lastSampleId=p.active?.levelId??String(Math.min(72,cleared+1));
    }
    if(migrating){p.version=4;p.contentSignature=CONTENT_SIGNATURE;}
    const g=p.growth;
    assert(object(g) && ['cleared','tickets','paws','repeats','continueViews','recruitViews'].every(key=>integer(g[key])));
    assert(g.cleared<=72 && g.repeats<=2 && g.continueViews<=3 && g.recruitViews<=2);
    assert(g.journeyCleared===undefined || (integer(g.journeyCleared) && g.journeyCleared<=68 && (g.journeyCleared===0 || g.cleared===72)));
    assert(g.voyage===undefined||integer(g.voyage)&&totalCleared(p.growth)===140&&reached(p.growth)<=lastStop);
    assert(furthest===140+(g.voyage??0));
    for(let n=141;n<=furthest;n++)assert(p.records[travelId(n)]);
    if(g.streak!==undefined){
      const v=g.streak;
      assert(object(v)&&integer(v.current)&&integer(v.best)&&v.current<=v.best&&v.best<=reached(p.growth));
    }
    if(p.active)assert(tripNumber(p.active.levelId)<=reached(p.growth)+1);
    if(p.display!==undefined)assert(integer(p.display)&&p.display<1<<Math.min(6,Math.floor(reached(p.growth)/20)));
    if(p.hiddenCharms!==undefined)assert(integer(p.hiddenCharms)&&p.hiddenCharms<256);
    if(p.friends!==undefined)assert(object(p.friends)&&Object.keys(p.friends).every(k=>/^[1-7]$/.test(k)));
    for(let i=0;i<8;i++){
      const note=p.friends?.[i as CatId];
      const tier=graduated&1<<i?10:(p.hiddenCharms??0)&1<<i?6:0;
      if(!tier&&note===undefined)continue;
      const trained=profile(p as Progress,i as CatId);
      assert(p.owned.includes(i as CatId)&&trained.tier>=tier);
      if(note!==undefined){
        assert(object(note));
        assert(note.way===undefined||trained.tier>=4&&(note.way===1||note.way===2));
        assert(note.pinOff===undefined||trained.tier>=3&&note.pinOff===true);
        assert(note.seal===undefined||trained.tier>=7&&note.seal===true);
      }
    }
    if(p.active?.levelId.startsWith('rescue-'))assert(getLevel(p.active.levelId)!.number<=g.cleared);
    if(p.yard!==undefined)assert(validYard(p.yard,p.owned,reached(p.growth))&&(!p.yard.pageDay||p.yard.pageDay<=g.day));
    if(p.sky!==undefined)assert(reached(p.growth)===lastStop&&validSky(p.sky));
    if(p.active?.motif!==undefined){
      const n=levelForRun(p.active)!.number;
      if(n%100){
        assert(reached(p.growth)===lastStop);
        if(p.active.phase!=='won')assert(p.active.motif===skyMotif(p.sky)&&!p.sky?.stops.includes(n));
      }
    }
    if(p.suggestions!==undefined)assert(validSuggestions(p.suggestions));
    if(p.lastBoardDay!==undefined)assert(typeof p.lastBoardDay==='string'&&p.lastBoardDay.length===10&&
      Number.isFinite(Date.parse(p.lastBoardDay))&&localDay(Date.parse(p.lastBoardDay))===p.lastBoardDay);
    if(p.wishes!==undefined){
      const w:Wishes=p.wishes;
      assert(w&&typeof w==='object'&&Array.isArray(w.tracks)&&(w.tracks.length===3||w.tracks.length===costs.length));
      const seen=new Set<number>();
      for(const [i,list] of w.tracks.entries()){
        assert(Array.isArray(list)&&list.length<=costs[i]);
        for(const n of list){
          assert(integer(n)&&n>=1&&n<=lastStop&&!seen.has(n)&&p.records[travelId(n)]);
          seen.add(n);
        }
      }
      assert(w.target===undefined||integer(w.target)&&w.target<w.tracks.length&&!fulfilled(w,w.target));
      assert(w.worn===undefined||typeof w.worn==='boolean'&&fulfilled(w,0));
      assert(w.rescued===undefined||integer(w.rescued)&&w.rescued<(1<<w.tracks.length));
      if(w.tracks.length===3)w.tracks.push([],[],[]);
      assert(w.played===undefined||typeof w.played==='string'&&/^\d{4}-\d\d-\d\d$/.test(w.played)&&w.played<=g.day&&
        (w.played<g.day||g.dailyGranted||p.yard?.chapters&&g.dailyLevels.length>0));
    }
    assert(p.lantern===undefined||typeof p.lantern==='boolean');
    if(p.skin!==undefined)assert(integer(p.skin) && frameGoals[p.skin]<=goldCount(p.records));
    if(p.photos!==undefined){
      assert(object(p.photos));
      for(const [key,pair] of Object.entries(p.photos)){
        assert(/^[0-5]$/.test(key)&&photoLevels[Number(key)]<=totalCleared(p.growth));
        assert(Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(c=>p.owned.includes(c)));
      }
    }
    if(p.roomLight!==undefined){
      assert(integer(p.roomLight)&&p.roomLight<64);
      for(let i=0;i<6;i++)if(p.roomLight&(1<<i))assert(totalCleared(p.growth)>=lightLevel(i));
    }
    assert(g.day==='' || /^\d{4}-\d{2}-\d{2}$/.test(g.day));
    assert(Array.isArray(g.dailyLevels) && g.dailyLevels.length<=2 && new Set(g.dailyLevels).size===g.dailyLevels.length);
    assert(g.dailyLevels.every((n:unknown)=>integer(n) && n>=1 && (n<=72 || (g.cleared===72 && n<=reached(p.growth)))) && g.dailyGranted===(g.dailyLevels.length===2));
    assert(Array.isArray(g.shown) && g.shown.length<=2 && g.shown.every(finite));
    assert(g.cancelledRun===null || (typeof g.cancelledRun==='string' && /^ltc-\d+$/.test(g.cancelledRun)));
    return { ok: true, progress: p as Progress };
  } catch { return { ok: false, reason: 'invalid' }; }
}
export function saveProgress(storage: StoragePort, progress: Progress): boolean {
  try { storage.write(JSON.stringify(progress)); return true; } catch { return false; }
}
export function localDay(time: number): string { return new Date(time + 8 * 3600000).toISOString().slice(0, 10); }

