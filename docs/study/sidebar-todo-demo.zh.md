# 从右侧栏入口到待办列表

[English](sidebar-todo-demo.md) | 中文

## 概要

从右侧栏「开始」打开「待办清单」，添加一条“整理会议纪要”，再刷新页面。本文沿着这次操作追踪 Cordis 注册、React 状态与 Host 数据。先在仓库根目录运行 `pnpm run dev:web`，连接工作区，展开右侧栏。

## 目录

1. [入口与组件](#entry)
2. [首次读取](#read)
3. [新增与编辑](#write)
4. [调试与复用](#debug)

<a id="entry"></a>

## 1. 为什么点击入口能打开页面

在 [Web 装配](../../packages/bundle/web-app/cordis.patch.yml)中搜索 `ui-silder-todo-list`。这个拼写就是当前工作区的包名。打开[包清单](../../packages/client/ui-silder-todo-list/package.json)，根入口运行在 Host，`./client` 在浏览器中加载。

在 [Client 入口](../../packages/client/ui-silder-todo-list/src/client/index.ts)给 `apply` 打断点，按下面三个步骤读。

1. `ctx.locale.register` 注册中英文[字典](../../packages/client/ui-silder-todo-list/src/client/locales.ts)。入口和页面共用 `workspaceTodo`，所以两处都能调用 `t('title')`。
2. `sidebarRightTabs.register` 定义标签类型。`guide` 决定入口图标、顺序和标题，`kind` 让侧栏找到标签定义。
3. `slots.inject` 等待布局声明插槽，`slots.register` 把 `TodoPage` 注册到 `sidebar.right.pane.tab`。侧栏根据定义的 `id` 查找组件，因此 `key` 和 `id` 都用 `pluginId`。 [实际渲染位置](../../packages/client/ui-sidebar-right/src/client/shell/SidebarRight.tsx)

<a id="read"></a>

## 2. 页面首次打开时数据从哪里来

[TodoPage](../../packages/client/ui-silder-todo-list/src/client/TodoPage.tsx) 调用 [useTodoList](../../packages/client/ui-silder-todo-list/src/client/useTodoList.ts)。挂载后 `useEffect` 调用 [requestList](../../packages/client/ui-silder-todo-list/src/client/request-list.ts)，省略变更参数就会发 GET。浏览器接收 JSON 后先校验结构，再把确认过的快照交给 React。

| 观察到的状态 | 界面表现 |
| --- | --- |
| `items === undefined`，读取中 | 显示骨架，暂时禁止新增 |
| `readFailed` | 点击重试递增 `readAttempt`，重新执行读取 |
| `items.length === 0` | 显示暂无待办 |
| 原列表有数据，筛选结果为空 | 显示没有匹配的待办，清空搜索即可恢复 |

<a id="write"></a>

## 3. 新增一条待办时发生了什么

`newTitle` 是输入草稿。提交表单后页面去掉首尾空白，把 `{ kind: 'add', title }` 交给 `submit`。打开浏览器网络面板，筛选 `workspace-todo`，观察 POST 请求和返回的完整列表。

```mermaid
sequenceDiagram
    participant P as TodoPage
    participant U as useTodoList
    participant H as Host
    P->>U: submit(change, onSuccess)
    U->>H: POST /api/workspace-todo
    alt Confirmed
        H-->>U: revision, items
        U->>P: setSnapshot and onSuccess
    else Request failed
        U->>P: writeFailed, keep draft
    end
```

[Host 入口](../../packages/client/ui-silder-todo-list/src/index.ts)通过 [共享类型与校验函数](../../packages/client/ui-silder-todo-list/src/types.ts)解析输入。新增由 Host 分配 ID，重命名、勾选和删除按 ID 操作。成功写入递增 `revision`。该数字记录当前实例的写入次数，页面直接采用已确认的快照。

`busy` 控制按钮，`pendingWrite.current` 在 React 重新渲染前阻止第二次提交。写失败时保留草稿，若响应丢失，可重新打开列表核对结果后再提交。页面卸载时取消在途请求。

[TodoRow](../../packages/client/ui-silder-todo-list/src/client/TodoRow.tsx) 根据 `editTitle` 切换展示与编辑。页面只保存一个编辑对象，只有 ID 对应的行会得到草稿。按 Esc 放弃编辑，保存成功后退出编辑。搜索由页面根据 `query` 实时计算。

<a id="debug"></a>

## 4. 调试与复用

刷新浏览器会重建 Hook 并再次读取 Host 的内存列表。重启 Host 或卸载插件会重建示例数据。同一 Host 上的各工作区共享这份列表，每个页面单独缓存快照。 [存储说明](../../packages/client/ui-silder-todo-list/README.zh.md)

复用到新页面时，先选独立的标签 ID、类型和字典命名空间，再替换业务接口。只在页面使用的数据可以保存在 Hook 中。若需要在其他插槽同时显示待办数，应让两个组件订阅同一数据源，分别调用 Hook 会创建独立状态。

对照 [Web 用例](../../apps/web/tests/workspace-todo.e2e.ts)验证读取失败后重试、新增失败保留输入、编辑、勾选、搜索、刷新和删除。
