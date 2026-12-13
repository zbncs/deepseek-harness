/** 每个打开的待办页独立管理请求和 Host 确认的列表。 */
import { useEffect, useRef, useState } from 'react'
import type { TodoChange, TodoListSnapshot } from '../types.ts'
import { requestList } from './request-list.ts'

/** @returns 页面数据、请求状态、读取重试和提交操作。 */
export function useTodoList() {
  const [snapshot, setSnapshot] = useState<TodoListSnapshot>()
  const [readFailed, setReadFailed] = useState(false)
  const [readAttempt, setReadAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [writeFailed, setWriteFailed] = useState(false)
  const pendingWrite = useRef<AbortController>(null)

  useEffect(() => {
    const read = new AbortController()
    void requestList(read.signal).then((result) => {
      if (read.signal.aborted) return
      setSnapshot(result)
      setReadFailed(result === undefined)
    })
    return () => {
      read.abort()
      pendingWrite.current?.abort()
      pendingWrite.current = null
    }
  }, [readAttempt])

  function reload() {
    setReadFailed(false)
    setReadAttempt(attempt => attempt + 1)
  }

  async function submit(change: TodoChange, onSuccess?: () => void): Promise<void> {
    // React 更新按钮状态前，ref 也能立即拦住重复提交。
    if (!snapshot || pendingWrite.current) return
    const write = new AbortController()
    pendingWrite.current = write
    setBusy(true)
    setWriteFailed(false)
    try {
      const result = await requestList(write.signal, change)
      if (write.signal.aborted) return
      if (!result) {
        setWriteFailed(true)
        return
      }
      // 只在 Host 确认后清空新增草稿或退出编辑。
      setSnapshot(result)
      onSuccess?.()
    } finally {
      if (pendingWrite.current === write) {
        pendingWrite.current = null
        setBusy(false)
      }
    }
  }

  return { items: snapshot?.items, busy, readFailed, writeFailed, reload, submit }
}
