---
description: "The right Sidebar Todo list page in the web and desktop clients, and the authenticated Host route it reads and edits."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-silder-todo-list

English | [中文](README.zh.md)

## Summary

The right Sidebar's Start tab opens a Todo list in Web and Desktop. The page lists and filters tasks by title and lets the owner add, rename, complete, reopen, and delete them.

## Table of Contents

- [Summary](#summary)
- [Host storage](#host-storage)
- [Model Experience](#model-experience)
- [KV Cache effect](#kv-cache-effect)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

-----

<a id="host-storage"></a>
## Host storage

The authenticated owner route serves one list per Host plugin instance. The Host seeds the list on activation and keeps edits in memory until the plugin unloads or the Host restarts. The list is shared across workspaces and sessions in that Host.

The Todo page reads `GET /api/workspace-todo` on mount and on retry after a read failure. Edits use `POST /api/workspace-todo` and update the page from the confirmed snapshot. Each open page holds its own snapshot. Reopening the page reads the latest list from the Host.

<a id="model-experience"></a>
## Model Experience

None, as the page adds no tools, prompt sections, or Session events.

#### KV Cache effect

None. The list does not contribute model input.

## Known Limitations and Deferred Work

- The list lives in Host memory and resets when the plugin unloads or the Host restarts.
- Each open page keeps its own snapshot, so edits made in another page do not appear until that page reloads.
- One list is shared by every workspace and session in the Host, and durable per-workspace storage is deferred.

<a id="dev-note"></a>
### Dev Note

The page reads the authenticated Host route directly instead of registering a shared client resource. A mount read or a confirmed `POST` replaces the page snapshot, and unmounting aborts in-flight reads and writes.

[Follow the sidebar registration and request flow](../../../docs/study/sidebar-todo-demo.md)
