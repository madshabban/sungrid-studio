import { defaultProps } from './catalog.ts'
import type { NodeKind, StudioDoc, StudioNode, StudioWire } from './types.ts'

export type TemplateId = 'smallHome' | 'familyHome' | 'cabin'

function node(
  id: string,
  kind: NodeKind,
  x: number,
  y: number,
  patch: Partial<StudioNode['props']> = {},
): StudioNode {
  return {
    id,
    kind,
    x,
    y,
    rotation: 0,
    props: { ...defaultProps(kind), ...patch },
  }
}

function wire(
  id: string,
  fromNode: string,
  fromPort: string,
  toNode: string,
  toPort: string,
): StudioWire {
  return { id, fromNode, fromPort, toNode, toPort }
}

export function applyTemplate(base: StudioDoc, templateId: TemplateId): StudioDoc {
  if (templateId === 'smallHome') {
    return {
      ...base,
      nodes: [
        node('pv', 'pv550', 36, 48, { series: 2, parallel: 3 }),
        node('inv', 'inv3', 250, 92),
        node('bat', 'bat24lfp', 272, 312, { batteryCount: 2 }),
        node('grid', 'grid', 36, 236, {
          gridHours: Array.from({ length: 24 }, (_, hour) => hour >= 18 && hour < 22),
        }),
        node('panel', 'acPanel', 492, 92),
        node('fridge', 'fridge', 692, 24, { schedule: 'always' }),
        node('led', 'led', 692, 156, { schedule: 'night', qty: 2 }),
        node('router', 'router', 692, 288, { schedule: 'always' }),
        node('tv', 'tv', 692, 420, { schedule: 'evening' }),
      ],
      wires: [
        wire('w1', 'pv', 'pvOut', 'inv', 'pvIn'),
        wire('w2', 'bat', 'dcBus', 'inv', 'battery'),
        wire('w3', 'grid', 'acOut', 'inv', 'acIn'),
        wire('w4', 'inv', 'acOut', 'panel', 'acIn'),
        wire('w5', 'panel', 'acOut1', 'fridge', 'acIn'),
        wire('w6', 'panel', 'acOut2', 'led', 'acIn'),
        wire('w7', 'panel', 'acOut3', 'router', 'acIn'),
        wire('w8', 'panel', 'acOut4', 'tv', 'acIn'),
      ],
    }
  }
  if (templateId === 'cabin') {
    return {
      ...base,
      nodes: [
        node('pv', 'pv650', 24, 40, { series: 3, parallel: 4 }),
        node('iso', 'dcIsolator', 236, 78),
        node('inv', 'inv8', 392, 56),
        node('bat', 'bat48lfp', 412, 280, { batteryCount: 3 }),
        node('gen', 'generator', 24, 236, { enabled: false, genKva: 6 }),
        node('panel', 'acPanel', 632, 64),
        node('fridge', 'fridge', 828, 20, { schedule: 'always' }),
        node('led', 'led', 828, 152, { schedule: 'night' }),
        node('router', 'router', 828, 284, { schedule: 'always' }),
        node('pump', 'pump', 828, 416, { schedule: 'morning' }),
      ],
      wires: [
        wire('w1', 'pv', 'pvOut', 'iso', 'dcIn'),
        wire('w2', 'iso', 'dcOut', 'inv', 'pvIn'),
        wire('w3', 'bat', 'dcBus', 'inv', 'battery'),
        wire('w4', 'gen', 'acOut', 'inv', 'acIn'),
        wire('w5', 'inv', 'acOut', 'panel', 'acIn'),
        wire('w6', 'panel', 'acOut1', 'fridge', 'acIn'),
        wire('w7', 'panel', 'acOut2', 'led', 'acIn'),
        wire('w8', 'panel', 'acOut3', 'router', 'acIn'),
        wire('w9', 'panel', 'acOut4', 'pump', 'acIn'),
      ],
    }
  }
  return {
    ...base,
    nodes: [
      node('pv', 'pv550', 28, 40, { series: 2, parallel: 5 }),
      node('inv', 'inv5', 244, 84),
      node('bat', 'bat48lfp', 266, 304, { batteryCount: 2 }),
      node('grid', 'grid', 28, 228),
      node('panel', 'acPanel', 484, 84),
      node('ac', 'ac1inv', 684, 16, { schedule: 'day' }),
      node('fridge', 'fridge', 684, 148, { schedule: 'always' }),
      node('pump', 'pump', 684, 280, { schedule: 'morning' }),
      node('led', 'led', 684, 412, { schedule: 'night', qty: 2 }),
      node('router', 'router', 856, 148, { schedule: 'always' }),
      node('washer', 'washer', 856, 280, { schedule: 'custom', dayHours: 2, nightHours: 0 }),
    ],
    wires: [
      wire('w1', 'pv', 'pvOut', 'inv', 'pvIn'),
      wire('w2', 'bat', 'dcBus', 'inv', 'battery'),
      wire('w3', 'grid', 'acOut', 'inv', 'acIn'),
      wire('w4', 'inv', 'acOut', 'panel', 'acIn'),
      wire('w5', 'panel', 'acOut1', 'ac', 'acIn'),
      wire('w6', 'panel', 'acOut2', 'fridge', 'acIn'),
      wire('w7', 'panel', 'acOut3', 'pump', 'acIn'),
      wire('w8', 'panel', 'acOut4', 'led', 'acIn'),
      wire('w9', 'router', 'acIn', 'inv', 'acOut'),
      wire('w10', 'washer', 'acIn', 'inv', 'acOut'),
    ],
  }
}
