/** 单行待办的展示、勾选、重命名与删除。 */
import { useCallback, type ChangeEvent, type ReactNode } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import {
  Button, Checkbox, IconCheckOutlineRegular, IconCloseOutlineRegular,
  IconEditOutlineRegular, IconTrashOutlineRegular, Input, Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { TODO_TITLE_LIMIT, type TodoId, type TodoItem } from '../types.ts'
import type { useTodoList } from './useTodoList.ts'
import css from './TodoPage.module.css'

/** 页面只保存一份草稿，按 id 指定当前编辑行。 */
export type TodoEdit = { readonly id: TodoId; readonly title: string }

type TodoRowProps = PropsLocale<'workspaceTodo'> & {
  readonly item: TodoItem
  readonly editTitle: string | undefined
  readonly busy: boolean
  readonly setEdit: (edit: TodoEdit | undefined) => void
  readonly submit: ReturnType<typeof useTodoList>['submit']
}

function focusEdit(element: HTMLInputElement | null): void {
  element?.focus()
}

/** @param props - 待办项、编辑草稿与页面共享的提交操作。
 * @returns 待办行或行内编辑表单。
 */
export function TodoRow({ t, item, editTitle, busy, setEdit, submit }: TodoRowProps): ReactNode {
  const { id, title, completed } = item
  const cancelEdit = useCallback(() => setEdit(undefined), [setEdit])
  const changeEditTitle = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setEdit({ id, title: event.currentTarget.value }),
    [id, setEdit],
  )
  const toggleCompleted = useCallback(
    (checked: boolean) => void submit({ kind: 'complete', id, completed: checked }),
    [id, submit],
  )
  const startEdit = useCallback(() => setEdit({ id, title }), [id, title, setEdit])
  const deleteTask = useCallback(() => void submit({ kind: 'delete', id }), [id, submit])

  return (
    <li className={css.row}>
      {editTitle !== undefined ? (
        // 编辑态：标题输入框 + 保存/取消按钮。
        <form
          className={css.form}
          onSubmit={(event) => {
            event.preventDefault()
            const trimmed = editTitle.trim()
            // 标题为空时不允许保存；保存成功后退出编辑态。
            if (trimmed !== '') void submit({ kind: 'rename', id, title: trimmed }, cancelEdit)
          }}
          onKeyDown={(event) => {
            // 按 Esc 取消编辑；请求进行中时忽略，避免与保存冲突。
            if (event.key !== 'Escape' || busy) return
            event.stopPropagation()
            cancelEdit()
          }}
        >
          <Input
            className={css.field}
            aria-label={t('editTitle')}
            maxLength={TODO_TITLE_LIMIT}
            value={editTitle}
            readOnly={busy}
            ref={focusEdit}
            onChange={changeEditTitle}
          />
          <Tooltip label={t('save')} portal>
            <Button type="submit" size="sm" aria-label={t('save')} disabled={busy || editTitle.trim() === ''}>
              <IconCheckOutlineRegular size={16} />
            </Button>
          </Tooltip>
          <Tooltip label={t('cancel')} portal>
            <Button size="sm" aria-label={t('cancel')} disabled={busy} onClick={cancelEdit}>
              <IconCloseOutlineRegular size={16} />
            </Button>
          </Tooltip>
        </form>
      ) : (
        // 展示态：复选框 + 编辑/删除按钮。
        <>
          <Checkbox
            className={completed ? css.completed : css.task}
            label={title}
            checked={completed}
            disabled={busy}
            onChange={toggleCompleted}
          />
          <div className={css.actions}>
            <Tooltip label={t('edit')} portal>
              <Button size="sm" aria-label={t('edit')} disabled={busy} onClick={startEdit}>
                <IconEditOutlineRegular size={16} />
              </Button>
            </Tooltip>
            <Tooltip label={t('delete')} portal>
              <Button size="sm" aria-label={t('delete')} disabled={busy} onClick={deleteTask}>
                <IconTrashOutlineRegular size={16} />
              </Button>
            </Tooltip>
          </div>
        </>
      )}
    </li>
  )
}
