import { Mic, Square, Wand2 } from 'lucide-react'
import type { Lang } from '../types'

export const PRESETS: { label: string; lang: Lang; text: string }[] = [
  {
    label: 'Hinglish · Anemia',
    lang: 'hi-IN',
    text: 'Sunita Devi, Ward 4, um, 6th month pregnancy checkup. Weight 54 kg, nahi 55 kg hai. Hemoglobin 9.2, iron folic acid 30 tablets diya, next ANC visit 15 December.',
  },
  {
    label: 'Tanglish · Hypertension',
    lang: 'ta-IN',
    text: 'Lakshmi, Ward 7, 8th month checkup. BP 140/90, weight 62 kg illa 64 kg, headache and swelling iruku, hemoglobin 10.5, next visit 5 December.',
  },
  {
    label: 'English · Routine',
    lang: 'en-IN',
    text: 'Kavitha Sharma, Ward 2, 4th month checkup. Weight 52 kg, BP 118/76, hemoglobin 11.4, gave 30 IFA tablets, next visit 20 December.',
  },
]
const LANGS: [Lang, string][] = [['hi-IN', 'हिन्दी'], ['ta-IN', 'தமிழ்'], ['en-IN', 'English']]

interface Props {
  lang: Lang
  text: string
  listening: boolean
  busy: boolean
  onLang: (l: Lang) => void
  onText: (t: string) => void
  onMic: () => void
  onExtract: () => void
  onPreset: (p: (typeof PRESETS)[number]) => void
}

export default function VoiceCapture(p: Props) {
  return (
    <section className="card">
      <div className="flex gap-2" role="group" aria-label="Speech language">
        {LANGS.map(([code, name]) => (
          <button key={code} aria-pressed={p.lang === code} disabled={p.listening} onClick={() => p.onLang(code)}
            className={`btn flex-1 !px-2 ${p.lang === code ? 'bg-vast-ink text-lumen-cream' : ''}`}>
            {name}
          </button>
        ))}
      </div>

      <div className="my-6 flex flex-col items-center gap-3">
        <button onClick={p.onMic} aria-label={p.listening ? 'Stop recording' : 'Start recording'}
          className={`relative grid size-24 place-items-center rounded-full border-2 border-vast-ink ${p.listening ? 'bg-ember-glow' : 'bg-lavender-whisper'}`}>
          {p.listening && <span className="absolute inset-0 animate-ping rounded-full border-4 border-ember-glow" />}
          {p.listening ? <Square size={32} fill="currentColor" /> : <Mic size={40} />}
        </button>
        <div className={`wave ${p.listening ? 'live' : ''}`} aria-hidden>
          {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}
        </div>
        <p className="text-sm" aria-live="polite">{p.listening ? 'Listening… tap to stop' : 'Tap to speak the visit note'}</p>
      </div>

      <label className="text-sm font-semibold" htmlFor="note">Visit note (type, or dictate with Wispr Flow)</label>
      <textarea id="note" rows={5} value={p.text} readOnly={p.listening} onChange={(e) => p.onText(e.target.value)}
        placeholder="Sunita Devi, Ward 4, weight 54 kg nahi 55 kg…" maxLength={4000}
        className="mt-2 w-full rounded-[12px] border-2 border-vast-ink bg-pure-white p-3" />
      <button className="btn mt-3 w-full bg-lavender-whisper" onClick={p.onExtract}
        disabled={!p.text.trim() || p.busy || p.listening}>
        <Wand2 size={18} /> {p.busy ? 'Reading…' : 'Build health card'}
      </button>

      <p className="mt-6 mb-2 text-sm font-semibold">No mic? Try a field scenario</p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((s) => (
          <button key={s.label} disabled={p.listening} onClick={() => p.onPreset(s)} className="btn !rounded-full !py-2 text-sm">
            {s.label}
          </button>
        ))}
      </div>
    </section>
  )
}
