import type { NodeKind, NodeProps, NodeSpec, PortDef } from './types.ts'

const amber = '#f59e0b'
const battery = '#ef4444'
const blue = '#3b82f6'
const cyan = '#22d3ee'

function port(
  id: string,
  role: PortDef['role'],
  domain: PortDef['domain'],
  color: string,
  side: PortDef['side'],
  offset: number,
): PortDef {
  return { id, role, domain, color, side, offset }
}

export const GRID_HOURS_DEFAULT = Array.from({ length: 24 }, (_, hour) => hour >= 16)

export const CATALOG: Record<NodeKind, NodeSpec> = {
  pv450: {
    kind: 'pv450',
    family: 'pv',
    width: 188,
    height: 148,
    ports: [port('pvOut', 'out', 'pv', amber, 'right', 0.55)],
    watts: 450,
    surge: 1,
    voltage: 0,
    panelWatt: 450,
    voc: 41.2,
    vmp: 34.4,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 95,
  },
  pv550: {
    kind: 'pv550',
    family: 'pv',
    width: 188,
    height: 148,
    ports: [port('pvOut', 'out', 'pv', amber, 'right', 0.55)],
    watts: 550,
    surge: 1,
    voltage: 0,
    panelWatt: 550,
    voc: 49.8,
    vmp: 41.7,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 118,
  },
  pv650: {
    kind: 'pv650',
    family: 'pv',
    width: 188,
    height: 148,
    ports: [port('pvOut', 'out', 'pv', amber, 'right', 0.55)],
    watts: 650,
    surge: 1,
    voltage: 0,
    panelWatt: 650,
    voc: 45.6,
    vmp: 38.4,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 156,
  },
  inv3: inverterSpec('inv3', 3, 24, 120, 4000, 420),
  inv5: inverterSpec('inv5', 5, 48, 450, 6500, 680),
  inv8: inverterSpec('inv8', 8, 48, 500, 10000, 1100),
  inv11: inverterSpec('inv11', 11, 48, 500, 15000, 1680),
  bat12gel: batterySpec('bat12gel', 12, 'tubular', 0.5, 2.4, 280),
  bat24lfp: batterySpec('bat24lfp', 24, 'lifepo4', 0.85, 2.56, 620),
  bat48lfp: batterySpec('bat48lfp', 48, 'lifepo4', 0.85, 5.12, 1090),
  grid: {
    kind: 'grid',
    family: 'source',
    width: 156,
    height: 124,
    ports: [port('acOut', 'out', 'acGrid', blue, 'right', 0.55)],
    watts: 0,
    surge: 1,
    voltage: 230,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 15,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 0,
  },
  generator: {
    kind: 'generator',
    family: 'source',
    width: 164,
    height: 128,
    ports: [port('acOut', 'out', 'acGrid', blue, 'right', 0.55)],
    watts: 0,
    surge: 1,
    voltage: 230,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 6,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 780,
  },
  dcIsolator: {
    kind: 'dcIsolator',
    family: 'protection',
    width: 128,
    height: 96,
    ports: [
      port('dcIn', 'in', 'dc', battery, 'left', 0.5),
      port('dcOut', 'out', 'dc', battery, 'right', 0.5),
    ],
    watts: 0,
    surge: 1,
    voltage: 0,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 28,
  },
  acPanel: {
    kind: 'acPanel',
    family: 'protection',
    width: 168,
    height: 176,
    ports: [
      port('acIn', 'in', 'acLoad', cyan, 'left', 0.28),
      port('acOut1', 'out', 'acLoad', cyan, 'right', 0.22),
      port('acOut2', 'out', 'acLoad', cyan, 'right', 0.4),
      port('acOut3', 'out', 'acLoad', cyan, 'right', 0.58),
      port('acOut4', 'out', 'acLoad', cyan, 'right', 0.76),
    ],
    watts: 0,
    surge: 1,
    voltage: 230,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice: 145,
  },
  ac1inv: loadSpec('ac1inv', 900, 1.3, 0),
  ac1std: loadSpec('ac1std', 1350, 3, 0),
  ac2inv: loadSpec('ac2inv', 1600, 1.3, 0),
  fridge: loadSpec('fridge', 150, 2, 0),
  pump: loadSpec('pump', 400, 3, 0),
  tv: loadSpec('tv', 110, 1, 0),
  router: loadSpec('router', 20, 1, 0),
  led: loadSpec('led', 80, 1, 0),
  washer: loadSpec('washer', 500, 2, 0),
  laptop: loadSpec('laptop', 65, 1, 0),
  heater: loadSpec('heater', 1500, 1, 0),
  custom: loadSpec('custom', 100, 1.2, 0),
}

