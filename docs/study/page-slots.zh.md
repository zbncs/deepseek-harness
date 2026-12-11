# DeepSeek Harness 页面插槽指南

[English](page-slots.md) | 中文

## 概要

页面插件可以把组件放到主区域、左右侧栏、设置页和会话界面。本文沿内置待办页追踪一个插槽从声明到显示的完整过程，并提供常用插槽和源码行号，便于给自己的页面选择注册位置。

## 目录

- [插槽从哪里来](#slot-origin)
- [追踪待办页如何显示](#todo-example)
- [常用插槽](#common-slots)
- [查询完整清单与排查](#lookup)

<a id="slot-origin"></a>
## 插槽从哪里来

`ctx.slots` 是浏览器端 Cordis 服务。 `ui-renderer` 创建 `SlotRegistry`，其构造函数通过 `super(ctx, 'slots')` 声明服务名。页面插件可以在 `export const inject` 中声明依赖 `slots`，然后在 `apply(ctx)` 中访问它。 [创建服务](../../packages/client/ui-renderer/src/client/index.ts#L68) · [服务名](../../packages/client/ui-renderer/src/client/registry.ts#L179)

`ui-slots` 提供 `SlotMap` 接口，各功能包通过 TypeScript 声明合并补充插槽名、种类、作用域和组件参数。运行时由拥有渲染位置的组件在其注册选项 `children` 中声明子插槽。子声明生效后，其他插件可以向该位置注册内容，所有者则通过收到的 `renderSlot` 或 `renderSlotChain` 渲染它。 [SlotMap](../../packages/client/ui-slots/src/client/index.ts#L26) · [声明与生命周期](../subsystems/slots.zh.md)

`root` 是框架内建的起点。渲染器调用 `ctx.slots.renderSlot('root', {})`，而 `ui-layout` 往 `root` 注册应用布局并声明 `sidebar`、`main`、`rightbar` 等子插槽。后续插件沿这棵声明树提供内容或继续声明子插槽。 [内建 root](../../packages/client/ui-slots/src/client/index.ts#L1083) · [根渲染入口](../../packages/client/ui-renderer/src/client/app.tsx#L21) · [布局注册](../../packages/client/ui-layout/src/client/index.ts#L202)

<a id="todo-example"></a>
## 追踪待办页如何显示

1. 右侧栏在 `contract/slots.ts` 中将 `sidebar.right.pane.tab` 声明为 `keyed`，作用域为 `session`。同一位置可容纳不同标签正文，渲染时再按键选择。 [正文类型](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L59)
2. 右侧栏插件向 `rightbar` 注册 `RightbarRoot`，并声明 `rightbar.session`。注册会话侧栏组件时，它在 `children` 中声明标签正文与标题插槽。 [运行时声明](../../packages/client/ui-sidebar-right/src/client/index.ts#L236)
3. 待办插件调用 `sidebarRightTabs.register()`，以 `workspace-todo` 为标签 `kind`，以包名为标签定义的 `id`，并贡献「开始」页入口。随后用 `ctx.slots.inject()` 等待正文插槽生效，在回调里用同一包名作为 `key` 注册 `TodoPage`。插槽声明撤销时，回调里的注册也会清理。 [标签定义](../../packages/client/ui-silder-todo-list/src/client/index.ts#L34) · [正文注册](../../packages/client/ui-silder-todo-list/src/client/index.ts#L52)
4. 点击「开始」里的待办入口时，引导页调用 `openTab(kind, { replaceTab: true })`。右侧栏根据 `tab.kind` 找到定义，再把 `definition?.id ?? tab.kind` 作为 `entryKey` 传给 `renderSlot`。这个键匹配待办正文注册的 `key`，于是渲染 `TodoPage`。 [入口点击](../../packages/client/ui-sidebar-right/src/client/tabs/guide/GuideBody.tsx#L140) · [正文分派](../../packages/client/ui-sidebar-right/src/client/shell/SidebarRight.tsx#L225)

<a id="common-slots"></a>
## 常用插槽

| 页面位置 | 插槽名 | 种类 | 声明位置 |
| --- | --- | --- | --- |
| 主区域 | `main` | `keyed` | [ui-layout 75](../../packages/client/ui-layout/src/client/index.ts#L75) |
| 左侧导航与底部操作 | `sidebar.panellist`、`sidebar.footer.action` | `list` | [ui-sidebar 53](../../packages/client/ui-sidebar/src/client/contract/slots.ts#L53) |
| 右侧标签正文和标题 | `sidebar.right.pane.tab`、`sidebar.right.pane.tab.title` | `keyed` | [ui-sidebar-right 59](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L59) |
| 右侧「开始」引导页自定义入口 | `sidebar.right.tab.guide.entry` | `keyed` | [ui-sidebar-right 93](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L93) |
| 右侧「开始」引导页操作和标签菜单 | `sidebar.right.tab.guide.actions`、`sidebar.right.tab.menu.item` | `list` | [ui-sidebar-right 91](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L91) |
| 设置页章节和通用设置项 | `settings.section`、`settings.general.group`、`settings.general.item` | `list` | [ui-settings 80](../../packages/client/ui-settings/src/client/contract/slots.ts#L80) |
| 会话顶部操作 | `conversation.session.header.actions`、`conversation.session.header.utilities` | `list` | [ui-conversation 254](../../packages/client/ui-conversation/src/client/contract/slots.ts#L254) |
| 会话输入区 | `conversation.input.left`、`conversation.input.right`、`conversation.input.dock`、`conversation.input.overlay` | `list` | [ui-conversation 309](../../packages/client/ui-conversation/src/client/contract/slots.ts#L309) |
| 聊天消息正文 | `conversation.chat.node` | `keyed` | [ui-chat 471](../../packages/client/ui-chat/src/client/contract/slots.ts#L471) |
| 聊天消息操作 | `conversation.chat.assistant-actions`、`conversation.chat.user-actions` | `list` | [ui-chat 523](../../packages/client/ui-chat/src/client/contract/slots.ts#L523) |
| 应用浮层 | `shell.overlay` | `list` | [ui-layout 107](../../packages/client/ui-layout/src/client/index.ts#L107) |

`list` 注册用 `id` 区分条目，用 `order` 排序。`keyed` 注册用 `key` 匹配所有者传入的 `entryKey`。`single` 渲染一个生效组件。`chain` 按条件选择一个组件，`hoc` 用组件包裹所有者传入的内容。 [种类定义](../subsystems/slots.zh.md)

`root` 作用域用于应用级位置，`session` 要求会话上下文，`session-maybe` 允许会话上下文缺省。注册前可以在对应的 `SlotMap` 条目查看作用域和组件参数。 [作用域与组件参数](../subsystems/slots.zh.md)

<a id="lookup"></a>
## 查询完整清单与排查

- 按名称查生成的 `CLIENT_SLOT_API`。每项记录注册参数、组件 props、插槽声明者和已知实现。实际 Web profile 中可用的插槽取决于已启用的插件和已生效的父声明。 [完整源码目录](../../packages/extensions/cordis-client-runner/src/client/slot-catalog.ts#L85)
- 在浏览器开发者工具里检查 `data-slot` 或 `data-slot-item`，用 `data-plugin` 确认当前渲染内容的提供包。 [DOM 属性说明](../subsystems/slots.zh.md)
- 组件注册后未显示时，依次查父组件的 `children`、拥有者的 `renderSlot` 调用，以及 `keyed` 插槽的 `entryKey` 是否匹配注册的 `key`。 [运行时注册检查](../../packages/client/ui-slots/src/client/index.ts#L1268)
