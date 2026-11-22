# 《连个猫猫》Codex × Gemini 协作入口

本文件只服务 games/link-the-cats。不要在《卷个干净》的 HANDOFF.md、素材目录或交接状态中记录本作消息。

## 当前任务

- 用户已授权启动开发，沿用《卷个干净》目前的纸艺质感。
- LTC-001 v2 已接入棋盘、首页牌面和寻访名单，逐猫沿原画剪纸轮廓取景。正脸 v1 与高清母版留档。[交付回复](collab/replies/LTC-001.md)
- Codex 已接入主线、成长、装饰记录、招募、激励视频与云存档。当前运行截图在 artifacts/campaign/，微信真实环境待联调。
- LTC-002 已接入阳光窗台手绘图集，保留四件摆件的解锁和互动。LTC-003 的 A1 陪伴猫、拨笔、目标角标、炸弹预览、茶室与星夜灯光及主包瘦身已接入。[摆件交付](collab/replies/LTC-002.md) · [复核交付](collab/replies/LTC-003-full-review.md)
- LTC-004 接入第 2 至 6 章 20 件摆件，保留动态铅笔，并调整挂线、窝篮姿势、提示连线和道具反馈。[交付单](collab/replies/LTC-004-ch2-6-room-props.md) · [实机验收](artifacts/ltc-004/checks.json)
- 详细规则以 DESIGN.md、GAMEPLAY.md 为准；历史设计已存入 docs/archive/。

## 文件归属

| 责任人 | 可写范围 | 交付 |
| --- | --- | --- |
| Codex | src、tests、scripts、构建配置、artifacts、设计及交接文档 | 可运行游戏、测试、包体、真实渲染 |
| Gemini | concepts/production-v1、collab/replies | 八猫头像、首页构图与反馈素材、清单、视觉复核 |
| 双方只读参考 | ../roll-it-clean 的现有素材与设计 | 只能参考，不能借本任务修改原作 |
| Codex 汇总维护 | 本 COLLAB.md | 按实际收到的文件更新状态 |

禁止双方同时改同一个运行文件。Gemini 如发现实现问题，请在自己的回复中写出画面、位置和建议，由 Codex 接入。

## 交接顺序

待接单 → 制作中 → 已交付 → Codex 接入验证 → Gemini 复核 → 已验收。

每次交付给出文件相对路径、尺寸、字节、SHA-256、透明通道、来源及用途。需要返修时保留旧版本。不能只写“通过”，也不能把概念图当作运行验收。

## 运行复核

运行头像每格 128×128。棋盘按上层盖住下层的顺序绘制头像、投影和受压色。[小屏满盘](artifacts/campaign/piles-320.png) · [小屏猫屋交互](artifacts/campaign/window-props-320.png)

第一章猫屋的窗框、纸色与光向参考[实装首页](artifacts/campaign/home-390.png)。本机可直接[试玩交错满盘](http://127.0.0.1:5191/?preview=piles)，重启方式见 README.md。