function inverterSpec(
  kind: NodeKind,
  kva: number,
  voltage: number,
  mpptMaxV: number,
  pvMaxW: number,
  unitPrice: number,
): NodeSpec {
  return {
    kind,
    family: 'inverter',
    width: 208,
    height: 188,
    ports: [
      port('pvIn', 'in', 'pv', amber, 'left', 0.22),
      port('battery', 'bidir', 'battery', battery, 'left', 0.5),
      port('acIn', 'in', 'acGrid', blue, 'left', 0.78),
      port('acOut', 'out', 'acLoad', cyan, 'right', 0.5),
    ],
    watts: kva * 1000,
    surge: 1,
    voltage,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva,
    mpptMaxV,
    pvMaxW,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice,
  }
}

function batterySpec(
  kind: NodeKind,
  voltage: number,
  chemistry: 'lifepo4' | 'tubular',
  dod: number,
  nominalKwh: number,
  unitPrice: number,
): NodeSpec {
  return {
    kind,
    family: 'battery',
    width: 164,
    height: 176,
    ports: [port('dcBus', 'bidir', 'battery', battery, 'right', 0.5)],
    watts: 0,
    surge: 1,
    voltage,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry,
    dod,
    nominalKwh,
    unitPrice,
  }
}

function loadSpec(kind: NodeKind, watts: number, surge: number, unitPrice: number): NodeSpec {
  return {
    kind,
    family: 'load',
    width: 156,
    height: 118,
    ports: [port('acIn', 'in', 'acLoad', cyan, 'left', 0.5)],
    watts,
    surge,
    voltage: 230,
    panelWatt: 0,
    voc: 0,
    vmp: 0,
    kva: 0,
    mpptMaxV: 0,
    pvMaxW: 0,
    chemistry: null,
    dod: 0,
    nominalKwh: 0,
    unitPrice,
  }
}

export const PALETTE_GROUPS: Array<{ id: string; kinds: NodeKind[] }> = [
  { id: 'pv', kinds: ['pv450', 'pv550', 'pv650'] },
  { id: 'inverter', kinds: ['inv3', 'inv5', 'inv8', 'inv11'] },
  { id: 'battery', kinds: ['bat12gel', 'bat24lfp', 'bat48lfp'] },
  { id: 'source', kinds: ['grid', 'generator'] },
  { id: 'protection', kinds: ['dcIsolator', 'acPanel'] },
  {
    id: 'load',
    kinds: [
      'ac1inv',
      'ac1std',
      'ac2inv',
      'fridge',
      'pump',
      'tv',
      'router',
      'led',
      'washer',
      'laptop',
      'heater',
      'custom',
    ],
  },
]

export function defaultProps(kind: NodeKind): NodeProps {
  const spec = CATALOG[kind]
  const isPv = spec.family === 'pv'
  const isLoad = spec.family === 'load'
  return {
    name: kind,
    qty: 1,
    watts: spec.watts,
    surge: spec.surge,
    enabled: true,
    series: isPv ? 2 : 1,
    parallel: isPv ? 3 : 1,
    tilt: 30,
    azimuth: 180,
    batteryCount: spec.family === 'battery' ? 2 : 1,
    gridHours: [...GRID_HOURS_DEFAULT],
    genKva: spec.kva || 6,
    unitPrice: spec.unitPrice,
    dayHours: isLoad ? 8 : 12,
    nightHours: isLoad ? 4 : 12,
    schedule: kind === 'fridge' || kind === 'router' ? 'always' : isLoad ? 'day' : 'always',
  }
}

export function portsCompatible(a: PortDef, b: PortDef): boolean {
  const pair = [a.domain, b.domain].sort().join(':')
  const dcLike = pair === 'dc:pv' || pair === 'battery:dc' || pair === 'dc:dc' || pair === 'pv:pv' || pair === 'battery:battery'
  const acGrid = a.domain === 'acGrid' && b.domain === 'acGrid'
  const acLoad = a.domain === 'acLoad' && b.domain === 'acLoad'
  if (!dcLike && !acGrid && !acLoad) return false
  if (a.role === 'in' && b.role === 'in') return false
  if (a.role === 'out' && b.role === 'out' && !dcLike) return false
  return true
}

export function portWorld(
  node: { x: number; y: number; kind: NodeKind },
  portId: string,
): { x: number; y: number; side: PortDef['side'] } {
  const spec = CATALOG[node.kind]
  const portDef = spec.ports.find((item) => item.id === portId) ?? spec.ports[0]
  const x =
    portDef.side === 'left'
      ? node.x
      : portDef.side === 'right'
        ? node.x + spec.width
        : node.x + spec.width * portDef.offset
  const y =
    portDef.side === 'top'
      ? node.y
      : portDef.side === 'bottom'
        ? node.y + spec.height
        : node.y + spec.height * portDef.offset
  return { x, y, side: portDef.side }
}
