/** Show an agreement reminder when a login observed by this page succeeds. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { AccountUiState } from '@deepseek-ai/dsh-client-ui-settings-account/client'
import type { SignInAttemptId } from '@deepseek-ai/dsh-deepseek-account/types'
import { AgreementReminder } from './AgreementReminder.tsx'
import { en, zh, ja, es, fr, de, ru, pt } from './locales.ts'

/** Shared account state, localization and global overlay registration. */
export const inject = ['accountUi', 'locale', 'slots']

/** Register the reminder for the lifetime of the browser plugin.
 * @param ctx - Client context with account state, locale and slots.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register('agreementReminder', { en, zh, ja, es, fr, de, ru, pt }), 'agreement reminder: dictionaries')
  const open = createSnapshotStore(false)
  let pendingAttemptId: SignInAttemptId | undefined

  const update = ({ view, failed }: AccountUiState): void => {
    if (failed || view?.status !== 'credential-stored') open.set(false)
    if (failed) return

    const attempt = view?.attempt
    switch (attempt?.phase) {
      case 'initializing':
      case 'waiting-browser':
      case 'exchanging':
      case 'committing':
        pendingAttemptId = attempt.id
        break
      case 'succeeded': {
        const observed = pendingAttemptId === attempt.id
        pendingAttemptId = undefined
        if (observed && view?.status === 'credential-stored') open.set(true)
        break
      }
      case 'cancelled':
      case 'expired':
      case 'failed':
      case undefined:
        pendingAttemptId = undefined
        break
    }
  }

  ctx.on('account-ui/change', update)
  update(ctx.accountUi.getSnapshot())
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: 'account.agreement-reminder', locale: 'agreementReminder',
    inject: () => ({ hooks: { open }, dismiss: () => { open.set(false) } }),
  }, AgreementReminder))
}
