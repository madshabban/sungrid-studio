import type { Lang } from '../engine/types.ts'

const INTL_LOCALE: Record<Lang, string> = {
  ar: 'ar',
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
  de: 'de-DE',
  tr: 'tr-TR',
  fa: 'fa-IR',
  ur: 'ur-PK',
  it: 'it-IT',
  pt: 'pt-PT',
  ru: 'ru-RU',
  zh: 'zh-CN',
}

export function formatNumber(lang: Lang, value: number, digits = 1): string {
  return new Intl.NumberFormat(INTL_LOCALE[lang], {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits === 0 ? 0 : Math.min(digits, 1),
  }).format(value)
}

export function formatInt(lang: Lang, value: number): string {
  return new Intl.NumberFormat(INTL_LOCALE[lang], {
    maximumFractionDigits: 0,
  }).format(Math.round(value))
}

export function formatDate(lang: Lang, date = new Date()): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    dateStyle: 'long',
  }).format(date)
}

export function batteryUnitKey(id: string): string {
  switch (id) {
    case 'lifepo4-48-100':
      return 'units.lifepo448100'
    case 'lifepo4-24-100':
      return 'units.lifepo424100'
    case 'lifepo4-12-200':
      return 'units.lifepo412200'
    case 'gel-12-200':
      return 'units.gel12200'
    default:
      return 'units.gel24100'
  }
}
