import type { ArtKey } from '../render/types';
export const firstPaperArt:ReadonlySet<ArtKey>=new Set([
 'homeHero','homeWordmark','homePaperRack','homeStartPrint','homeContinuePrint',
 'catsPaperCut','materials','environments','packedPaper','orangePaperCatch',
]);
export const paperFiles:Partial<Record<ArtKey,string>>={
 homeHeroBackdrop:'home-hero-backdrop.webp',
 homeCalicoPeekV2:'home-calico-peek-v2.webp',homeBlackPeek:'home-black-peek.webp',homeTabbyPeek:'home-tabby-peek.webp',
 homeBritishPeek:'home-british-peek.webp',homeSiamesePeek:'home-siamese-peek.webp',homeAmericanPeek:'home-american-peek.webp',homeRagdollPeek:'home-ragdoll-peek.webp',
 packedBundles:'packed-bundles-6.webp',
 calicoPaperCatchV2:'calico-paper-catch-v2.webp',blackPaperCatch:'black-paper-catch.webp',tabbyPaperCatch:'tabby-paper-catch.webp',
 britishPaperCatch:'british-paper-catch.webp',siamesePaperCatch:'siamese-paper-catch.webp',americanPaperCatch:'american-paper-catch.webp',ragdollPaperCatch:'ragdoll-paper-catch.webp',
 homeHero:'home-hero-composition.webp',homeStartPrint:'home-start-print.webp',homeContinuePrint:'home-continue-print.webp',
 catsPaperCut:'cats-paper-cut.webp',homeOrangePeek:'home-orange-peek.webp',homePaperRack:'home-paper-rack.webp',
 cats:'cats.webp',materials:'materials.webp',orangeApproved:'orange-approved.webp',homeRoll:'home-roll-approved.webp',homeWordmark:'home-wordmark.webp',orangeIdle:'orange-idle.webp',orangePet:'orange-pet.webp',orangeWin:'orange-win.webp',
 orangeCatch:'orange-catch.webp',orangePaperCatch:'orange-paper-catch.webp',calicoCatch:'calico-catch-v2.webp',blackCatch:'black-catch-v2.webp',tabbyCatch:'tabby-catch.webp',
 britishCatch:'british-catch.webp',siameseCatch:'siamese-catch.webp',americanCatch:'american-catch.webp',ragdollCatch:'ragdoll-catch.webp',
 environments:'environments.webp',roomDetails:'room-details.webp',packedPaper:'packed-paper.webp',keepsakes:'keepsakes.webp',
 paperLabels:'paper-labels.webp',invitation:'invitation.webp',
 kraftPaper:'kraft.webp',kraftPeel:'peel.webp',
};
