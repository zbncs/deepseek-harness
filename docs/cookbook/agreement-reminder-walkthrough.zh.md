# 从协议弹窗理解 Web UI 插件

[English](agreement-reminder-walkthrough.md) | 中文

## 概述

用登录后的协议弹窗练习读懂 Web UI 插件。沿着 Web profile 加载、账号事件、弹窗状态和 React 渲染这条路径追踪一次登录，再用同样的步骤接入自己的功能。

## 目录

- [从 Web profile 找到浏览器入口](#load-the-plugin)
- [追踪一次登录到弹窗关闭](#follow-a-sign-in)
- [写下一个插件](#build-the-next-plugin)
- [Client store 函数与示例](#client-store-functions)

<a id="load-the-plugin"></a>

## 1. 从 Web profile 找到浏览器入口

先在 Web bundle 的 `cordis.patch.yml` 找到 `ui-agreement-reminder`，再看该包的 `package.json`。Host 通过包根入口加载插件，纯 UI 插件的 Host `apply()` 是空函数。客户端模块加载器根据 `dsh.client` 找到 `./client` 导出的 `lib/client.js`，然后由浏览器里的 Cordis 执行 Client 的 `apply()`。 [Web bundle 配置](../../packages/bundle/web-app/cordis.patch.yml) · [包清单](../../packages/client/ui-agreement-reminder/package.json) · [客户端模块加载](../../packages/client/modules/README.zh.md)

### 创建可订阅的弹窗状态

`createSnapshotStore` 来自仓库内的 `@deepseek-ai/dsh-client-store` 包。这个插件在 `package.json` 的 `devDependencies` 中声明它，并在 Client 的 `apply()` 内创建 store，让账号事件回调和弹窗组件共享同一个值。参数 `false` 是初始值，TypeScript 根据它推断出 store 保存的是布尔值。 [状态存储包](../../packages/client/store/README.zh.md) · [插件依赖](../../packages/client/ui-agreement-reminder/package.json) · [提醒插件入口](../../packages/client/ui-agreement-reminder/src/client/index.ts)

```ts client
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

const open = createSnapshotStore(false)
console.log(open.getSnapshot()) // false
open.set(true)
console.log(open.getSnapshot()) // true
```

`getSnapshot()` 读取当前值，`set(value)` 写入新值，`subscribe(listener)` 让监听器在值变化时收到通知。在提醒插件里，账号事件和关闭按钮负责调用 `set()`。插件通过 `hooks: { open }` 把 store 交给 Slot 渲染器，由渲染器订阅它并给 React 组件提供 `useOpen`。组件用 `useOpen(value => value)` 读取当前值，再传给 `Modal`。 [状态存储实现](../../packages/client/store/src/client/index.ts) · [React 订阅实现](../../packages/client/ui-renderer/src/client/bind.ts) · [协议组件](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx)

接着用 `ctx.slots.register(...)` 把 `AgreementReminder` 注册到 `shell.overlay`。应用外壳调用 `renderSlot('shell.overlay', {})` 来渲染该位置。共享 `Modal` 收到初始值 `false` 时返回 `null`，所以页面启动后暂时看不到弹窗。 [Client 入口](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [应用外壳](../../packages/client/ui-layout/src/client/AppFrame.tsx) · [Modal](../../packages/client/ui-primitives/src/client/Modal.tsx)

| 代码 | 作用 |
|---|---|
| `export const inject = ['accountUi', 'locale', 'slots']` | 等 Cordis 服务就绪，再运行 `apply()` |
| `ctx.slots.inject('shell.overlay', callback)` | 等外壳声明 Slot，再执行注册回调 |
| `register({ inject: () => ({ hooks: { open }, dismiss }) }, Component)` | 向组件提供可订阅的 `open` 状态和 `dismiss` 回调 |

<a id="follow-a-sign-in"></a>

## 2. 追踪一次登录到弹窗关闭

现有的账号 UI 插件通过 `remote.account.watch()` 接收 Host 的账号状态，并发出 `account-ui/change`。提醒插件在 `apply()` 中订阅这个事件，同时读取一次 `accountUi.getSnapshot()`，让 `update()` 也处理插件启动时已有的状态。 [账号 UI 插件](../../packages/client/ui-settings-account/src/client/index.ts) · [提醒插件的状态判断](../../packages/client/ui-agreement-reminder/src/client/index.ts)

```mermaid
flowchart TD
    Account["remote.account.watch()"] --> Event["account-ui/change"]
    Event --> Update["update({ view, failed })"]
    Update -->|"succeeded + credential-stored + matching attempt.id"| Open["open.set(true)"]
    Open --> Hook["useOpen(value => value)"]
    Hook --> Modal["Modal open=true"]
    Modal -->|"dismiss()"| Close["open.set(false)"]
```

假设用户在当前页面发起登录，登录尝试的 ID 为 `A`。对照下面的状态变化读 `update()`。

| 收到的状态或用户操作 | 插件的动作 | 页面表现 |
|---|---|---|
| `waiting-browser`，尝试 `A` | 将 `A` 记到 `pendingAttemptId` | 用户继续登录，提醒关闭 |
| `committing`，尝试 `A` | 保留 `A`，等待成功状态 | 提醒保持关闭 |
| `succeeded`，尝试 `A`，凭据已保存 | 核对 ID，清空 `pendingAttemptId`，调用 `open.set(true)` | 显示协议弹窗 |
| 点击「我知道了」 | `dismiss()` 调用 `open.set(false)` | 弹窗关闭 |
| 再次收到 `A` 的成功快照 | 待处理 ID 已清空 | 弹窗保持关闭 |

如果刷新页面后恢复的是已登录账号，初始状态没有当前页面观察到的进行中尝试，弹窗保持关闭。取消、过期和登录失败也会清除待处理的尝试。可以在测试中用模拟账号状态逐条验证这些分支。 [Client 测试](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

<a id="build-the-next-plugin"></a>

## 3. 写下一个插件

1. **确定触发条件和唯一标识。** 例如任务完成提醒需要知道哪个服务发布完成状态，以及如何用任务 ID 避免同一任务重复弹出。先找到现有状态的提供方，确认如何读取当前状态、订阅后续变化，以及重连会收到什么。 [扩展点地图](../architecture.zh.md)
2. **找到注册位置和参考实现。** 全局弹窗用 `shell.overlay`。在聊天输入区加控件，可以查 `conversation.input.attachments` 的用法。读 Slot 的声明、`renderSlot` 调用和现有贡献，确认位置及组件所需的 props。面向模型的工具通过 `ctx.tools.register(defineTool(...))` 注册。 [Slots 参考](../subsystems/slots.zh.md) · [输入区附件插件](../../packages/client/ui-attachment/src/client/index.ts) · [工具教程](../user/develop/basic/tool.zh.md)
3. **先验证组件能显示，再接真实事件。** 开发新弹窗时，可以暂时令 `open` 初始为 `true`，检查组件是否出现在目标位置、点击按钮能否关闭。然后恢复 `false`，接入事件。排查时在事件回调、`open.set(true)` 和组件的 `useOpen(...)` 依次打断点，确认事件有没有收到、显示条件有没有满足、组件有没有读到新状态。 [提醒插件入口](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [协议组件](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx)
4. **接入 profile 并验证完整流程。** 仓库内新增 Web UI 包时，除了包的 `./client` 导出和构建配置，还需要在 `tsconfig.client.json` 注册项目，在 Web bundle 的 `package.json` 添加依赖，并在它的 `cordis.patch.yml` 添加条目。最终从真实入口触发一次功能，再验证关闭、重复状态和刷新。普通 Host 插件可以先通过本地 `--patch` 验证。 [Client 新包清单](../../packages/client/AGENTS.md#new-plugin-package-checklist) · [登录回放测试](../../apps/web/tests/account-login.e2e.ts) · [本地插件教程](../user/develop/basic/index.zh.md)

<a id="client-store-functions"></a>

## 4. Client store 函数与示例

### `createSnapshotStore()` 保存并发布状态

当 Client 的事件回调需要更新界面状态时，可以在插件的 `apply()` 中创建一个 store。用 `getSnapshot()` 读取当前值，用 `set(next)` 替换整个值，用 `update(draft => ...)` 修改对象的部分字段。下面的例子直接订阅变化，实际的 Slot 组件可以通过渲染器提供的 hook 读取同一个 store。 [实现](../../packages/client/store/src/client/index.ts)

```ts client
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

const panel = createSnapshotStore({ open: false, title: 'Activity' })
const unsubscribe = panel.subscribe(() => {
  console.log(panel.getSnapshot().open)
})

panel.update(draft => { draft.open = true }) // true
unsubscribe()
panel.set({ open: false, title: 'Activity' })
```

`subscribe()` 返回取消订阅函数。示例取消订阅后的 `set()` 仍会更新状态。启用 `{ persist: { name: 'example.panel' } }` 时，store 按指定名称把值保存在浏览器的 `localStorage`。 [状态存储包](../../packages/client/store/README.zh.md)

### `defineStore()` 声明 Slot 状态和操作

用 `init` 为每个实例生成初始状态，用 `actions` 定义组件允许执行的修改。实际插件把返回的 handle 传给 `ctx.slots.register()` 的 `store` 字段，由框架管理实例。组件调用 `useStore(state => state.activeTab)` 读取状态，用 `actions.selectTab('activity')` 修改状态。下面的独立示例用 `.create()` 模拟测试中的实例化。 [布局插件的 store](../../packages/client/ui-layout/src/client/stores.ts) · [Slot 组件输入](../subsystems/slots.zh.md)

```ts client
import { defineStore } from '@deepseek-ai/dsh-client-store'

const panelStore = defineStore({
  init: () => ({ activeTab: 'overview' }),
  actions: {
    selectTab(draft, tab: string) {
      draft.activeTab = tab
    },
  },
})

// Standalone test
const panel = panelStore.create()
panel.actions.selectTab('activity')
console.log(panel.getSnapshot().activeTab) // activity
```

#### 把 store 注册到 Slot 并从组件读写

把下面的代码放进 UI 插件的 `src/client/index.ts`。它向现有的 `sidebar.footer.action` Slot 注册两个按钮，在展开的侧边栏底部显示当前选中的按钮。`PropsRuntime` 提供 Slot 所拥有的 `wide`，`PropsStore` 从 store 的类型推导出 `useStore` 和 `actions`，`PropsLocale` 提供 `t()`。示例使用 `createElement`，因此 Client 入口可以直接用 `.ts`。 [侧边栏 Slot 的渲染位置](../../packages/client/ui-sidebar/src/client/SidebarRoot.tsx) · [Client 新包清单](../../packages/client/AGENTS.md#new-plugin-package-checklist)

```ts client
import { createElement } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { defineStore } from '@deepseek-ai/dsh-client-store'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots/client'

const panelTabs = ['overview', 'activity'] as const
type PanelTab = typeof panelTabs[number]
type PanelState = { activeTab: PanelTab }

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap { examplePanelTabs: PanelTab }
}

function createPanelStore() {
  return defineStore({
    init: (): PanelState => ({ activeTab: 'overview' }),
    actions: {
      selectTab(draft, tab: PanelTab) {
        draft.activeTab = tab
      },
    },
  })
}

type PanelSwitchProps = PropsRuntime<'sidebar.footer.action'>
  & PropsStore<ReturnType<typeof createPanelStore>>
  & PropsLocale<'examplePanelTabs'>

function PanelSwitch({ wide, useStore, actions, t }: PanelSwitchProps) {
  const activeTab = useStore(state => state.activeTab)
  if (!wide) return null

  return createElement('div', null, panelTabs.map(tab =>
    createElement(Button, {
      key: tab,
      type: 'button',
      size: 'sm',
      variant: activeTab === tab ? 'primary' : 'outline',
      'aria-pressed': activeTab === tab,
      onClick: () => { actions.selectTab(tab) },
    }, t(tab)),
  ))
}

export const inject = ['slots', 'locale']

export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register('examplePanelTabs', {
    en: { overview: 'Overview', activity: 'Activity' },
    zh: { overview: '概览', activity: '活动' },
  }))

  const store = createPanelStore()
  ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'example.panel-tabs',
    locale: 'examplePanelTabs',
    store,
  }, PanelSwitch))
}
```

1. **注册时传入 store。** `createPanelStore()` 在 `apply()` 内创建 handle。`ctx.slots.inject()` 等待侧边栏声明 Slot，然后 `register()` 把 `store` 和 `PanelSwitch` 关联起来。框架根据这个 handle 创建状态实例，把 `useStore` 和 `actions` 注入组件。
2. **渲染时读取状态。** `useStore(state => state.activeTab)` 只订阅当前选项。初始值是 `overview`，因此「概览」先被选中。
3. **点击时执行 action。** 点击「活动」会调用 `actions.selectTab('activity')`。action 修改草稿，store 发布新状态，`useStore` 通知组件重新渲染，「活动」变为选中。

### `shallowEqual()` 比较选择器返回的值

当选择器返回一个新对象时，可以用 `useStore(state => ({ activeTab: state.activeTab }), shallowEqual)` 来比较两次选出的结果。比较对象时，函数检查第一层的键和值。第一层的值如果也是对象，函数比较该对象的引用。 [实现](../../packages/client/store/src/client/index.ts)

```ts client
import { shallowEqual } from '@deepseek-ai/dsh-client-store'

console.log(shallowEqual({ tab: 'activity' }, { tab: 'activity' })) // true
console.log(shallowEqual({ panel: { open: true } }, { panel: { open: true } })) // false
```

### `notifySubscribers()` 通知一组监听器

自己实现可订阅数据源时，可以用这个函数分发一次变化。第一个参数是监听器集合，第二个参数是错误日志前缀，后面的参数会依次传给每个监听器。如果某个监听器抛出异常，函数记录错误并继续通知其他监听器。 [实现](../../packages/client/store/src/client/index.ts)

```ts client
import { notifySubscribers } from '@deepseek-ai/dsh-client-store'

const listeners = new Set<(tab: string) => void>([
  tab => console.log('Selected:', tab),
  tab => console.log('Showing:', tab),
])

notifySubscribers(listeners, '[panel]', 'activity')
// Selected: activity
// Showing: activity
```
