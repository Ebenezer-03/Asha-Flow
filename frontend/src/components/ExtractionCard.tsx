import { ArrowRight, TriangleAlert } from 'lucide-react'
import { RISK_STYLE, type Draft } from '../types'

export default function ExtractionCard({ draft }: { draft: Draft }) {
  const r = draft.record
  const fields: [string, string, string | number | null][] = [
    ['patient_name', 'Patient', r.patient_name],
    ['ward_or_village', 'Ward / village', r.ward_or_village],
    ['pregnancy_month', 'Pregnancy', r.pregnancy_month && `Month ${r.pregnancy_month} · ${r.trimester}`],
    ['weight_kg', 'Weight', r.weight_kg && `${r.weight_kg} kg`],
    ['hemoglobin_g_dl', 'Hemoglobin', r.hemoglobin_g_dl && `${r.hemoglobin_g_dl} g/dL`],
    ['bp', 'Blood pressure', r.bp_systolic && `${r.bp_systolic}/${r.bp_diastolic}`],
    ['ifa_tablets', 'IFA tablets', r.ifa_tablets],
    ['next_visit_date', 'Next visit', r.next_visit_date],
    ['symptoms', 'Symptoms', r.symptoms.join(', ') || null],
  ]
  return (
    <section className="card" aria-live="polite">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-eb-garamond text-3xl">Maternal health card</h2>
        <span className="text-sm">{Math.round(draft.confidence_score * 100)}% captured</span>
      </div>

      <ul className="mt-4 space-y-2">
        {draft.risk_alerts.map((a) => (
          <li key={a.title} className={`rounded-[12px] border-2 border-vast-ink p-3 ${RISK_STYLE[a.level]}`}>
            <strong className="flex items-center gap-2">
              {a.level !== 'STABLE' && <TriangleAlert size={18} />}
              {a.level === a.title.toUpperCase() ? a.title : `${a.level} · ${a.title}`}
            </strong>
            <span className="text-sm">{a.action}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-4 grid grid-cols-2 gap-x-4">
        {fields.map(([key, label, value]) => (
          <div key={key} className="border-t border-lumen-stone py-2">
            <dt className="text-xs uppercase tracking-wide text-charcoal/70">{label}</dt>
            <dd className="text-xl font-semibold break-words">{value ?? '—'}</dd>
            {draft.corrections_log.filter((c) => c.field === key).map((c, i) => (
              <span key={i} className="pill mt-1 inline-flex items-center gap-1 bg-lavender-whisper"
                aria-label={`Corrected from ${c.old} to ${c.new}`}>
                <s>{c.old}</s> <ArrowRight size={12} /> <b>{c.new}</b>
              </span>
            ))}
          </div>
        ))}
      </dl>

      {draft.warnings.map((w) => <p key={w} className="mt-2 text-sm font-semibold text-alert">{w}</p>)}
    </section>
  )
}
