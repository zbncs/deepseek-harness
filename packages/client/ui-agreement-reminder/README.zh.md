---
description: "登录后可从提醒弹窗打开 DeepSeek 用户协议。"
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-agreement-reminder

[English](README.md) | 中文

## 概述

登录 DeepSeek 后，可以从提醒弹窗打开正式用户协议，也可以关闭弹窗后继续使用。当前应用页面每观察到一次成功的登录，最多弹出一次提醒。

## 目录

- [使用本包](#use-this-package)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

<a id="use-this-package"></a>
## 使用本包

Web 组合包同时加载 `ui-agreement-reminder` 和[账号设置](../ui-settings-account/README.zh.md)。当账号状态从页面观察到的登录尝试进入成功状态时，提醒从 `shell.overlay` 弹出。页面加载时恢复已保存的登录态，提醒保持关闭。

中文界面中的协议链接打开中文文档，其他界面语言中的协议链接打开英文文档。关闭操作对当前页面中的本次登录尝试生效。

<a id="model-experience"></a>
## 模型体验

无。提醒只显示在应用页面中。

#### KV Cache 影响

模型请求的前缀无变化。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 页面须在登录成功前观察到进行中的登录尝试。登录成功后打开的页面会将该账号视为已登录。

<a id="dev-note"></a>
### 开发备注

提醒通过 `accountUi` 复用账号设置的状态流，并负责自身的弹窗注册和关闭状态。
