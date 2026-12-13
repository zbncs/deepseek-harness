/** 右侧待办页负责新建草稿、搜索和当前编辑行。 */
import { useCallback, useState, type ChangeEvent, type ReactNode } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'
import {
  Button,
  IconPlusOutlineRegular,
  IconSearchOutlineRegular,
  Input,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { TODO_TITLE_LIMIT } from '../types.ts'
import { TodoRow, type TodoEdit } from './TodoRow.tsx'
import { useTodoList } from './useTodoList.ts'
import css from './TodoPage.module.css'

/** @param props - 插槽注入的本地化文案。
 * @returns 待办列表与新建、搜索表单。
 */
export function TodoPage({ t }: PropsLocale<'workspaceTodo'>): ReactNode {
  const { items, busy, readFailed, writeFailed, reload, submit } = useTodoList()
  const [newTitle, setNewTitle] = useState('')
  const [query, setQuery] = useState('')
  const [edit, setEdit] = useState<TodoEdit>()
  const changeNewTitle = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setNewTitle(event.currentTarget.value)
  }, [])
  const changeQuery = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.currentTarget.value)
  }, [])

  // undefined 表示还没有读到列表，空数组表示读取成功但没有待办。
  const enabled = !busy && items !== undefined
  const term = query.trim().toLowerCase()
  const visible = items?.filter(item => item.title.toLowerCase().includes(term)) ?? []

  return (
    <section className={css.page} aria-label={t('title')}>
      <div className={css.content}>
        <h1 className={css.heading}>{t('title')}</h1>
        <div className={css.controls}>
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
              onChange={changeNewTitle}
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
            onChange={changeQuery}
          />
        </div>
        {items === undefined && !readFailed && (
          <div className={css.skeleton} role="status" aria-label={t('loading')}>
            <span />
            <span />
            <span />
          </div>
        )}
        {readFailed && (
          <div className={css.notice} role="alert">
            {t('readError')}
            <Button size="sm" variant="outline" onClick={reload}>
              {t('retry')}
            </Button>
          </div>
        )}
        {writeFailed && (
          <p className={css.notice} role="alert">
            {t('writeError')}
          </p>
        )}
        {items !== undefined &&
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
