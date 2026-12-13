# DeepSeek Harness Monorepo 目录指南

2026-12-13 · 前端技术分享讲义

## 1. 一个仓库怎样组织多个产品

Monorepo 指多个应用、库和插件共享一个 Git 仓库。这里有两种关系需要分清。pnpm 通过工作区配置和每个包的 package.json 管理代码依赖。Cordis 根据应用配置和插件声明决定运行时加载哪些功能。一个包可以提供插件，也可以只导出普通函数。

例如 packages/client/ui-agreement-reminder 中，packages 是包目录，client 是能力分组，ui-agreement-reminder 才是包目录。导入时使用包清单里的名称。store 同样是工作区包，弹窗直接从它导入 createSnapshotStore。

依据 [pnpm-workspace.yaml](deepseek-harness/pnpm-workspace.yaml) 和 pnpm -r list --depth -1 --json，当前共 471 个项目，含根项目 1 个、apps 6 个、packages 437 个、vendor 18 个、native 6 个，以及 benchmarks、website、python/sdk-runtime 各 1 个。packages 有 56 组，其中 client 有 83 个包。

## 2. 仓库根目录

```text
deepseek-harness/
├── apps/
├── packages/
├── vendor/
├── native/
├── python/
├── website/
├── docs/
├── scripts/
├── benchmarks/
├── snapshots/
├── patches/
├── .github/
├── .agents/
└── .claude/
```

| 目录 | 主要用途 |
| --- | --- |
| [apps/](deepseek-harness/apps) | 应用入口与产品构建。Web、桌面端和 CLI 从这里接入共享能力。 |
| [packages/](deepseek-harness/packages) | 业务与基础设施源码。按能力分组，每个组内再划分工作区包。 |
| [vendor/](deepseek-harness/vendor) | 仓库维护的上游源码，包括 Cordis、加载器及即时通信适配器。 |
| [native/](deepseek-harness/native) | 系统原生扩展及各平台发布包。 |
| [python/](deepseek-harness/python) | Python SDK 与配套运行时。pnpm 纳入 sdk-runtime，Python SDK 位于 sdk。 |
| [website/](deepseek-harness/website) | VitePress 文档网站，含站点配置、静态资源和测试。 |
| [docs/](deepseek-harness/docs) | 项目文档。architecture.md 介绍架构，subsystems 解释机制，cookbook 提供案例，core-guidelines 记录开发规范。 |
| [scripts/](deepseek-harness/scripts) | 仓库级脚本，覆盖构建、依赖检查、文档校验、快照和发布。 |
| [benchmarks/](deepseek-harness/benchmarks) | 性能基准，覆盖长会话、浏览器交互、终端和流式重连等场景。 |
| [snapshots/](deepseek-harness/snapshots) | 会话驱动的预期结果，分为 acp、sdk、session 和 web。插件自己的交互测试通常放在包内 tests。 |
| [patches/](deepseek-harness/patches) | 依赖补丁，文件名标出依赖及目标版本。 |
| [.github/](deepseek-harness/.github) | GitHub 工作流、问题模板与评审分工。 |
| [.agents/](deepseek-harness/.agents) | 开发助手使用的技能与设计决策记录。 |
| [.claude/](deepseek-harness/.claude) | Claude 工具的技能入口。 |

### 根目录配置速查

| 文件 | 查什么 |
| --- | --- |
| [package.json](deepseek-harness/package.json) | 仓库脚本、包管理器版本和开发依赖 |
| [pnpm-workspace.yaml](deepseek-harness/pnpm-workspace.yaml) | 工作区匹配规则、依赖覆盖和安装策略 |
| [pnpm-lock.yaml](deepseek-harness/pnpm-lock.yaml) | 安装解析得到的版本与依赖关系 |
| [tsconfig.json](deepseek-harness/tsconfig.json) | TypeScript 项目引用入口，配合 tsconfig.host.json 和 tsconfig.client.json 查两端的编译范围 |
| [tsconfig.base.client.json](deepseek-harness/tsconfig.base.client.json) | 浏览器侧共享编译选项，另见 tsconfig.base.json 和 tsconfig.node.base.json |
| [tsdown.config.ts](deepseek-harness/tsdown.config.ts) | 仓库级构建配置，具体插件还可拥有包内配置 |
| [vitest.config.ts](deepseek-harness/vitest.config.ts) | 测试配置，Web、快照、端到端和性能场景另有 vitest.* 配置 |
| [Makefile](deepseek-harness/Makefile) | 常用任务入口 |
| [lefthook.yml](deepseek-harness/lefthook.yml) | Git 钩子 |
| [.oxlintrc.json](deepseek-harness/.oxlintrc.json) | 代码检查规则，格式化配置见 .prettierrc.json |
| [.gitlab-ci.yml](deepseek-harness/.gitlab-ci.yml) | GitLab CI 流程 |
| [README.zh.md](deepseek-harness/README.zh.md) | 项目介绍和使用说明 |
| [CONTRIBUTING.zh.md](deepseek-harness/CONTRIBUTING.zh.md) | 贡献流程与协作约定 |

## 3. apps 下的六个应用与工具

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [apps/cli](deepseek-harness/apps/cli/README.zh.md) | `@deepseek-ai/dsh` | dsh 命令入口，管理配置、插件和启动配置组合（profile）。 |
| [apps/desktop](deepseek-harness/apps/desktop/README.zh.md) | `@deepseek-ai/dsh-desktop` | Electron 桌面应用外壳。 |
| [apps/desktop-host](deepseek-harness/apps/desktop-host/package.json) | `@deepseek-ai/dsh-desktop-host` | 桌面应用使用的独立 Node 宿主进程。 |
| [apps/desktop-publisher](deepseek-harness/apps/desktop-publisher/README.zh.md) | `@deepseek-ai/dsh-desktop-publisher` | 桌面版发布元数据、分批发布和网站发布工具。 |
| [apps/plugin-market-generator](deepseek-harness/apps/plugin-market-generator/README.zh.md) | `@deepseek-ai/dsh-plugin-market-generator` | 根据 npm 包与 Git 仓库生成插件市场索引。 |
| [apps/web](deepseek-harness/apps/web/package.json) | `@deepseek-ai/dsh-web-frontend` | 浏览器应用入口和 Vite 构建，src/main.ts 创建 AppWebEntry。 |

## 4. 从页面追到插件

演示时先打开浏览器入口，再选中一个可见功能，沿着下表定位代码。表中按阅读顺序排列，插件注册和账号状态更新发生在不同时间。

| 源码位置 | 阅读问题 |
| --- | --- |
| [apps/web/src/main.ts](deepseek-harness/apps/web/src/main.ts) | 浏览器从哪里开始？入口找到 #root 并创建 AppWebEntry。 |
| [packages/client/web](deepseek-harness/packages/client/web) | AppWebEntry 来自哪里？这里负责浏览器外壳。 |
| [packages/bundle/web-app/cordis.patch.yml](deepseek-harness/packages/bundle/web-app/cordis.patch.yml) | Web 选择了哪些插件？搜索 ui-agreement-reminder，查看装配条目。 |
| [packages/client/modules](deepseek-harness/packages/client/modules) | 浏览器怎样加载 Client 模块？查看模块加载和依赖处理。 |
| [packages/client/ui-layout/src/client/AppFrame.tsx](deepseek-harness/packages/client/ui-layout/src/client/AppFrame.tsx) | 弹窗显示在哪里？搜索 renderSlot 和 shell.overlay，找到页面的全局浮层。 |
| [packages/client/ui-settings-account](deepseek-harness/packages/client/ui-settings-account) | 登录状态从哪里来？查找 accountUi 服务与 account-ui/change 事件。 |
| [packages/client/ui-agreement-reminder/src/client/index.ts](deepseek-harness/packages/client/ui-agreement-reminder/src/client/index.ts) | 何时弹出？插件记录进行中的登录 ID，观察到同一 ID 成功且凭据已保存时执行 open.set(true)。恢复已有登录时缺少这次进行中的记录。 |
| [packages/client/store](deepseek-harness/packages/client/store) | 谁保存开关？createSnapshotStore(false) 创建初始关闭的可订阅状态。 |
| [packages/client/ui-slots](deepseek-harness/packages/client/ui-slots) | 谁定义组件可接收的参数？查看 Slot 注册类型与 InjectFace。 |
| [packages/client/ui-renderer](deepseek-harness/packages/client/ui-renderer) | 谁将 hooks.open 绑定为组件可用的 useOpen？查看渲染器的订阅逻辑。 |
| [packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx](deepseek-harness/packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) | 谁绘制弹窗？组件将 useOpen 的结果交给 Modal，关闭时调用 dismiss。 |
| [packages/client/ui-primitives](deepseek-harness/packages/client/ui-primitives) | 公共的 Modal、Button 实现在哪里？从基础组件包继续查。 |

**现场演示**　先看刷新页面时的账号快照，再看一次新登录。两次都可能看到已保存凭据，区别在于当前页面是否观察过同一次登录的进行状态。由此可以解释为什么组件已经注册却仍然隐藏。

### 一个 UI 包内部怎么读

| 包内路径 | 职责 |
| --- | --- |
| [package.json](deepseek-harness/packages/client/ui-agreement-reminder/package.json) | 包名、依赖、导出和 Client 模块声明 |
| [src/index.ts](deepseek-harness/packages/client/ui-agreement-reminder/src/index.ts) | Host 入口 |
| [src/client/index.ts](deepseek-harness/packages/client/ui-agreement-reminder/src/client/index.ts) | Client 插件入口，声明服务依赖、订阅事件、注册组件 |
| [src/client/AgreementReminder.tsx](deepseek-harness/packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) | React 组件和交互回调 |
| [src/client/AgreementReminder.module.css](deepseek-harness/packages/client/ui-agreement-reminder/src/client/AgreementReminder.module.css) | 组件样式 |
| [src/client/locales.ts](deepseek-harness/packages/client/ui-agreement-reminder/src/client/locales.ts) | 多语言文案 |
| [src/css-modules.d.ts](deepseek-harness/packages/client/ui-agreement-reminder/src/css-modules.d.ts) | 样式模块的类型声明 |
| [tsconfig.json](deepseek-harness/packages/client/ui-agreement-reminder/tsconfig.json) | 包内 TypeScript 配置 |
| [tsdown.config.ts](deepseek-harness/packages/client/ui-agreement-reminder/tsdown.config.ts) | 插件构建配置 |
| [tests/agreement-reminder.client.spec.tsx](deepseek-harness/packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx) | 浏览器侧行为测试 |

继续阅读 [协议弹窗实现步骤](deepseek-harness/docs/cookbook/implementing-agreement-reminder.zh.md)、[Web Client 架构](deepseek-harness/docs/subsystems/web-client.zh.md)。

## 5. packages 全部分组

点击分组查阅组内说明。后面的包索引按工作区清单生成，优先展示 client，其他分组按字母排列。

| 分组 | 包数 | 职责 |
| --- | --- | --- |
| [account](deepseek-harness/packages/account/README.zh.md) | 2 | DeepSeek 账号登录与仅限 Host 的请求凭据 |
| [acp](deepseek-harness/packages/acp/README.zh.md) | 1 | 仅面向自动化的 ACP（Agent Client Protocol）服务器 |
| [api](deepseek-harness/packages/api/README.zh.md) | 9 | Remote BFF 装配与 Typert RPC 网关 |
| [attachment](deepseek-harness/packages/attachment/README.zh.md) | 2 | 持久附件标识、校验、本地内容寻址存储 |
| [boot](deepseek-harness/packages/boot/README.zh.md) | 7 | 共享的 app bin 启动粘合层 |
| [browser-use](deepseek-harness/packages/browser-use/README.zh.md) | 1 | 按名称独占注册浏览器提供方 |
| [bundle](deepseek-harness/packages/bundle/README.zh.md) | 6 | 可安装的 `dsh --profile` 补丁层 |
| [client](deepseek-harness/packages/client/README.zh.md) | 83 | web GUI 浏览器半侧：shell、协议层、对象服务、slot、`ui-*` 插件 |
| [compaction](deepseek-harness/packages/compaction/README.zh.md) | 5 | 压缩（compaction）能力系列：Service Definition + 基础提供方 + 命令 Consumer |
| [computer-use](deepseek-harness/packages/computer-use/README.zh.md) | 1 | 按名称独占注册桌面提供方 |
| [connector](deepseek-harness/packages/connector/README.zh.md) | 9 | 通过现有能力接入第三方服务的插件 |
| [context](deepseek-harness/packages/context/README.zh.md) | 7 | 模型可见请求上下文：workspace 指令、时间上下文、引用 |
| [core](deepseek-harness/packages/core/README.zh.md) | 12 | 产品 API 主干：会话、提示词、工具、agent 服务与具体循环 |
| [credentials](deepseek-harness/packages/credentials/README.zh.md) | 3 | 凭据引用与凭据记录 seam + 环境变量优先于 `.env` 的提供方 + 需要向人询问的授权流程 |
| [deliverables](deepseek-harness/packages/deliverables/README.zh.md) | 3 | 轮次交付物：显式文件交付与记录的工作区改动 |
| [document](deepseek-harness/packages/document/README.zh.md) | 2 | 共享宿主 Office 渲染、转换与重算、Office 工具与 Kit 引擎解析 |
| [experimental](deepseek-harness/packages/experimental/README.zh.md) | 87 | 仍在评估中的能力；状态与支持策略 |
| [extensions](deepseek-harness/packages/extensions/README.zh.md) | 6 | agent 运行时自修改：实时插件／服务检查与模型所写挂载／卸载 |
| [feedback](deepseek-harness/packages/feedback/README.zh.md) | 2 | 人类反馈的采集与命令 |
| [fs](deepseek-harness/packages/fs/README.zh.md) | 9 | 文件系统能力系列：seam、本地实现、面向模型的文件工具、发现工具 |
| [goal](deepseek-harness/packages/goal/README.zh.md) | 4 | 同会话 goal 的持久化与生命周期 |
| [guard](deepseek-harness/packages/guard/README.zh.md) | 2 | 循环卫生守卫：建议性重复调用提醒 + `tools/execute` 截止时间强制执行器 |
| [host](deepseek-harness/packages/host/README.zh.md) | 11 | Web GUI 宿主服务、目录选择、应用启动、插件清单和产品遥测 |
| [identity](deepseek-harness/packages/identity/README.zh.md) | 1 | 共享匿名身份 |
| [interaction](deepseek-harness/packages/interaction/README.zh.md) | 6 | 人机协作平面：批准／交互 seam、权限预设、命令、询问用户的工具 |
| [jobs](deepseek-harness/packages/jobs/README.zh.md) | 3 | 通用后台任务运行时和面向模型的作业控制工具 |
| [llm](deepseek-harness/packages/llm/README.zh.md) | 9 | LLM（大语言模型）能力系列：抽象服务 + 提供方适配器 |
| [lsp](deepseek-harness/packages/lsp/README.zh.md) | 3 | LSP 能力系列：seam、通用 stdio 提供方和 `lsp` 工具 |
| [mcp](deepseek-harness/packages/mcp/README.zh.md) | 4 | 将外部 Model Context Protocol 服务器的工具接入为原生工具 |
| [plan](deepseek-harness/packages/plan/README.zh.md) | 1 | Plan 协作状态，提供直接进入命令与经评审的退出 |
| [preset](deepseek-harness/packages/preset/README.zh.md) | 3 | 由 preset `cordis.yml` 按会话组装 agent |
| [ptc-runtime](deepseek-harness/packages/ptc-runtime/README.zh.md) | 2 | PTC 执行能力族：Service Definition + 沙箱 Node 提供方 + PTC mode Consumer |
| [sandbox](deepseek-harness/packages/sandbox/README.zh.md) | 4 | 进程限制 seam；bwrap、Landlock、Seatbelt 后端 |
| [schedule](deepseek-harness/packages/schedule/README.zh.md) | 2 | Host 拥有的定时后续操作 |
| [sdk](deepseek-harness/packages/sdk/README.zh.md) | 3 | 进程外 SDK：JSON-RPC 协议与 TypeScript 客户端／服务器 |
| [session-query](deepseek-harness/packages/session-query/README.zh.md) | 4 | 会话检索系列：逻辑语料库、有界读取、血缘、语义过滤、SQLite 全文搜索 |
| [session](deepseek-harness/packages/session/README.zh.md) | 24 | 持久会话数据平面：持久化 seam + 后端、投影 seam、基于日志的标题、会话上报 |
| [settings](deepseek-harness/packages/settings/README.zh.md) | 1 | 用户设置 seam + 基于文件的提供方 |
| [shared-texture](deepseek-harness/packages/shared-texture/README.zh.md) | 1 | 抽象的 Host 共享纹理服务、Client 桥接插件及渲染器桥接类型 |
| [shell](deepseek-harness/packages/shell/README.zh.md) | 10 | Bash 能力系列：执行器 seam、本地实现、面向模型的工具 |
| [skill](deepseek-harness/packages/skill/README.zh.md) | 5 | skill（技能）能力系列：提供方注册表、本地提供方、面向模型的目录／loader |
| [spill](deepseek-harness/packages/spill/README.zh.md) | 3 | spill 能力系列：存储 seam、本地实现、工具结果 spill 策略 |
| [ssh](deepseek-harness/packages/ssh/README.zh.md) | 5 | POSIX 远端连接及配套文件系统、子进程与沙箱提供方 |
| [storage](deepseek-harness/packages/storage/README.zh.md) | 4 | 非会话存储中枢 + 后端 + 领域形式 |
| [subagent](deepseek-harness/packages/subagent/README.zh.md) | 9 | subagent 能力系列：提供方注册表约定和面向模型的委托工具 |
| [subprocess](deepseek-harness/packages/subprocess/README.zh.md) | 3 | 子进程能力系列：Service Definition + 本地进程树提供方 |
| [team](deepseek-harness/packages/team/README.zh.md) | 2 | Team 协调：共享任务板与面向模型的任务工具 |
| [telemetry](deepseek-harness/packages/telemetry/README.zh.md) | 1 | 共享 Cordis OTel 上报通道 |
| [terminal](deepseek-harness/packages/terminal/README.zh.md) | 2 | 持久 PTY 服务：限定所有者范围的会话与本地 shell 后端 |
| [test-support](deepseek-harness/packages/test-support/README.zh.md) | 8 | 测试基础设施（testkit、回放、Loader 冒烟测试） |
| [todo](deepseek-harness/packages/todo/README.zh.md) | 1 | 面向模型的 `todo_write` 工具与可选的过时列表更新提醒 |
| [typert](deepseek-harness/packages/typert/README.zh.md) | 4 | 类型图生成、产物加载与运行时注册表 |
| [util](deepseek-harness/packages/util/README.zh.md) | 26 | 组间共享的低层工具与纯数据包列表（`Branded<B>`、home／路径辅助函数、超时、留存、官方组合包列表） |
| [web](deepseek-harness/packages/web/README.zh.md) | 5 | Web 能力系列：seam、搜索／获取提供方、面向模型的 Web 工具 |
| [workflow](deepseek-harness/packages/workflow/README.zh.md) | 3 | 工作流 seam、PTC 进程引擎、面向模型的 `workflow` 工具 |
| [workspace](deepseek-harness/packages/workspace/README.zh.md) | 1 | Workspace 实体 |

