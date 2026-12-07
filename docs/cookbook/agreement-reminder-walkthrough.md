# Understand Web UI plugins through the agreement reminder

English | [中文](agreement-reminder-walkthrough.zh.md)

## Summary

Use the agreement reminder after sign-in to learn how a Web UI plugin works. Follow one sign-in through Web profile loading, the account event, the reminder state, and React rendering. Then follow the same steps to add your own feature.

## Table of Contents

- [Find the browser entry from the Web profile](#load-the-plugin)
- [Follow a sign-in through dismissal](#follow-a-sign-in)
- [Build the next plugin](#build-the-next-plugin)
- [Client store functions and examples](#client-store-functions)

<a id="load-the-plugin"></a>

## 1. Find the browser entry from the Web profile

Find `ui-agreement-reminder` in the Web bundle's `cordis.patch.yml`, then open the package's `package.json`. The Host loads the package root entry, whose `apply()` is empty for this UI-only plugin. The client module loader uses `dsh.client` to find `lib/client.js` through the `./client` export. Cordis in the browser then runs the Client `apply()`. [Web bundle configuration](../../packages/bundle/web-app/cordis.patch.yml) · [Package manifest](../../packages/client/ui-agreement-reminder/package.json) · [Client module loading](../../packages/client/modules/README.md)

### Create observable dialog state

`createSnapshotStore` comes from the repository's `@deepseek-ai/dsh-client-store` package. The reminder declares it in `devDependencies` in `package.json` and creates the store in the Client `apply()` so the account event callback and the reminder component share the same value. The argument `false` is the initial value. TypeScript infers that the store holds a boolean. [Store package](../../packages/client/store/README.md) · [Plugin dependencies](../../packages/client/ui-agreement-reminder/package.json) · [Reminder entry](../../packages/client/ui-agreement-reminder/src/client/index.ts)

```ts client
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

const open = createSnapshotStore(false)
console.log(open.getSnapshot()) // false
open.set(true)
console.log(open.getSnapshot()) // true
```

`getSnapshot()` reads the current value, `set(value)` writes a new value, and `subscribe(listener)` lets a listener receive updates when the value changes. In the reminder plugin, the account event and dismissal button call `set()`. The plugin passes the store through `hooks: { open }` so the slot renderer subscribes to it and supplies `useOpen` to the React component. The component calls `useOpen(value => value)` to read the current value and passes it to `Modal`. [Store implementation](../../packages/client/store/src/client/index.ts) · [React subscription implementation](../../packages/client/ui-renderer/src/client/bind.ts) · [Agreement component](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx)

Then use `ctx.slots.register(...)` to add `AgreementReminder` to `shell.overlay`. The application frame calls `renderSlot('shell.overlay', {})` to render that position. The shared `Modal` returns `null` when it receives the initial value `false`, so the reminder stays hidden on startup. [Client entry](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [Application frame](../../packages/client/ui-layout/src/client/AppFrame.tsx) · [Modal](../../packages/client/ui-primitives/src/client/Modal.tsx)

| Code | Purpose |
|---|---|
| `export const inject = ['accountUi', 'locale', 'slots']` | Wait for the Cordis services before running `apply()` |
| `ctx.slots.inject('shell.overlay', callback)` | Wait for the frame to declare the slot before running the registration callback |
| `register({ inject: () => ({ hooks: { open }, dismiss }) }, Component)` | Supply the observable `open` state and the `dismiss` callback to the component |

<a id="follow-a-sign-in"></a>

## 2. Follow a sign-in through dismissal

The account UI plugin receives Host account updates through `remote.account.watch()` and emits `account-ui/change`. The reminder subscribes to this event in `apply()` and reads `accountUi.getSnapshot()` once so that `update()` also processes the state available when the plugin starts. [Account UI plugin](../../packages/client/ui-settings-account/src/client/index.ts) · [Reminder state handling](../../packages/client/ui-agreement-reminder/src/client/index.ts)

```mermaid
flowchart TD
    Account["remote.account.watch()"] --> Event["account-ui/change"]
    Event --> Update["update({ view, failed })"]
    Update -->|"succeeded + credential-stored + matching attempt.id"| Open["open.set(true)"]
    Open --> Hook["useOpen(value => value)"]
    Hook --> Modal["Modal open=true"]
    Modal -->|"dismiss()"| Close["open.set(false)"]
```

Suppose the user starts signing in on the current page and the attempt ID is `A`. Follow each change in `update()`.

| State or user action | Plugin action | Page behavior |
|---|---|---|
| `waiting-browser`, attempt `A` | Save `A` as `pendingAttemptId` | Sign-in proceeds and the reminder stays closed |
| `committing`, attempt `A` | Keep `A` and wait for success | The reminder stays closed |
| `succeeded`, attempt `A`, credentials stored | Check the ID, clear `pendingAttemptId`, and call `open.set(true)` | Show the agreement reminder |
| Click Got it | `dismiss()` calls `open.set(false)` | Close the reminder |
| Another success snapshot for `A` | The pending ID has already been cleared | The reminder stays closed |

When a reload restores an already signed-in account, the page has no observed pending attempt and the reminder stays closed. Cancellation, expiration, and sign-in failure clear the pending attempt. The test drives the branches with simulated account updates. [Client tests](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

<a id="build-the-next-plugin"></a>

## 3. Build the next plugin

1. **Find the trigger and its identifier.** A task-completion reminder needs the service that publishes completion and a task ID to prevent duplicate reminders. Find the owner of the state, then check how to read its current value, subscribe to later updates, and handle reconnects. [Extension points](../architecture.md)
2. **Choose the registration point and find an example.** Use `shell.overlay` for an app-wide dialog. For a control in the chat composer, inspect how `conversation.input.attachments` is used. Read the slot declaration, the `renderSlot` call, and existing contributions to learn where it appears and which props it requires. Register a model tool through `ctx.tools.register(defineTool(...))`. [Slots reference](../subsystems/slots.md) · [Composer attachment plugin](../../packages/client/ui-attachment/src/client/index.ts) · [Tool tutorial](../user/develop/basic/tool.md)
3. **Verify rendering before connecting the real event.** Set a new dialog's initial `open` value to `true` during development to check its position and dismiss action. Restore `false`, then connect the event. When debugging, put breakpoints in the event callback, at `open.set(true)`, and at the component's `useOpen(...)` call to check event delivery, the show condition, and the value React reads. [Reminder entry](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [Agreement component](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx)
4. **Add the package to the profile and verify the full interaction.** For a Web UI package in this repository, add the `./client` export and build configuration, register the project in `tsconfig.client.json`, and add the Web bundle dependency and `cordis.patch.yml` entry. Then trigger the feature through its normal entry point and verify dismissal, repeated updates, and a page reload. For a Host plugin, use a local `--patch` to test the first registration. [Client package checklist](../../packages/client/AGENTS.md#new-plugin-package-checklist) · [Sign-in replay test](../../apps/web/tests/account-login.e2e.ts) · [Local plugin tutorial](../user/develop/basic/index.md)

<a id="client-store-functions"></a>

## 4. Client store functions and examples

### Store and publish state with `createSnapshotStore()`

When a Client event callback needs to update UI state, create a store in the plugin's `apply()`. Use `getSnapshot()` to read the current value, `set(next)` to replace the whole value, and `update(draft => ...)` to change fields within an object. This example subscribes directly to changes. A real slot component can read the same store through the hook supplied by the renderer. [Implementation](../../packages/client/store/src/client/index.ts)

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

`subscribe()` returns a function that removes the subscription. The `set()` call after unsubscribing still updates the state. With `{ persist: { name: 'example.panel' } }`, the store saves its value under that name in the browser's `localStorage`. [Store package](../../packages/client/store/README.md)

### Declare slot state and actions with `defineStore()`

Use `init` to create an initial value for each instance and `actions` to specify the changes a component can make. A plugin passes the returned handle as the `store` field in `ctx.slots.register()`, and the framework manages the instance. The component reads state through `useStore(state => state.activeTab)` and writes through `actions.selectTab('activity')`. The standalone example creates an instance with `.create()` as a test would. [Layout plugin store](../../packages/client/ui-layout/src/client/stores.ts) · [Slot component inputs](../subsystems/slots.md)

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

#### Register the store with a slot and use it in the component

Put this example in the UI plugin's `src/client/index.ts`. It registers two buttons in the existing `sidebar.footer.action` slot and shows the active button at the bottom of the expanded sidebar. `PropsRuntime` supplies the slot owner's `wide` prop, `PropsStore` derives `useStore` and `actions` from the store type, and `PropsLocale` supplies `t()`. The example uses `createElement`, so the Client entry can use `.ts`. [Sidebar slot render site](../../packages/client/ui-sidebar/src/client/SidebarRoot.tsx) · [Client package checklist](../../packages/client/AGENTS.md#new-plugin-package-checklist)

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

1. **Pass the store during registration.** `createPanelStore()` constructs the handle inside `apply()`. `ctx.slots.inject()` waits for the sidebar to declare the slot. Then `register()` associates `store` with `PanelSwitch`. The framework creates the state instance from that handle and gives the component `useStore` and `actions`.
2. **Read the state during rendering.** `useStore(state => state.activeTab)` subscribes to the current selection. The initial value is `overview`, so Overview is selected first.
3. **Call the action on click.** Clicking Activity calls `actions.selectTab('activity')`. The action updates the draft, the store publishes the new state, and `useStore` triggers a render with Activity selected.

### Compare selector results with `shallowEqual()`

When a selector returns a new object, use `useStore(state => ({ activeTab: state.activeTab }), shallowEqual)` to compare successive results. For objects, the function checks the keys and values at the first level. If a value is itself an object, the function compares that object's reference. [Implementation](../../packages/client/store/src/client/index.ts)

```ts client
import { shallowEqual } from '@deepseek-ai/dsh-client-store'

console.log(shallowEqual({ tab: 'activity' }, { tab: 'activity' })) // true
console.log(shallowEqual({ panel: { open: true } }, { panel: { open: true } })) // false
```

### Notify a group of listeners with `notifySubscribers()`

Use this function to dispatch changes from a custom observable source. Pass the listener collection first, the error log prefix second, and the arguments for each listener after that. If a listener throws, the function logs the error and continues notifying the remaining listeners. [Implementation](../../packages/client/store/src/client/index.ts)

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
