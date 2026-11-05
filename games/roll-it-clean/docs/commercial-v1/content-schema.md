# P1-05 整关、幕与版本身份合同

本文记录P1-05的数据结构、校验及两个合同fixture。P1-06已增加独立Web试玩和幕切换，见[幕运行说明](stage-runtime.md)；P1-07增加[跨幕保存合同](cross-stage-save.md)，整关快照使用version=2，同条保存本地续玩与整关成绩。旧主线仍直接运行原levels，保留P1-04的version=1快照与旧数字关号计分；12个正式样板尚未制作。

## 数据形状

正式结构见 `schemas/content.schema.json` 的 `$defs.wholeLevel`、`$defs.sampleManifest`、`$defs.versionMap`；产物目录同时导出同一份 schema。schemaVersion 是封装结构版本，不是玩法规则版本。

```ts
interface Stage { stageId: string; level: Level }
interface WholeLevel {
  schemaVersion: 1;
  id: string; name: string;
  contentVersion: string; rulesVersion: string; progressSlot: string;
  stages: Stage[];        // 1–3 幕，有序，每幕仍是原 Level/ribbons
  contentSet: string[];   // 从真实几何导出的规范布局集合
}
interface SampleManifest {
  schemaVersion: 1;
  contentVersion: string; rulesVersion: string; progressSlot: string;
  samples: { id: string; sourceProgress: number;
    category: 'tutorial'|'regular'|'midlate'|'challenge'|'calm';
    status: 'planned' }[];
}
```

`validateWholeLevel(unknown)` 在载入边界核验结构、幕 ID 唯一、纸带必要字段、既有 `validateLevel/solve` 及 contentSet 一致性。不能只有简报、条数或生产参数；没有坐标就不能通过。JSON schema 负责交换结构，跨字段唯一性、真实几何和可解性必须调用上述代码，不可仅凭 schema 验收。fixture 还额外调用 `auditOrders` 穷举全部合法状态。

## 三类身份的用途

| 字段 | 用途 | 不能替代什么 |
|---|---|---|
| `stageId` + `ribbon.id` | 一个有版本的整关内定位具体纸带。stageId 在同关唯一，ribbon.id 在同幕唯一；不同关/不同幕可复用名称或同一 Level 对象 | 不能只用裸 ribbonId 存 removed；`Level.id` 也不能当 stageId，复用同盘面时仍需不同幕实例 ID |
| `contentSet` | 整关包含哪些底层布局，供以后内容重复判断。忽略幕顺序、重复布局、纸带名称/颜色/数组顺序和 Level 数字 ID | 不是最佳分键，不代表进度，不会产生每日奖励或完成事件 |
| `progressSlot` | 存储档位命名空间，隔离 legacy、12 样板计划和测试 fixture | 不代表主线进度，也不允许把样板 sourceProgress=100 当成已解锁100关 |

`contentSet(stages)` 对纸带使用实际 `frame()` 的原点/角度、长度、宽度、卷向和 z，按规范字符串排序，再将幕布局去重排序。保留完整规范串，不用短哈希识别集合。它只规范相同几何的命名、颜色、顺序和重复引用，不做平移/镜像等价、图同构或近似坐标吸附。

新整关成绩地址为 `{ progressSlot, key }`。`recordAddress` 的 key 是 JSON 元组：结构版本、规则版本、内容版本、整关 ID，以及**有序**的 `[stageId, Level.id, P1-04单盘指纹]`。显示名不入键；不同幕数、顺序、版本或真实定义不会仅因同名合并。这里是纯地址合同，没有新增计分/存储实现；仍复用 P1-04 的单盘版本函数，不改变已有快照指纹算法。

legacy 包装只是适配目录，保留同一个 Level/ribbons 引用；当前运行时继续用原 `save:v3` 与 `bests[数字关号]`。版本映射明确导出 `legacyRecordKey`，不得拿新整关元组键覆盖或重新解释旧 bests。后续切幕任务接线时必须保留这条 legacy 路径，不能仅将现有 `mergeBest` 的数字关号替换为字符串元组。

