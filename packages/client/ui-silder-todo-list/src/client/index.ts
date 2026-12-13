/** 在右侧边栏中注册工作区待办清单。 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { IconChecklistOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import { TodoPage } from './TodoPage.tsx'
import { en, zh } from './locales.ts'

const NS = 'workspaceTodo'
const kind = 'workspace-todo'
const pluginId = '@deepseek-ai/dsh-client-ui-silder-todo-list'

export const inject = ['slots', 'locale', 'sidebarRightTabs']

/**
 * 注册待办清单的入口和标签页内容。
 * @param ctx - 携带各注册表的客户端上下文。
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }))
  const t = ctx.locale.bind(NS)

  // guide 决定「开始」页中入口的标题、图标和顺序。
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

  // 右侧栏用标签定义的 id 查找页面，因此 key 必须和上面的 id 一致。
  ctx.slots.inject('sidebar.right.pane.tab', () =>
    ctx.slots.register({ name: 'sidebar.right.pane.tab', key: pluginId, locale: NS }, TodoPage),
  )
}
