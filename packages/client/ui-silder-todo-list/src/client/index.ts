/** 在主区域和右侧边栏（Sidebar）中注册工作区待办清单。 */
import type { Context } from '@deepseek-ai/cordis'
// Import the service declarations for the registries used by this plugin.
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { IconChecklistOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
// 页面组件：TodoMainPanel 用于主区域，TodoPage 用于右侧边栏标签页。
import { TodoPage } from './TodoPage.tsx'
import { en, zh } from './locales.ts'

/** 本地化命名空间，页面文案与入口标题都从这里取。 */
const NS = 'workspaceTodo'
/** 待办清单的面板种类标识，同时复用为主面板 ID。 */
const kind = 'workspace-todo'
/** 插件唯一标识，用作右侧标签页的 key 与注册 ID。 */
const pluginId = '@deepseek-ai/dsh-client-ui-silder-todo-list'

/** 本插件必需的浏览器注册表与本地化服务。 */
export const inject = ['slots', 'locale', 'sidebarRightTabs']

/**
 * Register the Todo list tab and its localized sidebar entry.
 * @param ctx - 携带各注册表的客户端上下文。
 */
export function apply(ctx: Context): void {
  // 绑定本地化命名空间，得到按 key 取文案的 t 函数。
  const t = ctx.locale.bind(NS)
  // 注册中英文文案，随插件生命周期自动注销。
  ctx.effect(() => ctx.locale.register(NS, { en, zh }))
  // 在右侧边栏注册一个内置标签页：标题取本地化文案，图标为清单图标。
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
  const page = { locale: NS } as const
  // 待右侧标签页插槽被声明后，把 TodoPage 挂载到右侧边栏。
  ctx.effect(() =>
    ctx.slots.inject('sidebar.right.pane.tab', () =>
      ctx.slots.register({ name: 'sidebar.right.pane.tab', key: pluginId, ...page }, TodoPage),
    ),
  )
  // 待主区域插槽被声明后，把 TodoMainPanel 挂载到主区域。
  // ctx.effect(() =>
  //   ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: panelId, ...page }, TodoMainPanel)),
  // )
  // 在侧边栏面板列表中注册入口按钮，点击后打开同一个主面板。
  // ctx.effect(() =>
  //   ctx.slots.inject('sidebar.panellist', () =>
  //     ctx.slots.register(
  //       {
  //         name: 'sidebar.panellist',
  //         id: panelId,
  //         order: 20,
  //         locale: NS,
  //         label: () => t('title'),
  //       },
  //       IconChecklistOutlineRegular,
  //     ),
  //   ),
  // )
}
