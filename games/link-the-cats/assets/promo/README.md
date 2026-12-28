# 连个喵喵 · 展示素材

| 用途 | 文件 |
| --- | --- |
| 图标 | [512 像素原稿](icon-512.png) · [144 像素小图](icon-144.png) |
| 分享卡 | [1000 × 800](share-1000x800.jpg) · [500 × 400](share-500x400.jpg) |
| 首页与玩法 | [小橘](screens/01-home.png) · [找风铃](screens/02-bell.png) · [暴走抓牌](screens/03-rush.png) |
| 收集与互动 | [花花听风铃](screens/04-window.png) · [银豆追星](screens/05-stars.png) · [旅行册](screens/06-album.png) |
| 伙伴成长 | [八猫图鉴](screens/07-cats.png) · [花花的战斗习惯](screens/08-growth.png) · [软垫客厅追落花](screens/09-play.png) |
| 远行与任务 | [晚风渔港](screens/10-trip.png) · [猫咪心愿单](screens/11-wishes.png) · [营救小猫](screens/12-rescue.png) |

展示位少时优先选 02 找风铃、03 暴走抓牌、04 花花听风铃。还有位置可追加 12 营救和 08 成长。12 张竖图都是 780 × 1688 的本地 Web 画面，未添加宣传浮层。第 4 关通过实际点牌触发暴走。后期内容使用独立的已解锁样本，第 141 关为远行第一站。图标和分享卡沿用已有美术。上传时按后台实际尺寸和来源要求选用，要求微信实机图的栏目需另拍。

在游戏目录执行 `npm run build` 和 `npm run build:wechat`，启动 `npm run dev` 后另开终端运行 `node scripts/capture-review.mjs http://127.0.0.1:5190/`。命令更新 12 张候选图和 `artifacts/review/overview.png` 总览。运行 `npm run check:submission` 确认截图、构建和提交说明一致。以上命令不会上传。
