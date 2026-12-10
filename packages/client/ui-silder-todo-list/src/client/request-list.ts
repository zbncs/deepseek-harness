/** Read and update the authenticated Host Todo list from the browser. */
import { isTodoListSnapshot, TODO_PATH, type TodoChange, type TodoListSnapshot } from '../types.ts'

/**
 * Request the current list or submit one change and read its confirmed snapshot.
 * @param signal - Cancels the request when the owning page closes.
 * @param change - Optional change to send as a JSON POST. Omit it to read with GET.
 * @returns The validated snapshot, or undefined when the request or response fails.
 */
export async function requestList(signal: AbortSignal, change?: TodoChange): Promise<TodoListSnapshot | undefined> {
  try {
    const response = await fetch(
      TODO_PATH.slice(1),
      change === undefined
        ? { signal }
        : {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(change),
          signal,
        },
    )
    if (!response.ok) return undefined
    const value: unknown = await response.json()
    return isTodoListSnapshot(value) ? value : undefined
  } catch (_error: unknown) {
    // Cancellation, transport errors, and invalid JSON all leave the page without a new snapshot.
    return undefined
  }
}
