import { CATALOG, portsCompatible } from './catalog.ts'
import { resolvePsh, sunFactor } from './cities.ts'
import type {
  BomLine,
  NodeLive,
  PortDef,
  SolveResult,
  StudioAlert,
  StudioDoc,
  StudioNode,
  StudioWire,
  WireFlow,
} from './types.ts'

const CABLE_TABLE = [
  { mm2: 2.5, amps: 20 },
  { mm2: 4, amps: 28 },
  { mm2: 6, amps: 36 },
  { mm2: 10, amps: 50 },
  { mm2: 16, amps: 68 },
  { mm2: 25, amps: 89 },
  { mm2: 35, amps: 110 },
  { mm2: 50, amps: 140 },
  { mm2: 70, amps: 175 },
  { mm2: 95, amps: 215 },
]

const BREAKERS = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250]

export function findPort(node: StudioNode, portId: string): PortDef | undefined {
  return CATALOG[node.kind].ports.find((port) => port.id === portId)
}

export function canConnect(
  doc: StudioDoc,
  fromNodeId: string,
  fromPortId: string,
  toNodeId: string,
  toPortId: string,
): boolean {
  if (fromNodeId === toNodeId) return false
  const fromNode = doc.nodes.find((node) => node.id === fromNodeId)
  const toNode = doc.nodes.find((node) => node.id === toNodeId)
  if (!fromNode || !toNode) return false
  const fromPort = findPort(fromNode, fromPortId)
  const toPort = findPort(toNode, toPortId)
  if (!fromPort || !toPort) return false
  if (!portsCompatible(fromPort, toPort)) return false
  return !doc.wires.some(
    (wire) =>
      (wire.fromNode === fromNodeId && wire.fromPort === fromPortId && wire.toNode === toNodeId && wire.toPort === toPortId) ||
      (wire.fromNode === toNodeId && wire.fromPort === toPortId && wire.toNode === fromNodeId && wire.toPort === fromPortId),
  )
}

function neighbors(doc: StudioDoc, nodeId: string): Array<{ nodeId: string; wire: StudioWire }> {
  const list: Array<{ nodeId: string; wire: StudioWire }> = []
  for (const wire of doc.wires) {
    if (wire.fromNode === nodeId) list.push({ nodeId: wire.toNode, wire })
    if (wire.toNode === nodeId) list.push({ nodeId: wire.fromNode, wire })
  }
  return list
}

export function connectedNodeIds(doc: StudioDoc): Set<string> {
  const ids = new Set<string>()
  for (const wire of doc.wires) {
    ids.add(wire.fromNode)
    ids.add(wire.toNode)
  }
  return ids
}

export function walkFamily(
  doc: StudioDoc,
  startId: string,
  accept: (node: StudioNode) => boolean,
): StudioNode[] {
  const byId = new Map(doc.nodes.map((node) => [node.id, node]))
  const seen = new Set<string>([startId])
  const queue = [startId]
  const found: StudioNode[] = []
  while (queue.length) {
    const current = queue.shift()!
    for (const next of neighbors(doc, current)) {
      if (seen.has(next.nodeId)) continue
      seen.add(next.nodeId)
      const node = byId.get(next.nodeId)
      if (!node) continue
      if (CATALOG[node.kind].family === 'protection') {
        queue.push(node.id)
        continue
      }
      if (accept(node)) found.push(node)
    }
  }
  return found
}

export function inverterCluster(doc: StudioDoc, inverter: StudioNode) {
  return {
    pv: walkFamily(doc, inverter.id, (node) => CATALOG[node.kind].family === 'pv'),
    batteries: walkFamily(doc, inverter.id, (node) => CATALOG[node.kind].family === 'battery'),
    sources: walkFamily(doc, inverter.id, (node) => CATALOG[node.kind].family === 'source'),
    loads: walkFamily(doc, inverter.id, (node) => CATALOG[node.kind].family === 'load'),
  }
}

function loadActive(node: StudioNode, hour: number): boolean {
  if (!node.props.enabled) return false
  const schedule = node.props.schedule
  if (schedule === 'always') return true
  if (schedule === 'day') return hour >= 6 && hour < 18
  if (schedule === 'night') return hour >= 18 || hour < 6
  if (schedule === 'evening') return hour >= 17 && hour < 22
  if (schedule === 'morning') return hour >= 6 && hour < 10
  const day = hour >= 6 && hour < 18
  return day ? node.props.dayHours > 0 : node.props.nightHours > 0
}

