import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { CATALOG, portWorld } from '../engine/catalog.ts'
import type { Lang, NodeKind, SolveResult, StudioDoc, WireFlow } from '../engine/types.ts'
import { t } from '../i18n/index.ts'
import { HardwareNode } from './HardwareNode.tsx'

interface Props {
  doc: StudioDoc
  solved: SolveResult
  lang: Lang
  selectedNode: string | null
  selectedWire: string | null
  placing: NodeKind | null
  pan: { x: number; y: number }
  zoom: number
  onPan: (pan: { x: number; y: number }) => void
  onZoom: (zoom: number) => void
  onSelectNode: (id: string | null) => void
  onSelectWire: (id: string | null) => void
  onMoveNode: (id: string, x: number, y: number) => void
  onPlace: (kind: NodeKind, x: number, y: number) => void
  onConnect: (fromNode: string, fromPort: string, toNode: string, toPort: string) => void
  onToggleLoad: (id: string) => void
}

function bezier(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(48, Math.abs(x2 - x1) * 0.45)
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
}

function wireColor(flow?: WireFlow): string {
  if (!flow) return 'var(--wire-idle)'
  if (flow.fault || flow.kind === 'fault') return 'var(--wire-fault)'
  if (flow.kind === 'pv') return 'var(--wire-pv)'
  if (flow.kind === 'charge') return 'var(--wire-charge)'
  if (flow.kind === 'discharge') return 'var(--wire-discharge)'
  if (flow.kind === 'grid') return 'var(--wire-grid)'
  if (flow.kind === 'load') return 'var(--wire-load)'
  return 'var(--wire-idle)'
}

