/** 把 Host 已确认的数据发布到每个打开的待办页面。 */
import type { ResourceProvider } from '@deepseek-ai/dsh-client-resources/client'
import { RemoteError, type RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { isTodoListSnapshot, TODO_PATH, type TodoChange, type TodoListSnapshot } from '../types.ts'

// 声明本插件提供的资源协议：'workspace-todo' 对应的快照类型。
declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface ResourceProtocolMap {
    /** 由 Host 拥有、各页面共享的待办列表。 */
    'workspace-todo': TodoListSnapshot
  }
}

// 声明本插件可能抛出的远端错误码。
declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /** 浏览器无法从待办路由取得有效快照。 */
    'todo/request-failed': Record<string, never>
  }
}

/** 连接到当前 Host 的唯一一份列表资源地址。 */
export const TODO_ADDRESS = 'dsh-resource://workspace-todo/list'

/** 请求结果帧：成功携带快照，失败携带远端错误。 */
type TodoFrame = RemoteResult<TodoListSnapshot>

/** 注入到页面中的命令。 */
export interface TodoCommands {
  /** 从 Host 重新拉取列表。 */
  readonly reload: () => void
  /** 提交一次变更，并返回 Host 是否已确认。 */
  readonly change: (change: TodoChange) => Promise<boolean>
}

/**
 * 读取列表；传入 change 时改为提交一次写请求。
 * @param signal - 取消信号。
 * @param change - 可选的写操作，缺省时执行 GET 读取。
 * @returns 校验后的结果帧。
 */
async function requestList(signal: AbortSignal, change?: TodoChange): Promise<TodoFrame> {
  try {
    // 无变更时 GET 读取；有变更时 POST JSON。
    const response = await fetch(TODO_PATH.slice(1), change === undefined ? { signal } : {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(change),
      signal,
    })
    if (response.ok) {
      const value: unknown = await response.json()
      // 只有通过形状校验的响应才向上暴露。
      if (isTodoListSnapshot(value)) return { ok: true, value }
    }
  } catch (error: unknown) {
    // 网络错误或 JSON 解析错误统一转为失败帧。
    return failedFrame(error)
  }
  return failedFrame()
}

/** 构造一个失败帧，并保留原始错误作为 cause。 */
function failedFrame(cause?: unknown): TodoFrame {
  return { ok: false, error: new RemoteError('todo/request-failed', 'Todo request failed.', {}, { cause }) }
}

/**
 * 让主面板与右侧边栏共享同一份资源读取。
 * @param lifetime - 插件销毁时中止写请求。
 * @returns 资源提供者与浏览器端命令。
 */
export function createTodoResource(lifetime: AbortSignal): {
  readonly provider: ResourceProvider<'workspace-todo'>
  readonly commands: TodoCommands
} {
  // 当前活跃订阅的发布函数与重读函数；仅在有页面打开时存在。
  let publish: ((frame: TodoFrame) => void) | undefined
  let reload: (() => void) | undefined
  return {
    provider: {
      protocol: 'workspace-todo',
      // 每次订阅打开一条数据流；yield 出的每一帧都会推送给订阅页面。
      async *open(address, { signal }) {
        if (signal.aborted) return
        // 地址不匹配说明订阅方要的不是本资源。
        if (address !== TODO_ADDRESS) {
          yield failedFrame()
          return
        }
        // 用 TransformStream 把“主动触发读取”和“按顺序 yield 帧”解耦。
        const stream = new TransformStream<TodoFrame, TodoFrame>()
        const writer = stream.writable.getWriter()
        const reader = stream.readable.getReader()
        // 最近一次发布过的 revision，用于丢弃乱序到达的旧快照。
        let revision = -1
        // 当前进行中的读取；重新读取时会中止上一次请求。
        let reads: AbortController | undefined
        // 发布一帧：忽略旧 revision，避免列表回退。
        const emit = (frame: TodoFrame): void => {
          if (signal.aborted) return
          if (frame.ok) {
            if (frame.value.revision < revision) return
            revision = frame.value.revision
          }
          void writer.write(frame).catch((error: unknown) => {
            if (!signal.aborted) console.error('Todo resource write failed', error)
          })
        }
        // 发起一次读取，同时取消上一次尚未完成的请求。
        const read = (): void => {
          reads?.abort()
          const current = new AbortController()
          reads = current
          const readSignal = AbortSignal.any([signal, current.signal])
          void requestList(readSignal).then((frame) => {
            if (!readSignal.aborted) emit(frame)
          })
        }
        // 订阅结束时关闭流。
        const close = (): void => { void reader.cancel() }
        signal.addEventListener('abort', close, { once: true })
        // 暴露给命令层：reload 触发重读，change 成功后直接发布新快照。
        publish = emit
        reload = read
        try {
          // 先发一次初始读取，然后持续把帧转交给订阅方。
          read()
          while (!signal.aborted) {
            const frame = await reader.read()
            if (frame.done) break
            yield frame.value
          }
        } finally {
          // 只有仍是当前订阅时才清理共享函数，避免旧订阅的清理覆盖新订阅。
          if (publish === emit) {
            publish = undefined
            reload = undefined
          }
          reads?.abort()
          signal.removeEventListener('abort', close)
          reader.releaseLock()
          writer.releaseLock()
        }
      },
    },
    commands: {
      // 页面触发重新读取。
      reload: () => reload?.(),
      // 提交写操作：成功后把 Host 返回的新快照直接广播给所有页面。
      change: async (change) => {
        const frame = await requestList(lifetime, change)
        if (lifetime.aborted) return false
        if (frame.ok) publish?.(frame)
        return frame.ok
      },
    },
  }
}
