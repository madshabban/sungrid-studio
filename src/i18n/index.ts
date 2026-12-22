import { RTL_LANGS, type Lang } from '../engine/types.ts'
import { ar } from './locales/ar.ts'
import { de } from './locales/de.ts'
import { en } from './locales/en.ts'
import { es } from './locales/es.ts'
import { fa } from './locales/fa.ts'
import { fr } from './locales/fr.ts'
import { it } from './locales/it.ts'
import { pt } from './locales/pt.ts'
import { ru } from './locales/ru.ts'
import { tr } from './locales/tr.ts'
import { ur } from './locales/ur.ts'
import { zh } from './locales/zh.ts'
import type { Messages } from './messages.ts'
import { collectKeys, interpolate, lookup, type MessageTree } from './types.ts'

export type { Messages }

export const LOCALES: Record<Lang, Messages> = {
  ar,
  en,
  fr,
  es,
  de,
  tr,
  fa,
  ur,
  it,
  pt,
  ru,
  zh,
}

export const NATIVE_LANG_NAMES: Record<Lang, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
  tr: 'Türkçe',
  fa: 'فارسی',
  ur: 'اردو',
  it: 'Italiano',
  pt: 'Português',
  ru: 'Русский',
  zh: '简体中文',
}

export function isRtl(lang: Lang): boolean {
  return RTL_LANGS.includes(lang)
}

export function t(
  lang: Lang,
  path: string,
  vars?: Record<string, string | number>,
): string {
  return interpolate(lookup(LOCALES[lang] as unknown as MessageTree, path), vars)
}

export function localeKeys(lang: Lang): string[] {
  return collectKeys(LOCALES[lang] as unknown as MessageTree)
}

export function missingKeys(): Record<Lang, string[]> {
  const baseline = new Set(localeKeys('en'))
  const report = {} as Record<Lang, string[]>
  for (const lang of Object.keys(LOCALES) as Lang[]) {
    const keys = new Set(localeKeys(lang))
    report[lang] = [...baseline].filter((key) => !keys.has(key))
  }
  return report
}
