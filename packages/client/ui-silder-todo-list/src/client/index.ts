/** Registers the workspace Todo list in the main area and the right Sidebar. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import { IconChecklistOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import { TodoMainPanel, TodoPage } from './TodoPage.tsx'
import { en, zh } from './locales.ts'
import { createTodoResource } from './resource.ts'

const NS = 'workspaceTodo'
const kind = 'workspace-todo'
const panelId = kind as MainPanelId
const pluginId = '@deepseek-ai/dsh-client-ui-silder-todo-list'

/** Required browser registries and locale service. */
export const inject = ['slots', 'locale', 'resources', 'sidebarRightTabs']

/**
 * Register both entries and share one live list across their page bodies.
 * @param ctx - client context carrying the registries.
 */
export function apply(ctx: Context): void {
  const t = ctx.locale.bind(NS)
  const lifetime = new AbortController()
  const { provider, commands } = createTodoResource(lifetime.signal)
  ctx.effect(() => () => {
    lifetime.abort()
  })
  ctx.effect(() => ctx.locale.register(NS, { en, zh }))
  ctx.effect(() => ctx.resources.register(provider))
  ctx.effect(() =>
    ctx.sidebarRightTabs.register({
      id: pluginId,
      kind,
      priority: 'builtin',
      title: () => t('title'),
      guide: [
        {
          id: kind,
          order: 5,
          title: () => t('title'),
          icon: IconChecklistOutlineRegular,
        },
      ],
    }),
  )
  const page = { locale: NS, inject: () => commands } as const
  ctx.effect(() =>
    ctx.slots.inject('sidebar.right.pane.tab', () =>
      ctx.slots.register({ name: 'sidebar.right.pane.tab', key: pluginId, ...page }, TodoPage),
    ),
  )
  ctx.effect(() =>
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: panelId, ...page }, TodoMainPanel)),
  )
  ctx.effect(() =>
    ctx.slots.inject('sidebar.panellist', () =>
      ctx.slots.register(
        {
          name: 'sidebar.panellist',
          id: panelId,
          order: 20,
          locale: NS,
          label: () => t('title'),
        },
        IconChecklistOutlineRegular,
      ),
    ),
  )
}
