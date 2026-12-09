/** 已认证 Host 路由与浏览器插件共用的 DTO。 */
import type { Branded } from '@deepseek-ai/dsh-brand'

/** 挂载在 Connection 已认证通道内的精确路由。 */
export const TODO_PATH = '/api/workspace-todo'

/** 去除首尾空白后，标题允许的最大长度（以 UTF-16 码元计）。 */
export const TODO_TITLE_LIMIT = 200

/** Host 为单个待办项分配的不透明 id。 */
export type TodoId = Branded<'TodoId'>

/** Host 返回的单条待办项。 */
export interface TodoItem {
  readonly id: TodoId
  readonly title: string
  readonly completed: boolean
}

/** 最近一次 Host 确认的变更之后的完整列表。 */
export interface TodoListSnapshot {
  readonly revision: number
  readonly items: readonly TodoItem[]
}

/** 每次写入只修改地址指定的字段或条目。 */
export type TodoChange =
  | { readonly kind: 'add'; readonly title: string }
  | { readonly kind: 'rename'; readonly id: TodoId; readonly title: string }
  | { readonly kind: 'complete'; readonly id: TodoId; readonly completed: boolean }
  | { readonly kind: 'delete'; readonly id: TodoId }

// 校验 id 是否为标准 UUID 格式。
function isTodoId(value: unknown): value is TodoId {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u.test(value)
}

// 校验并归一化标题：去除空白后长度必须在 1..TODO_TITLE_LIMIT 之间。
function titleOf(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const title = value.trim()
  return title.length > 0 && title.length <= TODO_TITLE_LIMIT ? title : undefined
}

/**
 * 在修改列表之前校验并归一化一次传入的写操作。
 * @param value - 已解析的请求 JSON。
 * @returns 被接受的变更；字段非法时返回 undefined。
 */
export function parseTodoChange(value: unknown): TodoChange | undefined {
  // 必须是带 kind 字段的对象。
  if (typeof value !== 'object' || value === null || !('kind' in value)) return undefined
  // add / rename 共用标题校验。
  if (value.kind === 'add' || value.kind === 'rename') {
    const title = 'title' in value ? titleOf(value.title) : undefined
    if (title === undefined) return undefined
    if (value.kind === 'add') return { kind: 'add', title }
    if ('id' in value && isTodoId(value.id)) return { kind: 'rename', id: value.id, title }
  }
  // 其余操作都必须携带合法 id。
  if (!('id' in value) || !isTodoId(value.id)) return undefined
  // complete 额外要求布尔类型的 completed。
  if (value.kind === 'complete' && 'completed' in value && typeof value.completed === 'boolean') {
    return { kind: 'complete', id: value.id, completed: value.completed }
  }
  if (value.kind === 'delete') return { kind: 'delete', id: value.id }
  return undefined
}

// 校验单条待办项的形状与字段约束。
function isTodoItem(value: unknown): value is TodoItem {
  return typeof value === 'object' && value !== null
    && 'id' in value && isTodoId(value.id)
    && 'title' in value && typeof value.title === 'string' && titleOf(value.title) === value.title
    && 'completed' in value && typeof value.completed === 'boolean'
}

/**
 * 在把响应暴露给页面前先做校验。
 * @param value - 已解析的响应 JSON。
 * @returns 响应是否包含合法的修订号与条目列表。
 */
export function isTodoListSnapshot(value: unknown): value is TodoListSnapshot {
  return typeof value === 'object' && value !== null
    && 'revision' in value && typeof value.revision === 'number' && Number.isSafeInteger(value.revision) && value.revision >= 0
    && 'items' in value && Array.isArray(value.items) && value.items.every(isTodoItem)
}
