# From a right sidebar entry to a Todo list

English | [中文](sidebar-todo-demo.zh.md)

## Summary

Open Todo list from the right sidebar guide, add “Prepare meeting notes” and reload. Follow Cordis registration, React state and Host data through this interaction. Run `pnpm run dev:web` at the repository root, connect a workspace and expand the right sidebar.

## Contents

1. [Entry and component](#entry)
2. [Initial read](#read)
3. [Adding and editing](#write)
4. [Debugging and reuse](#debug)

<a id="entry"></a>

## 1. How the entry opens a page

Search the [Web configuration](../../packages/bundle/web-app/cordis.patch.yml) for `ui-silder-todo-list`, the exact spelling used in this workspace. In the [manifest](../../packages/client/ui-silder-todo-list/package.json), the root entry runs on the Host and `./client` loads in the browser.

Break at `apply` in the [Client entry](../../packages/client/ui-silder-todo-list/src/client/index.ts) and follow three registrations.

1. `ctx.locale.register` registers the [dictionaries](../../packages/client/ui-silder-todo-list/src/client/locales.ts). The entry and page share `workspaceTodo` and can both call `t('title')`.
2. `sidebarRightTabs.register` defines the tab type. `guide` supplies the icon, order and title. `kind` identifies the definition.
3. `slots.inject` waits for the Slot declaration and `slots.register` registers `TodoPage` in `sidebar.right.pane.tab`. The sidebar looks up the component by definition `id`, so `key` and `id` both use `pluginId`. [Rendering site](../../packages/client/ui-sidebar-right/src/client/shell/SidebarRight.tsx)

<a id="read"></a>

## 2. Where the initial data comes from

[TodoPage](../../packages/client/ui-silder-todo-list/src/client/TodoPage.tsx) calls [useTodoList](../../packages/client/ui-silder-todo-list/src/client/useTodoList.ts). After mount, `useEffect` calls [requestList](../../packages/client/ui-silder-todo-list/src/client/request-list.ts) without a change, triggering GET. The browser validates the JSON before handing the snapshot to React.

| State | UI |
| --- | --- |
| `items === undefined` while loading | Skeleton and disabled creation |
| `readFailed` | Retry increments `readAttempt` to run another read |
| `items.length === 0` | Empty list |
| No matches in a populated list | Clear search to display all rows |

<a id="write"></a>

## 3. What happens on submission

`newTitle` holds the draft. Submission trims it and passes `{ kind: 'add', title }` to `submit`. Filter the browser network panel by `workspace-todo` and inspect the POST and returned list.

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

The [Host entry](../../packages/client/ui-silder-todo-list/src/index.ts) parses input with [shared types and validators](../../packages/client/ui-silder-todo-list/src/types.ts). The Host assigns IDs on creation and uses them for rename, completion and deletion. Successful writes increment `revision`. This counts writes in the current instance. The page uses the confirmed snapshot directly.

`busy` controls buttons and `pendingWrite.current` prevents a second submission before React renders again. Failed writes preserve drafts. If a response is lost, reopen the list to check the outcome before resubmitting. Unmount cancels pending requests.

[TodoRow](../../packages/client/ui-silder-todo-list/src/client/TodoRow.tsx) switches modes using `editTitle`. The page holds one edit object and passes its draft to the matching row. Escape cancels editing. A confirmed save exits edit mode. Search is derived from `query`.

<a id="debug"></a>

## 4. Debugging and reuse

Reloading recreates the Hook and reads Host memory again. Restarting the Host or reloading the plugin resets the sample data. Workspaces share the Host list and each page caches its snapshot. [Storage details](../../packages/client/ui-silder-todo-list/README.md)

For another page choose a unique tab ID, kind and dictionary namespace, then replace the business endpoint. Page-local data can live in a Hook. To show a count in another Slot, subscribe both components to one source. Separate Hook calls create separate state.

Use the [Web test](../../apps/web/tests/workspace-todo.e2e.ts) to check read retry, draft retention, editing, completion, search, reload and deletion.
