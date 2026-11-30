import { AudioLines } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import ExtractionCard from './components/ExtractionCard'
import ReadbackBar from './components/ReadbackBar'
import RegisterTable from './components/RegisterTable'
import VoiceCapture from './components/VoiceCapture'
import { useVoice } from './hooks/useVoice'
import type { Draft, Lang, Register } from './types'

async function api<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, init && {
    method: init.method,
    headers: { 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.status === 204 ? (undefined as T) : res.json()
}

export default function App() {
  const [lang, setLang] = useState<Lang>('hi-IN')
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [register, setRegister] = useState<Register>({ records: [], summary: { total: 0, high_risk: 0, synced_today: 0 } })
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [auto, setAuto] = useState(true)
  const [message, setMessage] = useState('')
  const seq = useRef(0) // drops responses for a note that has since changed
  const voice = useVoice()

  const fail = (e: unknown) => setMessage(`${(e as Error).message}. Check that the backend is running.`)
  const load = useCallback(() => api<Register>('/records').then(setRegister).catch(fail), [])
  useEffect(() => void load(), [load])

  const reset = (next: string) => {
    seq.current++
    setText(next)
    setDraft(null)
    setBusy(false)
    voice.hush()
  }

  const extract = async (note: string, language: Lang) => {
    const id = ++seq.current
    setBusy(true)
    setMessage('')
    try {
      const d = await api<Draft>('/extract', { method: 'POST', body: { transcript: note, language } })
      if (id !== seq.current) return
      setDraft(d)
      if (auto) voice.speak(d.readback_text, language)
    } catch (e) {
      fail(e)
    } finally {
      if (id === seq.current) setBusy(false)
    }
  }

  const mic = () => {
    if (voice.listening) return voice.stop()
    seq.current++
    setDraft(null)
    voice.start(lang, text.trim(), setText, (t) => extract(t, lang))
  }

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      await api('/records', { method: 'POST', body: { ...draft.record, transcript: text } })
      const name = draft.record.patient_name
      reset('')
      setMessage(`${name} saved to the register.`)
      await load()
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
    }
  }

  const notice = [message, voice.voiceNote].filter(Boolean).join(' ')

  return (
    <div className="mx-auto max-w-[1200px] p-4">
      <header className="flex flex-wrap items-center gap-3 rounded-full border-2 border-vast-ink px-6 py-3">
        <AudioLines />
        <span className="text-xl font-semibold">ASHA-Flow</span>
        <span className="pill ml-auto bg-forest-ink text-lumen-cream">No API keys · local register</span>
      </header>
      <h1 className="font-eb-garamond mt-8 mb-6 text-5xl leading-[0.95] tracking-tight md:text-7xl">
        Speak the visit. <span className="text-fog">The register writes itself.</span>
      </h1>
      {!['localhost', '127.0.0.1'].includes(location.hostname) && (
        <p className="mb-4 rounded-[12px] border-2 border-vast-ink bg-ember-glow p-3 font-semibold">
          Public demo: do not enter real patient details. The register is shared by all visitors and resets without notice.
        </p>
      )}
      <p role="status" className={notice ? 'card mb-4 !py-3' : 'sr-only'}>
        {notice}
      </p>
      <main className="grid items-start gap-8 lg:grid-cols-[440px_1fr]">
        <div className="space-y-4">
          <VoiceCapture lang={lang} text={text} listening={voice.listening} busy={busy} onMic={mic} onText={reset}
            onExtract={() => extract(text, lang)}
            onLang={(l) => { setLang(l); if (draft) { voice.hush(); extract(text, l) } }}
            onPreset={(s) => { reset(s.text); setLang(s.lang); extract(s.text, s.lang) }} />
          {draft && (
            <>
              <ExtractionCard draft={draft} />
              <ReadbackBar text={draft.readback_text} speaking={voice.speaking} saving={saving} auto={auto} onAuto={setAuto}
                canSave={!!draft.record.patient_name} onSave={save} onStop={voice.hush}
                onPlay={() => voice.speak(draft.readback_text, lang)} />
            </>
          )}
        </div>
        <div className="lg:sticky lg:top-4">
          <RegisterTable data={register}
            onDelete={(id) => api(`/records/${id}`, { method: 'DELETE' }).then(load).catch(fail)} />
        </div>
      </main>
    </div>
  )
}
