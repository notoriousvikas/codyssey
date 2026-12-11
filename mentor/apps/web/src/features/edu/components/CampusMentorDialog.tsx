import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { useCampusStore } from '../../../state/useCampusStore'
import { mentorService } from '../services/mentorService'
import type { MentorChatMessage, MentorOverviewResponse } from '../types/mentor'
import './CampusMentorDialog.css'

const QUICK_ASKS = [
  'What should I work on next?',
  'Where are my weak areas?',
  'Suggest a project for me',
]

export function CampusMentorDialog({ onClose }: { onClose: () => void }) {
  const [overview, setOverview] = useState<MentorOverviewResponse | null>(null)
  const [messages, setMessages] = useState<MentorChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const speaking = useCampusStore((s) => s.mentorSpeaking)
  const endRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const voiceEnabledRef = useRef(true)
  voiceEnabledRef.current = voiceEnabled

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    useCampusStore.setState({ mentorSpeaking: false })
  }, [])

  const speakText = useCallback(async (rawText: string) => {
    const clean = rawText.replace(/\*\*/g, '').replace(/`/g, '').trim()
    if (!clean || !voiceEnabledRef.current) return

    stopSpeech()
    useCampusStore.setState({ mentorSpeaking: true })

    try {
      const blob = await mentorService.speak(clean.slice(0, 1200))
      if (!voiceEnabledRef.current) {
        useCampusStore.setState({ mentorSpeaking: false })
        return
      }
      const url = URL.createObjectURL(blob)
      audioUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => stopSpeech()
      audio.onerror = () => stopSpeech()
      await audio.play()
      return
    } catch {
      /* Fall back to browser SpeechSynthesis if Sarvam TTS is unavailable */
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && voiceEnabledRef.current) {
      const utter = new SpeechSynthesisUtterance(clean.slice(0, 800))
      utter.rate = 1.03
      utter.pitch = 1.05
      utter.onend = () => useCampusStore.setState({ mentorSpeaking: false })
      utter.onerror = () => useCampusStore.setState({ mentorSpeaking: false })
      window.speechSynthesis.speak(utter)
    } else {
      useCampusStore.setState({ mentorSpeaking: false })
    }
  }, [stopSpeech])

  useEffect(() => {
    let active = true
    Promise.all([mentorService.getOverview(), mentorService.getChatHistory()])
      .then(([ov, ch]) => {
        if (!active) return
        setOverview(ov)
        setMessages(ch.messages.slice(-12))
        if (ov.greeting) {
          void speakText(`${ov.greeting} ${ov.mentor_summary}`)
        }
      })
      .catch(() => {
        /* Fallback greeting shown when backend unavailable */
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      stopSpeech()
    }
  }, [speakText, stopSpeech])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendText(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setSending(true)
    setInput('')
    try {
      const res = await mentorService.sendChatMessage(trimmed)
      setMessages((prev) => [...prev, res.user_message, res.mentor_message])
      void speakText(res.mentor_message.content)
    } catch {
      setInput(trimmed)
    } finally {
      setSending(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void sendText(input)
  }

  function toggleVoice() {
    setVoiceEnabled((prev) => {
      const next = !prev
      if (!next) stopSpeech()
      return next
    })
  }

  const snap = overview?.snapshot

  return (
    <div className="campus-mentor-panel">
      <div className="campus-mentor-head">
        <div className="campus-mentor-id">
          <div className="campus-mentor-avatar" data-speaking={speaking} aria-hidden="true">
            <Sparkles size={17} />
          </div>
          <div>
            <h2 id="activity-speaker">
              Astra · AI Mentor {speaking && <span className="campus-mentor-speaking-tag">Speaking…</span>}
            </h2>
            <span>
              {snap
                ? `Lvl ${snap.level} · ${snap.completed_labs}/${snap.total_labs} labs · ${snap.problems_solved} solved`
                : 'Personal Learning Companion'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="campus-mentor-close"
            onClick={toggleVoice}
            aria-label={voiceEnabled ? 'Mute mentor voice' : 'Unmute mentor voice'}
            title={voiceEnabled ? 'Mute mentor voice' : 'Unmute mentor voice'}
          >
            {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            className="campus-mentor-close"
            onClick={() => {
              stopSpeech()
              onClose()
            }}
            aria-label="Close mentor dialogue"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="campus-mentor-summary">
        {loading
          ? 'Syncing your Codyss(e)y progress…'
          : overview?.greeting
            ? `${overview.greeting} ${overview.mentor_summary}`
            : 'Ask me about your progress, weak areas, or what lab or challenge to tackle next.'}
      </div>

      <div className="campus-mentor-chat" role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className="campus-mentor-msg" data-role={m.role}>
            <span>{m.content}</span>
            {m.role === 'mentor' && (
              <button
                type="button"
                className="campus-mentor-replay"
                onClick={() => void speakText(m.content)}
                aria-label="Speak message"
                title="Speak message"
              >
                <Volume2 size={12} />
              </button>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="campus-mentor-chips">
        {QUICK_ASKS.map((q) => (
          <button
            key={q}
            type="button"
            className="campus-mentor-chip"
            disabled={sending}
            onClick={() => void sendText(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <form className="campus-mentor-form" onSubmit={onSubmit}>
        <input
          type="text"
          className="campus-mentor-input"
          placeholder="Ask Astra about your learning…"
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="campus-mentor-send" disabled={sending || !input.trim()} aria-label="Send">
          <Send size={15} />
        </button>
      </form>
    </div>
  )
}
