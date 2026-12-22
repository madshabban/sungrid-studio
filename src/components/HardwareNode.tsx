import { CATALOG } from '../engine/catalog.ts'
import type { Lang, NodeKind, NodeLive, StudioNode } from '../engine/types.ts'
import { t } from '../i18n/index.ts'
import { formatInt } from '../lib/format.ts'

interface Props {
  node: StudioNode
  live?: NodeLive
  selected: boolean
  lang: Lang
  onToggle?: () => void
}

export function HardwareNode({ node, live, selected, lang, onToggle }: Props) {
  const spec = CATALOG[node.kind]
  const alarm = Boolean(live?.alarm)
  const energized = Boolean(live?.connected && ((live.solarW ?? 0) > 5 || (live.loadW ?? 0) > 5 || (live.soc ?? 0) > 0 || spec.family === 'inverter'))
  const led = alarm ? '#f87171' : energized ? '#34d399' : '#64748b'
  return (
    <div
      className={`hw-node ${selected ? 'is-selected' : ''} ${alarm ? 'is-alarm' : energized ? 'is-energized' : ''}`}
      style={{
        width: spec.width,
        height: spec.height,
        transform: `rotate(${node.rotation}deg)`,
      }}
    >
      <svg viewBox={`0 0 ${spec.width} ${spec.height}`} className="absolute inset-0 h-full w-full">
        {spec.family === 'pv' ? <PvArt /> : null}
        {spec.family === 'inverter' ? <InverterArt live={live} kva={spec.kva} /> : null}
        {spec.family === 'battery' ? <BatteryArt live={live} voltage={spec.voltage} /> : null}
        {node.kind === 'grid' ? <GridArt /> : null}
        {node.kind === 'generator' ? <GenArt /> : null}
        {node.kind === 'dcIsolator' ? <IsolatorArt /> : null}
        {node.kind === 'acPanel' ? <PanelArt /> : null}
        {spec.family === 'load' ? <LoadArt kind={node.kind} on={node.props.enabled} /> : null}
      </svg>
      <div className="absolute inset-x-2.5 top-2 flex items-start justify-between gap-2">
        <div className="max-w-[78%] truncate text-[11px] font-semibold leading-4 text-[#f8fafc]">
          {t(lang, `nodes.${node.kind}`)}
        </div>
        <span className="hw-led mt-0.5" style={{ background: led, color: led }} />
      </div>
      <div className="mono absolute inset-x-2.5 bottom-2 truncate text-[10px] text-[#9fb0c6]">
        {spec.family === 'pv'
          ? `${formatInt(lang, live?.pvW ?? 0)} W · Voc ${formatInt(lang, live?.voc ?? node.props.series * spec.voc)}`
          : spec.family === 'inverter'
            ? `${formatInt(lang, live?.loadPct ?? 0)}% · ${formatInt(lang, live?.pvW ?? 0)} W`
            : spec.family === 'battery'
              ? `${formatInt(lang, live?.soc ?? 0)}% · ${live?.charging ?? 'idle'}`
              : spec.family === 'load'
                ? `${formatInt(lang, live?.loadW ?? (node.props.enabled ? node.props.watts * node.props.qty : 0))} W`
                : spec.family === 'source'
                  ? `${spec.voltage} V`
                  : 'BUS'}
      </div>
      {spec.family === 'load' ? (
        <button
          type="button"
          className="absolute end-2 top-7 rounded-full border border-white/15 bg-black/25 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-[#e2e8f0]"
          onClick={(event) => {
            event.stopPropagation()
            onToggle?.()
          }}
        >
          {node.props.enabled ? 'ON' : 'OFF'}
        </button>
      ) : null}
    </div>
  )
}

function PvArt() {
  return (
    <g>
      <rect x="16" y="30" width="156" height="86" rx="8" fill="#0b3140" stroke="#38bdf8" strokeWidth="1.2" />
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <rect x={24 + (i % 3) * 48} y={38 + Math.floor(i / 3) * 36} width="42" height="30" rx="3" fill="#123f52" stroke="#67e8f9" strokeWidth="0.8" />
          <path d={`M${24 + (i % 3) * 48} ${53 + Math.floor(i / 3) * 36} h42`} stroke="#155e75" />
        </g>
      ))}
      <circle cx="164" cy="24" r="7" fill="#f59e0b" />
      <circle cx="164" cy="24" r="3" fill="#fde68a" />
    </g>
  )
}

function InverterArt({ live, kva }: { live?: NodeLive; kva: number }) {
  const alarm = Boolean(live?.alarm)
  return (
    <g>
      <rect x="22" y="30" width="164" height="128" rx="12" fill="#0d1524" stroke="#64748b" />
      <rect className="hw-lcd" x="36" y="44" width="136" height="62" rx="6" />
      <text x="44" y="62" fill="#6ee7b7" fontSize="10" fontFamily="JetBrains Mono">LOAD {Math.round(live?.loadPct ?? 0)}%</text>
      <text x="44" y="78" fill="#67e8f9" fontSize="10" fontFamily="JetBrains Mono">PV {Math.round(live?.pvW ?? 0)} W</text>
      <text x="44" y="94" fill="#fbbf24" fontSize="10" fontFamily="JetBrains Mono">{kva.toFixed(1)} kVA · {Math.round(live?.batteryPct ?? 0)}%</text>
      <circle cx="48" cy="124" r="4.5" fill={alarm ? '#f87171' : '#10b981'} />
      <circle cx="64" cy="124" r="4.5" fill="#f59e0b" />
      <circle cx="80" cy="124" r="4.5" fill="#38bdf8" />
      <text x="92" y="127" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">RUN BAT PV</text>
    </g>
  )
}

