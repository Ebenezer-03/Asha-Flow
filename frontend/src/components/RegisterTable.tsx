import { Download, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { RISK_STYLE, type Register } from '../types'

export default function RegisterTable({ data, onDelete }: { data: Register; onDelete: (id: number) => void }) {
  const [highOnly, setHighOnly] = useState(false)
  const [armed, setArmed] = useState<number | null>(null)
  const rows = data.records.filter((r) => !highOnly || r.risk_level === 'HIGH' || r.risk_level === 'CRITICAL')
  const stats = [['Total', data.summary.total], ['High risk', data.summary.high_risk], ['Synced today', data.summary.synced_today]]

  return (
    <section className="rounded-3xl-2 bg-vast-ink p-6 text-lumen-cream md:p-10">
      <h2 className="font-eb-garamond text-5xl">ANC register</h2>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {stats.map(([label, n]) => (
          <div key={label} className="rounded-3xl bg-forest-ink p-4">
            <div className="font-eb-garamond text-5xl">{n}</div>
            <div className="text-sm">{label}</div>
          </div>
        ))}
      </div>
      <div className="my-6 flex flex-wrap gap-3">
        <button aria-pressed={highOnly} onClick={() => setHighOnly(!highOnly)}
          className={`btn border-lumen-cream ${highOnly ? 'bg-lumen-cream text-vast-ink' : ''}`}>
          High-risk only
        </button>
        <a href="/api/records/export" download className="btn border-lumen-cream bg-lavender-whisper text-vast-ink">
          <Download size={18} /> Export CSV
        </a>
      </div>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-3xl bg-lumen-cream p-5 text-vast-ink">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-xl">{r.patient_name}</strong>
              <span className="text-sm">{r.ward_or_village}</span>
              <span className={`pill ml-auto ${RISK_STYLE[r.risk_level]}`}>{r.risk_level}</span>
              <button aria-label={`Delete record of ${r.patient_name}`} className="pill flex items-center gap-1"
                onBlur={() => setArmed(null)}
                onClick={() => (armed === r.id ? onDelete(r.id) : setArmed(r.id))}>
                <Trash2 size={14} /> {armed === r.id && 'Confirm?'}
              </button>
            </div>
            <p className="mt-2 text-sm">
              {[
                r.trimester && `${r.trimester} (month ${r.pregnancy_month})`,
                r.weight_kg && `${r.weight_kg} kg`,
                r.hemoglobin_g_dl && `Hb ${r.hemoglobin_g_dl}`,
                r.bp_systolic && `BP ${r.bp_systolic}/${r.bp_diastolic}`,
                r.ifa_tablets != null && `IFA ${r.ifa_tablets}`,
                r.next_visit_date && `Next ${r.next_visit_date}`,
                r.symptoms.join(', '),
              ].filter(Boolean).join(' · ')}
            </p>
          </li>
        ))}
        {!rows.length && <li className="text-sm">No records to show.</li>}
      </ul>
    </section>
  )
}
