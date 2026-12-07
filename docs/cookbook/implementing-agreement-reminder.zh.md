# 实现登录后的协议提醒弹窗

[English](implementing-agreement-reminder.md) | 中文

## 概述

按本指南从 Web profile 追踪到浏览器里的弹窗。本例在当前 Web 页面观察到同一次 DeepSeek 登录从进行中变成成功后显示协议提醒。用户可以打开正式条款或关闭弹窗，下一次登录可以再次提醒。

## 目录

- [1. 准备 Host 和 Client 入口](#prepare-the-entrypoints)
- [2. 把插件加入 Web profile](#compose-the-web-profile)
- [3. 在 Client 入口准备文案和状态](#prepare-the-client)
- [4. 监听账号事件并判断何时打开](#handle-account-events)
- [5. 注册全局 Slot 并连接 React](#connect-the-slot)
- [6. 渲染弹窗并处理关闭](#render-and-dismiss)
- [7. 验证并排查](#verify)

<a id="prepare-the-entrypoints"></a>

## 1. 准备 Host 和 Client 入口

以 `packages/client/ui-agreement-reminder` 为例。Host 在配置条目启用时加载包根导出，执行 `src/index.ts` 中的空 `apply()`。浏览器逻辑从 `src/client/index.ts` 进入，组件、样式和文案分别由 `AgreementReminder.tsx`、`AgreementReminder.module.css` 和 `locales.ts` 提供。 [Host 入口](../../packages/client/ui-agreement-reminder/src/index.ts) · [Client 入口](../../packages/client/ui-agreement-reminder/src/client/index.ts)

在包的 `package.json` 中，用 `dsh.client.platform: "web"` 声明浏览器入口，令 `./client` 导出指向 `lib/client.js`。包的 TypeScript 项目先产出 `lib/types` 下的 JavaScript，中间产物再由 `tsdown.config.ts` 中的 `clientBundle` 打包。构建配置开头的 Node 类型引用让编辑器在解析 `import.meta.dirname` 时可以找到它的声明。 [包清单](../../packages/client/ui-agreement-reminder/package.json) · [构建配置](../../packages/client/ui-agreement-reminder/tsdown.config.ts)

<a id="compose-the-web-profile"></a>

## 2. 把插件加入 Web profile

在根 `tsconfig.client.json` 添加包的项目引用，让它参与 Client 编译。在 Web bundle 的 `package.json` 添加 `workspace:*` 依赖，让 profile 可以解析包名。最后在 Web bundle 的 patch 中添加一条插件行。下面是该行的独立 patch 写法。 [Client 项目引用](../../tsconfig.client.json) · [Web bundle 依赖](../../packages/bundle/web-app/package.json) · [Web bundle patch](../../packages/bundle/web-app/cordis.patch.yml)

```yaml
- insert:
    - id: ui-agreement-reminder
      name: '@deepseek-ai/dsh-client-ui-agreement-reminder'
```

Loader 根据行的 `name` 加载 Host 入口。浏览器模块系统扫描已启用的包条目，按 `dsh.client` 加载 `./client`，然后在浏览器的 Cordis 上下文中执行 Client 入口。配置 ID `ui-agreement-reminder` 用于标识 profile 条目，稍后注册的 `account.agreement-reminder` 用于标识 Slot 中的组件。 [客户端模块系统](../../packages/client/modules/README.zh.md)

<a id="prepare-the-client"></a>

## 3. 在 Client 入口准备文案和状态

在 Client 入口声明 `inject = ['accountUi', 'locale', 'slots']`。Cordis 等账号状态服务、语言服务和 Slot 注册表就绪，再调用 `apply()`。 `apply()` 通过 `ctx.effect()` 注册 `agreementReminder` 字典，字典随插件卸载而撤销。中文界面使用中文协议地址，其他界面语言使用英文协议地址。 [Client 依赖与字典注册](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [多语言字典](../../packages/client/ui-agreement-reminder/src/client/locales.ts)

在同一次 `apply()` 中创建两个值。`open = createSnapshotStore(false)` 保存弹窗是否打开，React 会订阅它。`pendingAttemptId` 是普通局部变量，用来记住当前页面观察到的登录尝试。账号事件处理函数用它决定是否调用 `open.set(true)`。两者跟随本次插件激活，初始状态是关闭且没有待处理的尝试。 [状态存储包](../../packages/client/store/README.zh.md) · [状态变量](../../packages/client/ui-agreement-reminder/src/client/index.ts)

<a id="handle-account-events"></a>

## 4. 监听账号事件并判断何时打开

账号 UI 通过 `remote.account.watch()` 接收 Host 发布的账号快照，并在 Client 中发出 `account-ui/change`。提醒插件用 `ctx.on('account-ui/change', update)` 订阅，然后立即调用 `update(ctx.accountUi.getSnapshot())` 读取当前值。这样插件在登录已经进行时加载，也有机会记住待完成的尝试。 [账号 UI 事件来源](../../packages/client/ui-settings-account/src/client/index.ts) · [提醒插件监听](../../packages/client/ui-agreement-reminder/src/client/index.ts)

`update()` 先检查账号状态流是否失败，以及账号是否有已保存凭据。有失败或无凭据时关闭弹窗。状态流失败时立即结束这次处理，保留之前记下的尝试 ID。收到可用快照时，按下表处理登录阶段。 [账号状态类型](../../packages/client/ui-settings-account/src/client/account-ui.ts) · [登录尝试类型](../../packages/account/deepseek-account/src/types.ts)

| 快照里的登录阶段 | `pendingAttemptId` 的变化 | 弹窗的变化 |
|---|---|---|
| `initializing`、`waiting-browser`、`exchanging` 或 `committing` | 记下 `attempt.id` | 继续等成功 |
| `succeeded` | 先比较当前 ID，再清空待处理 ID | ID 一致且状态为 `credential-stored` 时打开 |
| `cancelled`、`expired`、`failed` 或没有尝试 | 清空待处理 ID | 这些阶段不会触发打开 |

例如，账号 UI 先收到尝试 `A` 的 `committing`，再收到同一个 `A` 的 `succeeded`。第二条快照会打开弹窗并消耗待处理 ID。之后重复收到成功快照时，已清空的 ID 使打开条件无法再次成立。刷新后如果首条快照已是登录完成或只有已保存的登录态，新的插件实例也没有匹配的待处理 ID，弹窗保持关闭。 [状态判断与去重](../../packages/client/ui-agreement-reminder/src/client/index.ts)

<a id="connect-the-slot"></a>

## 5. 注册全局 Slot 并连接 React

应用外壳声明 `shell.overlay`，并通过 `renderSlot('shell.overlay', {})` 渲染它。提醒插件先用 `ctx.slots.inject('shell.overlay', ...)` 等待声明生效，再用 `ctx.slots.register(..., AgreementReminder)` 把组件加入该位置。因为该位置处于应用外壳，弹窗与当前聊天会话独立。 [Slot 声明](../../packages/client/ui-layout/src/client/index.ts) · [外壳的渲染位置](../../packages/client/ui-layout/src/client/AppFrame.tsx) · [弹窗注册](../../packages/client/ui-agreement-reminder/src/client/index.ts)

注册项的 `inject` 返回 `{ hooks: { open }, dismiss }`。Slot 渲染器把 `hooks.open` 包装为 React 的 `useOpen`，底层用 store 的 `subscribe()` 和 `getSnapshot()` 连接 React。`dismiss` 作为普通 props 回调传入组件，并在调用时写入 `open.set(false)`。 [Slot 注入绑定](../../packages/client/ui-renderer/src/client/scoped-slots.tsx) · [React 订阅](../../packages/client/ui-renderer/src/client/bind.ts)

<a id="render-and-dismiss"></a>

## 6. 渲染弹窗并处理关闭

`AgreementReminder` 调用 `useOpen(value => value)` 读取布尔值，并把它传给共享 `Modal`。值为 `false` 时，`Modal` 返回 `null`。值为 `true` 时，`Modal` 将对话框和遮罩渲染到 `document.body`。组件用 `t()` 读取标题、描述、协议链接和按钮文案。 [弹窗组件](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) · [Modal 渲染](../../packages/client/ui-primitives/src/client/Modal.tsx)

「我知道了」直接调用 `dismiss`。关闭按钮、Escape 和遮罩点击经 `Modal.onClose` 调用同一个回调。store 发布 `false` 时，React 重新渲染并移除弹窗。关闭只影响本次页面提醒，产品行为是告知用户协议链接。一次登录到关闭的时序如下。

```mermaid
sequenceDiagram
    participant Host as deepseekAccount (Host)
    participant Account as ui-settings-account (Client)
    participant Reminder as ui-agreement-reminder (Client)
    participant Renderer as Slot renderer / React
    Host-->>Account: account/watch snapshot, attempt A in progress
    Account-->>Reminder: account-ui/change
    Note over Reminder: pendingAttemptId = A
    Host-->>Account: credential-stored + succeeded, attempt A
    Account-->>Reminder: account-ui/change
    Reminder->>Reminder: Clear pendingAttemptId
    Reminder-->>Renderer: open.set(true)
    Renderer->>Renderer: useOpen() → Modal
    Renderer->>Reminder: dismiss()
    Reminder-->>Renderer: open.set(false)
```

<a id="verify"></a>

## 7. 验证并排查

在仓库根目录运行 Client 测试。用例通过实际 Slot 渲染器挂载提醒，以模拟账号快照验证打开条件、关闭、重复成功快照、下一次登录，以及登录恢复、取消、过期和失败。 [Client 测试](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

```sh
pnpm exec vitest run packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx
```

在当前构建的 Web profile 中，从应用的账号菜单打开登录，完成授权后回到发起登录的页面。检查提醒是否出现、协议链接是否正确、关闭后是否消失，以及刷新页面后是否保持关闭。端到端用例使用本地 OAuth fixture 验证这条路径。 [Web 源码运行方式](../../README.zh.md#run-from-source) · [登录端到端测试](../../apps/web/tests/account-login.e2e.ts)

| 现象 | 先检查哪里 |
|---|---|
| 断点进不了 Client `apply()` | Web patch 条目是否启用、bundle 依赖是否可解析、`./client` 指向的产物是否最新，以及三个注入服务是否已就绪 |
| 能进入 `apply()`，但收不到成功更新 | 在账号 UI 的 `account-ui/change` 发送处和提醒的 `update()` 各打一个断点，观察 `view.status`、`attempt.phase` 和 `attempt.id` |
| 已调用 `open.set(true)`，页面还是没有弹窗 | 确认 `shell.overlay` 已声明并渲染，检查 Slot 注册里 `hooks.open` 注入的是否为事件回调正在写入的 store |
| 关闭后又弹出 | 从 `dismiss()` 和下一次 `update()` 追踪是否出现了新的尝试 ID，以及成功分支是否已清除旧 ID |
