# Plugin-based frontend development in DeepSeek Harness

English | [中文](frontend-plugin-development.zh.md)

## Summary

Who puts the terms dialog on screen after sign-in? Why does a refresh keep the account signed in but hide the dialog? This tutorial assumes React and TypeScript experience and introduces Cordis through one feature. Follow it from application configuration to the browser’s `Modal` and check your predictions with two tests.

**60-minute session.** Spend 10 minutes locating code in chapters 1–2, 13 tracing startup in 3–4, 17 demonstrating registration and updates in 5–6, five following account data in 7, ten running the case in 8, and five discussing troubleshooting and extensions in 9–10.

## Table of contents

1. [Project and frontend architecture](#c1)
2. [Workspace and runtime layers](#c2)
3. [Cordis plugins](#c3)
4. [Browser startup and module loading](#c4)
5. [Composing UI with Slots](#c5)
6. [State and subscriptions](#c6)
7. [Host and Client communication](#c7)
8. [Building the sign-in reminder](#c8)
9. [Development conventions and troubleshooting](#c9)
10. [Tradeoffs and a reusable workflow](#c10)

<a id="c1"></a>

## 1. Project and frontend architecture

### 1.1 Start with one sign-in

Sign in, dismiss the reminder, reload, then sign out and sign in again. Ask when the dialog appears for the second time. To answer, identify which components participate in the page and which account states each observes.

### 1.2 From parent composition to registration

In a typical React implementation the parent JSX reveals both the dialog and its callback. This illustrative fragment omits component definitions.

```tsx
const [open, setOpen] = useState(false)
return <>
  <Login onSuccess={() => setOpen(true)} />
  <AgreementReminder open={open} onClose={() => setOpen(false)} />
</>
```

| Question | Direct composition | Reminder plugin |
| --- | --- | --- |
| Who selects the feature? | Page import | Web application configuration |
| Who selects its position? | JSX nesting | Layout declares `shell.overlay` and the plugin registers a component |
| Who observes success? | Login callback | Account plugin publishes a snapshot and the reminder checks the attempt ID |
| What updates the view? | Parent setter | Plugin writes the store and a Hook subscribes |
| Who cleans up? | Component effects on unmount | Cordis releases registrations and React releases subscriptions |

### 1.3 Design goals

The account plugin can serve both settings and the reminder. Layout reserves a global overlay area while the reminder decides when to appear. Search the component name for its registration, the Slot name for its layout, and the event name for its producer. These three searches lead directly to the relevant code.

<a id="c2"></a>

## 2. Workspace and runtime layers

### 2.1 Navigate the monorepo

Run these searches at the repository root. The first locates application composition, the second connects declaration, registration and rendering, and the third finds both ends of the event.

```sh
rg -n 'ui-agreement-reminder' packages/bundle/web-app tsconfig.client.json
rg -n 'shell.overlay' packages/client/ui-layout/src packages/client/ui-agreement-reminder/src
rg -n 'account-ui/change' packages/client/ui-settings-account/src packages/client/ui-agreement-reminder/src
```

### 2.2 Host and Client responsibilities

The Host owns the account and credentials. The browser Client holds the view used by the UI. The reminder only needs to detect a sign-in observed by this page, so keeping `open` in page memory starts each reload closed. Tracking acceptance across devices would require server-side account, version and confirmation records.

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

### 2.3 Core frontend modules

| Question | Source | Symbol |
| --- | --- | --- |
| What reaches the browser? | [Module graph](../../packages/client/modules/src/index.ts) | `__DSH_BOOT__` |
| Who owns layout? | [Layout](../../packages/client/ui-layout/src/client/index.ts) | `root`, `shell.overlay` |
| Who accepts registrations? | [Slots](../../packages/client/ui-slots/src/client/index.ts) | `register`, `inject` |
| Who assembles props? | [Renderer](../../packages/client/ui-renderer/src/client/scoped-slots.tsx) | `standardHookPropName` |
| What holds visibility? | [Store library](../../packages/client/store/src/client/index.ts) | `createSnapshotStore` |

<a id="c3"></a>

## 3. Cordis plugins

### 3.1 Definition and loading

Cordis reads a module’s exported dependencies and entry point. The reminder’s Host entry has an empty `apply()`. The Client entry supplies its browser behavior. Break on the first `ctx.effect` in the browser to catch activation, potentially before anyone signs in. [Host entry](../../packages/client/ui-agreement-reminder/src/index.ts) · [Client entry](../../packages/client/ui-agreement-reminder/src/client/index.ts)

### 3.2 Context

Cordis passes the plugin a context called `ctx`. To understand `ctx.accountUi.getSnapshot()`, find the provider and inspect its object. The following line exposes read access to the account plugin’s local `snapshot` variable. Each getter call reads the current view. [Account plugin](../../packages/client/ui-settings-account/src/client/index.ts)

```typescript
ctx.provide('accountUi', { getSnapshot: () => snapshot, clientMetadata: client })
```

### 3.3 Four uses of inject

| Location | Input | Purpose |
| --- | --- | --- |
| `package.json → dsh.client.inject` | Package names | Describe Client package dependencies |
| `export const inject` | `accountUi`, `locale`, `slots` | Let Cordis determine service readiness |
| `ctx.slots.inject` | `shell.overlay` and callback | Register when the layout declares the Slot |
| `register({ inject })` | Function returning an object | Supply sources and callbacks to the component |

Ask the audience to locate `locale`. The manifest names a package, the entry requests a service, and `locale: 'agreementReminder'` selects a dictionary namespace. These answer which package to load, which capability to use and which strings to read.

### 3.4 Events

```typescript
ctx.on('account-ui/change', update)
update(ctx.accountUi.getSnapshot())
```

The subscription handles future changes and the read initializes the plugin. If activation occurs while the browser awaits authorization, the initial snapshot provides the attempt ID. Listening only for subsequent events could deliver success first, leaving no ID to match. The event also carries `reset`. This handler consumes only the first argument. [Event type](../../packages/client/ui-settings-account/src/client/account-ui.ts)

### 3.5 Plugin lifetime

Dictionary registration returns a disposer to Cordis through `ctx.effect(() => ctx.locale.register(...))`. `ctx.on` owns event listening, and the `slots.inject` callback returns the result of `register` to the Slot system. Keep the `return` when converting the callback to a block body so cleanup can release the registration. React separately unsubscribes the component on unmount.

<a id="c4"></a>

## 4. Browser startup and module loading

### 4.1 Application entry

Follow the [development guide](../development.md) to prepare Node and pnpm, run `pnpm install` at the repository root, then run `pnpm run dev:web`. Open the address printed by the terminal and inspect `window.__DSH_BOOT__` in browser developer tools. Search the graph for `ui-agreement-reminder`.

### 4.2 Application composition

Find the plugin ID in the Web overlay, look up its `name` in the adjacent dependency manifest and open the workspace package. Configuration selects the plugin and the manifest makes its package resolvable. [Web overlay](../../packages/bundle/web-app/cordis.patch.yml) · [Resolver dependencies](../../packages/bundle/web-app/package.json)

```yaml
- id: ui-agreement-reminder
  name: '@deepseek-ai/dsh-client-ui-agreement-reminder'
```

### 4.3 Client module loading

The Host embeds the composed graph in the page. A browser bundle registers module factories, which run when entries are resolved. Cordis then checks runtime services. If the script downloaded but the entry breakpoint did not fire, inspect service availability and startup diagnostics. [Browser boot](../../packages/client/web/src/boot.ts) · [Graph parser](../../packages/client/modules/src/client/manifest.ts)

### 4.4 Activation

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

The diagram shows dependencies on a successful first boot. Service readiness determines activation, so file order alone cannot predict execution time. After startup checks the renderer takes over the boot DOM and enters layout through `root`. [Startup rules](../subsystems/web-client.md) · [Root renderer](../../packages/client/ui-renderer/src/client/app.tsx)

<a id="c5"></a>

## 5. Composing UI with Slots

### 5.1 Slot ownership

Search for `shell.overlay` instead of the component name. Layout knows the Slot name and container position. A feature plugin knows its component. The shared Slot name connects them and allows several independent overlays.

### 5.2 Declaration and registration

Layout declares `'shell.overlay': { kind: 'list', scope: 'root' }` under `root`. A list accepts multiple contributions and root scope binds them to the application. This excerpt runs inside the reminder’s `apply` after creating `open`. [Layout declaration](../../packages/client/ui-layout/src/client/index.ts)

```typescript
ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: 'account.agreement-reminder', locale: 'agreementReminder',
    inject: () => ({ hooks: { open }, dismiss: () => { open.set(false) } }),
  }, AgreementReminder))
```

`name` selects the position and `id` identifies this contribution. The final argument supplies a component function so the renderer can create React elements. One registration handles subsequent sign-ins through state updates.

### 5.3 React rendering

Find `const overlays = useMemo(() => renderSlot('shell.overlay', {}), [renderSlot])` in `AppFrame`, then search for `data-shell-overlay` to locate the container receiving `overlays`. A child subscription can trigger an update even when its parent reuses an element. [AppFrame](../../packages/client/ui-layout/src/client/AppFrame.tsx)

### 5.4 Injected props and type inference

```typescript
type AgreementReminderProps = PropsRuntime<'shell.overlay'> & PropsLocale<'agreementReminder'> & InjectFace<{
  hooks: { open: HostObservable<boolean> }
  dismiss: () => void
}>
```

`PropsRuntime` describes runtime props, `PropsLocale` constrains translation keys and `InjectFace` maps the injection declaration to component prop types. At runtime the renderer visits `hooks`, maps `open` to `useOpen` via `standardHookPropName` and binds a subscription. `dismiss` passes through as a callback. Type declarations alone cannot create runtime values. [Prop assembly](../../packages/client/ui-renderer/src/client/scoped-slots.tsx)

### 5.5 Choosing a Slot

| Feature | Start here | Check next |
| --- | --- | --- |
| Global dialog | `shell.overlay` | Each entry controls its visibility |
| Sidebar footer button | `sidebar.footer.action` | Handle collapsed mode via `wide` |
| Main page | `main` | A `keyed` Slot needs the layout to select its key |

After choosing a Slot, compare an existing registration with its `renderSlot` call. For main pages, trace which action changes the selected key. [Slot mechanics](../subsystems/slots.md)

<a id="c6"></a>

## 6. State and subscriptions

### 6.1 State ownership

Temporary input expansion fits local `useState`. Account events arrive outside React, so the plugin writes a subscribable value with `createSnapshotStore`. Use `defineStore` when the Slot should manage an instance and expose actions to the component.

### 6.2 Four store utilities

These functions come from the project’s [Client Store](../../packages/client/store/src/client/index.ts). Predict the log output and compare writes before and after unsubscribing.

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

This prints `true` twice. The first comes from synchronous notification. Reading `getSnapshot()` after cancellation still yields the later `false`. The second comes from shallow comparison. `notifySubscribers` iterates a copy of the listeners, logging individual failures while continuing delivery. Normal store writes already notify subscribers.

### 6.3 Register state and actions with defineStore

This independent teaching entry switches between two options in the expanded sidebar. `defineStore` returns a definition. The registration’s `store` field lets the framework create an instance. The component receives `useStore` and `actions`, and a click runs an action that edits the draft. [Example notes](../cookbook/agreement-reminder-walkthrough.md)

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

### 6.4 Hook binding and subscription

Find this line inside `bindSnapshotSelector`. `subscribe` tells React when to read again, `getSnapshot` returns the current value, `sel` picks relevant fields and `eq` compares selections. The reminder stores a boolean, so `useOpen(value => value)` selects the entire value. [Binding](../../packages/client/ui-renderer/src/client/bind.ts)

```typescript
return useSyncExternalStoreWithSelector(subscribe, getSnapshot, undefined, sel, eq)
```

### 6.5 Updates and rendering

Suppose the sidebar also tracks an unread count. A component selecting `state.activeTab` sees the same selection when only the count changes. A selector creating a fresh object produces a new reference for the default `Object.is` comparison. Pass `shallowEqual` when appropriate. Inspect both the raw snapshot and the selection when debugging.

<a id="c7"></a>

## 7. Host and Client communication

### 7.1 API Gateway

The Host exposes methods for remote calls. Generated descriptors and codecs constrain inputs and results. Client Remotes groups those methods under `ctx.remote`. Trace a browser call by namespace to its service definition and then the Host implementation. [Communication architecture](../api-gateway.md) · [Host account service](../../packages/account/deepseek-account/src/index.ts)

### 7.2 Calls and streams

Find `ctx.remote.account.startSignIn` in the account entry. On sign-in, the plugin submits client information and awaits this call. Authorization continues, and `ctx.remote.account.watch(signal)` streams later changes. Treating the initial return as completion would show the dialog early. [Account entry](../../packages/client/ui-settings-account/src/client/index.ts)

### 7.3 Client models and services

The account view held in the browser serves as the Client model. `accountUi` exposes a reader. The reminder only needs `failed`, `view.status` and `view.attempt`. An account badge can reuse the same view and select its own fields.

### 7.4 Events and subscriptions

Inside `whenAccess('account/watch', ...)` find `ctx.remote.$stream` and then `ctx.emit('account-ui/change', snapshot, reset)`. The former connects a remote call to cancellation. The latter broadcasts within the browser. When a breakpoint shows the new snapshot, inspect the attempt ID received by the reminder.

<a id="c8"></a>

## 8. Building the sign-in reminder

### 8.1 Requirements

Show the terms after the page observes an in-progress sign-in followed by success with the same ID and stored credentials. The user can open the terms or dismiss the dialog. Dismissal changes memory only. Restoring an account or replaying success after dismissal keeps it closed. A new sign-in can show it again.

### 8.2 Read the source

Ask what each variable controls. `pendingAttemptId` provides a comparison for the next success message and needs no visual update. `open` controls what the user sees and needs a subscription. Both live inside `apply` so each activation gets fresh state.

### 8.3 Package setup

Use `packages/client/ui-agreement-reminder` as a model. Choose a unique package name, export the Host entry at the root and the browser artifact at `./client`. List service or layout packages in `dsh.client.inject` and declare workspace dependencies for imports. Build with `clientBundle` and reference the project from the root Client configuration. [Manifest](../../packages/client/ui-agreement-reminder/package.json) · [Build configuration](../../packages/client/ui-agreement-reminder/tsdown.config.ts) · [Project references](../../tsconfig.client.json)

### 8.4 Business logic

This excerpt handles state in the Client entry. Start with `succeeded`, then find which phases supply the pending ID.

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

| Snapshot or action in order | Pending ID afterwards | Dialog |
| --- | --- | --- |
| Initial read with credentials and completed A | Empty | Closed |
| B waiting for browser | B | Closed |
| B committing with stored credentials | B | Closed |
| B succeeds with stored credentials | Empty | Open |
| Acknowledge | Empty | Closed |
| Replay B success | Empty | Closed |

The success branch compares and then clears the ID even on a mismatch. `attempt.phase === 'failed'` clears the attempt ID. A top-level `failed` closes the dialog and returns early, retaining the previous ID. Inspect both fields separately.

### 8.5 UI component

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

Close and acknowledge both invoke `dismiss`. The terms link opens separately. `t` resolves labels and the URL for the current language. Open the link during the demo and observe the dialog on the original page. [Component](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) · [Dictionaries](../../packages/client/ui-agreement-reminder/src/client/locales.ts)

### 8.6 Registration and composition

Check the package name in the Web configuration from chapter 4, then verify that `shell.overlay` receives `account.agreement-reminder` as in chapter 5. Dictionaries, account listeners, the initial read and registration belong to one activation. Verify that `hooks.open` and `dismiss` reference the same store.

### 8.7 Runtime sequence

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

### 8.8 Testing and debugging

Run this command at the repository root. The test runtime provides an account service and publishes simulated snapshots so the demo can proceed without waiting for external authorization. [Test source](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

```sh
pnpm exec vitest run packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx
```

The first test covers commit, opening, URL, dismissal, duplicate success and another sign-in. The second covers restoration, cancellation, expiry and failure. Break at `update`, `const observed`, `open.set(true)` and the component’s `useOpen` call. Replaying success reaches the second breakpoint and skips the third.

<a id="c9"></a>

## 9. Development conventions and troubleshooting

### 9.1 TypeScript

Find `declare module` in the component. Declaration merging associates `agreementReminder` with its keys in `LocaleNamespaceMap`, allowing `PropsLocale` to check `t('title')`. `import type {}` brings in type augmentations. Runtime services still require provider plugins. [Frontend guidelines](../core-guidelines/frontend.md)

### 9.2 UI and styles

Reuse `Modal` and `Button` from `ui-primitives`. Pass the title, description, close label and footer as props. Keep link styling in the CSS Module. During the demo, tab between controls, press Escape and check where focus returns. [Local styles](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.module.css)

### 9.3 Localization

Add keys to each dictionary and match the namespace in `locale.register` to the Slot’s `locale`. After switching languages, check visible labels, the accessible close name and the link destination.

### 9.4 Build and test

Use the focused test in chapter 8 during development. Build the plugin with `pnpm --filter @deepseek-ai/dsh-client-ui-agreement-reminder run bundle`. For full workspace build verification run `pnpm run build`, which covers artifacts and build checks. The presenter should also exercise sign-in, dismissal, reload and another sign-in in the Web app with a real account stream.

### 9.5 Troubleshooting

| Symptom | First observation | Next step |
| --- | --- | --- |
| Package missing from graph | Web entry `name` | Check resolver dependencies, platform and `./client` export |
| Downloaded but inactive | `apply` breakpoint | Match service names to providers |
| Component never mounts | `slots.inject` callback | Match declaration and rendering names |
| Mounted but invisible | `observed` and `view.status` | Compare attempt IDs and credential state |
| Write has no visible effect | `getSnapshot()` and selection | Check instance identity and equality |
| `ImportMeta.dirname` type error | Types for `tsdown.config.ts` | Compare `/// <reference types="node" />` at the top and check Node type resolution |

<a id="c10"></a>

## 10. Tradeoffs and a reusable workflow

### 10.1 Benefits and costs

Teams can share layout and account services. Tracing a dialog now spans composition, service events, Slot registration and subscriptions. During review, ask who supplies data, who decides visibility and who releases registrations so maintainers can trace the code.

### 10.2 Choosing an implementation

Edit the existing CSS Module for a terms-link style change. A separate post-login announcement can reuse the account view and global Slot. If both overlays require priority, define ordering and dismissal behavior explicitly. A list accommodates multiple contributions.

### 10.3 Reusable workflow

1. Specify observable outcomes for first use, repetition, reload and sign-out.
2. Search by component, Slot and event names to locate data and layout owners.
3. Choose whether React, the plugin, the Slot or the Host owns each value.
4. Connect services, initialize from snapshots, subscribe and assign cleanup.
5. Register UI and dictionaries, compose the target application and check boot, mounting and updates.

### 10.4 Feature checklist

- [ ] The Web configuration resolves the package and the entry breakpoint fires.
- [ ] Provider, event, initial snapshot and failure handling are identified.
- [ ] Position, scope and contribution ID match expectations and disposal releases the registration.
- [ ] The component reads the right store and keyboard behavior, translations and accessible names are verifiable.
- [ ] Focused tests cover normal, repeated and failed operations and the application has been exercised.

**Workshop exercise.** Show a sidebar announcement button after sign-in and open an announcement on click. Register the button in `sidebar.footer.action` and the dialog in `shell.overlay`. One plugin creates a shared `open`. The button writes `true`, and the overlay subscribes and writes `false` on dismissal. Ask who closes it on sign-out and which snapshot to read on reload.
