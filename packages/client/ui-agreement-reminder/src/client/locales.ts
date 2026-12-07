/** Agreement reminder labels and the published terms available in each language. */
const englishTerms = 'https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html'

/** English reminder labels. */
export const en = {
  title: 'DeepSeek terms of use',
  description: 'Review the terms that apply when you use your DeepSeek account.',
  readTerms: 'Read the terms of use', acknowledge: 'Got it', close: 'Close', termsUrl: englishTerms,
}

/** Keys supplied by every reminder dictionary. */
export type AgreementReminderKey = keyof typeof en
type Dictionary = Record<AgreementReminderKey, string>

/** Simplified Chinese reminder labels. */
export const zh: Dictionary = {
  title: 'DeepSeek 用户协议', description: '请查看使用 DeepSeek 账号时适用的条款。',
  readTerms: '查看用户协议', acknowledge: '我知道了', close: '关闭',
  termsUrl: 'https://cdn.deepseek.com/policies/zh-CN/deepseek-terms-of-use.html',
}

/** Japanese reminder labels. */
export const ja: Dictionary = {
  title: 'DeepSeek 利用規約', description: 'DeepSeek アカウントの利用に適用される規約をご確認ください。',
  readTerms: '利用規約を読む（英語）', acknowledge: 'わかりました', close: '閉じる', termsUrl: englishTerms,
}

/** Spanish reminder labels. */
export const es: Dictionary = {
  title: 'Condiciones de uso de DeepSeek', description: 'Consulta las condiciones aplicables al uso de tu cuenta de DeepSeek.',
  readTerms: 'Leer las condiciones de uso (en inglés)', acknowledge: 'Entendido', close: 'Cerrar', termsUrl: englishTerms,
}

/** French reminder labels. */
export const fr: Dictionary = {
  title: 'Conditions d’utilisation de DeepSeek', description: 'Consultez les conditions qui s’appliquent à l’utilisation de votre compte DeepSeek.',
  readTerms: 'Lire les conditions d’utilisation (en anglais)', acknowledge: 'Compris', close: 'Fermer', termsUrl: englishTerms,
}

/** German reminder labels. */
export const de: Dictionary = {
  title: 'DeepSeek-Nutzungsbedingungen', description: 'Lesen Sie die Bedingungen für die Nutzung Ihres DeepSeek-Kontos.',
  readTerms: 'Nutzungsbedingungen lesen (auf Englisch)', acknowledge: 'Verstanden', close: 'Schließen', termsUrl: englishTerms,
}

/** Russian reminder labels. */
export const ru: Dictionary = {
  title: 'Условия использования DeepSeek', description: 'Ознакомьтесь с условиями использования аккаунта DeepSeek.',
  readTerms: 'Читать условия использования (на английском)', acknowledge: 'Понятно', close: 'Закрыть', termsUrl: englishTerms,
}

/** Portuguese reminder labels. */
export const pt: Dictionary = {
  title: 'Termos de uso da DeepSeek', description: 'Consulte os termos aplicáveis ao uso da sua conta DeepSeek.',
  readTerms: 'Ler os termos de uso (em inglês)', acknowledge: 'Entendi', close: 'Fechar', termsUrl: englishTerms,
}
