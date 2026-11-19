import type { ArtKey } from '../render/types';
export const firstPaperArt:ReadonlySet<ArtKey>=new Set([
 'homeHero','homeWordmark','homePaperRack','homeStartPrint','homeContinuePrint',
 'catsPaperCut','materials','environments','packedPaper','orangePaperCatch',
]);
export const paperFiles:Partial<Record<ArtKey,string>>={
 homeHeroBackdrop:'home-hero-backdrop.webp',homeCalicoPeek:'home-calico-peek.webp',
 calicoPaperCatch:'calico-paper-catch.webp',packedBundles:'packed-bundles-6.webp',
 homeHero:'home-hero-composition.webp',homeStartPrint:'home-start-print.webp',homeContinuePrint:'home-continue-print.webp',
 catsPaperCut:'cats-paper-cut.webp',homeOrangePeek:'home-orange-peek.webp',homePaperRack:'home-paper-rack.webp',
 cats:'cats.webp',materials:'materials.webp',orangeApproved:'orange-approved.webp',homeRoll:'home-roll-approved.webp',homeWordmark:'home-wordmark.webp',orangeIdle:'orange-idle.webp',orangePet:'orange-pet.webp',orangeWin:'orange-win.webp',
 orangeCatch:'orange-catch.webp',orangePaperCatch:'orange-paper-catch.webp',calicoCatch:'calico-catch-v2.webp',blackCatch:'black-catch-v2.webp',tabbyCatch:'tabby-catch.webp',
 britishCatch:'british-catch.webp',siameseCatch:'siamese-catch.webp',americanCatch:'american-catch.webp',ragdollCatch:'ragdoll-catch.webp',
 environments:'environments.webp',roomDetails:'room-details.webp',packedPaper:'packed-paper.webp',keepsakes:'keepsakes.webp',
 paperLabels:'paper-labels.webp',invitation:'invitation.webp',
};
