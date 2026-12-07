/** App-wide reminder with a link to the published DeepSeek terms. */
import { Button, Modal } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type { AgreementReminderKey } from './locales.ts'
import css from './AgreementReminder.module.css'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap { agreementReminder: AgreementReminderKey }
}

type AgreementReminderProps = PropsRuntime<'shell.overlay'> & PropsLocale<'agreementReminder'> & InjectFace<{
  hooks: { open: HostObservable<boolean> }
  dismiss: () => void
}>

/** @param props - overlay state, dismissal and localized labels.
 * @returns the agreement reminder while open.
 */
export function AgreementReminder({ useOpen, dismiss, t }: AgreementReminderProps) {
  return <Modal
    open={useOpen(value => value)}
    onClose={dismiss}
    title={t('title')}
    description={t('description')}
    closeLabel={t('close')}
    footer={<Button variant="primary" onClick={dismiss}>{t('acknowledge')}</Button>}
  >
    <a className={css.link} href={t('termsUrl')} target="_blank" rel="noopener noreferrer">{t('readTerms')}</a>
  </Modal>
}
