// test/dist-size.test.ts —— 产物体积上限检查。
//
// 为什么要有：`pnpm run check` 的顺序是 build 在 test 之前，所以这道门读到的是**当轮刚产出**
// 的产物，不是上一次遗留的。它挡的是「有人在构建切面里塞进大对象字面量或整段查表」这类回退——
// 它们不会让任何现有用例变红（体积不是行为），所以必须有一道单独的尺子。
//
// 预算怎么定的：在当前实测值上加约 15%，向上取整到 500 B。留这些余量是给正常演进的——
// 加一条规则、改一句文案不该立刻要人改预算；翻倍一定会顶穿。真需要突破时，改这些常量并写明理由。
//
// templates.data.mjs 是上游精选模板表的生成物（scripts/gen-defaults.mjs 产出），体积主要跟着
// 数据量走；把它纳入同一道门是因为它与 host.js 一样随包发布、在第一次请求时被载入。
import { describe, it } from "vitest";
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const pkgDir = path.resolve(import.meta.dirname, "..");

/** 拦截半产物体积预算（实测 82,099 B）。 */
const HOST_BUDGET_BYTES = 87_000;
/** 客户端半产物体积预算：shared 客户端行改为 external 并开启 minify 后实测 48,297 B，
 *  shared card-ui 的字节不再计入本产物；按实测 × 1.25 取整重定。 */
const CLIENT_BUDGET_BYTES = 61_000;
/** 精选模板数据产物体积预算（实测 643,172 B）。 */
const TEMPLATES_BUDGET_BYTES = 736_500;

/** 产物文件名与预算的对照。 */
const BUDGETS: readonly (readonly [string, number])[] = [
  ["host.js", HOST_BUDGET_BYTES],
  ["client.js", CLIENT_BUDGET_BYTES],
  ["templates.data.mjs", TEMPLATES_BUDGET_BYTES],
];

describe("产物体积", () => {
  it.each(BUDGETS)("%s 不超过 %s 字节预算", (file, budget) => {
    // 产物缺失时先点名「没构建」：直接 readFileSync 抛的是裸 ENOENT 栈，与「超预算」
    // 混在同一条失败里，读者第一眼分不清是「太大」还是「没跑 build」。
    const artifact = path.join(pkgDir, file);
    assert.ok(
      existsSync(artifact),
      `${file} 不存在：先跑 node build-host.mjs / node build-client.mjs（check 里 build 在 test 之前）`,
    );
    const bytes = readFileSync(artifact).byteLength;
    assert.ok(
      bytes <= budget,
      `${file} 实测 ${bytes.toLocaleString("en-US")} B，超出预算 ` +
        `${budget.toLocaleString("en-US")} B：多半是某个切面塞进了大查表或字面量。` +
        `确属正常演进就改 test/dist-size.test.ts 里对应的预算常量，并写明理由。`,
    );
  });
});
