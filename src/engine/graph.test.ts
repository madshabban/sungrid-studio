import { describe, expect, it } from 'vitest'
import { canConnect, inverterCluster, solveStudio } from './graph.ts'
import { createEmptyDoc } from './defaults.ts'
import { applyTemplate } from './templates.ts'
import { decodeDoc, encodeDoc } from './share.ts'
import { LANGS } from './types.ts'
import { missingKeys, localeKeys } from '../i18n/index.ts'
import { defaultProps } from './catalog.ts'

describe('graph topology', () => {
  it('starts empty and restores a wired family-home template', () => {
    const empty = createEmptyDoc()
    expect(empty.nodes).toHaveLength(0)
    expect(solveStudio(empty).soc).toBe(0)
    const wired = applyTemplate(empty, 'familyHome')
    expect(wired.nodes.length).toBeGreaterThan(5)
    expect(wired.wires.length).toBeGreaterThan(5)
    const inverter = wired.nodes.find((node) => node.kind === 'inv5')!
    const cluster = inverterCluster(wired, inverter)
    expect(cluster.pv.length).toBeGreaterThan(0)
    expect(cluster.batteries.length).toBeGreaterThan(0)
    expect(cluster.loads.length).toBeGreaterThan(0)
  })

  it('accepts compatible PV to inverter ports and rejects AC to PV', () => {
    const doc = applyTemplate(createEmptyDoc(), 'smallHome')
    expect(canConnect(doc, 'pv', 'pvOut', 'inv', 'pvIn')).toBe(false)
    const blank = createEmptyDoc()
    blank.nodes = [
      { id: 'pv', kind: 'pv550', x: 0, y: 0, rotation: 0, props: defaultProps('pv550') },
      { id: 'inv', kind: 'inv5', x: 200, y: 0, rotation: 0, props: defaultProps('inv5') },
      { id: 'tv', kind: 'tv', x: 400, y: 0, rotation: 0, props: defaultProps('tv') },
    ]
    expect(canConnect(blank, 'pv', 'pvOut', 'inv', 'pvIn')).toBe(true)
    expect(canConnect(blank, 'tv', 'acIn', 'inv', 'pvIn')).toBe(false)
  })
})

describe('electrical validation', () => {
  it('flags a 24 V battery wired to a 48 V inverter', () => {
    const doc = createEmptyDoc()
    doc.nodes = [
      { id: 'inv', kind: 'inv5', x: 200, y: 80, rotation: 0, props: defaultProps('inv5') },
      { id: 'bat', kind: 'bat24lfp', x: 200, y: 280, rotation: 0, props: defaultProps('bat24lfp') },
    ]
    doc.wires = [{ id: 'w', fromNode: 'bat', fromPort: 'dcBus', toNode: 'inv', toPort: 'battery' }]
    const result = solveStudio(doc, 12)
    expect(result.alerts.some((alert) => alert.code === 'voltageMismatch')).toBe(true)
    expect(result.wires[0]?.fault).toBe(true)
  })

  it('flags PV string Voc above the inverter MPPT limit', () => {
    const doc = createEmptyDoc()
    doc.nodes = [
      {
        id: 'pv',
        kind: 'pv550',
        x: 40,
        y: 40,
        rotation: 0,
        props: { ...defaultProps('pv550'), series: 4, parallel: 1 },
      },
      { id: 'inv', kind: 'inv3', x: 280, y: 40, rotation: 0, props: defaultProps('inv3') },
    ]
    doc.wires = [{ id: 'w', fromNode: 'pv', fromPort: 'pvOut', toNode: 'inv', toPort: 'pvIn' }]
    const result = solveStudio(doc, 12)
    expect(result.alerts.some((alert) => alert.code === 'mpptOverVoltage')).toBe(true)
  })

  it('flags inverter overload when active loads exceed kVA', () => {
    const doc = createEmptyDoc()
    doc.nodes = [
      { id: 'inv', kind: 'inv3', x: 200, y: 80, rotation: 0, props: defaultProps('inv3') },
      {
        id: 'ac',
        kind: 'ac2inv',
        x: 480,
        y: 40,
        rotation: 0,
        props: { ...defaultProps('ac2inv'), qty: 2, enabled: true, schedule: 'always' },
      },
      {
        id: 'heater',
        kind: 'heater',
        x: 480,
        y: 180,
        rotation: 0,
        props: { ...defaultProps('heater'), enabled: true, schedule: 'always' },
      },
    ]
    doc.wires = [
      { id: 'w1', fromNode: 'inv', fromPort: 'acOut', toNode: 'ac', toPort: 'acIn' },
      { id: 'w2', fromNode: 'inv', fromPort: 'acOut', toNode: 'heater', toPort: 'acIn' },
    ]
    const result = solveStudio(doc, 12)
    expect(result.alerts.some((alert) => alert.code === 'inverterOverload')).toBe(true)
    expect(result.nodes.inv.alarm).toBe(true)
  })
})

describe('24-hour simulation', () => {
  it('produces daytime solar, night load behavior, and bounded SoC', () => {
    const doc = applyTemplate(createEmptyDoc(), 'familyHome')
    const noon = solveStudio(doc, 12)
    const night = solveStudio(doc, 22)
    expect(noon.hours).toHaveLength(24)
    expect(noon.solarW).toBeGreaterThan(night.solarW)
    for (const sample of noon.hours) {
      expect(sample.soc).toBeGreaterThanOrEqual(0)
      expect(sample.soc).toBeLessThanOrEqual(100)
    }
    expect(noon.wires.some((wire) => wire.watts >= 0)).toBe(true)
  })

  it('marks unwired hardware as unconnected', () => {
    const doc = createEmptyDoc()
    doc.nodes = [
      { id: 'pv', kind: 'pv450', x: 0, y: 0, rotation: 0, props: defaultProps('pv450') },
    ]
    const result = solveStudio(doc)
    expect(result.alerts.some((alert) => alert.code === 'unconnected')).toBe(true)
  })
})

describe('share and i18n', () => {
  it('round-trips canvas nodes and wires', () => {
    const doc = applyTemplate(createEmptyDoc('ar'), 'smallHome')
    const restored = decodeDoc(encodeDoc(doc))
    expect(restored?.lang).toBe('ar')
    expect(restored?.nodes.length).toBe(doc.nodes.length)
    expect(restored?.wires.length).toBe(doc.wires.length)
  })

  it('keeps all 12 locales complete', () => {
    const missing = missingKeys()
    for (const lang of LANGS) {
      expect(missing[lang], lang).toEqual([])
      expect(localeKeys(lang).length).toBe(localeKeys('en').length)
    }
  })
})
