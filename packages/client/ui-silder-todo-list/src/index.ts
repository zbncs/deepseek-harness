/** Owns the in-memory Todo list for the lifetime of the Host plugin. */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-connection'
import { parseTodoChange, TODO_PATH, type TodoItem, type TodoListSnapshot } from './types.ts'

/** Connection scopes the route to authenticated owner requests. */
export const inject = ['connection']

/**
 * Register the Todo list's read and write operations.
 * @param ctx - Host context owning the connection route.
 */
export function apply(ctx: Context): void {
  const items = new Map<TodoItem['id'], TodoItem>()
  let revision = 0
  const add = (title: string, completed: boolean): void => {
    const id = randomUUID() as TodoItem['id']
    items.set(id, { id, title, completed })
  }
  add('Review README.md', false)
  add('Set up the workspace', true)

  const snapshot = (): Response =>
    Response.json({ revision, items: [...items.values()] } satisfies TodoListSnapshot, {
      headers: { 'cache-control': 'no-store' },
    })
  ctx.connection.fetch.register({
    path: TODO_PATH,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    async fetch(request) {
      if (request.method === 'GET') return snapshot()
      if (request.headers.get('content-type')?.split(';', 1)[0]?.trim() !== 'application/json') {
        return Response.json({ code: 'todo/expected-json' }, { status: 415 })
      }
      let body: unknown
      try {
        body = await request.json()
      } catch (error: unknown) {
        request.signal.throwIfAborted()
        if (error instanceof SyntaxError) return Response.json({ code: 'todo/invalid-json' }, { status: 400 })
        throw error
      }
      const change = parseTodoChange(body)
      if (change === undefined) return Response.json({ code: 'todo/invalid-change' }, { status: 400 })
      request.signal.throwIfAborted()

      if (change.kind === 'add') {
        add(change.title, false)
      } else {
        const item = items.get(change.id)
        if (item === undefined) return Response.json({ code: 'todo/not-found' }, { status: 404 })
        if (change.kind === 'delete') items.delete(item.id)
        else if (change.kind === 'rename') items.set(item.id, { ...item, title: change.title })
        else items.set(item.id, { ...item, completed: change.completed })
      }
      revision += 1
      return snapshot()
    },
  })
}
