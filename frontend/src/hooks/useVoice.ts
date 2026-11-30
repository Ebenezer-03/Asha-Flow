import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from '../types'

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied. Allow it, or type / dictate into the box.',
  network: 'Browser speech recognition needs internet. Type or dictate into the box instead.',
  'audio-capture': 'No microphone found.',
  'language-not-supported': 'This browser does not support that speech language.',
}

/** Web Speech API (speech-to-text) and SpeechSynthesis (read-back). */
export function useVoice() {
  const rec = useRef<any>(null)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')

  const start = useCallback((lang: Lang, base: string, onText: (t: string) => void, onDone: (t: string) => void) => {
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    if (!SR) return setVoiceNote('Live speech is not supported here (use Chrome). Type or dictate into the box.')
    const r = new SR()
    let latest = base
    Object.assign(r, { lang, continuous: true, interimResults: true })
    r.onresult = (e: any) => {
      const heard = Array.from(e.results as ArrayLike<any>, (x: any) => x[0].transcript.trim()).join(' ')
      latest = `${base} ${heard}`.trim()
      onText(latest)
    }
    r.onerror = (e: any) => ERRORS[e.error] && setVoiceNote(ERRORS[e.error])
    r.onend = () => {
      setListening(false)
      if (latest !== base) onDone(latest)
    }
    window.speechSynthesis?.cancel()
    setVoiceNote('')
    try {
      r.start()
      rec.current = r
      setListening(true)
    } catch {
      setVoiceNote('Could not start the microphone. Please try again.')
    }
  }, [])

  const stop = useCallback(() => rec.current?.stop(), [])

  const hush = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [])

  const speak = useCallback((text: string, lang: Lang) => {
    const synth = window.speechSynthesis
    if (!synth) return setVoiceNote('Spoken read-back is not supported in this browser.')
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    const voices = synth.getVoices()
    const voice =
      voices.find((v) => v.lang.replace('_', '-') === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2)))
    if (voice) u.voice = voice
    setVoiceNote(voices.length && !voice ? `No ${lang} voice installed; using the default voice.` : '')
    u.onstart = () => setSpeaking(true)
    u.onend = u.onerror = () => setSpeaking(false)
    synth.speak(u)
  }, [])

  useEffect(
    () => () => {
      rec.current?.abort()
      window.speechSynthesis?.cancel()
    },
    [],
  )

  return { listening, speaking, voiceNote, start, stop, speak, hush }
}
