export const LANGS = [
  'ar',
  'en',
  'fr',
  'es',
  'de',
  'tr',
  'fa',
  'ur',
  'it',
  'pt',
  'ru',
  'zh',
] as const

export type Lang = (typeof LANGS)[number]
export const RTL_LANGS: readonly Lang[] = ['ar', 'fa', 'ur']

export type Season = 'summer' | 'shoulder' | 'winter'
export type ThemeMode = 'dark' | 'light'
export type SchedulePreset =
  | 'always'
  | 'day'
  | 'night'
  | 'evening'
  | 'morning'
  | 'custom'

export type CityId =
  | 'damascus'
  | 'beirut'
  | 'amman'
  | 'baghdad'
  | 'cairo'
  | 'riyadh'
  | 'dubai'
  | 'sanaa'
  | 'casablanca'
  | 'istanbul'
  | 'madrid'
  | 'berlin'
  | 'rome'
  | 'phoenix'
  | 'losangeles'
  | 'custom'

export type NodeKind =
  | 'pv450'
  | 'pv550'
  | 'pv650'
  | 'inv3'
  | 'inv5'
  | 'inv8'
  | 'inv11'
  | 'bat12gel'
  | 'bat24lfp'
  | 'bat48lfp'
  | 'grid'
  | 'generator'
  | 'dcIsolator'
  | 'acPanel'
  | 'ac1inv'
  | 'ac1std'
  | 'ac2inv'
  | 'fridge'
  | 'pump'
  | 'tv'
  | 'router'
  | 'led'
  | 'washer'
  | 'laptop'
  | 'heater'
  | 'custom'

export type PortDomain = 'pv' | 'battery' | 'dc' | 'acGrid' | 'acLoad'
export type PortRole = 'in' | 'out' | 'bidir'
export type PortSide = 'left' | 'right' | 'top' | 'bottom'
export type NodeFamily =
  | 'pv'
  | 'inverter'
  | 'battery'
  | 'source'
  | 'protection'
  | 'load'

export interface PortDef {
  id: string
  role: PortRole
  domain: PortDomain
  color: string
  side: PortSide
  offset: number
}

export interface NodeSpec {
  kind: NodeKind
  family: NodeFamily
  width: number
  height: number
  ports: PortDef[]
  watts: number
  surge: number
  voltage: number
  panelWatt: number
  voc: number
  vmp: number
  kva: number
  mpptMaxV: number
  pvMaxW: number
  chemistry: 'lifepo4' | 'tubular' | null
  dod: number
  nominalKwh: number
  unitPrice: number
}

export interface NodeProps {
  name: string
  qty: number
  watts: number
  surge: number
  enabled: boolean
  series: number
  parallel: number
  tilt: number
  azimuth: number
  batteryCount: number
  gridHours: boolean[]
  genKva: number
  unitPrice: number
  dayHours: number
  nightHours: number
  schedule: SchedulePreset
}

export interface StudioNode {
  id: string
  kind: NodeKind
  x: number
  y: number
  rotation: number
  props: NodeProps
}

export interface StudioWire {
  id: string
  fromNode: string
  fromPort: string
  toNode: string
  toPort: string
}

export interface StudioSettings {
  cityId: CityId
  customPsh: number
  season: Season
  hour: number
  autonomyDays: number
}

export interface StudioDoc {
  version: 2
  lang: Lang
  theme: ThemeMode
  settings: StudioSettings
  nodes: StudioNode[]
  wires: StudioWire[]
}

export interface CityPsh {
  summer: number
  shoulder: number
  winter: number
}

export interface HourSample {
  hour: number
  solarW: number
  loadW: number
  netW: number
  gridOn: boolean
  soc: number
  belowDod: boolean
  inverterOverload: boolean
}

export type AlertCode =
  | 'voltageMismatch'
  | 'mpptOverVoltage'
  | 'mpptOverPower'
  | 'inverterOverload'
  | 'unconnected'
  | 'dodBreach'
  | 'ok'

export interface StudioAlert {
  id: string
  code: AlertCode
  severity: 'critical' | 'warning' | 'info' | 'ok'
  nodeId?: string
  wireId?: string
  hour?: number
  value?: number
}

export interface WireFlow {
  wireId: string
  watts: number
  amps: number
  volts: number
  cableMm2: number
  breakerA: number
  direction: 1 | -1
  color: string
  kind: 'pv' | 'charge' | 'discharge' | 'grid' | 'load' | 'idle' | 'fault'
  fault: boolean
}

export interface NodeLive {
  nodeId: string
  connected: boolean
  solarW: number
  loadW: number
  soc: number
  loadPct: number
  batteryPct: number
  pvW: number
  voc: number
  vmp: number
  charging: 'charge' | 'discharge' | 'idle'
  alarm: boolean
}

export interface BomLine {
  key: string
  labelKey: string
  qty: number
  unitUsd: number
  totalUsd: number
}

export interface SolveResult {
  hour: number
  solarW: number
  loadW: number
  soc: number
  autonomyHours: number
  costUsd: number
  hours: HourSample[]
  alerts: StudioAlert[]
  wires: WireFlow[]
  nodes: Record<string, NodeLive>
  bom: BomLine[]
  dod: number
  recommendations: string[]
}
