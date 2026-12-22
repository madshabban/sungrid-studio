import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LogoMark } from './components/Logo.tsx'
import { PrintReport } from './components/PrintReport.tsx'
import { SimulationChart } from './components/SimulationChart.tsx'
import { StudioCanvas } from './components/StudioCanvas.tsx'
import { CATALOG, PALETTE_GROUPS } from './engine/catalog.ts'
import { CITY_IDS } from './engine/cities.ts'
import type { TemplateId } from './engine/templates.ts'
import { LANGS, type Lang, type NodeKind, type SchedulePreset } from './engine/types.ts'
import { useStudio } from './hooks/useStudio.ts'
import { LOCALES, NATIVE_LANG_NAMES, t } from './i18n/index.ts'
import { formatInt, formatNumber } from './lib/format.ts'

const SCHEDULES: SchedulePreset[] = ['always', 'day', 'night', 'evening', 'morning', 'custom']

const FAMILY_COLOR: Record<string, string> = {
  pv: '#f59e0b',
  inverter: '#38bdf8',
  battery: '#10b981',
  source: '#60a5fa',
  protection: '#f87171',
  load: '#22d3ee',
}

function Icon({ d }: { d: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function App() {
  const studio = useStudio()
  const { doc, solved } = studio
  const lang = doc.lang
  const [query, setQuery] = useState('')
  const [placing, setPlacing] = useState<NodeKind | null>(null)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [selectedWire, setSelectedWire] = useState<string | null>(null)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [pan, setPan] = useState({ x: 40, y: 24 })
  const [zoom, setZoom] = useState(0.92)
  const stageRef = useRef<HTMLElement>(null)
  const pendingFit = useRef(false)

  const selected = doc.nodes.find((node) => node.id === selectedNode) ?? null
  const wire = solved.wires.find((item) => item.wireId === selectedWire) ?? null
  const messages = LOCALES[lang]

  useEffect(() => {
    document.title = `${messages.app.name} · ${messages.app.subtitle}`
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', messages.app.tagline)
    const theme = document.querySelector('meta[name="theme-color"]')
    if (theme) theme.setAttribute('content', doc.theme === 'dark' ? '#090d16' : '#f8fafc')
  }, [messages, doc.theme])

  const palette = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PALETTE_GROUPS.map((group) => ({
      ...group,
      kinds: group.kinds.filter((kind) => !q || t(lang, `nodes.${kind}`).toLowerCase().includes(q)),
    })).filter((group) => group.kinds.length > 0)
  }, [lang, query])

  const fit = (nodes = doc.nodes) => {
    if (nodes.length === 0) {
      setPan({ x: 40, y: 24 })
      setZoom(0.92)
      return
    }
    const minX = Math.min(...nodes.map((node) => node.x))
    const minY = Math.min(...nodes.map((node) => node.y))
    const maxX = Math.max(...nodes.map((node) => node.x + CATALOG[node.kind].width))
    const maxY = Math.max(...nodes.map((node) => node.y + CATALOG[node.kind].height))
    const width = Math.max(280, (stageRef.current?.clientWidth ?? 800) - 36)
    const height = Math.max(240, (stageRef.current?.clientHeight ?? 500) - 28)
    const nextZoom = Math.min(1.05, Math.max(0.42, Math.min(width / (maxX - minX + 72), height / (maxY - minY + 64))))
    setZoom(nextZoom)
    setPan({
      x: (width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom + 8,
      y: (height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom + 6,
    })
  }

  useEffect(() => {
    if (!pendingFit.current) return
    pendingFit.current = false
    const id = window.requestAnimationFrame(() => fit(doc.nodes))
    return () => window.cancelAnimationFrame(id)
  }, [doc.nodes])

  const kpis: Array<[string, string, string]> = [
    [t(lang, 'kpi.solar'), `${formatInt(lang, solved.solarW)} W`, 'var(--amber)'],
    [t(lang, 'kpi.load'), `${formatInt(lang, solved.loadW)} W`, 'var(--cyan)'],
    [t(lang, 'kpi.soc'), `${formatInt(lang, solved.soc)}%`, 'var(--emerald)'],
    [t(lang, 'kpi.autonomy'), `${formatNumber(lang, solved.autonomyHours, 1)} h`, 'var(--text)'],
    [t(lang, 'kpi.cost'), t(lang, 'format.usd', { n: formatInt(lang, solved.costUsd) }), 'var(--text)'],
  ]

  return (
    <>
      <div className="studio-shell no-print flex h-full flex-col">
        <header className="studio-toolbar sg-glass z-20 flex items-center overflow-x-auto">
          <LogoMark size={34} />
          <div className="me-1 min-w-0 shrink">
            <div className="truncate text-[13px] font-semibold tracking-tight">{t(lang, 'app.name')}</div>
            <div className="hidden truncate text-[10px] text-[var(--muted)] 2xl:block">{t(lang, 'app.subtitle')}</div>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {kpis.map(([label, value, color]) => (
              <div key={label} className="kpi-pill shrink-0">
                <div className="kpi-label">{label}</div>
                <div className="kpi-value mono" style={{ color }}>{value}</div>
              </div>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button className="sg-btn" type="button" onClick={() => setTemplatesOpen(true)}>{t(lang, 'actions.templates')}</button>
            <button className="sg-btn" type="button" onClick={() => setReportOpen(true)}>{t(lang, 'actions.report')}</button>
            <button className="sg-btn" type="button" onClick={() => studio.share(t(lang, 'actions.copied'))}>{t(lang, 'actions.share')}</button>
            <button className="sg-btn sg-btn-icon" type="button" title={t(lang, 'actions.undo')} aria-label={t(lang, 'actions.undo')} disabled={!studio.canUndo} onClick={studio.undo}>
              <Icon d="M9 14 4 9l5-5M4 9h10a6 6 0 1 1 0 12h-3" />
            </button>
            <button className="sg-btn sg-btn-icon" type="button" title={t(lang, 'actions.redo')} aria-label={t(lang, 'actions.redo')} disabled={!studio.canRedo} onClick={studio.redo}>
              <Icon d="m15 14 5-5-5-5M20 9H10a6 6 0 1 0 0 12h3" />
            </button>
            <button className="sg-btn sg-btn-icon" type="button" title={t(lang, 'actions.fit')} aria-label={t(lang, 'actions.fit')} onClick={() => fit()}>
              <Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </button>
            <button className="sg-btn sg-btn-icon" type="button" title={t(lang, 'actions.clear')} aria-label={t(lang, 'actions.clear')} onClick={studio.clear}>
              <Icon d="M4 7h16M9 7V5h6v2M8 7l1 12h6l1-12" />
            </button>
            <select className="sg-select sg-select-compact shrink-0" aria-label={t(lang, 'lang.label')} value={lang} onChange={(event) => studio.setLang(event.target.value as Lang)}>
              {LANGS.map((code) => (
                <option key={code} value={code}>{NATIVE_LANG_NAMES[code]}</option>
              ))}
            </select>
            <button className="sg-btn sg-btn-icon shrink-0" type="button" aria-label={t(lang, 'theme.toggle')} title={doc.theme === 'dark' ? t(lang, 'theme.light') : t(lang, 'theme.dark')} onClick={() => studio.setTheme(doc.theme === 'dark' ? 'light' : 'dark')}>
              {doc.theme === 'dark' ? <Icon d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.2 6.2 4.8 4.8M19.2 19.2l-1.4-1.4M17.8 6.2l1.4-1.4M4.8 19.2l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" /> : <Icon d="M20 14.5A7.5 7.5 0 1 1 9.5 4 6 6 0 0 0 20 14.5Z" />}
            </button>
          </div>
        </header>

        <div
          className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[var(--palette-col)_minmax(0,1fr)_var(--inspector-col)]"
          style={{
            ['--palette-col' as string]: paletteOpen ? '248px' : '44px',
            ['--inspector-col' as string]: inspectorOpen ? '292px' : '44px',
          }}
        >
          <aside className="studio-rail min-h-0 overflow-hidden border-y-0 border-s-0">
            {paletteOpen ? (
              <div className="flex h-full min-h-0 flex-col p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold">{t(lang, 'palette.title')}</div>
                  <button className="sg-btn sg-btn-icon" type="button" aria-label={t(lang, 'palette.collapse')} title={t(lang, 'palette.collapse')} onClick={() => setPaletteOpen(false)}>
                    <Icon d="M15 6 9 12l6 6" />
                  </button>
                </div>
                <input className="sg-input mb-2" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(lang, 'palette.search')} />
                <p className="mb-3 text-[11px] leading-4 text-[var(--muted)]">{t(lang, 'palette.hint')}</p>
                <div className="min-h-0 flex-1 overflow-auto pe-1">
                  {palette.map((group) => (
                    <div key={group.id} className="mb-3">
                      <div className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">{t(lang, `groups.${group.id}`)}</div>
                      <div className="space-y-1.5">
                        {group.kinds.map((kind) => (
                          <button
                            key={kind}
                            type="button"
                            draggable
                            onDragStart={(event) => event.dataTransfer.setData('text/sungrid-kind', kind)}
                            onClick={() => setPlacing(kind)}
                            className={`palette-item ${placing === kind ? 'is-placing' : ''}`}
                          >
                            <span className="palette-pip" style={{ background: FAMILY_COLOR[CATALOG[kind].family], color: FAMILY_COLOR[CATALOG[kind].family] }} />
                            {t(lang, `nodes.${kind}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <button className="grid h-full w-full place-items-center text-[var(--muted)]" type="button" aria-label={t(lang, 'palette.expand')} title={t(lang, 'palette.expand')} onClick={() => setPaletteOpen(true)}>
                <Icon d="M9 6l6 6-6 6" />
              </button>
            )}
          </aside>

          <main ref={stageRef} className="relative min-h-[420px]">
            <StudioCanvas
              doc={doc}
              solved={solved}
              lang={lang}
              selectedNode={selectedNode}
              selectedWire={selectedWire}
              placing={placing}
              pan={pan}
              zoom={zoom}
              onPan={setPan}
              onZoom={setZoom}
              onSelectNode={setSelectedNode}
              onSelectWire={setSelectedWire}
              onMoveNode={studio.moveNode}
              onPlace={(kind, x, y) => {
                studio.addNode(kind, x, y)
                setPlacing(null)
              }}
              onConnect={studio.connect}
              onToggleLoad={(id) => {
                const node = doc.nodes.find((item) => item.id === id)
                if (node) studio.updateNode(id, { enabled: !node.props.enabled })
              }}
            />
          </main>

          <aside className="studio-rail min-h-0 overflow-hidden border-y-0 border-e-0">
            {inspectorOpen ? (
              <div className="flex h-full min-h-0 flex-col p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold">{t(lang, 'inspector.title')}</div>
                  <button className="sg-btn sg-btn-icon" type="button" aria-label={t(lang, 'inspector.collapse')} title={t(lang, 'inspector.collapse')} onClick={() => setInspectorOpen(false)}>
                    <Icon d="M9 6l6 6-6 6" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto">
                  {!selected && !wire ? <p className="text-xs leading-5 text-[var(--muted)]">{t(lang, 'inspector.empty')}</p> : null}
                  {selected ? (
                    <div className="space-y-2 text-xs">
                      <div className="font-medium">{t(lang, `nodes.${selected.kind}`)}</div>
                      {CATALOG[selected.kind].family === 'load' ? (
                        <>
                          <Field label={t(lang, 'inspector.qty')}><input className="sg-input mt-1" type="number" value={selected.props.qty} onChange={(event) => studio.updateNode(selected.id, { qty: Number(event.target.value) || 1 })} /></Field>
                          <Field label={t(lang, 'inspector.watts')}><input className="sg-input mt-1" type="number" value={selected.props.watts} onChange={(event) => studio.updateNode(selected.id, { watts: Number(event.target.value) || 1 })} /></Field>
                          <Field label={t(lang, 'inspector.schedule')}>
                            <select className="sg-select mt-1" value={selected.props.schedule} onChange={(event) => studio.updateNode(selected.id, { schedule: event.target.value as SchedulePreset })}>
                              {SCHEDULES.map((schedule) => <option key={schedule} value={schedule}>{t(lang, `schedules.${schedule}`)}</option>)}
                            </select>
                          </Field>
                          <label className="flex items-center gap-2"><input type="checkbox" checked={selected.props.enabled} onChange={(event) => studio.updateNode(selected.id, { enabled: event.target.checked })} />{t(lang, 'inspector.enabled')}</label>
                        </>
                      ) : null}
                      {CATALOG[selected.kind].family === 'pv' ? (
                        <>
                          <Field label={t(lang, 'inspector.series')}><input className="sg-input mt-1" type="number" value={selected.props.series} onChange={(event) => studio.updateNode(selected.id, { series: Number(event.target.value) || 1 })} /></Field>
                          <Field label={t(lang, 'inspector.parallel')}><input className="sg-input mt-1" type="number" value={selected.props.parallel} onChange={(event) => studio.updateNode(selected.id, { parallel: Number(event.target.value) || 1 })} /></Field>
                          <Field label={t(lang, 'inspector.tilt')}><input className="sg-input mt-1" type="number" value={selected.props.tilt} onChange={(event) => studio.updateNode(selected.id, { tilt: Number(event.target.value) || 0 })} /></Field>
                          <Field label={t(lang, 'inspector.azimuth')}><input className="sg-input mt-1" type="number" value={selected.props.azimuth} onChange={(event) => studio.updateNode(selected.id, { azimuth: Number(event.target.value) || 0 })} /></Field>
                        </>
                      ) : null}
                      {CATALOG[selected.kind].family === 'battery' ? (
                        <Field label={t(lang, 'inspector.batteries')}><input className="sg-input mt-1" type="number" value={selected.props.batteryCount} onChange={(event) => studio.updateNode(selected.id, { batteryCount: Number(event.target.value) || 1 })} /></Field>
                      ) : null}
                      {selected.kind === 'generator' ? (
                        <Field label={t(lang, 'inspector.genKva')}><input className="sg-input mt-1" type="number" value={selected.props.genKva} onChange={(event) => studio.updateNode(selected.id, { genKva: Number(event.target.value) || 1 })} /></Field>
                      ) : null}
                      <Field label={t(lang, 'inspector.price')}><input className="sg-input mt-1" type="number" value={selected.props.unitPrice} onChange={(event) => studio.updateNode(selected.id, { unitPrice: Number(event.target.value) || 0 })} /></Field>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <button className="sg-btn" type="button" onClick={() => studio.rotateNode(selected.id)}>{t(lang, 'actions.rotate')}</button>
                        <button className="sg-btn" type="button" onClick={() => studio.duplicateNode(selected.id)}>{t(lang, 'actions.duplicate')}</button>
                        <button className="sg-btn" type="button" onClick={() => { studio.deleteNode(selected.id); setSelectedNode(null) }}>{t(lang, 'actions.delete')}</button>
                      </div>
                    </div>
                  ) : null}
                  {wire ? (
                    <div className="space-y-2 text-xs">
                      <div className="font-medium">{t(lang, 'wire.title')}</div>
                      <div className="mono">{t(lang, 'wire.watts')}: {formatInt(lang, wire.watts)} W</div>
                      <div className="mono">{t(lang, 'wire.amps')}: {formatNumber(lang, wire.amps, 1)} A</div>
                      <div className="mono">{t(lang, 'wire.volts')}: {formatInt(lang, wire.volts)} V</div>
                      <div className="mono">{t(lang, 'wire.cable')}: {wire.cableMm2} mm²</div>
                      <div className="mono">{t(lang, 'wire.breaker')}: {wire.breakerA} A</div>
                      <button className="sg-btn" type="button" onClick={() => { studio.deleteWire(wire.wireId); setSelectedWire(null) }}>{t(lang, 'actions.delete')}</button>
                    </div>
                  ) : null}
                  <div className="mt-4 space-y-2">
                    {solved.alerts.slice(0, 6).map((alert) => (
                      <div key={alert.id} className={`rounded-xl border px-2.5 py-1.5 text-[11px] leading-4 ${alert.severity === 'ok' ? 'border-emerald-500/25 text-[var(--muted)]' : 'border-[var(--line)]'}`}>
                        {t(lang, `alerts.${alert.code}`, { hour: String(alert.hour ?? 0).padStart(2, '0') })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <button className="grid h-full w-full place-items-center text-[var(--muted)]" type="button" aria-label={t(lang, 'inspector.expand')} title={t(lang, 'inspector.expand')} onClick={() => setInspectorOpen(true)}>
                <Icon d="M15 6 9 12l6 6" />
              </button>
            )}
          </aside>
        </div>

        <footer className="studio-dock sg-glass z-20 flex items-center overflow-x-auto">
          <button className="sg-btn sg-btn-primary shrink-0" type="button" onClick={() => studio.setPlaying(!studio.playing)}>
            {studio.playing ? t(lang, 'dock.pause') : t(lang, 'dock.play')}
          </button>
          <div className="shrink-0 rounded-full border border-[var(--hairline)] px-2 py-1 text-[11px] text-[var(--muted)]">
            {solved.solarW > 20 ? t(lang, 'dock.day') : t(lang, 'dock.night')}
          </div>
          <label className="flex min-w-52 flex-1 items-center gap-2 text-xs text-[var(--muted)]">
            {t(lang, 'dock.hour')}
            <input className="studio-range w-full" type="range" min={0} max={23} value={doc.settings.hour} onChange={(event) => studio.setHour(Number(event.target.value))} />
            <span className="mono text-[var(--text)]">{String(doc.settings.hour).padStart(2, '0')}:00</span>
          </label>
          <select className="sg-select sg-select-compact shrink-0" aria-label={t(lang, 'dock.city')} value={doc.settings.cityId} onChange={(event) => studio.setCity(event.target.value as typeof doc.settings.cityId)}>
            {CITY_IDS.map((city) => <option key={city} value={city}>{t(lang, `cities.${city}`)}</option>)}
          </select>
          <select className="sg-select sg-select-compact shrink-0" aria-label={t(lang, 'dock.season')} value={doc.settings.season} onChange={(event) => studio.setSeason(event.target.value as typeof doc.settings.season)}>
            <option value="summer">{t(lang, 'dock.summer')}</option>
            <option value="shoulder">{t(lang, 'dock.shoulder')}</option>
            <option value="winter">{t(lang, 'dock.winter')}</option>
          </select>
        </footer>
      </div>

      {templatesOpen ? (
        <div className="no-print fixed inset-0 z-30 grid place-items-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="sg-glass w-full max-w-2xl rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">{t(lang, 'templates.title')}</h2>
              <button className="sg-btn" type="button" onClick={() => setTemplatesOpen(false)}>{t(lang, 'actions.close')}</button>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {(['smallHome', 'familyHome', 'cabin'] as TemplateId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-3 text-start transition hover:border-amber-400/60"
                  onClick={() => {
                    studio.loadTemplate(id)
                    setTemplatesOpen(false)
                    pendingFit.current = true
                  }}
                >
                  <div className="font-medium">{t(lang, `templates.${id}`)}</div>
                  <div className="mt-1 text-xs leading-5 text-[var(--muted)]">{t(lang, `templates.${id}Hint`)}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {reportOpen ? (
        <div className="no-print fixed inset-0 z-30 overflow-auto bg-black/55 p-4 backdrop-blur-sm">
          <div className="sg-glass mx-auto max-w-5xl rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">{t(lang, 'report.title')}</h2>
              <div className="flex gap-2">
                <button className="sg-btn sg-btn-primary" type="button" onClick={() => window.print()}>{t(lang, 'actions.print')}</button>
                <button className="sg-btn" type="button" onClick={() => setReportOpen(false)}>{t(lang, 'actions.close')}</button>
              </div>
            </div>
            <SimulationChart hours={solved.hours} dod={solved.dod} lang={lang} />
            <table className="mt-4 w-full text-sm">
              <thead><tr><th className="text-start">{t(lang, 'report.bom')}</th><th>{t(lang, 'report.qty')}</th><th>{t(lang, 'report.unit')}</th><th>{t(lang, 'report.total')}</th></tr></thead>
              <tbody>
                {solved.bom.map((line) => (
                  <tr key={line.key} className="border-t border-[var(--line)]">
                    <td className="py-2">{t(lang, line.labelKey)}</td>
                    <td className="mono text-center">{line.qty}</td>
                    <td className="mono text-center">
                      <input
                        className="sg-input max-w-24"
                        type="number"
                        value={line.unitUsd}
                        onChange={(event) => {
                          const value = Number(event.target.value) || 0
                          studio.commitDoc((current) => ({
                            ...current,
                            nodes: current.nodes.map((node) => node.kind === line.key ? { ...node, props: { ...node.props, unitPrice: value } } : node),
                          }))
                        }}
                      />
                    </td>
                    <td className="mono text-center">{formatInt(lang, line.totalUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 text-sm text-[var(--muted)]">{t(lang, 'faq.body')}</div>
          </div>
        </div>
      ) : null}

      <PrintReport doc={doc} solved={solved} lang={lang} />
      {studio.toast ? <div className="sg-glass fixed bottom-20 end-4 z-40 rounded-xl px-3 py-2 text-sm">{studio.toast}</div> : null}
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-[var(--muted)]">
      {label}
      {children}
    </label>
  )
}
