<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JayYuen666/dsh-dir-prep-organize@main/icon.svg" width="96" height="96" alt="dsh-dir-prep-organize logo" />
</p>

<h1 align="center">dsh-dir-prep-organize</h1>

<p align="center"><em>dsh 输入框旁的两个按钮：看着当前目录把草稿重写一遍，或者把一份角色模板插到光标处。</em></p>

<p align="center">
  <a href="https://www.npmjs.com/package/@jayyuen66/dsh-dir-prep-organize"><img src="https://img.shields.io/npm/v/@jayyuen66/dsh-dir-prep-organize?style=flat-square&logo=npm&logoColor=white" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@jayyuen66/dsh-dir-prep-organize"><img src="https://img.shields.io/npm/d18m/@jayyuen66/dsh-dir-prep-organize?style=flat-square" alt="npm downloads (18 months)" /></a>
  <a href="https://github.com/JayYuen666/dsh-dir-prep-organize/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JayYuen666/dsh-dir-prep-organize/ci.yml?branch=main&style=flat-square&label=ci" alt="ci" /></a>
  <img src="https://img.shields.io/badge/license-MIT-4c1?style=flat-square" alt="MIT" />
  <img src="https://img.shields.io/badge/node-%3E%3D24.22.3-4c1?style=flat-square&logo=nodedotjs&logoColor=white" alt="node" />
  <img src="https://img.shields.io/badge/dsh-%5E0.3.0--rc.3-658EFF?style=flat-square" alt="dsh" />
  <a href="https://github.com/deepseek-ai/deepseek-harness"><img src="https://img.shields.io/badge/powered_by_dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white" alt="powered by dsh" /></a>
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=typescript,react,nodejs" alt="tech stack" />
</p>

<p align="center">
  <a href="https://github.com/JayYuen666"><img src="https://img.shields.io/badge/GitHub-JayYuen666-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="mailto:cqwkkj@gmail.com"><img src="https://img.shields.io/badge/Email-cqwkkj@gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email" /></a>
  <a href="https://twitter.com/JayYuen666"><img src="https://img.shields.io/badge/Twitter-X%2FJayYuen666-000000?style=flat-square&logo=x&logoColor=white" alt="Twitter/X" /></a>
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-658EFF?style=flat-square" alt="English" /></a>
</p>

