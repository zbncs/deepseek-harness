// @vitest-environment jsdom
/** Render the reminder through the slot renderer with a controlled account service. */
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { SlotTestRuntime, usePinnedBrowserLanguages } from '@deepseek-ai/dsh-client-test-runtime'
import type { AccountUiState } from '@deepseek-ai/dsh-client-ui-settings-account/client'
import type { AccountView, SignInAttemptId } from '@deepseek-ai/dsh-deepseek-account/types'
import { apply, inject } from '../src/client/index.ts'

usePinnedBrowserLanguages('en-US')
afterEach(cleanup)

const stored: AccountView = { status: 'credential-stored', attempt: null,
  links: { usageUrl: 'https://platform.deepseek.com/usage', topUpUrl: 'https://platform.deepseek.com/top_up' } }
const signedOut: AccountView = { ...stored, status: 'signed-out' }
const first = 'first' as SignInAttemptId
const second = 'second' as SignInAttemptId
const dialog = () => screen.queryByRole('dialog', { name: 'DeepSeek terms of use' })

async function setup(initial: AccountView = signedOut) {
  const runtime = await SlotTestRuntime.create()
  const locale = new LocaleRuntime(runtime.ctx)
  runtime.ctx.provide('locale', locale)
  runtime.slots.installLocale(locale)
  let snapshot: AccountUiState = { view: initial, failed: false }
  runtime.ctx.provide('accountUi', { getSnapshot: () => snapshot, clientMetadata: vi.fn() })
  await runtime.declare({ 'shell.overlay': { kind: 'list', scope: 'root' } })
  await runtime.mount({ apply, inject })
  runtime.renderSlot('shell.overlay', {})
  function publish(view: AccountView | undefined, failed = false) {
    act(() => {
      snapshot = { view, failed }
      runtime.ctx.emit('account-ui/change', snapshot, true)
    })
  }
  return publish
}

it('opens after commit, closes on acknowledgement, and opens for a later login', async () => {
  const publish = await setup()
  publish({ ...stored, attempt: { id: first, phase: 'committing' } })
  expect(dialog()).toBeNull()
  const success: AccountView = { ...stored, attempt: { id: first, phase: 'succeeded' } }
  publish(success)
  const opened = screen.getByRole('dialog', { name: 'DeepSeek terms of use' })
  expect(within(opened).getByRole('link', { name: 'Read the terms of use' }).getAttribute('href'))
    .toBe('https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html')
  fireEvent.click(within(opened).getByRole('button', { name: 'Got it' }))
  publish(success)
  expect(dialog()).toBeNull()

  publish(signedOut)
  publish({ ...signedOut, attempt: { id: second, phase: 'waiting-browser' } })
  publish({ ...stored, attempt: { id: second, phase: 'succeeded' } })
  expect(dialog()).not.toBeNull()
  publish(undefined)
  expect(dialog()).toBeNull()
})

it('keeps the reminder closed for restored, cancelled, expired and failed sign-ins', async () => {
  const success: AccountView = { ...stored, attempt: { id: first, phase: 'succeeded' } }
  const publish = await setup(success)
  expect(dialog()).toBeNull()
  for (const phase of ['cancelled', 'expired', 'failed'] as const) {
    publish({ ...signedOut, attempt: { id: second, phase: 'initializing' } })
    publish({ ...signedOut, attempt: { id: second, phase } })
    expect(dialog()).toBeNull()
  }
  publish({ ...signedOut, attempt: { id: second, phase: 'exchanging' } })
  publish({ ...stored, attempt: { id: second, phase: 'succeeded' } }, true)
  expect(dialog()).toBeNull()
})