## 版本映射 schema

```ts
interface VersionMap {
  schemaVersion: 1;
  mappings: {
    contentVersion: string; rulesVersion: string; progressSlot: string;
    kind: 'legacy'|'sample-plan'|'fixture';
    entries: {
      levelId: string; stageCount: number|null;
      status: 'legacy'|'planned'|'fixture';
      legacyRecordKey?: string;  // 仅旧档数字键
      recordKey?: string;        // 仅有真实定义的新整关
    }[];
  }[];
}
```

| 族 | contentVersion | rulesVersion | progressSlot | 本轮内容 |
|---|---|---|---|---|
| legacy | `legacy-single-v1` | `single-v1` | `roll-it-clean:save:v3` | 旧1–20，各1幕；原数字键不动 |
| 12样板计划 | `commercial-samples-v1.1` | `whole-v1.1` | `roll-it-clean:save:samples:v1.1` | D04身份登记，全部planned，无坐标/未定幕数 |
| fixture | `fixture-p1-05-v1` | `whole-v1.1` | `roll-it-clean:save:fixtures:p1-05` | 同名同ID的两幕/三幕合同对象；P1-06起由Web动态诊断chunk提供，微信不含fixture |

`whole-v1.1`是多幕合同的独立规则身份，P1-05时未接入玩法，P1-06已在独立fixture档生成整关成绩。`stageCount:null`只能表示计划尚未制作；不是零幕可运行关。重复fixture的levelId按recordKey区分，不能仅将entries按levelId转成字典。

## D04样板清单

| ID | sourceProgress | 类型 |
|---|---|---|
| T1/T2 | 1/3 | 教学 |
| O1/O2/O3 | 12/28/45 | 常规 |
| M1/M2/M3 | 60/75/90 | 中后期 |
| C1/C2 | 100/115 | 挑战 |
| R1/R2 | 20/80 | 舒缓 |

以上只是2+3+3+2+2个身份及档位，不是连续前12关，没有条数、正式坐标、幕数或可玩/完成标记。A/B对照方案按D04保留到P1-10确认，不以fixture充当O1/M1等正式样板。`revision.json/spec.json`仍是设计输入。

## 可复现检查与包体边界

`npx vitest run tests/content.test.ts`；`node scripts/report-p1-05.mjs`。后者导出20关SHA-256逐关比对、5幕几何/求解/全状态审计、版本映射、样板清单及两端esbuild依赖输入。SHA-256覆盖原始Level所有字段及顺序，比只比几何参数更严格；基线冻结自已验收9a44be7。

P1-05时fixture只在tests目录，未接平台；P1-06将同一定义移至`src/diagnostics/whole-fixtures.ts`供Web动态导入，原测试路径转导出，微信包仍禁止包含fixture。全流程主线回归可用`ROLL_IT_CLEAN_SCREENSHOTS=0`关闭默认截图；P1-06专项另行保存真实切幕截图及小于2MB的录屏。

## P1-11 教学样板规则

运行整关可选 `rulesPolicy: 'tutorial-protected'`，省略时仍为原整关3次机会。运行与快照核验统一通过 `wholeRuleLevel` 选规则，不读取幕内几何号或 `sourceProgress` 推断保护。教学计失误/断连击/评星，但机会为 `null`，不失败、不触发续玩资格；完成快照与完成事件也保持 `null`，恢复不重放事件。

该字段仅在存在时追加进成绩地址，旧整关地址的5元组不变，避免历史成绩/快照失配；教学与同几何的常规规则不能共用成绩。交换schema为可选字段，未知值拒绝，已有必填字段不放宽。

T1/T2的真实坐标在 `src/content/tutorial-samples.ts`，Web入口为 `?sample=T1` / `?sample=T2`。它们使用已冻结的样板版本和独立存档槽；`samples-v1.json`继续是无坐标设计文档，P1-05清单继续作为planned身份登记，不充当可玩内容目录。未制作的十个样板不开放入口。派生诊断仍在diagnostics单独管理，不与T1/T2混用。
