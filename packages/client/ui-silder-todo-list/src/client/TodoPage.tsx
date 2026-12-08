/** The shared Todo page used by the main area and the right Sidebar tab. */
import { useCallback, useState, type ChangeEvent, type ReactNode } from 'react'
import type { UseResource } from '@deepseek-ai/dsh-client-resources/client'
import type { InjectFace, PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import {
  Button,
  Checkbox,
  IconCheckOutlineRegular,
  IconCloseOutlineRegular,
  IconEditOutlineRegular,
  IconPlusOutlineRegular,
  IconSearchOutlineRegular,
  IconTrashOutlineRegular,
  Input,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { TODO_TITLE_LIMIT, type TodoChange, type TodoId, type TodoItem } from '../types.ts'
import { TODO_ADDRESS, type TodoCommands } from './resource.ts'
import type {} from './locales.ts'
import css from './TodoPage.module.css'

type Props = PropsLocale<'workspaceTodo'> & InjectFace<TodoCommands> & { readonly useResource: UseResource }
type TodoEdit = { readonly id: TodoId; readonly title: string }
type SubmitTodo = (operation: TodoChange, onSuccess?: () => void) => Promise<void>
type TodoRowProps = PropsLocale<'workspaceTodo'> & {
  readonly item: TodoItem
  readonly editTitle: string | undefined
  readonly busy: boolean
  readonly enabled: boolean
  readonly setEdit: (edit: TodoEdit | undefined) => void
  readonly submit: SubmitTodo
}

/**
 * Render the Todo page with the main panel's desktop chrome clearance.
 * @param props - localized copy, the resource hook, and Host commands.
 * @returns the main panel body.
 */
export function TodoMainPanel(props: Props): ReactNode {
  return <TodoPage {...props} mainPanel />
}

function focusEdit(element: HTMLInputElement | null): void {
  element?.focus()
}

function TodoRow({ t, item, editTitle, busy, enabled, setEdit, submit }: TodoRowProps): ReactNode {
  const { id, title, completed } = item
  const startEdit = useCallback(() => { setEdit({ id, title }) }, [id, title, setEdit])
  const cancelEdit = useCallback(() => { setEdit(undefined) }, [setEdit])
  const changeEditTitle = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setEdit({ id, title: event.currentTarget.value })
  }, [id, setEdit])
  const toggleCompleted = useCallback((checked: boolean) => {
    void submit({ kind: 'complete', id, completed: checked })
  }, [id, submit])
  const deleteTask = useCallback(() => { void submit({ kind: 'delete', id }) }, [id, submit])

  return (
    <li className={css.row}>
      {editTitle !== undefined ? (
        <form
          className={css.form}
          onSubmit={(event) => {
            event.preventDefault()
            const trimmed = editTitle.trim()
            if (trimmed !== '') void submit({ kind: 'rename', id, title: trimmed }, cancelEdit)
          }}
          onKeyDown={(event) => {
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
            <Button type="submit" size="sm" aria-label={t('save')} disabled={!enabled || editTitle.trim() === ''}>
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
        <>
          <Checkbox
            className={completed ? css.completed : css.task}
            label={title}
            checked={completed}
            disabled={!enabled}
            onChange={toggleCompleted}
          />
          <div className={css.actions}>
            <Tooltip label={t('edit')} portal>
              <Button size="sm" aria-label={t('edit')} disabled={!enabled} onClick={startEdit}>
                <IconEditOutlineRegular size={16} />
              </Button>
            </Tooltip>
            <Tooltip label={t('delete')} portal>
              <Button size="sm" aria-label={t('delete')} disabled={!enabled} onClick={deleteTask}>
                <IconTrashOutlineRegular size={16} />
              </Button>
            </Tooltip>
          </div>
        </>
      )}
    </li>
  )
}

/**
 * Render the Host list with a create form and inline row actions.
 * @param props - localized copy, the resource hook, and Host commands.
 * @returns the Todo list view.
 */
export function TodoPage({
  t,
  useResource,
  reload,
  change,
  mainPanel,
}: Props & { readonly mainPanel?: boolean }): ReactNode {
  const list = useResource<'workspace-todo'>(TODO_ADDRESS)
  const [newTitle, setNewTitle] = useState('')
  const [query, setQuery] = useState('')
  const [edit, setEdit] = useState<TodoEdit>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const items = list.value?.items ?? []
  const term = query.trim().toLowerCase()
  const visible = items.filter(item => item.title.toLowerCase().includes(term))
  const loading = list.value === undefined && list.status !== 'failed'
  const enabled = !busy && list.value !== undefined

  const submit = useCallback<SubmitTodo>(async (operation, onSuccess) => {
    if (!enabled) return
    setBusy(true)
    setFailed(false)
    try {
      if (await change(operation)) onSuccess?.()
      else setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [enabled, change])

  const onChangeTitle = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setNewTitle(event.currentTarget.value)
  }, [])
  const onChangeQuery = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.currentTarget.value)
  }, [])

  return (
    <section className={css.page} data-todo-main-panel={mainPanel || undefined} aria-label={t('title')}>
      <div className={css.content}>
        <h1 className={css.heading}>{t('title')}</h1>
        <div className={css.controls}>
          <form
            className={css.form}
            onSubmit={(event) => {
              event.preventDefault()
              const title = newTitle.trim()
              if (title !== '') void submit({ kind: 'add', title }, () => { setNewTitle('') })
            }}
          >
            <Input
              className={css.field}
              aria-label={t('newTitle')}
              placeholder={t('newTitle')}
              maxLength={TODO_TITLE_LIMIT}
              value={newTitle}
              readOnly={!enabled}
              onChange={onChangeTitle}
            />
            <Tooltip label={t('add')} portal>
              <Button
                type="submit"
                variant="primary"
                aria-label={t('add')}
                disabled={!enabled || newTitle.trim() === ''}
              >
                <IconPlusOutlineRegular size={16} />
              </Button>
            </Tooltip>
          </form>
          <Input
            className={css.field}
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            icon={<IconSearchOutlineRegular size={16} />}
            value={query}
            onChange={onChangeQuery}
          />
        </div>
        {loading && (
          <div className={css.skeleton} role="status" aria-label={t('loading')}>
            <span />
            <span />
            <span />
          </div>
        )}
        {list.status === 'failed' && (
          <div className={css.notice} role="alert">
            {t('readError')}
            <Button size="sm" variant="outline" onClick={reload}>
              {t('retry')}
            </Button>
          </div>
        )}
        {failed && (
          <p className={css.notice} role="alert">
            {t('writeError')}
          </p>
        )}
        {list.value !== undefined &&
          (visible.length === 0 ? (
            <p className={css.empty} role="status">
              {t(items.length === 0 ? 'empty' : 'noMatches')}
            </p>
          ) : (
            <ul className={css.list} aria-busy={busy}>
              {visible.map(item => (
                <TodoRow
                  key={item.id}
                  t={t}
                  item={item}
                  editTitle={edit?.id === item.id ? edit.title : undefined}
                  busy={busy}
                  enabled={enabled}
                  setEdit={setEdit}
                  submit={submit}
                />
              ))}
            </ul>
          ))}
      </div>
    </section>
  )
}