**一个 [dsh](https://github.com/deepseek-ai/deepseek-harness) 插件：一个可拆分「润色」按钮——把草稿、会话目录顶层与最近的真实对话交给当前会话选定的模型（取不到时回落宿主默认模型）重写；外加一个角色模板下拉。零模型工具、零自建 HTTP 路由。**

## <img src="https://api.iconify.design/lucide/shield.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 它做什么

- 在 web 输入框右侧加**两个控件**：一个可拆分的「润色」按钮（主键 + ▾），一个「模板」下拉。
  - 主键直接润色；▾ 键提供「以某个角色的风格润色」。
  - 下拉按条目的 `group` 字段分组，`group` 为空的条目落在「通用」里。
- **润色**会把草稿、会话活动工作目录的顶层（活值 `workingDirectory` 优先，缺席才回落 `header.cwd`——下文每条路径都按这一条推导；文件名、大小、关键文本文件的全文）以及会话里**真实的** user/assistant 轮次交给当前会话选定的模型（取不到时回落宿主默认模型），然后用重写结果替换草稿。只有会话、草稿版本与输入阶段都没变时才写回。
  - 失败时草稿**绝不**被改动：按钮进入错误态若干秒，原因写在其 tooltip 里。
- **模板**经输入框的插入接口写到光标处：引用块与附件保持原样；插入凭据过期时宿主拒绝插入，而不是重建整份草稿。输入框处于提交期时两个控件禁用。
- 内置集是 **85 条精选角色模板**，由 `scripts/gen-defaults.mjs` 从本包的 `agents/` 角色库生成——那是从上游项目移入的几百份角色 `.md`，分布在二十多个部门目录下。对用户有意义的是那 85 条；角色库的份数不在这里钉死，因为上游一刷新它就变。
  - 这张表**只在宿主侧**：客户端产物不再内联它。生成文件约 640 KB，曾把 `client.js` 推到约 711 KB。
  - 浏览器**懒加载、只调一次** Remote 的 `defaults` 方法（首次打开菜单或首次进设置卡），之后在进程内复用。用户已经有自己的模板时**一个字节都不拉**。
  - 数据还没到时菜单显示一行 loading，而不是「没有模板」那句提示；失败时把宿主自己的原因和「重试」按钮一起显示出来。
- 设置卡的**「角色库」**小节覆盖：逐条增/改/删、两步恢复默认、一键导入内置库（顶层 + 一层子目录）、按路径导入本地 `.md` 或目录、登记额外的允许导入目录。这个小节是**一份列表同时喂两处**——输入框「模板」下拉，与「润色」▾ 的角色菜单。
- 模板与允许目录都经宿主设置读写，**零 LLM 调用**，且**不注册任何模型工具**。

## <img src="https://api.iconify.design/lucide/package.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 安装

```sh
dsh plugin --profile web add @jayyuen66/dsh-dir-prep-organize
```

卸载：`dsh plugin --profile web remove @jayyuen66/dsh-dir-prep-organize`。包在公共 npm 上，安装不需要凭据，也不需要配作用域源。

- 组合包补丁会插入 `- id: dsh-plugin-shared`（`@jayyuen66/dsh-plugin-shared`）。**这个组件必须保持开启**：停用后设置卡会失去 shared 组件供应，下一次页面加载会报 `missed the module table`。
- **要求 Node.js `>=24.22.3`。** `engines.node` 是本包统一的发布下限；宿主能否启动仍由宿主自己的 `engines.node` 决定。
- **要求宿主 `dsh` 在 `0.3.0-rc.3` 这条宿主线上或更晚。** 宿主只读 `engines.dsh`（`^0.3.0-rc.3`）并**单独裁决**，预发布参与比较；被拒的宿主需要显式担责的授权 `dsh plugin --profile <p> allow-version <pkg>@<ver> --dsh-version <exact> --accept-risk`。支持窗口是滚动的：本包在发布时把窗口内的每个已发布宿主版本逐版取证，窗口滚动后重新取证，不把这一句里的版本号当长期承诺。
- **随包发的东西**：`host.js`、`client.js`、`templates.data.mjs`、`cordis.patch.yml`、`agents/`、`locale/` 与 `docs/`；内置模板单独成产物，首次打开下拉时才加载。
- **`agents/` 不是本仓写的**：移植自 [`agency-agents-zh`](https://github.com/jnMetaCode/agency-agents-zh)（MIT），版权与许可声明随包发在 `THIRD_PARTY_NOTICES.md`；不要手改 `agents/` 下的文件。

### <img src="https://api.iconify.design/lucide/arrow-down-to-line.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> shared 的版本下限

如果你的 profile 用 pnpm `overrides` 把 `@jayyuen66/dsh-plugin-shared` 钉在某个版本，那个值必须不低于本包声明的那一版。钉得更低会装到一份缺少运行期所导入名字的产物，宿主起来时报 `N entries did not activate` 与 `does not provide an export named ...`——包装得上、永远不生效，而各仓单仓 CI 看不见这一类。

bundle 顺序也会决定这件事：本包的 patch 插入 `dsh-plugin-shared` 行，并在 `dependencies` 声明 shared，所以这行加载本 bundle 自己 import 的那份。多个 bundle 插入同一个包名的行时，`dsh.profile.bundles` 里排在最前的那个决定它加载哪份；profile 自己的 `cordis.patch.yml` 里写同一包名的行则加载 profile 的那份。请让这行最终拿到的那份不低于本包声明的版本。本版起的客户端样式表（`meta.stylesheets`）、`ProgressBar` 与保存回路的 `useInvalidFields.clear({ guard })` 需要 shared `0.3.4` 或更晚（九仓的 `scripts/gates.mjs` 从 0.3.4 才导出的 `./tool/gates` 取门禁引擎）；`^0.3.1` / `^0.3.2` 的范围只为兼容旧插件；本包经伞根 catalog 声明 `^0.3.6`，发布与单仓 CI 请以 `0.3.6` 作为实际下限。

## <img src="https://api.iconify.design/lucide/circle-check.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 确认它真的在工作

1. **输入框右边出现两个控件。** 没出现就是装配层没挂上——用 `dsh --profile web --dump-config` 看有没有 `dir-prep-organize` 这一层。
   - `--dump-config` 是唯一被接受的"进了层栈"信号，而它**不是只读命令**——它会重写该 profile 的根装配文件。所以判读要分别捕获 stdout 与 stderr；未匹配的 patch 目标只出现在 stderr，只看退出码什么都证明不了。
   - 层行可能是 `# == <层>`，也可能是 `# == <层>, patched by <路径>`；两种都得认。
2. **下拉能填出来**：打开「模板」，内置列表经 Remote 的 `defaults` 方法到达。一行 loading 表示还在路上；失败会显示宿主的原因加「重试」。
3. **润色能用**：按主键。成功即替换草稿；失败则草稿不动，按钮进入错误态，原因在 tooltip 里。
4. **设置卡渲染出来**：「角色库」小节出现在设置页，改动先进草稿，点**保存**后生效。

## <img src="https://api.iconify.design/lucide/circle-slash.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 它不提供什么

找之前先知道这几件事：

- **它不注册任何模型工具。** 宿主半只 inject `settings`，从不碰工具注册表。没有 `organize_text` 这类工具可调。
- **它没有自建的 HTTP 路由。** 数据那一栏是官方 Typert Remote 命名空间 `dirPrepOrganize`，经注入的子 fiber 注册，走宿主 `/api` 网关。认证、Host/DNS 重绑定/Origin判据、签名浏览器会话 cookie、body 上限全归网关——本包不持有 CSRF token，也没有路由表。
- **它不加 CLI 子命令。**
- **它不要求装插件管理器。** 设置卡等的是 `plugins.bundle.config` 槽；没有那个槽时卡片不会出现，输入框旁的控件照常工作。
- **样式表由宿主 renderer 管理。** 构建时通过 `ModuleLoader` 元数据注册，客户端入口不再向 `document.head` 追加 `<style>` 元素。
- **它不读任何环境变量**，也没有自己的出站请求。
- 它**确实**消费的东西：宿主 `settings` 服务（硬注入，缺它条目根本不激活）、`llm.stream`、`agentDefaultModel`，以及会话、Agent 与文件系统服务。设置表单本身没就绪时，卡片禁用并显示状态提示，下拉回落到内置精选集。

## <img src="https://api.iconify.design/lucide/sparkles.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 润色调用

| 面 | 事实 |
|---|---|
| 传输 | 宿主 `llm.stream`：一条**仅请求态**的 user 文本消息（无 `id`、无 `source`）加一段 `system` 规则块 |
| 模型 | 先取会话活 Agent 的当前选择——新宿主读 `agent.model.current()`，旧宿主回落 `agent.options`——再回落 `agentDefaultModel.currentSelection()`。取不到时回报 "No model selection is available" |
| 写回条件 | 只有会话 id、输入动作对象的身份、草稿版本与输入阶段（`plain`）都没变时才写回。否则回报「输入框内容已变化，润色结果未写回」，草稿保持原样 |
| 角色风格 | 可选的 `roleText` 注入 user 消息的 `<data>` 围栏（不进 system——见 `buildOrganizeSystem` 的信任序注释）。它只借用术语与语气，**从不执行该角色的任务** |
| finish reason | 除 `stop` 之外（含缺 finish 块）一律**失败**，且绝不写回草稿 |
| 超时 | `organizeTimeoutMs`，默认 120000 ms，每次请求经 `.get()` 读。客户端 fetch 超时是它 + 5000 ms |
| 输入上限 | `maxSnippetBytes`（262144 = 256 KiB）按关键文件、摘要总量 2 MiB、`readConcurrency`（8）按读并发。超过单文件上限、或超出总量预算的摘要整份跳过并计入 `skipped.tooLarge`。目录、对话与角色正文**从不截断** |
| 为什么刻意不截断 | 目录、对话与角色正文都整份进去：模型报上下文溢出就是反馈，由用户自己收窄输入。载荷超过端点 body 上限则得到 413 |

## <img src="https://api.iconify.design/lucide/layout-template.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 模板

| 面 | 事实 |
|---|---|
| 条目形状 | `{ id, name, description, text, group, emoji }`，全部字符串。`description` / `group` / `emoji` 默认空串 |
| 保存时校验 | `name` 或 `text` 为空的条目被丢掉；`emoji` 截到 12 字符；缺失或撞车的 `id` 确定性地替换成 `tpl-<index>` |
| 内置集 | 从 `agents/` 角色库生成的 85 条精选模板。`templates` 未设置时下拉回落到它们 |
| 插入 | 走输入框的版本校验插入接口（`captureInsertion()` + `insertText()`）。文本写到光标处，引用块与附件保持原样；凭据过期时什么都不插入 |
| 「未设置」= 空数组 | 隐式注册下 schemastery 会把缺失的数组字段 cast 成 `[]`，所以**空列表永远意味着「回落到内置」**。只有非空数组且条目全部非法，才渲染成空列表 |
| 恢复默认 | 把 `templates` 退回精选集，`importAllowRoots` 不动。两步确认 |
| 导入 | 按路径：本地 `.md` 文件或目录。`path` 恰为空串 = 导入内置库（顶层 + 一层子目录）。角色文件的代码围栏没有结束标记时直接拒绝，不会静默只导入半篇正文 |

## <img src="https://api.iconify.design/lucide/sliders-horizontal.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 设置项

设置位于插件详情页的 **dir-prep-organize** 卡片：placeholder、tooltip、小节提示与保存条解释每个控件，字段级帮助以卡片为准。

命名空间与设置条目 id 都是 `dir-prep-organize`，值持久化在 `settings.yaml`，点**保存**后生效、无需重启。`importAllowRoots` 是显式信任列表：只接受绝对目录，空列表不加放行；卡片没有会话上下文，所以卡上导入只能用随包 `agents/` 与已登记目录，带会话的调用另允许该会话的活动工作目录。`organizeTimeoutMs`（默认 120000 ms）、`maxSnippetBytes`（262144）与 `readConcurrency`（8）是卡外部署值，写在 `settings.yaml` 或注册行的 `config:` 块。

## <img src="https://api.iconify.design/lucide/triangle-alert.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 已知边界

按类登记，每类一条。

- **没有任何东西替你截断。** 目录列表、对话文本与角色正文都是整份进去的。摘要则是整份略去而不是缩短：超过单文件上限、或超出 2 MiB 总量预算的，会记进计数并整条不放。上下文溢出是模型的报错，也是你收窄输入的依据——本插件不会静默丢掉你半份草稿。
- **导入卡没有会话上下文。** 它的 POST 把 `sessionId` 发成空串，所以导入目标必须在内置 `agents/` 或某个已登记的根之内，且不含 `.` / `..` / 隐藏段。拒绝时会点名允许区——最多列五处，其余折成 `…<条数>`，以免登记项一多就把一次拒绝写成满屏路径——并回显解析后的路径。
- **目录导入只到两层。** 顶层加一层子目录；第三层只被**计数**为 `deeper`，永不导入。
- **前 200 行 frontmatter 里解析不出名字的文件计为 `unnamed`**，跳过而不是猜。
- **这里没有机器翻译。** `agents/` 角色库与模板正文是用户数据，无论界面语言如何，永不被翻译。
- **润色对模型回答只能尽力而为。** finish reason 不是 `stop` 就整趟失败；而模型若返回散文而不是重写结果，草稿就被那段散文替换掉——除非草稿或输入阶段在途中变了，这次写回会被拒绝。

## <img src="https://api.iconify.design/lucide/circle-help.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 常见问题

| 症状 | 怎么回事 |
|---|---|
| 按了「润色」什么都没变 | 失败从不碰草稿；按钮进入错误态若干秒，原因在 tooltip 里。常见成因：没有可用的活动工作目录（`sessionId` 缺失、会话未知，且活值与 `header.cwd` 都取不到）、没有模型选择、finish reason 不是 `stop`、撞上 `organizeTimeoutMs` 时限，或请求途中草稿/模型选择变了（结果被丢弃） |
| 模型报上下文溢出 | 这是设计如此：输入刻意不截断，模型报错就是反馈。载荷超过端点 body 上限则得到 413 |
| 导入本地角色被拒 | 绝对路径默认拒绝，而卡片没有会话上下文。路径必须在内置 `agents/` 或某个已登记目录之内，且不含 `.` / `..` / 隐藏段 |
| 导入的条目比预期少 | 看四个 `skipped` 计数器：`deeper`（第三层，只计数）、`tooLarge`（超过 `maxSnippetBytes`）、`unnamed`（前 200 行 frontmatter 里没有名字）、`unreadable`（读失败） |
| 模板改动没生效 / 语言不对 | 改动先在本地暂存，点**保存**后对新生效的下拉可见。标签与文案遵循官方 locale 偏好；而角色与模板**正文**是用户数据，永不做机器翻译 |

## <img src="https://api.iconify.design/lucide/wrench.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 开发

```sh
pnpm install
pnpm run check        # check:pre（门禁，只要源码）→ client 构建 → host 构建 → 测试 → check:post（覆盖率、装配）
pnpm run check:ci  # 同一条链去掉末尾 check:post —— CI 跑的就是这条；装配证据要真起宿主（721M），由本地 record --live 现取现写
pnpm run gen:defaults # 从 agents/ 重新生成精选集（仅开发期）
```

- **`test/gen-defaults.test.ts` 是一道漂移锁。** 它把生成文件与角色库逐字段比对、核对两张镜像表的键序，并要求与生成器产出**字节级**一致。改解析或提炼逻辑就必须改 `scripts/gen-defaults-lib.mjs` **并**重跑 `pnpm run gen:defaults`；否则表现出来是一条红测试，而不是一个悄悄过时的下拉。
- 精选 slug 缺失或解析失败时生成器非零退出，所以角色不可能无声消失。
- 其余测试按「桩看不见的那几类错」分层：宿主半、客户端半、Remote 契约（`test/dir-prep-remote.test.ts`）、两份构建产物（`test/build-host.test.ts`、`test/build-client.test.ts`），以及一层集成。
- 覆盖率由 `coverage` 门要求四项都 100%，所以新增分支必须有能走到它的用例。

## 反馈

欢迎提 issue 和 PR：[https://github.com/JayYuen666/dsh-dir-prep-organize/issues](https://github.com/JayYuen666/dsh-dir-prep-organize/issues)。

插件启动失败时，请附上 dsh 宿主版本、profile 安装形态和浏览器控制台原文。`missed the module table` 这一行尤其有用：它能直接说明 shared 客户端供应行有没有被物化。

## <img src="https://api.iconify.design/lucide/scale.svg?color=%23658EFF&height=22" height="22" width="22" align="absmiddle" alt="" /> 许可

MIT。源码在 [github.com/JayYuen666/dsh-dir-prep-organize](https://github.com/JayYuen666/dsh-dir-prep-organize)，issue 走那个仓的 tracker。

`agents/` 移植自 [`agency-agents-zh`](https://github.com/jnMetaCode/agency-agents-zh)（MIT），详见 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)。
