// host.js 构建冒烟 + 防回归锁（产物落「包根」这条不变式是本包的生命线）。
//
// 为什么锁得这么死：host.ts 用 `path.join(import.meta.dirname, "agents")` 定位内置
// 角色库（host.ts 的 `AGENTS_DIR`），而 `import.meta.dirname` 取的是**运行期模块自身所在目录**。
// 产物一旦挪进 dist/，AGENTS_DIR 就静默指向 <pkg>/dist/agents（不存在），「导入内置
// 全部」直接空集——不报错、只是没有角色。故这里同时锁三件事：
//   1. shared 的 /tool 导入先收窄 type-only、再拆成 internal/tool/<module> 外部导入，
//      其余跨包依赖保持 external（/client 仍是单例行）；
//   2. 产物里没有 `from "./x.ts"` 残留（残留 = Node 载入即 ERR_UNSUPPORTED…）；
//   3. 产物目录 === host.ts 目录，且产物里的 AGENTS_DIR 仍是 import.meta.dirname
//      相对式（没被折成绝对路径常量）。
import { describe, it } from "vitest";
import { strict as assert } from "node:assert";
import { stat } from "node:fs/promises";
import path from "node:path";

import { buildHost, singleEntryChunk } from "../build-host.mjs";
import { hostFreshnessEvidence } from "./host-freshness.ts";

/** 包根（本文件在 test/ 下）。产物必须落在这里，与 host.ts 同目录。 */
const PKG_ROOT = path.dirname(import.meta.dirname);

/** 残留的本地 .ts 模块说明符：`from "./x.ts"` / `from "../y/zz.ts"`。 */
const LOCAL_TS_IMPORT = /from\s*["']\.{1,2}\/[^"']*\.ts["']/u;

/** 内置模板表的数据产物文件名（build-host.mjs 的 ARTIFACTS 里那一个）。 */
const TEMPLATES_DATA = "templates.data.mjs";

/**
 * 从产物 Map 里取某个文件的正文。
 *
 * buildHost() 交回「写到磁盘绝对路径 → 正文」：Map 形态是为了让 test/host-freshness.ts 的逐字节
 * 门禁把**每个**产物都算进去（它对单串只比一个文件），模板数据产物才不会脱离这道门。
 *
 * @param artifacts - buildHost() 的返回值
 * @param name - 包根下的产物文件名
 * @returns 该产物的正文
 */
function artifactText(artifacts: Map<string, string>, name: string): string {
  const text = artifacts.get(path.join(PKG_ROOT, name));
  assert.ok(text !== undefined, `buildHost() 没有产出 ${name}`);
  return text;
}

/** 输出守卫测试用的最小 chunk 正文。 */
const CHUNK_CODE = "export {};";

/**
 * 造一个最小输出项；判据只看 type/fileName/isEntry/code。
 * @param type - rolldown 输出项类型
 * @param fileName - 产物文件名
 * @param extra - 该类型需要的其余字段
 * @returns 可交给 singleEntryChunk 的输出项
 */
function outputItem(
  type: string,
  fileName: string,
  extra: Partial<{ isEntry: boolean; code: string }> = {},
): { type: string; fileName: string } & Partial<{ isEntry: boolean; code: string }> {
  return { type, fileName, ...extra };
}

