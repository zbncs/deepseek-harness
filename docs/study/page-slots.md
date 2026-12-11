# DeepSeek Harness page slots

English | [中文](page-slots.zh.md)

## Summary

A page plugin can place components in the main area, sidebars, Settings, and the Session UI. Follow the built-in Todo page from slot declaration to rendering, then use the common slot list and source locations to choose where to register your own page.

## Table of contents

- [Where slots come from](#slot-origin)
- [Trace the Todo page](#todo-example)
- [Common slots](#common-slots)
- [Look up and troubleshoot slots](#lookup)

<a id="slot-origin"></a>
## Where slots come from

`ctx.slots` is a browser-side Cordis service. The `ui-renderer` plugin creates `SlotRegistry`, whose constructor declares the service name with `super(ctx, 'slots')`. A page plugin can declare `slots` in `export const inject` and access it in `apply(ctx)`. [Service creation](../../packages/client/ui-renderer/src/client/index.ts#L68) · [Service name](../../packages/client/ui-renderer/src/client/registry.ts#L179)

The `ui-slots` package provides `SlotMap`. Feature packages extend it through TypeScript declaration merging to describe slot names, kinds, scopes, and component props. At runtime, the component that owns a render location declares child slots in its registration's `children` option. Once a child declaration is live, other plugins can register content there, and the owner renders it through its `renderSlot` or `renderSlotChain` prop. [SlotMap](../../packages/client/ui-slots/src/client/index.ts#L26) · [Declaration and lifecycle](../subsystems/slots.md)

The framework supplies `root` as the starting point. The renderer calls `ctx.slots.renderSlot('root', {})`. The `ui-layout` plugin registers the app layout in `root` and declares child slots including `sidebar`, `main`, and `rightbar`. Other plugins contribute content or declare more children along the tree. [Built-in root](../../packages/client/ui-slots/src/client/index.ts#L1083) · [Root render entry](../../packages/client/ui-renderer/src/client/app.tsx#L21) · [Layout registration](../../packages/client/ui-layout/src/client/index.ts#L202)

<a id="todo-example"></a>
## Trace the Todo page

1. The right sidebar defines `sidebar.right.pane.tab` as a `keyed` slot with `session` scope in `contract/slots.ts`. The slot can hold several tab bodies and select one by key at render time. [Body slot type](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L59)
2. The sidebar plugin registers `RightbarRoot` in `rightbar` and declares `rightbar.session`. When it registers the Session sidebar, its `children` table declares the tab body and title slots. [Runtime declarations](../../packages/client/ui-sidebar-right/src/client/index.ts#L236)
3. The Todo plugin calls `sidebarRightTabs.register()` with `workspace-todo` as the tab `kind`, its package name as the definition's `id`, and a Start tab entry. It uses `ctx.slots.inject()` to wait for the body slot, then registers `TodoPage` with the same package name as its `key`. When the slot declaration is withdrawn, the registration made by the callback is disposed with it. [Tab definition](../../packages/client/ui-silder-todo-list/src/client/index.ts#L34) · [Body registration](../../packages/client/ui-silder-todo-list/src/client/index.ts#L52)
4. Clicking the Todo entry in Start calls `openTab(kind, { replaceTab: true })`. The sidebar looks up the definition by `tab.kind` and passes `definition?.id ?? tab.kind` to `renderSlot` as `entryKey`. That key matches the body registration and renders `TodoPage`. [Guide entry click](../../packages/client/ui-sidebar-right/src/client/tabs/guide/GuideBody.tsx#L140) · [Body dispatch](../../packages/client/ui-sidebar-right/src/client/shell/SidebarRight.tsx#L225)

<a id="common-slots"></a>
## Common slots

| Page location | Slot name | Kind | Declaration |
| --- | --- | --- | --- |
| Main area | `main` | `keyed` | [ui-layout 75](../../packages/client/ui-layout/src/client/index.ts#L75) |
| Left navigation and footer actions | `sidebar.panellist`, `sidebar.footer.action` | `list` | [ui-sidebar 53](../../packages/client/ui-sidebar/src/client/contract/slots.ts#L53) |
| Right tab body and title | `sidebar.right.pane.tab`, `sidebar.right.pane.tab.title` | `keyed` | [ui-sidebar-right 59](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L59) |
| Custom entry in the right Start tab | `sidebar.right.tab.guide.entry` | `keyed` | [ui-sidebar-right 93](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L93) |
| Right Start tab actions and tab menu | `sidebar.right.tab.guide.actions`, `sidebar.right.tab.menu.item` | `list` | [ui-sidebar-right 91](../../packages/client/ui-sidebar-right/src/client/contract/slots.ts#L91) |
| Settings sections and General settings items | `settings.section`, `settings.general.group`, `settings.general.item` | `list` | [ui-settings 80](../../packages/client/ui-settings/src/client/contract/slots.ts#L80) |
| Session header actions | `conversation.session.header.actions`, `conversation.session.header.utilities` | `list` | [ui-conversation 254](../../packages/client/ui-conversation/src/client/contract/slots.ts#L254) |
| Session composer | `conversation.input.left`, `conversation.input.right`, `conversation.input.dock`, `conversation.input.overlay` | `list` | [ui-conversation 309](../../packages/client/ui-conversation/src/client/contract/slots.ts#L309) |
| Chat message rendering | `conversation.chat.node` | `keyed` | [ui-chat 471](../../packages/client/ui-chat/src/client/contract/slots.ts#L471) |
| Chat message actions | `conversation.chat.assistant-actions`, `conversation.chat.user-actions` | `list` | [ui-chat 523](../../packages/client/ui-chat/src/client/contract/slots.ts#L523) |
| App overlays | `shell.overlay` | `list` | [ui-layout 107](../../packages/client/ui-layout/src/client/index.ts#L107) |

A `list` registration identifies each entry by `id` and sorts entries by `order`. A `keyed` registration matches its `key` against the owner's `entryKey`. A `single` slot renders one active component. A `chain` selects a component by a condition, and a `hoc` wraps content supplied by the owner. [Slot kinds](../subsystems/slots.md)

The `root` scope serves app-level locations. The `session` scope requires a Session context, and `session-maybe` allows it to be absent. Check the relevant `SlotMap` entry for the scope and component props before registering. [Scope and component props](../subsystems/slots.md)

<a id="lookup"></a>
## Look up and troubleshoot slots

- Search the generated `CLIENT_SLOT_API` by name for registration options, component props, the declaration owner, and known implementations. The slots available in a running Web profile depend on enabled plugins and active parent declarations. [Complete source catalog](../../packages/extensions/cordis-client-runner/src/client/slot-catalog.ts#L85)
- Inspect `data-slot` or `data-slot-item` in browser developer tools and use `data-plugin` to identify the package supplying the rendered content. [DOM attributes](../subsystems/slots.md)
- If registered content does not appear, check the parent's `children`, the owner's `renderSlot` call, and whether a `keyed` slot's `entryKey` matches the registered `key`. [Runtime registration checks](../../packages/client/ui-slots/src/client/index.ts#L1268)
