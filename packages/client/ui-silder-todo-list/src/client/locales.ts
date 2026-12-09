/** 待办导航入口与页面的文案。 */
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'

// 把命名空间登记到全局文案映射，页面即可用 t('workspaceTodo.xxx') 且受类型检查。
declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** 工作区待办的控制与反馈文案。 */
    workspaceTodo: keyof typeof en
  }
}

/** 英文待办文案（同时作为 key 与类型的基准）。 */
export const en = {
  title: 'Todo list',
  newTitle: 'New task',
  add: 'Add task',
  search: 'Search tasks',
  edit: 'Edit task',
  editTitle: 'Task title',
  delete: 'Delete task',
  save: 'Save task',
  cancel: 'Cancel editing',
  loading: 'Loading tasks',
  empty: 'No tasks yet',
  noMatches: 'No matching tasks',
  readError: 'Could not load tasks',
  writeError: 'Could not save this change',
  retry: 'Retry',
} as const

/** 简体中文待办文案，必须覆盖英文词典的全部 key。 */
export const zh: Record<keyof typeof en, string> = {
  title: '待办清单',
  newTitle: '新待办事项',
  add: '添加待办',
  search: '搜索待办',
  edit: '编辑待办',
  editTitle: '待办标题',
  delete: '删除待办',
  save: '保存待办',
  cancel: '取消编辑',
  loading: '正在加载待办',
  empty: '暂无待办',
  noMatches: '没有匹配的待办',
  readError: '无法加载待办',
  writeError: '未能保存这次更改',
  retry: '重试',
}
