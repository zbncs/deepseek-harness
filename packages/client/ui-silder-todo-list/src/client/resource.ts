/** Publishes acknowledged Host data to every open Todo page. */
import type { ResourceProvider } from '@deepseek-ai/dsh-client-resources/client'
import { RemoteError, type RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { isTodoListSnapshot, TODO_PATH, type TodoChange, type TodoListSnapshot } from '../types.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface ResourceProtocolMap {
    /** Shared, Host-owned Todo list. */
    'workspace-todo': TodoListSnapshot
  }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /** The browser could not obtain a valid snapshot from the Todo route. */
    'todo/request-failed': Record<string, never>
  }
}

/** The single list served by the connected Host. */
export const TODO_ADDRESS = 'dsh-resource://workspace-todo/list'

type TodoFrame = RemoteResult<TodoListSnapshot>

/** Commands injected into the page. */
export interface TodoCommands {
  /** Refresh the list from the Host. */
  readonly reload: () => void
  /** Submit a change and report whether the Host acknowledged it. */
  readonly change: (change: TodoChange) => Promise<boolean>
}

async function requestList(signal: AbortSignal, change?: TodoChange): Promise<TodoFrame> {
  try {
    const response = await fetch(TODO_PATH.slice(1), change === undefined ? { signal } : {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(change),
      signal,
    })
    if (response.ok) {
      const value: unknown = await response.json()
      if (isTodoListSnapshot(value)) return { ok: true, value }
    }
  } catch (error: unknown) {
    return failedFrame(error)
  }
  return failedFrame()
}

function failedFrame(cause?: unknown): TodoFrame {
  return { ok: false, error: new RemoteError('todo/request-failed', 'Todo request failed.', {}, { cause }) }
}

/**
 * Share one resource read across the main panel and right Sidebar.
 * @param lifetime - aborts writes on plugin disposal.
 * @returns the provider and browser commands.
 */
export function createTodoResource(lifetime: AbortSignal): {
  readonly provider: ResourceProvider<'workspace-todo'>
  readonly commands: TodoCommands
} {
  let publish: ((frame: TodoFrame) => void) | undefined
  let reload: (() => void) | undefined
  return {
    provider: {
      protocol: 'workspace-todo',
      async *open(address, { signal }) {
        if (signal.aborted) return
        if (address !== TODO_ADDRESS) {
          yield failedFrame()
          return
        }
        const stream = new TransformStream<TodoFrame, TodoFrame>()
        const writer = stream.writable.getWriter()
        const reader = stream.readable.getReader()
        let revision = -1
        let reads: AbortController | undefined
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
        const read = (): void => {
          reads?.abort()
          const current = new AbortController()
          reads = current
          const readSignal = AbortSignal.any([signal, current.signal])
          void requestList(readSignal).then((frame) => {
            if (!readSignal.aborted) emit(frame)
          })
        }
        const close = (): void => { void reader.cancel() }
        signal.addEventListener('abort', close, { once: true })
        publish = emit
        reload = read
        try {
          read()
          while (!signal.aborted) {
            const frame = await reader.read()
            if (frame.done) break
            yield frame.value
          }
        } finally {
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
      reload: () => reload?.(),
      change: async (change) => {
        const frame = await requestList(lifetime, change)
        if (lifetime.aborted) return false
        if (frame.ok) publish?.(frame)
        return frame.ok
      },
    },
  }
}
