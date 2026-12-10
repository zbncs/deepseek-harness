/** 主区域与右侧边栏标签页共用的待办页面。 */
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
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
import { TODO_TITLE_LIMIT, type TodoChange, type TodoId, type TodoItem, type TodoListSnapshot } from '../types.ts'
import { requestList } from './request-list.ts'
// 引入本地化命名空间声明，使 PropsLocale<'workspaceTodo'> 的文案 key 受类型检查。
import type {} from './locales.ts'
import css from './TodoPage.module.css'

type Props = PropsLocale<'workspaceTodo'>
/** 正在行内编辑的条目：id 定位行，title 保存编辑中的临时标题。 */
type TodoEdit = { readonly id: TodoId; readonly title: string }
/** 提交一次变更；onSuccess 仅在 Host 确认变更后执行。 */
type SubmitTodo = (operation: TodoChange, onSuccess?: () => void) => Promise<void>
/** 单行待办项的属性。 */
type TodoRowProps = PropsLocale<'workspaceTodo'> & {
  readonly item: TodoItem
  readonly editTitle: string | undefined
  readonly busy: boolean
  readonly enabled: boolean
  readonly setEdit: (edit: TodoEdit | undefined) => void
  readonly submit: SubmitTodo
}

/**
 * 渲染带主面板桌面留白的主区域待办页面。
 * @param props - 本地化文案。
 * @returns 主面板内容。
 */
export function TodoMainPanel(props: Props): ReactNode {
  // mainPanel 标记让 CSS 只在主面板模式下增加顶部留白。
  return <TodoPage {...props} mainPanel />
}

/** 供 Input 的 ref 使用：挂载或更新后把焦点移到输入框。 */
function focusEdit(element: HTMLInputElement | null): void {
  element?.focus()
}

/** 渲染一行待办：展示态显示复选框与操作按钮，编辑态显示重命名表单。 */
function TodoRow({ t, item, editTitle, busy, enabled, setEdit, submit }: TodoRowProps): ReactNode {
  const { id, title, completed } = item
  // 进入编辑：把当前标题复制为编辑草稿。
  const startEdit = useCallback(() => {
    setEdit({ id, title })
  }, [id, title, setEdit])
  // 取消编辑：清空编辑草稿，回到展示态。
  const cancelEdit = useCallback(() => {
    setEdit(undefined)
  }, [setEdit])
  // 把输入框内容同步到编辑草稿。
  const changeEditTitle = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setEdit({ id, title: event.currentTarget.value })
    },
    [id, setEdit],
  )
  // 勾选或取消勾选时提交 complete 变更。
  const toggleCompleted = useCallback(
    (checked: boolean) => {
      void submit({ kind: 'complete', id, completed: checked })
    },
    [id, submit],
  )
  // 删除该条目。
  const deleteTask = useCallback(() => {
    void submit({ kind: 'delete', id })
  }, [id, submit])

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
        // 展示态：复选框 + 编辑/删除按钮。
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
 * 渲染 Host 列表，包含新建表单与行内操作。
 * @param props - 本地化文案与可选的主面板布局。
 * @returns 待办列表视图。
 */
export function TodoPage({
  t,
  mainPanel,
}: Props & { readonly mainPanel?: boolean }): ReactNode {
  const [snapshot, setSnapshot] = useState<TodoListSnapshot>()
  const [readFailed, setReadFailed] = useState(false)
  const [readAttempt, setReadAttempt] = useState(0)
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

  const reload = useCallback(() => {
    setReadFailed(false)
    setReadAttempt(attempt => attempt + 1)
  }, [])
  // 新建表单的输入草稿。
  const [newTitle, setNewTitle] = useState('')
  // 搜索关键词。
  const [query, setQuery] = useState('')
  // 当前正在编辑的行。
  const [edit, setEdit] = useState<TodoEdit>()
  // 是否有写请求在途。
  const [busy, setBusy] = useState(false)
  // 上一次写请求是否失败。
  const [failed, setFailed] = useState(false)
  // 列表数据；快照到达前为空数组。
  const items = snapshot?.items ?? []
  // 搜索词统一转小写，做大小写不敏感的包含匹配。
  const term = query.trim().toLowerCase()
  const visible = items.filter(item => item.title.toLowerCase().includes(term))
  // 尚无快照且未失败，说明仍在首次加载。
  const loading = snapshot === undefined && !readFailed
  // 只有拿到快照且没有在途请求时才允许操作。
  const enabled = !busy && snapshot !== undefined

  // 统一的写请求入口：置忙、清错、提交，Host 确认后才执行成功回调。
  const submit = useCallback<SubmitTodo>(
    async (operation, onSuccess) => {
      if (!enabled || pendingWrite.current !== null) return
      const write = new AbortController()
      pendingWrite.current = write
      setBusy(true)
      setFailed(false)
      try {
        const result = await requestList(write.signal, operation)
        if (write.signal.aborted) return
        if (result === undefined) {
          setFailed(true)
          return
        }
        setSnapshot(result)
        onSuccess?.()
      } finally {
        if (pendingWrite.current === write) {
          pendingWrite.current = null
          setBusy(false)
        }
      }
    },
    [enabled],
  )

  // 受控输入：记录新建标题草稿。
  const onChangeTitle = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setNewTitle(event.currentTarget.value)
  }, [])
  // 受控输入：记录搜索关键词。
  const onChangeQuery = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.currentTarget.value)
  }, [])

  return (
    // data-todo-main-panel 让 CSS 只在主面板模式下增加桌面顶部留白。
    <section className={css.page} data-todo-main-panel={mainPanel || undefined} aria-label={t('title')}>
      <div className={css.content}>
        <h1 className={css.heading}>{t('title')}</h1>
        <div className={css.controls}>
          {/* 新建表单：标题去除空白后非空才提交，成功后清空输入框。 */}
          <form
            className={css.form}
            onSubmit={(event) => {
              event.preventDefault()
              const title = newTitle.trim()
              if (title !== '')
                void submit({ kind: 'add', title }, () => {
                  setNewTitle('')
                })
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
          {/* 搜索框：在已加载的列表内按标题实时过滤。 */}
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
        {/* 首次加载中显示骨架屏。 */}
        {loading && (
          <div className={css.skeleton} role="status" aria-label={t('loading')}>
            <span />
            <span />
            <span />
          </div>
        )}
        {/* 读取失败时显示错误提示与重试按钮。 */}
        {readFailed && (
          <div className={css.notice} role="alert">
            {t('readError')}
            <Button size="sm" variant="outline" onClick={reload}>
              {t('retry')}
            </Button>
          </div>
        )}
        {/* 写请求失败时显示统一错误提示。 */}
        {failed && (
          <p className={css.notice} role="alert">
            {t('writeError')}
          </p>
        )}
        {/* 拿到快照后渲染列表；区分“列表为空”和“搜索无结果”。 */}
        {snapshot !== undefined &&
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
