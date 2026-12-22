import { useState } from 'react'
import type { HourSample, Lang } from '../engine/types.ts'
import { t } from '../i18n/index.ts'
import { formatInt } from '../lib/format.ts'

interface Props {
  hours: HourSample[]
  dod: number
  lang: Lang
}

export function SimulationChart({ hours, dod, lang }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const width = 920
  const height = 320
  const pad = { l: 46, r: 46, t: 18, b: 36 }
  const innerW = width - pad.l - pad.r
  const innerH = height - pad.t - pad.b
  const maxPower = Math.max(
    500,
    ...hours.map((sample) => Math.max(sample.solarW, sample.loadW)),
  )
  const floor = (1 - dod) * 100

  const x = (hour: number) => pad.l + (hour / 23) * innerW
  const yPower = (watts: number) => pad.t + innerH - (watts / maxPower) * innerH
  const ySoc = (soc: number) => pad.t + innerH - (soc / 100) * innerH

  const solarPath = hours
    .map((sample, index) => `${index === 0 ? 'M' : 'L'} ${x(sample.hour)} ${yPower(sample.solarW)}`)
    .join(' ')
  const loadPath = hours
    .map((sample, index) => `${index === 0 ? 'M' : 'L'} ${x(sample.hour)} ${yPower(sample.loadW)}`)
    .join(' ')
  const socPath = hours
    .map((sample, index) => `${index === 0 ? 'M' : 'L'} ${x(sample.hour)} ${ySoc(sample.soc)}`)
    .join(' ')

  const active = hover === null ? null : hours[hover]

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={t(lang, 'chart.title')}
        onMouseLeave={() => setHover(null)}
      >
        {hours.map((sample) =>
          sample.gridOn ? (
            <rect
              key={`grid-${sample.hour}`}
              x={x(sample.hour) - innerW / 48}
              y={pad.t}
              width={innerW / 24}
              height={innerH}
              fill="rgba(16,185,129,0.10)"
            />
          ) : null,
        )}
        {hours.map((sample) =>
          sample.belowDod || sample.inverterOverload ? (
            <rect
              key={`alert-${sample.hour}`}
              x={x(sample.hour) - innerW / 48}
              y={pad.t}
              width={innerW / 24}
              height={innerH}
              fill="rgba(248,113,113,0.16)"
            />
          ) : null,
        )}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <g key={tick}>
            <line
              x1={pad.l}
              x2={width - pad.r}
              y1={pad.t + innerH * (1 - tick)}
              y2={pad.t + innerH * (1 - tick)}
              stroke="var(--chart-grid)"
            />
            <text
              x={pad.l - 8}
              y={pad.t + innerH * (1 - tick) + 4}
              textAnchor="end"
              fill="var(--muted)"
              fontSize="11"
            >
              {formatInt(lang, maxPower * tick)}
            </text>
            <text
              x={width - pad.r + 8}
              y={pad.t + innerH * (1 - tick) + 4}
              fill="var(--muted)"
              fontSize="11"
            >
              {Math.round(tick * 100)}%
            </text>
          </g>
        ))}
        <line
          x1={pad.l}
          x2={width - pad.r}
          y1={ySoc(floor)}
          y2={ySoc(floor)}
          stroke="#f87171"
          strokeDasharray="5 5"
        />
        <path d={`${solarPath} L ${x(23)} ${pad.t + innerH} L ${x(0)} ${pad.t + innerH} Z`} fill="color-mix(in srgb, var(--amber) 18%, transparent)" />
        <path d={solarPath} fill="none" stroke="var(--amber)" strokeWidth="2.4" />
        <path d={loadPath} fill="none" stroke="var(--cyan)" strokeWidth="2.4" />
        <path d={socPath} fill="none" stroke="var(--emerald)" strokeWidth="2.4" />
        {hours.map((sample) => (
          <rect
            key={`hit-${sample.hour}`}
            x={x(sample.hour) - innerW / 48}
            y={pad.t}
            width={innerW / 24}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(sample.hour)}
            onTouchStart={() => setHover(sample.hour)}
          />
        ))}
        {hours.filter((sample) => sample.hour % 3 === 0).map((sample) => (
          <text
            key={`lbl-${sample.hour}`}
            x={x(sample.hour)}
            y={height - 12}
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
          >
            {String(sample.hour).padStart(2, '0')}
          </text>
        ))}
        {active ? (
          <line
            x1={x(active.hour)}
            x2={x(active.hour)}
            y1={pad.t}
            y2={pad.t + innerH}
            stroke="var(--line-strong)"
          />
        ) : null}
      </svg>
      {active ? (
        <div className="sg-card absolute start-4 top-3 px-3 py-2 text-xs">
          {t(lang, 'chart.tooltip', {
            hour: String(active.hour).padStart(2, '0'),
            solar: formatInt(lang, active.solarW),
            load: formatInt(lang, active.loadW),
            net: formatInt(lang, active.netW),
            soc: formatInt(lang, active.soc),
          })}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3 text-xs sg-muted">
        <span className="inline-flex items-center gap-2"><i className="inline-block h-2 w-4 rounded bg-amber-500" />{t(lang, 'chart.solar')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-2 w-4 rounded bg-sky-400" />{t(lang, 'chart.load')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-2 w-4 rounded bg-emerald-500" />{t(lang, 'chart.soc')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-2 w-4 rounded bg-emerald-500/30" />{t(lang, 'chart.grid')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-2 w-4 rounded bg-red-400" />{t(lang, 'chart.dod')}</span>
      </div>
    </div>
  )
}
