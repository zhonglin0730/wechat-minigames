import {expect,it} from 'vitest';
import {createArtAssets,loadArt} from '../src/platform/clay';
import {firstPaperArt,paperFallbacks,paperFiles} from '../src/platform/paper';

async function loadPaper(unavailable:readonly string[]=[]){
 const art=createArtAssets(),requests:string[]=[];
 await loadArt(art,async file=>{
  requests.push(file);
  if(unavailable.includes(file))throw Error('图片不可用');
  return {width:1,height:1};
 },paperFiles,firstPaperArt,paperFallbacks);
 return {art,requests};
}

it('新版完整时不请求旧猫和首页回退资源',async()=>{
 const {art,requests}=await loadPaper();
 expect(art.status).toBe('ready');
 expect(art.failed).toEqual([]);
 expect(requests).not.toContain('paper-labels.webp');
 expect(requests).not.toContain('cats.webp');
 expect(requests).not.toContain('calico-catch-v2.webp');
 expect(requests).not.toContain('home-orange-peek.webp');
 expect(requests).not.toContain('home-roll-approved.webp');
 expect(requests).toContain('cats-paper-cut.webp');
 expect(requests).toContain('calico-paper-catch-v2.webp');
 expect(requests).toContain('home-hero-composition.webp');
});

it('新猫图失败后加载旧猫图与旧接包，保留已解码的首页',async()=>{
 const {art,requests}=await loadPaper(['cats-paper-cut.webp']);
 expect(art.status).toBe('partial');
 expect(art.failed).toEqual(['catsPaperCut']);
 expect(requests.indexOf('cats.webp')).toBeGreaterThan(requests.indexOf('cats-paper-cut.webp'));
 expect(art.images.calicoCatch).toBeDefined();
 expect(art.images.homeHero).toBeDefined();
 expect(art.images.homeRoll).toBeUndefined();
});

it('无猫首页和小橘首页分别失败时，使用对应的旧纸层',async()=>{
 const backdrop=await loadPaper(['home-hero-backdrop.webp']);
 expect(backdrop.art.images.homeRoll).toBeDefined();
 expect(backdrop.art.images.homeOrangePeek).toBeUndefined();
 const orange=await loadPaper(['home-hero-composition.webp']);
 expect(orange.art.images.homeRoll).toBeDefined();
 expect(orange.art.images.homeOrangePeek).toBeDefined();
 expect(orange.art.images.cats).toBeUndefined();
});
