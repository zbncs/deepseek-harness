/** DTOs shared by the authenticated Host route and the browser plugin. */
import type { Branded } from '@deepseek-ai/dsh-brand'

/** The exact route mounted inside Connection's authenticated channel. */
export const TODO_PATH = '/api/workspace-todo'

/** Maximum title length in UTF-16 code units after trimming. */
export const TODO_TITLE_LIMIT = 200

/** Opaque id allocated by the Host for one Todo item. */
export type TodoId = Branded<'TodoId'>

/** A single item as returned by the Host. */
export interface TodoItem {
  readonly id: TodoId
  readonly title: string
  readonly completed: boolean
}

/** The whole list after the last acknowledged Host mutation. */
export interface TodoListSnapshot {
  readonly revision: number
  readonly items: readonly TodoItem[]
}

/** Each write changes only the addressed field or item. */
export type TodoChange =
  | { readonly kind: 'add'; readonly title: string }
  | { readonly kind: 'rename'; readonly id: TodoId; readonly title: string }
  | { readonly kind: 'complete'; readonly id: TodoId; readonly completed: boolean }
  | { readonly kind: 'delete'; readonly id: TodoId }

function isTodoId(value: unknown): value is TodoId {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u.test(value)
}

function titleOf(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const title = value.trim()
  return title.length > 0 && title.length <= TODO_TITLE_LIMIT ? title : undefined
}

/**
 * Validate and normalize one incoming write before touching the list.
 * @param value - parsed request JSON.
 * @returns the admitted operation, or undefined for malformed fields.
 */
export function parseTodoChange(value: unknown): TodoChange | undefined {
  if (typeof value !== 'object' || value === null || !('kind' in value)) return undefined
  if (value.kind === 'add' || value.kind === 'rename') {
    const title = 'title' in value ? titleOf(value.title) : undefined
    if (title === undefined) return undefined
    if (value.kind === 'add') return { kind: 'add', title }
    if ('id' in value && isTodoId(value.id)) return { kind: 'rename', id: value.id, title }
  }
  if (!('id' in value) || !isTodoId(value.id)) return undefined
  if (value.kind === 'complete' && 'completed' in value && typeof value.completed === 'boolean') {
    return { kind: 'complete', id: value.id, completed: value.completed }
  }
  if (value.kind === 'delete') return { kind: 'delete', id: value.id }
  return undefined
}

function isTodoItem(value: unknown): value is TodoItem {
  return typeof value === 'object' && value !== null
    && 'id' in value && isTodoId(value.id)
    && 'title' in value && typeof value.title === 'string' && titleOf(value.title) === value.title
    && 'completed' in value && typeof value.completed === 'boolean'
}

/**
 * Validate a response before exposing it to the page.
 * @param value - parsed response JSON.
 * @returns whether the response contains a revision and validated items.
 */
export function isTodoListSnapshot(value: unknown): value is TodoListSnapshot {
  return typeof value === 'object' && value !== null
    && 'revision' in value && typeof value.revision === 'number' && Number.isSafeInteger(value.revision) && value.revision >= 0
    && 'items' in value && Array.isArray(value.items) && value.items.every(isTodoItem)
}
