/** 在主区域和右侧边栏（Sidebar）中注册工作区待办清单。 */
import type { Context } from '@deepseek-ai/cordis'
// 以下仅做类型层面的声明合并导入，用于补齐本地化、资源、渲染器、侧边栏等服务的类型。
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import { IconChecklistOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
// 页面组件：TodoMainPanel 用于主区域，TodoPage 用于右侧边栏标签页。
import { TodoMainPanel, TodoPage } from './TodoPage.tsx'
// 中英文文案与资源工厂。
import { en, zh } from './locales.ts'
import { createTodoResource } from './resource.ts'

/** 本地化命名空间，页面文案与入口标题都从这里取。 */
const NS = 'workspaceTodo'
/** 待办清单的面板种类标识，同时复用为主面板 ID。 */
const kind = 'workspace-todo'
const panelId = kind as MainPanelId
/** 插件唯一标识，用作右侧标签页的 key 与注册 ID。 */
const pluginId = '@deepseek-ai/dsh-client-ui-silder-todo-list'

/** 本插件必需的浏览器注册表与本地化服务。 */
export const inject = ['slots', 'locale', 'resources', 'sidebarRightTabs']

/**
 * 注册主区域与右侧边栏两处入口，并让它们共享同一份实时列表。
 * @param ctx - 携带各注册表的客户端上下文。
 */
export function apply(ctx: Context): void {
  // 绑定本地化命名空间，得到按 key 取文案的 t 函数。
  const t = ctx.locale.bind(NS)
  // 生命周期控制器：插件卸载时中止进行中的请求。
  const lifetime = new AbortController()
  // 创建共享资源提供者（Host 数据流）及其浏览器端命令。
  const { provider, commands } = createTodoResource(lifetime.signal)
  // 插件销毁时中止请求，防止向已卸载的页面写入数据。
  ctx.effect(() => () => {
    lifetime.abort()
  })
  // 注册中英文文案，随插件生命周期自动注销。
  ctx.effect(() => ctx.locale.register(NS, { en, zh }))
  // 向资源注册表注册共享列表提供者。
  ctx.effect(() => ctx.resources.register(provider))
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
  // 页面注册参数：使用本插件命名空间，并向页面注入 Host 命令（reload / change）。
  const page = { locale: NS, inject: () => commands } as const
  // 待右侧标签页插槽被声明后，把 TodoPage 挂载到右侧边栏。
  ctx.effect(() =>
    ctx.slots.inject('sidebar.right.pane.tab', () =>
      ctx.slots.register({ name: 'sidebar.right.pane.tab', key: pluginId, ...page }, TodoPage),
    ),
  )
  // 待主区域插槽被声明后，把 TodoMainPanel 挂载到主区域。
  ctx.effect(() =>
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: panelId, ...page }, TodoMainPanel)),
  )
  // 在侧边栏面板列表中注册入口按钮，点击后打开同一个主面板。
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
