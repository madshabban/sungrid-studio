import type { CityId, CityPsh, Season } from './types.ts'

export const CITY_IDS: CityId[] = [
  'damascus',
  'beirut',
  'amman',
  'baghdad',
  'cairo',
  'riyadh',
  'dubai',
  'sanaa',
  'casablanca',
  'istanbul',
  'madrid',
  'berlin',
  'rome',
  'phoenix',
  'losangeles',
  'custom',
]

export const CITY_PSH: Record<Exclude<CityId, 'custom'>, CityPsh> = {
  damascus: { summer: 6.8, shoulder: 5.2, winter: 3.4 },
  beirut: { summer: 6.5, shoulder: 5.0, winter: 3.2 },
  amman: { summer: 6.9, shoulder: 5.4, winter: 3.6 },
  baghdad: { summer: 7.2, shoulder: 5.5, winter: 3.5 },
  cairo: { summer: 7.4, shoulder: 6.0, winter: 4.2 },
  riyadh: { summer: 7.6, shoulder: 6.2, winter: 4.5 },
  dubai: { summer: 7.3, shoulder: 6.1, winter: 4.6 },
  sanaa: { summer: 6.7, shoulder: 5.8, winter: 4.8 },
  casablanca: { summer: 6.4, shoulder: 5.0, winter: 3.3 },
  istanbul: { summer: 6.2, shoulder: 4.4, winter: 2.2 },
  madrid: { summer: 7.0, shoulder: 5.1, winter: 2.8 },
  berlin: { summer: 4.8, shoulder: 3.0, winter: 1.2 },
  rome: { summer: 6.6, shoulder: 4.8, winter: 2.6 },
  phoenix: { summer: 7.8, shoulder: 6.5, winter: 4.8 },
  losangeles: { summer: 7.1, shoulder: 5.7, winter: 4.1 },
}

export const SYSTEM_EFFICIENCY = 0.8

export function resolvePsh(cityId: CityId, season: Season, customPsh: number): number {
  if (cityId === 'custom') return Math.max(0.5, customPsh)
  return CITY_PSH[cityId][season]
}

export function sunWindow(season: Season): { start: number; end: number } {
  if (season === 'summer') return { start: 5, end: 19 }
  if (season === 'winter') return { start: 7, end: 17 }
  return { start: 6, end: 18 }
}

export function sunFactor(hour: number, season: Season): number {
  const { start, end } = sunWindow(season)
  const mid = hour + 0.5
  if (mid <= start || mid >= end) return 0
  const x = (mid - start) / (end - start)
  return Math.sin(Math.PI * x)
}

export function daylightHours(season: Season): number[] {
  const factors = Array.from({ length: 24 }, (_, hour) => sunFactor(hour, season))
  return factors
}