function pvArray(node: StudioNode) {
  const spec = CATALOG[node.kind]
  const count = Math.max(1, node.props.series) * Math.max(1, node.props.parallel)
  const tiltFactor = Math.max(0.72, 1 - Math.abs(node.props.tilt - 30) / 180)
  return {
    count,
    watts: count * spec.panelWatt,
    voc: node.props.series * spec.voc,
    vmp: node.props.series * spec.vmp,
    tiltFactor,
  }
}

function cableFor(amps: number): { mm2: number; breakerA: number } {
  const design = Math.max(1, amps * 1.25)
  const cable = CABLE_TABLE.find((row) => row.amps >= design) ?? CABLE_TABLE[CABLE_TABLE.length - 1]
  const breakerA = BREAKERS.find((size) => size >= design) ?? BREAKERS[BREAKERS.length - 1]
  return { mm2: cable.mm2, breakerA }
}

function sourceOn(node: StudioNode, hour: number): boolean {
  if (node.kind === 'grid') return Boolean(node.props.gridHours[hour])
  if (node.kind === 'generator') return node.props.enabled
  return false
}

export function solveStudio(doc: StudioDoc, hour = doc.settings.hour): SolveResult {
  const psh = resolvePsh(doc.settings.cityId, doc.settings.season, doc.settings.customPsh)
  const connected = connectedNodeIds(doc)
  const alerts: StudioAlert[] = []
  const live: Record<string, NodeLive> = {}
  const inverters = doc.nodes.filter((node) => CATALOG[node.kind].family === 'inverter')

  for (const node of doc.nodes) {
    live[node.id] = {
      nodeId: node.id,
      connected: connected.has(node.id),
      solarW: 0,
      loadW: 0,
      soc: 0,
      loadPct: 0,
      batteryPct: 0,
      pvW: 0,
      voc: 0,
      vmp: 0,
      charging: 'idle',
      alarm: false,
    }
    if (!connected.has(node.id) && CATALOG[node.kind].family !== 'protection') {
      alerts.push({
        id: `unc-${node.id}`,
        code: 'unconnected',
        severity: 'info',
        nodeId: node.id,
      })
    }
  }

  let solarPeak = 0
  let loadPeak = 0
  let bankKwh = 0
  let dod = 0.85
  const factors = Array.from({ length: 24 }, (_, h) => sunFactor(h, doc.settings.season))
  const factorSum = factors.reduce((sum, value) => sum + value, 0) || 1

  for (const inverter of inverters) {
    const spec = CATALOG[inverter.kind]
    const cluster = inverterCluster(doc, inverter)
    let arrayW = 0
    let voc = 0
    let vmp = 0
    for (const pv of cluster.pv) {
      const array = pvArray(pv)
      arrayW += array.watts * array.tiltFactor
      voc = Math.max(voc, array.voc)
      vmp = Math.max(vmp, array.vmp)
      live[pv.id].voc = array.voc
      live[pv.id].vmp = array.vmp
    }
    solarPeak += arrayW
    if (voc > spec.mpptMaxV) {
      alerts.push({
        id: `voc-${inverter.id}`,
        code: 'mpptOverVoltage',
        severity: 'critical',
        nodeId: inverter.id,
        value: voc,
      })
      live[inverter.id].alarm = true
    }
    if (arrayW > spec.pvMaxW) {
      alerts.push({
        id: `pvp-${inverter.id}`,
        code: 'mpptOverPower',
        severity: 'warning',
        nodeId: inverter.id,
        value: arrayW,
      })
    }
    for (const battery of cluster.batteries) {
      const bspec = CATALOG[battery.kind]
      bankKwh += bspec.nominalKwh * battery.props.batteryCount
      dod = Math.min(dod, bspec.dod || 0.85)
      if (bspec.voltage !== spec.voltage) {
        alerts.push({
          id: `volt-${battery.id}-${inverter.id}`,
          code: 'voltageMismatch',
          severity: 'critical',
          nodeId: battery.id,
          value: bspec.voltage,
        })
        live[battery.id].alarm = true
        live[inverter.id].alarm = true
      }
    }
    let loadW = 0
    let surgeW = 0
    for (const load of cluster.loads) {
      if (!load.props.enabled) continue
      const watts = load.props.watts * load.props.qty
      loadW += watts
      surgeW = Math.max(surgeW, watts * load.props.surge)
    }
    loadPeak = Math.max(loadPeak, loadW)
    if (loadW + Math.max(0, surgeW - loadW) > spec.kva * 1000) {
      alerts.push({
        id: `ovl-${inverter.id}`,
        code: 'inverterOverload',
        severity: 'critical',
        nodeId: inverter.id,
        value: loadW,
      })
      live[inverter.id].alarm = true
    }
  }

  const hours = Array.from({ length: 24 }, (_, h) => {
    const solarW =
      solarPeak * 0.8 * (psh / Math.max(1, factorSum * 0.35)) * factors[h]
    let loadW = 0
    let gridOn = false
    for (const inverter of inverters) {
      const cluster = inverterCluster(doc, inverter)
      for (const load of cluster.loads) {
        if (loadActive(load, h)) loadW += load.props.watts * load.props.qty
      }
      for (const source of cluster.sources) {
        if (sourceOn(source, h)) gridOn = true
      }
    }
    return { hour: h, solarW, loadW, gridOn }
  })

  const nominalWh = Math.max(1, bankKwh * 1000)
  const floor = 1 - dod
  const hasBank = bankKwh > 0
  let soc = hasBank ? 0.82 : 0
  const samples = hours.map((sample) => {
    const net = sample.solarW - sample.loadW
    if (!hasBank) {
      soc = 0
    } else if (sample.gridOn) {
      soc = Math.min(1, soc + Math.max(0, sample.solarW) / nominalWh + 0.04)
    } else if (net >= 0) {
      soc = Math.min(1, soc + net / nominalWh)
    } else {
      soc = Math.max(0, soc + net / nominalWh)
    }
    return {
      hour: sample.hour,
      solarW: sample.solarW,
      loadW: sample.loadW,
      netW: sample.solarW - sample.loadW,
      gridOn: sample.gridOn,
      soc: soc * 100,
      belowDod: hasBank && soc < floor,
      inverterOverload: sample.loadW > inverters.reduce((sum, node) => sum + CATALOG[node.kind].kva * 1000, 0) && inverters.length > 0,
    }
  })

  // settle two extra days for stable SoC
  for (let pass = 0; pass < 2; pass += 1) {
    for (const sample of samples) {
      const net = sample.solarW - sample.loadW
      if (!hasBank) soc = 0
      else if (sample.gridOn) soc = Math.min(1, soc + Math.max(0, sample.solarW) / nominalWh + 0.04)
      else soc = Math.min(1, Math.max(0, soc + net / nominalWh))
      sample.soc = soc * 100
      sample.belowDod = hasBank && soc < floor
    }
  }

  const current = samples[hour] ?? samples[0]
  if (samples.some((sample) => sample.belowDod)) {
    const breach = samples.find((sample) => sample.belowDod)!
    alerts.push({
      id: 'dod',
      code: 'dodBreach',
      severity: 'warning',
      hour: breach.hour,
      value: breach.soc,
    })
  }

  for (const inverter of inverters) {
    const spec = CATALOG[inverter.kind]
    const cluster = inverterCluster(doc, inverter)
    let arrayW = 0
    for (const pv of cluster.pv) {
      const array = pvArray(pv)
      const liveW = current.solarW * (array.watts / Math.max(1, solarPeak))
      live[pv.id].solarW = liveW
      live[pv.id].pvW = liveW
      arrayW += liveW
    }
    let loadW = 0
    for (const load of cluster.loads) {
      const on = loadActive(load, hour)
      const watts = on ? load.props.watts * load.props.qty : 0
      live[load.id].loadW = watts
      loadW += watts
    }
    live[inverter.id].pvW = arrayW
    live[inverter.id].solarW = arrayW
    live[inverter.id].loadW = loadW
    live[inverter.id].loadPct = spec.kva > 0 ? (loadW / (spec.kva * 1000)) * 100 : 0
    live[inverter.id].soc = current.soc
    live[inverter.id].batteryPct = current.soc
    const charging =
      current.solarW > loadW + 30 ? 'charge' : current.solarW + 30 < loadW && !current.gridOn ? 'discharge' : 'idle'
    live[inverter.id].charging = charging
    for (const battery of cluster.batteries) {
      live[battery.id].soc = current.soc
      live[battery.id].batteryPct = current.soc
      live[battery.id].charging = charging
    }
  }

  const wires: WireFlow[] = doc.wires.map((wire) => {
    const from = doc.nodes.find((node) => node.id === wire.fromNode)
    const to = doc.nodes.find((node) => node.id === wire.toNode)
    const fromPort = from ? findPort(from, wire.fromPort) : undefined
    const toPort = to ? findPort(to, wire.toPort) : undefined
    const domain = fromPort?.domain ?? toPort?.domain ?? 'acLoad'
    const fault = alerts.some(
      (alert) =>
        (alert.code === 'voltageMismatch' || alert.code === 'mpptOverVoltage') &&
        (alert.nodeId === wire.fromNode || alert.nodeId === wire.toNode),
    )
    let watts = 0
    let volts = 230
    let kind: WireFlow['kind'] = 'idle'
    let color = '#94a3b8'
    let direction: 1 | -1 = 1
    if (domain === 'pv' || domain === 'dc') {
      watts = current.solarW
      volts = Math.max(24, ...doc.nodes.filter((n) => CATALOG[n.kind].family === 'pv').map((n) => live[n.id].vmp || 80))
      kind = watts > 5 ? 'pv' : 'idle'
      color = '#f59e0b'
    } else if (domain === 'battery') {
      const charging = inverters.some((node) => live[node.id].charging === 'charge')
      const discharging = inverters.some((node) => live[node.id].charging === 'discharge')
      watts = charging || discharging ? Math.abs(current.solarW - current.loadW) : 0
      volts = inverters[0] ? CATALOG[inverters[0].kind].voltage : 48
      kind = charging ? 'charge' : discharging ? 'discharge' : 'idle'
      color = charging ? '#10b981' : '#f97316'
      direction = charging ? 1 : -1
    } else if (domain === 'acGrid') {
      watts = current.gridOn ? Math.max(current.loadW, 200) : 0
      volts = 230
      kind = watts > 5 ? 'grid' : 'idle'
      color = '#3b82f6'
    } else {
      watts = current.loadW
      volts = 230
      kind = watts > 5 ? 'load' : 'idle'
      color = '#22d3ee'
    }
    if (fault) {
      kind = 'fault'
      color = '#ef4444'
    }
    const amps = volts > 0 ? watts / volts : 0
    const sized = cableFor(amps)
    return {
      wireId: wire.id,
      watts,
      amps,
      volts,
      cableMm2: sized.mm2,
      breakerA: sized.breakerA,
      direction,
      color,
      kind,
      fault,
    }
  })

  const bomMap = new Map<string, BomLine>()
  for (const node of doc.nodes) {
    const spec = CATALOG[node.kind]
    const qty =
      spec.family === 'pv'
        ? node.props.series * node.props.parallel
        : spec.family === 'battery'
          ? node.props.batteryCount
          : node.props.qty
    const existing = bomMap.get(node.kind)
    if (existing) {
      existing.qty += qty
      existing.totalUsd = existing.qty * existing.unitUsd
    } else {
      bomMap.set(node.kind, {
        key: node.kind,
        labelKey: `nodes.${node.kind}`,
        qty,
        unitUsd: node.props.unitPrice,
        totalUsd: qty * node.props.unitPrice,
      })
    }
  }
  const bom = [...bomMap.values()]
  const costUsd = bom.reduce((sum, line) => sum + line.totalUsd, 0)
  const usable = bankKwh * dod
  const dailyKwh = samples.reduce((sum, sample) => sum + sample.loadW, 0) / 1000
  const autonomyHours = dailyKwh > 0 ? (usable / dailyKwh) * 24 : 0

  if (alerts.length === 0) {
    alerts.push({ id: 'ok', code: 'ok', severity: 'ok' })
  }

  const recommendations = [
    inverters.some((node) => CATALOG[node.kind].voltage < 48 && CATALOG[node.kind].kva >= 5)
      ? 'switch48v'
      : 'keepBus',
    'sizeCables',
  ]

  return {
    hour,
    solarW: current.solarW,
    loadW: current.loadW,
    soc: current.soc,
    autonomyHours,
    costUsd,
    hours: samples,
    alerts,
    wires,
    nodes: live,
    bom,
    dod,
    recommendations,
  }
}
