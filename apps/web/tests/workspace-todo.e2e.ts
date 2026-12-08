/** Exercise the shipped Todo page and its real Node-backed list without a model call. */
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { expect, it } from 'vitest'
import { captureStableAria, compareOrRefreshGolden, launchWebScaffold, webSnapshotMode } from './scaffold.ts'
import { connectFreshWorkspace, newEnglishPage } from './support.ts'

const todoExpected = fileURLToPath(new URL('./expected/workspace-todo/ui.expected.md', import.meta.url))

it('reads and changes the Host Todo list through the left navigation', async () => {
  const scaffold = await launchWebScaffold()
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
  try {
    browser = await chromium.launch()
    const page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl)
    const endpoint = '**/api/workspace-todo'
    await page.route(endpoint, route => route.fulfill({ status: 503 }), { times: 1 })
    const open = () => page.getByRole('button', { name: 'Todo list', exact: true }).click()
    await open()
    const list = page.getByRole('region', { name: 'Todo list' })
    const form = list.getByRole('textbox', { name: 'New task' })
    const taskName = 'Write release notes'
    const editedName = 'Review release notes'
    const task = list.getByRole('checkbox', { name: taskName })
    const edited = list.getByRole('checkbox', { name: editedName })

    await list.getByText('Could not load tasks').waitFor()
    await list.getByRole('button', { name: 'Retry' }).click()
    await list.getByRole('checkbox', { name: 'Review README.md' }).waitFor()
    await form.fill(taskName)
    await page.route(endpoint, route => route.fulfill({ status: 503 }), { times: 1 })
    await list.getByRole('button', { name: 'Add task' }).click()
    await list.getByText('Could not save this change').waitFor()
    expect(await form.inputValue()).toBe(taskName)
    expect(await task.count()).toBe(0)
    await list.getByRole('button', { name: 'Add task' }).click()
    await task.waitFor()
    await list.getByRole('listitem').filter({ hasText: taskName }).getByRole('button', { name: 'Edit task' }).click()
    await list.getByRole('textbox', { name: 'Task title' }).fill(editedName)
    await list.getByRole('button', { name: 'Save task' }).click()
    await edited.waitFor()
    await edited.click()
    await expect.poll(() => edited.isChecked()).toBe(true)

    const search = list.getByRole('searchbox')
    await search.fill('release')
    await expect.poll(() => list.getByRole('checkbox').count()).toBe(1)
    await search.fill('missing task')
    await list.getByText('No matching tasks').waitFor()
    await search.clear()

    await page.reload()
    if (!(await list.isVisible())) await open()
    await edited.waitFor()
    expect(await edited.isChecked()).toBe(true)

    const longTitle = 'LongTaskTitle'.repeat(15)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark')
    await form.fill(longTitle)
    await list.getByRole('button', { name: 'Add task' }).click()
    const longRow = list.getByRole('listitem').filter({ hasText: longTitle })
    await longRow.waitFor()
    await expect.poll(() => list.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0)
    expect(await longRow.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0)
    await longRow.getByRole('button', { name: 'Delete task' }).click()
    await longRow.waitFor({ state: 'hidden' })
    await page.setViewportSize({ width: 1680, height: 1000 })
    await page.emulateMedia({ colorScheme: null })

    await connectFreshWorkspace(page, scaffold.workspaceCwd)
    await page.locator('[data-sidebar-right-expand]').click()
    const entries = page.locator('[data-sidebar-right-guide-entry]')
    await expect.poll(() => entries.first().getAttribute('data-sidebar-right-guide-entry')).toBe('workspace-todo')
    await entries.first().click()
    await edited.waitFor()
    expect(await edited.isChecked()).toBe(true)
    await compareOrRefreshGolden(todoExpected,
      await captureStableAria(page, 'section[aria-label="Todo list"]', scaffold.workspaceCwd), webSnapshotMode())
    await edited.click()
    await expect.poll(() => edited.isChecked()).toBe(false)
    await list.getByRole('listitem').filter({ hasText: editedName }).getByRole('button', { name: 'Delete task' }).click()
    await edited.waitFor({ state: 'hidden' })
    await page.reload()
    if (!(await list.isVisible())) await open()
    await list.getByRole('checkbox', { name: 'Review README.md' }).waitFor()
    expect(await edited.count()).toBe(0)
  } finally {
    await browser?.close()
    await scaffold.close()
  }
})
