# DeepSeek Harness 插件化前端架构解析与开发实践

[English](frontend-plugin-development.md) | 中文

## 概要

登录成功后，谁把协议弹窗放进页面？为什么刷新后同一个账号依然在线，弹窗却消失了？本文面向会写 React 和 TypeScript、初次接触 Cordis 的开发者。沿着一个真实需求，从应用配置追到浏览器里的 `Modal`，再用两条测试验证自己的判断。

**60 分钟讲解安排**：第 1 至 2 章用 10 分钟定位代码，第 3 至 4 章用 13 分钟追踪启动，第 5 至 6 章用 17 分钟演示组件注册和更新，第 7 章用 5 分钟追踪账号数据，第 8 章用 10 分钟跑案例，最后 5 分钟用第 9 至 10 章讨论排错和扩展。

## 目录

1. [项目背景与前端架构概述](#c1)
2. [项目工程结构与技术体系](#c2)
3. [Cordis 插件体系](#c3)
4. [前端应用启动与加载机制](#c4)
5. [Slot 动态 UI 组合机制](#c5)
6. [状态管理与响应式机制](#c6)
7. [前后端通信与数据流转](#c7)
8. [实战：登录协议提醒插件](#c8)
9. [前端开发规范与常见问题](#c9)
10. [架构思考与开发经验总结](#c10)

<a id="c1"></a>

## 第一章 项目背景与前端架构概述

### 1.1 从一次登录开始

演示时，先登录、关闭提醒、刷新页面，再退出并重新登录。问听众第二次看到弹窗发生在哪一步。要回答这个问题，需要知道页面里有哪些组件，以及每个组件看到了哪些账号状态。

### 1.2 从父组件组合到插件注册

在常见的 React 写法中，读者可以从父组件的 JSX 直接找到弹窗和回调。下面的教学片段省略了组件定义。

```tsx
const [open, setOpen] = useState(false)
return <>
  <Login onSuccess={() => setOpen(true)} />
  <AgreementReminder open={open} onClose={() => setOpen(false)} />
</>
```

| 想查什么 | 父组件直接组合 | 本项目的协议提醒 |
| --- | --- | --- |
| 谁选中这个功能 | 页面 import | Web 应用的插件配置 |
| 谁决定位置 | JSX 嵌套 | 布局声明 `shell.overlay`，插件注册组件 |
| 谁知道登录成功 | 登录组件回调 | 账号插件发布快照，提醒插件核对登录 ID |
| 谁触发刷新 | 父组件调用 setter | 插件写 Store，组件通过 Hook 订阅 |
| 谁负责清理 | 组件卸载时清理副作用 | Cordis 回收插件注册，React 回收组件订阅 |

### 1.3 设计目标

账号插件可以同时服务设置页和提醒弹窗。布局只需知道哪里可以放全局浮层，提醒插件自己决定何时出现。读代码时，先从组件名找到注册者，再用插槽名查布局，用事件名查数据来源。这三个搜索词比从根组件逐层展开更直接。

<a id="c2"></a>

## 第二章 项目工程结构与技术体系

### 2.1 在 Monorepo 中找文件

从仓库根目录运行下列搜索。第一条找到功能的装配位置，第二条把声明、注册和渲染连起来，第三条同时列出事件的发布者和订阅者。

```sh
rg -n 'ui-agreement-reminder' packages/bundle/web-app tsconfig.client.json
rg -n 'shell.overlay' packages/client/ui-layout/src packages/client/ui-agreement-reminder/src
rg -n 'account-ui/change' packages/client/ui-settings-account/src packages/client/ui-agreement-reminder/src
```

### 2.2 Host 与 Client 分层

Host 维护账号与凭据，浏览器 Client 持有供界面读取的账号视图。弹窗只需要判断当前页面是否观察到一次登录完成。把 `open` 留在页面内存里，刷新后自然从关闭状态开始。若需求改为跨设备记录用户接受了哪一版条款，就需要由服务端保存账号、版本与确认结果。

```mermaid
flowchart LR
  H[Host account service] --> G[Remote gateway]
  G --> A[Client accountUi]
  A --> P[Reminder plugin]
  P --> S[SnapshotStore]
  P --> R[Slot registration]
  L[AppFrame] --> R
  R --> C[AgreementReminder]
  S --> C
  C --> M[Modal]
```

### 2.3 前端核心模块及职责

| 从哪个问题入手 | 打开源码 | 追踪的标识符 |
| --- | --- | --- |
| 浏览器拿到哪些插件 | [模块图](../../packages/client/modules/src/index.ts) | `__DSH_BOOT__` |
| 谁拥有页面布局 | [布局](../../packages/client/ui-layout/src/client/index.ts) | `root`、`shell.overlay` |
| 谁接受注册 | [插槽服务](../../packages/client/ui-slots/src/client/index.ts) | `register`、`inject` |
| 谁构造组件参数 | [渲染器](../../packages/client/ui-renderer/src/client/scoped-slots.tsx) | `standardHookPropName` |
| 谁维护可见性 | [状态库](../../packages/client/store/src/client/index.ts) | `createSnapshotStore` |

<a id="c3"></a>

## 第三章 Cordis 插件体系

### 3.1 插件定义与加载

Cordis 加载模块后读取它导出的依赖和入口。提醒插件的 Host 入口是空的 `apply()`，页面行为全部由 Client 入口提供。在浏览器里给第一个 `ctx.effect` 打断点，命中意味着插件已经进入激活阶段。此时用户可以尚未登录。 [Host 入口](../../packages/client/ui-agreement-reminder/src/index.ts) · [Client 入口](../../packages/client/ui-agreement-reminder/src/client/index.ts)

### 3.2 Context 上下文

`ctx` 是 Cordis 传给插件的上下文。沿 `ctx.accountUi.getSnapshot()` 反查时，先找谁调用了 `provide`，再看返回对象。账号插件用下面这一行把自己的局部变量 `snapshot` 暴露为只读入口。每次调用 getter 都能取到该变量当前指向的视图。 [账号插件](../../packages/client/ui-settings-account/src/client/index.ts)

```typescript
ctx.provide('accountUi', { getSnapshot: () => snapshot, clientMetadata: client })
```

### 3.3 区分四处 inject

| 位置 | 输入 | 解决的问题 |
| --- | --- | --- |
| `package.json → dsh.client.inject` | 包名 | 构建 Client 插件间的依赖关系 |
| `export const inject` | `accountUi`、`locale`、`slots` | Cordis 判断服务是否齐备，可以激活插件 |
| `ctx.slots.inject` | `shell.overlay` 和回调 | 等到布局声明扩展位置，再执行注册 |
| `register({ inject })` | 返回对象的函数 | 为该组件提供状态源和操作 |

现场可以请听众定位 `locale`。清单里写包名，入口依赖服务名，注册项的 `locale: 'agreementReminder'` 指向字典命名空间。三者分别回答加载哪个包、使用哪项能力、读取哪组文案。

### 3.4 事件通信

```typescript
ctx.on('account-ui/change', update)
update(ctx.accountUi.getSnapshot())
```

订阅负责未来的变化，主动读取负责初始化。假设插件激活时浏览器正等待用户授权，初始快照就能提供这次登录的 ID。如果只订阅后续事件，下一条可能直接是成功消息，插件就缺少配对的 ID。事件还传递 `reset`，本例的 `update` 只消费第一个参数。 [事件类型](../../packages/client/ui-settings-account/src/client/account-ui.ts)

### 3.5 插件生命周期

字典注册返回清理函数，`ctx.effect(() => ctx.locale.register(...))` 将它交给 Cordis。`ctx.on` 管理事件监听，`slots.inject` 的回调把 `register` 的返回值交还给插槽系统。改写成带花括号的回调时要保留 `return`，否则释放注册所需的函数会丢失。组件卸载时，React 另行取消该组件的 Store 订阅。

<a id="c4"></a>

## 第四章 前端应用启动与加载机制

### 4.1 应用启动入口

演示者先按照[开发指南](../development.zh.md)准备 Node 和 pnpm，在仓库根目录执行 `pnpm install`，然后运行 `pnpm run dev:web`。打开终端给出的地址，在浏览器开发者工具中查找 `window.__DSH_BOOT__`。展开启动图，搜索 `ui-agreement-reminder`。

### 4.2 插件配置与装配

从 Web 应用的配置片段找到插件 ID，用 `name` 查同目录下的依赖清单，再进入对应工作区包。配置选择要启用的插件，依赖清单让解析器能找到该包。 [Web 配置](../../packages/bundle/web-app/cordis.patch.yml) · [解析依赖](../../packages/bundle/web-app/package.json)

```yaml
- id: ui-agreement-reminder
  name: '@deepseek-ai/dsh-client-ui-agreement-reminder'
```

### 4.3 Client 模块加载

Host 将组合后的启动图写到页面。浏览器加载 bundle 时先登记模块工厂，解析入口时才执行对应工厂。模块加载解决了代码可用性，Cordis 还要检查运行时服务。遇到网络面板里脚本已下载、入口断点却没命中的情况，继续查依赖服务和启动诊断。 [浏览器启动](../../packages/client/web/src/boot.ts) · [启动图解析](../../packages/client/modules/src/client/manifest.ts)

### 4.4 插件激活流程

```mermaid
sequenceDiagram
    participant H as Host
    participant B as Browser
    participant C as Cordis
    participant P as Reminder
    participant R as Renderer
    H->>B: HTML + __DSH_BOOT__
    B->>C: Load entries
    C->>P: apply(ctx) when services are ready
    P->>P: Subscribe and read snapshot
    P->>P: Register when shell.overlay exists
    C->>R: Startup audit complete
    R->>R: Render root and AppFrame
```

图中展示首次启动成功时的依赖顺序。服务就绪顺序决定插件何时激活，配置文件中的上下行顺序不足以推断执行时间。启动检查完成后，渲染器接管初始 DOM，从 `root` 进入布局。 [启动规则](../subsystems/web-client.zh.md) · [根渲染入口](../../packages/client/ui-renderer/src/client/app.tsx)

<a id="c5"></a>

## 第五章 Slot 动态 UI 组合机制

### 5.1 Slot 设计思想

把弹窗名字从搜索框里删掉，改搜 `shell.overlay`。布局插件知道插槽名和容器位置，业务插件知道自己要提供的组件。两处代码通过同一个插槽名关联，布局可以同时容纳多个独立注册的浮层。

### 5.2 声明与注册

布局在 `root` 下声明 `'shell.overlay': { kind: 'list', scope: 'root' }`。`list` 表示可以有多项贡献，`root` 表示使用应用根作用域。下面摘自提醒插件的 `apply`，其中 `open` 已经创建。 [布局声明](../../packages/client/ui-layout/src/client/index.ts)

```typescript
ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: 'account.agreement-reminder', locale: 'agreementReminder',
    inject: () => ({ hooks: { open }, dismiss: () => { open.set(false) } }),
  }, AgreementReminder))
```

`name` 选择位置，`id` 标识这一项。最后一个参数传入组件函数，由渲染器决定何时创建 React 元素。注册一次就足够，后续登录只更新状态。

### 5.3 React 组件渲染

在 `AppFrame` 中找到 `const overlays = useMemo(() => renderSlot('shell.overlay', {}), [renderSlot])`，再搜索 `data-shell-overlay`，就能看到 `overlays` 被放入哪个容器。即使外层复用了同一个元素，子组件自己的订阅仍然可以触发更新。 [AppFrame](../../packages/client/ui-layout/src/client/AppFrame.tsx)

### 5.4 Props 注入与类型推导

```typescript
type AgreementReminderProps = PropsRuntime<'shell.overlay'> & PropsLocale<'agreementReminder'> & InjectFace<{
  hooks: { open: HostObservable<boolean> }
  dismiss: () => void
}>
```

`PropsRuntime` 给出当前插槽的运行时参数，`PropsLocale` 约束翻译键，`InjectFace` 将注入声明映射为组件参数类型。运行时渲染器遍历 `hooks`，用 `standardHookPropName` 把 `open` 映射为 `useOpen`，再绑定订阅。`dismiss` 作为普通回调传入。仅修改类型声明不会创建运行时数据。 [参数组装](../../packages/client/ui-renderer/src/client/scoped-slots.tsx)

### 5.5 常用插槽及其使用场景

| 需求 | 先查哪个位置 | 还需要确认什么 |
| --- | --- | --- |
| 全局弹窗 | `shell.overlay` | 各项独立决定可见性 |
| 侧栏底部按钮 | `sidebar.footer.action` | 收起时如何处理 `wide` |
| 主区域页面 | `main` | `keyed` 需要布局选中对应键 |

选定插槽后，找到一处同名注册和一处 `renderSlot` 调用，对照参数与触发条件。主页面尤其要追踪谁改变当前选中键。 [插槽机制](../subsystems/slots.zh.md)

<a id="c6"></a>

## 第六章 状态管理与响应式机制

### 6.1 谁拥有状态

输入框临时展开可以用组件内的 `useState`。当账号事件在 React 外到达时，插件需要直接写入一个可订阅的值，适合使用 `createSnapshotStore`。需要让插槽管理实例并给组件提供一组修改操作时，使用 `defineStore`。

### 6.2 四个常用工具函数

以下函数来自项目自己的 [Client Store](../../packages/client/store/src/client/index.ts)。先预测日志输出，再看取消订阅前后的区别。

```ts client
import { createSnapshotStore, notifySubscribers, shallowEqual } from '@deepseek-ai/dsh-client-store'

const open = createSnapshotStore(false)
const stop = open.subscribe(() => console.log(open.getSnapshot()))
open.set(true)
stop()
open.set(false)

const same = shallowEqual({ open: false }, { open: false })
notifySubscribers([(value: boolean) => console.log(value)], 'reminder', same)
```

这里会输出两次 `true`。第一次来自 Store 的同步通知。取消订阅后写入的 `false` 仍能通过 `getSnapshot()` 读到。第二次来自两个对象的浅比较结果。`notifySubscribers` 遍历监听器副本，单个回调抛错会记录错误并继续通知其余回调。常规 Store 写入已经负责通知。

### 6.3 用 defineStore 给 Slot 注册状态和操作

下面是独立的教学插件入口。展开侧边栏后切换两个选项，观察按钮的选中状态。`defineStore` 返回定义，注册的 `store` 字段让框架创建实例。组件收到 `useStore` 和 `actions`，点击后由 action 修改草稿。 [示例说明](../cookbook/agreement-reminder-walkthrough.zh.md)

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

### 6.4 Hook 的生成与订阅

在 `bindSnapshotSelector` 中找到下面一行。`subscribe` 告诉 React 何时重新读取，`getSnapshot` 给出当前值，`sel` 选出组件关心的字段，`eq` 判断选择结果是否相等。提醒插件只保存布尔值，所以 `useOpen(value => value)` 直接取整个值。 [绑定实现](../../packages/client/ui-renderer/src/client/bind.ts)

```typescript
return useSyncExternalStoreWithSelector(subscribe, getSnapshot, undefined, sel, eq)
```

### 6.5 状态更新与重新渲染

假设侧栏状态还包含未读数。若组件只读 `state.activeTab`，未读数变化时选择结果仍相同。若每次选择都构造新对象，默认 `Object.is` 会看见新的引用，可按需传入 `shallowEqual`。排查更新时同时观察原始快照与选择结果。

<a id="c7"></a>

## 第七章 前后端通信与数据流转

### 7.1 API Gateway

Host 暴露允许远程调用的方法，生成的描述和编解码器约束参数与结果。Client 侧的 Remotes 将这些方法组织到 `ctx.remote` 下。查接口时从浏览器调用点顺着命名空间找到服务定义，再到 Host 查业务实现。 [通信架构](../api-gateway.zh.md) · [Host 账号服务](../../packages/account/deepseek-account/src/index.ts)

### 7.2 一次调用与持续订阅

在账号入口中查找 `ctx.remote.account.startSignIn`。用户发起登录时，账号插件提交客户端信息并等待本次调用返回。授权流程还会继续，`ctx.remote.account.watch(signal)` 通过流传递后续变化。将开始登录的返回值直接当作登录完成，会让弹窗提前出现。 [账号入口](../../packages/client/ui-settings-account/src/client/index.ts)

### 7.3 Client Model 与 Service

这里的 Client Model 是浏览器保存的账号视图。`accountUi` 对外提供读取方法，提醒插件只关心 `failed`、`view.status` 和 `view.attempt`。新增一个账号状态角标时，可以复用这份视图，自己选择要展示的字段。

### 7.4 事件与数据订阅

在 `whenAccess('account/watch', ...)` 内找到 `ctx.remote.$stream`，然后找到 `ctx.emit('account-ui/change', snapshot, reset)`。前者关联远端调用和取消信号，后者向同一浏览器内的消费者广播。断点若能看到新快照，下一步检查提醒插件收到的登录 ID。

<a id="c8"></a>

## 第八章 实战：登录协议提醒插件

### 8.1 需求分析

页面观察到一次登录进入进行中阶段，随后同一 ID 成功且凭据已保存，才展示条款。用户可以打开协议链接或关闭弹窗。关闭只修改内存状态。刷新后恢复账号、关闭后重放成功消息都应保持关闭，新一轮登录可以再次展示。

### 8.2 源码分析

请听众先判断两个变量各自的用途。`pendingAttemptId` 给下一条成功消息提供比对依据，变化时界面无需更新。`open` 决定用户看到的内容，所以它需要订阅机制。把两个变量都放在 `apply` 内，插件每次激活都能得到独立的初始值。

### 8.3 插件创建与配置

以 `packages/client/ui-agreement-reminder` 为样本。新建同类包时先确定唯一包名，根导出指向 Host 入口，`./client` 指向浏览器产物。把提供服务或布局的包列在 `dsh.client.inject`，按实际导入声明工作区依赖。用 `clientBundle` 生成 Client 包，并把新的编译项目加入根 Client 配置。 [包清单](../../packages/client/ui-agreement-reminder/package.json) · [构建配置](../../packages/client/ui-agreement-reminder/tsdown.config.ts) · [项目引用](../../tsconfig.client.json)

### 8.4 业务逻辑实现

下面截取 Client 入口的状态处理部分。先读 `succeeded` 分支，再回头找哪些阶段能写入待匹配的 ID。

```typescript
const open = createSnapshotStore(false)
let pendingAttemptId: SignInAttemptId | undefined

const update = ({ view, failed }: AccountUiState): void => {
  if (failed || view?.status !== 'credential-stored') open.set(false)
  if (failed) return

  const attempt = view?.attempt
  switch (attempt?.phase) {
    case 'initializing':
    case 'waiting-browser':
    case 'exchanging':
    case 'committing':
      pendingAttemptId = attempt.id
      break
    case 'succeeded': {
      const observed = pendingAttemptId === attempt.id
      pendingAttemptId = undefined
      if (observed && view?.status === 'credential-stored') open.set(true)
      break
    }
    case 'cancelled':
    case 'expired':
    case 'failed':
    case undefined:
      pendingAttemptId = undefined
      break
  }
}
```

| 依次输入的快照或操作 | 处理后的待匹配 ID | 弹窗 |
| --- | --- | --- |
| 首次读取，已有凭据且 A 已成功 | 空 | 关闭 |
| B 正在等待浏览器授权 | B | 关闭 |
| B 进入 `committing`，凭据已保存 | B | 关闭 |
| B 成功且凭据已保存 | 空 | 打开 |
| 点击确认 | 空 | 关闭 |
| 再次收到 B 成功 | 空 | 关闭 |

成功分支先比较再清空 ID，即使 ID 不匹配也会清空。`attempt.phase === 'failed'` 表示本次尝试失败，会清空 ID。顶层 `failed` 为真时会关闭弹窗并提前返回，保留原有 ID。调试时注意观察这两个不同字段。

### 8.5 UI 组件实现

```tsx
export function AgreementReminder({ useOpen, dismiss, t }: AgreementReminderProps) {
  return <Modal
    open={useOpen(value => value)}
    onClose={dismiss}
    title={t('title')}
    description={t('description')}
    closeLabel={t('close')}
    footer={<Button variant="primary" onClick={dismiss}>{t('acknowledge')}</Button>}
  >
    <a className={css.link} href={t('termsUrl')} target="_blank" rel="noopener noreferrer">{t('readTerms')}</a>
  </Modal>
}
```

关闭按钮和确认按钮都调用 `dismiss`，协议链接单独打开。`t` 根据当前语言解析标题、按钮和链接地址。演示时可以点击链接观察原页面的弹窗仍然打开。 [组件](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) · [字典](../../packages/client/ui-agreement-reminder/src/client/locales.ts)

### 8.6 插件注册与装配

对照第 4 章确认 Web 配置中能找到包名，再对照第 5 章确认 `shell.overlay` 收到 `account.agreement-reminder`。在 `apply` 中，字典、账号监听、初始快照和组件共享同一次激活创建的资源。检查 `hooks.open` 和 `dismiss` 是否引用同一个 Store。

### 8.7 完整运行时序

```mermaid
sequenceDiagram
    participant A as accountUi
    participant P as Reminder
    participant S as Store
    participant R as React
    participant U as User
    P->>A: Subscribe and read current view
    P->>R: Register on shell.overlay
    R->>S: useOpen reads false and subscribes
    U->>A: Start sign-in B
    A->>P: waiting-browser B
    P->>P: Remember B
    A->>P: succeeded B, credential-stored
    P->>P: Match B and clear pending ID
    P->>S: open.set(true)
    S-->>R: Notify subscriber
    R->>U: Show Modal
    U->>P: dismiss()
    P->>S: open.set(false)
    S-->>R: Render closed Modal
    A->>P: Replay success B
    P->>P: No pending match
```

### 8.8 测试与调试

在仓库根目录运行以下命令。测试运行时会提供账号服务并发布模拟快照，分享现场可以直接演示，无需等待外部登录授权。 [测试源码](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

```sh
pnpm exec vitest run packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx
```

第一条测试覆盖提交、打开、协议地址、确认、重复成功和再次登录。第二条覆盖恢复、取消、过期与失败。现场断点依次设在 `update`、`const observed`、`open.set(true)` 和组件的 `useOpen` 调用处。重放成功时，第二个断点还能命中，第三个会跳过。

<a id="c9"></a>

## 第九章 前端开发规范与常见问题

### 9.1 TypeScript 类型体系

在组件里查找 `declare module`。声明合并让 `LocaleNamespaceMap` 知道 `agreementReminder` 对应哪些键，`PropsLocale` 据此检查 `t('title')`。`import type {}` 可引入其他包的类型扩展，实际运行仍依赖插件提供服务。 [前端规范](../core-guidelines/frontend.zh.md)

### 9.2 UI 组件与样式规范

复用 `ui-primitives` 的 `Modal` 和 `Button`。弹窗标题、说明、关闭标签与页脚走组件参数，协议链接的局部样式放进 CSS Module。演示者用键盘切换焦点，按 Esc 关闭，再检查焦点返回位置。 [局部样式](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.module.css)

### 9.3 国际化

添加文案时，在字典里补齐各语言的键，再确认 `locale.register` 与 Slot 的 `locale` 使用同一命名空间。切换语言后，同时检查可见文字、关闭按钮的可访问名称和链接目的地。

### 9.4 构建与测试

开发时用第 8 章的定向测试验证行为。检查当前插件产物时运行 `pnpm --filter @deepseek-ai/dsh-client-ui-agreement-reminder run bundle`。工作区需要完整构建验证时运行 `pnpm run build`，它覆盖产物和构建检查。最后由演示者在 Web 页面完成登录、关闭、刷新、再登录，观察真实账号流。

### 9.5 常见问题排查

| 现象 | 第一个观察点 | 下一步 |
| --- | --- | --- |
| 启动图里找不到包 | Web 配置的 `name` | 核对解析依赖、平台及 `./client` 导出 |
| 已下载但未激活 | `apply` 断点 | 核对服务名与服务提供者 |
| 组件没有挂载 | `slots.inject` 回调 | 查声明位置与渲染位置是否同名 |
| 组件已挂载但看不到弹窗 | `observed` 和 `view.status` | 对照登录 ID 与凭据状态 |
| 写入后画面没变 | `getSnapshot()` 与选择结果 | 检查 Store 实例和相等比较 |
| `ImportMeta.dirname` 类型报错 | `tsdown.config.ts` 的类型环境 | 对照文件顶部的 `/// <reference types="node" />`，确认编辑器可解析 Node 类型 |

<a id="c10"></a>

## 第十章 架构思考与开发经验总结

### 10.1 插件化架构的优势与代价

布局和账号服务可以被多个团队复用。代价是查一个弹窗要跨越应用配置、服务事件、插槽注册和组件订阅。评审时可以要求作者用一句话说明谁提供数据、谁决定可见性、谁释放注册，让后续维护者能沿代码追踪。

### 10.2 适用场景与设计取舍

改协议链接样式时，直接改现有组件的 CSS Module。新增独立的登录后公告时，可以复用账号视图和全局插槽。若两个浮层都要求优先显示，需要先确定显示顺序与关闭后的行为，`list` 本身只提供容纳多项贡献的能力。

### 10.3 通用插件开发流程

1. 写下可观察结果，列出首次打开、重复触发、刷新和退出时的预期。
2. 用组件名、插槽名、事件名查现有实现，找出数据提供者和布局所有者。
3. 选择状态作用域，决定由 React、插件、Slot 或 Host 保存。
4. 接入服务，读取初始快照，订阅变化并明确资源释放方式。
5. 注册组件和字典，接入目标应用，沿启动图、组件和状态逐层验证。

### 10.4 新功能开发检查清单

- [ ] 目标 Web 配置能解析包名，插件入口断点可命中。
- [ ] 数据提供者、事件名、初始快照和失败处理均已确认。
- [ ] 插槽位置、作用域和贡献 ID 符合预期，卸载后注册能释放。
- [ ] 组件读取正确的 Store，键盘操作、翻译和可访问名称均可验证。
- [ ] 定向测试覆盖正常、重复和异常路径，实际应用完成一次交互验证。

**现场练习**：把需求改成“用户登录后，在侧栏底部显示一个公告入口，点击后打开公告”。入口放在 `sidebar.footer.action`，公告放在 `shell.overlay`，同一个插件创建共享的 `open`。按钮写入 `true`，浮层订阅并在关闭时写入 `false`。请听众指出退出登录时谁负责关闭公告，以及刷新后应读取哪份账号快照。