## 6. 工作区包索引

路径均以仓库根目录为起点。点击路径打开中文说明或 package.json。包名来自清单，用途优先取自各包中文简介。讲义与 deepseek-harness 目录放在同一层时可使用相对链接。

### packages/client（83）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/client/config](deepseek-harness/packages/client/config/README.zh.md) | `@deepseek-ai/dsh-client-config` | 浏览器同步插件配置的类型 |
| [packages/client/connection](deepseek-harness/packages/client/connection/README.zh.md) | `@deepseek-ai/dsh-client-connection` | Web GUI 的浏览器与 Host 之间的协议层：Remote RPC、带重连的事件流投递、精确 Fetch 路由、/api HTTP 桥与浏览器信任栅栏。 |
| [packages/client/file-upload](deepseek-harness/packages/client/file-upload/README.zh.md) | `@deepseek-ai/dsh-client-file-upload` | 按 Session 寻址上传浏览器文件，提供流式接收、进度、取消和供后续 prompt 使用的暂存凭证。 |
| [packages/client/hmr](deepseek-harness/packages/client/hmr/README.zh.md) | `@deepseek-ai/dsh-client-hmr` | Web 客户端插件的动态图同步与开发时 bundle 重载。 |
| [packages/client/locale](deepseek-harness/packages/client/locale/README.zh.md) | `@deepseek-ai/dsh-client-locale` | 面向用户与插件作者的 web GUI 本地化说明：语言偏好、浏览器派生回退、类型化命名空间字典与框架翻译席位。 |
| [packages/client/modules](deepseek-harness/packages/client/modules/README.zh.md) | `@deepseek-ai/dsh-client-modules` | 面向用户与维护者的 web GUI 客户端模块系统说明：宿主侧组合启动图并提供插件 bundle，浏览器侧按需加载，用于组合或排查客户端插件。 |
| [packages/client/product-analytics](deepseek-harness/packages/client/product-analytics/README.zh.md) | `@deepseek-ai/dsh-client-product-analytics` | 配置桌面端产品埋点、身份字段和事件时机，不采集 Web 使用情况。 |
| [packages/client/remote-connection](deepseek-harness/packages/client/remote-connection/README.zh.md) | `@deepseek-ai/dsh-client-remote-connection` | 二维码登录、私密登录链接和 owner 审批的浏览器配对。 |
| [packages/client/resources](deepseek-harness/packages/client/resources/README.zh.md) | `@deepseek-ai/dsh-client-resources` | 客户端资源模型：按协议注册的提供方把 URL 地址解析为实时值，任何 slot 组件都通过 useResource 标准钩子读取。 |
| [packages/client/script-realm](deepseek-harness/packages/client/script-realm/README.zh.md) | `@deepseek-ai/dsh-client-script-realm` | 注册可选脚本环境提供方，并创建由调用者持有的 Realm 实例。 |
| [packages/client/script-realm-iframe](deepseek-harness/packages/client/script-realm-iframe/README.zh.md) | `@deepseek-ai/dsh-client-script-realm-iframe` | 通过 Realm 注册表提供可选的同源 iframe 脚本环境。 |
| [packages/client/shortcuts](deepseek-harness/packages/client/shortcuts/README.zh.md) | `@deepseek-ai/dsh-client-shortcuts` | 为每台设备自定义应用键盘命令 |
| [packages/client/store](deepseek-harness/packages/client/store/README.zh.md) | `@deepseek-ai/dsh-client-store` | 具有显式快照、订阅与生命周期所有权的浏览器可观察状态存储。 |
| [packages/client/ui-account-notifications](deepseek-harness/packages/client/ui-account-notifications/README.zh.md) | `@deepseek-ai/dsh-client-ui-account-notifications` | 展示账号通知并刷新本地化内容。 |
| [packages/client/ui-action-cards](deepseek-harness/packages/client/ui-action-cards/README.zh.md) | `@deepseek-ai/dsh-client-ui-action-cards` | 可选操作卡片的浏览器端：已完成回答下方的卡片框架、供各卡片种类包填入的正文注册表，以及隐藏提供卡片的 action-card 代码块的层。 |
| [packages/client/ui-agent-preset](deepseek-harness/packages/client/ui-agent-preset/README.zh.md) | `@deepseek-ai/dsh-client-ui-agent-preset` | 在 Web 中选择 Agent preset 和新任务默认值，查看各模式的说明与声明的配置。创建与修改引导至创造模式。 |
| [packages/client/ui-agent-team](deepseek-harness/packages/client/ui-agent-team/README.zh.md) | `@deepseek-ai/dsh-client-ui-agent-team` | 在 Web 会话面板的「共享任务」分栏中查看共享任务板。 |
| [packages/client/ui-agreement-reminder](deepseek-harness/packages/client/ui-agreement-reminder/README.zh.md) | `@deepseek-ai/dsh-client-ui-agreement-reminder` | 登录后可从提醒弹窗打开 DeepSeek 用户协议。 |
| [packages/client/ui-approval](deepseek-harness/packages/client/ui-approval/README.zh.md) | `@deepseek-ai/dsh-client-ui-approval` | 通过作用域交互路径响应 Host 权限请求的浏览器批准界面。 |
| [packages/client/ui-attachment](deepseek-harness/packages/client/ui-attachment/README.zh.md) | `@deepseek-ai/dsh-client-ui-attachment` | 对话 UI 的附件呈现：混合草稿附件栏、文档拖放目标、历史图片画廊与原图灯箱；供 Web 附件体验的用户与维护者阅读。 |
| [packages/client/ui-brand-official](deepseek-harness/packages/client/ui-brand-official/README.zh.md) | `@deepseek-ai/dsh-client-ui-brand-official` | 官方侧栏品牌与默认首页点击浮出的像素鲸鱼。 |
| [packages/client/ui-chat](deepseek-harness/packages/client/ui-chat/README.zh.md) | `@deepseek-ai/dsh-client-ui-chat` | 渲染会话对话节点、历史图片、操作、本地化和滚动状态的浏览器 Chat target。 |
| [packages/client/ui-commands](deepseek-harness/packages/client/ui-commands/README.zh.md) | `@deepseek-ai/dsh-client-ui-commands` | Web GUI 的客户端命令 API：/ 命令 source、三类派发、会话级命令目录，以及面向业务包的 popupSelect 与 action 注册；供斜杠命令的用户与维护者阅读。 |
| [packages/client/ui-connector-account](deepseek-harness/packages/client/ui-connector-account/README.zh.md) | `@deepseek-ai/dsh-client-ui-connector-account` | 通过 `ctx.connectorAccounts` 在 Host 上注册连接器插件的账号，并经由一个 `connectorAccounts` Remote 在插件页显示其区块、标题旁标签、开启引导、确认和提示，文案来自注册方自己的文本和本包的共用文案。 |
| [packages/client/ui-context-menu](deepseek-harness/packages/client/ui-context-menu/README.zh.md) | `@deepseek-ai/dsh-client-ui-context-menu` | 无需导入 React 组件即可向右键菜单添加操作 |
| [packages/client/ui-conversation](deepseek-harness/packages/client/ui-conversation/README.zh.md) | `@deepseek-ai/dsh-client-ui-conversation` | Target-neutral 对话装配与浏览器 shell：事件和视图注册表、逐会话 binding、输入状态、slot 与临时 composer takeover。 |
| [packages/client/ui-creation-recommendations](deepseek-harness/packages/client/ui-creation-recommendations/README.zh.md) | `@deepseek-ai/dsh-client-ui-creation-recommendations` | 在完整回答末尾显示支持位置选择、撤销和恢复的创建卡片。 |
| [packages/client/ui-deliverables](deepseek-harness/packages/client/ui-deliverables/README.zh.md) | `@deepseek-ai/dsh-client-ui-deliverables` | Web GUI 的改动文件、交付文件与可点击文件引用：已完成轮次末尾的改动文件卡片与交付文件卡片、逐个对比改动文件的 review tab，以及收尾正文中的行内代码链接；供产出物体验的用户与维护者阅读。 |
| [packages/client/ui-directory-picker-browse](deepseek-harness/packages/client/ui-directory-picker-browse/README.zh.md) | `@deepseek-ai/dsh-client-ui-directory-picker-browse` | 应用内目录浏览表面：directory.browser.web Component Factory 的提供者，即工作区目录流程使用的 Miller 分栏「选择工作区目录」对话框。 |
| [packages/client/ui-directory-picker-native](deepseek-harness/packages/client/ui-directory-picker-native/README.zh.md) | `@deepseek-ai/dsh-client-ui-directory-picker-native` | 原生目录选择表面：directory.browser.native Component Factory 的提供者，即工作区目录流程中驱动本地 Desktop 或 Host 操作系统选择器的无渲染组件。 |
| [packages/client/ui-dockkit](deepseek-harness/packages/client/ui-dockkit/README.zh.md) | `@deepseek-ai/dsh-client-ui-dockkit` | dsh Web 客户端的停靠布局套件：带可逆操作的标签格分裂树、planner、线性历史，以及渲染并驱动它的组件。 |
| [packages/client/ui-entry-customization](deepseek-harness/packages/client/ui-entry-customization/README.zh.md) | `@deepseek-ai/dsh-client-ui-entry-customization` | 为三个导航区域的更多菜单提供插件浏览与创造模式草稿。 |
| [packages/client/ui-file-actions](deepseek-harness/packages/client/ui-file-actions/README.zh.md) | `@deepseek-ai/dsh-client-ui-file-actions` | 下载和另存原始文件时保持编码不变 |
| [packages/client/ui-file-drag](deepseek-harness/packages/client/ui-file-drag/README.zh.md) | `@deepseek-ai/dsh-client-ui-file-drag` | 应用作用域内的文件传递与本地化拖放失败反馈。 |
| [packages/client/ui-goal](deepseek-harness/packages/client/ui-goal/README.zh.md) | `@deepseek-ai/dsh-client-ui-goal` | Web GUI 的 goal 界面：显示当前目标并支持编辑、暂停、恢复或清除的 composer 上下文条带；供 goal 体验的用户与维护者阅读。 |
| [packages/client/ui-input-trigger](deepseek-harness/packages/client/ui-input-trigger/README.zh.md) | `@deepseek-ai/dsh-client-ui-input-trigger` | Web GUI 的输入触发流水线：光标处的 / 与 @ 检测、分组候选菜单，以及把 pick 路由到已注册 source；供斜杠命令与引用的用户与维护者阅读。 |
| [packages/client/ui-jobs](deepseek-harness/packages/client/ui-jobs/README.zh.md) | `@deepseek-ai/dsh-client-ui-jobs` | 会话面板的「后台任务」分栏：可展开的流式输出面板、位于已折叠的已结束列表上方的进行中行，以及无保留输出的已结束任务的静态行。 |
| [packages/client/ui-layout](deepseek-harness/packages/client/ui-layout/README.zh.md) | `@deepseek-ai/dsh-client-ui-layout` | Web GUI 的外壳布局：三栏 AppFrame（右栏作为贴边面板的轨道）、面板几何服务与主题呈现；供窗口外壳的使用者与维护者阅读。 |
| [packages/client/ui-message-feedback](deepseek-harness/packages/client/ui-message-feedback/README.zh.md) | `@deepseek-ai/dsh-client-ui-message-feedback` | Web 反馈界面：已定稿助手消息动作行中的 Like/Dislike 对、两种评分与 `/feedback` 共用的反馈弹窗，以及确认和失败 toast；供反馈体验的用户与维护者阅读。 |
| [packages/client/ui-model-selection](deepseek-harness/packages/client/ui-model-selection/README.zh.md) | `@deepseek-ai/dsh-client-ui-model-selection` | Web GUI 的模型选择：/model 弹窗与 composer 模型位共用一份按提供方分组的会话级目录；供模型路由的用户与维护者阅读。 |
| [packages/client/ui-open-in-app](deepseek-harness/packages/client/ui-open-in-app/README.zh.md) | `@deepseek-ai/dsh-client-ui-open-in-app` | 通过应用子菜单打开会话目录，并通过原生应用打开预览文件。 |
| [packages/client/ui-permission-presets](deepseek-harness/packages/client/ui-permission-presets/README.zh.md) | `@deepseek-ai/dsh-client-ui-permission-presets` | Web GUI 的权限预设界面：通用设置中的默认行与切换当前会话的 /permission 选择器；供权限策略的用户与维护者阅读。 |
| [packages/client/ui-plan](deepseek-harness/packages/client/ui-plan/README.zh.md) | `@deepseek-ai/dsh-client-ui-plan` | Web GUI 的 plan 模式状态徽章：显示 plan 模式已开启并可将其关闭的 composer 控件；供 plan 模式的用户与维护者阅读。 |
| [packages/client/ui-plugin-manager](deepseek-harness/packages/client/ui-plugin-manager/README.zh.md) | `@deepseek-ai/dsh-client-ui-plugin-manager` | 从 Web 侧栏管理 profile 的插件组合包、它们的行，以及插件的配置。 |
| [packages/client/ui-plugin-market](deepseek-harness/packages/client/ui-plugin-market/README.zh.md) | `@deepseek-ai/dsh-client-ui-plugin-market` | Web 插件页的「发现」标签页：搜索已配置的插件索引，查看条目并安装或更新。 |
| [packages/client/ui-plugin-recommendations](deepseek-harness/packages/client/ui-plugin-recommendations/README.zh.md) | `@deepseek-ai/dsh-client-ui-plugin-recommendations` | 在完整回答之后显示官方插件和连接器的推荐卡片。 |
| [packages/client/ui-primitives](deepseek-harness/packages/client/ui-primitives/README.zh.md) | `@deepseek-ai/dsh-client-ui-primitives` | dsh Web 客户端共享的 React UI 原子组件：控件、图标、Markdown 与数学公式渲染，以及终端/读取/差异/搜索/网页输出卡片（零 Cordis）。 |
| [packages/client/ui-react](deepseek-harness/packages/client/ui-react/README.zh.md) | `@deepseek-ai/dsh-client-ui-react` | 通过组合中的一个 row 向 Web 客户端的浏览器模块表提供 React、React DOM 和 TanStack Virtual；替换这个 row 即可更换 React 运行时。 |
| [packages/client/ui-reference](deepseek-harness/packages/client/ui-reference/README.zh.md) | `@deepseek-ai/dsh-client-ui-reference` | Web @file 与 @session 引用 source：候选项、排序，以及原子行内引用（统一的文件/会话选取）。 |
| [packages/client/ui-renderer](deepseek-harness/packages/client/ui-renderer/README.zh.md) | `@deepseek-ai/dsh-client-ui-renderer` | 浏览器 UI 渲染器：普通 Slot 与可复用 Component Factory 的 React 绑定、ctx.uiRenderer 与组装后的 dsh Web 应用根。 |
| [packages/client/ui-responsive](deepseek-harness/packages/client/ui-responsive/README.zh.md) | `@deepseek-ai/dsh-client-ui-responsive` | 在 Web Client Slot 组件中通过标准 props useMediaQuery 与 useMobile 读取 CSS 媒体查询结果和移动设备类别。 |
| [packages/client/ui-schedule](deepseek-harness/packages/client/ui-schedule/README.zh.md) | `@deepseek-ai/dsh-client-ui-schedule` | 基于现有 Web UI 的自动化任务管理和会话提醒入口。 |
| [packages/client/ui-secret-mask](deepseek-harness/packages/client/ui-secret-mask/README.zh.md) | `@deepseek-ai/dsh-client-ui-secret-mask` | Web 端已发送用户文本中可识别凭据的显示遮挡，交互消息中每个值带显示控件。 |
| [packages/client/ui-session](deepseek-harness/packages/client/ui-session/README.zh.md) | `@deepseek-ai/dsh-client-ui-session` | 面向 Session Controller 列表、交互状态与逐会话上下文的 React 与 Slot 适配器。 |
| [packages/client/ui-session-panel](deepseek-harness/packages/client/ui-session-panel/README.zh.md) | `@deepseek-ai/dsh-client-ui-session-panel` | 会话面板：会话标题栏开关与 Chat 视图侧边层中的悬浮面板，分栏由其他插件注册，用户可以调整顺序，并内置「环境」分栏。 |
| [packages/client/ui-session-status](deepseek-harness/packages/client/ui-session-status/README.zh.md) | `@deepseek-ai/dsh-client-ui-session-status` | 基于宿主阅读记录的 Client 会话状态表与 useSessionStatus hook：运行状态、生效的待交互请求，以及连接同一运行中宿主的前端共享的已读、未读提醒。 |
| [packages/client/ui-settings](deepseek-harness/packages/client/ui-settings/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings` | 设置领域底座插件：共享配置表单、schema 服务，以及 dsh Web 客户端的规范设置 slot 类型约定。 |
| [packages/client/ui-settings-account](deepseek-harness/packages/client/ui-settings-account/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-account` | 设置中的账号页面显示 DeepSeek 登录状态，并提供浏览器授权和取消；侧边栏账号菜单提供 Platform 退出登录。 |
| [packages/client/ui-settings-agent-loop](deepseek-harness/packages/client/ui-settings-agent-loop/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-agent-loop` | dsh Web 客户端插件页上的 Agent 循环设置页：agent-loop 命名空间的并行工具调用上限。 |
| [packages/client/ui-settings-general](deepseek-harness/packages/client/ui-settings-general/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-general` | dsh Web 客户端的设置外壳、无特定功能归属文案与持久化产品引导命名空间：「通用」分区、触发控件界面框架与引导账本投影。 |
| [packages/client/ui-settings-models](deepseek-harness/packages/client/ui-settings-models/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-models` | dsh Web 客户端的模型设置与产品引导插件：提供商行、API 密钥管理、模型列表与 DeepSeek 首次运行弹窗。 |
| [packages/client/ui-settings-session-log](deepseek-harness/packages/client/ui-settings-session-log/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-session-log` | 在通用设置中控制随 DeepSeek API 请求上传会话日志。 |
| [packages/client/ui-settings-shell](deepseek-harness/packages/client/ui-settings-shell/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-shell` | dsh Web 客户端插件页上的终端执行器设置页：shell 命名空间的命令超时与单流输出上限。 |
| [packages/client/ui-settings-subagent](deepseek-harness/packages/client/ui-settings-subagent/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-subagent` | dsh Web 客户端插件页上的子智能体设置页：subagent 命名空间的委派深度与并行容量，以及 subagent-model-selection 里的子智能体默认模型和 Agent 可选的模型，同一页一次保存。 |
| [packages/client/ui-settings-web-search](deepseek-harness/packages/client/ui-settings-web-search/README.zh.md) | `@deepseek-ai/dsh-client-ui-settings-web-search` | dsh Web 客户端插件页上的网页搜索与获取设置页：Search 与 Fetch 提供方下拉框、DeepSeek Search API 的结果数、DeepSeek Search 与 Fetch API 的计费方式，以及旧版 Messages 搜索的设置。 |
| [packages/client/ui-shortcuts](deepseek-harness/packages/client/ui-shortcuts/README.zh.md) | `@deepseek-ai/dsh-client-ui-shortcuts` | 查看当前窗口可用的命令，按操作名称、英文别名或键位搜索 |
| [packages/client/ui-sidebar](deepseek-harness/packages/client/ui-sidebar/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar` | dsh Web 客户端的侧边栏外壳插件：品牌行、New Session 操作、折叠控件、可感知滚动的区域席位与底部固定的 Settings 席位。 |
| [packages/client/ui-sidebar-browser](deepseek-harness/packages/client/ui-sidebar-browser/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar-browser` | 右侧 Sidebar 浏览器 tab：在 sandbox 中访问 HTTP(S) 页面，包括 loopback 服务。 |
| [packages/client/ui-sidebar-documentpreview](deepseek-harness/packages/client/ui-sidebar-documentpreview/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar-documentpreview` | 右侧 Sidebar 的文档预览：共享文件加载与控件，可选 Markdown、代码、图片、PDF、Office 和 HTML 渲染器，并以纯文本兜底。 |
| [packages/client/ui-sidebar-files](deepseek-harness/packages/client/ui-sidebar-files/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar-files` | dsh Web 客户端右侧 Sidebar 的工作区文件浏览器：文件页，以及停靠与浮动文件预览旁每个分栏一棵的工作区目录树，通过网络逐层列出。 |
| [packages/client/ui-sidebar-right](deepseek-harness/packages/client/ui-sidebar-right/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar-right` | dsh Web 客户端的右侧 Sidebar：每会话一个停靠面、两种呈现形态、导航控制器 ctx.sidebarRight、tab 类型注册表 ctx.sidebarRightTabs 与 Tab 域。 |
| [packages/client/ui-sidebar-terminal](deepseek-harness/packages/client/ui-sidebar-terminal/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidebar-terminal` | 在 Web 右侧栏打开、恢复和控制交互式 shell 标签页。 |
| [packages/client/ui-silder-todo-list](deepseek-harness/packages/client/ui-silder-todo-list/README.zh.md) | `@deepseek-ai/dsh-client-ui-silder-todo-list` | Web 与桌面端右侧边栏的待办清单页面，以及页面读取和编辑所需的 Host 认证路由。 |
| [packages/client/ui-skill](deepseek-harness/packages/client/ui-skill/README.zh.md) | `@deepseek-ai/dsh-client-ui-skill` | dsh Web 客户端的 skill 引用与专属 skill 工具行：/ 触发的 skill source 与 skill 调用卡片。 |
| [packages/client/ui-slots](deepseek-harness/packages/client/ui-slots/README.zh.md) | `@deepseek-ai/dsh-client-ui-slots` | dsh Web 客户端的 slot 注册表纯核心：普通扩展 slots、可复用 Component Factory、推导 props 类型、store 席位与渲染器安装约定。 |
| [packages/client/ui-subagent](deepseek-harness/packages/client/ui-subagent/README.zh.md) | `@deepseek-ai/dsh-client-ui-subagent` | dsh Web 客户端会话面板中的 subagent 对话目录、面包屑同级切换器、续接路由 UI 与 '@' 引用 source。 |
| [packages/client/ui-theme](deepseek-harness/packages/client/ui-theme/README.zh.md) | `@deepseek-ai/dsh-client-ui-theme` | dsh Web 客户端的主题、字号与字体设置：--dsw-* token 样式表、ThemeRuntime 状态、「通用」设置行与插件前引导。 |
| [packages/client/ui-tool](deepseek-harness/packages/client/ui-tool/README.zh.md) | `@deepseek-ai/dsh-client-ui-tool` | dsh Web 客户端的 Client 工具展示插件：完整调用树的组合、按工具名称键控的视图 slot，以及内置原子工具卡片。 |
| [packages/client/ui-trajectory](deepseek-harness/packages/client/ui-trajectory/README.zh.md) | `@deepseek-ai/dsh-client-ui-trajectory` | dsh Web 客户端的 Trajectory 视图：按轮次组织的事件记录表加交互式时间概览，注册进对话视图环。 |
| [packages/client/ui-user-questions](deepseek-harness/packages/client/ui-user-questions/README.zh.md) | `@deepseek-ai/dsh-client-ui-user-questions` | dsh Web 客户端的 ask_user_question 功能：附着式提问卡片、计时等待、草稿、迟到回复与 plan-review 审批卡片。 |
| [packages/client/ui-workflow-run](deepseek-harness/packages/client/ui-workflow-run/README.zh.md) | `@deepseek-ai/dsh-client-ui-workflow-run` | dsh Web 客户端的持久化工作流运行 Conversation Node：把顶层工作流运行重建为带嵌套成员折叠的独立聊天节点。 |
| [packages/client/ui-workspace](deepseek-harness/packages/client/ui-workspace/README.zh.md) | `@deepseek-ai/dsh-client-ui-workspace` | dsh Web 客户端的共享 Workspace 浏览器与选择器插件：分组或扁平的会话行、管理操作、由 slot 组合的 Session 行 action 与目录选择。 |
| [packages/client/web](deepseek-harness/packages/client/web/README.zh.md) | `@deepseek-ai/dsh-client-web` | 面向用户与维护者的 web GUI 启动内核说明：客户端插件树的两阶段启动、无框架启动页与共享模块表，用于组合或排查浏览器应用。 |

### packages/account（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/account/deepseek-account](deepseek-harness/packages/account/deepseek-account/README.zh.md) | `@deepseek-ai/dsh-deepseek-account` | 通过系统浏览器登录，并将账号凭证保存在现有本地凭证存储中。本地取消会阻止迟到的回调和兑换响应使用户登录。 |
| [packages/account/deepseek-auth](deepseek-harness/packages/account/deepseek-auth/README.zh.md) | `@deepseek-ai/dsh-deepseek-auth` | 面向调用 DeepSeek API 的插件的 DeepSeek 请求鉴权：一个服务在 API 密钥与账号登录之间选择，把凭据绑定到它所属的部署，并释放请求头。 |

### packages/acp（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/acp/acp](deepseek-harness/packages/acp/acp/README.zh.md) | `@deepseek-ai/dsh-acp` | 面向程序化客户端与维护者的仅自动化 ACP（Agent Client Protocol）服务器，用于通过 JSON-RPC stdio 驱动 DeepSeek Harness agent（智能体）。 |

### packages/api（9）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/api/gateway](deepseek-harness/packages/api/gateway/README.zh.md) | `@deepseek-ai/dsh-api-gateway` | 带类型的 Client 到 Host 调用与流：分派、校验、取消、重连与转发的 Host 事件。 |
| [packages/api/job-controller](deepseek-harness/packages/api/job-controller/README.zh.md) | `@deepseek-ai/dsh-api-job-controller` | Host 与 Client 的 job 控制：把一个会话看得到的名册与一个 job 的保留输出镜像到浏览器，不触碰模型的消耗型游标，并代人类停止一个 job。 |
| [packages/api/remote-access](deepseek-harness/packages/api/remote-access/README.zh.md) | `@deepseek-ai/dsh-api-remote-access` | 非 owner Peer 的 Remote 方法级访问控制：基于角色的 policy 判定、列表过滤与每个 Peer 的访问快照。 |
| [packages/api/remotes](deepseek-harness/packages/api/remotes/README.zh.md) | `@deepseek-ai/dsh-api-remotes` | 应用 Remote 装配：为 Client 消费方选择带类型的 Host 能力与转发事件。 |
| [packages/api/session-controller](deepseek-harness/packages/api/session-controller/README.zh.md) | `@deepseek-ai/dsh-api-session-controller` | Host 与 Client 会话控制：创建、恢复、提示、跟随历史并投影实时会话状态。 |
| [packages/api/settings-controller](deepseek-harness/packages/api/settings-controller/README.zh.md) | `@deepseek-ai/dsh-api-settings-controller` | settings 与凭据配置界面的 Host Remote owner，涵盖脱敏读取、写入、凭据引用与原生文档打开。 |
| [packages/api/terminal-controller](deepseek-harness/packages/api/terminal-controller/README.zh.md) | `@deepseek-ai/dsh-api-terminal-controller` | 用户交互式终端：执行环境默认 shell、有界屏幕恢复和类型化 Remote 控制。 |
| [packages/api/workspace-controller](deepseek-harness/packages/api/workspace-controller/README.zh.md) | `@deepseek-ai/dsh-api-workspace-controller` | Host 与 Client 工作区控制：修改工作区导航并跟随其完整投影。 |
| [packages/api/workspace-files](deepseek-harness/packages/api/workspace-files/README.zh.md) | `@deepseek-ai/dsh-api-workspace-files` | 面向 Web GUI 的工作区文件与原生桌面打开服务：有界文件读取、按目标监听文件系统变化、从 Session 工作区根出发的目录列举、工作区根内按名称或路径的搜索，以及经校验后把 Host 路径交给桌面应用打开。 |

### packages/attachment（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/attachment/attachment](deepseek-harness/packages/attachment/attachment/README.zh.md) | `@deepseek-ai/dsh-attachment` | 持久图片与文件附件，供用户与维护者在提示词与命令中附加、复用或排查上传内容。 |
| [packages/attachment/attachment-local](deepseek-harness/packages/attachment/attachment-local/README.zh.md) | `@deepseek-ai/dsh-attachment-local` | DSH_HOME 下附加图片的本地存储，供用户与维护者选择或排查图片附件的存放位置。 |

### packages/boot（7）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/boot/app-boot](deepseek-harness/packages/boot/app-boot/README.zh.md) | `@deepseek-ai/dsh-app-boot` | dsh profile 与临时 Python SDK 运行时的共享 Loader 启动支持：环境层、patch、诊断与配置预览。 |
| [packages/boot/cmdline](deepseek-harness/packages/boot/cmdline/README.zh.md) | `@deepseek-ai/dsh-cmdline` | dsh app bin 的应用自有命令行：应用从启动器剩余参数中解析自己的 flag、--help 与退出行为。 |
| [packages/boot/config-editor](deepseek-harness/packages/boot/config-editor/README.zh.md) | `@deepseek-ai/dsh-config-editor` | 保存当前 profile 配置，并通过 Loader 应用。 |
| [packages/boot/hmr](deepseek-harness/packages/boot/hmr/README.zh.md) | `@deepseek-ai/dsh-hmr` | 通过统一协调队列热重载插件代码和 profile 配置。 |
| [packages/boot/plugin-manager](deepseek-harness/packages/boot/plugin-manager/README.zh.md) | `@deepseek-ai/dsh-plugin-manager` | 通过 Web 侧边栏或 agent 启停 profile 插件，并安装、删除或选择组合包。 |
| [packages/boot/plugin-market](deepseek-harness/packages/boot/plugin-market/README.zh.md) | `@deepseek-ai/dsh-plugin-market` | 读取用户配置的插件索引的 Host 服务，提供安装状态、兼容性以及只读的 plugin_market 工具。 |
| [packages/boot/remote-config](deepseek-harness/packages/boot/remote-config/README.zh.md) | `@deepseek-ai/dsh-remote-config` | 定期获取远程配置，提供持久缓存和有界请求。 |

### packages/browser-use（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/browser-use/browser-use](deepseek-harness/packages/browser-use/browser-use/README.zh.md) | `@deepseek-ai/dsh-browser-use` | 浏览器操作 提供方 注册服务，供一次启用一个浏览器后端的部署使用。 |

### packages/bundle（6）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/bundle/acp-app](deepseek-harness/packages/bundle/acp-app/README.zh.md) | `@deepseek-ai/dsh-acp-app` | 面向启动持久 harness agent（智能体）的用户与维护者，说明纯自动化 ACP（Agent Client Protocol）stdio 应用 profile。 |
| [packages/bundle/base](deepseek-harness/packages/bundle/base/README.zh.md) | `@deepseek-ai/dsh-base` | 共享的 dsh 核心：为每个 dsh --profile 表层提供模型访问、工具、持久会话与安全默认值，供用户组合或定制 profile。 |
| [packages/bundle/headless](deepseek-harness/packages/bundle/headless/README.zh.md) | `@deepseek-ai/dsh-headless` | dsh 的一次性任务模式：从命令行运行单个任务并打印最终答案，供用户脚本化或自动化 dsh。 |
| [packages/bundle/sdk-app](deepseek-harness/packages/bundle/sdk-app/README.zh.md) | `@deepseek-ai/dsh-sdk-app` | 面向启动 JSON-RPC harness 运行时的用户与维护者，说明 SDK stdio 应用 profile。 |
| [packages/bundle/sdk-minimal](deepseek-harness/packages/bundle/sdk-minimal/README.zh.md) | `@deepseek-ai/dsh-sdk-minimal` | 独立 SDK profile，提供持久 shell、图片读取、自动上下文压缩和 Session 工作目录工具，用于不含共享 base bundle 的极简跨平台 coding agent（编程智能体）。 |
| [packages/bundle/web-app](deepseek-harness/packages/bundle/web-app/README.zh.md) | `@deepseek-ai/dsh-web-app` | dsh 的浏览器 GUI：交互式聊天、模型与设置管理、会话历史，供运行 dsh web 表层的用户使用。 |

### packages/compaction（5）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/compaction/command-compact](deepseek-harness/packages/compaction/command-compact/README.zh.md) | `@deepseek-ai/dsh-command-compact` | 面向交互式组合的按需 /compact 命令：它做什么、你会看到什么，以及如何挂载。 |
| [packages/compaction/compaction](deepseek-harness/packages/compaction/compaction/README.zh.md) | `@deepseek-ai/dsh-compaction` | 面向后端实现者与部署方的共享压缩约定：会话压缩做什么、何时使用，以及如何实现后端。 |
| [packages/compaction/compaction-basic](deepseek-harness/packages/compaction/compaction-basic/README.zh.md) | `@deepseek-ai/dsh-compaction-basic` | 面向部署场景的自动会话压缩（compaction）：用于选择、调优或排查随 token 压力上升对较早历史进行摘要的方式。 |
| [packages/compaction/compaction-image-offload](deepseek-harness/packages/compaction/compaction-image-offload/README.zh.md) | `@deepseek-ai/dsh-compaction-image-offload` | 面向组合 compaction 的部署的图片省略执行器说明：支持图片的路由以请求超出图片预算拒绝时会发生什么。 |
| [packages/compaction/compaction-tool-result-pruner](deepseek-harness/packages/compaction/compaction-tool-result-pruner/README.zh.md) | `@deepseek-ai/dsh-compaction-tool-result-pruner` | 面向组合压缩（compaction）部署场景的工具输出修剪：选择大小限制或排查超大工具结果为何被缩短。 |

### packages/computer-use（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/computer-use/computer-use](deepseek-harness/packages/computer-use/computer-use/README.zh.md) | `@deepseek-ai/dsh-computer-use` | 计算机操作提供方注册：供每次启用一个桌面驱动的部署使用。 |

### packages/connector（9）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/connector/cli-account](deepseek-harness/packages/connector/cli-account/README.zh.md) | `@deepseek-ai/dsh-cli-account` | 把 CLI 应用插件的厂商 CLI 和账号注册到 Host Service `ctx.cliAccounts`：模型在运行时上下文中得到 CLI 的绝对路径，账号操作一次执行一个并通过有上限的命令完成，账号显示在插件页上。 |
| [packages/connector/dingtalk](deepseek-harness/packages/connector/dingtalk/README.zh.md) | `@deepseek-ai/dsh-dingtalk` | 把钉钉插件加入 profile：官方 dws 及其技能，以及插件页上的钉钉登录。 |
| [packages/connector/feishu](deepseek-harness/packages/connector/feishu/README.zh.md) | `@deepseek-ai/dsh-feishu` | 把飞书插件加入 profile：带内嵌技能的官方 lark-cli，以及插件页上的飞书账号连接。 |
| [packages/connector/linear](deepseek-harness/packages/connector/linear/README.zh.md) | `@deepseek-ai/dsh-linear` | 通过共用的 MCP 管理器接入 Linear 托管的 MCP 服务器，经 OAuth 授权后在对话中使用其工具。 |
| [packages/connector/notion](deepseek-harness/packages/connector/notion/README.zh.md) | `@deepseek-ai/dsh-notion` | 通过共用的 MCP 管理器接入 Notion 托管的 MCP 服务器，经 OAuth 授权后在对话中使用其工具。 |
| [packages/connector/tencent-docs](deepseek-harness/packages/connector/tencent-docs/README.zh.md) | `@deepseek-ai/dsh-tencent-docs` | 通过共用的 MCP 管理器接入腾讯文档托管的 MCP 服务器，经 OAuth 授权后在对话中使用其工具。 |
| [packages/connector/tencent-meeting](deepseek-harness/packages/connector/tencent-meeting/README.zh.md) | `@deepseek-ai/dsh-tencent-meeting` | 把腾讯会议插件加入 profile：官方 tmeet 及其技能，以及插件页上的腾讯会议登录。 |
| [packages/connector/upstream-skills](deepseek-harness/packages/connector/upstream-skills/README.zh.md) | `@deepseek-ai/dsh-upstream-skills` | 把 CLI 应用插件的入口技能注册到 Host Service `ctx.upstreamSkills`：它从厂商 GitHub 仓库固定提交的一个目录下载入口索引的上游文件，校验后发布到 DSH 缓存，再在这些文件之上列出入口技能。 |
| [packages/connector/wecom](deepseek-harness/packages/connector/wecom/README.zh.md) | `@deepseek-ai/dsh-wecom` | 把企业微信插件加入 profile：官方 wecom-cli 及其技能，以及插件页上的企业微信授权。 |

### packages/context（7）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/context/agent-instructions](deepseek-harness/packages/context/agent-instructions/README.zh.md) | `@deepseek-ai/dsh-agent-instructions` | 面向用户与维护者的工作区指令上下文说明，用于启用、设置预算或排查 AGENTS.md/CLAUDE.md 的加载与刷新。 |
| [packages/context/file-reference](deepseek-harness/packages/context/file-reference/README.zh.md) | `@deepseek-ai/dsh-file-reference` | 面向宿主驱动 UI 的文件引用发现与 @file mention 语法，供选择该 seam 或为其搭配提供方的用户与维护者阅读。 |
| [packages/context/file-reference-local](deepseek-harness/packages/context/file-reference-local/README.zh.md) | `@deepseek-ai/dsh-file-reference-local` | 面向用户与维护者的本地工作区 @file 补全提供方，用于启用、调整规模或排查 ctx.fileReferences 的发现能力。 |
| [packages/context/harness-dev-context](deepseek-harness/packages/context/harness-dev-context/README.zh.md) | `@deepseek-ai/dsh-harness-dev-context` | 面向 Web GUI 用户与维护者的模型上下文：给出 DeepSeek Harness checkout 与 GUI URL，且两者都不会改变系统提示词。 |
| [packages/context/session-reference](deepseek-harness/packages/context/session-reference/README.zh.md) | `@deepseek-ai/dsh-session-reference` | 跨会话快照引用与持久的不受信任模型上下文，供启用或排查 ctx.sessionReferenceResolver 的用户与维护者阅读。 |
| [packages/context/time-context](deepseek-harness/packages/context/time-context/README.zh.md) | `@deepseek-ai/dsh-time-context` | 按步骤提供时钟上下文，包含当前时间、浏览器时区与经过时长，供调优本插件的用户与维护者阅读。 |
| [packages/context/tmux-context](deepseek-harness/packages/context/tmux-context/README.zh.md) | `@deepseek-ai/dsh-tmux-context` | 可选的按轮次 tmux 位置上下文，供启用或调优 agent（智能体）的会话、window 与 pane 感知的用户与维护者阅读。 |

### packages/core（12）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/core/agent](deepseek-harness/packages/core/agent/README.zh.md) | `@deepseek-ai/dsh-agent` | 面向插件、UI 与编排器的 Agent 句柄、实时注册表、进程本地发起方作用域，以及 agent/* 事件词汇。 |
| [packages/core/agent-default-model](deepseek-harness/packages/core/agent-default-model/README.zh.md) | `@deepseek-ai/dsh-agent-default-model` | 面向用户与维护者的部署默认模型选择说明，用于选择、配置或调试新创建的 agent（智能体）初始使用哪个模型。 |
| [packages/core/agent-loop](deepseek-harness/packages/core/agent-loop/README.zh.md) | `@deepseek-ai/dsh-agent-loop` | 面向用户与维护者的默认 agent（智能体）驱动器说明，用于选择、配置或调试 agent 的创建方式以及轮次与步骤的运行方式。 |
| [packages/core/agent-tool-presentation](deepseek-harness/packages/core/agent-tool-presentation/README.zh.md) | `@deepseek-ai/dsh-agent-tool-presentation` | 面向用户与维护者的 agent（智能体）平面呈现选择器说明，用于选择、配置或调试 agent preset 的模型看到其工具的哪种形态。 |
| [packages/core/scope](deepseek-harness/packages/core/scope/README.zh.md) | `@deepseek-ai/dsh-scope` | 面向插件作者与维护者的作用域注册库，用于构建按 agent（智能体）或按分组隔离贡献的注册表或事件接口。 |
| [packages/core/session](deepseek-harness/packages/core/session/README.zh.md) | `@deepseek-ai/dsh-session` | 面向读取、命名或校验 Session 数据的包的 Session 定义：事件与头部类型、Session 与 SessionStore 接口、类型守卫、校验函数、fork 种子与中断轮次修复函数，以及两个包入口。 |
| [packages/core/session-data](deepseek-harness/packages/core/session-data/README.zh.md) | `@deepseek-ai/dsh-session-data` | 面向包作者的会话数据层：单个 Session 的头部、继承切点与事件日志的只读视图和可写视图，在该日志上的增量状态求值，在包含端点的事件处 fork，以及创建、打开这些数据的抽象 ctx.sessionData 服务。 |
| [packages/core/session-store](deepseek-harness/packages/core/session-store/README.zh.md) | `@deepseek-ai/dsh-session-store` | 面向用户与维护者的事件溯源会话日志与内存存储说明，用于构建、检查或扩展每个 agent（智能体）交互背后的持久记录。 |
| [packages/core/system-prompt](deepseek-harness/packages/core/system-prompt/README.zh.md) | `@deepseek-ai/dsh-system-prompt` | 面向用户与维护者的系统提示词组装说明，用于添加提示词段、变量、工具 schema 来源或配置面向模型的提示词。 |
| [packages/core/tool-registry-native](deepseek-harness/packages/core/tool-registry-native/README.zh.md) | `@deepseek-ai/dsh-tool-registry-native` | 具有作用域工具和有界批次执行的原生函数调用。 |
| [packages/core/tool-registry-ptc](deepseek-harness/packages/core/tool-registry-ptc/README.zh.md) | `@deepseek-ai/dsh-tool-registry-ptc` | 基于程序的工具执行、生成 SDK 与嵌套调用限制。 |
| [packages/core/tools](deepseek-harness/packages/core/tools/README.zh.md) | `@deepseek-ai/dsh-tools` | 面向工具作者与维护者的工具注册表与执行流水线说明，用于注册、限制、呈现或调试面向模型的工具。 |

### packages/credentials（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/credentials/authorization](deepseek-harness/packages/credentials/authorization/README.zh.md) | `@deepseek-ai/dsh-authorization` | 面向用户与维护者的授权 flow 注册表：获取配置无法提供的凭据，因为拿到它需要与人对话。 |
| [packages/credentials/credentials](deepseek-harness/packages/credentials/credentials/README.zh.md) | `@deepseek-ai/dsh-credentials` | 面向用户与维护者的凭据 seam：在不把机密值写进配置的前提下解析、描述或存储凭据，，引用值与持久化记录。 |
| [packages/credentials/credentials-local](deepseek-harness/packages/credentials/credentials-local/README.zh.md) | `@deepseek-ai/dsh-credentials-local` | 面向用户与维护者的文件型凭据提供方：选择、配置或排查本地凭据存储及其环境分层。 |

### packages/deliverables（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/deliverables/deliverable-file-references](deepseek-harness/packages/deliverables/deliverable-file-references/README.zh.md) | `@deepseek-ai/dsh-deliverable-file-references` | 为 Web 和 SDK agent 提供共用的文件链接与结果交付说明。 |
| [packages/deliverables/tool-present](deepseek-harness/packages/deliverables/tool-present/README.zh.md) | `@deepseek-ai/dsh-tool-present` | 通过 present 声明交付可访问的文件；配置、Session 归属与源文件打开。 |
| [packages/deliverables/workspace-changes](deepseek-harness/packages/deliverables/workspace-changes/README.zh.md) | `@deepseek-ai/dsh-workspace-changes` | 用 git 工作树快照和文件工具编辑前后的整文件捕获汇总每个顶层轮次改动的文件，以 workspace/changes Session 事件宣告，并在 Session 存活期间提供摘要和逐文件对比；配置、仓库要求与覆盖规则。 |

### packages/document（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/document/office-kit](deepseek-harness/packages/document/office-kit/README.zh.md) | `@deepseek-ai/dsh-office-kit` | 通过独立发布的 kit 在 Host 渲染、转换 Office 文档和重算工作簿。 |
| [packages/document/tool-document](deepseek-harness/packages/document/tool-document/README.zh.md) | `@deepseek-ai/dsh-tool-document` | 由技能激活的 Office 工具，用于查看文档页面、转换文档和重算工作簿。 |

### packages/experimental（87）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/experimental/api-speech-to-text](deepseek-harness/packages/experimental/api-speech-to-text/README.zh.md) | `@deepseek-ai/dsh-experimental-api-speech-to-text` | 通过带认证的 Web Remote 提供有界临时转写。 |
| [packages/experimental/auto-review](deepseek-harness/packages/experimental/auto-review/README.zh.md) | `@deepseek-ai/dsh-experimental-auto-review` | 为 Web 或 headless profile 添加实验性逐调用 Auto review，在工具以 Full access 执行前使用当前 agent 的模型审查。 |
| [packages/experimental/badge-skill-bundle](deepseek-harness/packages/experimental/badge-skill-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-badge-skill-bundle` | 让 Agent 为文档、PR 等产出添加「powered by dsh」徽章。 |
| [packages/experimental/browser-use-chrome-devtools-mcp](deepseek-harness/packages/experimental/browser-use-chrome-devtools-mcp/README.zh.md) | `@deepseek-ai/dsh-experimental-browser-use-chrome-devtools-mcp` | 通过 Chrome DevTools MCP 操作 Chromium，为每个活动 Session 保持独立浏览器状态。 |
| [packages/experimental/browser-use-playwright-mcp](deepseek-harness/packages/experimental/browser-use-playwright-mcp/README.zh.md) | `@deepseek-ai/dsh-experimental-browser-use-playwright-mcp` | 通过 Playwright MCP 操作 Chromium，为每个活动 Session 保持独立浏览器状态。 |
| [packages/experimental/browser-use-runtime](deepseek-harness/packages/experimental/browser-use-runtime/README.zh.md) | `@deepseek-ai/dsh-experimental-browser-use-runtime` | 在实验性浏览器提供方之间共享按 Session 管理的浏览器所有权与 MCP 激活。 |
| [packages/experimental/browser-use-stagehand-native](deepseek-harness/packages/experimental/browser-use-stagehand-native/README.zh.md) | `@deepseek-ai/dsh-experimental-browser-use-stagehand-native` | 通过 Stagehand 原生浏览器操作与显式配置的模型推理控制 Chromium。 |
| [packages/experimental/claude-code-mods](deepseek-harness/packages/experimental/claude-code-mods/README.zh.md) | `@deepseek-ai/dsh-experimental-claude-code-mods` | 实验性桥接：把 Claude Code 模组作为 DSH 插件运行，，其 register(on, options) 钩子可守卫工具调用、改写提示词、添加命令与工具并在提示框上方绘制；面向挂载模组的用户与扩展映射的维护者。 |
| [packages/experimental/client-ui-claude-code-mods](deepseek-harness/packages/experimental/client-ui-claude-code-mods/README.zh.md) | `@deepseek-ai/dsh-experimental-client-ui-claude-code-mods` | 面向 Claude Code 模组的提示框上方 Web 横幅：从桥接的 Remote 绘制每个会话的模组树，并把按钮点击发回。 |
| [packages/experimental/client-ui-connectors](deepseek-harness/packages/experimental/client-ui-connectors/README.zh.md) | `@deepseek-ai/dsh-client-ui-connectors` | 启用插件页的“连接器”标签，用来列出、安装和打开官方连接器，并管理自定义 MCP 服务器。 |
| [packages/experimental/client-ui-cot-translation](deepseek-harness/packages/experimental/client-ui-cot-translation/README.zh.md) | `@deepseek-ai/dsh-experimental-client-ui-cot-translation` | 对展开的思考内容进行机器翻译，同时保留原文和已保存结果。 |
| [packages/experimental/client-ui-environment](deepseek-harness/packages/experimental/client-ui-environment/README.zh.md) | `@deepseek-ai/dsh-client-ui-environment` | 让会话的工具调用在一个已注册的执行环境中运行，目录在该环境中选定。 |
| [packages/experimental/client-ui-forge](deepseek-harness/packages/experimental/client-ui-forge/README.zh.md) | `@deepseek-ai/dsh-experimental-client-ui-forge` | 展示 Session 创建的变更请求、并让新 Session 以 worktree 开始的 GUI 面板，以及为它们提供数据的宿主 Remote。 |
| [packages/experimental/client-ui-im-connector](deepseek-harness/packages/experimental/client-ui-im-connector/README.zh.md) | `@deepseek-ai/dsh-client-ui-im-connector` | 在侧边栏的机器人页面管理 IM 机器人：在对话框中扫码或填写凭据添加飞书 / Lark 或 QQ 机器人，编辑允许的对象和回复的 Agent，并检查配置。 |
| [packages/experimental/client-ui-office-frame-forwarding](deepseek-harness/packages/experimental/client-ui-office-frame-forwarding/README.zh.md) | `@deepseek-ai/dsh-client-ui-office-frame-forwarding` | 在 Desktop 中使用原生只读预览打开本地 DOCX、XLSX 和 PPTX 文件，并提供按格式选择的回退。 |
| [packages/experimental/client-ui-read-aloud](deepseek-harness/packages/experimental/client-ui-read-aloud/README.zh.md) | `@deepseek-ai/dsh-client-ui-read-aloud` | 在消息操作栏朗读助手回复，随播放进度请求合成。 |
| [packages/experimental/client-ui-sidechat](deepseek-harness/packages/experimental/client-ui-sidechat/README.zh.md) | `@deepseek-ai/dsh-client-ui-sidechat` | /side 命令在对话最新事件处分支出侧栏对话并在右侧栏打开，作为可选的实验插件。 |
| [packages/experimental/client-ui-stats](deepseek-harness/packages/experimental/client-ui-stats/README.zh.md) | `@deepseek-ai/dsh-experimental-client-ui-stats` | 实验性会话视图：按轮次与步骤展示上下文大小、首 token 延迟、模型与工具耗时、缓存命中率和输出速度。 |
| [packages/experimental/client-ui-voice-input](deepseek-harness/packages/experimental/client-ui-voice-input/README.zh.md) | `@deepseek-ai/dsh-experimental-client-ui-voice-input` | 录制语音并将可确认的转写文字插入会话草稿。 |
| [packages/experimental/computer-use-cua-driver-mcp](deepseek-harness/packages/experimental/computer-use-cua-driver-mcp/README.zh.md) | `@deepseek-ai/dsh-experimental-computer-use-cua-driver-mcp` | 通过已安装的 Cua Driver MCP 可执行程序和独占提供者注册，配置实验性本地计算机使用能力。 |
| [packages/experimental/computer-use-cua-driver-native](deepseek-harness/packages/experimental/computer-use-cua-driver-native/README.zh.md) | `@deepseek-ai/dsh-experimental-computer-use-cua-driver-native` | 通过原生 npm SDK 运行 Cua Driver 的电脑操作工具，持久化截图，并明确主机桌面权限要求。 |
| [packages/experimental/cot-translation-bundle](deepseek-harness/packages/experimental/cot-translation-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-cot-translation-bundle` | 从插件页面启用已展示思考内容的机器翻译。 |
| [packages/experimental/cua](deepseek-harness/packages/experimental/cua/README.zh.md) | `@deepseek-ai/dsh-cua` | 复用 Computer Use 应用和窗口对象，通过已授权并记录日志的平台操作完成任务。 |
| [packages/experimental/cua-bundle](deepseek-harness/packages/experimental/cua-bundle/README.zh.md) | `@deepseek-ai/dsh-cua-bundle` | 在 macOS 和 Windows 上开启可选 Computer Use 及权限页面。 |
| [packages/experimental/cua-macos](deepseek-harness/packages/experimental/cua-macos/README.zh.md) | `@deepseek-ai/dsh-cua-macos` | 通过按应用和窗口限定的对象，观察和操作原生 macOS 应用。 |
| [packages/experimental/cua-mcp](deepseek-harness/packages/experimental/cua-mcp/README.zh.md) | `@deepseek-ai/dsh-cua-mcp` | 通过 cua-mcp profile 以 stdio 向 Codex、Claude Code 等 MCP 客户端提供 Computer Use。 |
| [packages/experimental/cua-windows](deepseek-harness/packages/experimental/cua-windows/README.zh.md) | `@deepseek-ai/dsh-cua-windows` | 发现 Windows 应用、管理应用授权，并观察或操作明确选择的窗口。 |
| [packages/experimental/deepseek-chat-import](deepseek-harness/packages/experimental/deepseek-chat-import/README.zh.md) | `@deepseek-ai/dsh-deepseek-chat-import` | DeepSeek 官网会话导出导入：在浏览器中上传 deepseek_data ZIP，把其中最近的会话存为所选工作区中的会话。 |
| [packages/experimental/environment](deepseek-harness/packages/experimental/environment/README.zh.md) | `@deepseek-ai/dsh-environment` | 在提供方提供的执行环境中运行自包含函数，并通过类型化回调调用发起端。 |
| [packages/experimental/environment-local](deepseek-harness/packages/experimental/environment-local/README.zh.md) | `@deepseek-ai/dsh-environment-local` | 通过托管的 Node 进程提供本地执行环境。 |
| [packages/experimental/environment-ssh](deepseek-harness/packages/experimental/environment-ssh/README.zh.md) | `@deepseek-ai/dsh-environment-ssh` | 通过严格检查主机密钥的 OpenSSH 连接贡献一个执行环境。 |
| [packages/experimental/environment-ssh-config](deepseek-harness/packages/experimental/environment-ssh-config/README.zh.md) | `@deepseek-ai/dsh-environment-ssh-config` | 发现具体的 OpenSSH 别名，并贡献按需连接的 SSH 执行环境。 |
| [packages/experimental/forge](deepseek-harness/packages/experimental/forge/README.zh.md) | `@deepseek-ai/dsh-experimental-forge` | 通过一个提供方无关的服务注册代码托管提供方并轮询变更请求状态。 |
| [packages/experimental/forge-bundle](deepseek-harness/packages/experimental/forge-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-forge-bundle` | 从插件页面启用变更请求面板与 worktree Session。 |
| [packages/experimental/forge-github](deepseek-harness/packages/experimental/forge-github/README.zh.md) | `@deepseek-ai/dsh-experimental-forge-github` | 通过宿主上的 GitHub CLI 为实验性 forge 注册表服务 GitHub 主机。 |
| [packages/experimental/forge-gitlab](deepseek-harness/packages/experimental/forge-gitlab/README.zh.md) | `@deepseek-ai/dsh-forge-gitlab` | 通过宿主上的 GitLab CLI 为实验性 forge 注册表服务 GitLab 主机。 |
| [packages/experimental/forge-session](deepseek-harness/packages/experimental/forge-session/README.zh.md) | `@deepseek-ai/dsh-experimental-forge-session` | 把变更请求绑定到创建、推送或跟踪它们的 Session，并监听其状态。 |
| [packages/experimental/frame-forwarding](deepseek-harness/packages/experimental/frame-forwarding/README.zh.md) | `@deepseek-ai/dsh-frame-forwarding` | 面向 Host 插件的原生帧转发：可转交通道让 producer 进程不经像素拷贝地在 Desktop renderer 中呈现帧。 |
| [packages/experimental/hook-protocol](deepseek-harness/packages/experimental/hook-protocol/README.zh.md) | `@deepseek-ai/dsh-hook-protocol` | Claude Code 与 Codex 桥接背后的共享钩子规则，，钩子能做什么、运行时会发生什么，，供 hooks 子系统的用户与维护者阅读。 |
| [packages/experimental/hooks-claude-code](deepseek-harness/packages/experimental/hooks-claude-code/README.zh.md) | `@deepseek-ai/dsh-hooks-claude-code` | 在 agent 运行期间使用你现有的 Claude Code hooks.json 或 settings 钩子配置，，阻塞提示词与工具、附加上下文或强制继续，，供本桥接的用户与维护者阅读。 |
| [packages/experimental/hooks-codex](deepseek-harness/packages/experimental/hooks-codex/README.zh.md) | `@deepseek-ai/dsh-hooks-codex` | 在 agent 运行期间使用你现有的 Codex hooks.json 钩子配置，，阻塞提示词与工具、附加上下文或强制继续，，供本桥接的用户与维护者阅读。 |
| [packages/experimental/im](deepseek-harness/packages/experimental/im/README.zh.md) | `@deepseek-ai/dsh-im` | 平台无关的 IM 宿主：按规则接纳聊天、按聊天递增序号存储消息、托管 agent 会话、记录持久化发送回执，并驱动轮次输出渲染器。 |
| [packages/experimental/im-bundle](deepseek-harness/packages/experimental/im-bundle/README.zh.md) | `@deepseek-ai/dsh-im-bundle` | 通过机器人页面创建的机器人，把飞书/Lark 与 QQ 聊天接入 agent 会话，并提供聊天斜杠命令。 |
| [packages/experimental/im-connector](deepseek-harness/packages/experimental/im-connector/README.zh.md) | `@deepseek-ai/dsh-im-connector` | 在运行时创建 IM 机器人：平台插件注册机器人的运行方式，接入服务保存每个机器人及其密钥、运行其适配器，并向 IM 宿主提供其接纳规则。 |
| [packages/experimental/im-connector-lark](deepseek-harness/packages/experimental/im-connector-lark/README.zh.md) | `@deepseek-ai/dsh-im-connector-lark` | IM 接入的飞书 / Lark 机器人：lark 平台、扫码创建应用，以及应用的就绪检查。 |
| [packages/experimental/im-connector-qq](deepseek-harness/packages/experimental/im-connector-qq/README.zh.md) | `@deepseek-ai/dsh-im-connector-qq` | IM 接入的 QQ 官方机器人：qq 平台、扫码绑定机器人，以及机器人凭据检查。 |
| [packages/experimental/im-session-commands](deepseek-harness/packages/experimental/im-session-commands/README.zh.md) | `@deepseek-ai/dsh-im-session-commands` | 在路由策略运行前处理 IM 聊天斜杠命令（`/stop`、`/clear`、`/new`、`/status`、`/help` 以及 `/compact` 等透传命令）。 |
| [packages/experimental/im-telegram-store](deepseek-harness/packages/experimental/im-telegram-store/README.zh.md) | `@deepseek-ai/dsh-im-telegram-store` | 跨重启保留 Telegram IM 适配器的会话：授权密钥存为凭据记录，更新游标与缓存存入 `im_telegram` 存储域。 |
| [packages/experimental/inspector](deepseek-harness/packages/experimental/inspector/README.zh.md) | `@deepseek-ai/dsh-experimental-inspector` | 面向 Host 与浏览器 Client Cordis 运行时的实验性 Chrome DevTools 检查，包括 Console 求值、Sources、Network 采集、Elements 树和独立于 CDP 的查询 API。 |
| [packages/experimental/inspector-profile](deepseek-harness/packages/experimental/inspector-profile/README.zh.md) | `@deepseek-ai/dsh-experimental-inspector-profile` | 用于原始 Session 日志与聊天节点检查的可选 Web profile 层。 |
| [packages/experimental/liveshare](deepseek-harness/packages/experimental/liveshare/README.zh.md) | `@deepseek-ai/dsh-experimental-liveshare` | 通过独立的 Liveshare 服务端分享 DSH 会话，提供已验证的所有者登录、查看者控制和受限执行。 |
| [packages/experimental/liveshare-protocol](deepseek-harness/packages/experimental/liveshare-protocol/README.zh.md) | `@deepseek-ai/dsh-experimental-liveshare-protocol` | owner bundle 与 Relay 共用的 Liveshare gateway 帧编解码，以及与 provider 无关的身份契约。 |
| [packages/experimental/llm-mock](deepseek-harness/packages/experimental/llm-mock/README.zh.md) | `@deepseek-ai/dsh-llm-mock` | 无需密钥的模拟模型路由，用于在没有提供方密钥时也必须作答的演示与预览。 |
| [packages/experimental/office-frame-forwarding-bundle](deepseek-harness/packages/experimental/office-frame-forwarding-bundle/README.zh.md) | `@deepseek-ai/dsh-office-frame-forwarding-bundle` | 面向 Desktop 的实验性原生 Office 只读预览。 |
| [packages/experimental/plugin-market-bundle](deepseek-harness/packages/experimental/plugin-market-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-plugin-market-bundle` | 从插件管理页启用实验性的自定义插件索引。 |
| [packages/experimental/ralph-bundle](deepseek-harness/packages/experimental/ralph-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-ralph-bundle` | 使用新智能体执行用户明确要求的循环工作。 |
| [packages/experimental/read-aloud](deepseek-harness/packages/experimental/read-aloud/README.zh.md) | `@deepseek-ai/dsh-read-aloud` | 为浏览器端的控速朗读规划助手回复，并逐段合成。 |
| [packages/experimental/read-aloud-bundle](deepseek-harness/packages/experimental/read-aloud-bundle/README.zh.md) | `@deepseek-ai/dsh-read-aloud-bundle` | 启用实验性的助手回复朗读，使用 DeepSeek 云端语音合成。 |
| [packages/experimental/sandbox-policy-git](deepseek-harness/packages/experimental/sandbox-policy-git/README.zh.md) | `@deepseek-ai/dsh-sandbox-policy-git` | 为在链接 Git 工作树中工作的 Session 授予该工作树与仓库共享的 Git 目录的写权限，面向在 workspace-write 下组合工作树 Session 的维护者。 |
| [packages/experimental/session-auto-resume](deepseek-harness/packages/experimental/session-auto-resume/README.zh.md) | `@deepseek-ai/dsh-session-auto-resume` | 继续被 Host 重启中断的会话：正常重启后继续，反复崩溃时先询问，并在 Web 恢复卡片中报告进度。 |
| [packages/experimental/session-inspector](deepseek-harness/packages/experimental/session-inspector/README.zh.md) | `@deepseek-ai/dsh-experimental-session-inspector` | 原始 Session 日志与 Chat group/node 虚拟表格，支持流式分片子行、分页和更新高亮。 |
| [packages/experimental/session-search](deepseek-harness/packages/experimental/session-search/README.zh.md) | `@deepseek-ai/dsh-experimental-session-search` | 为智能体提供搜索和读取当前工作区历史会话的工具。 |
| [packages/experimental/session-title-all-prompts-llm](deepseek-harness/packages/experimental/session-title-all-prompts-llm/README.zh.md) | `@deepseek-ai/dsh-session-title-all-prompts-llm` | 面向用户与维护者的全消息 LLM（大语言模型）会话标题提供方说明，用于选择标题策略或排查自动标题生成。 |
| [packages/experimental/session-titles-bundle](deepseek-harness/packages/experimental/session-titles-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-session-titles-bundle` | 在收到新的用户提示时更新会话标题。 |
| [packages/experimental/skill-badge](deepseek-harness/packages/experimental/skill-badge/README.zh.md) | `@deepseek-ai/dsh-skill-badge` | 随包附带的「powered by dsh」徽章 skill（技能），供启用、使用或排查该可选徽章提供方的用户与维护者阅读。 |
| [packages/experimental/speech-to-text](deepseek-harness/packages/experimental/speech-to-text/README.zh.md) | `@deepseek-ai/dsh-experimental-speech-to-text` | 具名实验性转写 Provider 及取消操作的所有权。 |
| [packages/experimental/speech-to-text-deepseek](deepseek-harness/packages/experimental/speech-to-text-deepseek/README.zh.md) | `@deepseek-ai/dsh-speech-to-text-deepseek` | 使用 DeepSeek 语音识别接口识别完整录音，以 DeepSeek 账号或 API Key 鉴权。 |
| [packages/experimental/speech-to-text-sensevoice](deepseek-harness/packages/experimental/speech-to-text-sensevoice/README.zh.md) | `@deepseek-ai/dsh-experimental-speech-to-text-sensevoice` | 按需准备和运行本地 CPU SenseVoice 工作进程。 |
| [packages/experimental/subagent-oar](deepseek-harness/packages/experimental/subagent-oar/README.zh.md) | `@deepseek-ai/dsh-experimental-subagent-oar` | 通过 OAR 添加实验性单次编程智能体委派，并允许每次调用选择运行时。 |
| [packages/experimental/terminal-bundle](deepseek-harness/packages/experimental/terminal-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-terminal-bundle` | 让智能体在侧栏中你能看到的终端里运行长时间命令。 |
| [packages/experimental/terminal-panel](deepseek-harness/packages/experimental/terminal-panel/README.zh.md) | `@deepseek-ai/dsh-terminal-panel` | 在 Web 侧栏中显示 Agent 的持久终端，人可以旁观并接管；同时提供对人自己终端的只读访问。 |
| [packages/experimental/text-to-speech](deepseek-harness/packages/experimental/text-to-speech/README.zh.md) | `@deepseek-ai/dsh-text-to-speech` | 把朗读文本交给已注册的语音合成 Provider，并流式返回它的音频。 |
| [packages/experimental/text-to-speech-deepseek](deepseek-harness/packages/experimental/text-to-speech-deepseek/README.zh.md) | `@deepseek-ai/dsh-text-to-speech-deepseek` | 使用 DeepSeek 语音合成接口合成语音，以 DeepSeek 账号或 API Key 鉴权。 |
| [packages/experimental/timeline](deepseek-harness/packages/experimental/timeline/README.zh.md) | `@deepseek-ai/dsh-timeline` | 跟踪智能体的任务并查看进展报告。 |
| [packages/experimental/tool-environment](deepseek-harness/packages/experimental/tool-environment/README.zh.md) | `@deepseek-ai/dsh-tool-environment` | 让模型在已注册的执行环境之间切换其工具调用所在的主机。 |
| [packages/experimental/tool-ralph](deepseek-harness/packages/experimental/tool-ralph/README.zh.md) | `@deepseek-ai/dsh-tool-ralph` | 面向模型的 ralph 工具：固定前台 agent loop（智能体循环），让全新 agent 围绕一个不可变目标迭代，供选择或配置此类迭代的用户与维护者阅读。 |
| [packages/experimental/tool-session-query](deepseek-harness/packages/experimental/tool-session-query/README.zh.md) | `@deepseek-ai/dsh-tool-session-query` | 面向 agent（智能体）开发者与维护者、经工作区授权且面向模型的会话历史工具，用于选择、配置或排查既往会话搜索、追踪与事件读取。 |
| [packages/experimental/tool-subagent-oar](deepseek-harness/packages/experimental/tool-subagent-oar/README.zh.md) | `@deepseek-ai/dsh-experimental-tool-subagent-oar` | 提供一个外部子智能体工具，为每个任务选择已配置的运行时。 |
| [packages/experimental/tool-terminal](deepseek-harness/packages/experimental/tool-terminal/README.zh.md) | `@deepseek-ai/dsh-tool-terminal` | 面向需要跨调用终端状态的 agent（智能体）的 6 个持久终端工具，带所有者隔离、有界结果与可选后台发送。 |
| [packages/experimental/tool-worktree](deepseek-harness/packages/experimental/tool-worktree/README.zh.md) | `@deepseek-ai/dsh-experimental-tool-worktree` | 进入本地 Git 工作树（不存在时新建）并返回源检出的模型工具。 |
| [packages/experimental/translator](deepseek-harness/packages/experimental/translator/README.zh.md) | `@deepseek-ai/dsh-experimental-translator` | 通过匿名端点或可选的原生 Flash 进行机器翻译，并复用 Session 中保存的结果。 |
| [packages/experimental/voice-input-bundle](deepseek-harness/packages/experimental/voice-input-bundle/README.zh.md) | `@deepseek-ai/dsh-experimental-voice-input-bundle` | 从插件管理页启用实验性语音输入。 |
| [packages/experimental/webhook](deepseek-harness/packages/experimental/webhook/README.zh.md) | `@deepseek-ai/dsh-webhook` | 面向注册可信外部事件策略并创建 Workspace 会话的维护者，说明 webhook 规则运行时。 |
| [packages/experimental/webhook-github](deepseek-harness/packages/experimental/webhook-github/README.zh.md) | `@deepseek-ai/dsh-webhook-github` | 面向把已认证 JSON 事件路由到 webhook 运行时的部署，说明带签名的 GitHub webhook 适配器。 |
| [packages/experimental/webworker-packer](deepseek-harness/packages/experimental/webworker-packer/README.zh.md) | `@deepseek-ai/dsh-experimental-webworker-packer` | 面向构建或排查实验性预览部署的维护者，说明浏览器 worker 虚拟文件系统（VFS）镜像打包。 |
| [packages/experimental/webworker-runtime](deepseek-harness/packages/experimental/webworker-runtime/README.zh.md) | `@deepseek-ai/dsh-experimental-webworker-runtime` | 面向构建或排查实验性 Web 预览运行时的维护者，说明浏览器 worker 中的 harness 托管。 |
| [packages/experimental/worktree](deepseek-harness/packages/experimental/worktree/README.zh.md) | `@deepseek-ai/dsh-experimental-worktree` | 按照调用 Session 的文件策略创建、进入并离开保留的 Git 工作树。 |

### packages/extensions（6）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/extensions/cordis-client-runner](deepseek-harness/packages/extensions/cordis-client-runner/README.zh.md) | `@deepseek-ai/dsh-cordis-client-runner` | 动态 Cordis 包的浏览器半说明，供选择、组合或排查页面如何应答运行请求并装载浏览器半代码的用户与维护者阅读。 |
| [packages/extensions/cordis-host-runner](deepseek-harness/packages/extensions/cordis-host-runner/README.zh.md) | `@deepseek-ai/dsh-cordis-host-runner` | 动态 Cordis 包的 host 半说明，供选择、组合或排查注册表、沙箱与运行往返的 agent（智能体）与维护者阅读。 |
| [packages/extensions/creation-recommendations](deepseek-harness/packages/extensions/creation-recommendations/README.zh.md) | `@deepseek-ai/dsh-creation-recommendations` | 经用户明确选择后创建可持久保留、可移除的界面插件。 |
| [packages/extensions/plugin-recommendations](deepseek-harness/packages/extensions/plugin-recommendations/README.zh.md) | `@deepseek-ai/dsh-plugin-recommendations` | 针对用户明确表达的需求推荐内置官方插件和官方连接器，并通过会话内卡片启用或安装。 |
| [packages/extensions/tool-cordis](deepseek-harness/packages/extensions/tool-cordis/README.zh.md) | `@deepseek-ai/dsh-tool-cordis` | 为开发和配置已安装 Harness 插件的 agent 提供只读运行时 API 查询。 |
| [packages/extensions/ui-cordis](deepseek-harness/packages/extensions/ui-cordis/README.zh.md) | `@deepseek-ai/dsh-client-ui-cordis` | 历史 Cordis 卡片及进程内 runner 定义的控件。 |

### packages/feedback（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/feedback/command-feedback](deepseek-harness/packages/feedback/command-feedback/README.zh.md) | `@deepseek-ai/dsh-command-feedback` | 会话反馈：`/feedback` 命令、Web 反馈弹窗背后的 `sessionFeedback` Host Remote，以及固定的分类表；供用户与维护者选择、组合或排查反馈采集。 |
| [packages/feedback/message-feedback](deepseek-harness/packages/feedback/message-feedback/README.zh.md) | `@deepseek-ai/dsh-message-feedback` | 在权威 Session 日志中保存已完成 assistant 消息的评分、分类与备注。 |

### packages/fs（9）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/fs/fs](deepseek-harness/packages/fs/fs/README.zh.md) | `@deepseek-ai/dsh-fs` | `ctx.fs` 文件系统服务约定：面向选择或挂载文件系统后端的部署方，以及实现后端的开发者。 |
| [packages/fs/fs-env](deepseek-harness/packages/fs/fs-env/README.zh.md) | `@deepseek-ai/dsh-fs-env` | `ctx.fs` 的执行环境文件系统：面向在会话文件所在处而非宿主上运行文件工具的部署方与维护者。 |
| [packages/fs/fs-local](deepseek-harness/packages/fs/fs-local/README.zh.md) | `@deepseek-ai/dsh-fs-local` | `ctx.fs` 的宿主文件系统后端：面向选择或排查本地文件访问的部署方与维护者。 |
| [packages/fs/fs-observation-policy](deepseek-harness/packages/fs/fs-observation-policy/README.zh.md) | `@deepseek-ai/dsh-fs-observation-policy` | 编辑前读取的文件系统策略插件：面向选择或排查受防护写入/编辑行为的部署方与维护者。 |
| [packages/fs/fs-patch](deepseek-harness/packages/fs/fs-patch/README.zh.md) | `@deepseek-ai/dsh-fs-patch` | 解析 Codex 风格补丁并将 hunk 应用于文本，不执行文件系统 I/O。 |
| [packages/fs/fs-sandbox](deepseek-harness/packages/fs/fs-sandbox/README.zh.md) | `@deepseek-ai/dsh-fs-sandbox` | 强制沙箱的 `ctx.fs` 后端：面向把模型文件变更限制在会话工作区内的部署方与维护者。 |
| [packages/fs/tool-fs](deepseek-harness/packages/fs/tool-fs/README.zh.md) | `@deepseek-ai/dsh-tool-fs` | 面向模型的 read、read_image、write 与 edit 工具：供组合或排查 agent 文件系统访问的用户与维护者使用。 |
| [packages/fs/tool-fs-search](deepseek-harness/packages/fs/tool-fs-search/README.zh.md) | `@deepseek-ai/dsh-tool-fs-search` | 面向模型的 glob 与 grep 发现工具：供组合或排查 agent（智能体）工作区搜索的用户与维护者使用。 |
| [packages/fs/tool-str-replace-editor](deepseek-harness/packages/fs/tool-str-replace-editor/README.zh.md) | `@deepseek-ai/dsh-tool-str-replace-editor` | 基于 `ctx.fs` 的独立 str_replace_editor 工具：供为 agent（智能体）组合 Claude Code 风格文件编辑能力的用户与维护者使用。 |

### packages/goal（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/goal/command-goal](deepseek-harness/packages/goal/command-goal/README.zh.md) | `@deepseek-ai/dsh-command-goal` | 面向在 UI 命令平面中选择、组合或排查 goal 控制的用户与维护者的 /goal 斜杠命令说明。 |
| [packages/goal/goal](deepseek-harness/packages/goal/goal/README.zh.md) | `@deepseek-ai/dsh-goal` | 面向选择、配置或排查同会话持久 goal 服务的用户与维护者：每会话一个持久的完成目标。 |
| [packages/goal/goal-round-driver](deepseek-harness/packages/goal/goal-round-driver/README.zh.md) | `@deepseek-ai/dsh-goal-round-driver` | 面向选择、组合或排查自动 Goal Round 的用户与维护者的同会话续行驱动器说明。 |
| [packages/goal/tool-goal](deepseek-harness/packages/goal/tool-goal/README.zh.md) | `@deepseek-ai/dsh-tool-goal` | 面向选择、组合或排查 get_goal、create_goal 与 update_goal 的用户与维护者的模型侧 goal 工具说明。 |

### packages/guard（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/guard/repeat-tool-reminder](deepseek-harness/packages/guard/repeat-tool-reminder/README.zh.md) | `@deepseek-ai/dsh-repeat-tool-reminder` | 建议性循环卫生 guard：当 agent（智能体）重复完全相同的工具调用时提醒模型，供选择、配置或排查此插件的用户与维护者阅读。 |
| [packages/guard/timeout-policy](deepseek-harness/packages/guard/timeout-policy/README.zh.md) | `@deepseek-ai/dsh-tool-call-timeout-policy` | 为配合取消的工具调用设置协作式时间上限，并在超时流程完成后映射为清晰的模型错误，供选择或排查此插件的用户与维护者阅读。 |

### packages/host（11）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/host/authentication-desktop](deepseek-harness/packages/host/authentication-desktop/README.zh.md) | `@deepseek-ai/dsh-host-authentication-desktop` | 使用仅存于内存的私有凭据认证 Desktop 请求，不向 renderer 暴露凭据。 |
| [packages/host/authentication-token](deepseek-harness/packages/host/authentication-token/README.zh.md) | `@deepseek-ai/dsh-host-authentication-token` | 通过默认启动 Token 登录，并使用绑定 authority 的 Cookie 持续访问应用。 |
| [packages/host/directory-picker](deepseek-harness/packages/host/directory-picker/README.zh.md) | `@deepseek-ai/dsh-host-directory-picker` | 面向 web GUI 宿主的工作区目录选择 seam：原生与浏览后端所实现的服务约定、能力词汇与错误码。 |
| [packages/host/directory-picker-auto](deepseek-harness/packages/host/directory-picker-auto/README.zh.md) | `@deepseek-ai/dsh-host-directory-picker-auto` | 自适应目录选择器：在 Host 面激活时采样 Web GUI Host 的处境，挂载匹配的 native 或 browse 后端，并把这一选择通告给它的浏览器半部，由后者用匹配的 surface Factory 填充工作区目录流程。 |
| [packages/host/directory-picker-browse](deepseek-harness/packages/host/directory-picker-browse/README.zh.md) | `@deepseek-ai/dsh-host-directory-picker-browse` | 目录选择 seam 的应用内浏览后端：为 web GUI 宿主提供单层目录列举与子目录创建，也能服务于远程客户端。 |
| [packages/host/directory-picker-native](deepseek-harness/packages/host/directory-picker-native/README.zh.md) | `@deepseek-ai/dsh-host-directory-picker-native` | 目录选择 seam 的原生 OS 选择器后端：为坐在 web GUI 宿主屏幕前的操作者每次打开一个平台选择器。 |
| [packages/host/frontend-static](deepseek-harness/packages/host/frontend-static/README.zh.md) | `@deepseek-ai/dsh-host-frontend-static` | Web 壳的 SPA dist 服务器：占据 webserver 回退席位，以遍历拒绝与 SPA index 回退服务已构建的前端。 |
| [packages/host/open-in-app](deepseek-harness/packages/host/open-in-app/README.zh.md) | `@deepseek-ai/dsh-host-open-in-app` | open-in-app 的主机半边：在 macOS、Windows、Linux 上把已安装的编辑器、Git GUI、终端与文件管理器解析为已验证的启动器，并以三条 webServer 路由提供目录、图标与启动端点。 |
| [packages/host/plugin-inventory](deepseek-harness/packages/host/plugin-inventory/README.zh.md) | `@deepseek-ai/dsh-host-plugin-inventory` | 当前 Cordis Loader 插件状态的只读投影，并附带每个 agent preset（智能体预设）的组合：面向 web GUI 宿主客户端的 pluginInventory 服务及其 pluginInventory/list Remote。 |
| [packages/host/product-telemetry-otel](deepseek-harness/packages/host/product-telemetry-otel/README.zh.md) | `@deepseek-ai/dsh-host-product-telemetry-otel` | 配置显式产品使用事件、OTLP/HTTP 路由、批量发送与退出等待上限。 |
| [packages/host/webserver](deepseek-harness/packages/host/webserver/README.zh.md) | `@deepseek-ai/dsh-host-webserver` | web GUI 宿主的 HTTP 服务器：具名路由与 upgrade 注册、可选的 TLS 监听、index 转换，以及服务 Web 壳 SPA dist 的唯一回退席位。 |

### packages/identity（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/identity/anonymous-user-id](deepseek-harness/packages/identity/anonymous-user-id/README.zh.md) | `@deepseek-ai/dsh-anonymous-user-id` | 面向用户与维护者的按 harness home 划分的匿名身份说明，用于追踪遥测、反馈确认与 DeepSeek 提供方请求如何关联记录。 |

### packages/interaction（6）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/interaction/action-cards](deepseek-harness/packages/interaction/action-cards/README.zh.md) | `@deepseek-ai/dsh-action-cards` | 可选操作卡片的共享 Host 服务：从回答里的 action-card 代码块读出的卡片、卡片状态、用户操作和状态通知，各功能包把自己的卡片种类注册进来。 |
| [packages/interaction/commands](deepseek-harness/packages/interaction/commands/README.zh.md) | `@deepseek-ai/dsh-commands` | 交互式 UI 的面向用户斜杠命令注册表：插件拥有的命令直接针对 agent（智能体）执行，不产生模型消息；供组合或扩展命令面的用户与维护者阅读。 |
| [packages/interaction/permission-presets](deepseek-harness/packages/interaction/permission-presets/README.zh.md) | `@deepseek-ai/dsh-permission-presets` | 面向用户的权限预设：供选择、配置或排查把沙箱模式与审批策略捆绑在一起的 Permissions 选择器的用户与维护者阅读。 |
| [packages/interaction/tool-ask-user](deepseek-harness/packages/interaction/tool-ask-user/README.zh.md) | `@deepseek-ai/dsh-tool-ask-user` | 基于 user-questions seam 的模型侧 ask_user_question 工具；供组合或排查交互式 agent（智能体）表面的用户与维护者阅读。 |
| [packages/interaction/user-approval](deepseek-harness/packages/interaction/user-approval/README.zh.md) | `@deepseek-ai/dsh-user-approval` | 与通道无关的一次性审批 seam；供组合应答者、设置策略或排查以拒绝方式关闭的权限决定的用户与维护者阅读。 |
| [packages/interaction/user-questions](deepseek-harness/packages/interaction/user-questions/README.zh.md) | `@deepseek-ai/dsh-user-questions` | 基于 waterfall 的问答服务，用于工具、权限插件、本地 answerer 与 Agent-scoped Web 交互。 |

### packages/jobs（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/jobs/jobs](deepseek-harness/packages/jobs/jobs/README.zh.md) | `@deepseek-ai/dsh-jobs` | 后台任务注册表约定，供组合、实现或排查后台工作的用户与维护者阅读：id、归属、生命周期、输出环与事件流。 |
| [packages/jobs/jobs-local](deepseek-harness/packages/jobs/jobs-local/README.zh.md) | `@deepseek-ai/dsh-jobs-local` | 进程本地后台任务注册表，供组合、容量评估或排查进程内任务的用户与维护者阅读：按所有者的准入、生命周期与销毁。 |
| [packages/jobs/tool-jobs](deepseek-harness/packages/jobs/tool-jobs/README.zh.md) | `@deepseek-ai/dsh-tool-jobs` | 面向模型的后台任务控制，供选择、配置或排查 job_output、job_list、job_kill 与完成通知的用户与维护者阅读。 |

### packages/llm（9）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/llm/deepseek-llm-api-extensions](deepseek-harness/packages/llm/deepseek-llm-api-extensions/README.zh.md) | `@deepseek-ai/dsh-deepseek-llm-api-extensions` | 面向提供方插件的官方 DeepSeek 请求扩展注册表，用于贡献具有生命周期归属的顶层 API 字段。 |
| [packages/llm/llm](deepseek-harness/packages/llm/llm/README.zh.md) | `@deepseek-ai/dsh-llm` | 面向用户与维护者的提供方无关模型调用服务说明：流式发起请求、注册提供方适配器或解析模型元数据。 |
| [packages/llm/llm-deepseek](deepseek-harness/packages/llm/llm-deepseek/README.zh.md) | `@deepseek-ai/dsh-llm-deepseek` | 配置 DeepSeek Messages、推理与图片输入。 |
| [packages/llm/llm-deepseek-account](deepseek-harness/packages/llm/llm-deepseek-account/README.zh.md) | `@deepseek-ai/dsh-llm-deepseek-account` | DeepSeek 账号鉴权、模型列表与模型门控。 |
| [packages/llm/llm-deepseek-api-key](deepseek-harness/packages/llm/llm-deepseek-api-key/README.zh.md) | `@deepseek-ai/dsh-llm-deepseek-api-key` | DeepSeek API-key authentication, model discovery, and the official model listing. |
| [packages/llm/llm-pi-ai](deepseek-harness/packages/llm/llm-pi-ai/README.zh.md) | `@deepseek-ai/dsh-llm-pi-ai` | 面向用户与维护者的 pi-ai 多提供方适配器说明：通过 pi-ai 目录与手工声明网关路由 harness LLM（大语言模型）服务。 |
| [packages/llm/llm-retry](deepseek-harness/packages/llm/llm-retry/README.zh.md) | `@deepseek-ai/dsh-llm-retry` | 面向用户与维护者的重试执行器说明：在持久 agent（智能体）步骤边界上配置按提供方路由的模型请求恢复。 |
| [packages/llm/plugin-package-inventory-deepseek](deepseek-harness/packages/llm/plugin-package-inventory-deepseek/README.zh.md) | `@deepseek-ai/dsh-plugin-package-inventory-deepseek` | 面向发送官方 DeepSeek 请求的部署，说明活跃 Loader 包清单元数据。 |
| [packages/llm/token-meter](deepseek-harness/packages/llm/token-meter/README.zh.md) | `@deepseek-ai/dsh-token-meter` | 面向用户与维护者的具备回放感知的 token 与上下文压力计量说明：评估提示词规模或构建压缩（compaction）与占用显示。 |

### packages/lsp（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/lsp/lsp](deepseek-harness/packages/lsp/lsp/README.zh.md) | `@deepseek-ai/dsh-lsp` | LSP 能力 seam（ctx.lsp）：按文件扩展名选择提供方、四种规范化的代码导航操作与结构化错误，供组合或扩展代码导航的用户与维护者阅读。 |
| [packages/lsp/lsp-stdio](deepseek-harness/packages/lsp/lsp-stdio/README.zh.md) | `@deepseek-ai/dsh-lsp-stdio` | ctx.lsp 的 stdio 语言服务器提供方：配置好的服务器命令、扩展名映射与有边界的临时打开查询，供组合本地代码导航的用户与维护者阅读。 |
| [packages/lsp/tool-lsp](deepseek-harness/packages/lsp/tool-lsp/README.zh.md) | `@deepseek-ai/dsh-tool-lsp` | 面向模型的 lsp 工具：四种只读代码导航操作、从 1 开始的 UTF-16 光标坐标、有边界的结果与悬停文本，供组合模型代码导航的用户与维护者阅读。 |

### packages/mcp（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/mcp/mcp-account](deepseek-harness/packages/mcp/mcp-account/README.zh.md) | `@deepseek-ai/dsh-mcp-account` | 在插件页显示每个 MCP 连接器插件的 OAuth 服务器账号：`ctx.mcpAccounts` 把账号注册到连接器账号注册表，并把 MCP 管理器的状态和授权映射为其区块；授权、退出登录和重启都在 Host 上执行。 |
| [packages/mcp/mcp-client](deepseek-harness/packages/mcp/mcp-client/README.zh.md) | `@deepseek-ai/dsh-mcp-client` | 面向部署方与维护者的 MCP 客户端桥接说明，用于选择、配置或排查连接到外部 MCP 服务器、并将其工具注册到 ctx.tools 的插件。 |
| [packages/mcp/mcp-manager](deepseek-harness/packages/mcp/mcp-manager/README.zh.md) | `@deepseek-ai/dsh-mcp-manager` | MCP 服务器管理器：面向需要在运行时添加、修改、注册、启停、删除、探测并观察 MCP 服务器的部署、插件与管理界面。 |
| [packages/mcp/mcp-resources](deepseek-harness/packages/mcp/mcp-resources/README.zh.md) | `@deepseek-ai/dsh-mcp-resources` | 通过共享工具、显式服务器选择和 agent 作用域访问，按需发现与读取 MCP 资源。 |

### packages/plan（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/plan/plan-mode](deepseek-harness/packages/plan/plan-mode/README.zh.md) | `@deepseek-ai/dsh-plan-mode` | 面向用户与维护者的计划模式说明：用于选择、配置或排查带部署引导、/plan 命令与经用户评审退出的逐 agent（智能体）规划功能。 |

### packages/preset（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/preset/agent-preset](deepseek-harness/packages/preset/agent-preset/README.zh.md) | `@deepseek-ai/dsh-agent-preset` | 在普通 Cordis YAML 中定义 Agent 的子插件列表。可同时声明多个 preset，由会话选择。声明会提前加载，修改只影响之后创建的 Agent。 |
| [packages/preset/agent-preset-registry](deepseek-harness/packages/preset/agent-preset-registry/README.zh.md) | `@deepseek-ai/dsh-agent-preset-registry` | 通过声明式 preset 选择 Agent 的工具、提示词和技能。同一进程可以运行多种组合。配置失败会显示在列表中；现有 Agent 保留已经使用的组合。 |
| [packages/preset/persona](deepseek-harness/packages/preset/persona/README.zh.md) | `@deepseek-ai/dsh-persona` | preset 挂载的可组装人设行，让单个 agent 拥有自己的系统提示词人设，供配置或排查它的用户与维护者阅读。 |

### packages/ptc-runtime（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/ptc-runtime/ptc-runtime](deepseek-harness/packages/ptc-runtime/ptc-runtime/README.zh.md) | `@deepseek-ai/dsh-ptc-runtime` | 抽象 PTC 执行 seam（`ctx.ptcRuntime`），供用户与维护者组合、消费或构建后端，以针对宿主提供的绑定运行一段模型编写的程序。 |
| [packages/ptc-runtime/ptc-runtime-node](deepseek-harness/packages/ptc-runtime/ptc-runtime-node/README.zh.md) | `@deepseek-ai/dsh-ptc-runtime-node` | 在 Node 进程中运行 TypeScript 程序，可选择保留内存，使用会话文件系统沙箱与可配置的执行限制。 |

### packages/sandbox（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/sandbox/sandbox](deepseek-harness/packages/sandbox/sandbox/README.zh.md) | `@deepseek-ai/dsh-sandbox` | 面向用户与维护者的进程沙箱服务约定，用于组合、使用或扩展与宿主共享文件系统和内核的子进程限制机制。 |
| [packages/sandbox/sandbox-local](deepseek-harness/packages/sandbox/sandbox-local/README.zh.md) | `@deepseek-ai/dsh-sandbox-local` | 面向 Linux、macOS 或 Windows 上选择、配置或排查进程隔离的用户与维护者的本地各平台沙箱后端。 |
| [packages/sandbox/sandbox-policy](deepseek-harness/packages/sandbox/sandbox-policy/README.zh.md) | `@deepseek-ai/dsh-sandbox-policy` | 面向需要在各项负责强制执行的能力之间组合、配置或排查文件操作策略的用户与维护者，提供共享的逐调用沙箱策略解析器与当前模型上下文。 |
| [packages/sandbox/sandbox-windows-acl](deepseek-harness/packages/sandbox/sandbox-windows-acl/README.zh.md) | `@deepseek-ai/dsh-sandbox-windows-acl` | 面向 Windows 上选择、配置或排查受限令牌进程隔离的用户与维护者的 Windows 写入限制沙箱后端。 |

### packages/schedule（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/schedule/schedule](deepseek-harness/packages/schedule/schedule/README.zh.md) | `@deepseek-ai/dsh-schedule` | 创建和管理定时指令，将其投递到已有或新建对话。 |
| [packages/schedule/tool-schedule](deepseek-harness/packages/schedule/tool-schedule/README.zh.md) | `@deepseek-ai/dsh-tool-schedule` | 预设作用域的定时任务工具（schedule_create、schedule_list、schedule_view、schedule_edit），基于宿主 ctx.schedule 服务，供选择哪些 agent 可以管理定时任务的部署使用。 |

### packages/sdk（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/sdk/client](deepseek-harness/packages/sdk/client/README.zh.md) | `@deepseek-ai/dsh-sdk-client` | 面向以子进程方式启动 DeepSeek Harness 运行时、并通过 stdio JSON-RPC 驱动 agent（智能体）轮次的调用方的 TypeScript SDK 客户端：DeepSeekHarness 运行 API 与低层 HarnessClient。 |
| [packages/sdk/protocol](deepseek-harness/packages/sdk/protocol/README.zh.md) | `@deepseek-ai/dsh-sdk-protocol` | 面向客户端与服务端实现者的 SDK 协议格式（wire format）说明：Harness 运行时与其 SDK 客户端之间使用的按换行分帧 JSON-RPC 传输，以及具名的请求、结果与通知类型。 |
| [packages/sdk/server](deepseek-harness/packages/sdk/server/README.zh.md) | `@deepseek-ai/dsh-sdk-jsonrpc-server` | 面向让进程外 SDK 客户端在 DeepSeek Harness 运行时中打开会话并驱动 agent 的部署的 stdio JSON-RPC 服务插件。 |

### packages/session-query（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/session-query/session-log-export](deepseek-harness/packages/session-query/session-log-export/README.zh.md) | `@deepseek-ai/dsh-session-log-export` | Web 会话日志 ZIP 导出与 Markdown 复制：Host 流式传输、认证路由、Session Header 操作与 /export 命令。 |
| [packages/session-query/session-query](deepseek-harness/packages/session-query/session-query/README.zh.md) | `@deepseek-ai/dsh-session-query` | 面向消费方与后端作者的统一会话历史查询服务：对实时与持久化会话日志的精确读取、关系追踪与提供方无关过滤。 |
| [packages/session-query/session-query-sqlite](deepseek-harness/packages/session-query/session-query-sqlite/README.zh.md) | `@deepseek-ai/dsh-session-query-sqlite` | 面向部署方与维护者的 SQLite FTS5 会话历史全文搜索后端，用于选择、配置或排查查询服务之上的全文搜索。 |
| [packages/session-query/tool-session-list](deepseek-harness/packages/session-query/tool-session-list/README.zh.md) | `@deepseek-ai/dsh-tool-session-list` | 通过可选的只读工具列出 Workspace 和 Session 元数据，支持分页以及缓存中的标题和活动时间。 |

### packages/session（24）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/session/message-quotes](deepseek-harness/packages/session/message-quotes/README.zh.md) | `@deepseek-ai/dsh-message-quotes` | 提供引用控件与 Markdown blockquote 展示的插件。 |
| [packages/session/session-checkpoint-policy](deepseek-harness/packages/session/session-checkpoint-policy/README.zh.md) | `@deepseek-ai/dsh-session-checkpoint-policy` | 面向用户与维护者的语义会话持久性检查点说明，用于部署不会在崩溃时丢失模型请求或工具副作用的持久化 agent（智能体）。 |
| [packages/session/session-data-persisted](deepseek-harness/packages/session/session-data-persisted/README.zh.md) | `@deepseek-ai/dsh-session-data-persisted` | 面向组合与维护者的持久化 SessionData 服务说明，用于创建、打开、fork 或调试由已挂载会话持久化后端存储的内存 Session 日志。 |
| [packages/session/session-format](deepseek-harness/packages/session/session-format/README.zh.md) | `@deepseek-ai/dsh-session-format` | 纯函数式相邻会话格式规划、无损 JSON 值检查、仅标头迁移与物理编解码分派。 |
| [packages/session/session-format-catalog](deepseek-harness/packages/session/session-format-catalog/README.zh.md) | `@deepseek-ai/dsh-session-format-catalog` | 供持久化读取方使用的构建期静态第一方 Session 格式编解码器与相邻迁移装配。 |
| [packages/session/session-format-v0-to-v1](deepseek-harness/packages/session/session-format-v0-to-v1/README.zh.md) | `@deepseek-ai/dsh-session-format-v0-to-v1` | 冻结的已发布 v0 会话标头、事件与打包行解码器，以及到 v1 的恒等转换。 |
| [packages/session/session-format-v1-to-v2](deepseek-harness/packages/session/session-format-v1-to-v2/README.zh.md) | `@deepseek-ai/dsh-session-format-v1-to-v2` | 冻结的已发布 v1 Session 读取器，以及把 Assistant 流嵌入已发布 v2 事件的基数变化迁移。 |
| [packages/session/session-format-v2-to-v3](deepseek-harness/packages/session/session-format-v2-to-v3/README.zh.md) | `@deepseek-ai/dsh-session-format-v2-to-v3` | 完整的 V2 到 V3 会话转换：系统头节点、经过审计的引用、PTC 与预设名称、规范信封、保留与拒绝规则。 |
| [packages/session/session-format-v3-to-v4](deepseek-harness/packages/session/session-format-v3-to-v4/README.zh.md) | `@deepseek-ai/dsh-session-format-v3-to-v4` | 完整的 V3 到 V4 Session 转换与原生接纳：工具角色结果、生产者来源、父目录、引用重映射及拒绝规则。 |
| [packages/session/session-log-deepseek](deepseek-harness/packages/session/session-log-deepseek/README.zh.md) | `@deepseek-ai/dsh-session-log-deepseek` | 面向启用官方 DeepSeek 请求元数据的部署，增量上传规范会话日志。 |
| [packages/session/session-persistence](deepseek-harness/packages/session/session-persistence/README.zh.md) | `@deepseek-ai/dsh-session-persistence` | 面向用户与维护者的持久会话存储 seam 说明，用于选择持久化后端、恢复会话，或按共享服务约定构建后端。 |
| [packages/session/session-persistence-jsonl](deepseek-harness/packages/session/session-persistence-jsonl/README.zh.md) | `@deepseek-ai/dsh-session-persistence-jsonl` | 面向部署方与维护者的随产品交付 JSONL 会话持久化后端说明，用于选择、配置或排查带可选 Zstandard 压缩的逐会话持久日志。 |
| [packages/session/session-persistence-sqlite](deepseek-harness/packages/session/session-persistence-sqlite/README.zh.md) | `@deepseek-ai/dsh-session-persistence-sqlite` | 在 SQLite 中以每个事件一行的方式保存并重新打开 Session 历史，可用 SQL 查询，导入现有 JSONL 历史，并协调并发的读者与写者。 |
| [packages/session/session-projection](deepseek-harness/packages/session/session-projection/README.zh.md) | `@deepseek-ai/dsh-session-projection` | 面向开发者与维护者的会话投影注册表说明，用于向客户端载体提供日志派生逐会话状态的完整当前值，或维护驱动约定。 |
| [packages/session/session-projection-cache](deepseek-harness/packages/session/session-projection-cache/README.zh.md) | `@deepseek-ai/dsh-session-projection-cache` | 面向部署方与维护者的持久会话投影缓存说明，用于选择、配置或排查持久检查点、零 I/O 列表读取与加速的冷投影折叠。 |
| [packages/session/session-stats](deepseek-harness/packages/session/session-stats/README.zh.md) | `@deepseek-ai/dsh-session-stats` | 面向客户端与维护者的全日志会话计数与墙钟时间说明，用于选择、组合或排查 sessionStats 投影单元。 |
| [packages/session/session-telemetry](deepseek-harness/packages/session/session-telemetry/README.zh.md) | `@deepseek-ai/dsh-session-telemetry` | 面向部署方与后端作者的会话遥测捕获 seam 说明，用于选择上报后端、挂载脱敏规则或实现后端约定。 |
| [packages/session/session-telemetry-otel](deepseek-harness/packages/session/session-telemetry-otel/README.zh.md) | `@deepseek-ai/dsh-session-telemetry-otel` | 面向部署方的 OpenTelemetry 会话遥测后端说明，用于选择模式、配置导出器或排查哪些数据离开本机。 |
| [packages/session/session-title](deepseek-harness/packages/session/session-title/README.zh.md) | `@deepseek-ai/dsh-session-title` | 面向用户与维护者的日志支持型会话标题说明，用于选择标题来源、配置服务或排查标题状态。 |
| [packages/session/session-title-first-prompt-llm](deepseek-harness/packages/session/session-title-first-prompt-llm/README.zh.md) | `@deepseek-ai/dsh-session-title-first-prompt-llm` | 面向用户与维护者的首消息 LLM（大语言模型）会话标题提供方说明，用于选择标题策略或排查自动标题生成。 |
| [packages/session/session-title-llm](deepseek-harness/packages/session/session-title-llm/README.zh.md) | `@deepseek-ai/dsh-session-title-llm` | 面向会话标题提供方的共享模型执行策略：路由、上限、取消、请求记录与流式组装。 |
| [packages/session/session-turn-outline](deepseek-harness/packages/session/session-turn-outline/README.zh.md) | `@deepseek-ai/dsh-session-turn-outline` | 面向组合或调试 turnOutline 投影单元的客户端与维护者的全量轮次大纲说明，支撑整会话轮次导航。 |
| [packages/session/tool-session-control](deepseek-harness/packages/session/tool-session-control/README.zh.md) | `@deepseek-ai/dsh-tool-session-control` | 在 Web profile 中启用 session_send_message，让 Agent 向另一个普通会话发送消息，并在不等待回复的情况下获得接收回执。 |
| [packages/session/working-directory](deepseek-harness/packages/session/working-directory/README.zh.md) | `@deepseek-ai/dsh-working-directory` | 改变一个 Session 的工作目录，同时保留已有进程各自的目录。所选目录可通过回放恢复，并出现在用户上下文中。当前目录消失时，只要原始项目仍然存在，就恢复到原始项目。 |

### packages/settings（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/settings/settings](deepseek-harness/packages/settings/settings/README.zh.md) | `@deepseek-ai/dsh-settings` | 通过 Config 派生表单查看和编辑插件的即时配置。 |

### packages/shared-texture（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/shared-texture/shared-texture](deepseek-harness/packages/shared-texture/shared-texture/README.zh.md) | `@deepseek-ai/dsh-shared-texture` | Host 与 Client 共享纹理 Cordis 服务（ctx.sharedTexture）及纯渲染器桥接类型。 |

### packages/shell（10）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/shell/bash-local](deepseek-harness/packages/shell/bash-local/README.zh.md) | `@deepseek-ai/dsh-bash-local` | 面向部署方与维护者的默认 POSIX Bash 执行器说明，用于选择、配置或排查基于 shell seam 的非隔离命令执行。 |
| [packages/shell/bash-sandbox](deepseek-harness/packages/shell/bash-sandbox/README.zh.md) | `@deepseek-ai/dsh-bash-sandbox` | 面向部署方与维护者的沙箱 Bash 执行器说明，用于选择、配置或排查受限命令执行及其拒绝与升权事实。 |
| [packages/shell/pwsh-local](deepseek-harness/packages/shell/pwsh-local/README.zh.md) | `@deepseek-ai/dsh-pwsh-local` | 面向部署方与维护者的本地 PowerShell 执行器说明，用于选择、配置或排查基于 shell seam 的非隔离 PowerShell 命令执行。 |
| [packages/shell/pwsh-sandbox](deepseek-harness/packages/shell/pwsh-sandbox/README.zh.md) | `@deepseek-ai/dsh-pwsh-sandbox` | 面向部署方与维护者的沙箱 PowerShell 执行器说明，用于选择、配置或排查受限 PowerShell 命令执行及其拒绝事实。 |
| [packages/shell/shell](deepseek-harness/packages/shell/shell/README.zh.md) | `@deepseek-ai/dsh-shell` | 面向开发者与维护者的 shell 执行器 seam 说明，用于选择、组合或实现基于 ctx.shell 的命令执行。 |
| [packages/shell/shell-env](deepseek-harness/packages/shell/shell-env/README.zh.md) | `@deepseek-ai/dsh-shell-env` | 受管 DSH_* shell 环境，供选择、配置或扩展每次模型 shell 调用所运行环境的使用者与维护者阅读。 |
| [packages/shell/tool-bash](deepseek-harness/packages/shell/tool-bash/README.zh.md) | `@deepseek-ai/dsh-tool-bash` | 面向模型的 bash 工具，供选择、配置或排查一次性命令执行、后台任务与沙箱升权的使用者与维护者阅读。 |
| [packages/shell/tool-bash-persistent](deepseek-harness/packages/shell/tool-bash-persistent/README.zh.md) | `@deepseek-ai/dsh-tool-bash-persistent` | 面向模型的持久 bash 工具，供选择、配置或排查跨调用保留的按所有者隔离 shell 状态的使用者与维护者阅读。 |
| [packages/shell/tool-pwsh](deepseek-harness/packages/shell/tool-pwsh/README.zh.md) | `@deepseek-ai/dsh-tool-pwsh` | 面向模型的 pwsh 工具，供选择、配置或排查 Windows 上一次性 PowerShell 执行、后台任务与沙箱升权的使用者与维护者阅读。 |
| [packages/shell/tool-pwsh-persistent](deepseek-harness/packages/shell/tool-pwsh-persistent/README.zh.md) | `@deepseek-ai/dsh-tool-pwsh-persistent` | 面向模型的持久 pwsh 工具，供选择、配置或排查跨调用保留的按所有者隔离 PowerShell 状态的使用者与维护者阅读。 |

### packages/skill（5）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/skill/skill](deepseek-harness/packages/skill/skill/README.zh.md) | `@deepseek-ai/dsh-skill` | skill（技能）提供方注册表，供选择、配置或排查来自任意来源的 skill 如何被合并、解析与加载的用户与维护者阅读。 |
| [packages/skill/skill-filesystem](deepseek-harness/packages/skill/skill-filesystem/README.zh.md) | `@deepseek-ai/dsh-skill-filesystem` | 本地文件系统 skill 提供方，供编写本地 skill 或配置项目、自定义与用户 skill 根目录如何被发现与监视的用户与维护者阅读。 |
| [packages/skill/skill-office](deepseek-harness/packages/skill/skill-office/README.zh.md) | `@deepseek-ai/dsh-skill-office` | 渐进加载的单个 Office 技能，内联精简的创作与工具说明，将渲染、转换和重算交给专用工具。 |
| [packages/skill/tool-skill](deepseek-harness/packages/skill/tool-skill/README.zh.md) | `@deepseek-ai/dsh-tool-skill` | 面向模型的 skill（技能）目录与加载工具，供希望了解 agent（智能体）看到的内容或配置会话 skill 目录的用户与维护者阅读。 |
| [packages/skill/tool-workspace-dependencies](deepseek-harness/packages/skill/tool-workspace-dependencies/README.zh.md) | `@deepseek-ai/dsh-tool-workspace-dependencies` | load_workspace_dependencies 工具：返回随包附带的 Python、Node.js 与 pnpm 的绝对路径，payload 可原地使用或安装到 Harness home。 |

### packages/spill（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/spill/spill](deepseek-harness/packages/spill/spill/README.zh.md) | `@deepseek-ai/dsh-spill` | spill 存储服务：保存超大工具文本或已捕获的会话引用，并返回可用于取回内容的定位信息。 |
| [packages/spill/spill-local](deepseek-harness/packages/spill/spill-local/README.zh.md) | `@deepseek-ai/dsh-spill-local` | 本地文件系统 spill 后端：spill 文本如何保存到私有会话级文件，并用 read 或 grep 取回。 |
| [packages/spill/spill-policy](deepseek-harness/packages/spill/spill-policy/README.zh.md) | `@deepseek-ai/dsh-spill-policy` | 工具结果保留：文字和图片共享 token 预算，并通过完整结果文件恢复省略内容。 |

### packages/ssh（5）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/ssh/fs-ssh](deepseek-harness/packages/ssh/fs-ssh/README.zh.md) | `@deepseek-ai/dsh-fs-ssh` | 面向与 SSH 子进程共享文件的消费方，说明远端文件系统语义。 |
| [packages/ssh/sandbox-ssh](deepseek-harness/packages/ssh/sandbox-ssh/README.zh.md) | `@deepseek-ai/dsh-sandbox-ssh` | 面向使用 SSH 文件系统和子进程提供方的组合，说明远端文件效果限制。 |
| [packages/ssh/ssh](deepseek-harness/packages/ssh/ssh/README.zh.md) | `@deepseek-ai/dsh-ssh` | 面向组合 POSIX 文件、进程与沙箱提供方的部署者，说明 OpenSSH 连接配置及远端辅助进程生命周期。 |
| [packages/ssh/ssh-helper-runtime](deepseek-harness/packages/ssh/ssh-helper-runtime/README.zh.md) | `@deepseek-ai/dsh-ssh-helper-runtime` | 构建并验证内嵌 Node 运行时的 Linux 与 macOS SSH helper 可执行文件。 |
| [packages/ssh/subprocess-ssh](deepseek-harness/packages/ssh/subprocess-ssh/README.zh.md) | `@deepseek-ai/dsh-subprocess-ssh` | 面向 Bash、LSP 及 Node 运行时消费方，说明托管 SSH 子进程与终端行为。 |

### packages/storage（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/storage/storage](deepseek-harness/packages/storage/storage/README.zh.md) | `@deepseek-ai/dsh-storage` | 存储枢纽（ctx.storage）：面向选择、挂载或排查具名存储后端与数据形式设施的组合方与维护者。 |
| [packages/storage/storage-domain](deepseek-harness/packages/storage/storage-domain/README.zh.md) | `@deepseek-ai/dsh-storage-domain` | 领域数据形式（ctx.storageDomain）：面向在存储后端之上选择、挂载或排查经过 schema 校验、发出变更事件的 KV 领域的宿主与维护者。 |
| [packages/storage/storage-json](deepseek-harness/packages/storage/storage-json/README.zh.md) | `@deepseek-ai/dsh-storage-json` | JSON 存储后端：面向在配置根目录下选择、配置或排查整单元文件与逐记录文件的宿主与维护者。 |
| [packages/storage/storage-sqlite](deepseek-harness/packages/storage/storage-sqlite/README.zh.md) | `@deepseek-ai/dsh-storage-sqlite` | SQLite 存储后端：面向在单个数据库文件中选择、配置或排查按行存储文档的 KV 存储的宿主与维护者。 |

### packages/subagent（9）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/subagent/subagent](deepseek-harness/packages/subagent/subagent/README.zh.md) | `@deepseek-ai/dsh-subagent` | 面向用户与维护者的 subagent 委派 seam，用于选择提供方后端、组装委派工具或排查子 agent（智能体）运行问题。 |
| [packages/subagent/subagent-acp](deepseek-harness/packages/subagent/subagent-acp/README.zh.md) | `@deepseek-ai/dsh-subagent-acp` | 面向用户与维护者的进程外 ACP（Agent Client Protocol）subagent 后端，用于选择委派提供方、配置子 ACP agent（智能体）命令或排查远程子 agent 运行问题。 |
| [packages/subagent/subagent-claude-code](deepseek-harness/packages/subagent/subagent-claude-code/README.zh.md) | `@deepseek-ai/dsh-subagent-claude-code` | 面向用户与维护者的一次性 Claude Code subagent 提供方，用于选择产品后端、安装 Profile bundle 或配置无人值守的 Claude Code 委派。 |
| [packages/subagent/subagent-codex](deepseek-harness/packages/subagent/subagent-codex/README.zh.md) | `@deepseek-ai/dsh-subagent-codex` | 面向用户与维护者的一次性 Codex subagent 提供方，用于选择产品后端、安装 Profile bundle 或配置无人值守的 Codex 委派。 |
| [packages/subagent/subagent-dsh-sdk](deepseek-harness/packages/subagent/subagent-dsh-sdk/README.zh.md) | `@deepseek-ai/dsh-subagent-dsh-sdk` | 面向用户与维护者的进程外 SDK subagent 后端，用于选择委派提供方、配置子 Harness 运行时，或排查本地嵌套子 agent（智能体）的运行问题。 |
| [packages/subagent/subagent-fork-in-process](deepseek-harness/packages/subagent/subagent-fork-in-process/README.zh.md) | `@deepseek-ai/dsh-subagent-fork-in-process` | 面向用户与维护者的进程内 fork subagent 后端说明，用于选择、配置或排查以父级已完成轮次作初始内容的子 agent（智能体）。 |
| [packages/subagent/subagent-spawn-in-process](deepseek-harness/packages/subagent/subagent-spawn-in-process/README.zh.md) | `@deepseek-ai/dsh-subagent-spawn-in-process` | 面向用户与维护者的进程内 spawn subagent 后端说明，用于选择、配置或排查全新子级委派。 |
| [packages/subagent/tool-subagent](deepseek-harness/packages/subagent/tool-subagent/README.zh.md) | `@deepseek-ai/dsh-tool-subagent` | 面向模型的 subagent 委派工具，供用户与维护者配置、组合或排查基于 subagent 提供方的委派。 |
| [packages/subagent/tool-subagent-control](deepseek-harness/packages/subagent/tool-subagent-control/README.zh.md) | `@deepseek-ai/dsh-tool-subagent-control` | 通过消息、中断和收件箱等待发现并协调 subagent 树。 |

### packages/subprocess（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/subprocess/subprocess](deepseek-harness/packages/subprocess/subprocess/README.zh.md) | `@deepseek-ai/dsh-subprocess` | 面向组合作者与能力消费方的子进程服务（`ctx.subprocess`）说明：启动、观察并终止受管子进程与终端会话。 |
| [packages/subprocess/subprocess-local](deepseek-harness/packages/subprocess/subprocess-local/README.zh.md) | `@deepseek-ai/dsh-subprocess-local` | 子进程服务的本地宿主提供方：在宿主机器上运行由 OS 所有的受管范围与真实终端会话，并明确披露较弱的 fallback。 |
| [packages/subprocess/win32-process](deepseek-harness/packages/subprocess/win32-process/README.zh.md) | `@deepseek-ai/dsh-win32-process` | 面向实现或排查 Windows ACL 沙箱与普通子进程 Job runner 的维护者，说明底层 Win32 进程原语。 |

### packages/team（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/team/agent-team](deepseek-harness/packages/team/agent-team/README.zh.md) | `@deepseek-ai/dsh-agent-team` | 在开启 Team 的 Session 中通过持久化共享任务板协调 subagent。 |
| [packages/team/tool-agent-team](deepseek-harness/packages/team/tool-agent-team/README.zh.md) | `@deepseek-ai/dsh-tool-agent-team` | 为开启 Team 的 Session提供四个任务板工具和共享任务指导。 |

### packages/telemetry（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/telemetry/otel](deepseek-harness/packages/telemetry/otel/README.zh.md) | `@deepseek-ai/dsh-otel` | 通过共享 Cordis OTel 服务创建独立的 OTLP 上报通道。 |

### packages/terminal（2）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/terminal/terminal](deepseek-harness/packages/terminal/terminal/README.zh.md) | `@deepseek-ai/dsh-terminal` | 面向部署方与消费方的持久终端会话说明，用于选择、组合或扩展限定所有者范围的 ctx.terminals 服务。 |
| [packages/terminal/terminal-bash](deepseek-harness/packages/terminal/terminal-bash/README.zh.md) | `@deepseek-ai/dsh-terminal-bash` | 持久终端会话的随产品交付的 shell 后端：在共享沙箱策略下启动交互式 bash 或 pwsh，带就绪检测与有界逐行输出。 |

### packages/test-support（8）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/test-support/agent-loop-testkit](deepseek-harness/packages/test-support/agent-loop-testkit/README.zh.md) | `@deepseek-ai/dsh-agent-loop-testkit` | 为测试提供先决依赖挂载、生产 AgentLoop 驱动、职责明确的 Agent 桩与 Session fixture。 |
| [packages/test-support/client-runtime](deepseek-harness/packages/test-support/client-runtime/README.zh.md) | `@deepseek-ai/dsh-client-test-runtime` | 面向浏览器功能测试的 jsdom slot 测试运行时，供测试作者针对生产机制检验 slot、存储与渲染。 |
| [packages/test-support/llm-mock-server](deepseek-harness/packages/test-support/llm-mock-server/README.zh.md) | `@deepseek-ai/dsh-llm-mock-server` | 用于在无提供方密钥的情况下测试 LLM（大语言模型）适配器与恢复策略的可通过脚本控制的 Messages 兼容故障服务器，面向测试作者与演示。 |
| [packages/test-support/llm-replay](deepseek-harness/packages/test-support/llm-replay/README.zh.md) | `@deepseek-ai/dsh-llm-replay` | 面向快照测试的无密钥 LLM（大语言模型）回放插件，供测试作者针对已记录模型 transcript（文本记录）启动真实 agent（智能体）。 |
| [packages/test-support/loader-smoke](deepseek-harness/packages/test-support/loader-smoke/README.zh.md) | `@deepseek-ai/dsh-loader-smoke` | 面向无密钥示例冒烟测试的共享子进程与直接 agent（智能体） harness，供测试作者启动真实 Loader 组合。 |
| [packages/test-support/remote-mock](deepseek-harness/packages/test-support/remote-mock/README.zh.md) | `@deepseek-ai/dsh-remote-mock` | Typert Remote 流量的端点具名 mock：一元应答与流脚本的表、活流控制、日志与 Connection 载体面，供测试作者在没有 Host 的情况下启动真实浏览器客户端。 |
| [packages/test-support/session-snapshot](deepseek-harness/packages/test-support/session-snapshot/README.zh.md) | `@deepseek-ai/dsh-session-snapshot` | 面向无密钥 profile 测试的会话日志快照支持：manifest（元数据清单）、身份脱敏、规范化、workspace 检查与协议适配器。 |
| [packages/test-support/tool-testkit](deepseek-harness/packages/test-support/tool-testkit/README.zh.md) | `@deepseek-ai/dsh-tool-testkit` | 在仓库测试和基准测试中定义测试工具，并调用工具流水线或选定的根注册表。 |

### packages/todo（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/todo/tool-todo](deepseek-harness/packages/todo/tool-todo/README.zh.md) | `@deepseek-ai/dsh-tool-todo` | 面向 DeepSeek Harness 会话日志的模型侧 todo_write 工具：整表替换、单一会话归属、todos 投影以及默认关闭的过时列表更新提醒，供选择、配置或排查该工具的用户与维护者阅读。 |

### packages/typert（4）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/typert/generator](deepseek-harness/packages/typert/generator/README.zh.md) | `@deepseek-ai/dsh-typert-generator` | 构建时 Typert 生成器：源代码类型分析、与编译器无关的模型与产物生成，供接入 Typert 发布或消费生成产物的维护者阅读。 |
| [packages/typert/loader](deepseek-harness/packages/typert/loader/README.zh.md) | `@deepseek-ai/dsh-typert-loader` | 生成的 Typert 产物所用的 Loader 集成：已挂载的包如何自动把宿主侧反射与 schema 贡献给运行时注册表。 |
| [packages/typert/protocol](deepseek-harness/packages/typert/protocol/README.zh.md) | `@deepseek-ai/dsh-typert-protocol` | 共享的 Typert Remote 协议：业务包、生成产物、Host Gateway 与 Client API 使用的装饰器、wire 描述符、编解码器与提供方约定。 |
| [packages/typert/registry](deepseek-harness/packages/typert/registry/README.zh.md) | `@deepseek-ai/dsh-typert-registry` | 运行时 Typert 注册表：保存生成的包反射、惰性 Zod schema factory 与 Remote 调用描述符，并按需为消费方解析。 |

### packages/util（26）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/util/atomic-write](deepseek-harness/packages/util/atomic-write/README.zh.md) | `@deepseek-ai/dsh-atomic-write` | 原子文件替换与跨进程写锁，供绝不允许在磁盘上留下不完整、被符号链接劫持或权限过宽内容的包使用。 |
| [packages/util/brand](deepseek-harness/packages/util/brand/README.zh.md) | `@deepseek-ai/dsh-brand` | 供拥有易混淆领域值的包使用的名义字符串与数字类型及无状态构造函数。 |
| [packages/util/bwrap](deepseek-harness/packages/util/bwrap/README.zh.md) | `@deepseek-ai/dsh-util-bwrap` | Bubblewrap（bwrap）参数与 stderr 诊断，在 read-only 或 workspace-write 沙箱策略下限制 Linux 命令的文件写入；由 dsh-sandbox-local 与 dsh-environment 守护进程使用。 |
| [packages/util/chunked-list](deepseek-harness/packages/util/chunked-list/README.zh.md) | `@deepseek-ai/dsh-chunked-list` | 用于 projection state 的不可变的仅追加列表，提供有界追加复制、按插入顺序迭代和 Zod 检查点校验。 |
| [packages/util/code-language](deepseek-harness/packages/util/code-language/README.zh.md) | `@deepseek-ai/dsh-util-code-language` | Client 代码界面与 Host read 卡片共享的唯一「扩展名 → 语法高亮语言」表。 |
| [packages/util/crypto](deepseek-harness/packages/util/crypto/README.zh.md) | `@deepseek-ai/dsh-util-crypto` | 面向替换仅安全上下文可用的 crypto.randomUUID 调用的维护者，说明跨运行时 UUID 生成。 |
| [packages/util/deque](deepseek-harness/packages/util/deque/README.zh.md) | `@deepseek-ai/dsh-deque` | 供 Host 和浏览器包使用的环形双端队列，提供摊销常数时间的队列操作、已移除条目的即时释放和有界空闲存储。 |
| [packages/util/error](deepseek-harness/packages/util/error/README.zh.md) | `@deepseek-ai/dsh-error` | 无依赖的 HarnessError 基类，其稳定 code 让工具结果、重试与回放能够按失败类别路由。 |
| [packages/util/file-drag](deepseek-harness/packages/util/file-drag/README.zh.md) | `@deepseek-ai/dsh-util-file-drag` | Web 与 Desktop 共用的导出文件名及原生文件拖放请求。 |
| [packages/util/file-operations](deepseek-harness/packages/util/file-operations/README.zh.md) | `@deepseek-ai/dsh-util-file-operations` | 文件系统提供方共享的 ctx.fs 文件规则：基于机器的 node:fs/promises 执行 realpath 解析、版本防护、原子发布、UTF-8 文本检查、字面量编辑、补丁、删除与移动。 |
| [packages/util/home-paths](deepseek-harness/packages/util/home-paths/README.zh.md) | `@deepseek-ai/dsh-home-paths` | DeepSeek Harness 主目录、其 config、data、state、cache 与 backup 类别路径以及共享 agent 配置根目录的共享解析，以及波浪号展开与稳定监听路径。 |
| [packages/util/http-proxy](deepseek-harness/packages/util/http-proxy/README.zh.md) | `@deepseek-ai/dsh-http-proxy` | Harness 的出站 HTTP 代理支持：从启动环境解析出的一份策略，如何覆盖到 Node fetch 本来会直连的每一个请求。 |
| [packages/util/launch-environment](deepseek-harness/packages/util/launch-environment/README.zh.md) | `@deepseek-ai/dsh-launch-environment` | 本次运行环境的不可变快照，记住每个值来自哪一层；供必须以不信任压平 process.env 的方式解析面向用户值的包使用。 |
| [packages/util/lazy-require](deepseek-harness/packages/util/lazy-require/README.zh.md) | `@deepseek-ai/dsh-lazy-require` | 按调用方解析并惰性加载 CommonJS 兼容的 Host 依赖，使应用启动时不初始化尚未使用的依赖。 |
| [packages/util/native-command](deepseek-harness/packages/util/native-command/README.zh.md) | `@deepseek-ai/dsh-native-command` | 宿主原生命令与路径打开工具，提供无 shell 执行、取消、桌面探测与 WSL 路径交接。 |
| [packages/util/official-bundles](deepseek-harness/packages/util/official-bundles/README.zh.md) | `@deepseek-ai/dsh-official-bundles` | 由安装方持有的官方 dsh 组合包列表（随附 profile 模板、默认列表，以及可选、按需、连接器和已退役的组合包），以及插件管理器保护和展示的包。 |
| [packages/util/output-retention](deepseek-harness/packages/util/output-retention/README.zh.md) | `@deepseek-ai/dsh-output-retention` | 为必须限制返回上下文量的工具提供有界的面向模型输出：项与文本 retainer，以及标准化的省略页脚。 |
| [packages/util/package-manifest](deepseek-harness/packages/util/package-manifest/README.zh.md) | `@deepseek-ai/dsh-package-manifest` | 包身份、运行时要求和 DSH 插件元数据的共享 TypeScript 声明。 |
| [packages/util/plugin-detail](deepseek-harness/packages/util/plugin-detail/README.zh.md) | `@deepseek-ai/dsh-plugin-detail` | 无状态的插件详细介绍文档选择：meta.detail 或 README 的顺序、语言回退、图片路径，以及本地和 npm CDN 文件来源。 |
| [packages/util/plugin-market-index](deepseek-harness/packages/util/plugin-market-index/README.zh.md) | `@deepseek-ai/dsh-plugin-market-index` | 供 DSH 读取器和索引生成器使用的插件市场索引格式 1 校验与安装参数。 |
| [packages/util/ripgrep](deepseek-harness/packages/util/ripgrep/README.zh.md) | `@deepseek-ai/dsh-util-ripgrep` | 通过组合的子进程提供方运行打包的 ripgrep，为文件搜索消费方提供有界流式读取。 |
| [packages/util/text-search](deepseek-harness/packages/util/text-search/README.zh.md) | `@deepseek-ai/dsh-util-text-search` | 面向为内存列表添加搜索框或过滤器的维护者，说明多语言模糊搜索索引。 |
| [packages/util/time](deepseek-harness/packages/util/time/README.zh.md) | `@deepseek-ai/dsh-util-time` | 为拥有时间行为的调用方提供严格时刻与时区解析、毫秒跨度及有界 Cron/RRULE 重复计算。 |
| [packages/util/timeout](deepseek-harness/packages/util/timeout/README.zh.md) | `@deepseek-ai/dsh-timeout` | 共享超时运算、截止时间融合与超时和取消分类，供需要限制调用方超时提示、启动 deadline 并在之后区分二者的能力使用。 |
| [packages/util/values](deepseek-harness/packages/util/values/README.zh.md) | `@deepseek-ai/dsh-util-values` | 供运行时包使用的无损 JSON 校验、分离式快照、深度冻结、结构相等与穷尽联合类型辅助函数。 |
| [packages/util/workspace-path](deepseek-harness/packages/util/workspace-path/README.zh.md) | `@deepseek-ai/dsh-util-workspace-path` | 浏览器安全的 Workspace 路径辅助函数：拼接相对路径、缩写 POSIX 主目录并生成显示标题。 |

### packages/web（5）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/web/tool-web](deepseek-harness/packages/web/tool-web/README.zh.md) | `@deepseek-ai/dsh-tool-web` | 构建于 ctx.web 之上的面向模型 web 工具（web_search、web_fetch）：部署方如何启用、配置并观察模型看到的搜索与抓取工具。 |
| [packages/web/web](deepseek-harness/packages/web/web/README.zh.md) | `@deepseek-ai/dsh-web` | web 访问服务（ctx.web）：部署方与插件作者如何通过可互换的提供方搜索 web 与抓取 URL，以及统一的选择策略与错误词汇。 |
| [packages/web/web-deepseek-api](deepseek-harness/packages/web/web-deepseek-api/README.zh.md) | `@deepseek-ai/dsh-web-deepseek-api` | DeepSeek Search 与 Fetch API 提供者、共享的鉴权与传输层、端点配置及标准化结果。 |
| [packages/web/web-fetch-http](deepseek-harness/packages/web/web-fetch-http/README.zh.md) | `@deepseek-ai/dsh-web-fetch-http` | ctx.web 的匿名 HTTP(S) 抓取后端：部署方如何挂载有界的 URL 抓取，含同源重定向与仅文本解码。 |
| [packages/web/web-search-deepseek](deepseek-harness/packages/web/web-search-deepseek/README.zh.md) | `@deepseek-ai/dsh-web-search-deepseek` | ctx.web 的 DeepSeek 搜索提供方：部署方如何通过 Anthropic 兼容 Messages API 挂载 DeepSeek 原生 web 搜索，并逐次解析凭据。 |

### packages/workflow（3）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/workflow/tool-workflow](deepseek-harness/packages/workflow/tool-workflow/README.zh.md) | `@deepseek-ai/dsh-tool-workflow` | 面向模型的工作流工具：运行扇出 subagent 的 JavaScript 编排脚本，供选择或配置模型驱动编排的用户与维护者阅读。 |
| [packages/workflow/workflow](deepseek-harness/packages/workflow/workflow/README.zh.md) | `@deepseek-ai/dsh-workflow` | 工作流编排能力：运行由模型编写的、扇出 subagent 的脚本，供选择或构建在 ctx.workflowEngine 之上的用户与维护者阅读。 |
| [packages/workflow/workflow-ptc](deepseek-harness/packages/workflow/workflow-ptc/README.zh.md) | `@deepseek-ai/dsh-workflow-ptc` | 通过共享的沙箱化 PTC Node 进程运行时执行工作流编排，保留工作流钩子、subagent 路由和调用方拥有的取消能力。 |

### packages/workspace（1）

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [packages/workspace/workspace](deepseek-harness/packages/workspace/workspace/README.zh.md) | `@deepseek-ai/dsh-workspace` | 面向选择、挂载或排查持久 workspace 记录与会话头校验成员资格的宿主的 Workspace 实体注册表（ctx.workspaceRegistry）说明。 |

### 原生扩展、上游源码和其他工作区

| 工作区路径 | 包名 | 职责或用途 |
| --- | --- | --- |
| [benchmarks](deepseek-harness/benchmarks/package.json) | `@deepseek-ai/dsh-benchmarks` | 性能基准，覆盖长会话、浏览器交互、终端和流式重连等场景。 |
| [native/system](deepseek-harness/native/system/README.zh.md) | `@deepseek-ai/node-addon-system-workspace` | 为 Linux 进程隔离与 POSIX 会话写锁提供预编译系统原语。 |
| [native/system/packages/darwin-arm64](deepseek-harness/native/system/packages/darwin-arm64/README.zh.md) | `@deepseek-ai/node-addon-system-darwin-arm64` | 为 macOS arm64 POSIX 锁提供预编译 system.node。 |
| [native/system/packages/darwin-x64](deepseek-harness/native/system/packages/darwin-x64/README.zh.md) | `@deepseek-ai/node-addon-system-darwin-x64` | 为 macOS x64 POSIX 锁提供预编译 system.node。 |
| [native/system/packages/entry](deepseek-harness/native/system/packages/entry/README.zh.md) | `@deepseek-ai/node-addon-system` | 预编译 Landlock 启动器与异步 POSIX flock 的 JavaScript 入口。 |
| [native/system/packages/linux-arm64](deepseek-harness/native/system/packages/linux-arm64/README.zh.md) | `@deepseek-ai/node-addon-system-linux-arm64` | 为 Linux arm64 提供预编译 Landlock 启动器和 POSIX flock addon。 |
| [native/system/packages/linux-x64](deepseek-harness/native/system/packages/linux-x64/README.zh.md) | `@deepseek-ai/node-addon-system-linux-x64` | 为 Linux x64 提供预编译 Landlock 启动器和 POSIX flock addon。 |
| [python/sdk-runtime](deepseek-harness/python/sdk-runtime/README.zh.md) | `dsh-python-runtime-closure` | Python 配套运行时的部署依赖清单。 |
| [vendor/cordis](deepseek-harness/vendor/cordis/package.json) | `@deepseek-ai/cordis` | Cordis 插件框架 |
| [vendor/cosmokit](deepseek-harness/vendor/cosmokit/package.json) | `@deepseek-ai/cosmokit` | 通用工具函数 |
| [vendor/element](deepseek-harness/vendor/element/package.json) | `@deepseek-ai/cordis-element` | 元素表示与处理 |
| [vendor/fetch-file](deepseek-harness/vendor/fetch-file/package.json) | `@deepseek-ai/cordis-fetch-file` | 本地文件读取适配 |
| [vendor/group](deepseek-harness/vendor/group/package.json) | `@deepseek-ai/cordis-plugin-group` | 插件分组 |
| [vendor/hmr](deepseek-harness/vendor/hmr/package.json) | `@deepseek-ai/cordis-plugin-hmr` | 热更新 |
| [vendor/http](deepseek-harness/vendor/http/package.json) | `@deepseek-ai/cordis-plugin-http` | HTTP 能力 |
| [vendor/im/adapter-lark](deepseek-harness/vendor/im/adapter-lark/package.json) | `@deepseek-ai/cordis-plugin-im-adapter-lark` | 飞书适配器 |
| [vendor/im/adapter-qq](deepseek-harness/vendor/im/adapter-qq/package.json) | `@deepseek-ai/cordis-plugin-im-adapter-qq` | QQ 适配器 |
| [vendor/im/adapter-telegram](deepseek-harness/vendor/im/adapter-telegram/package.json) | `@deepseek-ai/cordis-plugin-im-adapter-telegram` | Telegram 适配器 |
| [vendor/im/core](deepseek-harness/vendor/im/core/package.json) | `@deepseek-ai/cordis-plugin-im-core` | 即时通信核心 |
| [vendor/im/element](deepseek-harness/vendor/im/element/package.json) | `@deepseek-ai/satori-element` | 消息元素 |
| [vendor/im/markdown](deepseek-harness/vendor/im/markdown/package.json) | `@deepseek-ai/cordis-plugin-im-markdown` | 消息 Markdown 处理 |
| [vendor/include](deepseek-harness/vendor/include/package.json) | `@deepseek-ai/cordis-plugin-include` | 配置引入 |
| [vendor/loader](deepseek-harness/vendor/loader/package.json) | `@deepseek-ai/cordis-plugin-loader` | 插件加载器 |
| [vendor/logger-console](deepseek-harness/vendor/logger-console/package.json) | `@deepseek-ai/cordis-plugin-logger-console` | 控制台日志 |
| [vendor/schemastery](deepseek-harness/vendor/schemastery/package.json) | `@deepseek-ai/schemastery` | 配置模式与校验 |
| [vendor/timer](deepseek-harness/vendor/timer/package.json) | `@deepseek-ai/cordis-plugin-timer` | 定时器 |
| [website](deepseek-harness/website/package.json) | `@deepseek-ai/website` | VitePress 文档网站，含站点配置、静态资源和测试。 |
