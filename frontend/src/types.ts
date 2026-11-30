export type Lang = 'hi-IN' | 'ta-IN' | 'en-IN'
export type Risk = 'CRITICAL' | 'HIGH' | 'STABLE' | 'INCOMPLETE'

export interface Vitals {
  patient_name: string | null
  ward_or_village: string | null
  pregnancy_month: number | null
  trimester: string | null
  weight_kg: number | null
  hemoglobin_g_dl: number | null
  bp_systolic: number | null
  bp_diastolic: number | null
  ifa_tablets: number | null
  next_visit_date: string | null
  symptoms: string[]
}

export interface Draft {
  record: Vitals
  corrections_log: { field: string; label: string; old: string; new: string }[]
  warnings: string[]
  risk_level: Risk
  risk_alerts: { level: Risk; title: string; action: string }[]
  readback_text: string
  confidence_score: number
}

export interface Saved extends Vitals {
  id: number
  created_at: string
  risk_level: Risk
}

export interface Register {
  records: Saved[]
  summary: { total: number; high_risk: number; synced_today: number }
}

export const RISK_STYLE: Record<Risk, string> = {
  CRITICAL: 'bg-alert text-pure-white',
  HIGH: 'bg-ember-glow text-vast-ink',
  STABLE: 'bg-forest-ink text-lumen-cream',
  INCOMPLETE: 'bg-lumen-stone text-vast-ink',
}
