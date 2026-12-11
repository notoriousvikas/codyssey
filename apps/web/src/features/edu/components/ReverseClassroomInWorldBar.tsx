import { useCallback, useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useCampusStore } from '../../../state/useCampusStore'
import { reverseClassroomService } from '../services/reverseClassroomService'
import type { LanguageMode, ReverseClassroomCatalog, ReverseClassroomSession } from '../types/reverseClassroom'

function getLastStudentLine(session: ReverseClassroomSession | null): string {
  const history = session?.conversation_history ?? []
  const last = [...history].reverse().find((m) => m.role === 'student')
  return last?.content ?? ''
}

function buildQuickAnswers(session: ReverseClassroomSession | null): readonly { label: string; text: string }[] {
  const topic = session?.topic || 'this concept'
  const turns = session?.session_state.turns_completed ?? 0
  if (turns === 0) {
    return [
      {
        label: 'Explain core rule',
        text: `In ${topic}, remember that indexing starts at 0, so a 4-item list uses indices 0, 1, 2, and 3—index 4 is out of bounds.`,
      },
      {
        label: 'Give an example',
        text: `Think of ${topic} like numbered lockers starting at 0: the last item is always at length minus 1.`,
      },
      {
        label: 'Check understanding',
        text: `What do you think happens when we access index len(items) - 1 instead of len(items)?`,
      },
    ]
  }
  return [
    {
      label: 'Clarify step by step',
      text: `Let's trace ${topic} step by step: start at 0, check the boundary condition before indexing, and verify the final index.`,
    },
    {
      label: 'Contrast common bug',
      text: `The common mistake in ${topic} is off-by-one counting from 1 instead of 0. Always check 0 <= idx < len(items).`,
    },
    {
      label: 'Prompt Sora to solve',
      text: `Great question! Using that rule on ${topic}, how would you fix the expression now?`,
    },
  ]
}