function BatteryArt({ live, voltage }: { live?: NodeLive; voltage: number }) {
  const soc = Math.max(0, Math.min(100, live?.soc ?? 0))
  const fill = soc < 20 ? '#f97316' : '#10b981'
  return (
    <g>
      <rect x="28" y="32" width="58" height="112" rx="10" fill="#1b2436" stroke="#f87171" />
      <rect x="46" y="24" width="22" height="10" rx="2" fill="#94a3b8" />
      <rect x="36" y={132 - soc * 0.9} width="42" height={soc * 0.9} rx="6" fill={fill} opacity="0.92" />
      <rect className="hw-lcd" x="96" y="48" width="52" height="54" rx="6" />
      <text x="102" y="68" fill="#6ee7b7" fontSize="9" fontFamily="JetBrains Mono">{Math.round(soc)}%</text>
      <text x="102" y="84" fill="#67e8f9" fontSize="8" fontFamily="JetBrains Mono">{voltage}V</text>
      <circle cx="108" cy="118" r="4" fill={live?.charging === 'charge' ? '#10b981' : live?.charging === 'discharge' ? '#f59e0b' : '#64748b'} />
      <circle cx="122" cy="118" r="4" fill={soc < 20 ? '#f87171' : '#38bdf8'} />
    </g>
  )
}

function GridArt() {
  return (
    <g>
      <rect x="24" y="32" width="108" height="64" rx="8" fill="#10192b" stroke="#60a5fa" />
      <path d="M46 80 V54 h18 v26 M76 80 V46 h18 v34" stroke="#93c5fd" strokeWidth="3" fill="none" />
      <circle cx="118" cy="42" r="3.5" fill="#38bdf8" />
    </g>
  )
}

function GenArt() {
  return (
    <g>
      <rect x="20" y="34" width="124" height="64" rx="10" fill="#152033" stroke="#60a5fa" />
      <circle cx="54" cy="66" r="14" fill="#0f172a" stroke="#93c5fd" />
      <circle cx="54" cy="66" r="5" fill="#38bdf8" />
      <rect x="80" y="52" width="48" height="28" rx="4" fill="#1e293b" stroke="#334155" />
    </g>
  )
}

function IsolatorArt() {
  return (
    <g>
      <rect x="22" y="28" width="84" height="44" rx="8" fill="#1b2436" stroke="#f87171" />
      <path d="M38 50 h22 l14 -12" stroke="#fca5a5" strokeWidth="3" fill="none" />
      <circle cx="86" cy="50" r="4" fill="#f59e0b" />
    </g>
  )
}

function PanelArt() {
  return (
    <g>
      <rect x="24" y="30" width="120" height="116" rx="10" fill="#10192b" stroke="#22d3ee" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="40" y={44 + i * 24} width="72" height="16" rx="3" fill="#123044" />
          <circle cx="124" cy={52 + i * 24} r="3.2" fill={i === 0 ? '#10b981' : '#38bdf8'} />
        </g>
      ))}
    </g>
  )
}

function LoadArt({ kind, on }: { kind: NodeKind; on: boolean }) {
  return (
    <g opacity={on ? 1 : 0.42}>
      <rect x="16" y="30" width="124" height="58" rx="12" fill="#10192b" stroke="#22d3ee" />
      <g transform="translate(28 40)" fill="none" stroke="#67e8f9" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'fridge' ? <><rect x="6" y="2" width="22" height="34" rx="3" /><path d="M6 16h22M12 8v4M12 22v6" /></> : null}
        {kind === 'pump' ? <><circle cx="18" cy="20" r="12" /><path d="M18 8v24M8 20h20" /></> : null}
        {kind === 'tv' ? <><rect x="2" y="6" width="32" height="22" rx="3" /><path d="M12 32h12" /></> : null}
        {kind === 'router' ? <><rect x="4" y="18" width="28" height="12" rx="3" /><path d="M10 18c0-8 16-8 16 0M14 14c0-4 8-4 8 0" /></> : null}
        {kind === 'led' ? <><circle cx="18" cy="16" r="8" /><path d="M18 26v8M10 34h16" /></> : null}
        {kind === 'washer' ? <><rect x="4" y="2" width="28" height="34" rx="4" /><circle cx="18" cy="22" r="8" /></> : null}
        {kind === 'laptop' ? <><rect x="6" y="6" width="24" height="16" rx="2" /><path d="M2 26h32" /></> : null}
        {kind === 'heater' ? <><rect x="8" y="4" width="20" height="30" rx="3" /><path d="M13 10v18M18 10v18M23 10v18" /></> : null}
        {kind.startsWith('ac') ? <><rect x="2" y="8" width="32" height="18" rx="3" /><path d="M8 16h20M10 30c4-4 12-4 16 0" /></> : null}
        {kind === 'custom' ? <><rect x="6" y="6" width="24" height="24" rx="4" /><path d="M18 12v12M12 18h12" /></> : null}
      </g>
    </g>
  )
}
