import path from "node:path";

import { parseAst } from "rolldown/parseAst";
import {
  gatesCli,
  markdownlintConfigPath,
  presetMarkdownlint,
  presetOxfmt,
  presetOxlint,
  presetSvglint,
  presetTsc,
} from "@jayyuen66/dsh-plugin-shared/tool/gates";

const repoRoot = path.resolve(import.meta.dirname, "..");
const GENERATED_TEMPLATES = "src/default-templates.generated.ts";

process.exitCode = await gatesCli({
  repoRoot,
  parseAst,
  // 构建入口：build-client.mjs 直接 import src/client-styles.ts（及它引用的图标常量）。
  entries: ["host.ts", "src/client-entry.ts", "build-client.mjs"],
  assemblyFiles: ["host.ts", "cordis.patch.yml"],
  orphanRoots: ["lib", "src"],
  docsInclude: ["README.md", "README.zh-CN.md", "docs"],
  testHelpers: ["test/client-freshness.ts", "test/schema-coverage.ts"],
  // 上游 vendored 的安全规则目录整份都在枚举危险样例（连接串、私钥方块）；它属于规则清单，
  // 不是本仓源码，按整文件夹具排除，避免把示例当成真凭据。
  fixtures: ["agents/security/security-senior-secops.md"],
  // `src/default-templates.generated.ts` 是生成器产物：正文是给用户看的提示词模板，
  // 里面会出现 CSS 片段（`#999` / `#fff`）与 issue 引用（`#1234`），但不是本仓产品样式。
  // 生成物不进颜色门，避免把提示词文本当硬编码色；`stripComments` 的注释状态机仍对它生效。
  colorFixtures: ["test", GENERATED_TEMPLATES],
  // 同一份生成物也会出现 `DROP TABLE` 这类提示词示例；只从 runtime-ddl 扫描面剔除，
  // 不放进全局 fixtures，否则 orphan / secrets / 类型逃逸也会一起失去它。
  runtimeDdlFixtures: [GENERATED_TEMPLATES],
  notApplicable: [],
  typecheckChecks: [
    presetTsc("tsconfig.json"),
    presetTsc("tsconfig.client.json"),
    presetTsc("src/tsconfig.json"),
    presetTsc("tsconfig.build-scripts.json"),
  ],
  lintChecks: [
    presetOxlint(),
    presetMarkdownlint(markdownlintConfigPath(), { exclude: ["agents/"] }),
    presetSvglint(),
  ],
  // 这两份是 `scripts/gen-defaults.mjs` 的产物，`.prettierignore` 明确把它们挡在格式门之外：
  // 磁盘形态由 `test/gen-defaults.test.ts` 的字节锁实证，格式化会当场让字节锁红。
  // 排除面必须在这里显式重复一遍——oxfmt 自己按 `.prettierignore` 少扫两个文件，
  // 引擎按「喂进去的个数 == 工具自报扫描数」交叉验证，不写就会把少扫判成无证据。
  formatChecks: [
    presetOxfmt({
      exclude: [GENERATED_TEMPLATES, "src/group-labels.generated.ts"],
    }),
  ],
  unchecked: [
    {
      pattern: ".gitattributes",
      checkedBy: "本引擎的摘要锁（.gates/baseline.json 的 unchecked 表）",
      reason: "十仓同形的 eol 属性声明，没有任何活跃第三方检查器能判语法；字节一变摘要锁即红",
    },
    {
      pattern: ".gitignore",
      checkedBy: "本引擎的摘要锁（.gates/baseline.json 的 unchecked 表）",
      reason:
        "git 的忽略语法没有严格校验器（git check-ignore 对非法行静默退 0、ignore 包静默接受）；字节一变摘要锁即红",
    },
    {
      pattern: ".npmrc",
      checkedBy: "根 pnpm run sync --check（逐仓核对 .npmrc 与真源逐字节一致）",
      reason: "根模板投影的生成物，不许手改；偏离真源由 sync --check 判红",
    },
    {
      pattern: "LICENSE",
      checkedBy: "package.json 的 license 字段（MIT）加本引擎的摘要锁",
      reason: "许可证正文是法律文本，没有检查器能判它对不对；只锁字节，防止被无声替换",
    },
    {
      pattern: "pnpm-lock.yaml",
      checkedBy: "lockfile 门（重跑 pnpm install --lockfile-only 并比对摘要）",
      reason: "oxfmt 内置忽略它，格式由 pnpm 自己决定；内容漂移由锁文件门判红",
    },
    {
      pattern: ".prettierignore",
      checkedBy: "各仓 fmt:check（oxfmt 以它为自己的忽略源）",
      reason: "忽略清单由格式化器直接消费，写错只表现为多扫或少扫，没有独立校验器",
    },
    {
      pattern: "agents/",
      checkedBy: "根 pnpm run vendored:check（与上游 MIT 产物逐字节比对）",
      reason: "上游 vendored 数据，AGENTS.md 明令不得手改；改只能整批重刷并核对计数",
    },
  ],
});
