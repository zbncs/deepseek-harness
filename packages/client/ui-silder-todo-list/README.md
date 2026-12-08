# @deepseek-ai/dsh-client-ui-silder-todo-list

English | [中文](README.zh.md)

## Summary

The Web and Desktop sidebars open a Todo list through the left navigation or the right Sidebar's Start tab. The page lists and filters tasks by title and lets the owner add, rename, complete, reopen, and delete them.

## Host storage

The authenticated owner route serves one list per Host plugin instance. Both browser views read the same list. The Host seeds the list on activation and keeps edits in memory until the plugin unloads or the Host restarts. The list is shared across workspaces and sessions in that Host.

## Model Experience

None, as the page adds no tools, prompt sections, or Session events.

#### KV Cache effect

None. The list does not contribute model input.
