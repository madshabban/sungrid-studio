import type { Lang, StudioDoc, ThemeMode } from './types.ts'

export function createEmptyDoc(lang: Lang = 'en', theme: ThemeMode = 'dark'): StudioDoc {
  return {
    version: 2,
    lang,
    theme,
    settings: {
      cityId: 'damascus',
      customPsh: 5.5,
      season: 'summer',
      hour: 12,
      autonomyDays: 1,
    },
    nodes: [],
    wires: [],
  }
}