describe("dir-prep-organize host 构建", () => {
  it("产物与最新构建逐字节一致（改 host.ts / src/*.ts 后必须 node build-host.mjs）", async () => {
    const { pkgName, pkgDir, onDisk, built } = await hostFreshnessEvidence(import.meta.url);
    assert.equal(
      onDisk,
      built,
      onDisk === built
        ? "fresh"
        : `[${pkgName}] 产物已过期：host.ts（或其依赖）变更后未重建。请运行：cd ${pkgDir} && node build-host.mjs`,
    );
  });

  it("产物里 shared /tool 已拆成 internal/tool 外部导入，其余跨包依赖保持 external", async () => {
    const text = artifactText(await buildHost(), "host.js");
    // shared 的 `/tool` 在构建期被拆成 `internal/tool/<module>` 的具名外部导入；
    // 整条 barrel 不应残留，实现也不应被内联。
    // `/client` 是宿主模块表里的单例行，仍必须 external。
    assert.ok(
      !/"@jayyuen66\/dsh-plugin-shared\/tool"/u.test(text),
      "shared/tool 整条 barrel 不应残留在产物里",
    );
    assert.ok(
      text.includes('"@jayyuen66/dsh-plugin-shared/internal/tool/'),
      "shared 的具名导入应保留为 internal/tool/<module> 外部说明符",
    );
    // 压缩档下 import 语句没有空格（`import{a}from"x"`），所以判据一律按 `from\s*["']` 匹配。
    assert.ok(
      /from\s*["']@deepseek-ai\/dsh-brand["']/u.test(text),
      "dsh-brand 必须外部化（做法 A：值导入落 peerDependencies、不进 dependencies，内联=复制官方构造器）",
    );
    assert.ok(!/^function brandString\(/mu.test(text), "产物不得内联 brandString 的函数体");
    // 设置 schema 引擎 = 宿主 fork 的 schemastery：0.1.7 的 `.volatile()` 只有它有实现，
    // 公共包既没有该方法、解析出的 volatile 字段也仍是普通值（读不到设置卡写进去的值）。
    assert.ok(
      /from\s*["']@deepseek-ai\/schemastery["']/u.test(text),
      "@deepseek-ai/schemastery（宿主 fork，设置 schema 引擎）必须以裸说明符留在产物里",
    );
    // 反向锁：不得退回公共 schemastery。
    assert.ok(
      !/from\s*["']schemastery["']/u.test(text),
      "host.js 不得再值导入公共 schemastery（0.1.7 volatile 解析只在宿主 fork 里）",
    );
    assert.ok(text.includes('"node:path"'), "node: 内建不打包");
  });

  it("产物里没有本地 .ts说明符残留", async () => {
    for (const [file, text] of await buildHost()) {
      assert.equal(
        text.search(LOCAL_TS_IMPORT),
        -1,
        `${path.basename(file)} 残留 ./x.ts 会让 Node 载入即抛错`,
      );
    }
  });

  it("内置模板表不在 host.js 里，改由 templates.data.mjs 按需 import", async () => {
    // 这条锁的是「按需」本身。整张精选表约 640 KB 源码，一旦被静态导入打回
    // host.js，宿主载入插件就替所有用户把内存占了——而它只有一个消费者，且客户端本来
    // 就是首次打开下拉才拉。所以两头都必须按需。
    const artifacts = await buildHost();
    const host = artifactText(artifacts, "host.js");
    const data = artifactText(artifacts, TEMPLATES_DATA);
    assert.ok(
      host.length < data.length,
      `host.js（${String(host.length)} 字符）应当明显小于模板数据产物（${String(data.length)} 字符）`,
    );
    // 宿主侧保留的只有「指向产物的 URL + import」这一步，不能出现表本身。
    // 压缩档会把实参之间的空格折掉、把普通字符串字面量的引号统一成最短形态
    // （实测 `new URL(\`templates.data.mjs\`,import.meta.url)`），所以判据按
    // 「引号类 + 允许空白」匹配，只锁相对定位这一事实本身。
    assert.match(
      host,
      /new URL\([`"']templates\.data\.mjs[`"']\s*,\s*import\.meta\.url\)/u,
      "host.js 必须保留对 templates.data.mjs 的相对定位（与 AGENTS_DIR 同一套定位理由）",
    );
    assert.ok(!host.includes("DEFAULT_TEMPLATES = ["), "模板表字面量不得回到 host.js");
    // 产物那侧则必须真的带着表，且是具名导出（宿主按形状取）。
    assert.ok(data.includes("DEFAULT_TEMPLATES"), "templates.data.mjs 必须导出 DEFAULT_TEMPLATES");
  });

  it("产物全部落在包根（与 host.ts 同目录）：AGENTS_DIR 与模板数据都与包同住", async () => {
    const artifacts = await buildHost();
    // ① host.js 仍是「运行时相对定位」，没有被构建成绝对路径字面量。
    const host = artifactText(artifacts, "host.js");
    assert.match(
      host,
      /\.join\(import\.meta\.dirname,\s*[`"']agents[`"']\)/u,
      "AGENTS_DIR 必须保持 import.meta.dirname 相对式（局部导入名可被 rolldown 重命名）",
    );
    // ② 每个产物的写到磁盘路径都在包根直下（不进 dist/）。这一条原本是对构建脚本源码做文本
    // 匹配，写法一改就失效；改成对 buildHost() 的返回值断言——要守的不变式没变，但不再
    // 依赖实现的写法长相。
    for (const file of artifacts.keys()) {
      assert.equal(
        path.dirname(file),
        PKG_ROOT,
        `产物 ${path.basename(file)} 必须落在包根：进 dist/ 会让 AGENTS_DIR / templates.data.mjs 静默失联`,
      );
    }
    // ③ 包根下确有 agents/ 目录，且两个产物都已写到磁盘 —— 三者同时成立才等价于
    //    「运行期 AGENTS_DIR === <pkg>/agents」且模板表可被 import。
    const landed = new Map(
      await Promise.all(
        ["agents", "host.js", TEMPLATES_DATA].map(
          async (name) => [name, await stat(path.join(PKG_ROOT, name))] as const,
        ),
      ),
    );
    assert.ok(landed.get("agents")?.isDirectory() === true, "agents/ 角色库存在");
    assert.ok(landed.get("host.js")?.isFile() === true, "host.js 已产出（npm run build）");
    assert.ok(
      landed.get(TEMPLATES_DATA)?.isFile() === true,
      "templates.data.mjs 已产出（npm run build）",
    );
  });
});

describe("单文件产物的输出守卫", () => {
  it("拒绝多个 chunk：单文件产物不能静默丢掉第二个", () => {
    const output = [
      outputItem("chunk", "host.js", { isEntry: true, code: CHUNK_CODE }),
      outputItem("chunk", "chunk-abc.js", { isEntry: false, code: CHUNK_CODE }),
    ];
    assert.throws(() => singleEntryChunk(output, "host.ts"), /2 项输出/u);
  });

  it("拒绝 asset：单文件产物没有写到磁盘 asset 的位置", () => {
    const output = [
      outputItem("chunk", "host.js", { isEntry: true, code: CHUNK_CODE }),
      outputItem("asset", "x.css"),
    ];
    assert.throws(() => singleEntryChunk(output, "host.ts"), /2 项输出/u);
  });

  it("拒绝非 entry 的单个 chunk", () => {
    const output = [outputItem("chunk", "chunk-abc.js", { isEntry: false, code: CHUNK_CODE })];
    assert.throws(() => singleEntryChunk(output, "host.ts"), /entry chunk/u);
  });

  it("接受唯一的 entry chunk", () => {
    const output = [outputItem("chunk", "host.js", { isEntry: true, code: CHUNK_CODE })];
    const chunk = singleEntryChunk(output, "host.ts");
    assert.equal(chunk.code, CHUNK_CODE);
  });
});

describe("读取方法基座的外部化（dsh-typert-protocol）", () => {
  it("remote 标记与服务基类保持裸说明符，不被复制进本包产物", async () => {
    const out = artifactText(await buildHost(), "host.js");
    assert.ok(
      /from\s*["']@deepseek-ai\/dsh-typert-protocol["']/u.test(out),
      "dsh-typert-protocol 必须外部化",
    );
    assert.ok(!/^class TypertRemoteService\b/mu.test(out), "产物不得内联 TypertRemoteService");
  });
});

describe("remote 方法的 wire 名不被 mangle 压掉", () => {
  it("带参方法的形参名保持原名（build-host.mjs 的 mangle.reserved 生效）", async () => {
    const out = artifactText(await buildHost(), "host.js");
    // Typert 在没有 strict 定义时按 `Function.prototype.toString` 读形参名当 wire 名；
    // reserved 漏一个名字，产物里它就是单字母，客户端按原名发、宿主按短名收，每次调用
    // 都被 `gateway/arguments-invalid` 拒绝，而构建与其余门禁全绿。无参方法没有 wire 名，
    // 不在本判据里。
    const expected: readonly (readonly [method: string, params: string])[] = [
      ["context", "request"],
      // 客户端 src/remote.ts 的 model descriptor 也写 request；两半必须同字。
      ["model", "request"],
      ["organize", "request"],
      ["importTemplates", "request"],
    ];
    for (const [method, params] of expected) {
      assert.ok(
        new RegExp(String.raw`\b${method}\(${params}\)`, "u").test(out),
        `${method} 的形参名应保持「${params}」，实际被压缩改写了`,
      );
    }
  });
});
