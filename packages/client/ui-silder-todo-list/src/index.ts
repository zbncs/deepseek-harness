/** 在 Host 插件生命周期内持有内存中的待办列表。 */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-connection'
import { parseTodoChange, TODO_PATH, type TodoItem, type TodoListSnapshot } from './types.ts'

/** 通过连接作用域，把路由限定给已认证的所有者请求。 */
export const inject = ['connection']

/**
 * 注册待办列表的读取与写入操作。
 * @param ctx - 拥有连接路由的 Host 上下文。
 */
export function apply(ctx: Context): void {
  // 内存存储：id -> 条目；插件卸载后即丢失。
  const items = new Map<TodoItem['id'], TodoItem>()
  // 修订号只在当前 Host 实例内递增，重启后从零开始。
  let revision = 0
  // 创建并写入一条待办，id 由 Host 分配。
  const add = (title: string, completed: boolean): void => {
    const id = randomUUID() as TodoItem['id']
    items.set(id, { id, title, completed })
  }
  // 预置两条示例数据：一条未完成、一条已完成。
  add('Review README.md', false)
  add('Set up the workspace', true)

  // 返回当前完整快照；禁止缓存，保证每次读取都是最新数据。
  const snapshot = (): Response =>
    Response.json({ revision, items: [...items.values()] } satisfies TodoListSnapshot, {
      headers: { 'cache-control': 'no-store' },
    })
  // 把 GET/POST 路由注册到 Host 连接层。
  ctx.connection.fetch.register({
    path: TODO_PATH,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    async fetch(request) {
      // GET 直接返回当前快照。
      if (request.method === 'GET') return snapshot()
      // 写请求必须声明 application/json。
      if (request.headers.get('content-type')?.split(';', 1)[0]?.trim() !== 'application/json') {
        return Response.json({ code: 'todo/expected-json' }, { status: 415 })
      }
      // 解析 JSON：语法错误返回 400，其余错误继续抛出。
      let body: unknown
      try {
        body = await request.json()
      } catch (error: unknown) {
        request.signal.throwIfAborted()
        if (error instanceof SyntaxError) return Response.json({ code: 'todo/invalid-json' }, { status: 400 })
        throw error
      }
      // 校验并归一化变更；字段非法则拒绝。
      const change = parseTodoChange(body)
      if (change === undefined) return Response.json({ code: 'todo/invalid-change' }, { status: 400 })
      request.signal.throwIfAborted()

      // 按变更类型修改内存列表。
      if (change.kind === 'add') {
        add(change.title, false)
      } else {
        const item = items.get(change.id)
        if (item === undefined) return Response.json({ code: 'todo/not-found' }, { status: 404 })
        if (change.kind === 'delete') items.delete(item.id)
        else if (change.kind === 'rename') items.set(item.id, { ...item, title: change.title })
        else items.set(item.id, { ...item, completed: change.completed })
      }
      // 每次成功写入都递增修订号，并返回最新快照。
      revision += 1
      return snapshot()
    },
  })
}