export function StudioCanvas(props: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<
    | { type: 'pan'; x: number; y: number; panX: number; panY: number }
    | { type: 'node'; id: string; dx: number; dy: number }
    | { type: 'wire'; nodeId: string; portId: string; x: number; y: number }
    | null
  >(null)
  const [pendingPort, setPendingPort] = useState<{ nodeId: string; portId: string } | null>(null)

  const worldFromEvent = (event: { clientX: number; clientY: number }) => {
    const rect = ref.current!.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left - props.pan.x) / props.zoom,
      y: (event.clientY - rect.top - props.pan.y) / props.zoom,
    }
  }

  const wires = useMemo(() => {
    return props.doc.wires.map((wire) => {
      const from = props.doc.nodes.find((node) => node.id === wire.fromNode)
      const to = props.doc.nodes.find((node) => node.id === wire.toNode)
      if (!from || !to) return null
      const a = portWorld(from, wire.fromPort)
      const b = portWorld(to, wire.toPort)
      const flow = props.solved.wires.find((item) => item.wireId === wire.id)
      return { wire, a, b, flow }
    })
  }, [props.doc, props.solved])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('[data-node],[data-port],[data-wire]')) return
    if (props.placing) {
      const world = worldFromEvent(event)
      props.onPlace(props.placing, world.x, world.y)
      return
    }
    props.onSelectNode(null)
    props.onSelectWire(null)
    setPendingPort(null)
    setDrag({ type: 'pan', x: event.clientX, y: event.clientY, panX: props.pan.x, panY: props.pan.y })
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return
    if (drag.type === 'pan') {
      props.onPan({ x: drag.panX + event.clientX - drag.x, y: drag.panY + event.clientY - drag.y })
    } else if (drag.type === 'node') {
      const world = worldFromEvent(event)
      props.onMoveNode(drag.id, world.x - drag.dx, world.y - drag.dy)
    } else if (drag.type === 'wire') {
      const world = worldFromEvent(event)
      setDrag({ ...drag, x: world.x, y: world.y })
    }
  }

  const finishWire = (nodeId: string, portId: string) => {
    if (drag?.type === 'wire') {
      props.onConnect(drag.nodeId, drag.portId, nodeId, portId)
      setDrag(null)
      setPendingPort(null)
      return
    }
    if (pendingPort) {
      props.onConnect(pendingPort.nodeId, pendingPort.portId, nodeId, portId)
      setPendingPort(null)
      return
    }
    setPendingPort({ nodeId, portId })
  }

  return (
    <div
      ref={ref}
      className="studio-canvas relative h-full w-full overflow-hidden"
      dir="ltr"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => {
        if (drag?.type === 'wire') setDrag(null)
        else setDrag(null)
      }}
      onWheel={(event) => {
        event.preventDefault()
        const next = Math.min(1.8, Math.max(0.4, props.zoom + (event.deltaY > 0 ? -0.08 : 0.08)))
        props.onZoom(next)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const kind = event.dataTransfer.getData('text/sungrid-kind') as NodeKind
        if (!kind) return
        const world = worldFromEvent(event)
        props.onPlace(kind, world.x, world.y)
      }}
    >
      {props.doc.nodes.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center px-6">
          <div className="sg-glass max-w-md rounded-2xl px-5 py-4 text-center text-sm text-[var(--muted)]">
            {t(props.lang, 'empty.hint')}
          </div>
        </div>
      ) : null}
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${props.pan.x}px, ${props.pan.y}px) scale(${props.zoom})` }}
      >
        <svg className="absolute left-0 top-0 overflow-visible" width="2400" height="1600">
          {wires.map((item) =>
            item ? (
              <g key={item.wire.id} data-wire="1" onPointerDown={(event) => { event.stopPropagation(); props.onSelectWire(item.wire.id); props.onSelectNode(null) }}>
                <path d={bezier(item.a.x, item.a.y, item.b.x, item.b.y)} stroke="transparent" strokeWidth="14" fill="none" />
                <path
                  d={bezier(item.a.x, item.a.y, item.b.x, item.b.y)}
                  stroke={wireColor(item.flow)}
                  strokeWidth={props.selectedWire === item.wire.id ? 4.2 : 2.8}
                  fill="none"
                  strokeLinecap="round"
                />
                {item.flow && item.flow.watts > 5 ? (
                  <path
                    d={bezier(item.a.x, item.a.y, item.b.x, item.b.y)}
                    stroke={wireColor(item.flow)}
                    strokeWidth="2.2"
                    fill="none"
                    className={`wire-flow ${item.flow.direction < 0 ? 'wire-flow-rev' : ''}`}
                    style={{ animationDuration: `${Math.max(0.35, 1.4 - item.flow.watts / 4000)}s` }}
                  />
                ) : null}
              </g>
            ) : null,
          )}
          {drag?.type === 'wire' ? (
            <path
              d={bezier(
                portWorld(props.doc.nodes.find((node) => node.id === drag.nodeId)!, drag.portId).x,
                portWorld(props.doc.nodes.find((node) => node.id === drag.nodeId)!, drag.portId).y,
                drag.x,
                drag.y,
              )}
              stroke="var(--amber)"
              strokeDasharray="6 6"
              fill="none"
            />
          ) : null}
        </svg>
        {props.doc.nodes.map((node) => {
          const spec = CATALOG[node.kind]
          return (
            <div
              key={node.id}
              data-node="1"
              className="absolute"
              style={{ left: node.x, top: node.y, width: spec.width, height: spec.height }}
              onPointerDown={(event) => {
                event.stopPropagation()
                props.onSelectNode(node.id)
                props.onSelectWire(null)
                const world = worldFromEvent(event)
                setDrag({ type: 'node', id: node.id, dx: world.x - node.x, dy: world.y - node.y })
              }}
            >
              <HardwareNode
                node={node}
                live={props.solved.nodes[node.id]}
                selected={props.selectedNode === node.id}
                lang={props.lang}
                onToggle={() => props.onToggleLoad(node.id)}
              />
              {spec.ports.map((port) => {
                const pos = portWorld(node, port.id)
                const active = pendingPort?.nodeId === node.id && pendingPort.portId === port.id
                return (
                  <button
                    key={port.id}
                    data-port="1"
                    type="button"
                    title={t(props.lang, `ports.${port.id}`)}
                    className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/90"
                    style={{
                      left: pos.x - node.x,
                      top: pos.y - node.y,
                      background: port.color,
                      boxShadow: active ? '0 0 0 4px rgba(245,158,11,.35), 0 0 12px currentColor' : '0 0 8px rgba(15,23,42,.35)',
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation()
                      const world = worldFromEvent(event)
                      setDrag({ type: 'wire', nodeId: node.id, portId: port.id, x: world.x, y: world.y })
                    }}
                    onPointerUp={(event) => {
                      event.stopPropagation()
                      finishWire(node.id, port.id)
                    }}
                  />
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
