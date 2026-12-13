import { checkBudget } from './wechat-budget.mjs';
import { auditWechatPackage } from '../../../shared/wechat-audit.mjs';
import { build } from 'esbuild';
import { mkdir, writeFile, readFile, stat, cp,rm } from 'node:fs/promises';
import { resolve,relative,isAbsolute } from 'node:path';
import {readMusicAssets} from './music-assets.mjs';
const windmill=process.argv.includes('--windmill');
const trialDirectory='artifacts/paper-v1/windmill-trial/wechat-preview';
const directory=resolve(windmill?`${trialDirectory}/dist`:process.env.ROLL_IT_CLEAN_WECHAT_DIST??'dist-wechat');
const inside=relative(process.cwd(),directory);
if(!inside||inside.startsWith('..')||isAbsolute(inside))throw Error('构建目录必须位于本游戏目录内');
const out=windmill?trialDirectory:process.env.ROLL_IT_CLEAN_WECHAT_OUT??'artifacts';
let previous;
try { previous=JSON.parse(await readFile(`${out}/paper-package.json`,'utf8')); }
catch(error) { if(error.code!=='ENOENT')throw error; }
await mkdir(directory,{recursive:true});
await rm(`${directory}/clay`,{recursive:true,force:true});
const {assets}=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
const musicAssets=readMusicAssets();
const shareCard=JSON.parse(await readFile('assets/wechat/share.json','utf8'));
await cp(`assets/wechat/${shareCard.imageUrl}`,`${directory}/${shareCard.imageUrl}`);
const {outputFiles:[paperConfig]}=await build({entryPoints:['src/platform/paper.ts'],bundle:true,format:'esm',write:false});
const {paperFiles,paperPackageFor,wechatFirstArtFallbacks}=await import(`data:text/javascript;base64,${Buffer.from(paperConfig.text).toString('base64')}`);
if(assets.length!==Object.keys(paperFiles).length||assets.some(({name,file})=>paperFiles[name]!==file))throw Error('纸艺资源清单和加载表不一致');
const subpackages=['paper','paper-more','paper-rooms','paper-audio'].map(name=>({name,root:name+'/'}));
for(const {root} of subpackages){
 await rm(`${directory}/${root}`,{recursive:true,force:true});
 await mkdir(`${directory}/${root}`,{recursive:true});
 await writeFile(`${directory}/${root}game.js`,root==='paper-audio/'?'// 纸艺音乐分包，仅资源。\n':'// 纸艺美术分包，仅资源。\n');
}
for(const {file} of assets){
 await cp(`public/assets/paper/${file}`,`${directory}/${paperPackageFor(file)}/${file}`);
}
for(const file of Object.values(wechatFirstArtFallbacks))await cp(`assets/wechat/${file}`,`${directory}/${file}`);
for(const {file,data} of musicAssets)await writeFile(`${directory}/paper-audio/${file}`,data);
await build({entryPoints:['src/platform/wechat/index.ts'],outfile:`${directory}/game.js`,bundle:true,format:'iife',platform:'neutral',target:'es2020',minify:true,define:{__WECHAT_WINDMILL_TRIAL__:String(windmill)}});
await writeFile(`${directory}/game.json`,JSON.stringify({deviceOrientation:'portrait',subpackages},null,2));
const appid=process.env.WECHAT_APPID||'wxa232bbb9f66899a4';
await writeFile(`${directory}/project.config.json`,JSON.stringify({appid,projectname:windmill?'roll-it-clean-windmill':'roll-it-clean',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true},packOptions:{ignore:[{type:'glob',value:'**/*.md'}]}},null,2));
const sizes=await checkBudget(directory,previous);
await auditWechatPackage({
  distDir: directory,
  title: '卷个干净',
  gameKey: 'roll-it-clean',
  orientation: 'portrait',
  mainBudgetBytes: 4 * 1024 * 1024,
  subpackageBudgetBytes: 4 * 1024 * 1024,
  totalBudgetBytes: 30 * 1024 * 1024,
  writeSubmissionDraft: !windmill,
  monetization: '当前版本未启用广告，无内购。',
  intro: '《卷个干净》是一款纸艺风休闲消除小游戏。观察彩纸的叠放顺序，把同色纸卷收进七格架，凑三卷打成一包。和猫咪一起挑战五章百关、做纸风车、布置小屋。',
  releaseNotes: [
    '首次发布，开放五章共100关。点击未被压住的彩纸，三卷同色自动打包，在倒计时结束前清空盘面。',
    '每日清盘可做风车叶片，累计三片可摆进小屋。风车做完后可继续挑战今日巧卷。',
    '可收集八只猫咪、布置六间小屋。招募到墨墨和团团后开放纸包接力，通关第100关后开放屋顶手作桌。',
  ],
  reviewNotes: '无需额外注册。首页点「开始游戏」进入主线，点「今日风车」可免费体验每日盘。首次通关第8关后可在招募页查看概率和使用招募券。进度保存在本机，无内购、无广告。',
  privacySummary: '本版本使用微信本地存储读写关卡进度、猫咪与小屋收藏、每日记录、招募券和音量偏好。读取窗口尺寸和安全区适配画面，判断网络状态以处理每日领券进度。未启用云存档或广告，不读取昵称、头像、手机号、位置或相册。',
  systems: {
    currency: {
      label: '货币系统（招募券与猫爪印）',
      text: '首次通关第8关赠送1张招募券并开放每日领券。每天通关两个不同关卡可再得1张，主线和每日都计入，同一关只算一次。每次招募使用1张券，重复获得猫咪时增加1枚猫爪印。招募券和猫爪印均不能充值、交易或提现。',
    },
    props: {
      label: '道具系统（局内单局辅助）',
      text: '玩家可撤回尚未打包的上一步操作，用「加一格」将本局收纳架从七格扩至八格，或用「打乱」重排剩余彩纸。每局最多打乱一次。使用这些辅助仍可清盘做风车叶片，但不计巧卷达标。',
    },
    settings: {
      label: '设置系统（双音频与对局控制）',
      text: '在首页的设置中可分别开关背景音乐与纸艺音效，独立调节两项音量，偏好保存在本机。局内可暂停计时、继续游戏或返回首页。',
    },
    workshop: {
      label: '招募、兑换与小屋系统',
      text: '包含「招募（猫咪来做客）」「猫爪印换朋友」「猫咪图鉴」与「我的小屋」。① 八只猫咪全部免费可得：小橘初始拥有，花花/阿狸/银豆分别于第 20/80/100 关首通直赠，点点通过每日清盘累计 14 天获得，糯糯通过免费彩蛋条件解锁，墨墨与团团于第 8 关开放奖池用免费招募券抽取；② 招募页内置「招募概率（谁会来做客）」实时公示（墨墨权重 25 / 62.50%，团团权重 15 / 37.50%，连续重复 2 次触发保底只从未拥有奖池猫中抽取，合计 100.00%），累计 3 枚重复猫爪印可直接兑换 1 只未拥有奖池猫且不重置保底；③ 可选择已拥有的猫咪陪伴游戏，将完成的手作摆进已解锁的小屋。',
    },
    custom: {
      label: '自定义系统（每日风车与纸包接力）',
      text: '普通每日盘免费。不同日期清盘各得一片叶片，累计三片做成风车，无需连续登录。墨墨与团团到家后，可从已收好的纸包中选一包接力，两卷预先上架。选包不扣券，成功新开一盘扣1张招募券，同盘重试或隔天继续不重复扣券。',
    },
  },
  screenshotChecklist: [
    '**图 01（启动页）**：按实际启动页核对名称与适龄提示，保留微信原生显示。',
    '**图 02（首页与健康游戏忠告）**：截取首页，确认顶部「猫咪图鉴 | 招募 | 设置」位于微信右上角 `••• | ◎` 胶囊下方，底部清晰展示两行「健康游戏忠告」。',
    '**图 03（局内游玩界面）**：截取第 1 关或常规关卡游玩界面，展示彩纸卷叠层、七格收纳架与陪伴猫。',
    '**图 04（过关结算界面）**：截取通关结算页，确认得分、手作进度与下一步按钮排版完整。',
    '**图 05（我的小屋互动页）**：截取「我的小屋」，展示猫咪动作与摆件联动交互。',
    '**图 06（招募概率公示与设置页）**：截取「谁会来做客」概率公示弹窗与「设置」页（双音量调节），证明随机抽取透明公示且无内购入口。',
    '**图 07（每日风车与纸包接力）**：分别截取首片选色页和两只招募猫到家后的接力选包页，保留开局扣券提示。',
  ],
});
await mkdir(out,{recursive:true});
await writeFile(`${out}/paper-package.json`,JSON.stringify(sizes,null,2));
console.log(`微信构建完成：game.js ${(await stat(`${directory}/game.js`)).size} 字节`);
