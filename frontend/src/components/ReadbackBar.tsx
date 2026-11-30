import { Check, Square, Volume2 } from 'lucide-react'

interface Props {
  text: string
  speaking: boolean
  saving: boolean
  canSave: boolean
  auto: boolean
  onAuto: (v: boolean) => void
  onPlay: () => void
  onStop: () => void
  onSave: () => void
}

export default function ReadbackBar(p: Props) {
  return (
    <section className="rounded-3xl-2 bg-vast-ink p-8 text-lumen-cream">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-eb-garamond text-3xl">Read-back</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={p.auto} onChange={(e) => p.onAuto(e.target.checked)} /> Auto-play
        </label>
      </div>
      <p className="mt-3">{p.text}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="btn border-lumen-cream text-lumen-cream" onClick={p.speaking ? p.onStop : p.onPlay}>
          {p.speaking ? <><Square size={18} /> Stop</> : <><Volume2 size={18} /> Play</>}
        </button>
        <button className="btn flex-1 border-lumen-cream bg-lavender-whisper text-vast-ink" onClick={p.onSave}
          disabled={!p.canSave || p.saving}>
          <Check size={18} /> {p.saving ? 'Saving…' : 'Confirm & Sync to Register'}
        </button>
      </div>
      {!p.canSave && <p className="mt-3 text-sm text-ember-glow">Add the patient name to the note, then build the card again.</p>}
    </section>
  )
}
