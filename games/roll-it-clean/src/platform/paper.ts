import type { ArtKey } from '../render/types';
import type {ArtFallbacks} from './clay';
export const firstPaperArt:ReadonlySet<ArtKey>=new Set([
 'homeHero','homeWordmark','homePaperRack','homeStartPrint','homeContinuePrint',
 'catsPaperCut','materials','environments','packedPaper','orangePaperCatch',
]);
export const paperFiles:Partial<Record<ArtKey,string>>={
 homeHeroBackdrop:'home-hero-backdrop.webp',
 homeCalicoPeekV2:'home-calico-peek-v2.webp',homeCompanions:'home-companions.webp',
 packedBundles:'packed-bundles-6.webp',
 calicoPaperCatchV2:'calico-paper-catch-v2.webp',blackPaperCatch:'black-paper-catch.webp',tabbyPaperCatch:'tabby-paper-catch.webp',
 britishPaperCatch:'british-paper-catch.webp',siamesePaperCatch:'siamese-paper-catch.webp',americanPaperCatch:'american-paper-catch.webp',ragdollPaperCatch:'ragdoll-paper-catch.webp',
 homeHero:'home-hero-composition.webp',homeStartPrint:'home-start-print.webp',homeContinuePrint:'home-continue-print.webp',
 catsPaperCut:'cats-paper-cut.webp',homeOrangePeek:'home-orange-peek.webp',homePaperRack:'home-paper-rack.webp',
 cats:'cats.webp',materials:'materials.webp',orangeApproved:'orange-approved.webp',homeRoll:'home-roll-approved.webp',homeWordmark:'home-wordmark.webp',orangeIdle:'orange-idle.webp',orangePet:'orange-pet.webp',orangeWin:'orange-win.webp',
 orangeCatch:'orange-catch.webp',orangePaperCatch:'orange-paper-catch.webp',calicoCatch:'calico-catch-v2.webp',blackCatch:'black-catch-v2.webp',tabbyCatch:'tabby-catch.webp',
 britishCatch:'british-catch.webp',siameseCatch:'siamese-catch.webp',americanCatch:'american-catch.webp',ragdollCatch:'ragdoll-catch.webp',
 environments:'environments.webp',roomDetails:'room-details.webp',packedPaper:'packed-paper.webp',keepsakes:'keepsakes.webp',
 keepsakesC2:'keepsakes-c2.webp',keepsakesC3:'keepsakes-c3.webp',keepsakesC4:'keepsakes-c4.webp',keepsakesC5:'keepsakes-c5.webp',
 keepsakesC6:'keepsakes-c6.webp',
 uiBtnPrimary:'ui-btn-primary.webp',uiBtnSecondary:'ui-btn-secondary.webp',uiTicketKraft:'ui-ticket-kraft.webp',uiStampCraft:'ui-stamp-craft.webp',
 roomBackdrop1:'room-bg-1-window.webp',roomBackdrop2:'room-bg-2-desk.webp',roomBackdrop3:'room-bg-3-living.webp',
 roomBackdrop4:'room-bg-4-balcony.webp',roomBackdrop5:'room-bg-5-tearoom.webp',roomBackdrop6:'room-bg-6-rooftop.webp',
 invitation:'invitation.webp',
 kraftPaper:'kraft.webp',kraftPeel:'peel.webp',
};
// 旧图只在对应新版图缺失时解码。小橘和其它猫各自用不同的首页底图。
const oldCats:readonly ArtKey[]=['cats','orangeApproved','orangeIdle','orangePet','orangeWin','orangeCatch',
 'calicoCatch','blackCatch','tabbyCatch','britishCatch','siameseCatch','americanCatch','ragdollCatch'];
export const paperFallbacks:ArtFallbacks={
 ...Object.fromEntries(oldCats.map(key=>[key,['catsPaperCut'] as const])),
 homeOrangePeek:['homeHero'],
 homeRoll:['homeHero','homeHeroBackdrop'],
};
const firstPaperFiles=new Set([...firstPaperArt].map(key=>paperFiles[key]));
export function paperPackageFor(file:string){
 if(firstPaperFiles.has(file))return 'paper';
 if(file.startsWith('room-bg-'))return 'paper-rooms';
 return 'paper-more';
}
