# 连个猫猫 · 展示素材

| 用途 | 文件 |
| --- | --- |
| 图标 | [512 像素原稿](icon-512.png) · [144 像素小图](icon-144.png) |
| 分享卡 | [1000 × 800](share-1000x800.jpg) · [500 × 400](share-500x400.jpg) |
| 首页与玩法 | [小橘](screens/01-home.png) · [找风铃](screens/02-bell.png) · [暴走抓牌](screens/03-rush.png) |
| 收集与互动 | [花花听风铃](screens/04-window.png) · [银豆追星](screens/05-stars.png) · [旅行册](screens/06-album.png) |

展示位少时优先选找风铃、暴走抓牌、花花听风铃。六张竖图为 780 × 1688 的本地 Web 画面，未添加宣传浮层。第 4 关通过实际点牌触发暴走，猫屋和旅行册使用隔离的解锁样本。图标和分享卡沿用已有美术。上传时按实际后台的尺寸与格式要求选用。

在游戏目录执行 `npm run build`，启动 `npm run dev` 后运行 `node scripts/capture-review.mjs http://127.0.0.1:5190/`。此命令覆盖六张候选图，只写项目内文件，不会上传。
