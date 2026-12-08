# @deepseek-ai/dsh-client-ui-silder-todo-list

[English](README.md) | 中文

## 概要 {#summary}

Web 和桌面端的左侧导航及右侧边栏的「开始」页签都可以打开待办清单。页面按标题列出和筛选待办，允许所有者新增、重命名、完成、重新打开和删除待办。

## Host 存储 {#host-storage}

需要所有者身份认证的路由为每个 Host 插件实例提供一份清单。两个浏览器视图读取同一份清单。Host 在插件激活时填充示例待办，将修改保留在内存中，直到插件卸载或 Host 重启。同一 Host 的工作区和会话共享清单。

## 模型体验 {#model-experience}

无。该页面不添加工具、提示词章节或会话事件。

#### KV 缓存影响 {#kv-cache-effect}

无。清单不进入模型输入。