export function ReverseClassroomInWorldBar({ onOpenFullStudio }: { onOpenFullStudio: () => void }) {
  const [catalog, setCatalog] = useState<ReverseClassroomCatalog | null>(null)
  const [session, setSession] = useState<ReverseClassroomSession | null>(null)
  const [selectedSubject, setSelectedSubject] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [updatingLang, setUpdatingLang] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const speakLine = useCallback(async (active: ReverseClassroomSession, text: string) => {
    if (!text) return
    useCampusStore.getState().setSoraSpeech(text, !muted)
    if (muted) return

    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    try {
      const url = await reverseClassroomService.fetchTtsAudioUrl(active.id, text)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        URL.revokeObjectURL(url)
        useCampusStore.getState().setSoraSpeech(text, false)
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        useCampusStore.getState().setSoraSpeech(text, false)
      }
      await audio.play()
    } catch {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.onend = () => useCampusStore.getState().setSoraSpeech(text, false)
        utterance.onerror = () => useCampusStore.getState().setSoraSpeech(text, false)
        window.speechSynthesis.speak(utterance)
      } else {
        useCampusStore.getState().setSoraSpeech(text, false)
      }
    }
  }, [muted])

  useEffect(() => {
    let cancelled = false
    async function init() {
      setLoading(true)
      setError(null)
      try {
        const [{ items }, catalogData] = await Promise.all([
          reverseClassroomService.listSessions(10),
          reverseClassroomService.getCatalog(),
        ])
        const existing = items.find((s) => s.status === 'active')
        let loaded: ReverseClassroomSession
        if (existing) {
          loaded = await reverseClassroomService.getSession(existing.id)
        } else {
          const firstSubject = catalogData.subjects[0]
          const subjectId = firstSubject?.id ?? 'dsa'
          const topicName = firstSubject?.topics[0] ?? 'Arrays & Indexing'
          loaded = await reverseClassroomService.createSession({
            subject: subjectId,
            topic: topicName,
            difficulty: 'beginner',
            language: 'en',
            interaction_mode: 'text',
          })
        }
        if (cancelled) return
        setCatalog(catalogData)
        setSession(loaded)
        setSelectedSubject(loaded.subject)
        setSelectedTopic(loaded.topic)
        const line = getLastStudentLine(loaded)
        if (line) useCampusStore.getState().setSoraSpeech(line, false)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to connect to Reverse Classroom API.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void init()
    return () => {
      cancelled = true
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  async function handleLanguageChange(nextLang: LanguageMode) {
    if (!session || updatingLang || nextLang === session.language) return
    setUpdatingLang(true)
    setError(null)
    try {
      const updated = await reverseClassroomService.updateLanguage(session.id, nextLang)
      setSession(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update language.')
    } finally {
      setUpdatingLang(false)
    }
  }

  async function startTopicSession(subjectId: string, topicName: string) {
    if (!subjectId || !topicName || sending || loading) return
    setLoading(true)
    setError(null)
    try {
      const created = await reverseClassroomService.createSession({
        subject: subjectId,
        topic: topicName,
        difficulty: session?.difficulty ?? 'beginner',
        language: session?.language ?? 'en',
        interaction_mode: 'text',
      })
      setSession(created)
      setSelectedSubject(created.subject)
      setSelectedTopic(created.topic)
      const line = getLastStudentLine(created)
      if (line) useCampusStore.getState().setSoraSpeech(line, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start topic session.')
    } finally {
      setLoading(false)
    }
  }

  async function submitAnswer(text: string) {
    const trimmed = text.trim()
    if (!trimmed || !session || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await reverseClassroomService.sendMessage(session.id, trimmed, session.language)
      setSession(res.session)
      setCustomInput('')
      await speakLine(res.session, res.student_message.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send answer to Sora.')
    } finally {
      setSending(false)
    }
  }

  const quickAnswers = buildQuickAnswers(session)
  const currentLine = getLastStudentLine(session)

  return (
    <div
      style={{
        position: 'fixed',
        right: '1rem',
        bottom: '1rem',
        zIndex: 25,
        width: 'min(420px, calc(100vw - 2rem))',
        background: 'rgba(17, 27, 29, 0.9)',
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(179, 152, 216, 0.45)',
        borderRadius: '12px',
        padding: '0.75rem 0.9rem',
        color: '#f2efe9',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b398d8', letterSpacing: '0.03em' }}>
          {session ? `SORA · ${session.topic.toUpperCase()}` : 'SORA · AI STUDENT'}
        </span>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          {session && (
            <select
              aria-label="Sora response language"
              value={session.language}
              disabled={updatingLang || sending}
              onChange={(e) => void handleLanguageChange(e.currentTarget.value as LanguageMode)}
              style={{
                padding: '0.22rem 0.35rem',
                fontSize: '0.75rem',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(12, 18, 20, 0.85)',
                color: '#f2efe9',
              }}
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="auto">Auto</option>
            </select>
          )}
          {session && currentLine && (
            <button
              type="button"
              onClick={() => void speakLine(session, currentLine)}
              title="Hear Sora"
              style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
            >
              Hear Sora
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute Sora' : 'Mute Sora'}
            style={{ padding: '0.25rem 0.4rem' }}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button type="button" onClick={onOpenFullStudio} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
            Full Studio
          </button>
        </div>
      </div>

      {loading && <p style={{ margin: 0, fontSize: '0.82rem', color: '#c4d0d2' }}>Connecting to Sora...</p>}
      {error && <p role="alert" style={{ margin: 0, fontSize: '0.8rem', color: '#f2a29b' }}>{error}</p>}

      {catalog && catalog.subjects.length > 0 && (
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <select
            aria-label="Subject"
            value={selectedSubject}
            disabled={loading || sending}
            onChange={(e) => {
              const nextSubjId = e.currentTarget.value
              setSelectedSubject(nextSubjId)
              const subj = catalog.subjects.find((s) => s.id === nextSubjId)
              const firstTopic = subj?.topics[0] ?? ''
              setSelectedTopic(firstTopic)
            }}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '0.24rem 0.4rem',
              fontSize: '0.76rem',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(12, 18, 20, 0.85)',
              color: '#f2efe9',
            }}
          >
            {catalog.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            aria-label="Topic"
            value={selectedTopic}
            disabled={loading || sending}
            onChange={(e) => setSelectedTopic(e.currentTarget.value)}
            style={{
              flex: 1.3,
              minWidth: 0,
              padding: '0.24rem 0.4rem',
              fontSize: '0.76rem',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(12, 18, 20, 0.85)',
              color: '#f2efe9',
            }}
          >
            {(catalog.subjects.find((s) => s.id === selectedSubject)?.topics ?? []).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={loading || sending || !selectedTopic || (session?.subject === selectedSubject && session?.topic === selectedTopic)}
            onClick={() => void startTopicSession(selectedSubject, selectedTopic)}
            style={{ padding: '0.24rem 0.5rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
          >
            Teach Topic
          </button>
        </div>
      )}

      {!loading && session && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {quickAnswers.map((ans) => (
              <button
                key={ans.label}
                type="button"
                disabled={sending}
                onClick={() => void submitAnswer(ans.text)}
                style={{
                  fontSize: '0.78rem',
                  padding: '0.35rem 0.6rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(179, 152, 216, 0.5)',
                  background: 'rgba(87, 74, 110, 0.45)',
                  color: '#f6f2fa',
                  cursor: sending ? 'wait' : 'pointer',
                }}
              >
                {sending ? 'Sending…' : ans.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitAnswer(customInput)
            }}
            style={{ display: 'flex', gap: '0.4rem' }}
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.currentTarget.value)}
              placeholder="Answer Sora's question..."
              disabled={sending}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '0.38rem 0.55rem',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(12, 18, 20, 0.8)',
                color: '#f2efe9',
                fontSize: '0.82rem',
              }}
            />
            <button type="submit" disabled={sending || !customInput.trim()} style={{ padding: '0.38rem 0.7rem', fontSize: '0.8rem' }}>
              Send
            </button>
          </form>
        </>
      )}
    </div>
  )
}
