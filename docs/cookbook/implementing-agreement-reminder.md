# Implement the agreement reminder after sign-in

English | [中文](implementing-agreement-reminder.zh.md)

## Summary

Follow the agreement reminder from the Web profile to the browser dialog. The reminder appears when the current Web page observes the same DeepSeek sign-in attempt progress to success. The user can open the published terms or dismiss the dialog, and a later sign-in can show another reminder.

## Table of Contents

- [1. Prepare the Host and Client entries](#prepare-the-entrypoints)
- [2. Add the plugin to the Web profile](#compose-the-web-profile)
- [3. Prepare Client copy and state](#prepare-the-client)
- [4. Listen for account updates and decide when to open](#handle-account-events)
- [5. Register the global slot and connect React](#connect-the-slot)
- [6. Render and dismiss the dialog](#render-and-dismiss)
- [7. Verify and troubleshoot](#verify)

<a id="prepare-the-entrypoints"></a>

## 1. Prepare the Host and Client entries

Use `packages/client/ui-agreement-reminder` for the example. When its configuration row is enabled, the Host loads the package root export and calls the empty `apply()` in `src/index.ts`. The browser entry is `src/client/index.ts`. The component, styles, and copy live in `AgreementReminder.tsx`, `AgreementReminder.module.css`, and `locales.ts`. [Host entry](../../packages/client/ui-agreement-reminder/src/index.ts) · [Client entry](../../packages/client/ui-agreement-reminder/src/client/index.ts)

In the package manifest, declare `dsh.client.platform: "web"` and point the `./client` export at `lib/client.js`. The package TypeScript project emits JavaScript under `lib/types`, and `clientBundle` in `tsdown.config.ts` bundles that output. The Node type reference at the top of the build configuration gives editors the declaration for `import.meta.dirname`. [Package manifest](../../packages/client/ui-agreement-reminder/package.json) · [Build configuration](../../packages/client/ui-agreement-reminder/tsdown.config.ts)

<a id="compose-the-web-profile"></a>

## 2. Add the plugin to the Web profile

Add a project reference in the root `tsconfig.client.json` to include the package in Client compilation. Add a `workspace:*` dependency in the Web bundle manifest so the profile can resolve the package name. Add the plugin row to the Web bundle patch. The following block shows the row as a standalone patch. [Client project references](../../tsconfig.client.json) · [Web bundle dependencies](../../packages/bundle/web-app/package.json) · [Web bundle patch](../../packages/bundle/web-app/cordis.patch.yml)

```yaml
- insert:
    - id: ui-agreement-reminder
      name: '@deepseek-ai/dsh-client-ui-agreement-reminder'
```

The Loader uses the row's `name` to load the Host entry. The browser module system scans enabled package rows, uses `dsh.client` to load `./client`, and runs the Client entry in the browser's Cordis context. The configuration ID `ui-agreement-reminder` identifies the profile row. The later registration ID `account.agreement-reminder` identifies the component in the slot. [Client module system](../../packages/client/modules/README.md)

<a id="prepare-the-client"></a>

## 3. Prepare Client copy and state

Declare `inject = ['accountUi', 'locale', 'slots']` in the Client entry. Cordis waits for the account state service, locale service, and slot registry before calling `apply()`. Use `ctx.effect()` to register the `agreementReminder` dictionary so it is withdrawn when the plugin unloads. The Chinese interface links to the Chinese terms. Other interface languages link to the English terms. [Client dependencies and dictionaries](../../packages/client/ui-agreement-reminder/src/client/index.ts) · [Locale dictionaries](../../packages/client/ui-agreement-reminder/src/client/locales.ts)

Create two values inside the same `apply()`. React subscribes to `open = createSnapshotStore(false)`, which holds whether the dialog is open. The local variable `pendingAttemptId` tracks the sign-in attempt that this page observed. The account event handler reads that variable to decide whether to call `open.set(true)`. Both values belong to the plugin activation, which starts with a closed dialog and no pending attempt. [Store package](../../packages/client/store/README.md) · [State variables](../../packages/client/ui-agreement-reminder/src/client/index.ts)

<a id="handle-account-events"></a>

## 4. Listen for account updates and decide when to open

Account UI receives Host account snapshots through `remote.account.watch()` and emits `account-ui/change` on the Client. The reminder subscribes with `ctx.on('account-ui/change', update)` and calls `update(ctx.accountUi.getSnapshot())` right away. This lets a plugin that loads during sign-in record the attempt already in progress. [Account UI event source](../../packages/client/ui-settings-account/src/client/index.ts) · [Reminder listener](../../packages/client/ui-agreement-reminder/src/client/index.ts)

`update()` first checks whether the account state stream has failed or the account has no stored credentials. Either condition closes the dialog. A failed stream also ends processing for this update and retains the previously recorded attempt ID. For an available snapshot, process the sign-in phase as follows. [Account state type](../../packages/client/ui-settings-account/src/client/account-ui.ts) · [Sign-in attempt types](../../packages/account/deepseek-account/src/types.ts)

| Sign-in phase in the snapshot | Change to `pendingAttemptId` | Change to the dialog |
|---|---|---|
| `initializing`, `waiting-browser`, `exchanging`, or `committing` | Record `attempt.id` | Wait for success |
| `succeeded` | Compare the current ID and then clear the pending ID | Open when the IDs match and the state is `credential-stored` |
| `cancelled`, `expired`, `failed`, or no attempt | Clear the pending ID | These phases leave the opening condition unsatisfied |

For example, account UI receives `committing` for attempt `A`, then receives `succeeded` for the same `A`. The second snapshot opens the dialog and consumes the pending ID. A duplicate success snapshot cannot satisfy the opening condition again because the ID has been cleared. After a reload, a first snapshot containing a completed attempt or a restored sign-in has no matching pending ID in the new plugin instance, so the dialog stays closed. [State decisions and deduplication](../../packages/client/ui-agreement-reminder/src/client/index.ts)

<a id="connect-the-slot"></a>

## 5. Register the global slot and connect React

The application frame declares `shell.overlay` and renders it through `renderSlot('shell.overlay', {})`. The reminder calls `ctx.slots.inject('shell.overlay', ...)` to wait for that declaration, then calls `ctx.slots.register(..., AgreementReminder)` to add the component. The slot lives in the application frame, so the dialog is independent of the selected chat session. [Slot declaration](../../packages/client/ui-layout/src/client/index.ts) · [Application frame render site](../../packages/client/ui-layout/src/client/AppFrame.tsx) · [Reminder registration](../../packages/client/ui-agreement-reminder/src/client/index.ts)

The registration's `inject` returns `{ hooks: { open }, dismiss }`. The slot renderer binds `hooks.open` to the React hook `useOpen` and connects React using the store's `subscribe()` and `getSnapshot()`. The component receives `dismiss` as a callback prop. Calling it writes `open.set(false)`. [Slot injection binding](../../packages/client/ui-renderer/src/client/scoped-slots.tsx) · [React subscription](../../packages/client/ui-renderer/src/client/bind.ts)

<a id="render-and-dismiss"></a>

## 6. Render and dismiss the dialog

`AgreementReminder` calls `useOpen(value => value)` to read the boolean and passes it to the shared `Modal`. For `false`, `Modal` returns `null`. For `true`, `Modal` renders the dialog and backdrop into `document.body`. The component reads the title, description, terms link, and button labels through `t()`. [Reminder component](../../packages/client/ui-agreement-reminder/src/client/AgreementReminder.tsx) · [Modal rendering](../../packages/client/ui-primitives/src/client/Modal.tsx)

Got it calls `dismiss` directly. The close button, Escape, and a backdrop click call the same handler through `Modal.onClose`. When the store publishes `false`, React renders again and removes the dialog. Dismissal applies to this page's reminder, which informs the user where to find the terms. The sequence shows sign-in through dismissal.

```mermaid
sequenceDiagram
    participant Host as deepseekAccount (Host)
    participant Account as ui-settings-account (Client)
    participant Reminder as ui-agreement-reminder (Client)
    participant Renderer as Slot renderer / React
    Host-->>Account: account/watch snapshot, attempt A in progress
    Account-->>Reminder: account-ui/change
    Note over Reminder: pendingAttemptId = A
    Host-->>Account: credential-stored + succeeded, attempt A
    Account-->>Reminder: account-ui/change
    Reminder->>Reminder: Clear pendingAttemptId
    Reminder-->>Renderer: open.set(true)
    Renderer->>Renderer: useOpen() → Modal
    Renderer->>Reminder: dismiss()
    Reminder-->>Renderer: open.set(false)
```

<a id="verify"></a>

## 7. Verify and troubleshoot

Run the Client test from the repository root. The tests mount the reminder through the slot renderer and drive simulated account snapshots to check opening, dismissal, duplicate success, later sign-in, and restored, cancelled, expired, and failed sign-ins. [Client test](../../packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx)

```sh
pnpm exec vitest run packages/client/ui-agreement-reminder/tests/agreement-reminder.client.spec.tsx
```

In a Web profile built from the current checkout, start sign-in from the account menu. Complete authorization and return to the page that started the sign-in. Check that the reminder appears with the correct link, disappears when dismissed, and stays closed after reloading. The end-to-end test exercises this path with a local OAuth fixture. [Run Web from source](../../README.md#run-from-source) · [Sign-in end-to-end test](../../apps/web/tests/account-login.e2e.ts)

| Symptom | First check |
|---|---|
| Client `apply()` never hits a breakpoint | Check that the patch row is enabled, the bundle resolves the dependency, the `./client` output is current, and the three injected services are available |
| `apply()` runs but the success update is missing | Set breakpoints at the account UI's `account-ui/change` emission and the reminder's `update()`, then inspect `view.status`, `attempt.phase`, and `attempt.id` |
| The handler calls `open.set(true)` and the dialog stays hidden | Check that the frame declares and renders `shell.overlay` and that the registered `hooks.open` is the store the handler writes to |
| The dialog opens again after dismissal | Follow `dismiss()` and the next `update()` to check for a new attempt ID and confirm that the success branch cleared the old ID |
