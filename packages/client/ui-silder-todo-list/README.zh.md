---
description: "Web 与桌面端右侧边栏的待办清单页面，以及页面读取和编辑所需的 Host 认证路由。"
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-silder-todo-list

[English](README.md) | 中文

<a id="summary"></a>
## 概述

在 Web 和桌面端，可以从右侧边栏的「开始」页签打开待办清单。页面按标题列出和筛选待办，允许所有者新增、重命名、完成、重新打开和删除待办。

## 目录

- [概述](#summary)
- [Host 存储](#host-storage)
- [模型体验](#model-experience)
- [KV 缓存影响](#kv-cache-effect)
- [已知限制与暂缓事项](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="host-storage"></a>
## Host 存储 {#host-storage}

需要所有者身份认证的路由为每个 Host 插件实例提供一份清单。Host 在插件激活时填充示例待办，将修改保留在内存中，直到插件卸载或 Host 重启。同一 Host 的工作区和会话共享清单。

待办页在挂载或读取失败后重试时调用 `GET /api/workspace-todo`。编辑时调用 `POST /api/workspace-todo`，使用 Host 确认后的快照更新页面。每个打开的页面各自保存快照，重新打开时从 Host 读取最新清单。

<a id="model-experience"></a>
## 模型体验 {#model-experience}

无。该页面不添加工具、提示词章节或会话事件。

<a id="kv-cache-effect"></a>
#### KV 缓存影响 {#kv-cache-effect}

无。清单不进入模型输入。

<a id="known-limitations-and-deferred-work"></a>
## 已知限制与暂缓事项 {#known-limitations-and-deferred-work}

- 清单保存在 Host 内存中，插件卸载或 Host 重启后复位。
- 每个打开的页面各自保存快照，其他页面中的编辑要等到该页面重新加载后才会出现。
- 同一 Host 的所有工作区和会话共享一份清单；按工作区持久化存储暂缓实现。

<a id="dev-note"></a>
### 开发备注

页面直接读取需要认证的 Host 路由，不再注册共享的 client 资源。挂载时的读取或 Host 确认的 `POST` 会替换页面快照；卸载页面会中止进行中的读取和写入。

[从右侧栏入口追踪待办列表的请求与渲染](../../../docs/study/sidebar-todo-demo.zh.md)
