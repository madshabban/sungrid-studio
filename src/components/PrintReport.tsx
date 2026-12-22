import type { Lang, SolveResult, StudioDoc } from '../engine/types.ts'
import { t } from '../i18n/index.ts'
import { formatDate, formatInt, formatNumber } from '../lib/format.ts'
import { LogoMark } from './Logo.tsx'

export function PrintReport({
  doc,
  solved,
  lang,
}: {
  doc: StudioDoc
  solved: SolveResult
  lang: Lang
}) {
  return (
    <article className="print-only" style={{ padding: 16 }}>
      <header style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <LogoMark size={52} />
        <div>
          <h1 style={{ margin: 0 }}>{t(lang, 'report.title')}</h1>
          <p>{t(lang, 'app.subtitle')}</p>
        </div>
      </header>
      <p>
        {formatDate(lang)} · {t(lang, `cities.${doc.settings.cityId}`)} · {t(lang, `dock.${doc.settings.season}`)}
      </p>
      <h2>{t(lang, 'report.bom')}</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th align="left">{t(lang, 'report.bom')}</th>
            <th>{t(lang, 'report.qty')}</th>
            <th>{t(lang, 'report.unit')}</th>
            <th>{t(lang, 'report.total')}</th>
          </tr>
        </thead>
        <tbody>
          {solved.bom.map((line) => (
            <tr key={line.key}>
              <td>{t(lang, line.labelKey)}</td>
              <td>{line.qty}</td>
              <td>{formatNumber(lang, line.unitUsd, 0)}</td>
              <td>{formatNumber(lang, line.totalUsd, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(lang, 'kpi.solar')}: {formatInt(lang, solved.solarW)} W · {t(lang, 'kpi.load')}: {formatInt(lang, solved.loadW)} W ·{' '}
        {t(lang, 'kpi.soc')}: {formatInt(lang, solved.soc)}% · {t(lang, 'kpi.cost')}: {formatInt(lang, solved.costUsd)} USD
      </p>
      <h2>{t(lang, 'report.alerts')}</h2>
      <ul>
        {solved.alerts.map((alert) => (
          <li key={alert.id}>{t(lang, `alerts.${alert.code}`, { hour: String(alert.hour ?? 0).padStart(2, '0') })}</li>
        ))}
      </ul>
    </article>
  )
}
