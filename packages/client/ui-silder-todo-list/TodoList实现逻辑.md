# TodoList 实现逻辑详解

## 概要

本文按阅读和执行顺序讲解 `ui-silder-todo-list` 的现有实现，从侧边栏入口、插件加载、Node 内存数据、浏览器资源订阅，一直跟踪到新增、查询、修改、完成和删除的界面更新。读者具备基础 React、TypeScript 和 HTTP 知识后，可以结合文中的源码链接追踪一次操作的完整过程。

源码核对日期为 2026 年 12 月 8 日，项目位于 `D:\project123\study\deepseek-harness`。文中请求和数据示例用于解释协议，构建问题的验证范围见文末。

## 目录

- [一、需求如何对应到功能](#一需求如何对应到功能)
- [二、先认识相关文件](#二先认识相关文件)
- [三、插件如何进入应用](#三插件如何进入应用)
- [四、前后端如何约定数据](#四前后端如何约定数据)
- [五、Node 侧如何模拟数据](#五node-侧如何模拟数据)
- [六、点击入口如何打开页面](#六点击入口如何打开页面)
- [七、页面如何第一次拿到列表](#七页面如何第一次拿到列表)
- [八、React 页面分别保存哪些状态](#八react-页面分别保存哪些状态)
- [九、逐步跟踪增删改查](#九逐步跟踪增删改查)
- [十、共享、并发和卸载如何处理](#十共享并发和卸载如何处理)
- [十一、样式与中文文案如何接入](#十一样式与中文文案如何接入)
- [十二、JSX 函数属性报错如何理解](#十二jsx-函数属性报错如何理解)
- [十三、Client compiler 失败如何理解](#十三client-compiler-失败如何理解)
- [十四、建议的源码阅读顺序与验证范围](#十四建议的源码阅读顺序与验证范围)

## 一、需求如何对应到功能

原始需求是在工作区文件上方增加 TodoList 入口，点击后进入支持增删改查的页面，由 Node 侧提供模拟数据。现有代码将这几个要求映射到应用已有的侧边栏、插槽和资源系统。

| 用户操作或要求 | 对应实现 |
| --- | --- |
| 工作区文件上方出现入口 | 右侧「开始」页的 guide 注册，排序值为 `5` |
| 点击入口打开待办清单 | 框架打开 `workspace-todo` 内部标签页，插槽渲染 `TodoPage` |
| 新增待办 | 提交 `add` 操作，Node 分配 ID 并保存 |
| 查询待办 | GET 读取全量列表，搜索框在浏览器按标题筛选 |
| 修改待办 | `rename` 修改标题，`complete` 修改完成状态 |
| 删除待办 | `delete` 按 ID 移除记录 |
| Node 模拟数据 | Host 插件内的 `Map` 保存清单并提供两条初始示例 |

现有实现还提供左侧导航入口，点击后在主区域打开同一套待办界面。左侧主面板和右侧标签页共用列表数据，各自保存输入草稿与搜索条件。

```mermaid
flowchart TD
  A[右侧开始页入口] --> C[TodoPage]
  B[左侧导航入口] --> D[TodoMainPanel]
  D --> C
  C --> E[Todo 资源与命令]
  E --> F[HTTP GET 或 POST]
  F --> G[Node Host 插件]
  G --> H[Map 内存清单]
  H --> I[完整列表快照]
  I --> E
  E --> J[资源状态通知]
  J --> C
```

## 二、先认识相关文件

包内代码按照 Host、共享类型和浏览器实现组织。阅读时先看各文件职责，再跟踪具体函数。

```text
ui-silder-todo-list/
├── package.json
├── tsconfig.json
├── tsconfig.host.json
├── tsconfig.client.json
└── src/
    ├── index.ts
    ├── types.ts
    └── client/
        ├── index.ts
        ├── resource.ts
        ├── TodoPage.tsx
        ├── TodoPage.module.css
        └── locales.ts
```

| 文件 | 负责的事情 |
| --- | --- |
| [package.json](package.json) | 声明包名、Host 入口、Client 入口和客户端依赖 |
| [src/index.ts](src/index.ts) | 创建内存列表、注册 HTTP 路由、执行读写操作 |
| [src/types.ts](src/types.ts) | 定义字段、操作类型、接口路径及 JSON 校验 |
| [src/client/index.ts](src/client/index.ts) | 注册语言、资源、左侧入口、右侧入口和页面插槽 |
| [src/client/resource.ts](src/client/resource.ts) | 发起请求、校验响应、发布快照和处理取消 |
| [src/client/TodoPage.tsx](src/client/TodoPage.tsx) | 渲染表单和列表，管理草稿，响应用户操作 |
| [src/client/TodoPage.module.css](src/client/TodoPage.module.css) | 控制布局、长标题换行、完成样式与提示样式 |
| [src/client/locales.ts](src/client/locales.ts) | 提供中文和英文的导航、按钮及错误文案 |

## 三、插件如何进入应用

### 第一步，应用组合声明插件

Web 应用的组合配置挂载 `@deepseek-ai/dsh-client-ui-silder-todo-list`，相应的 bundle 清单通过 `workspace:*` 引用该包。配置中的挂载记录让插件随应用组合加载。[组合配置](../../../packages/bundle/web-app/cordis.patch.yml) · [bundle 依赖](../../../packages/bundle/web-app/package.json)

### 第二步，包清单提供两个运行入口

`package.json` 的 `.` 导出指向 Host 的 `lib/index.js`，`./client` 导出指向浏览器的 `lib/client.js`。Host 执行 `src/index.ts` 对应的插件逻辑，浏览器执行 `src/client/index.ts` 对应的注册逻辑。客户端元数据声明对 locale、resources 和侧边栏相关包的依赖。[包清单](package.json)

### 第三步，Host 与 Client 分别编译

包根 `tsconfig.json` 通过 references 引用两个编译配置。Host 配置包含 `src/index.ts` 和 `src/types.ts`，Client 配置包含 `src/client`、CSS 模块声明及共享类型。双方共同使用 `types.ts` 约定请求和响应字段。[根配置](tsconfig.json) · [Host 配置](tsconfig.host.json) · [Client 配置](tsconfig.client.json)

## 四、前后端如何约定数据

共享类型集中在 `types.ts`。这一层同时给 TypeScript 提供静态类型，并对经过 HTTP 传输的 JSON 进行运行时校验。[共享类型](src/types.ts)

### 1. 一条待办包含什么

一条 `TodoItem` 包含 `id`、`title` 和 `completed`。`id` 由 Host 使用 `randomUUID()` 分配，类型采用 `TodoId` 品牌标记，浏览器通过这个 ID 定位要修改或删除的记录。

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "title": "整理项目说明",
  "completed": false
}
```

标题经过 `trim()` 后长度应为 1 至 200。代码中的长度以 JavaScript 字符串的 UTF-16 code unit 计数，部分字符会占用两个单位。

### 2. 一次读取返回什么

`TodoListSnapshot` 包含 `revision` 和完整的 `items`。Host 初始版本为 `0`，每次成功写入后递增版本，然后返回当前全量清单。

```json
{
  "revision": 1,
  "items": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "title": "整理项目说明",
      "completed": false
    }
  ]
}
```

浏览器收到完整快照后可以直接发布统一的列表状态。`revision` 用于识别晚到的旧响应。

### 3. 写操作如何表达

全部写操作发送到 `/api/workspace-todo`，请求方法为 POST，JSON 中的 `kind` 区分具体动作。

| kind | 需要的字段 | 含义 |
| --- | --- | --- |
| `add` | `title` | 新建未完成待办 |
| `rename` | `id`、`title` | 更新标题 |
| `complete` | `id`、`completed` | 设置完成状态，也可恢复为未完成 |
| `delete` | `id` | 删除记录 |

`parseTodoChange()` 接收解析后的未知 JSON，检查操作名称、标题、UUID 格式 ID 和布尔字段，返回经过校验及标题规范化的操作。浏览器的 `isTodoListSnapshot()` 校验响应中的版本和每条记录，校验成功后才将其交给页面。

## 五、Node 侧如何模拟数据

Host 的 `apply(ctx)` 执行时创建 `Map<TodoItem['id'], TodoItem>` 和 `revision`。这两个变量位于插件实例的闭包中，后续路由处理函数持续访问它们。[Host 实现](src/index.ts)

### 第一步，建立初始清单

局部 `add(title, completed)` 分配 UUID，并用 `items.set(id, item)` 保存记录。插件激活时调用它创建两条示例，分别为未完成的 `Review README.md` 和已完成的 `Set up the workspace`。初始填充完成后 `revision` 仍为 `0`。

### 第二步，定义快照响应

`snapshot()` 将 `Map` 中的值转换成数组，返回包含 `revision` 和 `items` 的 JSON 响应。响应头包含 `cache-control: no-store`，要求缓存遵循最新读取结果。

### 第三步，注册接口

插件声明依赖 `connection`，通过 `ctx.connection.fetch.register()` 注册 `/api/workspace-todo`。该路由位于 Connection 提供的所有者认证通道，允许 GET 和 POST，写请求采用缓冲后的请求体。

### 第四步，处理读取

收到 GET 后，处理函数直接调用 `snapshot()`，将当前清单交给浏览器。

### 第五步，检查写入请求

POST 依次检查 Content-Type、JSON 解析结果和操作字段。修改前还调用 `request.signal.throwIfAborted()`，让已取消请求在这一检查点终止。

| 情况 | HTTP 状态 | 响应错误码 |
| --- | --- | --- |
| Content-Type 不符合要求 | 415 | `todo/expected-json` |
| JSON 语法错误 | 400 | `todo/invalid-json` |
| 操作名称或字段无效 | 400 | `todo/invalid-change` |
| 更新或删除的记录不存在 | 404 | `todo/not-found` |

### 第六步，执行一次修改

新增调用局部 `add()`。其余操作先按 ID 从 `Map` 读取目标，然后删除记录，或通过对象展开创建包含新标题、新完成状态的记录。成功修改后执行 `revision += 1`，最后返回完整快照。

解析请求体需要等待异步操作。进入实际的查找、修改、版本递增和快照生成阶段后，这一段同步执行，单次修改过程中保持列表与版本一致。

## 六、点击入口如何打开页面

浏览器插件在 `src/client/index.ts` 的 `apply(ctx)` 中完成注册。它先绑定 `workspaceTodo` 语言命名空间，再创建资源和命令对象，将页面所需的能力连接起来。[浏览器插件入口](src/client/index.ts)

### 1. 右侧「开始」页入口

`ctx.sidebarRightTabs.register()` 注册 kind 为 `workspace-todo` 的标签页类型，并提供 guide 入口。入口使用清单图标、本地化标题和排序值 `5`，由右侧「开始」页根据注册结果展示。

用户点击入口后，现有 `GuideBody` 调用 `openTab(kind, { replaceTab: true })`，随后关闭引导视图。框架选中相应标签页后，通过 `sidebar.right.pane.tab` 插槽找到已注册的 `TodoPage`。[引导页点击逻辑](../ui-sidebar-right/src/client/tabs/guide/GuideBody.tsx)

### 2. 左侧导航入口

`sidebar.panellist` 注册一个排序值为 `20` 的导航项，ID 对应 `workspace-todo`。主区域的 `main` 插槽以相同面板 ID 注册 `TodoMainPanel`，导航选择后由框架展示该面板。

### 3. 两个页面如何复用

`TodoMainPanel` 将收到的参数传给 `TodoPage`，同时设置 `mainPanel`。浏览器入口通过页面注册参数注入同一组 `reload`、`change` 命令，语言和 `useResource` 则由相应客户端基础设施提供。主面板额外标记用于样式中的顶部留白。[页面组件](src/client/TodoPage.tsx)

## 七、页面如何第一次拿到列表

页面使用 `useResource` 订阅 `dsh-resource://workspace-todo/list`。这个地址是资源注册表中的清单标识，真正的 HTTP 请求由 `resource.ts` 发出。[Todo 资源](src/client/resource.ts)

```mermaid
sequenceDiagram
  participant Page as TodoPage
  participant Registry as 资源注册表
  participant Provider as Todo 资源提供器
  participant Host as Node Host
  Page->>Registry: 订阅 Todo 资源地址
  Registry->>Provider: open(address, signal)
  Provider->>Host: GET api/workspace-todo
  Host-->>Provider: revision 与 items
  Provider->>Provider: 校验快照并 emit
  Provider-->>Registry: yield 成功帧
  Registry-->>Page: 更新资源状态并通知订阅者
```

### 第一步，资源注册表启动读取

第一个订阅者持有该地址时，资源注册表启动对应 provider 的 `open()`。同一地址的其他订阅者共享已有的资源状态和读取过程。[资源注册表](../resources/src/client/resources.ts)

### 第二步，提供器连接请求与资源流

`open()` 创建 `TransformStream`，写端接收读取和写入请求得到的结果帧，读端通过异步生成器 `yield` 给资源注册表。`publish` 保存发布结果的函数，`reload` 保存重新读取的函数，供命令调用。

### 第三步，发起 GET

首次调用局部 `read()`，再进入 `requestList()`。没有传入写操作时，`fetch` 使用 GET。代码使用 `TODO_PATH.slice(1)` 得到相对地址 `api/workspace-todo`，让请求基于应用部署路径解析。

### 第四步，检查响应并更新界面

`requestList()` 检查 HTTP 状态并解析 JSON，只有 `isTodoListSnapshot()` 通过时返回成功帧。资源注册表消费成功帧后设置 `status: 'live'`、保存快照并通知 React，页面随后渲染 `items`。

读取失败时，资源注册表设置 `status: 'failed'`，并保留此前已有的列表值。页面显示本地化错误和重试按钮，按钮调用 `reload()` 再次读取。

## 八、React 页面分别保存哪些状态

`TodoPage` 将 Host 清单和本地交互状态分别交给资源系统与 React state 管理。下面的状态决定输入、按钮、编辑模式及提示如何变化。[页面状态与提交逻辑](src/client/TodoPage.tsx)

| 状态 | 所属位置 | 用途 |
| --- | --- | --- |
| `list.value` | 共享资源 | 保存 Host 返回的清单快照 |
| `newTitle` | 当前页面 | 新增输入框草稿 |
| `query` | 当前页面 | 搜索关键词 |
| `edit` | 当前页面 | 正在编辑的记录 ID 和标题草稿 |
| `busy` | 当前页面 | 当前页面有写请求正在等待 |
| `failed` | 当前页面 | 最近一次写操作失败提示 |

`enabled` 由 `!busy && list.value !== undefined` 计算得到。第一次成功读取前，以及本页面等待写入时，界面限制相应写操作。

`submit(operation, onSuccess)` 统一管理写流程。它检查 `enabled`，设置 `busy`，清除旧写错误，然后等待 `change(operation)`。成功后调用可选的清理回调，失败则显示写错误，最后通过 `finally` 结束忙碌状态。

列表行以 `item.id` 作为 React key。编辑状态也按 ID 匹配，因此列表筛选或其他记录变化时，编辑目标保持对应到同一条记录。

## 九、逐步跟踪增删改查

### 1. 新增一条待办

从输入框到列表更新，新增经过以下步骤。

1. 输入框的 `onChangeTitle` 将用户输入保存到 `newTitle`。
2. 用户提交表单，处理函数调用 `preventDefault()`，阻止浏览器默认提交。
3. 对草稿执行 `trim()`，有内容时调用 `submit()`，操作为 `add`。
4. `submit()` 设置忙碌状态，调用注入的 `change(operation)`。
5. `requestList()` 以 POST 发送 JSON。
6. Host 校验标题、分配 ID，并创建 `completed: false` 的记录。
7. Host 递增版本，返回包含新记录的完整快照。
8. `change()` 发布成功帧，资源注册表通知正在订阅的页面。
9. `submit()` 在收到成功结果后清空新增草稿，再结束忙碌状态。

```json
{
  "kind": "add",
  "title": "学习资源订阅逻辑"
}
```

清空草稿的回调放在成功路径中，因此写入失败时用户输入会保留，方便再次提交。[新增表单](src/client/TodoPage.tsx) · [请求处理](src/client/resource.ts) · [Host 写入](src/index.ts)

### 2. 查询与搜索

打开页面时通过 GET 读取全量列表。用户输入搜索词后，页面更新 `query`，计算 `query.trim().toLowerCase()`，再对每条标题转小写并执行 `includes()`，得到 `visible`。

搜索发生在当前已加载清单中。空关键词匹配全部标题。清单本身为空时显示「暂无待办」，清单有记录但筛选结果为空时显示「没有匹配的待办」。[查询与筛选](src/client/TodoPage.tsx)

### 3. 编辑标题

编辑流程需要先保存一份本地草稿，再在确认时提交。

1. 点击编辑按钮，`startEdit` 将记录的 ID 和当前标题写入 `edit`。
2. 对应 `TodoRow` 收到 `editTitle` 后展示编辑表单，输入框通过 `focusEdit` 获取焦点。
3. 输入变化时，`changeEditTitle` 更新编辑草稿。
4. 保存时对标题去除首尾空白，通过 `submit()` 发送 `rename`。
5. Host 按 ID 查找记录，保留其余字段并更新标题，返回新快照。
6. 成功回调 `cancelEdit()` 清除编辑状态，列表恢复普通展示。

```json
{
  "kind": "rename",
  "id": "11111111-1111-4111-8111-111111111111",
  "title": "整理 TodoList 中文说明"
}
```

写入失败时编辑草稿继续保留。用户也可点击取消，或在空闲状态下按 Escape 退出编辑。[行编辑逻辑](src/client/TodoPage.tsx)

### 4. 完成与恢复待办

复选框的 `onChange` 提供实际 `checked` 值，`toggleCompleted` 将它放入 `complete` 操作。Host 按 ID 更新 `completed`，资源快照发布后，复选框状态及标题样式随之更新。

```json
{
  "kind": "complete",
  "id": "11111111-1111-4111-8111-111111111111",
  "completed": true
}
```

恢复待办使用同一个操作，并将 `completed` 设为 `false`。发送明确目标值使 Host 直接应用用户选择的状态。[完成状态逻辑](src/client/TodoPage.tsx) · [Host 字段更新](src/index.ts)

### 5. 删除待办

点击删除按钮后，`deleteTask` 将 ID 交给 `submit()`。Host 确认记录存在后执行 `items.delete(id)`，递增版本，再返回删除后的完整清单。浏览器发布快照后，相应行从列表移除。

```json
{
  "kind": "delete",
  "id": "11111111-1111-4111-8111-111111111111"
}
```

以上写操作均通过 Host 返回的成功快照更新列表。HTTP 失败、响应 JSON 无效或请求异常时，`requestList()` 产生统一的 `todo/request-failed` 失败帧，写命令返回 `false`，页面显示「未能保存这次更改」。Host 的具体 HTTP 错误码保留在响应中，页面展示统一的本地化写错误。[错误帧与写命令](src/client/resource.ts)

## 十、共享、并发和卸载如何处理

列表在 Host、浏览器资源和页面三个位置分别具有对应的生命周期。[Host 生命周期](src/index.ts) · [资源生命周期](src/client/resource.ts) · [框架资源持有逻辑](../resources/src/client/resources.ts)

### 1. 数据保存范围

每个 Host 插件实例持有一份清单。同一 Host 下的工作区和 Session 共用这份内存数据。浏览器刷新后重新 GET，在 Host 仍运行时读取现有清单。Host 重启或插件重新激活时重新创建 `Map` 并填充初始示例。

### 2. 页面之间如何同步

同一客户端上下文内的主面板与右侧标签页订阅相同资源地址，任意一个页面写入成功后发布快照，另一个订阅页面也会收到列表更新。各页面的搜索词、草稿、编辑状态和忙碌标记独立保存。

独立浏览器窗口分别持有自己的客户端资源状态，通过后续 GET 或自身写入返回的快照读取 Host 最新清单。`TransformStream` 在浏览器本地传递结果，跨窗口更新的可见时间取决于各窗口的后续请求。

### 3. 旧响应如何处理

资源提供器保存当前接受的最大 `revision`。假设一次较早 GET 的版本为 `3`，较新写操作的版本为 `4`，写响应先发布后，晚到的版本 `3` 会被忽略。同版本响应仍可发布。

版本比较覆盖当前资源流的成功快照。Host 使用收到操作时的当前记录进行字段更新，同一记录的后续写入按 Host 的处理顺序生效。`busy` 属于页面局部状态，跨页面写入仍由 Host 按顺序处理。

### 4. 重新读取与卸载

每次 `read()` 都取消上一轮尚未完成的读取，通过组合后的 AbortSignal 跟随当前资源和本次读取的生命周期。最后一个订阅者释放资源时，注册表取消资源流并重置客户端快照，再次订阅会重新读取。

浏览器插件通过 `ctx.effect()` 管理注册和销毁，卸载时触发 `lifetime.abort()` 取消客户端写请求。资源提供器在 `finally` 中清除当前发布与重读引用、取消读取并释放流锁。

网络在 Host 已处理写入后中断时，浏览器收到的失败结果仍可能对应 Host 中已经完成的修改。后续重新读取可以确认清单的当前内容。

## 十一、样式与中文文案如何接入

`TodoPage.module.css` 使用 CSS Modules，将样式限定在本页面。内容区域最大宽度为 `640px`，页面允许滚动，输入区和行内容通过 `min-width: 0` 适配可收缩布局。标题设置 `overflow-wrap: anywhere` 处理长文本，完成项使用次级颜色和删除线。macOS 主面板根据 `mainPanel` 标记增加顶部框架留白。[页面样式](src/client/TodoPage.module.css)

`locales.ts` 定义 `workspaceTodo` 的英文和中文词典，中文词典通过英文键集合约束字段。导航标题、按钮辅助说明、输入框占位、加载状态及错误提示统一通过 `t(...)` 读取，图标按钮同时配有本地化 `aria-label` 和 Tooltip。[语言词典](src/client/locales.ts)

## 十二、JSX 函数属性报错如何理解

此前出现的 `JSX attribute values should not contain functions created in the same scope` 来自 `react-perf/jsx-no-new-function-as-prop`。它检查 JSX 属性中传入当前渲染作用域新建函数的情况，关注函数引用在重新渲染时发生变化的成本。[lint 配置](../../../.oxlintrc.json)

例如将箭头函数直接写在自定义按钮的 `onClick` 中，组件每次执行时都会创建一个函数对象。依赖浅比较的组件可能因此继续渲染。现有 `TodoRow` 使用 `useCallback` 定义 `startEdit`、`cancelEdit`、`changeEditTitle`、`toggleCompleted` 和 `deleteTask`，再将这些函数引用传给组件。[回调实现](src/client/TodoPage.tsx)

`startEdit` 依赖 `id`、`title` 和 `setEdit`。这些依赖保持相同时，`useCallback` 返回相同引用，标题变化时重新生成能读取新标题的回调。页面的 `submit`、新增输入变化和搜索输入变化也采用相同方式管理函数引用。

当前规则配置包含 `nativeAllowList: 'all'`，因此原生 `<form>` 上的内联提交处理函数适用该配置允许的范围。`Button`、`Input` 和 `Checkbox` 等自定义组件采用已声明的回调。

`useCallback` 缓存函数引用。组件是否跳过渲染还取决于其 memo 设置、其他 props 和状态变化。依赖列表应覆盖回调读取的变量，确保回调使用对应渲染的数据。

## 十三、Client compiler 失败如何理解

用户提供的构建日志显示 Client compiler 退出码为 `1`，其依赖的 Client bundle 和 Web build 随后标记为 SKIPPED。应先查看 TypeScript 最早输出的错误文件和诊断，再处理后续步骤。

```text
Client compiler 失败
  └── Client bundle 依赖未完成，跳过
        └── Web build 依赖未完成，跳过
```

此前排查定位到 `apps/web/tests/workspace-todo.e2e.ts` 引用 Host 测试 scaffold，同时被 Web Client 项目的测试目录收录。Host 依赖及 Cordis Context 类型合并因此进入 Client 编译程序，出现 TS6307、TS6059 和 Context 属性相关诊断。[Todo E2E](../../../apps/web/tests/workspace-todo.e2e.ts) · [Web Client 编译配置](../../../apps/web/tsconfig.json)

本次核对时，该 E2E 文件尚未出现在 Web Client 配置的排除列表，也尚未出现在根 Host 配置的显式测试包含列表。对应修复点是在前者排除 `tests/workspace-todo.e2e.ts`，并在后者包含 `apps/web/tests/workspace-todo.e2e.ts`，让该测试归属 Host 编译程序。[Host 编译配置](../../../tsconfig.host.json)

本次文档整理记录上述定位与修复点。编译结果仍需在配置调整后重新验证，完整构建状态以最新运行输出为准。

## 十四、建议的源码阅读顺序与验证范围

沿下面的顺序阅读，可以先建立数据模型，再理解请求与页面如何连接。

1. 阅读 `types.ts`，确认记录、快照、写操作和 JSON 校验。
2. 阅读 Host `index.ts`，跟踪初始化、GET 和 POST 对 `Map` 的操作。
3. 阅读 Client `resource.ts`，跟踪 HTTP 请求如何转换为共享资源快照。
4. 阅读 Client `index.ts`，确认资源、语言、左右入口和页面的注册位置。
5. 阅读 `TodoPage.tsx`，从新增表单逐步跟踪 `submit → change → publish`。
6. 阅读 `locales.ts` 和 CSS，确认文案、辅助说明与布局行为。

自动化测试的现有场景包含读取失败后重试、写失败保留草稿、新增、改名、完成与恢复、搜索、刷新、窄屏长标题、右侧入口及删除。具体断言以测试源码和对应期望文件为准。[E2E 场景](../../../apps/web/tests/workspace-todo.e2e.ts)

本文依据现有源码和此前构建诊断整理。本次文档任务的验证范围为 Markdown 文档检查，功能、E2E 及完整构建结果需查阅相应运行记录。
