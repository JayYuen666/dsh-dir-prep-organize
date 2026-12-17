# Changelog

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循
[语义化版本](https://semver.org/lang/zh-CN/)。最新版本在最上。这里的偏离是刻意的：版本标题
不写发布日期，各版发布时间以 npm registry 为准（`npm view <包名> time` 取得到）。

## 0.1.20

### rc.3 宿主线与工具链同步

本版跟随 dsh `0.3.0-rc.3` 宿主线，并同步共享 oxfmt 基线、fast-check 5 与 CI 安装探针。

#### Changed

- **宿主线前移到 `0.3.0-rc.3`。** `engines.dsh`、`@deepseek-ai/dsh-*` peer 与精确 devDependencies 统一到 `0.3.0-rc.3`，`@deepseek-ai/cordis` 4.2.1、`@deepseek-ai/cosmokit` 1.10.1、`@deepseek-ai/schemastery` 3.20.1；两份 README 的宿主窗口同步。
- **工具链与共享配置。** `oxfmt.config.ts` 改用 `@jayyuen66/dsh-plugin-shared/config/oxfmt`，统一显式 LF 与 Markdown/JSONC 忽略表；`fast-check` 升到 `5.0.0`，属性测试改为具名导入、`property` 与异步 `await fc.assert`；锁文件与 `.gates/baseline.json` 随根 catalog 重算。
- **CI tarball 探针改为 lockfile 哈希校验。** 仓根新增由根投影的 `probe-install.mjs`，workflow 先解析依赖说明符进 `package.json` 与锁，再由 `npm ci` 按 integrity 安装；探针脚本纳入 `tsconfig.build-scripts.json` 类型检查面。

## 0.1.19

### alpha.4 宿主适配

本版跟随 dsh `0.2.3-alpha.4` 宿主线，运行期行为不变。

### Added

- **门禁入口与三枚脚本。** `scripts/gates.mjs` 调 `gatesCli()`；`package.json` 增 `check:gates`（`node scripts/gates.mjs run --all`）、`check:close`（`run --close`，另跑 tests 与 lockfile）与 `check:report`（`run --report`，只报不阻塞），`check` 链改成两段式：`check:pre`（`run --pre`，16 道只要源码的门）排在 `build` 之前，所以带类型错误、lint 违规或格式差异的树不会先被打成产物；`check:post`（`run --post`，coverage 与 assembly-smoke）排在 `test` 之后——覆盖率门读的是 `test` 写出的 `coverage/coverage-summary.json`，排在它之前会把「产物旧于源码」判成红。`check:gates`（`run --all`）保留为一次跑全 18 道门的入口。
- **检查器表。** `typecheckChecks` 逐条 `presetTsc`（`tsconfig.json` / `tsconfig.client.json` / `src/tsconfig.json` / `tsconfig.build-scripts.json`）；`lintChecks` 为 `presetOxlint()` + `presetMarkdownlint(markdownlintConfigPath(), { exclude: ["agents/"] })` + `presetSvglint()`；`formatChecks` 为 `presetOxfmt()`，并把 `src/default-templates.generated.ts` 与 `src/group-labels.generated.ts` 显式排除。
- **两条 vendored 豁免。** `fixtures` 登记 `agents/security/security-senior-secops.md`——上游规则目录整份在枚举危险样例（连接串、私钥方块），那是规则清单不是本仓源码；`unchecked` 除五份通用条目外另登记 `.prettierignore` 与整棵 `agents/`（逐文件写 `checkedBy` 与 `reason`，前者由各仓 `fmt:check` 消费、后者由根 `vendored:check` 与上游逐字节比对）。
- **`.gates/baseline.json` 入库，装配证据改为运行时生成。** 前者是 13 道门的棘轮基线（`lint` 不落条目，四道报告门只报不阻塞；本仓逐门为 0）。装配冒烟的证据（真实宿主启动、探针 HTTP 200 且 JSON `ok` 为真、子进程存活）现在由 `node scripts/gates.mjs record --live` 现场取证写进 `.gates/assembly.json`，该路径已进 `.gitignore`、不再入库——证据证明的是「这台机器上的这一次」，提交进来只会让别人继承一份与自己产物无关的读数。CI 不跑这一段：它跑的是 `check:ci`（`check` 去掉末尾 `check:post`），装配证据由本机 `record --live` 现取现写。
- **`devDependencies` 增 `markdownlint-cli2` 与 `svglint`**（走根 catalog）。

### Changed

- **发布 workflow 与 CI 同口径。** `publish.yml` 的验证步从完整 `check` 改为 `check:ci` + `node scripts/gates.mjs run --only coverage`：干净检出没有 `.gates/assembly.json`，完整 `check` 会在 assembly-smoke 判「无证据」而挡住发布；覆盖率仍由 coverage 门在打包前把关。
- **Node.js 下限统一为 `>=24.22.3`。** `engines.node` 从 `^24.22.3 || >=26.13.1` 改为 `>=24.22.3`，两份 README 与生成物口径同步；宿主自身仍按自己的 `engines.node` 决定能否启动。
- **Markdown 首次进 lint 面，存量 1 条清零。** `THIRD_PARTY_NOTICES.md` 那条 MD040（围栏代码块没写字形）就地补上语言标记，`markdownlint-cli2` 与 oxlint、svglint 并列在 `lint` 门里。
- **类型逃逸逐处写理由。** 26 处 `as unknown as` 在同一行注释里补 `type-escape: <理由>`；`type-escapes` 门四类各自计数、各自只降不升，缺理由即红。
- **静默吞异常的豁免显式化。** 9 处 catch 补 `gates-allow: <理由>`，写明为什么这里不处置异常；被免掉的命中仍进 `facts`，不再无声放过。
- **用例体内的自报跳过全部改到配置层。** 三处 `skipIf` 从用例里消失：chmod 000 造不出来的目录用例搬到 `test/platform/posix/filesystem-permissions.test.ts`，路径字形用例搬到 `test/platform/posix-platform/import-path-posix.test.ts`，分别由 `vitest.config.ts` 的 `POSIX_PERMISSION_SUITE`（非 win32 且非 root）与 `POSIX_PLATFORM_SUITE`（只看平台，root 也跑）决定整份文件收不收集。报告里的 `skipped` 因此恒为 0。
- **格式门的排除面显式重复一遍。** 两份 `src/*.generated.ts` 由 `scripts/gen-defaults.mjs` 产出、磁盘形态由 `test/gen-defaults.test.ts` 字节锁实证，`.prettierignore` 已把它们挡在格式门外；但引擎按「喂进去的个数 == 工具自报扫描数」交叉验证，不在 `presetOxfmt` 里再写一遍就会把少扫判成无证据。
- **集成台架迁移到 alpha.4 的会话构造。** `SessionStore` 改为从 `@deepseek-ai/dsh-session-store` 值导入；原先的 `ctx.sessions.create(...)` 改为 `@deepseek-ai/dsh-agent-loop-testkit` 的 `createLiveSession` + `MemorySessionDataService`，`HostStack.session` 返回 `Promise<Session>`，两个调用点改为 `await`。
- **补齐台架依赖与文档窗口。** devDependencies 增加 `dsh-session-store`、`dsh-agent-loop-testkit`、`dsh-session-data`、`dsh-session-persistence`、`dsh-session-projection`；`engines.dsh`、peer 与开发钉版统一到 `0.2.3-alpha.4`，两份 README 同步。

#### Tests

- `typecheck` 与集成台架测试通过；`host.js` / `client.js` 与版本号同步。

本轮接入统一的仓库门禁体系。新增 `scripts/gates.mjs` 作为仓内唯一入口，类型检查、lint、格式、依赖环、密钥、静默跳过、静默吞异常、覆盖率、运行期 DDL、相对引用越界、I/O 容错、类型逃逸与装配冒烟统一交给 `@jayyuen66/dsh-plugin-shared/tool/gates` 的引擎，本仓只声明检查器表、豁免面与白名单。

### Docs

- **README 精简。** 删除与设置卡重复的字段清单、内部装配细节与重复的 shared 下限段落；目录（TOC）退役，章节按「它做什么 → 安装 → 验证 → 不提供什么 → 用法/边界 → 设置 → 数据与隐私 → 已知边界 → 开发」收敛。
- **安装段去重。** 删除 ESM 具名导出、`dependencies` 契约与 peer 清单的重复叙述，只保留发布下限、宿主窗口、随包文件与 `agents/` 来源。

## 0.1.18

shared 经 catalog 抬到 `^0.3.3`（两份 README 的 shared 下限同步）：设置卡自有的按钮与行分隔横线改用 shared 0.3.3 的样式令牌（`--dsu-line` / `--dsu-hover` / `--dsu-text-tertiary`），与卡片其余部分同源，深浅色主题下不再各取一套宿主别名；共享样式表仍由 shared 的客户端行注册，本仓只保留自己的尺寸与排布。开发工具链 catalog 与 CI 同步到当期现量（oxfmt 0.81.0 / oxlint 1.96.0 / vite 8.4.1，pnpm 12.25.1）。测试夹具补两处组件树外的 hook 调用豁免注释。角色库、默认配置与整理行为不变。

## 0.1.17

shared 经 catalog 抬到 `^0.3.1`：运行期入口收敛为 `./tool` / `./client`，本仓导入与 Remote 读取器（`parseOrThrow` / `remoteMounterOf`）迁到新入口；本地的 `clampInt`、`hasMethods`、工作目录形状守卫与 `markRemote` 副本删除，改由 shared 提供，host 构建经 `toolImportTransform` 拆分 `/tool`；client 仍按 `dsh.client.external` 外置 `/client`。宿主基线同步切到 `dsh 0.2.3-alpha.3`（devDependencies 全族精确钉 alpha.3）；客户端对 `ui-slots` / `ui-primitives` 的导入改走 `<包名>/client`（包根保留兼容，`ui-messages.ts` 的 `declare module` 同批改名）；`dsh.client.immediately` 改为 `false`，不再进启动预取层（bundle 随 Loader 条目到达）；`react` / `react-dom` 开发依赖抬到 `^19.3.1`，并以 optional peer 声明。devDependencies 补 `@deepseek-ai/dsh-fs-patch`、`@deepseek-ai/dsh-output-retention` 与 `@rolldown/plugin-transform-imports`（peer 同步）。设置卡的脏值判等改用 shared 的 `formValueEquals`（`null` / `undefined` / 缺键按同值处理）；「一键导入内置角色库」的范围收窄为顶层 + 一层子目录（两份 README 同步）。角色库、默认配置与整理行为不变。

发布面不再随包发 `types/` 声明：`exports["."]` 回到纯运行期映射，`files`、`check` 与 `prepack` 去掉声明链，`build-types.mjs`、`tsconfig.types.json` 与声明相关用例一并退役；README 的声明承诺与 peer 清单读法同步删除。插件是终端产物，宿主按包名载入 `host.js` / `client.js`，没有 TypeScript 消费方。

- 客户端的样式注入迁到 `meta.stylesheets`：构建期注册、宿主渲染前安装，客户端不再向 `document.head` 追加 `<style>`；导入内置库的忙碌态补 `ProgressBar`。两张 capability-map 配图重绘并对齐仓库的 SVG 无障碍契约。

## 0.1.16

宿主基线切到 `dsh 0.2.3-alpha.2`（Node `^24.22.3 || >=26.13.1`），shared 经 catalog 抬到 `^0.2.13`。设置卡随 shared v3 视觉层更新；客户端注册空输入框 placeholder；宿主侧改用会话的活动工作目录（live cwd 优先、非法活值回落），并移除 `@deepseek-ai/dsh-working-directory` 依赖。角色库、默认配置与路由不变。

## 0.1.15

宿主基线抬到 `0.2.2-rc.5`：devDependencies 全族精确钉 rc.5，`engines.dsh` 与 dsh 家族 peer 同一条窗口；dependabot 配置注释与集成台架的契约证据行（deepseek-harness @ dsh-v0.2.2-rc.5）同步。Typert 远端方法的程序化标记收编 shared `./lib/remote-marker`（与 session-rescue / ocr-review 的副本逐字同构）；`test/build-host.test.ts` 的 shared 子路径外置清单补 `lib/instance-lock` 与 `lib/remote-marker`。`src/remote.ts` 的 `RemoteHost` / `isMounter` 与 `src/client-entry.ts` 的 `within` 竞速骨架收编 shared（`./lib/typert-client` / `./lib/with-timeout`）。shared 经 catalog 抬到 `^0.2.12`——收编的三个子路径随 shared 0.2.12 发布，`pnpm-lock.yaml` 经 `pnpm install --lockfile-only` 重解到 registry 现量。

## 0.1.14

将 `@jayyuen66/dsh-plugin-shared` 抬到 `^0.2.10`，设置卡吸底保存条的旧固定 id 冲突与底色随 shared 修复。组合包补丁显式插入固定 id 的 shared 供应行（`dsh-plugin-shared`），并在 `dsh.client.external` 声明 `@jayyuen66/dsh-plugin-shared/client`——该组件必须保持开启，停用后设置卡失去供应、页面报 `missed the module table`（两份 README 已加提醒）。client bundle 相应把 shared 卡片字节改为外置并开启压缩，产物体积约减半。整理模板与默认配置不变。

## 0.1.13

market 热挂与 bundle 层双路径装载时第二份 `apply` 整份让路（此前第二遍会撞「同名服务已注册」把 fiber 打成 failed）；卡片样式改用 shared 的共享 `<style>`；shared 抬到 `^0.2.9`，输入框不再撑出容器、小节内补上纵向间距；宿主 peer 窗口抬到 `^0.2.2-rc.2`。默认模板与整理行为不变。

### Added

- **单实例锁**：`apply` 最前面用 shared 的 `claimInstance` 抢 `INSTANCE_LOCK_KEY = "@jayyuen66/dsh-dir-prep-organize/instance"`，抢不到就 `console.warn` 一行「本次装配让路，设置卡与工具由在册的那一份提供」并直接返回。成因是 dshmarket 运行期热装会在 `<profile>/.dsh-market/` 下造一棵它自己的 Include 子树（条目 id 形如 `mkt-<包>`），把同一份 `host.js` 再挂一次，而 profile 的 `dsh.profile.bundles` 那条行仍会被宿主按 patch 重新组装 ⇒ 同一进程里 `apply` 跑两遍，第二遍的 Typert Remote「构造即注册」撞「同名已注册」而抛。锁随在册那一份的 fiber 卸载自动释放。
- **`get` 与 `reflect` 的取法有讲究**：`get` 走 `isServiceGetter` 守卫（本包的 apply 契约是「上下文只给一半也不炸」，缺 `get` 面时按能力缺席放行）；`reflect` **整个传对象本身**、不另包一层 `{ provide }` —— 包出来的箭头恒是函数，会让「这台上下文根本没有注册口」伪装成「有注册口但 provide 抛错」，让路判据误判而把插件整个关掉。
- **回归测试 `test/routes.test.ts`** 新增「同一作用域第二次装配让路：不重复注册、不抛错」，判据落在 `warn` 恰好一次、`routes` / `configureCalls` / `disposers` 三者数量不变。

### Changed

- **`src/templates.ts` 的私有 `truncateCodePoints` 换成 shared 的 `lib/text` 里那一份**：按码点预算截断的语义不变（`String#slice` 数的是码元，会把 emoji 劈成半个），两处消费方（frontmatter 解析与 `sanitizeTemplateList`）现在共用同一份实现。`scripts/gen-defaults-lib.mjs` 仍带着同源镜像——它不能 import 运行期包。
- **`@deepseek-ai/dsh-output-retention` 进 devDependencies（`0.2.2-rc.2`，与其余 dsh 开发钉同版）**：shared 的 `lib/text` 顶层 import 了它，而本仓 `autoInstallPeers: false` 不会替 shared 装那枚 optional peer；CI 的 `--frozen-lockfile` 严格布局下解析不到，打包器把说明符当外置留在 `client.js` 里，宿主模块表给不出它（`UNRESOLVED_IMPORT` → `missed the module table`）。它只进构建期，不进 `dependencies` / `peerDependencies`，消费方不新增运行期依赖；`test/publish-manifest.test.ts` 的免检表登记它「本仓不直接按名引用、构建期解析 shared 顶层 import」这一事实。
- **卡片样式改用 shared 的 `ensureCardUiCss()`**：不再把 `CARD_UI_CSS` 整段拼进本仓自己的 `<style>` 标签，改为固定 id `dsh-card-ui-css` 的幂等注入 + 引用计数，本仓标签只留 `CARD_STYLES`。产物里因此同时留下 `style-tag.ts` 与它依赖的样式表（后者不能被 tree-shaking 去掉），实测 `client.js` 94,865 B（CI 严格布局口径；工作区软链布局下模块路径注释更短，本机读数为 94,781 B），比已发布的 0.1.12（93,396 B）多 1,469 B；`test/dist-size.test.ts` 的 `CLIENT_BUDGET_BYTES` 按实量上沿从 94,500 调到 97,000。
- **运行时依赖 shared 抬到 `^0.2.9`**；**宿主 peer 窗口 `^0.2.2-rc.1` → `^0.2.2-rc.2`**（十二枚 `@deepseek-ai/dsh*` peer 与整组 `dsh*` devDependency 一起抬），两份 README 的徽章跟着改。

### Fixed

- **输入控件撑出容器**（shared 侧）：`.dsu-input` 是 `width:100%` + 左右各 12px padding + 1px 边框，默认 `content-box` 让每个输入框比容器宽 26px；`.dsu-form` 整棵子树现在统一 `border-box`。`src/client-styles.ts` 里那条「行头三项为什么写成复合选择器」的注释同步改口径——原来说「`.dsu-input` 的 `width:100%` 在注入顺序上晚于本表」，实际原因是**同权重**，靠复合选择器稳压它。
- **小节内相邻元素间距为 0**（shared 侧）：`.dsu-form .dsu-section>*+*` 给 10px，`.dsu-sectionHint` 4px，`.dsu-field` 之间仍 0，`.dsu-savebar` 24px。

## 0.1.12

设置卡的下拉候选与说明浮层不再漂到浏览器最左边；shared 抬到 `^0.2.8`（含运行时几何自检），CI 的 action 钉版升到最新。默认模板与行为不变。

### Fixed

- **下拉候选与说明浮层被钉在视口左边缘**：`.dsu-menu` 与 `.dsu-tip` 的 `position-area: block-end span-inline-start` 选中的是「行内起始列 + 中间列」，而 `position: fixed` 下该区域的起始边是**视口左边缘**、不是触发器左边缘，再叠一条 `justify-self: start`，浮层就落在 `x=0`。改为 `block-end span-inline-end`——真实 Chromium（patchright headless，156.0.8078.4）实测：1440px 视口、触发器左边缘 860px，改前浮层左边缘 0，改后 860；触发器贴到右侧时 `flip-inline` 会改成右边缘对齐，贴到视口底部时 `flip-block` 翻到上方。
- **锚定没兑现时改回 JS 矩形定位**：`select.ts` 与 `field.ts` 的 `place()` 此前只要 `CSS.supports("position-area: block-end")` 为真就直接 `return`，方向性错误没有任何兜底。现在锚定后先量一次浮层矩形，用 shared 0.2.8 的 `anchorPlacementOff` 判它是否真贴在触发器上（行内起始边或结束边任一在 2px 容差内贴住，且块向落在触发器下方或上方），不通过才把 `position-area` 显式置 `none` 再写 `left` / `top`。顺序是承重的：实测同时留着 `position-area` 只写坐标时块向仍由锚定决定（浮层 `y` 落在 314 而不是 160），必须先关。回退是单向的——同一个浮层一旦走过 JS 路径，后续 `resize` 不再尝试锚定，避免两个定位源来回抢。
- **回归测试**：`test/card-ui.test.ts` 新增 `anchorPlacementOff` 的四种对齐形态（左边缘对齐、`flip-inline` 右对齐、`flip-block` 翻上方、两轴都不沾）与容差边界，以及三条锚定用例（浮层真贴住时不写 JS 坐标、被钉到视口左侧时改写坐标并关掉 `position-area`、回退过的浮层不再重试锚定）。

### Changed

- **运行时依赖 shared 抬到 `^0.2.8`**：`pnpm-workspace.yaml` 的 catalog 由根 `sync` 投影，`pnpm-lock.yaml` 随 `sync:lock` 重解；`client.js` 按新 shared 重建，内联的 `CARD_UI_CSS` 逐字节等于已装 shared 导出的那一份。0.2.8 新增的 `anchorPlacementOff` / `ANCHOR_PLACEMENT_TOLERANCE` 只被卡片内部使用，本包对外工具与 Remote 方法名单不变。
- **CI 的 action 钉版升到最新**：`github/codeql-action` 的 `init` / `analyze` / `upload-sarif` 由 `v4.39.1` 升到 `v4.39.3`（`33d7b85da1a04171e211befe2c739303b9a4c066`），`pnpm/action-setup` 由 `v6.1.0`（`ea17c68d…`）升到 `v6.1.1`（`73e46992…`）。钉版仍是 40 位 commit SHA + 版本注释，由根 `scripts/upgrade-actions.mjs` 现量比对上游 tag 后改写，`--check` 可复跑。

## 0.1.11

宿主开发基线抬到 `0.2.2-rc.2`，支持窗口收到 `^0.2.2-rc.1`；vendored 角色库与上游重新对齐。默认模板与行为不变。

### Changed

- **vendored 角色库刷新**：12 份角色文件从上游 `agency-agents-zh` 重新拷回（修正此前本地引入的行首多余空格），`gen:defaults` 重生成精选模板默认值；`vendored:check` 恢复 298/298 逐字节相同。精选模板条数（85）与 README 计数不变。
- **宿主开发基线抬到 `0.2.2-rc.2`**：`devDependencies` 整组 `@deepseek-ai/dsh-*` 抬到 `0.2.2-rc.2`，并补上 rc.2 新增的 `@deepseek-ai/dsh-error`（`dsh-llm` 的精确 peer，`autoInstallPeers: false` 下须显式声明）。
- **支持窗口收到 `^0.2.2-rc.1`**：`engines.dsh` 与 `@deepseek-ai/dsh*` peer 由 `^0.2.1-rc.5 || ^0.2.2-alpha.3` 改为 `^0.2.2-rc.1`（单条 0.2.2 线）；`@deepseek-ai/schemastery` peer 由 `^3.18.5 || ^3.18.6-alpha.1` 收到 `^3.19.0`。devDependencies 仍精确钉版。

## 0.1.10

修复 0.1.9 引入的 web 启动隐患：设置卡与 dock 条目的组件收回 `client.js` 内联，移除对 `@jayyuen66/dsh-plugin-shared/client` 的模块表外置与 `cordis.patch.yml` 里的 shared 供应行。对外工具与 Remote 方法名单不变，默认配置不变。

### Fixed

- **卡片组件内联进 `client.js`，产物自足**：0.1.9 把 `@jayyuen66/dsh-plugin-shared/client` 外置给宿主模块表，靠 `cordis.patch.yml` 插入的一条**不写 id** 的 shared 组件行把 shared 装载成供应方。这份供应链在 shared 只作为传递依赖装进 profile 时（`dsh plugin add` 的正常结果）没有保证——宿主侧可以既不报错也不把 shared 的 client 产物排进启动图，页面启动时 `require("@jayyuen66/dsh-plugin-shared/client")` 落进 `missed the module table`，整窗「应用无法启动或已意外停止」（dsh-ocr-review 仓 issue #2，宿主 0.2.2-rc.1 dsh desktop 实报）。`build-client.mjs` 的外置清单收回 react / zod 两族（宿主 `PLATFORM_MODULES` 供给，内联反而会产生第二份身份），卡片组件与工具函数全部内联；`package.json` 的 `dsh.bundle.client.external` 与 patch 里的 shared 供应行随之移除，`cordis.patch.yml` 回到只声明本包一行。`test/integration/client-bundle.test.ts` 的索取面断言改为恰好 react / zod 两枚，工厂替身对未知说明符的抛出把外置回流挡在装配层。

## 0.1.9

宿主开发基线抬到 `0.2.2-rc.1`，支持窗口从单条 `^0.2.1-rc.3` 改成两条宿主线的并集，`engines.node` 下限抬到 `>=24.9.0`；卡片组件改由 shared 的 `./client` 供。导入这条路径补上两条统一处理：越界回执的列举有界、允许根的形状统一处理。默认配置不变，需要留意的是 `engines.node` 抬高后 node 22 装不上本包，以及 cordis / cosmokit 的 peer 由确切版本改成范围后宿主装载门的差别。

### Changed

- **shared 抬到 0.2.4**：catalog、生成物与 lockfile 随之同步；shared 新增的普通依赖 `@deepseek-ai/dsh-fs-patch` 由 shared 自己安装，本包不重复声明。
- **宿主开发基线**：`devDependencies` 里整组 `@deepseek-ai/dsh-*` 包抬到 `0.2.2-rc.1`，`@deepseek-ai/cordis` 抬到 `4.1.0`，`@deepseek-ai/cosmokit` 抬到 `1.9.0`，`@deepseek-ai/schemastery` 抬到 `3.19.0`，cordis 插件组两枚抬到 `1.1.0`；根 catalog 与 overrides 的投影同步，`pnpm-lock.yaml` 随之重解。
- **支持窗口写成并集**：`engines.dsh` 与 `@deepseek-ai/dsh*` peer 由 `^0.2.1-rc.3` 改为 `^0.2.1-rc.5 || ^0.2.2-alpha.3`；`engines.node` 由 `>=22.12.0` 抬到 `>=24.9.0`（`0.2.2` 线宿主自己的下限，写低了等于承诺一个宿主不会启动的运行环境）。
- **cordis 与 cosmokit 的 peer 由确切版本改成范围**：`@deepseek-ai/cordis` 原为 `~4.0.5 || 4.0.6-alpha.1`、`@deepseek-ai/cosmokit` 原为只写版本号的 `1.8.7-alpha.1`，现分别写成 `^4.0.5 || ^4.0.6-alpha.2` 与 `^1.8.6 || ^1.8.7-alpha.2`。宿主对写成字面版本的 peer 做**确切版本**强校验并在不匹配时 `skipping profile bundle`——装得上、永远不生效，而 `--dump-config` 仍退 0，是这类失败最难查的形态；`@deepseek-ai/schemastery` 的 peer 同步放宽为 `^3.18.5 || ^3.18.6-alpha.1`，与两条宿主线各自的实装版本对齐。
- **卡片组件改由 shared 的 `./client` 供**：`src/client-entry.ts` 与 `src/remote.ts` 的运行期值导入迁到 `./client`，`package.json` 新增 `dsh.bundle.client.external`，`build-client.mjs` 的外置清单同步；`cordis.patch.yml` 因此插入一条**不写 id** 的 `@jayyuen66/dsh-plugin-shared` 组件行（写 id 会在插件页多出一个可关闭的组件，关掉后设置卡失去组件供应）。
- **CI 的 node 矩阵收敛**：`ci.yml` 的 `node: [22, 24]` 加 macOS 排除改为单格 `node: [24.9]`，`ci.yml` 与 `publish.yml` 的 `node-version` 由 `24` 改为 `24.9`，与 `engines.node` 同值。
- **发布预检按 catalog 的范围做法改判**：`publish.yml` 的依赖库可见性预检原先要求 catalog 里 shared 那条是**精确版本**，而伞根唯一来源按设计写的是范围（`^0.2.4`）——不符就拒发，等于让发布链与八仓的声明方式各说一套。现改为取**范围下限**那一版去查 registry：下限永远落在自己声明的范围里，与根侧 `sync --check` 比「该条范围的最低版本」的产物导出名单是同一做法。认不出的写法照旧拒发，`catalog:foo` 这类命名 catalog 仍然点名拒绝。

### Fixed

- **越界回执有界**（`host.ts`）：403 文本里的允许根最多列五处，其余折成 `…<条数>`。这条文本进会话日志与模型上下文，而允许根清单来自设置存储——手改过的 settings 或脏数据能把几百项拼进一条拒绝。省略数只用标点与数字表达，不引入未经 locale 的新词；`test/integration/filesystem.test.ts` 钉住截断形状。
- **允许根的形状归一**（`src/templates.ts`）：登记项先剥末尾分隔符再去重，`/a` 与 `/a/` 认作同一棵树、不再在卡上摆两行；剥完为空（POSIX 根 `/`）或只剩盘符（`C:`）时保留原值，因为后者在 win32 是「该盘当前目录」的相对形式而不是根。`~` 归入「非绝对路径」一档被丢弃——它靠 shell 展开，而 host 的 `path.resolve` 不展开它，留着等于登记一条指向不明的允许根。

### Docs

- **补齐 0.1.8 落下的一处文档**：frontmatter 行数上限当时已从 20 抬到 200（`src/templates.ts` 的 `FRONTMATTER_MAX_LINES`），两份 README 的 `unnamed` 计数说明仍写「前 20 行」，四处一并改到 200。
- **`importAllowRoots` 一行的语义**：补上「相对路径与 `~` 丢弃」与「末尾分隔符归一后去重」，与上面 Fixed 第二条的实现同值；dsh 徽章由 `^0.2.1-rc.3` 抬到 `^0.2.1-rc.5`，与 `engines.dsh` 首条同值。

## 0.1.8

一轮跨模块审查修复：模板导入判据与解析统一处理，客户端超时与写回时序修正，CI 与发布链同步加固。

### Changed

- **发布链加固**（`.github/workflows/publish.yml`）：拆 build/publish 两 job，`id-token: write` 只留 publish job；预检补本包版本占用检查与全部 `catalog:` 依赖可见性遍历；tarball 打包一次经 artifact 传递，发布前校验身份一致且无 `catalog:`/`workspace:` 残留，发布后轮询 registry 至可见（上限 5 分钟）。CI 侧 actionlint 改按文件豁免，codeql/scorecard/dependabot 同步统一处理。
- **依赖与元数据**：author 改对象形（name+url）；`@deepseek-ai/schemastery` peer 放宽为 `^3.18.6-alpha.1`；devDependencies 删孤儿 `@deepseek-ai/dsh-host-webserver`、新增 fast-check 4.10.2；catalog 的 shared 抬到 0.2.2。

### Fixed

- **模板导入**（`host.ts`）：导入失败的 promise 先清出缓存再重抛，读取方法 Retry 不再永远重放同一 rejection；单文件正文围栏未闭合按 `truncated` 记录不再让整次导入失败；多根命中按绝对路径长度降序逐个复判，cwd 内合法登记不再被判隐藏段越权；子目录加 `fs.contains` 复判，链接进根外的目录按 escaped 记录；`.md` 后缀大小写不敏感；导入允许根拒收相对路径并按 resolve 去重。
- **模板解析**（`src/templates.ts`）：emoji 按 Unicode 码点截断不再劈开代理对；frontmatter 上限 20→200 行、缩进子键不再当顶层键；空 id 合并处理；`sanitizeAllowRoots` 只收绝对路径（POSIX/盘符/UNC）。
- **客户端超时与写回**（`src/client-timeouts.ts`、`src/input-writeback.ts`、`src/client-entry.ts`）：fetch 超时先压 base 再加余量，配置顶格时客户端时限不再等于宿主时限；导入回执 count 坏值回落真实条数并追加 truncated 提示；保存往返期间用户的新输入不再被清洗结果覆盖；写回 commit 现判 sessionId/phase，组件卸载作废在途票据；润色超时抛本地化错误，英文界面不再见硬编码中文。

### Added

- **测试三层**：`test/e2e/product-load.e2e.test.ts`（rolldown 产物原生 import 装载加真宿主服务链全链）、`test/platform/paths.platform.test.ts`（跨平台路径形状）、`test/property/import-policy.property.test.ts`（fast-check 属性测试）。

## 0.1.7

这一版让润色跟随会话当前的模型选择，把模板写入改成宿主校验的光标插入，并把插件页展示收进包内。

### Changed

- **润色模型来源改为会话活线优先**：`organize` 先读活 Agent 的 `model.current()`，旧宿主回落 `agent.options`，
  两者都没有才用 `agentDefaultModel.currentSelection()`。
- **模板改为光标插入**：`captureInsertion()` + `insertText()` 由宿主按发起的选区核验，草稿里的引用块与附件
  不再被整稿替换抹平；输入框处于提交期时两个入口禁用，宿主拒绝插入时不回落 `setDraft`。
- **润色结果写回增加版本凭据**：新增 `src/input-writeback.ts`，按会话 id、草稿版本、输入动作对象的身份与
  `phase` 判定；请求期间继续输入、切换会话或进入提交期都会放弃写回，并提示「输入框内容已变化」。
- **设置卡改用 shared 的卡片骨架**：正文改为「角色库」小节，保存与撤销走统一 `SaveBar`，样式使用
  `CARD_UI_CSS` 与 `dsu-*` 控件类。
- **Remote 参数校验改用 zod strict codec**：新增 `zod` 运行期依赖，client 产物按宿主 `PLATFORM_MODULES`
  外部化；`THIRD_PARTY_NOTICES` 同步补声明。
- **宿主开发依赖抬到 `0.2.2-alpha.2`**：overrides 与 devDependencies 同值（catalog 段不含宿主包）；`engines.dsh` 与
  peer 的支持窗口为 `^0.2.1-rc.3`，宿主按 `includePrerelease` 判该窗口。
- **插件页展示元数据进包**：新增 `locale/en.json`、`locale/zh.json` 与 `docs/DETAIL.md`、`docs/DETAIL.zh.md`；
  `exports` 增加 `./locale/*.json`，`files` 收进 locale 与 docs。

### Fixed

- **请求在途时用户继续编辑，旧润色结果会覆盖新草稿**：写回改为读最新一帧并核对版本戳，过期结果不再落地。
- **模板插入会重建整份草稿**：改走输入框的插入接口后只插入文本，引用块与附件保持原样。
- **干净 npm 安装与宿主自带的 cordis 版本线冲突**：`@deepseek-ai/cordis` 的 optional peer 改为
  `~4.0.5 || 4.0.6-alpha.1`，既接受宿主当前要求的 `~4.0.5`，也接受编译所用的
  `4.0.6-alpha.1`；编译期精确钉版仍留在 `devDependencies`。

## 0.1.6

这一版统一处理客户端交互与错误文案，并把构建、CI 与伞工作区基线统一；模板数据与 85 条内置精选不变。

### Changed

- **宿主线抬到 `0.2.1-rc.3`**：`engines.dsh`、peer/dev 依赖、`pnpm-workspace.yaml` 的 overrides 与 README 徽标/正文同值；shared 下限随根唯一来源投影。
- **构建编排统一进 shared 的 `lib/build-*`**：host/client/types 构建脚本只剩薄配置层，产物仍落 `dist/`。
- **润色链路的错误文案跟随界面语言**：客户端自己产生的错误（目录上下文失败、读取模型失败、输入为空、回执不可解析）改走本地化消息键，宿主回执里的原文不翻译、作为 `{message}` 原样带出。
- **超时值的非法输入回落到默认值**：`NaN`、`0`、负数与小数不再被折算成 1 ms 或负数——那会让「配错」看起来像「配了一个很小的合法值」，实际是立刻超时。
- **编辑中的草稿与写入操作互斥**：模板行、导入面板与允许根面板在保存期间禁用；保存成功后只清本次真正写下的键。
- **Remote 读取方法按运行期形状校验**：`ok: true` 但缺 `value` 的应答不再被当成「成功但空」；`$mount` 失败不缓存，下一次读会重试。
- **样式补兜底与可访问性**：所有 `var()` 带回落值，错误态 hover 不被基础样式覆盖，补 `:focus-visible` 与 `prefers-reduced-motion`。

### Fixed

- **同一轮事件里的第二次点击会再发一次 LLM 请求**：`loading` 要等一次重渲染才生效，两道读状态的检查都拦不住；改为在 `await` 之前置同步在途标记。
- **新增模板行的正文会把占位提示写到磁盘**：占位改由 textarea 的 placeholder 承担，新行正文从空串开始。
- **角色文件的代码围栏没有结束标记时只导入半篇正文**：现在直接报错并点明起始行，不再静默截断。
- **恢复默认的二次确认文案写死 4 秒**：改为按实际确认窗口插值。

### Added

- 润色链路的本地化错误消息（中英各一套）。
- 集成/属性/端到端测试与覆盖率门禁；`actionlint` 配置与更严的 CI 判据。

## 0.1.5

### Changed

- **命名与文案统一**：「整理」改为「润色」，「提示词模板」改为「模板库」，「角色视角」改为「角色风格」；中英文案、`package.json` 描述与关键字、`cordis.patch.yml` 与两份 README 同步。
- **prompt 信任序**：目录摘要、最近若干轮与角色正文改由 `buildOrganizeUser` 放进 user 消息的 `<data>` 围栏，system 只拿会话 cwd；数据行里的围栏标记先替换成 `[fence-open]` / `[fence-close]`，避免草稿自己关掉围栏。
- **客户端竞态统一处理**：内置快照读取方法加世代号，`reset` 之后晚到的应答不再写回 store；「恢复默认」与「保存」共用 busy门禁；▾ 菜单项与主按钮同用 `loading || !canWrite`；超时下界夹到 1 ms。
- **Remote 读取方法**：`unwrap` 按运行期形状校验应答；`mount` 的 promise 失败后清缓存。
- **跨平台构建**：`.gitattributes` 钉 `eol=lf`；生成器用 `process.execPath` 跑 oxfmt 包内入口；构建产物改临时文件 + `rename`；核对产物里的 `BUNDLE_PKG` 与包名同源；补 `dist-size` 预算与 `.prettierignore` 第二份生成物。
- **CI 与发布**：新增三平台 × node 22/24 的 `ci.yml`、`codeql.yml`、`scorecard.yml` 与 `dependabot.yml`；`publish.yml` 改 OIDC 优先、静态 token 兜底，挂 `npm-publish` 环境、加 concurrency 与超时，action 钉 commit SHA。

### Fixed

- 内置快照 `reset` 之后可能被恢复前那次请求的旧快照覆盖。
- 「恢复默认」与「保存」并发时最后写入者赢，没有共同检查。
- 写不回草稿时，▾ 菜单要烧完整次 LLM 往返才在写回那步报错。
- `Math.trunc` 把 `(0,1)` 的配置值取整成 0，加完余量后可能变成 0 或负数，被当成「当场超时」。

## 0.1.4

### Changed

- **`DIR_PREP_NAMESPACE` 导出并成为错误文案与宿主注册的唯一来源**：写死两处会让「网关挂的是 A、报错说的是 B」这种漂移没有任何运行期信号。
- **双语 README 补 shared 版本下限**：profile 里更低的 overrides 会装到缺具名导出的副本，表现为「装得上、永远不生效」，而单仓 CI 看不到。

## 0.1.3

### Fixed

- **导入同 slug 碰撞时 id 改写进入死循环**（会同步阻塞宿主）：改为循环内自增后缀，并加回归用例。
- **允许根包含判据只按 `/` 拆段**：win32 上合法子路径一律判越界、`..\` 漏检；改用 `path.relative` + 双分隔符拆段。
- **client 读取方法的模块级全局不随卸载清理**：收进 `ctx.effect` disposer，按身份比较防误清。

### Changed

- **Typert 迁移收尾**：五条 `/_dsh/dir-prep/*` 端点改为官方 `dirPrepOrganize` Remote；HTTP handler、信任与 CSRF 检查、`guardBody` 与只为 body 上限存在的 `importBodyMaxBytes` 删除，webserver 集成测试一并删除。
- 删除 `peerDependencies.react`：宿主运行时是 18.x，devDependency 保留。
- 清理迁移遗留的 HTTP 契约文本、`invalidJsonBody` 死键、指错行的证据引用与失真计数。

## 0.1.2

### Fixed

- **目录导入的软链逃逸（P0，真磁盘复现）**：`escapesAllRoots` 原先只挂在单文件分支上，目录分支整批漏掉后端复判；cwd 里一条指向根外的软链就能把根外目录里的 `.md` 连同正文整批导入。两条分支现在统一在 `resolve` 之后先过这道门。
- **单文件导入没有字节上限**：`cwd/roles.md` 直接调 `fs.readText`，不看 `maxSnippetBytes`；现在按官方 `stat` 判大小，未知或超限即跳过并计入 `skipped.tooLarge`。
- **目录枚举逐个降级**：`fs.listDir` 在 `mapBounded` worker 里没有 try/catch，一个 `chmod 000` 的子目录就让整次导入归零；现在逐个降级并计入 `skipped.unreadable`。
- **导入回填按最新草稿合并**：`onImported` 闭包用点击那一刻的草稿，等待一整次网络往返期间用户改的行会被整份旧草稿覆盖；改为函数式更新。
- **fetch 超时夹到 2^31-1**：`organizeTimeoutMs + 5000` 越界时 V8 会静默夹成 1 ms，把「调大超时」反转成「立刻失败」；取值与夹位唯一来源挪到 `src/client-timeouts.ts`。
- **「恢复默认」纳入 busy 门禁**；「整理」按钮在 `setDraft` 不可用时禁用。

### Changed

- `@jayyuen66/dsh-plugin-shared` 从 `^0.1.4` 升到 `^0.1.5-rc`，带上三处信任校验的修复；验证不止比版本号：`npm pack` 拉下发布产物逐条比对行为。
- 新增集成层（真磁盘 + 真 FileSystem 抽象类）：上面三条 host 缺陷都是手搓桩测不出来的。

## 0.1.2-rc

### Changed

- **宿主包整体精确对齐到 `0.2.1-alpha.2`**；`@jayyuen66/dsh-plugin-shared` 升到 `^0.1.4`，工具链随 catalog 更新。
- **`servingNonLoopback` 改由 shared 的 `isNonLoopbackBindHost` 取**：宿主把 `Config.host` 收成任意本机接口 IP 字面量、通配地址在载入即拒，旧的 `=== "0.0.0.0"` 恒为 false，局域网请求整片吃 403 而本地门禁全绿。
- **peerDependencies 补齐声明产物点名却未认领的宿主包**，写成 optional；值导入的 `dsh-brand` 与 `schemastery` 保持必选。
- 升级带来的声明行号位移逐条对表修正。

## 0.1.1

### Added

- `THIRD_PARTY_NOTICES.md`：内置角色库来自上游 agency-agents-zh（MIT），照录版权与许可原文；`LICENSE` 末尾加指向。
- `types/` 声明产物随包发布；源码里的显式 `.ts` 后缀在声明阶段改写成 `.js`。
- `engines.node >=22.12`、bugs/homepage/sideEffects；发布流水线补 `--provenance` 与发布后可取性校验。

### Changed

- 内置精选模板表移出 `host.js`，独立为 `templates.data.mjs`，首次请求才 import；`host.js` 从数百 KB 降到几十 KB。
- 删除 `agents/integrations/`（面向外部工具的转换件，对 dsh 无作用）；已验证精选模板逐字节不变。
- 删除与 `prepack` 重复的 `prepare`；CI 三个 action 改钉 commit SHA。

### Fixed

- `check` 补上 `build:types`：此前校验的声明产物压根没被构建过。
- 发布清单检查覆盖入口、第三方声明、运行期产物、声明覆盖全部导出，以及不泄漏本机或包管理器内部路径。

## 0.1.0

首个发布版本。此前 1.0.0 与 0.6.x 已被 npm 永久记录，统一以 0.1.0 为首个发布号，依赖范围同步改为 `^0.1.0`；发布凭据改以 `NODE_AUTH_TOKEN` 注入 publish 那一步，token 形态校验保留且只读不写盘；lockfile 随依赖范围重解。
